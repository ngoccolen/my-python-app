from pydantic import BaseModel


class AssistOutput(BaseModel):
    """AI が返す構造化出力。kind に合う項目だけが入る。"""

    answer: str | None = None
    explanation: str | None = None
    is_reasonable: bool | None = None
    comments: list[str] = []
