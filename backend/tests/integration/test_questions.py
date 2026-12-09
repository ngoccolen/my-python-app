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


def save_questions(
    client: TestClient, headers: dict[str, str], unit_id: int, difficulty: str, count: int
) -> list[int]:
    response = client.post(
        "/api/questions",
        json={"unit_id": unit_id, "difficulty": difficulty, "items": [ITEM] * count},
        headers=headers,
    )
    assert response.status_code == 201
    return [int(question["id"]) for question in response.json()]


@pytest.mark.integration
def test_問題一覧は新しい順で絞り込める() -> None:
    client = TestClient(app)
    headers = login_new_teacher(client)
    unit_id = create_unit(client, headers)
    easy = save_questions(client, headers, unit_id, "やさしい", 1)
    normal = save_questions(client, headers, unit_id, "ふつう", 1)
    client.patch(
        f"/api/questions/{normal[0]}/confirmed", json={"is_confirmed": True}, headers=headers
    )

    everything = client.get("/api/questions", headers=headers).json()
    only_easy = client.get("/api/questions?difficulty=やさしい", headers=headers).json()
    only_confirmed = client.get("/api/questions?confirmed=true", headers=headers).json()
    only_unconfirmed = client.get("/api/questions?confirmed=false", headers=headers).json()

    assert [q["id"] for q in everything] == [normal[0], easy[0]]
    assert everything[0]["unit_name"] == UNIT["name"]
    assert [q["id"] for q in only_easy] == easy
    assert [q["id"] for q in only_confirmed] == normal
    assert [q["id"] for q in only_unconfirmed] == easy


@pytest.mark.integration
def test_確認済みを切り替えると単元の確認済み数に反映される() -> None:
    client = TestClient(app)
    headers = login_new_teacher(client)
    unit_id = create_unit(client, headers)
    question_id = save_questions(client, headers, unit_id, "ふつう", 1)[0]
    path = f"/api/questions/{question_id}/confirmed"

    on = client.patch(path, json={"is_confirmed": True}, headers=headers)
    count_on = client.get("/api/units", headers=headers).json()[0]["confirmed_count"]
    off = client.patch(path, json={"is_confirmed": False}, headers=headers)
    count_off = client.get("/api/units", headers=headers).json()[0]["confirmed_count"]

    assert on.json()["is_confirmed"] is True
    assert count_on == 1
    assert off.json()["is_confirmed"] is False
    assert count_off == 0


@pytest.mark.integration
def test_別の先生の問題は一覧に出ず切り替えもできない() -> None:
    client = TestClient(app)
    owner = login_new_teacher(client)
    other = login_new_teacher(client)
    unit_id = create_unit(client, owner)
    question_id = save_questions(client, owner, unit_id, "ふつう", 1)[0]

    listed = client.get("/api/questions", headers=other)
    by_unit = client.get(f"/api/questions?unit_id={unit_id}", headers=other)
    patched = client.patch(
        f"/api/questions/{question_id}/confirmed", json={"is_confirmed": True}, headers=other
    )

    assert listed.json() == []
    assert by_unit.status_code == 404
    assert patched.status_code == 404
    assert client.get("/api/questions", headers=owner).json()[0]["is_confirmed"] is False
