import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiFetch, saveJson, type Question, type Unit } from "../api";
import { Button, Card, ErrorText, Field, PageHeader } from "../components/ui";
import { formatDateTime } from "../format";
import { useLocale } from "../i18n";
import {
  CONFIRMED_LABEL,
  CONFIRM_FAILED,
  LOADING,
  QUESTIONS_EMPTY,
  QUESTIONS_LOAD_ERROR,
  QUESTIONS_NO_MATCH,
  UNCONFIRMED_LABEL,
} from "../messages";

const DIFFICULTIES = ["やさしい", "ふつう", "むずかしい"] as const;
const PREVIEW_LENGTH = 50;

function preview(text: string): string {
  const chars = Array.from(text);
  return chars.length > PREVIEW_LENGTH ? `${chars.slice(0, PREVIEW_LENGTH).join("")}…` : text;
}

export default function QuestionsPage() {
  const { t } = useLocale();
  const [units, setUnits] = useState<Unit[]>([]);
  const [unitId, setUnitId] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [confirmed, setConfirmed] = useState("all");
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [error, setError] = useState("");
  const [toggleError, setToggleError] = useState("");
  const [toggling, setToggling] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch("/api/units")
      .then(async (response) => {
        if (!cancelled && response.ok) setUnits((await response.json()) as Unit[]);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (unitId) params.set("unit_id", unitId);
    if (difficulty) params.set("difficulty", difficulty);
    if (confirmed !== "all") params.set("confirmed", confirmed);
    apiFetch(`/api/questions?${params.toString()}`)
      .then(async (response) => {
        if (cancelled) return;
        if (!response.ok) {
          setError(QUESTIONS_LOAD_ERROR);
          return;
        }
        setError("");
        setToggleError("");
        setQuestions((await response.json()) as Question[]);
      })
      .catch(() => {
        if (!cancelled) setError(QUESTIONS_LOAD_ERROR);
      });
    return () => {
      cancelled = true;
    };
  }, [unitId, difficulty, confirmed]);

  async function toggle(question: Question) {
    setToggling(question.id);
    setToggleError("");
    try {
      const result = await saveJson<Question>("PATCH", `/api/questions/${question.id}/confirmed`, {
        is_confirmed: !question.is_confirmed,
      });
      if (!result.ok) {
        setToggleError(CONFIRM_FAILED);
        return;
      }
      setQuestions(
        (current) =>
          current?.map((item) => (item.id === question.id ? result.data : item)) ?? current,
      );
    } catch {
      setToggleError(CONFIRM_FAILED);
    } finally {
      setToggling(null);
    }
  }

  const filtering = unitId !== "" || difficulty !== "" || confirmed !== "all";

  return (
    <>
      <PageHeader title={t("問題一覧")} back={{ to: "/units", label: t("単元一覧") }} />
      <Card>
        <div className="form-row">
          <Field label={t("単元で絞り込む")} htmlFor="filter-unit">
            <select
              id="filter-unit"
              className="input"
              value={unitId}
              onChange={(event) => setUnitId(event.target.value)}
            >
              <option value="">{t("すべて")}</option>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.name}（{unit.subject}／{unit.grade}）
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("難易度で絞り込む")} htmlFor="filter-difficulty">
            <select
              id="filter-difficulty"
              className="input"
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
            >
              <option value="">{t("すべて")}</option>
              {DIFFICULTIES.map((item) => (
                <option key={item} value={item}>
                  {t(item)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("確認済み状態で絞り込む")} htmlFor="filter-confirmed">
            <select
              id="filter-confirmed"
              className="input"
              value={confirmed}
              onChange={(event) => setConfirmed(event.target.value)}
            >
              <option value="all">{t("すべて")}</option>
              <option value="true">{t(CONFIRMED_LABEL)}</option>
              <option value="false">{t(UNCONFIRMED_LABEL)}</option>
            </select>
          </Field>
        </div>
      </Card>
      <ErrorText>{error}</ErrorText>
      <ErrorText>{toggleError}</ErrorText>
      {questions === null && !error && <p>{t(LOADING)}</p>}
      {questions !== null && questions.length === 0 && (
        <Card>
          <div className="empty">
            <p className="empty-text">{t(filtering ? QUESTIONS_NO_MATCH : QUESTIONS_EMPTY)}</p>
          </div>
        </Card>
      )}
      {questions !== null && questions.length > 0 && (
        <ul className="list">
          {questions.map((question) => (
            <li key={question.id} className="card question-item">
              <Link to={`/questions/${question.id}`} className="question-link">
                {preview(question.question_text)}
              </Link>
              <div className="question-meta">
                <span>{question.unit_name}</span>
                <span className="badge">{t(question.difficulty)}</span>
                <span className={question.is_confirmed ? "badge badge-ok" : "badge"}>
                  {t(question.is_confirmed ? CONFIRMED_LABEL : UNCONFIRMED_LABEL)}
                </span>
                <span>{formatDateTime(question.created_at)}</span>
              </div>
              <div className="form-actions">
                <Button
                  variant={question.is_confirmed ? "secondary" : "primary"}
                  aria-pressed={question.is_confirmed}
                  disabled={toggling === question.id}
                  onClick={() => void toggle(question)}
                >
                  {t(CONFIRMED_LABEL)}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
