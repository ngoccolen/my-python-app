import { useState } from "react";
import { useNavigate } from "react-router";
import { saveJson, type FieldErrors, type Unit } from "../api";
import { Button, Card, ErrorText, Field, PageHeader } from "../components/ui";
import { REQUIRED, tooLong } from "../messages";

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
  const navigate = useNavigate();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(FIELDS.map(({ key }) => [key, String(form.get(key))]));
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      const result = await saveJson<Unit>("POST", "/api/units", values);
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
      <PageHeader title="単元を登録" back={{ to: "/units", label: "単元一覧へ" }} />
      <Card>
        <form onSubmit={onSubmit} noValidate>
          {errors.form && (
            <div role="alert">
              <ErrorText>{errors.form}</ErrorText>
            </div>
          )}
          {FIELDS.map(({ key, label }) => (
            <Field key={key} label={label} htmlFor={key} error={errors[key]}>
              <input
                id={key}
                name={key}
                className="input"
                aria-invalid={errors[key] ? true : undefined}
              />
            </Field>
          ))}
          <Button type="submit" disabled={busy}>
            保存
          </Button>
        </form>
      </Card>
    </>
  );
}
