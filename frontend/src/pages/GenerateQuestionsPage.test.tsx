import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AI_FAILED,
  AI_TIMEOUT,
  GENERATE_WAITING,
  NO_UNITS_GUIDE,
  PERSONAL_INFO_NOTICE,
  REQUIRED,
  tooLong,
} from "../messages";
import GenerateQuestionsPage from "./GenerateQuestionsPage";

afterEach(() => {
  vi.unstubAllGlobals();
});

const UNITS = [
  { id: 1, subject: "数学", grade: "中学2年", name: "連立方程式の利用" },
  { id: 2, subject: "理科", grade: "中学1年", name: "光と音" },
];
const DRAFTS = [
  { question_text: "問題A", answer: "答えA", explanation: "解説A" },
  { question_text: "問題B", answer: "答えB", explanation: "解説B" },
];

type Handler = (path: string, init?: RequestInit) => Partial<Response> | Promise<Partial<Response>>;

function json(body: unknown, status = 200): Partial<Response> {
  return { ok: status < 400, status, json: () => Promise.resolve(body) };
}

function stubApi(handlers: { units?: unknown[]; generate?: Handler; save?: Handler }) {
  const fetchMock = vi.fn((path: string, init?: RequestInit) => {
    if (path === "/api/units") return Promise.resolve(json(handlers.units ?? UNITS));
    if (path === "/api/questions/generate" && handlers.generate)
      return Promise.resolve(handlers.generate(path, init));
    if (path === "/api/questions" && handlers.save)
      return Promise.resolve(handlers.save(path, init));
    return Promise.reject(new Error(`unexpected ${path}`));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderPage(url = "/questions/generate") {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/questions/generate" element={<GenerateQuestionsPage />} />
        <Route path="/units" element={<h1>単元一覧</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function generate(aim = "式を立てられるか確かめる") {
  await screen.findByRole("option", { name: /連立方程式の利用/ });
  fireEvent.change(screen.getByLabelText("ねらい"), { target: { value: aim } });
  fireEvent.click(screen.getByRole("button", { name: "AIで素案を作る" }));
}

function bodyOf(fetchMock: ReturnType<typeof stubApi>, path: string) {
  const call = fetchMock.mock.calls.find(([p]) => p === path) as [string, RequestInit];
  return JSON.parse(call[1].body as string) as Record<string, unknown>;
}

describe("GenerateQuestionsPage", () => {
  it("個人情報の注意が出て、?unit_id= の単元が選ばれている", async () => {
    stubApi({});
    renderPage("/questions/generate?unit_id=2");

    expect(screen.getByText(PERSONAL_INFO_NOTICE)).toBeInTheDocument();
    await screen.findByRole("option", { name: /光と音/ });
    await waitFor(() => expect(screen.getByLabelText("単元")).toHaveValue("2"));
  });

  it("単元が1つもないときは、登録を案内してAIのボタンを押せなくする", async () => {
    stubApi({ units: [] });
    renderPage();

    expect(await screen.findByText(NO_UNITS_GUIDE)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "単元を登録" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "AIで素案を作る" })).toBeDisabled();
  });

  it("ねらいが空・100文字超のときは送らずに理由を出す", async () => {
    const fetchMock = stubApi({});
    renderPage();

    await generate("  ");
    expect(await screen.findByText(REQUIRED)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("ねらい"), { target: { value: "あ".repeat(101) } });
    fireEvent.click(screen.getByRole("button", { name: "AIで素案を作る" }));
    expect(await screen.findByText(tooLong(100))).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([p]) => p === "/api/questions/generate")).toBe(false);
  });

  it("作成中は待ち表示を出してボタンを押せなくし、素案を問題数分出す", async () => {
    let finish: (value: Partial<Response>) => void = () => {};
    const fetchMock = stubApi({
      generate: () => new Promise((resolve) => (finish = resolve)),
    });
    renderPage();

    await generate();

    expect(await screen.findByText(GENERATE_WAITING)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "AIで素案を作る" })).toBeDisabled();
    expect(bodyOf(fetchMock, "/api/questions/generate")).toEqual({
      unit_id: 1,
      difficulty: "ふつう",
      aim: "式を立てられるか確かめる",
      count: 3,
    });

    finish(json(DRAFTS));

    expect(await screen.findByDisplayValue("問題A")).toBeInTheDocument();
    expect(screen.getByDisplayValue("問題B")).toBeInTheDocument();
    expect(screen.queryByText(GENERATE_WAITING)).not.toBeInTheDocument();
  });

  it("AIが失敗したら決まったメッセージを出し、入力した内容は残る", async () => {
    stubApi({ generate: () => json({ detail: "raw error" }, 502) });
    renderPage();

    await generate("残したいねらい");

    expect(await screen.findByRole("alert")).toHaveTextContent(AI_FAILED);
    expect(screen.getByLabelText("ねらい")).toHaveValue("残したいねらい");
    expect(screen.queryByText("raw error")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "保存" })).not.toBeInTheDocument();
  });

  it("時間切れ(504)は、時間切れのメッセージを出す", async () => {
    stubApi({ generate: () => json({ detail: "raw" }, 504) });
    renderPage();

    await generate();

    expect(await screen.findByRole("alert")).toHaveTextContent(AI_TIMEOUT);
  });

  it("本文のない500でも、決まったメッセージを出す", async () => {
    stubApi({
      generate: () => ({
        ok: false,
        status: 500,
        json: () => Promise.reject(new Error("no json")),
      }),
    });
    renderPage();

    await generate();

    expect(await screen.findByRole("alert")).toHaveTextContent(AI_FAILED);
  });

  it("素案を直し、外した問題を除いて保存すると、単元一覧に移る", async () => {
    const fetchMock = stubApi({
      generate: () => json(DRAFTS),
      save: () => json([], 201),
    });
    renderPage();
    await generate();
    fireEvent.change(await screen.findByDisplayValue("答えB"), { target: { value: "直した答え" } });

    const first = screen.getAllByRole("listitem")[0];
    fireEvent.click(within(first).getByRole("button", { name: "この問題を外す" }));
    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(await screen.findByRole("heading", { name: "単元一覧" })).toBeInTheDocument();
    expect(bodyOf(fetchMock, "/api/questions")).toEqual({
      unit_id: 1,
      difficulty: "ふつう",
      items: [{ question_text: "問題B", answer: "直した答え", explanation: "解説B" }],
    });
  });

  it("空の項目は、送らずにその項目の下に理由を出す", async () => {
    const fetchMock = stubApi({ generate: () => json(DRAFTS), save: () => json([], 201) });
    renderPage();
    await generate();
    fireEvent.change(await screen.findByDisplayValue("答えA"), { target: { value: " " } });

    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(await screen.findByText(REQUIRED)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([p]) => p === "/api/questions")).toBe(false);
  });
});
