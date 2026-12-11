from collections.abc import Iterator
from datetime import UTC, datetime
from unittest.mock import MagicMock

import httpx2
import openai
import pytest
from fastapi.testclient import TestClient

from app.ai.generate_questions import AIOutputError
from app.auth import get_current_user
from app.db import get_db
from app.main import app
from app.messages import AI_FAILED, AI_TIMEOUT, NOT_FOUND
from app.models import Question, Unit, User
from app.schemas import AssistResult

BODY = {"kind": "answer", "question_text": "問題文", "answer": "", "explanation": ""}
ASSIST_PATH = "app.routers.questions.assist_question"


@pytest.fixture
def client() -> Iterator[TestClient]:
    app.dependency_overrides[get_current_user] = lambda: User(
        id=7, name="t", email="t", hashed_password="x"
    )
    yield TestClient(app)
    app.dependency_overrides.clear()


def use_db(found: bool) -> MagicMock:
    unit = Unit(
        id=1,
        user_id=7,
        subject="数学",
        grade="中学2年",
        name="連立方程式の利用",
        created_at=datetime(2026, 11, 23, tzinfo=UTC),
    )
    question = Question(id=5, user_id=7, unit_id=1, difficulty="ふつう", is_confirmed=True)
    db = MagicMock()
    db.execute.return_value.first.return_value = (question, unit) if found else None
    app.dependency_overrides[get_db] = lambda: db
    return db


def test_ログインしていないと401(client: TestClient) -> None:
    app.dependency_overrides.pop(get_current_user)

    assert client.post("/api/questions/5/assist", json=BODY).status_code == 401


def test_編集中の内容と単元・難易度をAIに渡し保存しない(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    db = use_db(found=True)
    fake = MagicMock(return_value=AssistResult(kind="answer", answer="60円"))
    monkeypatch.setattr(ASSIST_PATH, fake)

    response = client.post("/api/questions/5/assist", json={**BODY, "question_text": "  直した  "})

    assert response.status_code == 200
    assert response.json()["answer"] == "60円"
    fake.assert_called_once_with(
        kind="answer",
        subject="数学",
        grade="中学2年",
        unit_name="連立方程式の利用",
        difficulty="ふつう",
        question_text="直した",
        answer="",
        explanation="",
    )
    db.add.assert_not_called()
    db.commit.assert_not_called()


def test_他人や存在しない問題は404でAIを呼ばない(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    use_db(found=False)
    fake = MagicMock()
    monkeypatch.setattr(ASSIST_PATH, fake)

    response = client.post("/api/questions/5/assist", json=BODY)

    assert response.status_code == 404
    assert response.json()["detail"] == NOT_FOUND
    fake.assert_not_called()


@pytest.mark.parametrize(
    ("change", "field"),
    [
        ({"kind": "other"}, "kind"),
        ({"question_text": "   "}, "question_text"),
        ({"question_text": "あ" * 501}, "question_text"),
        ({"answer": "あ" * 201}, "answer"),
        ({"explanation": "あ" * 501}, "explanation"),
        ({"is_confirmed": True}, "is_confirmed"),
    ],
)
def test_入力が条件に合わないと422(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, change: dict[str, object], field: str
) -> None:
    use_db(found=True)
    fake = MagicMock()
    monkeypatch.setattr(ASSIST_PATH, fake)

    response = client.post("/api/questions/5/assist", json={**BODY, **change})

    assert response.status_code == 422
    assert field in response.json()["detail"]["errors"]
    fake.assert_not_called()


def test_AIの時間切れは504(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    use_db(found=True)
    error = openai.APITimeoutError(
        request=httpx2.Request("POST", "https://api.openai.com/v1/responses")
    )
    monkeypatch.setattr(ASSIST_PATH, MagicMock(side_effect=error))

    response = client.post("/api/questions/5/assist", json=BODY)

    assert response.status_code == 504
    assert response.json()["detail"] == AI_TIMEOUT


@pytest.mark.parametrize("error", [AIOutputError("空"), RuntimeError("OPENAI_MODEL")])
def test_AIのその他の失敗は502で生のエラーを返さない(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, error: Exception
) -> None:
    use_db(found=True)
    monkeypatch.setattr(ASSIST_PATH, MagicMock(side_effect=error))

    response = client.post("/api/questions/5/assist", json=BODY)

    assert response.status_code == 502
    assert response.json()["detail"] == AI_FAILED
