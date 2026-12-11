import { useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Link, Route, Routes, useNavigate } from "react-router";
import AuthForm from "./AuthForm";
import { fetchMe, logout, onUnauthorized, type User } from "./api";
import LanguageSwitcher from "./components/LanguageSwitcher";
import { Button } from "./components/ui";
import { LocaleProvider, useLocale } from "./i18n";
import GenerateQuestionsPage from "./pages/GenerateQuestionsPage";
import HomePage from "./pages/HomePage";
import NotFoundPage from "./pages/NotFoundPage";
import QuestionDetailPage from "./pages/QuestionDetailPage";
import QuestionsPage from "./pages/QuestionsPage";
import UnitFormPage from "./pages/UnitFormPage";
import UnitsPage from "./pages/UnitsPage";
import { SessionContext, useSession } from "./session";

// ログインが必要な画面。ログインしていなければ、ログインの画面を出す（ログインしたら、その画面に戻る）
function RequireLogin({ children }: { children: ReactNode }) {
  const { user, setUser } = useSession();
  if (!user) return <AuthForm onLoggedIn={async () => setUser(await fetchMe())} />;
  return <>{children}</>;
}

function Header() {
  const { user, setUser } = useSession();
  const { t } = useLocale();
  const navigate = useNavigate();
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Link to="/" className="logo">
          <span className="logo-mark" aria-hidden>
            問
          </span>
          <span className="logo-name">{t("小テストメーカー")}</span>
        </Link>
        <LanguageSwitcher />
        {user && (
          <>
            <span className="header-user">{t("{name} さん", { name: user.name })}</span>
            <Button
              variant="ghost"
              onClick={() => {
                logout();
                setUser(null);
                void navigate("/");
              }}
            >
              {t("ログアウト")}
            </Button>
          </>
        )}
      </div>
    </header>
  );
}

export default function App() {
  return (
    <LocaleProvider>
      <AppContent />
    </LocaleProvider>
  );
}

function AppContent() {
  const { t } = useLocale();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // API が 401 を返したら（ログインの期限が切れたら）、ログインの画面に戻す
  useEffect(() => {
    onUnauthorized(() => setUser(null));
    return () => onUnauthorized(null);
  }, []);

  // ログインしている人を、バックエンドの /api/auth/me で確かめる
  useEffect(() => {
    let cancelled = false;
    void fetchMe().then((me) => {
      if (cancelled) return;
      setUser(me);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <main>{t("読み込み中…")}</main>;

  // 画面を足すときは、ここに Route を足す（画面は pages/ に置く）
  const page = (element: ReactNode) => <RequireLogin>{element}</RequireLogin>;

  return (
    <SessionContext.Provider value={{ user, setUser }}>
      <BrowserRouter>
        <Header />
        <main>
          <Routes>
            <Route path="/" element={page(<HomePage />)} />
            <Route path="/units" element={page(<UnitsPage />)} />
            <Route path="/units/new" element={page(<UnitFormPage />)} />
            <Route path="/units/:id/edit" element={page(<UnitFormPage />)} />
            <Route path="/questions/generate" element={page(<GenerateQuestionsPage />)} />
            <Route path="/questions" element={page(<QuestionsPage />)} />
            <Route path="/questions/:id" element={page(<QuestionDetailPage />)} />
            <Route path="*" element={page(<NotFoundPage />)} />
          </Routes>
        </main>
      </BrowserRouter>
    </SessionContext.Provider>
  );
}
