import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { ErrorText } from "../components/ui";
import { DICTIONARIES, LocaleProvider, translate, translateServer, useLocale } from ".";

const sources = import.meta.glob(["../**/*.ts", "../**/*.tsx", "!../**/*.test.*", "!./*.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.lang = "";
});

describe("辞書", () => {
  it("英語とベトナム語は、同じキーをそろえて持つ", () => {
    expect(Object.keys(DICTIONARIES.vi).sort()).toEqual(Object.keys(DICTIONARIES.en).sort());
  });

  it("訳の {名前} は、日本語のキーと同じ", () => {
    for (const locale of ["en", "vi"] as const) {
      for (const [key, value] of Object.entries(DICTIONARIES[locale])) {
        expect(placeholders(value), `${locale}: ${key}`).toEqual(placeholders(key));
      }
    }
  });

  it('画面で t("…") と書いた文と、messages.ts の固定文は、すべて訳がある', () => {
    const keys = new Set<string>();
    for (const [path, text] of Object.entries(sources)) {
      if (path.endsWith("/messages.ts")) {
        for (const match of text.matchAll(/=\s*\n?\s*"([^"\n]+)"/g)) keys.add(match[1]);
      }
      for (const match of text.matchAll(/\bt\(\s*"([^"\n]+)"/g)) keys.add(match[1]);
    }
    const jaOnly = [...keys].filter((key) => /[\u3040-\u30ff\u4e00-\u9fff]/.test(key));
    expect(jaOnly.length).toBeGreaterThan(40);
    const missing = jaOnly.filter((key) => !(key in DICTIONARIES.en && key in DICTIONARIES.vi));
    expect(missing).toEqual([]);
  });
});

describe("translate", () => {
  it("日本語はキーのまま、英語・ベトナム語は訳を出し、{名前} を入れる", () => {
    expect(translate("ja", "{n}問目", { n: 2 })).toBe("2問目");
    expect(translate("en", "{n}問目", { n: 2 })).toBe("Question 2");
    expect(translate("vi", "{n}問目", { n: 2 })).toBe("Câu 2");
  });

  it("訳がない文は、日本語のまま出す", () => {
    expect(translate("en", "辞書にない文")).toBe("辞書にない文");
  });

  it("サーバーが返した日本語の理由を、今の言語にする", () => {
    expect(translateServer("en", "入力してください。")).toBe("Please fill this in.");
    expect(translateServer("en", "30文字までにしてください。")).toBe("Use 30 characters or fewer.");
    expect(translateServer("vi", "50文字までにしてください。")).toBe("Tối đa 50 ký tự.");
    expect(translateServer("ja", "30文字までにしてください。")).toBe("30文字までにしてください。");
    expect(translateServer("en", "知らない文")).toBe("知らない文");
  });
});

function Sample() {
  const { t } = useLocale();
  return (
    <>
      <LanguageSwitcher />
      <p>{t("保存")}</p>
      <ErrorText>{"入力してください。"}</ErrorText>
    </>
  );
}

function renderSample() {
  render(
    <LocaleProvider>
      <MemoryRouter>
        <Sample />
      </MemoryRouter>
    </LocaleProvider>,
  );
}

function choose(name: string) {
  fireEvent.click(screen.getByRole("button", { name: "言語 / Language / Ngôn ngữ" }));
  fireEvent.click(screen.getByRole("menuitemradio", { name }));
}

describe("言語の切り替え", () => {
  it("はじめは日本語で、切り替えると画面の文とエラーの理由が変わる", () => {
    renderSample();
    expect(screen.getByText("保存")).toBeInTheDocument();
    expect(screen.getByText("入力してください。")).toBeInTheDocument();

    choose("English");
    expect(screen.getByText("Save")).toBeInTheDocument();
    expect(screen.getByText("Please fill this in.")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");

    choose("Tiếng Việt");
    expect(screen.getByText("Lưu")).toBeInTheDocument();
  });

  it("選ぶと、一覧が閉じる。Escape でも閉じる", () => {
    renderSample();
    const trigger = screen.getByRole("button", { name: "言語 / Language / Ngôn ngữ" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    choose("English");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("選んだ言語を覚えている", () => {
    renderSample();
    choose("Tiếng Việt");
    expect(localStorage.getItem("locale")).toBe("vi");
  });

  it("覚えている言語で、はじめから表示する", () => {
    localStorage.setItem("locale", "en");
    renderSample();
    expect(screen.getByText("Save")).toBeInTheDocument();
  });
});
