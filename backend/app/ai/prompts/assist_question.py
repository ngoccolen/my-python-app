SYSTEM_PROMPT = """あなたは、学習塾や学校の先生を手伝う、小テスト問題の編集アシスタントです。
先生が直している途中の問題を見て、依頼された内容だけをこなしてください。

守ること:
- 問題は、指定された科目・学年/レベル・単元・難易度に合う内容として扱う。
- 日本語で書く。
- 個人情報は扱わない。"""

TASKS = {
    "answer": """依頼: 問題文に合う正答を新しく作ってください。
- answer だけを埋め、explanation は null、is_reasonable は null、comments は空にする。
- answer は200文字以内。答えだけを簡潔に書く。計算を間違えない。""",
    "explanation": """依頼: 問題文と正答に合う解説を新しく作ってください。
- explanation だけを埋め、answer は null、is_reasonable は null、comments は空にする。
- explanation は500文字以内。考え方と解き方の手順を順に書き、最後の答えは正答と一致させる。
- 正答が未入力のときは、問題文から答えを求めて、それに合う解説を書く。""",
    "review": """依頼: この問題が問題として適切かを確かめてください。
次の5つの観点で見る: (1) 問題文があいまいでない (2) 解ける (3) 答えが1つに決まる
(4) 正答が問題文に合っている (5) 解説が正答と一致していて正しい。
- is_reasonable に、5つすべて満たすなら true、1つでも満たさなければ false を入れる。
- comments に、気になる点・直す点を最大5個、1個200文字以内で書く。問題がなければ空にする。
- answer と explanation は null にする。""",
}

USER_PROMPT = """{task}

科目: {subject}
学年/レベル: {grade}
単元名: {unit_name}
難易度: {difficulty}

問題文:
{question_text}

正答:
{answer}

解説:
{explanation}"""
