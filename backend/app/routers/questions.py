"""問題の API。自分の単元・問題だけを扱う。"""

import logging
from datetime import UTC, datetime
from typing import Annotated, Literal

import openai
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.assist_question import assist_question
from app.ai.generate_questions import AIOutputError, generate_questions
from app.auth import CurrentUser
from app.db import get_db
from app.messages import AI_FAILED, AI_TIMEOUT, NOT_FOUND
from app.models import Question, Unit
from app.schemas import (
    AssistRequest,
    AssistResult,
    ConfirmedUpdate,
    Difficulty,
    Draft,
    GenerateRequest,
    QuestionRead,
    QuestionsCreate,
    QuestionUpdate,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/questions", tags=["questions"])

MAX_QUESTIONS = 50


def to_read(question: Question, unit_name: str) -> QuestionRead:
    return QuestionRead(
        id=question.id,
        unit_id=question.unit_id,
        unit_name=unit_name,
        difficulty=question.difficulty,
        question_text=question.question_text,
        answer=question.answer,
        explanation=question.explanation,
        is_confirmed=question.is_confirmed,
        created_at=question.created_at,
        updated_at=question.updated_at,
    )


def get_own_unit(db: Session, user_id: int, unit_id: int) -> Unit:
    unit = db.scalar(select(Unit).where(Unit.id == unit_id, Unit.user_id == user_id))
    if unit is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)
    return unit


@router.post("/generate")
def generate(
    body: GenerateRequest, user: CurrentUser, db: Annotated[Session, Depends(get_db)]
) -> list[Draft]:
    unit = get_own_unit(db, user.id, body.unit_id)
    try:
        return generate_questions(
            subject=unit.subject,
            grade=unit.grade,
            unit_name=unit.name,
            difficulty=body.difficulty,
            aim=body.aim,
            count=body.count,
        )
    except openai.APITimeoutError:
        logger.exception("AI の呼び出しが時間切れになりました")
        raise HTTPException(status.HTTP_504_GATEWAY_TIMEOUT, AI_TIMEOUT) from None
    except openai.OpenAIError, ValidationError, RuntimeError, AIOutputError:
        logger.exception("AI で素案を作れませんでした")
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, AI_FAILED) from None


@router.post("/{question_id}/assist")
def assist(
    question_id: int,
    body: AssistRequest,
    user: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
) -> AssistResult:
    row = db.execute(
        select(Question, Unit)
        .join(Unit, Unit.id == Question.unit_id)
        .where(Question.id == question_id, Question.user_id == user.id)
    ).first()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)
    question, unit = row
    try:
        return assist_question(
            kind=body.kind,
            subject=unit.subject,
            grade=unit.grade,
            unit_name=unit.name,
            difficulty=question.difficulty,
            question_text=body.question_text,
            answer=body.answer,
            explanation=body.explanation,
        )
    except openai.APITimeoutError:
        logger.exception("AI の呼び出しが時間切れになりました")
        raise HTTPException(status.HTTP_504_GATEWAY_TIMEOUT, AI_TIMEOUT) from None
    except openai.OpenAIError, ValidationError, RuntimeError, AIOutputError:
        logger.exception("AI で提案を作れませんでした")
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, AI_FAILED) from None


@router.post("", status_code=status.HTTP_201_CREATED)
def create_questions(
    body: QuestionsCreate, user: CurrentUser, db: Annotated[Session, Depends(get_db)]
) -> list[QuestionRead]:
    unit = get_own_unit(db, user.id, body.unit_id)
    now = datetime.now(UTC)
    questions = [
        Question(
            user_id=user.id,
            unit_id=unit.id,
            difficulty=body.difficulty,
            question_text=item.question_text,
            answer=item.answer,
            explanation=item.explanation,
            is_confirmed=False,
            created_at=now,
            updated_at=now,
        )
        for item in body.items
    ]
    db.add_all(questions)
    db.commit()
    for question in questions:
        db.refresh(question)
    return [to_read(question, unit.name) for question in questions]


@router.get("")
def list_questions(
    user: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
    unit_id: int | None = None,
    difficulty: Difficulty | Literal[""] = "",
    confirmed: Literal["all", "true", "false", ""] = "all",
) -> list[QuestionRead]:
    query = (
        select(Question, Unit.name)
        .join(Unit, Unit.id == Question.unit_id)
        .where(Question.user_id == user.id)
    )
    if unit_id is not None:
        get_own_unit(db, user.id, unit_id)
        query = query.where(Question.unit_id == unit_id)
    if difficulty:
        query = query.where(Question.difficulty == difficulty)
    if confirmed == "true":
        query = query.where(Question.is_confirmed.is_(True))
    elif confirmed == "false":
        query = query.where(Question.is_confirmed.is_(False))
    query = query.order_by(Question.created_at.desc(), Question.id.desc()).limit(MAX_QUESTIONS)
    return [to_read(question, unit_name) for question, unit_name in db.execute(query)]


def get_own_question(db: Session, user_id: int, question_id: int) -> tuple[Question, str]:
    row = db.execute(
        select(Question, Unit.name)
        .join(Unit, Unit.id == Question.unit_id)
        .where(Question.id == question_id, Question.user_id == user_id)
    ).first()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)
    return row[0], row[1]


@router.get("/{question_id}")
def get_question(
    question_id: int, user: CurrentUser, db: Annotated[Session, Depends(get_db)]
) -> QuestionRead:
    question, unit_name = get_own_question(db, user.id, question_id)
    return to_read(question, unit_name)


@router.put("/{question_id}")
def update_question(
    question_id: int,
    body: QuestionUpdate,
    user: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
) -> QuestionRead:
    question, unit_name = get_own_question(db, user.id, question_id)
    question.question_text = body.question_text
    question.answer = body.answer
    question.explanation = body.explanation
    question.updated_at = datetime.now(UTC)
    db.commit()
    db.refresh(question)
    return to_read(question, unit_name)


@router.delete("/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    question_id: int, user: CurrentUser, db: Annotated[Session, Depends(get_db)]
) -> None:
    question, _ = get_own_question(db, user.id, question_id)
    db.delete(question)
    db.commit()


@router.patch("/{question_id}/confirmed")
def set_confirmed(
    question_id: int,
    body: ConfirmedUpdate,
    user: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
) -> QuestionRead:
    question, unit_name = get_own_question(db, user.id, question_id)
    question.is_confirmed = body.is_confirmed
    question.updated_at = datetime.now(UTC)
    db.commit()
    db.refresh(question)
    return to_read(question, unit_name)
