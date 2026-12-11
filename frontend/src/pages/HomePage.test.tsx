import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SessionContext } from "../session";
import HomePage from "./HomePage";

afterEach(() => {
  vi.unstubAllGlobals();
});

const unit = {
  id: 1,
  subject: "数学",
  grade: "中学2年",
  name: "連立方程式の利用",
  created_at: "2026-11-23T05:30:00+00:00",
};

function renderPage(fetchMock: ReturnType<typeof vi.fn>) {
  vi.stubGlobal("fetch", fetchMock);
  render(
    <SessionContext.Provider
      value={{ user: { id: 1, name: "jade", email: "j@example.com" }, setUser: () => undefined }}
    >
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </SessionContext.Provider>,
  );
}

describe("HomePage", () => {
  it("ログインした人の名前と、各画面への入り口を出す", () => {
    renderPage(vi.fn(() => new Promise(() => undefined)));

    expect(screen.getByText("jade さんがログインしています。")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /単元一覧/ })).toHaveAttribute("href", "/units");
    expect(screen.getByRole("link", { name: /問題一覧/ })).toHaveAttribute("href", "/questions");
    expect(screen.getByRole("link", { name: /問題をAIで作る/ })).toHaveAttribute(
      "href",
      "/questions/generate",
    );
  });

  it("単元から数えた、単元・問題・確認済み・未確認の数を出す", async () => {
    renderPage(
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve([
              { ...unit, question_count: 5, confirmed_count: 2 },
              { ...unit, id: 2, question_count: 1, confirmed_count: 1 },
            ]),
        }),
      ),
    );

    const stats = await screen.findByText("登録した単元");
    const values = Array.from(stats.closest("dl")?.querySelectorAll("dd") ?? []).map(
      (item) => item.textContent,
    );
    expect(values).toEqual(["2個", "6問", "3問", "3問"]);
  });

  it("数を読み込めなくても、入り口は出る", async () => {
    renderPage(vi.fn(() => Promise.resolve({ ok: false, status: 500 })));

    expect(await screen.findByRole("link", { name: /単元を登録/ })).toBeInTheDocument();
    expect(screen.queryByText("登録した単元")).not.toBeInTheDocument();
  });
});
