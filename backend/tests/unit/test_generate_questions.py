from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest

from app.ai import generate_questions as module
from app.ai.generate_questions import AIOutputError, GeneratedQuestions, generate_questions
from app.schemas import Draft

INPUT = {
    "subject": "数学",
    "grade": "中学2年",
    "unit_name": "連立方程式の利用",
    "difficulty": "ふつう",
    "aim": "問題文から式を立てられるか確かめる",
    "count": 3,
}


def draft(**values: str) -> Draft:
    return Draft(**{"question_text": "問題", "answer": "答え", "explanation": "解説", **values})


def fake_openai(monkeypatch: pytest.MonkeyPatch, drafts: list[Draft] | None) -> MagicMock:
    parsed = None if drafts is None else GeneratedQuestions(questions=drafts)
    client = MagicMock()
    client.responses.parse.return_value = SimpleNamespace(output_parsed=parsed)
    monkeypatch.setattr(module, "is_ai_mock", lambda: False)
    monkeypatch.setattr(module, "get_openai", lambda: client)
    monkeypatch.setattr(module, "get_model", lambda: "test-model")
    return client


def test_AI_MOCKではOpenAIを呼ばず指定した問題数を返す(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(module, "is_ai_mock", lambda: True)
    monkeypatch.setattr(module, "get_openai", MagicMock(side_effect=AssertionError))

    assert len(generate_questions(**{**INPUT, "count": 7})) == 7  # type: ignore[arg-type]


def test_6項目を1回の呼び出しで渡し構造化出力で受け取る(monkeypatch: pytest.MonkeyPatch) -> None:
    client = fake_openai(monkeypatch, [draft(), draft(), draft()])

    result = generate_questions(**INPUT)  # type: ignore[arg-type]

    assert len(result) == 3
    client.responses.parse.assert_called_once()
    kwargs = client.responses.parse.call_args.kwargs
    assert kwargs["model"] == "test-model"
    assert kwargs["text_format"] is GeneratedQuestions
    prompt = kwargs["input"][1]["content"]
    for value in INPUT.values():
        assert str(value) in prompt


def test_前後の空白は取って返す(monkeypatch: pytest.MonkeyPatch) -> None:
    fake_openai(monkeypatch, [draft(answer="  答え  ")] * 3)

    assert generate_questions(**INPUT)[0].answer == "答え"  # type: ignore[arg-type]


def test_上限ちょうどの文字数は通る(monkeypatch: pytest.MonkeyPatch) -> None:
    full = draft(question_text="あ" * 500, answer="あ" * 200, explanation="あ" * 500)
    fake_openai(monkeypatch, [full] * 3)

    assert len(generate_questions(**INPUT)) == 3  # type: ignore[arg-type]


@pytest.mark.parametrize(
    "drafts",
    [
        [draft()] * 2,
        [draft()] * 4,
        [draft(), draft(), draft(question_text="")],
        [draft(), draft(), draft(answer="   ")],
        [draft(), draft(), draft(explanation="")],
        [draft(), draft(), draft(question_text="あ" * 501)],
        [draft(), draft(), draft(answer="あ" * 201)],
        [draft(), draft(), draft(explanation="あ" * 501)],
        None,
    ],
)
def test_要件を満たさない出力は失敗として扱う(
    monkeypatch: pytest.MonkeyPatch, drafts: list[Draft] | None
) -> None:
    fake_openai(monkeypatch, drafts)

    with pytest.raises(AIOutputError):
        generate_questions(**INPUT)  # type: ignore[arg-type]
