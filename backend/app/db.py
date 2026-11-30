from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.settings import get_settings


class Base(DeclarativeBase):
    """テーブルのクラスは、すべてこのクラスを継承する（app/models.py に書く）。"""


def to_sqlalchemy_url(url: str) -> str:
    """Neon の接続文字列（postgresql://...）を、psycopg 3 を使う形（postgresql+psycopg://...）にする。"""
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url.removeprefix("postgresql://")
    return url


@lru_cache
def get_engine() -> Engine:
    url = get_settings().database_url
    if not url:
        raise RuntimeError("DATABASE_URL が設定されていません。backend/.env を確認してください。")
    # Neon は5分使わないと止まるので、使う前に接続が生きているかを確かめる（pool_pre_ping）
    return create_engine(to_sqlalchemy_url(url), pool_pre_ping=True)


def get_db() -> Iterator[Session]:
    """API の関数に、データベースのセッションを渡す（FastAPI の Depends で使う）。"""
    session = sessionmaker(bind=get_engine())()
    try:
        yield session
    finally:
        session.close()
