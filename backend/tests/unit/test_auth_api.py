from collections.abc import Iterator
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.auth import get_current_user
from app.db import get_db
from app.main import app
from app.messages import DUPLICATE_EMAIL, DUPLICATE_USERNAME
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
        json={"username": "Teacher1", "email": "Teacher1@Example.com", "password": "password-1234"},
    )

    assert response.status_code == 201
    assert response.json() == {"id": 1, "name": "Teacher1", "email": "teacher1@example.com"}
    saved: User = db.add.call_args.args[0]
    assert saved.hashed_password != "password-1234"


def test_同じユーザー名では登録できない(client: TestClient) -> None:
    db = MagicMock()
    db.scalar.return_value = User(id=1, name="teacher1", email="a@example.com", hashed_password="x")
    app.dependency_overrides[get_db] = lambda: db

    response = client.post(
        "/api/auth/register",
        json={"username": "Teacher1", "email": "b@example.com", "password": "password-1234"},
    )

    assert response.status_code == 409
    assert response.json()["detail"] == DUPLICATE_USERNAME


def test_同じメールアドレスでは登録できない(client: TestClient) -> None:
    db = MagicMock()
    db.scalar.side_effect = [None, User(id=1, name="x", email="b@example.com", hashed_password="x")]
    app.dependency_overrides[get_db] = lambda: db

    response = client.post(
        "/api/auth/register",
        json={"username": "Teacher2", "email": "B@example.com", "password": "password-1234"},
    )

    assert response.status_code == 409
    assert response.json()["detail"] == DUPLICATE_EMAIL


def test_メールアドレスの形が違うと項目の下に理由を返す(client: TestClient) -> None:
    response = client.post(
        "/api/auth/register",
        json={"username": "Teacher1", "email": "not-an-email", "password": "password-1234"},
    )

    assert response.status_code == 422
    assert response.json()["detail"]["errors"] == {"email": "メールアドレスの形で入れてください。"}
