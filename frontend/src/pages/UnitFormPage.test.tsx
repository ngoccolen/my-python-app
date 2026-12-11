import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DUPLICATE_UNIT, REQUIRED, tooLong } from "../messages";
import UnitFormPage from "./UnitFormPage";

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderPage() {
  render(
    <MemoryRouter initialEntries={["/units/new"]}>
      <Routes>
        <Route path="/units/new" element={<UnitFormPage />} />
        <Route path="/units" element={<h1>単元一覧</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

function fillAndSave(subject: string, grade: string, name: string) {
  fireEvent.change(screen.getByLabelText("科目"), { target: { value: subject } });
  fireEvent.change(screen.getByLabelText("学年/レベル"), { target: { value: grade } });
  fireEvent.change(screen.getByLabelText("単元名"), { target: { value: name } });
  fireEvent.click(screen.getByRole("button", { name: "保存" }));
}

describe("UnitFormPage", () => {
  it("保存すると、単元一覧に移る", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: () => Promise.resolve({ id: 1 }),
    });
    vi.stubGlobal("fetch", fetchMock);
    renderPage();

    fillAndSave("数学", "中学2年", "連立方程式の利用");

    expect(await screen.findByRole("heading", { name: "単元一覧" })).toBeInTheDocument();
    const [path, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(path).toBe("/api/units");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({
      subject: "数学",
      grade: "中学2年",
      name: "連立方程式の利用",
    });
  });

  it("空の項目は、送らずに各項目の下に理由を出す", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderPage();

    fillAndSave("", "   ", "");

    expect(await screen.findAllByText(REQUIRED)).toHaveLength(3);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("文字数の上限を超えると、送らずに理由を出す", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderPage();

    fillAndSave("あ".repeat(31), "あ".repeat(30), "あ".repeat(51));

    expect(await screen.findByText(tooLong(30))).toBeInTheDocument();
    expect(screen.getByText(tooLong(50))).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("API の入力の誤りは、その項目の下に出す", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        json: () => Promise.resolve({ detail: { errors: { name: tooLong(50) } } }),
      }),
    );
    renderPage();

    fillAndSave("数学", "中学2年", "連立方程式の利用");

    expect(await screen.findByText(tooLong(50))).toBeInTheDocument();
  });

  it("同じ単元の 409 は、フォームの上にメッセージを出し、入力を残す", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: () => Promise.resolve({ detail: DUPLICATE_UNIT }),
      }),
    );
    renderPage();

    fillAndSave("数学", "中学2年", "連立方程式の利用");

    expect(await screen.findByRole("alert")).toHaveTextContent(DUPLICATE_UNIT);
    await waitFor(() => expect(screen.getByLabelText("単元名")).toHaveValue("連立方程式の利用"));
  });

  it("編集画面は現在の内容を入れ、PUT で保存する", async () => {
    const unit = { id: 5, subject: "数学", grade: "中学2年", name: "旧" };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve(unit) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve(unit) });
    vi.stubGlobal("fetch", fetchMock);
    render(
      <MemoryRouter initialEntries={["/units/5/edit"]}>
        <Routes>
          <Route path="/units/:id/edit" element={<UnitFormPage />} />
          <Route path="/units" element={<h1>単元一覧</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByLabelText("単元名")).toHaveValue("旧"));
    fireEvent.change(screen.getByLabelText("単元名"), { target: { value: "新" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(await screen.findByRole("heading", { name: "単元一覧" })).toBeInTheDocument();
    const [path, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(path).toBe("/api/units/5");
    expect(init.method).toBe("PUT");
  });

  it("存在しない単元の編集は「見つかりません」を出す", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    render(
      <MemoryRouter initialEntries={["/units/9/edit"]}>
        <Routes>
          <Route path="/units/:id/edit" element={<UnitFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/見つかりません/)).toBeInTheDocument();
  });
});
