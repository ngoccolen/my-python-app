import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AuthForm from "./AuthForm";

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

function stubFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: status < 400,
    status,
    json: () => Promise.resolve(body),
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

// 登録の画面を開いて、入力して送る
function submitSignup() {
  render(<AuthForm onLoggedIn={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "アカウントを作成" }));
  fireEvent.change(screen.getByLabelText("ユーザー名"), { target: { value: "teacher1" } });
  fireEvent.change(screen.getByLabelText("メールアドレス"), {
    target: { value: "teacher1@example.com" },
  });
  fireEvent.change(screen.getByLabelText("パスワード（8文字以上）"), {
    target: { value: "password-1234" },
  });
  fireEvent.click(screen.getByRole("button", { name: "登録する" }));
}

describe("AuthForm", () => {
  it("ログインの画面には、ユーザー名とパスワードだけがある", () => {
    render(<AuthForm onLoggedIn={vi.fn()} />);

    expect(screen.getByLabelText("ユーザー名")).toBeInTheDocument();
    expect(screen.getByLabelText("パスワード")).toBeInTheDocument();
    expect(screen.queryByLabelText("メールアドレス")).not.toBeInTheDocument();
  });

  it("「アカウントを作成」の案内が、ログインと同じカードの中にある", () => {
    render(<AuthForm onLoggedIn={vi.fn()} />);

    const card = screen.getByRole("heading", { name: "ログイン" }).closest("section");
    expect(card).toContainElement(screen.getByRole("button", { name: "アカウントを作成" }));
  });

  it("登録の画面には、メールアドレスの欄があり、API にも送る", async () => {
    const fetchMock = stubFetch(409, { detail: "このユーザー名は登録されています。" });

    submitSignup();

    await screen.findByRole("alert");
    const [path, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(path).toBe("/api/auth/register");
    expect(JSON.parse(init.body as string)).toEqual({
      username: "teacher1",
      email: "teacher1@example.com",
      password: "password-1234",
    });
  });

  it("登録で 409 のときは、API の日本語のメッセージをフォームの上に出す", async () => {
    stubFetch(409, { detail: "このメールアドレスは登録されています。" });

    submitSignup();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "このメールアドレスは登録されています。",
    );
  });

  it("入力の誤り(422)は、項目の下に出す", async () => {
    stubFetch(422, {
      detail: {
        errors: {
          email: "メールアドレスの形で入れてください。",
          password: "8文字以上にしてください。",
        },
      },
    });

    submitSignup();

    expect(await screen.findByText("メールアドレスの形で入れてください。")).toBeInTheDocument();
    expect(screen.getByText("8文字以上にしてください。")).toBeInTheDocument();
    expect(screen.getByLabelText("メールアドレス")).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("ログインに失敗したら、フォームの上にメッセージを出す", async () => {
    stubFetch(401, { detail: "ユーザー名かパスワードが違います。" });
    render(<AuthForm onLoggedIn={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("ユーザー名"), { target: { value: "teacher1" } });
    fireEvent.change(screen.getByLabelText("パスワード"), {
      target: { value: "wrong-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ログインする" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "ユーザー名かパスワードが違います。",
    );
  });
});
