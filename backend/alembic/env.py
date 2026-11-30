from logging.config import fileConfig

from sqlalchemy import create_engine, pool

from alembic import context
from app.db import to_sqlalchemy_url
from app.models import Base
from app.settings import get_settings

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# app/models.py のテーブルの定義から、マイグレーションを自動で作る（autogenerate）
target_metadata = Base.metadata


def get_url() -> str:
    # マイグレーションは直接接続（ホスト名に -pooler が付かない）で行う
    # 通常は backend/.env、ENV_FILE=.env.test を付けると test ブランチに対して実行する
    url = get_settings().database_url_unpooled
    if not url:
        raise RuntimeError(
            "DATABASE_URL_UNPOOLED が設定されていません。backend/.env を確認してください。"
        )
    return to_sqlalchemy_url(url)


def run_migrations_offline() -> None:
    context.configure(
        url=get_url(),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = create_engine(get_url(), poolclass=pool.NullPool)
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
