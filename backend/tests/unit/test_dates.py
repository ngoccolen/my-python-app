from datetime import UTC, datetime
from unittest.mock import patch

from app import dates


def test_日本時間の朝8時は_UTCでは前の日でも_日本の日付になる() -> None:
    utc = datetime(2026, 11, 22, 23, 30, tzinfo=UTC)  # 日本時間 11/23 8:30
    with patch.object(dates, "datetime") as fake:
        fake.now.side_effect = lambda tz: utc.astimezone(tz)
        assert dates.today_in_japan().isoformat() == "2026-11-23"
