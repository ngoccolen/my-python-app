"""ログインの土台（FastAPI の公式チュートリアルの方法: PyJWT と pwdlib）。"""

from datetime import UTC, datetime, timedelta

import jwt
from pwdlib import PasswordHash

from app.settings import get_settings

ALGORITHM = "HS256"

password_hash = PasswordHash.recommended()
# 利用者が見つからないときも同じ時間がかかるように、ダミーのハッシュで確かめる
DUMMY_HASH = password_hash.hash("dummy-password")


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, hashed: str | None) -> bool:
    if hashed is None:
        password_hash.verify(password, DUMMY_HASH)
        return False
    return password_hash.verify(password, hashed)


def _secret() -> str:
    secret = get_settings().jwt_secret
    if len(secret) < 32:
        raise RuntimeError(
            "JWT_SECRET が設定されていないか、短すぎます（32文字以上）。"
            "backend/.env を確認してください。"
        )
    return secret


def create_access_token(user_id: int) -> str:
    expire = datetime.now(UTC) + timedelta(minutes=get_settings().access_token_expire_minutes)
    return jwt.encode({"sub": str(user_id), "exp": expire}, _secret(), algorithm=ALGORITHM)


def decode_access_token(token: str) -> int | None:
    """トークンが正しければ利用者の id を返す。正しくなければ None。"""
    try:
        payload = jwt.decode(token, _secret(), algorithms=[ALGORITHM])
    except jwt.InvalidTokenError:
        return None
    sub = payload.get("sub")
    return int(sub) if isinstance(sub, str) and sub.isdigit() else None
