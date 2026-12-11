import { useState } from "react";
import { login, register, type FieldErrors } from "./api";
import { Button, Card, ErrorText, Field } from "./components/ui";
import { useLocale } from "./i18n";

// 登録とログインのフォーム。入力の誤りは、項目ごとの理由を入力欄の下に、項目が分からない理由（form）を上に出す
// ほかのフォームも、この形で作る
export default function AuthForm({ onLoggedIn }: { onLoggedIn: () => void }) {
  const { t } = useLocale();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const username = String(form.get("username"));
    const password = String(form.get("password"));

    try {
      if (mode === "signup") {
        const result = await register(username, String(form.get("email")), password);
        if (!result.ok) {
          setErrors(result.errors);
          return;
        }
      }
      if (!(await login(username, password))) {
        setErrors({ form: "ユーザー名かパスワードが違います。" });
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
          <h2>{t(mode === "signup" ? "登録" : "ログイン")}</h2>
          {errors.form && (
            <div role="alert">
              <ErrorText>{errors.form}</ErrorText>
            </div>
          )}
          <Field label={t("ユーザー名")} htmlFor="username" error={errors.username}>
            <input
              id="username"
              name="username"
              className="input"
              required
              maxLength={50}
              autoComplete="username"
              aria-invalid={errors.username ? true : undefined}
            />
          </Field>
          {mode === "signup" && (
            <Field label={t("メールアドレス")} htmlFor="email" error={errors.email}>
              <input
                id="email"
                name="email"
                type="email"
                className="input"
                required
                maxLength={255}
                autoComplete="email"
                aria-invalid={errors.email ? true : undefined}
              />
            </Field>
          )}
          <Field
            label={t(mode === "signup" ? "パスワード（8文字以上）" : "パスワード")}
            htmlFor="password"
            error={errors.password}
          >
            <input
              id="password"
              name="password"
              type="password"
              className="input"
              required
              minLength={mode === "signup" ? 8 : undefined}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              aria-invalid={errors.password ? true : undefined}
            />
          </Field>
          <Button type="submit" disabled={busy} className="btn-block">
            {t(mode === "signup" ? "登録する" : "ログインする")}
          </Button>
        </form>
        <div className="auth-switch">
          <Button
            variant="ghost"
            className="auth-link"
            onClick={() => {
              setErrors({});
              setMode(mode === "signup" ? "login" : "signup");
            }}
          >
            {t(mode === "signup" ? "すでにアカウントがあります" : "アカウントを作成")}
          </Button>
        </div>
      </Card>
    </div>
  );
}
