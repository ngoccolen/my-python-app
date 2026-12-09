import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { REQUIRED, tooLong } from "../messages";
import QuestionDetailPage from "./QuestionDetailPage";

afterEach(() => {
  vi.unstubAllGlobals();
});

const question = {
  id: 5,
  unit_id: 1,
  unit_name: "連立方程式の利用",
  difficulty: "ふつう",
  question_text: "問題文",
  answer: "正答",
  explanation: "解説",
  is_confirmed: true,
  created_at: "2026-11-23T05:30:00+00:00",
  updated_at: "2026-11-23T05:30:00+00:00",
};

function res(status: number, body?: unknown) {
  return { ok: status < 400, status, json: () => Promise.resolve(body) };
}

function renderPage(fetchMock: ReturnType<typeof vi.fn>) {
  vi.stubGlobal("fetch", fetchMock);
  render(
    <MemoryRouter initialEntries={["/questions/5"]}>
      <Routes>
        <Route path="/questions/:id" element={<QuestionDetailPage />} />
        <Route path="/questions" element={<p>問題一覧の画面</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("QuestionDetailPage", () => {
  it("問題文・正答・解説を出す", async () => {
    renderPage(vi.fn(() => Promise.resolve(res(200, question))));

    expect(await screen.findByLabelText("問題文")).toHaveValue("問題文");
    expect(screen.getByLabelText("正答")).toHaveValue("正答");
    expect(screen.getByLabelText("解説")).toHaveValue("解説");
  });

  it("見つからないときは「見つかりません」を出す", async () => {
    renderPage(vi.fn(() => Promise.resolve(res(404, { detail: "x" }))));

    expect(await screen.findByText("見つかりません")).toBeInTheDocument();
  });

  it("空や上限超えは送らず、項目の下に理由を出す", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(res(200, question)));
    renderPage(fetchMock);
    fireEvent.change(await screen.findByLabelText("問題文"), { target: { value: "  " } });
    fireEvent.change(screen.getByLabelText("正答"), { target: { value: "あ".repeat(201) } });
    fireEvent.change(screen.getByLabelText("解説"), { target: { value: "" } });

    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(await screen.findByText(tooLong(200))).toBeInTheDocument();
    expect(screen.getAllByText(REQUIRED)).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("直して保存すると PUT で送る", async () => {
    const fetchMock = vi.fn((_path: string, init?: RequestInit) =>
      Promise.resolve(
        init?.method === "PUT"
          ? res(200, { ...question, question_text: "新しい問題文" })
          : res(200, question),
      ),
    );
    renderPage(fetchMock);
    fireEvent.change(await screen.findByLabelText("問題文"), {
      target: { value: "新しい問題文" },
    });

    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(await screen.findByText("保存しました。")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/questions/5",
      expect.objectContaining({ method: "PUT" }),
    );
  });

  it("削除は「いいえ」なら何もせず、「はい」で消して一覧へ戻る", async () => {
    const fetchMock = vi.fn((_path: string, init?: RequestInit) =>
      Promise.resolve(init?.method === "DELETE" ? res(204) : res(200, question)),
    );
    renderPage(fetchMock);
    fireEvent.click(await screen.findByRole("button", { name: "削除する" }));

    fireEvent.click(screen.getByRole("button", { name: "いいえ" }));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "削除する" }));
    fireEvent.click(screen.getByRole("button", { name: "はい" }));

    await waitFor(() => expect(screen.getByText("問題一覧の画面")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/questions/5",
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});
