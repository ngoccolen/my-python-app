"""テーブルの定義。

User は、ログインの土台のテーブル（名前と列は変えない）。
アプリのテーブルは、docs/design.md をもとに、この下に足す。
ログインした人のデータには user_id を持たせる。
日時の列は DateTime(timezone=True) にする（API が日時をタイムゾーン付きで返し、
画面の表示がずれないように）。

例:

    class Item(Base):
        __tablename__ = "items"

        id: Mapped[int] = mapped_column(primary_key=True)
        user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
        name: Mapped[str] = mapped_column(String(100))
        created_at: Mapped[datetime] = mapped_column(
            DateTime(timezone=True), server_default=func.now()
        )
"""

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


# ユーザー名は大文字小文字を区別せず重複させない
Index("ix_users_name_lower", func.lower(User.name), unique=True)


class Unit(Base):
    __tablename__ = "units"
    __table_args__ = (UniqueConstraint("user_id", "subject", "grade", "name"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    subject: Mapped[str] = mapped_column(String(30))
    grade: Mapped[str] = mapped_column(String(30))
    name: Mapped[str] = mapped_column(String(50))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
