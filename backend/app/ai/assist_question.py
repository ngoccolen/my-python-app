from app.ai.assist_output import AssistOutput
from app.ai.client import get_model, get_openai, is_ai_mock
from app.ai.generate_questions import AIOutputError
from app.ai.mocks.assist_question import mock_output
from app.ai.prompts.assist_question import SYSTEM_PROMPT, TASKS, USER_PROMPT
from app.schemas import (
    ANSWER_MAX,
    COMMENT_MAX,
    COMMENTS_MAX,
    EXPLANATION_MAX,
    AssistKind,
    AssistResult,
)


def _text(value: str | None, name: str, limit: int) -> str:
    text = (value or "").strip()
    if not text:
        raise AIOutputError(f"{name} が空です")
    if len(text) > limit:
        raise AIOutputError(f"{name} が {limit} 文字を超えています")
    return text


def check_result(kind: AssistKind, output: AssistOutput) -> AssistResult:
    """kind に合う項目だけを確かめて返す。空・上限超え・形違いは AIOutputError。"""
    if kind == "answer":
        return AssistResult(kind=kind, answer=_text(output.answer, "answer", ANSWER_MAX))
    if kind == "explanation":
        return AssistResult(
            kind=kind, explanation=_text(output.explanation, "explanation", EXPLANATION_MAX)
        )
    if output.is_reasonable is None:
        raise AIOutputError("is_reasonable がありません")
    if len(output.comments) > COMMENTS_MAX:
        raise AIOutputError(f"comments が {COMMENTS_MAX} 個を超えています")
    comments = [_text(comment, "comment", COMMENT_MAX) for comment in output.comments]
    return AssistResult(kind=kind, is_reasonable=output.is_reasonable, comments=comments)


def assist_question(
    *,
    kind: AssistKind,
    subject: str,
    grade: str,
    unit_name: str,
    difficulty: str,
    question_text: str,
    answer: str,
    explanation: str,
) -> AssistResult:
    """編集中の問題を1回の呼び出しで AI に渡し、確かめた提案を返す。保存はしない。"""
    if is_ai_mock():
        return check_result(kind, mock_output(kind))

    response = get_openai().responses.parse(
        model=get_model(),
        input=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": USER_PROMPT.format(
                    task=TASKS[kind],
                    subject=subject,
                    grade=grade,
                    unit_name=unit_name,
                    difficulty=difficulty,
                    question_text=question_text,
                    answer=answer or "(未入力)",
                    explanation=explanation or "(未入力)",
                ),
            },
        ],
        text_format=AssistOutput,
    )
    if response.output_parsed is None:
        raise AIOutputError("AI の出力を読み取れませんでした")
    return check_result(kind, response.output_parsed)
