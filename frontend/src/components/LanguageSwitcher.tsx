import { useEffect, useRef, useState, type ReactElement } from "react";
import { LOCALES, useLocale, type Locale } from "../i18n";

// 国旗は、図そのもの(色は旗の決まった色)。切り替えても、先生が入力した内容やAIが作った内容は変わらない
const FLAGS: Record<Locale, ReactElement> = {
  ja: (
    <svg viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="20" fill="#ffffff" />
      <circle cx="15" cy="10" r="6" fill="#bc002d" />
    </svg>
  ),
  en: (
    <svg viewBox="0 0 60 40" aria-hidden="true">
      <rect width="60" height="40" fill="#012169" />
      <path d="M0 0L60 40M60 0L0 40" stroke="#ffffff" strokeWidth="8" />
      <path d="M0 0L60 40M60 0L0 40" stroke="#c8102e" strokeWidth="3" />
      <path d="M30 0V40M0 20H60" stroke="#ffffff" strokeWidth="13" />
      <path d="M30 0V40M0 20H60" stroke="#c8102e" strokeWidth="8" />
    </svg>
  ),
  vi: (
    <svg viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="20" fill="#da251d" />
      <polygon
        points="15,4 16.76,8.58 21.7,8.82 17.85,11.92 19.16,16.68 15,14 10.84,16.68 12.15,11.92 8.3,8.82 13.24,8.58"
        fill="#ffff00"
      />
    </svg>
  ),
};

export default function LanguageSwitcher() {
  const { locale, setLocale } = useLocale();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const current = LOCALES.find(({ code }) => code === locale) ?? LOCALES[0];

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="lang-menu" ref={root}>
      <button
        type="button"
        className="lang-trigger"
        aria-label="言語 / Language / Ngôn ngữ"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="lang-flag">{FLAGS[current.code]}</span>
        <span className="lang-name">{current.label}</span>
        <span className="lang-caret" aria-hidden="true" />
      </button>
      {open && (
        <ul className="lang-list" role="menu">
          {LOCALES.map(({ code, label }) => (
            <li key={code} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={locale === code}
                className="lang-option"
                onClick={() => {
                  setLocale(code);
                  setOpen(false);
                }}
              >
                <span className="lang-flag">{FLAGS[code]}</span>
                <span>{label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
