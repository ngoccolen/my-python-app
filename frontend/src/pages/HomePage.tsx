import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiFetch, type Unit } from "../api";
import { useLocale } from "../i18n";
import { useSession } from "../session";

type Totals = { units: number; questions: number; confirmed: number };

const SHORTCUTS = [
  {
    to: "/units/new",
    title: "単元を登録",
    text: "科目・学年/レベル・単元名を登録します。",
    tone: "primary",
  },
  {
    to: "/questions/generate",
    title: "問題をAIで作る",
    text: "単元と難易度を選んで、問題の素案を作ります。",
    tone: "ai",
  },
  {
    to: "/questions",
    title: "問題一覧",
    text: "保存した問題を確認し、確認済みにします。",
    tone: "plain",
  },
  {
    to: "/units",
    title: "単元一覧",
    text: "単元ごとの問題数と確認の進み具合を見ます。",
    tone: "plain",
  },
] as const;

const STEPS = [
  { title: "単元を登録する", text: "教える科目と単元を決めます。" },
  { title: "AIで素案を作る", text: "難易度とねらいを選び、素案を確かめて保存します。" },
  { title: "確認済みにする", text: "内容を読んで、問題ごとに確認済みにします。" },
] as const;

// ログインした人のホーム。数は自分の単元から数えた実際の値で、ここから各画面へ進む
export default function HomePage() {
  const { user } = useSession();
  const { t } = useLocale();
  const [totals, setTotals] = useState<Totals | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch("/api/units")
      .then(async (response) => {
        if (cancelled || !response.ok) return;
        const units = (await response.json()) as Unit[];
        setTotals({
          units: units.length,
          questions: units.reduce((sum, unit) => sum + unit.question_count, 0),
          confirmed: units.reduce((sum, unit) => sum + unit.confirmed_count, 0),
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const unconfirmed = totals ? totals.questions - totals.confirmed : 0;

  return (
    <>
      <section className="home-hero">
        <div className="home-hero-text">
          <h1>{t("小テストの問題を、AIと一緒に作る")}</h1>
          <p className="home-hero-lead">
            {t("単元を決めて、AIの素案を読んで直し、確認済みの問題だけをためていきます。")}
          </p>
          <p className="home-hero-user">
            {t("{name} さんがログインしています。", { name: user?.name ?? "" })}
          </p>
        </div>
      </section>

      {totals && (
        <dl className="home-stats">
          <div className="home-stat">
            <dt>{t("登録した単元")}</dt>
            <dd>
              {totals.units}
              <span>{t("個")}</span>
            </dd>
          </div>
          <div className="home-stat">
            <dt>{t("保存した問題")}</dt>
            <dd>
              {totals.questions}
              <span>{t("問")}</span>
            </dd>
          </div>
          <div className="home-stat">
            <dt>{t("確認済み")}</dt>
            <dd className="home-stat-ok">
              {totals.confirmed}
              <span>{t("問")}</span>
            </dd>
          </div>
          <div className="home-stat">
            <dt>{t("未確認")}</dt>
            <dd>
              {unconfirmed}
              <span>{t("問")}</span>
            </dd>
          </div>
        </dl>
      )}

      <h2 className="home-heading">{t("はじめる")}</h2>
      <div className="home-shortcuts">
        {SHORTCUTS.map(({ to, title, text, tone }) => (
          <Link key={to} to={to} className={`home-shortcut home-shortcut-${tone}`}>
            <span className="home-shortcut-title">{t(title)}</span>
            <span className="home-shortcut-text">{t(text)}</span>
          </Link>
        ))}
      </div>

      <h2 className="home-heading">{t("つかいかた")}</h2>
      <ol className="home-steps">
        {STEPS.map(({ title, text }) => (
          <li key={title} className="home-step">
            <span className="home-step-title">{t(title)}</span>
            <span className="home-step-text">{t(text)}</span>
          </li>
        ))}
      </ol>
    </>
  );
}
