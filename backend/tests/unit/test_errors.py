from collections.abc import Iterator
from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Any, Literal, Self
from unittest.mock import MagicMock

import pytest
from fastapi import FastAPI, Query
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field, FutureDate, PastDate, field_validator, model_validator

from app.db import get_db
from app.errors import add_error_handlers
from app.main import app as main_app

# 入力の誤り（422）の形を、テスト用の小さな API で確かめる（データベースは使わない）
app = FastAPI()
add_error_handlers(app)


class Line(BaseModel):
    qty: int = Field(ge=1)


class ItemCreate(BaseModel):
    name: str = Field(min_length=1, max_length=10)
    count: int = Field(default=1, ge=1, le=5)
    kind: Literal["a", "b"] = "a"
    day: date | None = None
    at: datetime | None = None
    price: int | None = Field(default=None, gt=0, lt=100)
    weight: float | None = None
    amount: Decimal | None = None
    step: int | None = Field(default=None, multiple_of=5)
    code: str | None = Field(default=None, pattern=r"^[A-Z]{3}$")
    future: FutureDate | None = None
    past: PastDate | None = None
    lines: list[Line] = []
    start: int = 0
    end: int = 0

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("空白だけにはできません。")
        return value

    @model_validator(mode="after")
    def start_before_end(self) -> Self:
        if self.start > self.end:
            raise ValueError("始まりは終わりより前にしてください。")
        return self


@app.post("/items")
def create_item(body: ItemCreate) -> dict[str, str]:
    return {"name": body.name}


@app.get("/items/{item_id}")
def read_item(item_id: int, page: Annotated[int, Query(ge=1)] = 1) -> dict[str, int]:
    return {"id": item_id, "page": page}


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)


def errors(response: Any) -> dict[str, str]:
    assert response.status_code == 422
    result: dict[str, str] = response.json()["detail"]["errors"]
    return result


def post(client: TestClient, **fields: Any) -> dict[str, str]:
    return errors(client.post("/items", json={"name": "a", **fields}))


def test_正しい入力なら保存できる(client: TestClient) -> None:
    assert client.post("/items", json={"name": "a"}).status_code == 200


def test_入力が無い項目は_入力してくださいを返す(client: TestClient) -> None:
    assert errors(client.post("/items", json={})) == {"name": "入力してください。"}


def test_空の文字は_入力してくださいを返す(client: TestClient) -> None:
    assert post(client, name="") == {"name": "入力してください。"}


def test_field_validatorの文を_そのまま返す(client: TestClient) -> None:
    assert post(client, name="  ") == {"name": "空白だけにはできません。"}


def test_いくつかの項目を合わせた検証の誤りは_formに返す(client: TestClient) -> None:
    assert post(client, start=2, end=1) == {"form": "始まりは終わりより前にしてください。"}


def test_長すぎる文字は_何文字までかを返す(client: TestClient) -> None:
    assert post(client, name="あ" * 11) == {"name": "10文字までにしてください。"}


@pytest.mark.parametrize(
    ("fields", "expected"),
    [
        ({"count": 0}, {"count": "1以上の数を入れてください。"}),
        ({"count": 6}, {"count": "5以下の数を入れてください。"}),
        ({"count": "x"}, {"count": "数を入れてください。"}),
        ({"count": 1.5}, {"count": "整数を入れてください。"}),
        ({"price": 0}, {"price": "0より大きい数を入れてください。"}),
        ({"price": 100}, {"price": "100より小さい数を入れてください。"}),
        ({"weight": "x"}, {"weight": "数を入れてください。"}),
        ({"amount": "x"}, {"amount": "数を入れてください。"}),
        ({"step": 3}, {"step": "5の倍数を入れてください。"}),
    ],
)
def test_数の誤りは_その理由を返す(
    client: TestClient, fields: dict[str, Any], expected: dict[str, str]
) -> None:
    assert post(client, **fields) == expected


def test_決まった形でない文字は_形の理由を返す(client: TestClient) -> None:
    assert post(client, code="abc") == {"code": "決まった形で入れてください。"}


def test_決まった値の外は_一覧から選んでくださいを返す(client: TestClient) -> None:
    assert post(client, kind="c") == {"kind": "一覧から選んでください。"}


def test_日付と日時は_別の理由を返す(client: TestClient) -> None:
    assert post(client, day="x", at="x") == {
        "day": "日付を入れてください。",
        "at": "日時を入れてください。",
    }


def test_未来と過去の日付は_その理由を返す(client: TestClient) -> None:
    assert post(client, future="2000-01-01", past="2999-01-01") == {
        "future": "今日より後の日を入れてください。",
        "past": "今日より前の日を入れてください。",
    }


def test_一覧の中の項目は_場所をつないだ名前で返す(client: TestClient) -> None:
    assert post(client, lines=[{"qty": 1}, {"qty": 0}]) == {
        "lines.1.qty": "1以上の数を入れてください。"
    }


def test_URLとクエリの誤りも_場所の名前を外して返す(client: TestClient) -> None:
    assert errors(client.get("/items/x?page=0")) == {
        "item_id": "数を入れてください。",
        "page": "1以上の数を入れてください。",
    }


def test_いくつも間違えると_全部の項目の理由を返す(client: TestClient) -> None:
    assert set(post(client, name="", count=9)) == {"name", "count"}


def test_JSONの形が壊れているときは_formに理由を返す(client: TestClient) -> None:
    response = client.post("/items", content="{", headers={"Content-Type": "application/json"})

    assert errors(response) == {"form": "送った内容の形が正しくありません。"}


@pytest.fixture
def main_client() -> Iterator[TestClient]:
    # データベースには触らない（get_db を偽物に置き換える）
    main_app.dependency_overrides[get_db] = lambda: MagicMock()
    yield TestClient(main_app)
    main_app.dependency_overrides.clear()


def test_登録のAPIも_項目ごとに日本語の理由を返す(main_client: TestClient) -> None:
    response = main_client.post(
        "/api/auth/register", json={"name": "", "email": "x", "password": "short"}
    )

    assert errors(response) == {
        "name": "入力してください。",
        "email": "メールアドレスの形で入れてください。",
        "password": "8文字以上にしてください。",
    }
