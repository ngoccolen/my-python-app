from pydantic import BaseModel

from app.ai.client import get_model, get_openai, is_ai_mock
from app.ai.mocks.generate_questions import mock_drafts
from app.ai.prompts.generate_questions import SYSTEM_PROMPT, USER_PROMPT
from app.schemas import ANSWER_MAX, EXPLANATION_MAX, QUESTION_TEXT_MAX, Draft


class AIOutputError(Exception):
    """AI の出力が、要件(件数・空の項目・文字数)を満たさないとき。"""


class GeneratedQuestions(BaseModel):
    questions: list[Draft]


def check_drafts(drafts: list[Draft], count: int) -> list[Draft]:
    """件数・空の項目・文字数を確かめ、前後の空白を除いた素案を返す。外れたら AIOutputError。"""
    if len(drafts) != count:
        raise AIOutputError(f"問題数が違います(指定 {count}、出力 {len(drafts)})")
    limits = {
        "question_text": QUESTION_TEXT_MAX,
        "answer": ANSWER_MAX,
        "explanation": EXPLANATION_MAX,
    }
    checked: list[Draft] = []
    for number, draft in enumerate(drafts, start=1):
        values = {name: getattr(draft, name).strip() for name in limits}
        for name, limit in limits.items():
            if not values[name]:
                raise AIOutputError(f"{number}問目の {name} が空です")
            if len(values[name]) > limit:
                raise AIOutputError(f"{number}問目の {name} が {limit} 文字を超えています")
        checked.append(Draft(**values))
    return checked


def generate_questions(
    *, subject: str, grade: str, unit_name: str, difficulty: str, aim: str, count: int
) -> list[Draft]:
    """6つの入力を1回の呼び出しで AI に渡し、確かめた素案を返す。保存はしない。"""
    if is_ai_mock():
        return check_drafts(mock_drafts(count), count)

    response = get_openai().responses.parse(
        model=get_model(),
        input=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": USER_PROMPT.format(
                    subject=subject,
                    grade=grade,
                    unit_name=unit_name,
                    difficulty=difficulty,
                    aim=aim,
                    count=count,
                ),
            },
        ],
        text_format=GeneratedQuestions,
    )
    if response.output_parsed is None:
        raise AIOutputError("AI の出力を読み取れませんでした")
    return check_drafts(response.output_parsed.questions, count)
