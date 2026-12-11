from collections.abc import Iterator
from datetime import UTC, datetime
from typing import Any
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError

from app.auth import get_current_user
from app.db import get_db
from app.main import app
from app.messages import DUPLICATE_UNIT, NOT_FOUND
from app.models import Unit, User

VALID = {"subject": "数学", "grade": "中学2年", "name": "連立方程式の利用"}


@pytest.fixture
def client() -> Iterator[TestClient]:
    app.dependency_overrides[get_current_user] = lambda: User(
        id=7, name="t", email="t", hashed_password="x"
    )
    yield TestClient(app)
    app.dependency_overrides.clear()


def use_db(db: MagicMock) -> None:
    app.dependency_overrides[get_db] = lambda: db


def make_unit(unit_id: int, **values: Any) -> Unit:
    return Unit(
        id=unit_id,
        user_id=7,
        created_at=datetime(2026, 11, 23, 5, 30, tzinfo=UTC),
        **{**VALID, **values},
    )


def test_ログインしていないと一覧は401(client: TestClient) -> None:
    app.dependency_overrides.pop(get_current_user)

    assert client.get("/api/units").status_code == 401
    assert client.post("/api/units", json=VALID).status_code == 401


def test_一覧は単元と問題数を返す(client: TestClient) -> None:
    db = MagicMock()
    db.execute.return_value = [(make_unit(2, name="新しい単元"), 3, 1), (make_unit(1), 0, 0)]
    use_db(db)

    response = client.get("/api/units")

    assert response.status_code == 200
    body = response.json()
    assert [unit["name"] for unit in body] == ["新しい単元", "連立方程式の利用"]
    assert body[0]["question_count"] == 3
    assert body[0]["confirmed_count"] == 1
    assert body[1]["question_count"] == 0
    assert body[0]["created_at"].startswith("2026-11-23T05:30:00")


def sql_of_list_request(client: TestClient, query: str) -> str:
    db = MagicMock()
    db.execute.return_value = []
    use_db(db)
    assert client.get(f"/api/units{query}").status_code == 200
    statement = db.execute.call_args.args[0]
    return str(statement)


def test_一覧は自分の単元だけを新しい順に最大50件取る(client: TestClient) -> None:
    sql = sql_of_list_request(client, "")

    assert "units.user_id = :user_id_1" in sql
    assert "ORDER BY units.created_at DESC, units.id DESC" in sql
    assert "LIMIT :param_1" in sql


def test_科目と学年で絞り込む(client: TestClient) -> None:
    sql = sql_of_list_request(client, "?subject=数学&grade=中学2年")

    assert "units.subject = " in sql
    assert "units.grade = " in sql


def test_空の絞り込みは指定なしとして扱う(client: TestClient) -> None:
    sql = sql_of_list_request(client, "?subject=&grade=")

    assert "units.subject" not in sql.split("WHERE")[1]
    assert "units.grade" not in sql.split("WHERE")[1]


def fill_on_refresh(unit: Unit) -> None:
    unit.id = 1
    unit.created_at = datetime(2026, 11, 23, 5, 30, tzinfo=UTC)


def test_登録できる(client: TestClient) -> None:
    db = MagicMock()
    db.refresh.side_effect = fill_on_refresh
    use_db(db)

    response = client.post("/api/units", json={**VALID, "name": "  連立方程式の利用  "})

    assert response.status_code == 201
    assert response.json()["name"] == "連立方程式の利用"
    saved: Unit = db.add.call_args.args[0]
    assert saved.user_id == 7
    assert saved.name == "連立方程式の利用"


def test_空の項目は項目ごとの理由を返す(client: TestClient) -> None:
    response = client.post("/api/units", json={"subject": "", "grade": "   ", "name": ""})

    assert response.status_code == 422
    assert response.json() == {
        "detail": {
            "errors": {
                "subject": "入力してください。",
                "grade": "入力してください。",
                "name": "入力してください。",
            }
        }
    }


def test_文字数の上限を超えると理由を返す(client: TestClient) -> None:
    response = client.post(
        "/api/units", json={"subject": "あ" * 31, "grade": "あ" * 31, "name": "あ" * 51}
    )

    assert response.status_code == 422
    assert response.json()["detail"]["errors"] == {
        "subject": "30文字までにしてください。",
        "grade": "30文字までにしてください。",
        "name": "50文字までにしてください。",
    }


def test_上限ちょうどの文字数は登録できる(client: TestClient) -> None:
    db = MagicMock()
    db.refresh.side_effect = fill_on_refresh
    use_db(db)

    response = client.post(
        "/api/units", json={"subject": "あ" * 30, "grade": "あ" * 30, "name": "あ" * 50}
    )

    assert response.status_code == 201


def test_クライアントがuser_idを送ると受け付けない(client: TestClient) -> None:
    response = client.post("/api/units", json={**VALID, "user_id": 1})

    assert response.status_code == 422
    assert "user_id" in response.json()["detail"]["errors"]


def test_同じ単元を重ねて登録すると409(client: TestClient) -> None:
    db = MagicMock()
    db.commit.side_effect = IntegrityError("insert", {}, Exception("duplicate"))
    use_db(db)

    response = client.post("/api/units", json=VALID)

    assert response.status_code == 409
    assert response.json()["detail"] == DUPLICATE_UNIT
    db.rollback.assert_called_once()


def test_単元の取得は自分の単元と問題数を返す(client: TestClient) -> None:
    db = MagicMock()
    db.execute.return_value.first.return_value = (make_unit(3), 4, 2)
    use_db(db)

    response = client.get("/api/units/3")

    assert response.status_code == 200
    assert response.json()["question_count"] == 4
    assert response.json()["confirmed_count"] == 2


def test_存在しない単元や他人の単元は404(client: TestClient) -> None:
    db = MagicMock()
    db.execute.return_value.first.return_value = None
    db.scalar.return_value = None
    use_db(db)

    assert client.get("/api/units/3").status_code == 404
    assert client.put("/api/units/3", json=VALID).status_code == 404
    assert client.delete("/api/units/3").status_code == 404
    assert client.get("/api/units/3").json()["detail"] == NOT_FOUND


def test_単元を直せる(client: TestClient) -> None:
    unit = make_unit(3)
    db = MagicMock()
    db.scalar.return_value = unit
    db.execute.return_value.first.return_value = (unit, 0, 0)
    use_db(db)

    response = client.put("/api/units/3", json={**VALID, "name": "  新しい名前  "})

    assert response.status_code == 200
    assert unit.name == "新しい名前"
    db.commit.assert_called_once()


def test_直した内容が重複すると409(client: TestClient) -> None:
    db = MagicMock()
    db.scalar.return_value = make_unit(3)
    db.commit.side_effect = IntegrityError("update", {}, Exception("duplicate"))
    use_db(db)

    response = client.put("/api/units/3", json=VALID)

    assert response.status_code == 409
    assert response.json()["detail"] == DUPLICATE_UNIT
    db.rollback.assert_called_once()


def test_単元の編集も入力条件を確認する(client: TestClient) -> None:
    response = client.put("/api/units/3", json={"subject": "", "grade": "あ" * 31, "name": "x"})

    assert response.status_code == 422
    assert set(response.json()["detail"]["errors"]) == {"subject", "grade"}


def test_単元を削除できる(client: TestClient) -> None:
    unit = make_unit(3)
    db = MagicMock()
    db.scalar.return_value = unit
    use_db(db)

    response = client.delete("/api/units/3")

    assert response.status_code == 204
    db.delete.assert_called_once_with(unit)
    db.commit.assert_called_once()
