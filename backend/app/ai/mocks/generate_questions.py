from app.schemas import Draft


def mock_drafts(count: int) -> list[Draft]:
    """AI_MOCK=true のときに返す、決まった素案。指定した問題数と同じ数を返す。"""
    return [
        Draft(
            question_text=f"({number}問目)鉛筆3本とノート2冊を買うと480円、鉛筆5本とノート1冊を買うと450円になります。鉛筆1本とノート1冊の値段をそれぞれ求めなさい。",
            answer="鉛筆1本 60円、ノート1冊 150円",
            explanation="鉛筆の値段をx円、ノートの値段をy円とすると、3x+2y=480、5x+y=450。下の式を2倍して引くと7x=420となり、x=60、y=150となる。",
        )
        for number in range(1, count + 1)
    ]
