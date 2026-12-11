from collections.abc import Iterator
from datetime import UTC, datetime
from typing import Any
from unittest.mock import MagicMock

import httpx2
import openai
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.ai.generate_questions import AIOutputError
from app.auth import get_current_user
from app.db import get_db
from app.main import app
from app.messages import AI_FAILED, AI_TIMEOUT, NOT_FOUND
from app.models import Question, Unit, User
from app.schemas import Draft

GENERATE = {"unit_id": 1, "difficulty": "ふつう", "aim": "式を立てられるか確かめる", "count": 3}
ITEM = {"question_text": "問題文", "answer": "正答", "explanation": "解説"}
SAVE = {"unit_id": 1, "difficulty": "ふつう", "items": [ITEM]}
GENERATE_PATH = "app.routers.questions.generate_questions"


@pytest.fixture
def client() -> Iterator[TestClient]:
    app.dependency_overrides[get_current_user] = lambda: User(
        id=7, name="t", email="t", hashed_password="x"
    )
    yield TestClient(app)
    app.dependency_overrides.clear()


def use_db(unit: Unit | None) -> MagicMock:
    db = MagicMock()
    db.scalar.return_value = unit
    app.dependency_overrides[get_db] = lambda: db
    return db


def make_unit() -> Unit:
    return Unit(
        id=1,
        user_id=7,
        subject="数学",
        grade="中学2年",
        name="連立方程式の利用",
        created_at=datetime(2026, 11, 23, tzinfo=UTC),
    )


def timeout_error() -> openai.APITimeoutError:
    return openai.APITimeoutError(
        request=httpx2.Request("POST", "https://api.openai.com/v1/responses")
    )


def test_ログインしていないと401(client: TestClient) -> None:
    app.dependency_overrides.pop(get_current_user)

    assert client.post("/api/questions/generate", json=GENERATE).status_code == 401
    assert client.post("/api/questions", json=SAVE).status_code == 401


def test_素案を作るとき単元の6項目をそのまま渡す(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    use_db(make_unit())
    fake = MagicMock(return_value=[Draft(question_text="q", answer="a", explanation="e")] * 3)
    monkeypatch.setattr(GENERATE_PATH, fake)

    response = client.post("/api/questions/generate", json=GENERATE)

    assert response.status_code == 200
    assert len(response.json()) == 3
    fake.assert_called_once_with(
        subject="数学",
        grade="中学2年",
        unit_name="連立方程式の利用",
        difficulty="ふつう",
        aim="式を立てられるか確かめる",
        count=3,
    )


def test_他人や存在しない単元は404でAIを呼ばない(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    use_db(None)
    fake = MagicMock()
    monkeypatch.setattr(GENERATE_PATH, fake)

    assert client.post("/api/questions/generate", json=GENERATE).status_code == 404
    assert client.post("/api/questions", json=SAVE).status_code == 404
    fake.assert_not_called()


@pytest.mark.parametrize(
    ("change", "field"),
    [
        ({"aim": ""}, "aim"),
        ({"aim": "   "}, "aim"),
        ({"aim": "あ" * 101}, "aim"),
        ({"count": 0}, "count"),
        ({"count": 11}, "count"),
        ({"difficulty": "激ムズ"}, "difficulty"),
    ],
)
def test_素案の入力が条件に合わないと422(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, change: dict[str, Any], field: str
) -> None:
    use_db(make_unit())
    fake = MagicMock()
    monkeypatch.setattr(GENERATE_PATH, fake)

    response = client.post("/api/questions/generate", json={**GENERATE, **change})

    assert response.status_code == 422
    assert field in response.json()["detail"]["errors"]
    fake.assert_not_called()


def test_AIの時間切れは504(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    use_db(make_unit())
    monkeypatch.setattr(GENERATE_PATH, MagicMock(side_effect=timeout_error()))

    response = client.post("/api/questions/generate", json=GENERATE)

    assert response.status_code == 504
    assert response.json()["detail"] == AI_TIMEOUT


@pytest.mark.parametrize(
    "error",
    [
        openai.APIConnectionError(request=httpx2.Request("POST", "https://api.openai.com")),
        RuntimeError("OPENAI_MODEL が設定されていません"),
        AIOutputError("文字数が上限を超えています"),
        openai.OpenAIError("api_key が設定されていません"),
        openai.LengthFinishReasonError(completion=MagicMock()),
        ValidationError.from_exception_data("Draft", []),
    ],
)
def test_AIのその他の失敗は502で生のエラーを返さない(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, error: Exception
) -> None:
    use_db(make_unit())
    monkeypatch.setattr(GENERATE_PATH, MagicMock(side_effect=error))

    response = client.post("/api/questions/generate", json=GENERATE)

    assert response.status_code == 502
    assert response.json() == {"detail": AI_FAILED}


def fill_on_refresh(question: Question) -> None:
    question.id = 1
    question.created_at = datetime(2026, 11, 23, tzinfo=UTC)


def test_保存した問題は必ず未確認で自分のものになる(client: TestClient) -> None:
    db = use_db(make_unit())
    db.refresh.side_effect = fill_on_refresh

    response = client.post(
        "/api/questions", json={**SAVE, "items": [{**ITEM, "question_text": "  問題文  "}]}
    )

    assert response.status_code == 201
    body = response.json()
    assert body[0]["is_confirmed"] is False
    assert body[0]["unit_name"] == "連立方程式の利用"
    saved: list[Question] = db.add_all.call_args.args[0]
    assert saved[0].user_id == 7
    assert saved[0].is_confirmed is False
    assert saved[0].question_text == "問題文"
    assert saved[0].updated_at.tzinfo is not None
    db.commit.assert_called_once()


def test_is_confirmedを送ると受け付けない(client: TestClient) -> None:
    use_db(make_unit())

    top = client.post("/api/questions", json={**SAVE, "is_confirmed": True})
    item = client.post("/api/questions", json={**SAVE, "items": [{**ITEM, "is_confirmed": True}]})

    assert top.status_code == 422
    assert item.status_code == 422


def test_保存の項目が条件に合わないと項目ごとの理由を返す(client: TestClient) -> None:
    use_db(make_unit())

    response = client.post(
        "/api/questions",
        json={
            **SAVE,
            "items": [
                ITEM,
                {"question_text": "  ", "answer": "あ" * 201, "explanation": "あ" * 501},
            ],
        },
    )

    assert response.status_code == 422
    assert response.json()["detail"]["errors"] == {
        "items.1.question_text": "入力してください。",
        "items.1.answer": "200文字までにしてください。",
        "items.1.explanation": "500文字までにしてください。",
    }


@pytest.mark.parametrize("items", [[], [ITEM] * 11])
def test_保存できる問題数は1から10(client: TestClient, items: list[dict[str, str]]) -> None:
    use_db(make_unit())

    response = client.post("/api/questions", json={**SAVE, "items": items})

    assert response.status_code == 422
    assert "items" in response.json()["detail"]["errors"]


def test_問題一覧と確認済みの切り替えは要ログイン(client: TestClient) -> None:
    app.dependency_overrides.pop(get_current_user)

    assert client.get("/api/questions").status_code == 401
    response = client.patch("/api/questions/1/confirmed", json={"is_confirmed": True})
    assert response.status_code == 401


def test_問題一覧の絞り込みが不正だと422(client: TestClient) -> None:
    use_db(None)

    response = client.get("/api/questions?confirmed=maybe")

    assert response.status_code == 422
    assert "confirmed" in response.json()["detail"]["errors"]


def test_確認済みの切り替えで存在しない問題は404(client: TestClient) -> None:
    db = use_db(None)
    db.execute.return_value.first.return_value = None

    response = client.patch("/api/questions/99/confirmed", json={"is_confirmed": True})

    assert response.status_code == 404
    assert response.json()["detail"] == NOT_FOUND


def test_確認済みの切り替えはis_confirmed以外を受け取らない(client: TestClient) -> None:
    use_db(None)

    response = client.patch("/api/questions/1/confirmed", json={"is_confirmed": True, "user_id": 1})

    assert response.status_code == 422


def make_question() -> Question:
    now = datetime(2026, 11, 23, tzinfo=UTC)
    return Question(
        id=5,
        user_id=7,
        unit_id=1,
        difficulty="ふつう",
        question_text="旧問題",
        answer="旧正答",
        explanation="旧解説",
        is_confirmed=True,
        created_at=now,
        updated_at=now,
    )


def test_問題の詳細・編集・削除は要ログイン(client: TestClient) -> None:
    app.dependency_overrides.pop(get_current_user)

    assert client.get("/api/questions/5").status_code == 401
    assert client.put("/api/questions/5", json=ITEM).status_code == 401
    assert client.delete("/api/questions/5").status_code == 401


def test_他人や存在しない問題は取得・編集・削除とも404(client: TestClient) -> None:
    db = use_db(None)
    db.execute.return_value.first.return_value = None

    for response in (
        client.get("/api/questions/99"),
        client.put("/api/questions/99", json=ITEM),
        client.delete("/api/questions/99"),
    ):
        assert response.status_code == 404
        assert response.json()["detail"] == NOT_FOUND
    db.delete.assert_not_called()


def test_問題を直しても確認済み状態は変わらない(client: TestClient) -> None:
    db = use_db(None)
    question = make_question()
    db.execute.return_value.first.return_value = (question, "連立方程式の利用")

    response = client.put(
        "/api/questions/5",
        json={"question_text": " 新問題 ", "answer": "新正答", "explanation": "新解説"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["question_text"] == "新問題"
    assert body["is_confirmed"] is True
    assert question.updated_at > datetime(2026, 11, 23, tzinfo=UTC)


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("question_text", ""),
        ("question_text", "あ" * 501),
        ("answer", "  "),
        ("answer", "あ" * 201),
        ("explanation", ""),
        ("explanation", "あ" * 501),
    ],
)
def test_問題の編集で空や上限超えは422(client: TestClient, field: str, value: str) -> None:
    use_db(None)

    response = client.put("/api/questions/5", json={**ITEM, field: value})

    assert response.status_code == 422
    assert field in response.json()["detail"]["errors"]


def test_問題の編集はis_confirmedを受け取らない(client: TestClient) -> None:
    use_db(None)

    response = client.put("/api/questions/5", json={**ITEM, "is_confirmed": False})

    assert response.status_code == 422


def test_問題を削除すると204(client: TestClient) -> None:
    db = use_db(None)
    question = make_question()
    db.execute.return_value.first.return_value = (question, "単元")

    response = client.delete("/api/questions/5")

    assert response.status_code == 204
    db.delete.assert_called_once_with(question)
