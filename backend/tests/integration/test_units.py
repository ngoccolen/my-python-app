import uuid

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.messages import DUPLICATE_UNIT


def login_new_teacher(client: TestClient) -> dict[str, str]:
    username = f"it-{uuid.uuid4().hex}"
    client.post(
        "/api/auth/register",
        json={
            "username": username,
            "email": f"{username}@example.com",
            "password": "password-1234",
        },
    )
    token = client.post("/api/auth/token", data={"username": username, "password": "password-1234"})
    return {"Authorization": f"Bearer {token.json()['access_token']}"}


@pytest.mark.integration
def test_単元を登録すると新しい順の一覧に出る() -> None:
    client = TestClient(app)
    headers = login_new_teacher(client)
    first = {"subject": "統合テスト科目", "grade": "統合テスト学年", "name": "統合テスト単元1"}
    second = {**first, "name": "統合テスト単元2"}

    assert client.post("/api/units", json=first, headers=headers).status_code == 201
    created = client.post("/api/units", json=second, headers=headers)
    assert created.status_code == 201

    listed = client.get("/api/units", headers=headers)
    assert listed.status_code == 200
    body = listed.json()
    assert [unit["name"] for unit in body] == ["統合テスト単元2", "統合テスト単元1"]
    assert body[0]["question_count"] == 0
    assert body[0]["confirmed_count"] == 0
    assert body[0]["id"] == created.json()["id"]


@pytest.mark.integration
def test_科目や学年で絞り込める() -> None:
    client = TestClient(app)
    headers = login_new_teacher(client)
    units = [
        {"subject": "数学テスト", "grade": "学年A", "name": "単元1"},
        {"subject": "数学テスト", "grade": "学年B", "name": "単元2"},
        {"subject": "理科テスト", "grade": "学年A", "name": "単元3"},
    ]
    for unit in units:
        client.post("/api/units", json=unit, headers=headers)

    by_subject = client.get("/api/units", params={"subject": "数学テスト"}, headers=headers)
    by_both = client.get(
        "/api/units", params={"subject": "数学テスト", "grade": "学年A"}, headers=headers
    )

    assert {unit["name"] for unit in by_subject.json()} == {"単元1", "単元2"}
    assert [unit["name"] for unit in by_both.json()] == ["単元1"]


@pytest.mark.integration
def test_同じ単元を重ねて登録すると409になり別の先生なら登録できる() -> None:
    client = TestClient(app)
    headers = login_new_teacher(client)
    unit = {"subject": "重複テスト科目", "grade": "重複テスト学年", "name": "重複テスト単元"}

    assert client.post("/api/units", json=unit, headers=headers).status_code == 201
    duplicate = client.post("/api/units", json=unit, headers=headers)
    other = client.post("/api/units", json=unit, headers=login_new_teacher(client))

    assert duplicate.status_code == 409
    assert duplicate.json()["detail"] == DUPLICATE_UNIT
    assert other.status_code == 201
    assert len(client.get("/api/units", headers=headers).json()) == 1


@pytest.mark.integration
def test_別の先生の単元は一覧に出ない() -> None:
    client = TestClient(app)
    owner = login_new_teacher(client)
    other = login_new_teacher(client)
    unit = {"subject": "他人テスト科目", "grade": "他人テスト学年", "name": "他人テスト単元"}
    client.post("/api/units", json=unit, headers=owner)

    assert client.get("/api/units", headers=other).json() == []


@pytest.mark.integration
def test_入力が条件に合わないと保存できない() -> None:
    client = TestClient(app)
    headers = login_new_teacher(client)

    response = client.post(
        "/api/units", json={"subject": "", "grade": "あ" * 31, "name": "あ" * 51}, headers=headers
    )

    assert response.status_code == 422
    assert set(response.json()["detail"]["errors"]) == {"subject", "grade", "name"}
    assert client.get("/api/units", headers=headers).json() == []


@pytest.mark.integration
def test_ログインしていないと単元一覧を開けない() -> None:
    assert TestClient(app).get("/api/units").status_code == 401


@pytest.mark.integration
def test_単元を直して削除すると問題もまとめて消える() -> None:
    client = TestClient(app)
    headers = login_new_teacher(client)
    other = login_new_teacher(client)
    a = client.post(
        "/api/units", json={"subject": "数学", "grade": "中2", "name": "A"}, headers=headers
    ).json()
    b = client.post(
        "/api/units", json={"subject": "数学", "grade": "中2", "name": "B"}, headers=headers
    ).json()

    assert (
        client.put(
            f"/api/units/{a['id']}",
            json={"subject": "数学", "grade": "中2", "name": "B"},
            headers=headers,
        ).status_code
        == 409
    )
    fixed = client.put(
        f"/api/units/{a['id']}",
        json={"subject": "数学", "grade": "中2", "name": "A2"},
        headers=headers,
    )
    assert fixed.status_code == 200
    assert fixed.json()["name"] == "A2"

    assert client.get(f"/api/units/{a['id']}", headers=other).status_code == 404
    assert client.delete(f"/api/units/{a['id']}", headers=other).status_code == 404

    assert client.delete(f"/api/units/{b['id']}", headers=headers).status_code == 204
    assert client.get(f"/api/units/{b['id']}", headers=headers).status_code == 404
