import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.mark.integration
def test_テスト用ブランチのデータベースにつながる() -> None:
    response = TestClient(app).get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}
