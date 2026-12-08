from typing import Annotated

from fastapi import Depends, FastAPI, Response
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db import get_db
from app.errors import add_error_handlers
from app.routers import auth, questions, units

app = FastAPI(title="小テストメーカー")
add_error_handlers(app)
app.include_router(auth.router)
app.include_router(units.router)
app.include_router(questions.router)


@app.get("/api/health")
def health(db: Annotated[Session, Depends(get_db)], response: Response) -> dict[str, str]:
    """アプリとデータベースが動いているかを確かめるための API。"""
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        response.status_code = 503
        return {"status": "error", "database": "error"}
    return {"status": "ok", "database": "ok"}
