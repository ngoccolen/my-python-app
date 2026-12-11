import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { apiFetch, saveJson, type FieldErrors, type Unit } from "../api";
import { Button, Card, ErrorText, Field, PageHeader } from "../components/ui";
import { LOADING, REQUIRED, UNITS_LOAD_ERROR, tooLong } from "../messages";
import { useLocale } from "../i18n";
import NotFoundPage from "./NotFoundPage";

const FIELDS = [
  { key: "subject", label: "科目", max: 30 },
  { key: "grade", label: "学年/レベル", max: 30 },
  { key: "name", label: "単元名", max: 50 },
] as const;

// API と同じ条件(前後の空白を除いて 1 文字以上、上限まで)を、送る前に画面でも確かめる
function validate(values: Record<string, string>): FieldErrors {
  const errors: FieldErrors = {};
  for (const { key, max } of FIELDS) {
    const length = values[key].trim().length;
    if (length === 0) errors[key] = REQUIRED;
    else if (length > max) errors[key] = tooLong(max);
  }
  return errors;
}

export default function UnitFormPage() {
  const { t } = useLocale();
  const { id } = useParams();
  const editing = id !== undefined;
  const navigate = useNavigate();
  const [initial, setInitial] = useState<Unit | null>(null);
  const [loadError, setLoadError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (id === undefined) return;
    let cancelled = false;
    apiFetch(`/api/units/${encodeURIComponent(id)}`)
      .then(async (response) => {
        if (cancelled) return;
        if (response.status === 404 || response.status === 422) {
          setNotFound(true);
          return;
        }
        if (!response.ok) {
          setLoadError(UNITS_LOAD_ERROR);
          return;
        }
        setInitial((await response.json()) as Unit);
      })
      .catch(() => {
        if (!cancelled) setLoadError(UNITS_LOAD_ERROR);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (notFound) return <NotFoundPage />;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(FIELDS.map(({ key }) => [key, String(form.get(key))]));
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      const result = await saveJson<Unit>(
        editing ? "PUT" : "POST",
        editing ? `/api/units/${id}` : "/api/units",
        values,
      );
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      void navigate("/units");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={t(editing ? "単元を編集" : "単元を登録")}
        back={{ to: "/units", label: t("単元一覧へ") }}
      />
      <ErrorText>{loadError}</ErrorText>
      {editing && !initial && !loadError && <p>{t(LOADING)}</p>}
      {(!editing || initial) && (
        <Card>
          <form onSubmit={onSubmit} noValidate>
            {errors.form && (
              <div role="alert">
                <ErrorText>{errors.form}</ErrorText>
              </div>
            )}
            {FIELDS.map(({ key, label }) => (
              <Field key={key} label={t(label)} htmlFor={key} error={errors[key]}>
                <input
                  id={key}
                  name={key}
                  className="input"
                  defaultValue={initial?.[key]}
                  aria-invalid={errors[key] ? true : undefined}
                />
              </Field>
            ))}
            <Button type="submit" disabled={busy}>
              {t("保存")}
            </Button>
          </form>
        </Card>
      )}
    </>
  );
}
