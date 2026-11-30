from collections.abc import Iterator

import httpx2
import openai
import pytest

from app.ai.client import get_model, is_ai_mock
from app.settings import get_settings


@pytest.fixture(autouse=True)
def clear_settings() -> Iterator[None]:
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_AI_MOCKがtrueのときだけtrueを返す(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("AI_MOCK", "true")
    assert is_ai_mock() is True

    get_settings.cache_clear()
    monkeypatch.setenv("AI_MOCK", "false")
    assert is_ai_mock() is False


def test_OPENAI_MODELが無いとエラーにする(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENV_FILE", "does-not-exist.env")
    monkeypatch.setenv("OPENAI_MODEL", "")

    with pytest.raises(RuntimeError, match="OPENAI_MODEL"):
        get_model()


def test_例_テストでOpenAIのエラーを作る() -> None:
    # テストで OpenAI のエラーを作るときの例。OpenAI の SDK 3.x は httpx ではなく httpx2 を使う
    # （httpx で作ると mypy で落ちる）
    request = httpx2.Request("POST", "https://api.openai.com/v1/responses")
    timeout = openai.APITimeoutError(request=request)
    status = openai.APIStatusError(
        "error", response=httpx2.Response(500, request=request), body=None
    )

    assert isinstance(timeout, openai.APIError)
    assert isinstance(status, openai.APIError)
