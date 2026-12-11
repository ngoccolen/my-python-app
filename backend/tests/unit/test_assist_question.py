from types import SimpleNamespace
from typing import Any
from unittest.mock import MagicMock

import pytest

from app.ai import assist_question as module
from app.ai.assist_output import AssistOutput
from app.ai.assist_question import assist_question
from app.ai.generate_questions import AIOutputError

INPUT: dict[str, Any] = {
    "subject": "数学",
    "grade": "中学2年",
    "unit_name": "連立方程式の利用",
    "difficulty": "ふつう",
    "question_text": "鉛筆3本とノート2冊で480円。それぞれの値段は?",
    "answer": "",
    "explanation": "",
}


def fake_openai(monkeypatch: pytest.MonkeyPatch, output: AssistOutput | None) -> MagicMock:
    client = MagicMock()
    client.responses.parse.return_value = SimpleNamespace(output_parsed=output)
    monkeypatch.setattr(module, "is_ai_mock", lambda: False)
    monkeypatch.setattr(module, "get_openai", lambda: client)
    monkeypatch.setattr(module, "get_model", lambda: "test-model")
    return client


@pytest.mark.parametrize("kind", ["answer", "explanation", "review"])
def test_AI_MOCKではOpenAIを呼ばず種類に合う提案を返す(
    monkeypatch: pytest.MonkeyPatch, kind: str
) -> None:
    monkeypatch.setattr(module, "is_ai_mock", lambda: True)
    monkeypatch.setattr(module, "get_openai", MagicMock(side_effect=AssertionError))

    result = assist_question(kind=kind, **INPUT)  # type: ignore[arg-type]

    assert result.kind == kind
    assert (result.answer is not None) == (kind == "answer")
    assert (result.explanation is not None) == (kind == "explanation")
    assert (result.is_reasonable is not None) == (kind == "review")


def test_入力を1回の呼び出しで渡し構造化出力で受け取る(monkeypatch: pytest.MonkeyPatch) -> None:
    client = fake_openai(monkeypatch, AssistOutput(answer="  60円と150円  "))

    result = assist_question(kind="answer", **INPUT)

    assert result.answer == "60円と150円"
    client.responses.parse.assert_called_once()
    kwargs = client.responses.parse.call_args.kwargs
    assert kwargs["model"] == "test-model"
    assert kwargs["text_format"] is AssistOutput
    prompt = kwargs["input"][1]["content"]
    for value in ("数学", "中学2年", "連立方程式の利用", "ふつう", INPUT["question_text"]):
        assert value in prompt


@pytest.mark.parametrize(
    ("kind", "output"),
    [
        ("answer", AssistOutput(answer="   ")),
        ("answer", AssistOutput(answer="あ" * 201)),
        ("answer", AssistOutput()),
        ("explanation", AssistOutput(explanation="")),
        ("explanation", AssistOutput(explanation="あ" * 501)),
        ("review", AssistOutput()),
        ("review", AssistOutput(is_reasonable=True, comments=["x"] * 6)),
        ("review", AssistOutput(is_reasonable=False, comments=["  "])),
        ("review", AssistOutput(is_reasonable=False, comments=["あ" * 201])),
    ],
)
def test_空や上限超えや形違いの出力は失敗として扱う(
    monkeypatch: pytest.MonkeyPatch, kind: str, output: AssistOutput
) -> None:
    fake_openai(monkeypatch, output)

    with pytest.raises(AIOutputError):
        assist_question(kind=kind, **INPUT)  # type: ignore[arg-type]


def test_出力を読み取れないときは失敗として扱う(monkeypatch: pytest.MonkeyPatch) -> None:
    fake_openai(monkeypatch, None)

    with pytest.raises(AIOutputError):
        assist_question(kind="review", **INPUT)


def test_チェックの結果は適切かとコメントを返す(monkeypatch: pytest.MonkeyPatch) -> None:
    fake_openai(monkeypatch, AssistOutput(is_reasonable=True, comments=[]))

    result = assist_question(kind="review", **INPUT)

    assert result.is_reasonable is True
    assert result.comments == []
