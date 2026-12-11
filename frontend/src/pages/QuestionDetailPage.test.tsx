import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AI_TIMEOUT,
  ASSIST_FAILED,
  ASSIST_WAITING,
  REQUIRED,
  REVIEW_NOT_REASONABLE,
  tooLong,
} from "../messages";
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

  function assistMock(assistResponse: unknown) {
    return vi.fn((path: string, _init?: RequestInit) =>
      Promise.resolve(path.endsWith("/assist") ? assistResponse : res(200, question)),
    );
  }

  const noSuggestion = { answer: null, explanation: null, is_reasonable: null, comments: [] };

  it("直している途中の内容をAIに渡し、提案は「使う」を押すまで入力欄に入らない", async () => {
    const fetchMock = assistMock(
      res(200, { ...noSuggestion, kind: "answer", answer: "新しい正答" }),
    );
    renderPage(fetchMock);
    fireEvent.change(await screen.findByLabelText("問題文"), { target: { value: "直した問題文" } });

    fireEvent.click(screen.getByRole("button", { name: "AIで正答を作り直す" }));

    expect(await screen.findByText("新しい正答")).toBeInTheDocument();
    expect(screen.getByLabelText("正答")).toHaveValue("正答");
    const call = fetchMock.mock.calls.find(([path]) => path.endsWith("/assist"));
    const [path, init] = call as unknown as [string, RequestInit];
    expect(path).toBe("/api/questions/5/assist");
    expect(JSON.parse(init.body as string)).toEqual({
      kind: "answer",
      question_text: "直した問題文",
      answer: "正答",
      explanation: "解説",
    });

    fireEvent.click(screen.getByRole("button", { name: "使う" }));

    expect(screen.getByLabelText("正答")).toHaveValue("新しい正答");
    expect(fetchMock.mock.calls.some(([, init]) => (init as RequestInit)?.method === "PUT")).toBe(
      false,
    );
  });

  it("解説の提案を「使う」と解説の入力欄に入る", async () => {
    renderPage(
      assistMock(res(200, { ...noSuggestion, kind: "explanation", explanation: "新しい解説" })),
    );
    await screen.findByLabelText("解説");

    fireEvent.click(screen.getByRole("button", { name: "AIで解説を作り直す" }));
    fireEvent.click(await screen.findByRole("button", { name: "使う" }));

    expect(screen.getByLabelText("解説")).toHaveValue("新しい解説");
  });

  it("チェックの結果を出し、入力欄は変えない", async () => {
    renderPage(
      assistMock(
        res(200, {
          ...noSuggestion,
          kind: "review",
          is_reasonable: false,
          comments: ["条件が足りません"],
        }),
      ),
    );
    await screen.findByLabelText("問題文");

    fireEvent.click(screen.getByRole("button", { name: "AIで問題をチェックする" }));

    expect(await screen.findByText(REVIEW_NOT_REASONABLE)).toBeInTheDocument();
    expect(screen.getByText("条件が足りません")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "使う" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("問題文")).toHaveValue("問題文");
  });

  it("待っている間は待ち表示を出し、AIのボタンを押せなくする", async () => {
    let finish: (value: unknown) => void = () => {};
    const waiting = new Promise((resolve) => {
      finish = resolve;
    });
    renderPage(assistMock(waiting));
    await screen.findByLabelText("問題文");

    fireEvent.click(screen.getByRole("button", { name: "AIで正答を作り直す" }));

    expect(await screen.findByText(ASSIST_WAITING)).toBeInTheDocument();
    for (const name of ["AIで正答を作り直す", "AIで解説を作り直す", "AIで問題をチェックする"]) {
      expect(screen.getByRole("button", { name })).toBeDisabled();
    }
    finish(res(200, { ...noSuggestion, kind: "answer", answer: "x" }));
    await waitFor(() => expect(screen.queryByText(ASSIST_WAITING)).not.toBeInTheDocument());
  });

  it.each([
    [502, ASSIST_FAILED],
    [504, AI_TIMEOUT],
  ])("AIが失敗(%i)したら決まったメッセージを出し、入力欄は変えない", async (status, message) => {
    renderPage(assistMock(res(status, { detail: "x" })));
    fireEvent.change(await screen.findByLabelText("正答"), { target: { value: "直した正答" } });

    fireEvent.click(screen.getByRole("button", { name: "AIで正答を作り直す" }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByLabelText("正答")).toHaveValue("直した正答");
    expect(screen.queryByRole("button", { name: "使う" })).not.toBeInTheDocument();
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
