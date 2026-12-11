from app.ai.assist_output import AssistOutput
from app.schemas import AssistKind


def mock_output(kind: AssistKind) -> AssistOutput:
    """AI_MOCK=true のときに返す、決まった提案。"""
    if kind == "answer":
        return AssistOutput(answer="鉛筆1本 60円、ノート1冊 150円")
    if kind == "explanation":
        return AssistOutput(
            explanation="鉛筆の値段をx円、ノートの値段をy円とすると、3x+2y=480、5x+y=450。下の式を2倍して引くと7x=420となり、x=60、y=150となる。"
        )
    return AssistOutput(
        is_reasonable=False,
        comments=[
            "「鉛筆」と「ノート」の値段が何を表すか、問題文でもう少しはっきり示すとよいです。"
        ],
    )
