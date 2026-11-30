# （アプリの名前）

（アプリの説明を1〜2文で書く。工程1で決めた `docs/theme.md` の内容）

言語編（Python編）の課題で作るアプリです。

## 使っている技術

| 役割 | 使っているもの |
|---|---|
| API（`backend/`） | FastAPI（Python 3.14、uv で管理） |
| データベース | Neon（PostgreSQL）＋ SQLAlchemy 2 ＋ Alembic |
| ログイン | FastAPI の公式チュートリアルの方法（PyJWT ＋ pwdlib）。トークンはブラウザの sessionStorage に置く |
| AI | OpenAI の API |
| 画面（`frontend/`） | Vite ＋ React ＋ TypeScript |
| テスト | pytest（ユニット・統合）、Vitest（画面のユニット）、Playwright（E2E） |
| 型・リンタ・書式 | mypy、ruff（バックエンド）／TypeScript、oxlint、Prettier（フロントエンド） |

uv と Node.js 22 以上が必要です。Python は uv が用意します（`backend/.python-version`）。uv は [uv の公式ドキュメント](https://docs.astral.sh/uv/getting-started/installation/)の手順で入れます。

Cursor に入れる拡張機能は、`.vscode/extensions.json` に一覧があります（Python・Cursor Pyright・Python Debugger・Ruff など）。入れたら、コマンドパレットの **Python: Select Interpreter** で `backend/.venv` の Python を選びます。

## 最初にやること（工程3）

1. パッケージを入れる

   ```bash
   cd backend
   uv sync
   cd ../frontend
   npm install
   npx playwright install chromium
   cd ..
   ```

2. `backend/.env.example` をコピーして `backend/.env` を作り、Neon の開発用のブランチの接続文字列を入れる。`JWT_SECRET` には、`backend/` で `uv run python -c "import secrets; print(secrets.token_urlsafe(32))"` を実行して出た文字列を入れる（`.env.test` にも別の文字列を入れる）
3. `backend/.env.test.example` をコピーして `backend/.env.test` を作り、Neon の `test` ブランチの接続文字列を入れる
4. ログインのテーブル（`users`）を作る（`backend/` で、開発用と test の両方のブランチに）

   ```bash
   uv run alembic upgrade head
   ENV_FILE=.env.test uv run alembic upgrade head
   ```

   Windows の PowerShell では、2行目の代わりに `$env:ENV_FILE=".env.test"; uv run alembic upgrade head; Remove-Item Env:ENV_FILE` を実行します。

5. チェックがすべて通ることを確かめる（リポジトリのいちばん上で実行する）

   ```bash
   npm run check
   ```

`backend/.env` と `backend/.env.test` は Git に入れません（`.gitignore` 済み）。Cursor のエージェントにも読ませません（`.cursorignore` 済み）。

## 開発用のサーバーを起動する

ターミナルを2つ使います。

```bash
# 1つ目: バックエンド（http://localhost:8000、API の一覧は http://localhost:8000/docs）
cd backend
uv run fastapi dev app/main.py
```

```bash
# 2つ目: フロントエンド（http://localhost:5173）
cd frontend
npm run dev
```

画面は http://localhost:5173 で開きます。`/api` で始まるリクエストは、Vite がバックエンドに転送します。

## コマンド（リポジトリのいちばん上で実行する）

| コマンド | すること |
|---|---|
| `npm run check` | バックエンドとフロントエンドの、リンタ・書式・型・テストをまとめて実行する |
| `npm run e2e` | E2E テストを実行する（`test` ブランチを使い、開発用とは別のポートでサーバーを起動する） |
| `npm run format` | 書式を自動で直す |

## データベースのテーブルを変えたとき（`backend/` で実行する）

| コマンド | すること |
|---|---|
| `uv run alembic revision --autogenerate -m "（変更の説明）"` | `app/models.py` の変更から、マイグレーションを作る |
| `uv run alembic upgrade head` | マイグレーションを、開発用のブランチに反映する |
| `ENV_FILE=.env.test uv run alembic upgrade head` | マイグレーションを、`test` ブランチに反映する（Windows の PowerShell では `$env:ENV_FILE=".env.test"` を先に実行する） |

## フォルダの構成

| 場所 | 中身 |
|---|---|
| `docs/` | テーマ・要件・設計・タスク・レポート |
| `backend/app/` | API（`main.py`・`routers/`）、テーブル（`models.py`）、設定（`settings.py`）、ログイン（`security.py`・`auth.py`・`routers/auth.py`） |
| `backend/app/ai/` | OpenAI を使う処理（AI の機能ごとに1ファイル。プロンプトは `prompts/`、テスト用の決まった出力は `mocks/`） |
| `backend/alembic/` | マイグレーション |
| `backend/tests/` | ユニットテスト（`unit/`）と統合テスト（`integration/`。Neon の `test` ブランチを使う） |
| `frontend/src/` | 画面（URL と画面の対応は `App.tsx`、API を呼ぶ処理は `api.ts`、日付の表示の形は `format.ts`） |
| `frontend/src/pages/` | 画面（1画面1ファイル） |
| `frontend/src/components/` | 画面の共通の部品（ボタン・カード・入力欄・削除の確認など。`ui.tsx`・`ConfirmDelete.tsx`） |
| `frontend/e2e/` | E2E テスト |
| `.cursor/` | ルール・サブエージェント・Skill（ハーネス） |
