"""入力の誤り（422）を、画面で項目ごとに表示できる形にする。

形: {"detail": {"errors": {"項目": "日本語の理由"}}}

- 項目の名前は、場所を "." でつないだもの（例: "name"、入れ子や一覧なら "lines.0.qty"）。
  先頭の "body"・"query"・"path"・"header"・"cookie"（送られた場所）は外す。
- 項目が分からない誤り（送った JSON の形が壊れている、model_validator で
  いくつかの項目を合わせて確かめた結果など）は、画面の上に出す "form" に入れる。
- 理由の文を足すときは、_message に足す。
"""

from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

# loc の先頭に付く、送られた場所の名前
_LOCATIONS = {"body", "query", "path", "header", "cookie"}


def _message(error: dict[str, Any]) -> str:
    kind: str = error.get("type", "")
    ctx: dict[str, Any] = error.get("ctx") or {}
    if kind == "missing" or (kind == "string_too_short" and ctx.get("min_length") == 1):
        return "入力してください。"
    if kind == "string_too_short":
        return f"{ctx.get('min_length')}文字以上にしてください。"
    if kind == "string_too_long":
        return f"{ctx.get('max_length')}文字までにしてください。"
    if kind == "string_pattern_mismatch":
        return "決まった形で入れてください。"
    if kind == "too_short":
        return f"{ctx.get('min_length')}個以上にしてください。"
    if kind == "too_long":
        return f"{ctx.get('max_length')}個までにしてください。"
    if kind == "greater_than_equal":
        return f"{ctx.get('ge')}以上の数を入れてください。"
    if kind == "less_than_equal":
        return f"{ctx.get('le')}以下の数を入れてください。"
    if kind == "greater_than":
        return f"{ctx.get('gt')}より大きい数を入れてください。"
    if kind == "less_than":
        return f"{ctx.get('lt')}より小さい数を入れてください。"
    if kind == "multiple_of":
        return f"{ctx.get('multiple_of')}の倍数を入れてください。"
    if kind == "int_from_float":
        return "整数を入れてください。"
    if kind in ("int_parsing", "int_type", "float_parsing", "float_type", "decimal_parsing"):
        return "数を入れてください。"
    if kind in ("literal_error", "enum"):
        return "一覧から選んでください。"
    # datetime_* は日時、date_* は日付。datetime を先に見る
    if kind == "datetime_future":
        return "今より後の日時を入れてください。"
    if kind == "datetime_past":
        return "今より前の日時を入れてください。"
    if kind.startswith("datetime"):
        return "日時を入れてください。"
    if kind == "date_future":
        return "今日より後の日を入れてください。"
    if kind == "date_past":
        return "今日より前の日を入れてください。"
    if kind.startswith("date"):
        return "日付を入れてください。"
    if kind == "json_invalid":
        return "送った内容の形が正しくありません。"
    if kind == "value_error" and "email address" in str(error.get("msg", "")):
        return "メールアドレスの形で入れてください。"
    if kind == "value_error":
        # 自分で書いた検証（field_validator・model_validator）が出す ValueError の文を、そのまま使う
        return str(ctx.get("error", "入力を確かめてください。"))
    return "入力を確かめてください。"


def _field(error: dict[str, Any]) -> str:
    loc = [str(part) for part in error.get("loc", ())]
    if loc and loc[0] in _LOCATIONS:
        loc = loc[1:]
    if not loc or error.get("type") == "json_invalid":
        return "form"
    return ".".join(loc)


async def validation_error_handler(request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, RequestValidationError)
    errors: dict[str, str] = {}
    for error in exc.errors():
        # 1つの項目に理由がいくつもあるときは、最初の1つだけを返す
        errors.setdefault(_field(error), _message(error))
    return JSONResponse(status_code=422, content={"detail": {"errors": errors}})


def add_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(RequestValidationError, validation_error_handler)
