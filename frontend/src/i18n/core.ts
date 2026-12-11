// 画面の言語の切り替え。キーは、日本語の文そのもの(日本語は、キーをそのまま出す)。
// 英語・ベトナム語は、同じキーに対する訳を en.ts・vi.ts に書く。訳がないキーは日本語のまま出す。
// 先生が入力した内容(単元・問題文など)とAIが作った内容は、切り替えても変えない。
import { en } from "./en";
import { vi } from "./vi";

export type Locale = "ja" | "en" | "vi";
export type Params = Record<string, string | number>;

export const LOCALES: { code: Locale; label: string }[] = [
  { code: "ja", label: "日本語" },
  { code: "en", label: "English" },
  { code: "vi", label: "Tiếng Việt" },
];

export const DICTIONARIES: Record<Locale, Record<string, string>> = { ja: {}, en, vi };

export const STORAGE_KEY = "locale";

export function isLocale(value: unknown): value is Locale {
  return value === "ja" || value === "en" || value === "vi";
}

function format(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export function translate(locale: Locale, key: string, params?: Params): string {
  return format(DICTIONARIES[locale][key] ?? key, params);
}

type Pattern = { key: string; regex: RegExp; names: string[] };
const patterns = new Map<Locale, Pattern[]>();

// "{n}文字までにしてください。" のように {名前} を含むキーは、サーバーが返す理由の文に合わせる正規表現にする
function patternsFor(locale: Locale): Pattern[] {
  let found = patterns.get(locale);
  if (!found) {
    found = Object.keys(DICTIONARIES[locale])
      .filter((key) => key.includes("{"))
      .map((key) => {
        const names: string[] = [];
        const source = key
          .split(/\{(\w+)\}/)
          .map((part, index) => {
            if (index % 2 === 1) {
              names.push(part);
              return "(.+?)";
            }
            return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          })
          .join("");
        return { key, regex: new RegExp(`^${source}$`), names };
      });
    patterns.set(locale, found);
  }
  return found;
}

// サーバーが日本語で返した理由・メッセージを、今の言語にする。訳がなければそのまま返す
export function translateServer(locale: Locale, text: string): string {
  if (locale === "ja") return text;
  const exact = DICTIONARIES[locale][text];
  if (exact !== undefined) return exact;
  for (const { key, regex, names } of patternsFor(locale)) {
    const match = regex.exec(text);
    if (match) {
      const params: Params = {};
      names.forEach((name, index) => {
        params[name] = match[index + 1];
      });
      return translate(locale, key, params);
    }
  }
  return text;
}
