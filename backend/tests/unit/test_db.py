from app.db import to_sqlalchemy_url


def test_Neonの接続文字列をpsycopgの形にする() -> None:
    url = "postgresql://user:pass@ep-x-pooler.example.neon.tech/db?sslmode=require"

    assert to_sqlalchemy_url(url) == (
        "postgresql+psycopg://user:pass@ep-x-pooler.example.neon.tech/db?sslmode=require"
    )
