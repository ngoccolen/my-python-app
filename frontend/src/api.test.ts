import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch, onUnauthorized, readErrors, saveJson } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
  onUnauthorized(null);
  sessionStorage.clear();
});

function fakeResponse(status: number, body: unknown): Response {
  return { ok: status < 400, status, json: () => Promise.resolve(body) } as Response;
}

describe("readErrors", () => {
  it("422 なら、項目ごとの理由を返す", async () => {
    const errors = await readErrors(
      fakeResponse(422, { detail: { errors: { name: "入力してください。" } } }),
    );

    expect(errors).toEqual({ name: "入力してください。" });
  });

  it("ほかの 4xx で detail が文なら、その文を form に返す", async () => {
    expect(
      await readErrors(fakeResponse(409, { detail: "このメールアドレスは登録されています。" })),
    ).toEqual({ form: "このメールアドレスは登録されています。" });
  });

  it("ほかの失敗なら、form に決まった文を返す", async () => {
    expect(await readErrors(fakeResponse(500, {}))).toEqual({
      form: "保存できませんでした。もう一度お試しください。",
    });
  });
});

describe("saveJson", () => {
  it("保存できたら、data に応答を入れる", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(fakeResponse(201, { id: 1 })));

    expect(await saveJson("POST", "/api/items", { name: "a" })).toEqual({
      ok: true,
      data: { id: 1 },
    });
  });

  it("入力の誤りなら、errors に理由を入れる", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          fakeResponse(422, { detail: { errors: { name: "入力してください。" } } }),
        ),
    );

    expect(await saveJson("POST", "/api/items", { name: "" })).toEqual({
      ok: false,
      errors: { name: "入力してください。" },
    });
  });
});

describe("apiFetch", () => {
  it("401 が返ったら、トークンを捨てて、登録した関数を呼ぶ", async () => {
    sessionStorage.setItem("access_token", "old-token");
    const listener = vi.fn();
    onUnauthorized(listener);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(fakeResponse(401, { detail: "x" })));

    await apiFetch("/api/items");

    expect(listener).toHaveBeenCalledOnce();
    expect(sessionStorage.getItem("access_token")).toBeNull();
  });
});
