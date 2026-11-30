from collections.abc import Iterator
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.db import get_db
from app.main import app


@pytest.fixture
def fake_db() -> Iterator[MagicMock]:
    # ユニットテストではデータベースにつながず、セッションを偽物に置き換える
    db = MagicMock()
    app.dependency_overrides[get_db] = lambda: db
    yield db
    app.dependency_overrides.clear()


def test_データベースにつながると200とokを返す(fake_db: MagicMock) -> None:
    response = TestClient(app).get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}


def test_データベースにつながらないと503を返す(fake_db: MagicMock) -> None:
    fake_db.execute.side_effect = Exception("connection failed")

    response = TestClient(app).get("/api/health")

    assert response.status_code == 503
    assert response.json() == {"status": "error", "database": "error"}
