import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LocaleContext, makeValue } from "./context";
import { STORAGE_KEY, isLocale, type Locale } from "./core";

function readStoredLocale(): Locale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // 保存先が使えないときは、日本語のまま
  }
  return "ja";
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(readStoredLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // 保存できなくても、画面は切り替わる
    }
  }, [locale]);

  const value = useMemo(() => makeValue(locale, setLocale), [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
