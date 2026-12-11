"""単元の API。自分の単元だけを扱う。"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth import CurrentUser
from app.db import get_db
from app.messages import DUPLICATE_UNIT, NOT_FOUND
from app.models import Question, Unit
from app.schemas import UnitCreate, UnitRead, UnitUpdate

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


def get_own_unit_read(db: Session, user_id: int, unit_id: int) -> UnitRead:
    row = db.execute(
        select(
            Unit,
            func.count(Question.id),
            func.count(Question.id).filter(Question.is_confirmed.is_(True)),
        )
        .outerjoin(Question, Question.unit_id == Unit.id)
        .where(Unit.id == unit_id, Unit.user_id == user_id)
        .group_by(Unit.id)
    ).first()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)
    unit, question_count, confirmed_count = row
    return UnitRead(
        id=unit.id,
        subject=unit.subject,
        grade=unit.grade,
        name=unit.name,
        created_at=unit.created_at,
        question_count=question_count,
        confirmed_count=confirmed_count,
    )


@router.get("/{unit_id}")
def get_unit(unit_id: int, user: CurrentUser, db: Annotated[Session, Depends(get_db)]) -> UnitRead:
    return get_own_unit_read(db, user.id, unit_id)


@router.put("/{unit_id}")
def update_unit(
    unit_id: int,
    body: UnitUpdate,
    user: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
) -> UnitRead:
    unit = db.scalar(select(Unit).where(Unit.id == unit_id, Unit.user_id == user.id))
    if unit is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)
    unit.subject = body.subject
    unit.grade = body.grade
    unit.name = body.name
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, DUPLICATE_UNIT) from None
    return get_own_unit_read(db, user.id, unit_id)


@router.delete("/{unit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_unit(unit_id: int, user: CurrentUser, db: Annotated[Session, Depends(get_db)]) -> None:
    unit = db.scalar(select(Unit).where(Unit.id == unit_id, Unit.user_id == user.id))
    if unit is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)
    db.delete(unit)
    db.commit()
