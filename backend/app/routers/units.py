"""単元の API。自分の単元だけを扱う。"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import CurrentUser
from app.db import get_db
from app.messages import DUPLICATE_UNIT
from app.models import Question, Unit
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
    # 問題数と確認済み数は、結合した1回の集計で求める(1件ずつ数えない)
    query = (
        select(
            Unit,
            func.count(Question.id),
            func.count(Question.id).filter(Question.is_confirmed.is_(True)),
        )
        .outerjoin(Question, Question.unit_id == Unit.id)
        .where(Unit.user_id == user.id)
        .group_by(Unit.id)
    )
    # 空の値は「指定なし」。科目・学年/レベルは完全一致で絞り込む
    if subject:
        query = query.where(Unit.subject == subject)
    if grade:
        query = query.where(Unit.grade == grade)
    query = query.order_by(Unit.created_at.desc(), Unit.id.desc()).limit(MAX_UNITS)
    return [
        UnitRead(
            id=unit.id,
            subject=unit.subject,
            grade=unit.grade,
            name=unit.name,
            created_at=unit.created_at,
            question_count=question_count,
            confirmed_count=confirmed_count,
        )
        for unit, question_count, confirmed_count in db.execute(query)
    ]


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
