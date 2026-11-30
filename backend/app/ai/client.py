from functools import lru_cache

from openai import OpenAI

from app.settings import get_settings


@lru_cache
def get_openai() -> OpenAI:
    """OpenAI のクライアント。

    画面で利用者を待たせすぎないように、タイムアウトを30秒、再試行を1回にしている。
    （SDK の既定は10分・2回）
    API キーは .env の OPENAI_API_KEY から読んで渡す（.env の値は os.environ には入らないため）。
    """
    return OpenAI(api_key=get_settings().openai_api_key, timeout=30.0, max_retries=1)


def get_model() -> str:
    """使うモデル。

    教材にモデル名を書かないため、メンターが指定したものを .env の OPENAI_MODEL に入れる。
    """
    model = get_settings().openai_model
    if not model:
        raise RuntimeError("OPENAI_MODEL が設定されていません。backend/.env を確認してください。")
    return model


def is_ai_mock() -> bool:
    """AI_MOCK=true のときは OpenAI を呼ばず、決まった出力を返す（E2E テストで使う）。"""
    return get_settings().ai_mock
