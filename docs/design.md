# 設計 — 小テスト問題作成・確認アプリ

## テーブル(3個)

### users(テンプレートの既存テーブル。列は変えない)

| 列 | 型 | 必須 | 備考 |
| -- | -- | ---- | ---- |
| id | integer (auto) | はい | |
| username | text | はい | 重複不可 |
| hashed_password | text | はい | |
| created_at | datetime | はい | |

### units(単元)

| 列 | 型 | 必須 | 備考 |
| -- | -- | ---- | ---- |
| id | integer (auto) | はい | |
| user_id | integer | はい | users.id。ログインした先生のもの |
| subject | text | はい | 科目。1〜30文字 |
| grade | text | はい | 学年/レベル。1〜30文字 |
| name | text | はい | 単元名。1〜50文字 |
| created_at | datetime | はい | |

制約: (user_id, subject, grade, name) は重複不可。重複登録は 409「同じ単元がすでに登録されています」。

関係: units.user_id → users.id

### questions(問題)

| 列 | 型 | 必須 | 備考 |
| -- | -- | ---- | ---- |
| id | integer (auto) | はい | |
| user_id | integer | はい | users.id。ログインした先生のもの |
| unit_id | integer | はい | units.id。単元を削除すると問題も一緒に削除する |
| difficulty | text | はい | `やさしい` / `ふつう` / `むずかしい` のいずれか |
| question_text | text | はい | 問題文。1〜500文字 |
| answer | text | はい | 正答。1〜200文字 |
| explanation | text | はい | 解説。1〜500文字 |
| is_confirmed | boolean | はい | 確認済みか。保存時は必ず false(未確認) |
| created_at | datetime | はい | |
| updated_at | datetime | はい | 本文・確認済み状態を変えたとき更新 |

関係: questions.user_id → users.id / questions.unit_id → units.id(1つの単元に問題が多数)

AIの結果(素案)は保存しない。先生が「保存」を押した問題だけを questions に入れる。「ねらい」はAIへの入力としてのみ使い、保存しない。

## API

「要ログイン」は `Authorization: Bearer` が必要。自分以外のデータや存在しないものは 404 を返す。入力が条件に合わないときは 422(`{"detail": {"errors": {...}}}`)。

| Method | Path | 要ログイン | 内容 | リクエスト | レスポンス |
| ------ | ---- | ---------- | ---- | ---------- | ---------- |
| POST | /api/auth/register | いいえ | 新規登録(テンプレート既存) | username, password | ユーザー |
| POST | /api/auth/token | いいえ | ログイン(テンプレート既存) | username, password(フォーム) | アクセストークン |
| GET | /api/auth/me | はい | ログイン中のユーザーを返す(テンプレート既存) | — | ユーザー |
| GET | /api/units | はい | 単元一覧。新しい順、最大50件。`subject`・`grade` で絞り込み | クエリ: subject?, grade? | 単元の配列(id, subject, grade, name, created_at, question_count, confirmed_count) |
| POST | /api/units | はい | 単元を登録。重複は 409 | subject, grade, name | 単元 |
| GET | /api/units/{id} | はい | 単元を1件取得(編集画面用) | — | 単元 |
| PUT | /api/units/{id} | はい | 単元を更新。重複は 409 | subject, grade, name | 単元 |
| DELETE | /api/units/{id} | はい | 単元と、その問題をまとめて削除 | — | 204 |
| POST | /api/questions/generate | はい | AIで素案を作る。保存しない。AI失敗は 502、時間切れは 504 | unit_id, difficulty, aim(1〜100文字), count(1〜10) | draft の配列(question_text, answer, explanation)。件数は count と同じ |
| POST | /api/questions | はい | 残した素案をまとめて保存。すべて「未確認」で保存 | unit_id, difficulty, items(各 question_text, answer, explanation。1件以上) | 保存した問題の配列 |
| GET | /api/questions | はい | 問題一覧。新しい順、最大50件。絞り込み可 | クエリ: unit_id?, difficulty?, confirmed?(all / true / false) | 問題の配列(id, unit_id, unit_name, difficulty, question_text, answer, explanation, is_confirmed, created_at, updated_at) |
| GET | /api/questions/{id} | はい | 問題を1件取得 | — | 問題 |
| PUT | /api/questions/{id} | はい | 問題文・正答・解説を更新。確認済み状態は変えない | question_text, answer, explanation | 問題 |
| PATCH | /api/questions/{id}/confirmed | はい | 「確認済み」「未確認」を切り替える | is_confirmed | 問題 |
| DELETE | /api/questions/{id} | はい | 問題を削除 | — | 204 |
| POST | /api/questions/{id}/assist | はい | 編集中の問題をAIで直す・確認する。保存しない。AI失敗は 502、時間切れは 504 | kind(`answer` / `explanation` / `review`)、question_text, answer, explanation(画面で直している途中の内容。各上限は問題と同じ) | assist 結果(kind, answer?, explanation?, is_reasonable?, comments) |

ログアウトはAPIを使わず、画面側で保存したトークンを捨てるだけ。

AIのAPIの補足:
- 科目・学年/レベル・単元名は、unit_id の単元から取り、難易度・ねらい・問題数とあわせて6項目を1回の呼び出しで渡す。
- 返す件数が count と違う、項目が空、文字数が上限を超えるときは失敗(502)として扱い、素案を返さない。

AI補助 API(`POST /api/questions/{id}/assist`)の補足:
- `{id}` の問題が自分のものでなければ 404。単元名・難易度は問題から取り、`kind` に応じて、直している途中の内容と一緒に1回の呼び出しで渡す。テーブルは増やさず、問題も更新しない。
- `kind=answer` は answer だけ、`kind=explanation` は explanation だけ、`kind=review` は is_reasonable と comments(0〜5個、各1〜200文字)だけを返す。ほかの項目は null / 空。
- 文字数の上限を超える、必要な項目が空、`kind` に合わない形のときは 502。

## 画面(7つ)

| 画面 | パス | 見えるもの | 使うAPI |
| ---- | ---- | ---------- | ------- |
| ログイン | /login | ユーザー名・パスワード、ログインボタン、登録画面へのリンク | POST /api/auth/token |
| 登録 | /register | ユーザー名・パスワード、登録ボタン、ログイン画面へのリンク | POST /api/auth/register |
| 単元一覧 | /units | 単元(科目・学年/レベル・単元名・問題数・うち確認済み数)、科目・学年/レベルの絞り込み、「単元を登録」「編集」「この単元で問題を作る」「削除」(同じ画面で はい/いいえ の確認)、ログアウト | GET /api/units, DELETE /api/units/{id} |
| 単元の登録・編集 | /units/new, /units/:id/edit | 科目・学年/レベル・単元名の入力、各項目の下のエラー、保存 | GET /api/units/{id}, POST /api/units, PUT /api/units/{id} |
| 問題をAIで作る | /questions/generate(`?unit_id=` で単元を事前選択) | 単元・難易度・ねらい・問題数の入力、「個人情報は入れない」注意、「AIで素案を作る」、待ち表示、素案(問題ごとに編集・外す)、保存、単元が0件のときの登録案内 | GET /api/units, POST /api/questions/generate, POST /api/questions |
| 問題一覧 | /questions | 問題(先頭50文字の問題文・単元・難易度・確認済み状態)、単元・難易度・確認済み状態の絞り込み、確認済み/未確認の切り替え | GET /api/units, GET /api/questions, PATCH /api/questions/{id}/confirmed |
| 問題の詳細・編集・削除 | /questions/:id | 問題文・正答・解説の編集と保存、削除(同じ画面で はい/いいえ。「はい」で問題一覧へ戻る)、「AIで正答を作り直す」「AIで解説を作り直す」「AIで問題をチェックする」、「AIの提案」欄(「使う」で入力欄に反映)、待ち表示、「個人情報は入れない」注意 | GET /api/questions/{id}, PUT /api/questions/{id}, DELETE /api/questions/{id}, POST /api/questions/{id}/assist |

ログインしていないときは、要ログインの画面を開くとログイン画面を出す。存在しない、または他の人のデータを開くと「見つかりません」を出す。

## 確認

- テーブル: 3個(users, units, questions)。範囲 3〜5 に入っている。
- 画面: 7つ。範囲 5〜7 に入っている。
- 登録・ログインの2つ以外は、すべて要ログイン。`/api/auth/me` も要ログイン。
- 「対象外」のもの(生徒への出題・採点、管理者、ファイル出力、問題集、履歴、画像など)は入れていない。
- AIのAPI(POST /api/questions/generate)がある。結果は保存せず、保存した問題だけを questions に入れる。
