import { createContext, useContext } from "react";
import { translate, translateServer, type Locale, type Params } from "./core";

export type LocaleValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Params) => string;
  tr: (text: string) => string;
};

export function makeValue(locale: Locale, setLocale: (locale: Locale) => void): LocaleValue {
  return {
    locale,
    setLocale,
    t: (key, params) => translate(locale, key, params),
    tr: (text) => translateServer(locale, text),
  };
}

// 部品だけを表示するテストでも動くように、既定は日本語
export const LocaleContext = createContext<LocaleValue>(makeValue("ja", () => undefined));

export function useLocale(): LocaleValue {
  return useContext(LocaleContext);
}
