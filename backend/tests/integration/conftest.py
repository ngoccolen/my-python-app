import os
from collections.abc import Iterator
from pathlib import Path

import pytest

from app.db import get_engine
from app.settings import get_settings


@pytest.fixture(autouse=True, scope="session")
def use_test_branch() -> Iterator[None]:
    """統合テストは、Neon の test ブランチ（backend/.env.test）に接続する。"""
    if not Path(".env.test").exists():
        pytest.fail(".env.test がありません。.env.test.example をコピーして作ってください。")
    os.environ["ENV_FILE"] = ".env.test"
    get_settings.cache_clear()
    get_engine.cache_clear()
    yield
    get_settings.cache_clear()
    get_engine.cache_clear()
