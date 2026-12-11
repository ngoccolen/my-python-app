import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  apiFetch,
  readErrors,
  saveJson,
  type AssistKind,
  type AssistResult,
  type FieldErrors,
  type Question,
} from "../api";
import ConfirmDelete from "../components/ConfirmDelete";
import { Button, Card, ErrorText, Field, PageHeader } from "../components/ui";
import { formatDateTime } from "../format";
import {
  ASSIST_FAILED,
  ASSIST_WAITING,
  AI_TIMEOUT,
  CONFIRMED_LABEL,
  REVIEW_NOT_REASONABLE,
  REVIEW_REASONABLE,
  LOADING,
  QUESTION_LOAD_ERROR,
  REQUIRED,
  UNCONFIRMED_LABEL,
  tooLong,
} from "../messages";
import { useLocale } from "../i18n";
import NotFoundPage from "./NotFoundPage";

const FIELDS = [
  { key: "question_text", label: "問題文", max: 500, rows: 5 },
  { key: "answer", label: "正答", max: 200, rows: 2 },
  { key: "explanation", label: "解説", max: 500, rows: 5 },
] as const;

type Values = Record<(typeof FIELDS)[number]["key"], string>;

// API と同じ条件(前後の空白を除いて 1 文字以上、上限まで)を、送る前に画面でも確かめる
function validate(values: Values): FieldErrors {
  const errors: FieldErrors = {};
  for (const { key, max } of FIELDS) {
    const length = Array.from(values[key].trim()).length;
    if (length === 0) errors[key] = REQUIRED;
    else if (length > max) errors[key] = tooLong(max);
  }
  return errors;
}

function toValues(question: Question): Values {
  return {
    question_text: question.question_text,
    answer: question.answer,
    explanation: question.explanation,
  };
}

export default function QuestionDetailPage() {
  const { t } = useLocale();
  const { id } = useParams();
  const navigate = useNavigate();
  const [question, setQuestion] = useState<Question | null>(null);
  const [values, setValues] = useState<Values | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loadError, setLoadError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [assisting, setAssisting] = useState(false);
  const [suggestion, setSuggestion] = useState<AssistResult | null>(null);
  const [assistError, setAssistError] = useState("");

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/api/questions/${encodeURIComponent(id ?? "")}`)
      .then(async (response) => {
        if (cancelled) return;
        if (response.status === 404 || response.status === 422) {
          setNotFound(true);
          return;
        }
        if (!response.ok) {
          setLoadError(QUESTION_LOAD_ERROR);
          return;
        }
        const data = (await response.json()) as Question;
        setQuestion(data);
        setValues(toValues(data));
      })
      .catch(() => {
        if (!cancelled) setLoadError(QUESTION_LOAD_ERROR);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (notFound) return <NotFoundPage />;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!values) return;
    setSaved(false);
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      const result = await saveJson<Question>("PUT", `/api/questions/${id}`, values);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setQuestion(result.data);
      setValues(toValues(result.data));
      setSaved(true);
    } finally {
      setBusy(false);
    }
  }

  async function assist(kind: AssistKind) {
    if (!values) return;
    setAssisting(true);
    setSuggestion(null);
    setAssistError("");
    try {
      const response = await apiFetch(`/api/questions/${id}/assist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, ...values }),
      });
      if (response.status === 404) {
        setNotFound(true);
        return;
      }
      if (response.status === 504) {
        setAssistError(AI_TIMEOUT);
        return;
      }
      if (response.status === 422) {
        const found = Object.values(await readErrors(response));
        setAssistError(found.length > 0 ? found.join(" ") : ASSIST_FAILED);
        return;
      }
      if (!response.ok) {
        setAssistError(ASSIST_FAILED);
        return;
      }
      setSuggestion((await response.json()) as AssistResult);
    } catch {
      setAssistError(ASSIST_FAILED);
    } finally {
      setAssisting(false);
    }
  }

  function applySuggestion(field: "answer" | "explanation", text: string) {
    if (!values) return;
    setSaved(false);
    setValues({ ...values, [field]: text });
    setSuggestion(null);
  }

  async function remove() {
    const response = await apiFetch(`/api/questions/${id}`, { method: "DELETE" });
    if (response.status === 404) {
      setNotFound(true);
      return;
    }
    if (!response.ok) throw new Error("delete failed");
    void navigate("/questions");
  }

  return (
    <>
      <PageHeader title={t("問題の詳細")} back={{ to: "/questions", label: t("問題一覧へ") }} />
      <ErrorText>{loadError}</ErrorText>
      {!question && !loadError && <p>{t(LOADING)}</p>}
      {question && values && (
        <Card>
          <div className="question-meta">
            <span>{question.unit_name}</span>
            <span className="badge">{t(question.difficulty)}</span>
            <span className={question.is_confirmed ? "badge badge-ok" : "badge"}>
              {t(question.is_confirmed ? CONFIRMED_LABEL : UNCONFIRMED_LABEL)}
            </span>
            <span>{formatDateTime(question.created_at)}</span>
          </div>
          <form onSubmit={onSubmit} noValidate>
            {errors.form && (
              <div role="alert">
                <ErrorText>{errors.form}</ErrorText>
              </div>
            )}
            {FIELDS.map(({ key, label, rows }) => (
              <Field key={key} label={t(label)} htmlFor={key} error={errors[key]}>
                <textarea
                  id={key}
                  name={key}
                  className="input"
                  rows={rows}
                  value={values[key]}
                  aria-invalid={errors[key] ? true : undefined}
                  onChange={(event) => {
                    setSaved(false);
                    setValues({ ...values, [key]: event.target.value });
                  }}
                />
              </Field>
            ))}
            <div className="form-actions assist-actions">
              <Button variant="ai" disabled={assisting} onClick={() => void assist("answer")}>
                {t("AIで正答を作り直す")}
              </Button>
              <Button variant="ai" disabled={assisting} onClick={() => void assist("explanation")}>
                {t("AIで解説を作り直す")}
              </Button>
              <Button variant="ai" disabled={assisting} onClick={() => void assist("review")}>
                {t("AIで問題をチェックする")}
              </Button>
            </div>
            {assisting && <p role="status">{t(ASSIST_WAITING)}</p>}
            {assistError && (
              <div role="alert">
                <ErrorText>{assistError}</ErrorText>
              </div>
            )}
            {suggestion && (
              <section className="card" aria-label={t("AIの提案")}>
                <h2>{t("AIの提案")}</h2>
                {suggestion.kind === "answer" && suggestion.answer && (
                  <>
                    <p>{suggestion.answer}</p>
                    <Button
                      variant="secondary"
                      onClick={() => applySuggestion("answer", suggestion.answer ?? "")}
                    >
                      {t("使う")}
                    </Button>
                  </>
                )}
                {suggestion.kind === "explanation" && suggestion.explanation && (
                  <>
                    <p>{suggestion.explanation}</p>
                    <Button
                      variant="secondary"
                      onClick={() => applySuggestion("explanation", suggestion.explanation ?? "")}
                    >
                      {t("使う")}
                    </Button>
                  </>
                )}
                {suggestion.kind === "review" && (
                  <>
                    <p>{t(suggestion.is_reasonable ? REVIEW_REASONABLE : REVIEW_NOT_REASONABLE)}</p>
                    {suggestion.comments.length > 0 && (
                      <ul>
                        {suggestion.comments.map((comment, index) => (
                          <li key={index}>{comment}</li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </section>
            )}
            {saved && <p role="status">{t("保存しました。")}</p>}
            <div className="form-actions detail-actions">
              <Button type="submit" disabled={busy}>
                {t("保存")}
              </Button>
              <ConfirmDelete
                message={t("この問題を削除します。元に戻せません。")}
                onConfirm={remove}
              />
            </div>
          </form>
        </Card>
      )}
    </>
  );
}
