"""単元の API。自分の単元だけを扱う。"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import CurrentUser
from app.db import get_db
from app.messages import DUPLICATE_UNIT
from app.models import Unit
from app.schemas import UnitCreate, UnitRead

router = APIRouter(prefix="/api/units", tags=["units"])

MAX_UNITS = 50


@router.get("")
def list_units(
    user: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
    subject: str | None = None,
    grade: str | None = None,
) -> list[UnitRead]:
    query = select(Unit).where(Unit.user_id == user.id)
    # 空の値は「指定なし」。科目・学年/レベルは完全一致で絞り込む
    if subject:
        query = query.where(Unit.subject == subject)
    if grade:
        query = query.where(Unit.grade == grade)
    query = query.order_by(Unit.created_at.desc(), Unit.id.desc()).limit(MAX_UNITS)
    return [UnitRead.model_validate(unit, from_attributes=True) for unit in db.scalars(query)]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_unit(
    body: UnitCreate, user: CurrentUser, db: Annotated[Session, Depends(get_db)]
) -> UnitRead:
    unit = Unit(user_id=user.id, subject=body.subject, grade=body.grade, name=body.name)
    db.add(unit)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, DUPLICATE_UNIT) from None
    db.refresh(unit)
    return UnitRead.model_validate(unit, from_attributes=True)
