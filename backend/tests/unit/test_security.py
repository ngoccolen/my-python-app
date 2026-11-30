from collections.abc import Iterator

import pytest

from app.security import create_access_token, decode_access_token, hash_password, verify_password
from app.settings import get_settings


@pytest.fixture(autouse=True)
def jwt_secret(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    monkeypatch.setenv("JWT_SECRET", "x" * 32)
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_パスワードのハッシュを確かめられる() -> None:
    hashed = hash_password("password-1234")

    assert hashed != "password-1234"
    assert verify_password("password-1234", hashed) is True
    assert verify_password("wrong-password", hashed) is False


def test_利用者がいないときはFalseを返す() -> None:
    assert verify_password("password-1234", None) is False


def test_トークンから利用者のidを取り出せる() -> None:
    token = create_access_token(42)

    assert decode_access_token(token) == 42


def test_正しくないトークンはNoneを返す() -> None:
    assert decode_access_token("not-a-token") is None
