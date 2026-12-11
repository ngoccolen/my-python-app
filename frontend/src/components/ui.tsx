// 画面の共通の部品。画面はこの部品と index.css のクラスだけで作る（規約の「Screens and their look」）
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router";
import { useLocale } from "../i18n";

type Variant = "primary" | "secondary" | "ai" | "danger" | "ghost";

// type の既定は "button"（押してもフォームを送らない）。フォームを送るボタンには type="submit" を付ける
export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={`btn btn-${variant} ${className}`} {...props} />;
}

export function LinkButton({
  to,
  variant = "secondary",
  children,
}: {
  to: string;
  variant?: Variant;
  children: ReactNode;
}) {
  return (
    <Link to={to} className={`btn btn-${variant}`}>
      {children}
    </Link>
  );
}

export function Card({
  children,
  className = "",
  title,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

export function PageHeader({
  title,
  description,
  back,
  actions,
}: {
  title: string;
  description?: string;
  back?: { to: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <>
      {back && (
        <Link to={back.to} className="back-link">
          ← {back.label}
        </Link>
      )}
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="actions">{actions}</div>}
      </div>
    </>
  );
}

// サーバーが日本語で返した理由は、ここで今の言語にする
export function ErrorText({ children }: { children?: ReactNode }) {
  const { tr } = useLocale();
  if (!children) return null;
  return <p className="error-text">{typeof children === "string" ? tr(children) : children}</p>;
}

// ラベル・入力欄・理由をまとめる。入力欄は children に渡す（id は htmlFor と合わせる）
export function Field({
  label,
  htmlFor,
  optional,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <div className="field">
      <label className="field-label" htmlFor={htmlFor}>
        {label}
        {optional && <span className="optional">{t("任意")}</span>}
      </label>
      {children}
      {hint && <div className="field-hint">{hint}</div>}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
