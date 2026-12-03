from collections.abc import Iterator
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.auth import get_current_user
from app.db import get_db
from app.main import app
from app.models import User


@pytest.fixture
def client() -> Iterator[TestClient]:
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_ログインしていると自分の情報を返す(client: TestClient) -> None:
    # ユニットテストではログインの仕組みを動かさず、ログインしている人を偽物に置き換える
    app.dependency_overrides[get_current_user] = lambda: User(
        id=1, name="テスト", email="t@example.com", hashed_password="x"
    )

    response = client.get("/api/auth/me")

    assert response.status_code == 200
    assert response.json() == {"id": 1, "name": "テスト", "email": "t@example.com"}


def test_トークンが無いと401を返す(client: TestClient) -> None:
    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_登録できる(client: TestClient) -> None:
    db = MagicMock()
    db.scalar.return_value = None

    def refresh(user: User) -> None:
        user.id = 1

    db.refresh.side_effect = refresh
    app.dependency_overrides[get_db] = lambda: db

    response = client.post(
        "/api/auth/register",
        json={"username": "Teacher1", "password": "password-1234"},
    )

    assert response.status_code == 201
    assert response.json() == {"id": 1, "name": "Teacher1", "email": "teacher1"}
    saved: User = db.add.call_args.args[0]
    assert saved.hashed_password != "password-1234"


def test_同じユーザー名では登録できない(client: TestClient) -> None:
    db = MagicMock()
    db.scalar.return_value = User(id=1, name="teacher1", email="teacher1", hashed_password="x")
    app.dependency_overrides[get_db] = lambda: db

    response = client.post(
        "/api/auth/register",
        json={"username": "Teacher1", "password": "password-1234"},
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "このユーザー名は登録されています。"
