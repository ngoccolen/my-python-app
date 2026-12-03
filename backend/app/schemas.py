"""API が受け取るもの・返すものの形（Pydantic）。"""

from datetime import datetime
from typing import Annotated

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


class UnitRead(BaseModel):
    id: int
    subject: str
    grade: str
    name: str
    created_at: datetime
    # 問題の表(questions)は工程2で作る。それまでは 0 を返す
    question_count: int = 0
    confirmed_count: int = 0
