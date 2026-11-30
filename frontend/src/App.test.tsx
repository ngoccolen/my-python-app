import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "./api";
import App from "./App";

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
  window.history.pushState({}, "", "/");
});

// ユニットテストではバックエンドを呼ばず、fetch を偽物に置き換える
function stubMe() {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ id: 1, name: "テスト", email: "t@example.com" }),
    }),
  );
}

describe("App", () => {
  it("ログインしていないと、ログインのフォームを表示する", async () => {
    render(<App />);

    expect(await screen.findByRole("heading", { name: "ログイン" })).toBeInTheDocument();
  });

  it("ログインしていないで、ほかの URL を開いても、ログインのフォームを表示する", async () => {
    window.history.pushState({}, "", "/items/1");
    render(<App />);

    expect(await screen.findByRole("heading", { name: "ログイン" })).toBeInTheDocument();
  });

  it("ログインしていると、名前を表示する", async () => {
    sessionStorage.setItem("access_token", "token");
    stubMe();

    render(<App />);

    expect(await screen.findByText("テスト さんがログインしています。")).toBeInTheDocument();
    expect(screen.getByText("テスト さん")).toBeInTheDocument();
  });

  it("無い URL を開くと「見つかりません」を表示する", async () => {
    sessionStorage.setItem("access_token", "token");
    window.history.pushState({}, "", "/no-such-page");
    stubMe();

    render(<App />);

    expect(await screen.findByRole("heading", { name: "見つかりません" })).toBeInTheDocument();
  });

  it("ログアウトすると、ログインのフォームに戻る", async () => {
    sessionStorage.setItem("access_token", "token");
    stubMe();
    render(<App />);

    fireEvent.click(await screen.findByRole("button", { name: "ログアウト" }));

    expect(await screen.findByRole("heading", { name: "ログイン" })).toBeInTheDocument();
    expect(sessionStorage.getItem("access_token")).toBeNull();
  });

  it("ログインの期限が切れて API が 401 を返すと、ログインのフォームに戻る", async () => {
    sessionStorage.setItem("access_token", "token");
    stubMe();
    render(<App />);
    await screen.findByText("テスト さんがログインしています。");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 401, json: () => Promise.resolve({}) }),
    );
    await act(() => apiFetch("/api/items"));

    expect(await screen.findByRole("heading", { name: "ログイン" })).toBeInTheDocument();
  });
});
