"""日付の決まり。「今日」は日本時間で判断する（サーバーの時刻は UTC のことがあるため）。"""

from datetime import date, datetime
from zoneinfo import ZoneInfo

JAPAN = ZoneInfo("Asia/Tokyo")


def today_in_japan() -> date:
    return datetime.now(JAPAN).date()
