// 日付・日時の表示の形。画面で日付を直接整形しない（規約の「Screens and their look」）

const dateTimeFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// "2026-11-21"（API の日付）→ "2026/11/21"
// 日付だけの列（Date）に使う。日時の列（DateTime）は、日本時間にするため formatDateTime を使う
export function formatDate(isoDate: string): string {
  return isoDate.slice(0, 10).replaceAll("-", "/");
}

// API の日時（タイムゾーン付き）→ 日本時間の "2026/11/23 14:30"
export function formatDateTime(iso: string): string {
  const parts = Object.fromEntries(
    dateTimeFormat.formatToParts(new Date(iso)).map((p) => [p.type, p.value]),
  );
  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}`;
}

// 日本時間の今日（"2026-11-23"）。日付の入力欄の上限などに使う
export function todayInJapan(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(now);
}
