import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONFIRMED_LABEL,
  QUESTIONS_EMPTY,
  QUESTIONS_LOAD_ERROR,
  UNCONFIRMED_LABEL,
} from "../messages";
import QuestionsPage from "./QuestionsPage";

afterEach(() => {
  vi.unstubAllGlobals();
});

const unit = {
  id: 1,
  subject: "数学",
  grade: "中学2年",
  name: "連立方程式の利用",
  created_at: "2026-11-23T05:30:00+00:00",
  question_count: 1,
  confirmed_count: 0,
};

const question = {
  id: 5,
  unit_id: 1,
  unit_name: "連立方程式の利用",
  difficulty: "ふつう",
  question_text: "あ".repeat(60),
  answer: "正答",
  explanation: "解説",
  is_confirmed: false,
  created_at: "2026-11-23T05:30:00+00:00",
  updated_at: "2026-11-23T05:30:00+00:00",
};

function ok(body: unknown) {
  return { ok: true, status: 200, json: () => Promise.resolve(body) };
}

function stubApi(questions: unknown[]) {
  const fetchMock = vi.fn((path: string, init?: RequestInit) => {
    if (path.startsWith("/api/units")) return Promise.resolve(ok([unit]));
    if (init?.method === "PATCH") {
      const { is_confirmed } = JSON.parse(init.body as string) as { is_confirmed: boolean };
      return Promise.resolve(ok({ ...question, is_confirmed }));
    }
    return Promise.resolve(ok(questions));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderPage() {
  render(
    <MemoryRouter>
      <QuestionsPage />
    </MemoryRouter>,
  );
}

describe("QuestionsPage", () => {
  it("問題文は先頭50文字まで、単元・難易度・未確認と一緒に出し、詳細へのリンクを持つ", async () => {
    stubApi([question]);

    renderPage();

    const item = await screen.findByRole("listitem");
    expect(item).toHaveTextContent(`${"あ".repeat(50)}…`);
    expect(item).not.toHaveTextContent("あ".repeat(51));
    expect(item).toHaveTextContent("連立方程式の利用");
    expect(item).toHaveTextContent("ふつう");
    expect(item).toHaveTextContent(UNCONFIRMED_LABEL);
    expect(within(item).getByRole("link")).toHaveAttribute("href", "/questions/5");
  });

  it("問題がないときは案内を出す", async () => {
    stubApi([]);

    renderPage();

    expect(await screen.findByText(QUESTIONS_EMPTY)).toBeInTheDocument();
  });

  it("絞り込むと、その条件で API を呼ぶ", async () => {
    const fetchMock = stubApi([question]);
    renderPage();
    await screen.findByRole("listitem");

    fireEvent.change(screen.getByLabelText("難易度で絞り込む"), { target: { value: "ふつう" } });
    fireEvent.change(screen.getByLabelText("確認済み状態で絞り込む"), {
      target: { value: "false" },
    });

    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith(
        "/api/questions?difficulty=%E3%81%B5%E3%81%A4%E3%81%86&confirmed=false",
        expect.anything(),
      ),
    );
  });

  it("確認済みボタンで切り替え、もう一度押すと未確認に戻る", async () => {
    const fetchMock = stubApi([question]);
    renderPage();
    const item = await screen.findByRole("listitem");

    fireEvent.click(within(item).getByRole("button", { name: CONFIRMED_LABEL }));
    await waitFor(() =>
      expect(within(item).getByRole("button")).toHaveAttribute("aria-pressed", "true"),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/questions/5/confirmed",
      expect.objectContaining({ method: "PATCH", body: JSON.stringify({ is_confirmed: true }) }),
    );

    fireEvent.click(within(item).getByRole("button"));
    await waitFor(() =>
      expect(within(item).getByRole("button")).toHaveAttribute("aria-pressed", "false"),
    );
    expect(item).toHaveTextContent(UNCONFIRMED_LABEL);
  });

  it("読み込みに失敗したら、決まった文を出す", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    renderPage();

    expect(await screen.findByText(QUESTIONS_LOAD_ERROR)).toBeInTheDocument();
  });
});
