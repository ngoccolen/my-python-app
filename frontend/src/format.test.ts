import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, todayInJapan } from "./format";

describe("format", () => {
  it("日付を 2026/11/21 の形にする", () => {
    expect(formatDate("2026-11-21")).toBe("2026/11/21");
  });

  it("UTC の日時を、日本時間の 2026/11/23 14:30 の形にする", () => {
    expect(formatDateTime("2026-11-23T05:30:00Z")).toBe("2026/11/23 14:30");
    expect(formatDateTime("2026-11-23T05:30:00+00:00")).toBe("2026/11/23 14:30");
  });

  it("日本時間の0時は 00:00 と出す（24:00 にしない）", () => {
    expect(formatDateTime("2026-11-22T15:00:00Z")).toBe("2026/11/23 00:00");
  });

  it("日本時間の朝8時は、UTC では前の日でも、日本の今日になる", () => {
    expect(todayInJapan(new Date("2026-11-22T23:30:00Z"))).toBe("2026-11-23");
  });
});
