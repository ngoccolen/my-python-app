import { useState } from "react";
import { login, register, type FieldErrors } from "./api";
import { Button, Card, ErrorText, Field } from "./components/ui";

// 登録とログインのフォーム。入力の誤りは、項目ごとの理由を入力欄の下に、項目が分からない理由（form）を上に出す
// ほかのフォームも、この形で作る
export default function AuthForm({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    try {
      if (mode === "signup") {
        const result = await register(String(form.get("name")), email, password);
        if (!result.ok) {
          setErrors(result.errors);
          return;
        }
      }
      if (!(await login(email, password))) {
        setErrors({ form: "メールアドレスかパスワードが違います。" });
        return;
      }
      onLoggedIn();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <Card>
        <form onSubmit={onSubmit}>
          <h2>{mode === "signup" ? "登録" : "ログイン"}</h2>
          {errors.form && (
            <div role="alert">
              <ErrorText>{errors.form}</ErrorText>
            </div>
          )}
          {mode === "signup" && (
            <Field label="名前" htmlFor="name" error={errors.name}>
              <input
                id="name"
                name="name"
                className="input"
                required
                autoComplete="name"
                aria-invalid={errors.name ? true : undefined}
              />
            </Field>
          )}
          <Field label="メールアドレス" htmlFor="email" error={errors.email}>
            <input
              id="email"
              name="email"
              type="email"
              className="input"
              required
              autoComplete="email"
              aria-invalid={errors.email ? true : undefined}
            />
          </Field>
          <Field label="パスワード（8文字以上）" htmlFor="password" error={errors.password}>
            <input
              id="password"
              name="password"
              type="password"
              className="input"
              required
              minLength={8}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              aria-invalid={errors.password ? true : undefined}
            />
          </Field>
          <Button type="submit" disabled={busy} className="btn-block">
            {mode === "signup" ? "登録する" : "ログインする"}
          </Button>
        </form>
      </Card>
      <div className="switch">
        <Button
          variant="ghost"
          onClick={() => {
            setErrors({});
            setMode(mode === "signup" ? "login" : "signup");
          }}
        >
          {mode === "signup" ? "登録済みの人は、ログインへ" : "はじめての人は、登録へ"}
        </Button>
      </div>
    </div>
  );
}
