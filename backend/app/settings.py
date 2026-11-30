import os
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """環境変数と .env から読む設定。

    通常は backend/.env を読む。統合テストと E2E テストでは ENV_FILE=.env.test を付けて、
    Neon の test ブランチを使う。
    """

    model_config = SettingsConfigDict(extra="ignore")

    # Neon の接続文字列。アプリはプール接続（ホスト名に -pooler が付く）を使う
    database_url: str = ""
    # マイグレーション（Alembic）は直接接続（-pooler が付かない）を使う
    database_url_unpooled: str = ""

    openai_api_key: str = ""
    # 使うモデル。教材にモデル名を書かないため、メンターが指定したものを .env に入れる
    openai_model: str = ""
    # true にすると、OpenAI を呼ばずに決まった出力を返す（テストで使う）
    ai_mock: bool = False

    # ログインのトークン（JWT）に署名する秘密の文字列。32文字以上のランダムな文字列にする
    jwt_secret: str = ""
    # ログインのトークンの有効期限（分）
    access_token_expire_minutes: int = 60 * 8


@lru_cache
def get_settings() -> Settings:
    env_file = os.environ.get("ENV_FILE", ".env")
    return Settings(_env_file=env_file)
