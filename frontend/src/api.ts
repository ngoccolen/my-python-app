// バックエンドの API を呼ぶ処理。ログインのトークンは sessionStorage に置く（ページを閉じると消える）

const TOKEN_KEY = "access_token";

export type User = { id: number; name: string; email: string };

export type Unit = {
  id: number;
  subject: string;
  grade: string;
  name: string;
  created_at: string;
  question_count: number;
  confirmed_count: number;
};

export function getToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function clearToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
}

// ログインの期限が切れたとき（API が 401 を返したとき）に呼ぶ関数。App.tsx が登録する
let unauthorizedListener: (() => void) | null = null;

export function onUnauthorized(listener: (() => void) | null): void {
  unauthorizedListener = listener;
}

// ログインが必要な API は、この関数で呼ぶ。トークンを Authorization ヘッダーに付ける
// 401 が返ったら、トークンを捨てて、ログインの画面に戻す
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(path, { ...init, headers });
  if (response.status === 401) {
    clearToken();
    unauthorizedListener?.();
  }
  return response;
}

export async function register(
  username: string,
  email: string,
  password: string,
): Promise<SaveResult<User>> {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password }),
  });
  if (!response.ok) return { ok: false, errors: await readErrors(response) };
  return { ok: true, data: (await response.json()) as User };
}

export async function login(username: string, password: string): Promise<boolean> {
  const response = await fetch("/api/auth/token", {
    method: "POST",
    body: new URLSearchParams({ username, password }),
  });
  if (!response.ok) return false;
  const { access_token } = (await response.json()) as { access_token: string };
  sessionStorage.setItem(TOKEN_KEY, access_token);
  return true;
}

// ログアウトは、トークンを捨てる（サーバーにはトークンを保存していない）
export function logout(): void {
  clearToken();
}

export async function fetchMe(): Promise<User | null> {
  if (!getToken()) return null;
  const response = await apiFetch("/api/auth/me");
  if (!response.ok) return null;
  return (await response.json()) as User;
}

// ---- 保存の API の結果 ----

// 入力の誤り（422）は、バックエンドが項目ごとの日本語の理由を返す
// 形: {"detail": {"errors": {"項目": "理由"}}}。項目が分からない誤りは "form" に入る
export type FieldErrors = Record<string, string>;
export type SaveResult<T> = { ok: true; data: T } | { ok: false; errors: FieldErrors };

// 失敗した応答から、画面に出す理由を読む。画面は errors.項目 をその入力欄の下に、errors.form をフォームの上に出す
// - 422: バックエンドが返す項目ごとの理由
// - ほかの 4xx で detail が文字のもの（HTTPException(409, "日本語") など）: その文を form に
// - それ以外（500 など）: 決まった文を form に
export async function readErrors(response: Response): Promise<FieldErrors> {
  const fallback = { form: "保存できませんでした。もう一度お試しください。" };
  if (response.status < 400 || response.status >= 500) return fallback;
  let body: { detail?: unknown };
  try {
    body = (await response.json()) as { detail?: unknown };
  } catch {
    return fallback;
  }
  const detail = body.detail;
  if (typeof detail === "string") return { form: detail };
  if (response.status === 422) {
    const errors = (detail as { errors?: FieldErrors } | undefined)?.errors;
    return errors ?? { form: "入力を確かめてください。" };
  }
  return fallback;
}

// 保存の API（POST・PUT）を JSON で呼び、SaveResult で返す
// 例: const result = await saveJson<Item>("POST", "/api/items", input);
export async function saveJson<T>(
  method: "POST" | "PUT" | "PATCH",
  path: string,
  body: unknown,
): Promise<SaveResult<T>> {
  const response = await apiFetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) return { ok: false, errors: await readErrors(response) };
  return { ok: true, data: (await response.json()) as T };
}

export type Question = {
  id: number;
  unit_id: number;
  unit_name: string;
  difficulty: string;
  question_text: string;
  answer: string;
  explanation: string;
  is_confirmed: boolean;
  created_at: string;
  updated_at: string;
};

export type AssistKind = "answer" | "explanation" | "review";

export type AssistResult = {
  kind: AssistKind;
  answer: string | null;
  explanation: string | null;
  is_reasonable: boolean | null;
  comments: string[];
};

export type Draft = { question_text: string; answer: string; explanation: string };
