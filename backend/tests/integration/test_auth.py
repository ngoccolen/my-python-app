import uuid

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.mark.integration
def test_登録してログインすると自分の情報が返る() -> None:
    client = TestClient(app)
    username = f"it-{uuid.uuid4().hex}"

    registered = client.post(
        "/api/auth/register",
        json={
            "username": username,
            "email": f"{username}@example.com",
            "password": "password-1234",
        },
    )
    assert registered.status_code == 201

    token = client.post("/api/auth/token", data={"username": username, "password": "password-1234"})
    assert token.status_code == 200
    access_token = token.json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {access_token}"})
    assert me.status_code == 200
    assert me.json()["name"] == username


@pytest.mark.integration
def test_パスワードが違うとログインできない() -> None:
    client = TestClient(app)

    response = client.post(
        "/api/auth/token", data={"username": "nobody", "password": "wrong-password"}
    )

    assert response.status_code == 401
