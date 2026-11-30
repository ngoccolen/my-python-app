import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AuthForm from "./AuthForm";

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

function stubFetch(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: status < 400,
      status,
      json: () => Promise.resolve(body),
    }),
  );
}

// 登録のフォームに入れて、「登録する」を押す
function submitSignup() {
  render(<AuthForm onLoggedIn={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "はじめての人は、登録へ" }));
  fireEvent.change(screen.getByLabelText("名前"), { target: { value: "テスト" } });
  fireEvent.change(screen.getByLabelText("メールアドレス"), {
    target: { value: "t@example.com" },
  });
  fireEvent.change(screen.getByLabelText("パスワード（8文字以上）"), {
    target: { value: "password-1234" },
  });
  fireEvent.click(screen.getByRole("button", { name: "登録する" }));
}

describe("AuthForm", () => {
  it("登録済みのメールアドレスなら、API の文をフォームの上に出す", async () => {
    stubFetch(409, { detail: "このメールアドレスは登録されています。" });

    submitSignup();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "このメールアドレスは登録されています。",
    );
  });

  it("入力の誤り（422）なら、理由をその入力欄の下に出す", async () => {
    stubFetch(422, {
      detail: {
        errors: { name: "100文字までにしてください。", password: "8文字以上にしてください。" },
      },
    });

    submitSignup();

    expect(await screen.findByText("100文字までにしてください。")).toBeInTheDocument();
    expect(screen.getByText("8文字以上にしてください。")).toBeInTheDocument();
    expect(screen.getByLabelText("名前")).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("ログインできなければ、フォームの上に理由を出す", async () => {
    stubFetch(401, { detail: "メールアドレスかパスワードが違います。" });
    render(<AuthForm onLoggedIn={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("メールアドレス"), {
      target: { value: "t@example.com" },
    });
    fireEvent.change(screen.getByLabelText("パスワード（8文字以上）"), {
      target: { value: "wrong-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ログインする" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "メールアドレスかパスワードが違います。",
    );
  });
});
