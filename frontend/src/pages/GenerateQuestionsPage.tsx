import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { apiFetch, saveJson, type Draft, type FieldErrors, type Unit } from "../api";
import { Button, Card, ErrorText, Field, LinkButton, PageHeader } from "../components/ui";
import {
  AI_FAILED,
  AI_TIMEOUT,
  DRAFTS_ALL_REMOVED,
  GENERATE_WAITING,
  LOADING,
  NO_UNITS_GUIDE,
  PERSONAL_INFO_NOTICE,
  REQUIRED,
  UNITS_LOAD_ERROR,
  tooLong,
} from "../messages";
import { useLocale } from "../i18n";
import NotFoundPage from "./NotFoundPage";

const DIFFICULTIES = ["やさしい", "ふつう", "むずかしい"] as const;
const COUNTS = Array.from({ length: 10 }, (_, index) => index + 1);
const AIM_MAX = 100;

const DRAFT_FIELDS = [
  { key: "question_text", label: "問題文", max: 500 },
  { key: "answer", label: "正答", max: 200 },
  { key: "explanation", label: "解説", max: 500 },
] as const;

type EditableDraft = Draft & { id: number };
// 素案を作ったときの単元と難易度。保存するときは、入力欄が変わっていてもこちらを使う
type Generated = { unitId: number; difficulty: string };

export default function GenerateQuestionsPage() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [unitId, setUnitId] = useState(searchParams.get("unit_id") ?? "");
  const [difficulty, setDifficulty] = useState<string>("ふつう");
  const [aim, setAim] = useState("");
  const [count, setCount] = useState("3");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [drafts, setDrafts] = useState<EditableDraft[] | null>(null);
  const [generated, setGenerated] = useState<Generated | null>(null);
  const [draftErrors, setDraftErrors] = useState<FieldErrors>({});
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch("/api/units")
      .then(async (response) => {
        if (cancelled) return;
        if (!response.ok) {
          setLoadError(UNITS_LOAD_ERROR);
          return;
        }
        const found = (await response.json()) as Unit[];
        setUnits(found);
        // ?unit_id= の単元があればそれを、なければ先頭の単元を選んでおく
        setUnitId((current) =>
          found.some((unit) => String(unit.id) === current)
            ? current
            : found.length > 0
              ? String(found[0].id)
              : "",
        );
      })
      .catch(() => {
        if (!cancelled) setLoadError(UNITS_LOAD_ERROR);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (notFound) return <NotFoundPage />;

  const noUnits = units !== null && units.length === 0;

  async function onGenerate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (generating) return;
    const found: FieldErrors = {};
    const length = aim.trim().length;
    if (length === 0) found.aim = REQUIRED;
    else if (length > AIM_MAX) found.aim = tooLong(AIM_MAX);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setGenerating(true);
    try {
      const body = { unit_id: Number(unitId), difficulty, aim: aim.trim(), count: Number(count) };
      const response = await apiFetch("/api/questions/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.status === 404) {
        setNotFound(true);
        return;
      }
      if (response.status === 422) {
        const detail = (await response.json()) as { detail?: { errors?: FieldErrors } };
        setErrors(detail.detail?.errors ?? { form: AI_FAILED });
        return;
      }
      if (!response.ok) {
        // 入力した内容と、前の素案はそのまま残す
        setErrors({ form: response.status === 504 ? AI_TIMEOUT : AI_FAILED });
        return;
      }
      const result = (await response.json()) as Draft[];
      setDrafts(result.map((draft, index) => ({ ...draft, id: index })));
      setGenerated({ unitId: body.unit_id, difficulty });
      setDraftErrors({});
    } catch {
      setErrors({ form: AI_FAILED });
    } finally {
      setGenerating(false);
    }
  }

  function changeDraft(id: number, key: keyof Draft, value: string) {
    setDrafts((current) =>
      current === null
        ? current
        : current.map((draft) => (draft.id === id ? { ...draft, [key]: value } : draft)),
    );
  }

  function removeDraft(id: number) {
    setDrafts((current) => (current === null ? current : current.filter((d) => d.id !== id)));
    setDraftErrors({});
  }

  async function onSave() {
    if (drafts === null || generated === null || drafts.length === 0 || saving) return;
    const found: FieldErrors = {};
    drafts.forEach((draft, index) => {
      for (const { key, max } of DRAFT_FIELDS) {
        const length = draft[key].trim().length;
        if (length === 0) found[`items.${index}.${key}`] = REQUIRED;
        else if (length > max) found[`items.${index}.${key}`] = tooLong(max);
      }
    });
    setDraftErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const result = await saveJson("POST", "/api/questions", {
        unit_id: generated.unitId,
        difficulty: generated.difficulty,
        items: drafts.map(({ question_text, answer, explanation }) => ({
          question_text,
          answer,
          explanation,
        })),
      });
      if (!result.ok) {
        setDraftErrors(result.errors);
        return;
      }
      void navigate("/units");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title={t("問題をAIで作る")} back={{ to: "/units", label: t("単元一覧へ") }} />
      <Card className="card-ai">
        <p className="notice-ai">{t(PERSONAL_INFO_NOTICE)}</p>
        {units === null && !loadError && <p>{t(LOADING)}</p>}
        <ErrorText>{loadError}</ErrorText>
        {noUnits && (
          <div className="empty">
            <p className="empty-text">{t(NO_UNITS_GUIDE)}</p>
            <LinkButton to="/units/new" variant="primary">
              {t("単元を登録")}
            </LinkButton>
          </div>
        )}
        <form onSubmit={onGenerate} noValidate>
          {errors.form && (
            <div role="alert">
              <ErrorText>{errors.form}</ErrorText>
            </div>
          )}
          <Field label={t("単元")} htmlFor="unit_id" error={errors.unit_id}>
            <select
              id="unit_id"
              className="input"
              value={unitId}
              disabled={noUnits}
              onChange={(event) => setUnitId(event.target.value)}
            >
              {(units ?? []).map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.subject}／{unit.grade}／{unit.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="form-row">
            <Field label={t("難易度")} htmlFor="difficulty" error={errors.difficulty}>
              <select
                id="difficulty"
                className="input"
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value)}
              >
                {DIFFICULTIES.map((item) => (
                  <option key={item} value={item}>
                    {t(item)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("問題数")} htmlFor="count" error={errors.count}>
              <select
                id="count"
                className="input"
                value={count}
                onChange={(event) => setCount(event.target.value)}
              >
                {COUNTS.map((item) => (
                  <option key={item} value={item}>
                    {t("{n}問", { n: item })}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field
            label={t("ねらい")}
            htmlFor="aim"
            hint={t(
              "この問題で何を確かめたいかを書きます(100文字まで)。例: 問題文から式を立てられるか確かめる",
            )}
            error={errors.aim}
          >
            <input
              id="aim"
              className="input"
              value={aim}
              aria-invalid={errors.aim ? true : undefined}
              onChange={(event) => setAim(event.target.value)}
            />
          </Field>
          <Button type="submit" variant="ai" disabled={noUnits || units === null || generating}>
            {t("AIで素案を作る")}
          </Button>
          {generating && <p role="status">{t(GENERATE_WAITING)}</p>}
        </form>
      </Card>

      {drafts !== null && drafts.length === 0 && (
        <Card>
          <p>{t(DRAFTS_ALL_REMOVED)}</p>
        </Card>
      )}
      {drafts !== null && drafts.length > 0 && (
        <>
          <ul className="list">
            {drafts.map((draft, index) => (
              <li key={draft.id} className="card">
                <h2>{t("{n}問目", { n: index + 1 })}</h2>
                {DRAFT_FIELDS.map(({ key, label }) => {
                  const error = draftErrors[`items.${index}.${key}`];
                  const id = `draft-${draft.id}-${key}`;
                  return (
                    <Field key={key} label={t(label)} htmlFor={id} error={error}>
                      <textarea
                        id={id}
                        className="input"
                        rows={key === "answer" ? 2 : 4}
                        value={draft[key]}
                        aria-invalid={error ? true : undefined}
                        onChange={(event) => changeDraft(draft.id, key, event.target.value)}
                      />
                    </Field>
                  );
                })}
                <Button variant="secondary" onClick={() => removeDraft(draft.id)}>
                  {t("この問題を外す")}
                </Button>
              </li>
            ))}
          </ul>
          {draftErrors.form && (
            <div role="alert">
              <ErrorText>{draftErrors.form}</ErrorText>
            </div>
          )}
          <ErrorText>{draftErrors.items}</ErrorText>
          <div className="form-actions">
            <Button onClick={() => void onSave()} disabled={saving}>
              {t("保存")}
            </Button>
          </div>
        </>
      )}
    </>
  );
}
