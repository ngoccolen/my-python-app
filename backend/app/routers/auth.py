"""登録・ログイン・ログインしている人の API。

ログアウトは、画面がトークンを捨てることで行う（トークンはサーバーに保存していないため）。
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import CurrentUser
from app.db import get_db
from app.messages import DUPLICATE_EMAIL, DUPLICATE_USERNAME
from app.models import User
from app.schemas import Token, UserCreate, UserRead
from app.security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(body: UserCreate, db: Annotated[Session, Depends(get_db)]) -> UserRead:
    # users の列は変えない: name はユーザー名（大文字小文字を区別せず重複不可）、email はメール
    email = body.email.lower()
    if _username_taken(db, body.username):
        raise HTTPException(status.HTTP_409_CONFLICT, DUPLICATE_USERNAME)
    if db.scalar(select(User).where(User.email == email)) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, DUPLICATE_EMAIL)
    user = User(name=body.username, email=email, hashed_password=hash_password(body.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, DUPLICATE_USERNAME) from None
    db.refresh(user)
    return UserRead.model_validate(user)


def _username_taken(db: Session, username: str) -> bool:
    return db.scalar(select(User).where(func.lower(User.name) == username.lower())) is not None


@router.post("/token")
def login(
    form: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: Annotated[Session, Depends(get_db)],
) -> Token:
    user = db.scalar(select(User).where(func.lower(User.name) == form.username.lower()))
    if not verify_password(form.password, user.hashed_password if user else None) or user is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "ユーザー名かパスワードが違います。",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return Token(access_token=create_access_token(user.id))


@router.get("/me")
def me(user: CurrentUser) -> UserRead:
    return UserRead.model_validate(user)
