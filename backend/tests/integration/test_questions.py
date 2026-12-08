import pytest
from fastapi.testclient import TestClient

from app.main import app
from tests.integration.test_units import login_new_teacher

UNIT = {"subject": "問題テスト科目", "grade": "問題テスト学年", "name": "問題テスト単元"}
ITEM = {"question_text": "問題文", "answer": "正答", "explanation": "解説"}


def create_unit(client: TestClient, headers: dict[str, str]) -> int:
    response = client.post("/api/units", json=UNIT, headers=headers)
    assert response.status_code == 201
    return int(response.json()["id"])


@pytest.mark.integration
def test_保存した問題は未確認で単元の問題数に出る() -> None:
    client = TestClient(app)
    headers = login_new_teacher(client)
    unit_id = create_unit(client, headers)

    saved = client.post(
        "/api/questions",
        json={"unit_id": unit_id, "difficulty": "ふつう", "items": [ITEM, ITEM]},
        headers=headers,
    )

    assert saved.status_code == 201
    assert [question["is_confirmed"] for question in saved.json()] == [False, False]
    unit = client.get("/api/units", headers=headers).json()[0]
    assert unit["question_count"] == 2
    assert unit["confirmed_count"] == 0


@pytest.mark.integration
def test_1件でも条件に合わないと1件も保存されない() -> None:
    client = TestClient(app)
    headers = login_new_teacher(client)
    unit_id = create_unit(client, headers)

    response = client.post(
        "/api/questions",
        json={
            "unit_id": unit_id,
            "difficulty": "ふつう",
            "items": [ITEM, {**ITEM, "answer": "あ" * 201}],
        },
        headers=headers,
    )

    assert response.status_code == 422
    assert "items.1.answer" in response.json()["detail"]["errors"]
    assert client.get("/api/units", headers=headers).json()[0]["question_count"] == 0


@pytest.mark.integration
def test_別の先生の単元には保存も素案作りもできない() -> None:
    client = TestClient(app)
    owner = login_new_teacher(client)
    other = login_new_teacher(client)
    unit_id = create_unit(client, owner)

    save = client.post(
        "/api/questions",
        json={"unit_id": unit_id, "difficulty": "ふつう", "items": [ITEM]},
        headers=other,
    )
    generate = client.post(
        "/api/questions/generate",
        json={"unit_id": unit_id, "difficulty": "ふつう", "aim": "ねらい", "count": 1},
        headers=other,
    )

    assert save.status_code == 404
    assert generate.status_code == 404
    assert client.get("/api/units", headers=owner).json()[0]["question_count"] == 0


@pytest.mark.integration
def test_AI_MOCKでは指定した問題数の素案が返る(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("app.ai.generate_questions.is_ai_mock", lambda: True)
    client = TestClient(app)
    headers = login_new_teacher(client)
    unit_id = create_unit(client, headers)

    response = client.post(
        "/api/questions/generate",
        json={"unit_id": unit_id, "difficulty": "ふつう", "aim": "ねらい", "count": 4},
        headers=headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 4
    assert client.get("/api/units", headers=headers).json()[0]["question_count"] == 0
