"""API が受け取るもの・返すものの形（Pydantic）。"""

from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints


class UserCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    username: str = Field(min_length=1, max_length=50)
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


SUBJECT_MAX = 30
GRADE_MAX = 30
UNIT_NAME_MAX = 50

# 前後の空白を取ってから文字数を確かめる。空白だけの入力は空として扱う
Subject = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=SUBJECT_MAX)
]
Grade = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=GRADE_MAX)]
UnitName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=UNIT_NAME_MAX)
]


class UnitCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    subject: Subject
    grade: Grade
    name: UnitName


class UnitUpdate(UnitCreate):
    pass


class UnitRead(BaseModel):
    id: int
    subject: str
    grade: str
    name: str
    created_at: datetime
    question_count: int = 0
    confirmed_count: int = 0


QUESTION_TEXT_MAX = 500
ANSWER_MAX = 200
EXPLANATION_MAX = 500
AIM_MAX = 100
COUNT_MIN = 1
COUNT_MAX = 10

Difficulty = Literal["やさしい", "ふつう", "むずかしい"]

QuestionText = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=QUESTION_TEXT_MAX)
]
Answer = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=ANSWER_MAX)
]
Explanation = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=EXPLANATION_MAX)
]
Aim = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=AIM_MAX)]


class GenerateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    unit_id: int
    difficulty: Difficulty
    aim: Aim
    count: int = Field(ge=COUNT_MIN, le=COUNT_MAX)


class Draft(BaseModel):
    """AI の素案の1問。保存するまでデータに残らない。"""

    question_text: str
    answer: str
    explanation: str


class QuestionItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question_text: QuestionText
    answer: Answer
    explanation: Explanation


class QuestionsCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    unit_id: int
    difficulty: Difficulty
    items: list[QuestionItem] = Field(min_length=1, max_length=COUNT_MAX)


class QuestionUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question_text: QuestionText
    answer: Answer
    explanation: Explanation


COMMENT_MAX = 200
COMMENTS_MAX = 5
AssistKind = Literal["answer", "explanation", "review"]


class AssistRequest(BaseModel):
    """編集中(保存前)の内容。正答・解説は空でもよい(作り直したい項目を空にして頼めるように)。"""

    model_config = ConfigDict(extra="forbid")

    kind: AssistKind
    question_text: QuestionText
    answer: Annotated[str, StringConstraints(strip_whitespace=True, max_length=ANSWER_MAX)] = ""
    explanation: Annotated[
        str, StringConstraints(strip_whitespace=True, max_length=EXPLANATION_MAX)
    ] = ""


class AssistResult(BaseModel):
    """AI の提案。保存するまでデータに残らない。kind に合う項目だけが入る。"""

    kind: AssistKind
    answer: str | None = None
    explanation: str | None = None
    is_reasonable: bool | None = None
    comments: list[str] = []


class ConfirmedUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_confirmed: bool


class QuestionRead(BaseModel):
    id: int
    unit_id: int
    unit_name: str
    difficulty: str
    question_text: str
    answer: str
    explanation: str
    is_confirmed: bool
    created_at: datetime
    updated_at: datetime
