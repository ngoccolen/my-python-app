import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UNITS_EMPTY, UNITS_LOAD_ERROR } from "../messages";
import UnitsPage from "./UnitsPage";

afterEach(() => {
  vi.unstubAllGlobals();
});

const unit = {
  id: 1,
  subject: "数学",
  grade: "中学2年",
  name: "連立方程式の利用",
  created_at: "2026-11-23T05:30:00+00:00",
  question_count: 0,
  confirmed_count: 0,
};

function stubUnits(units: unknown[]) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: () => Promise.resolve(units),
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderPage() {
  render(
    <MemoryRouter>
      <UnitsPage />
    </MemoryRouter>,
  );
}

describe("UnitsPage", () => {
  it("単元の科目・学年/レベル・単元名と問題数を表示する", async () => {
    stubUnits([unit]);

    renderPage();

    const item = await screen.findByRole("listitem");
    expect(item).toHaveTextContent("連立方程式の利用");
    expect(item).toHaveTextContent("数学");
    expect(item).toHaveTextContent("中学2年");
    expect(item).toHaveTextContent("0問(うち確認済み0問)");
    expect(screen.getByRole("link", { name: "単元を登録" })).toHaveAttribute("href", "/units/new");
    expect(screen.getByRole("link", { name: "この単元で問題を作る" })).toHaveAttribute(
      "href",
      "/questions/generate?unit_id=1",
    );
  });

  it("単元がないときは、登録を案内する", async () => {
    stubUnits([]);

    renderPage();

    expect(await screen.findByText(UNITS_EMPTY)).toBeInTheDocument();
  });

  it("科目で絞り込むと、その条件で API を呼ぶ", async () => {
    const fetchMock = stubUnits([unit]);
    renderPage();
    await screen.findByRole("listitem");

    fireEvent.change(screen.getByLabelText("科目で絞り込む"), { target: { value: "数学" } });

    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith(
        "/api/units?subject=%E6%95%B0%E5%AD%A6",
        expect.anything(),
      ),
    );
  });

  it("読み込みに失敗したら、決まった文を出す", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    renderPage();

    expect(await screen.findByText(UNITS_LOAD_ERROR)).toBeInTheDocument();
  });
});
