import { useEffect, useState } from "react";
import { apiFetch, type Unit } from "../api";
import ConfirmDelete from "../components/ConfirmDelete";
import { Card, ErrorText, Field, LinkButton, PageHeader } from "../components/ui";

import { useLocale } from "../i18n";
import { LOADING, UNITS_EMPTY, UNITS_LOAD_ERROR, UNITS_NO_MATCH } from "../messages";

export default function UnitsPage() {
  const { t } = useLocale();
  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("");
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (subject.trim()) params.set("subject", subject.trim());
    if (grade.trim()) params.set("grade", grade.trim());
    apiFetch(`/api/units?${params.toString()}`)
      .then(async (response) => {
        if (cancelled) return;
        if (!response.ok) {
          setError(UNITS_LOAD_ERROR);
          return;
        }
        setError("");
        setUnits((await response.json()) as Unit[]);
      })
      .catch(() => {
        if (!cancelled) setError(UNITS_LOAD_ERROR);
      });
    return () => {
      cancelled = true;
    };
  }, [subject, grade]);

  async function remove(unitId: number) {
    const response = await apiFetch(`/api/units/${unitId}`, { method: "DELETE" });
    if (!response.ok && response.status !== 404) throw new Error("delete failed");
    setUnits((current) => current?.filter((unit) => unit.id !== unitId) ?? null);
  }

  const filtering = subject.trim() !== "" || grade.trim() !== "";

  return (
    <>
      <PageHeader
        title={t("単元一覧")}
        actions={
          <>
            <LinkButton to="/questions">{t("問題一覧")}</LinkButton>
            <LinkButton to="/units/new" variant="primary">
              {t("単元を登録")}
            </LinkButton>
          </>
        }
      />
      <Card>
        <div className="form-row">
          <Field label={t("科目で絞り込む")} htmlFor="filter-subject">
            <input
              id="filter-subject"
              className="input"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />
          </Field>
          <Field label={t("学年/レベルで絞り込む")} htmlFor="filter-grade">
            <input
              id="filter-grade"
              className="input"
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
            />
          </Field>
        </div>
      </Card>
      <ErrorText>{error}</ErrorText>
      {units === null && !error && <p>{t(LOADING)}</p>}
      {units !== null && units.length === 0 && (
        <Card>
          <div className="empty">
            <p className="empty-text">{t(filtering ? UNITS_NO_MATCH : UNITS_EMPTY)}</p>
          </div>
        </Card>
      )}
      {units !== null && units.length > 0 && (
        <ul className="list">
          {units.map((unit) => (
            <li key={unit.id} className="card unit-item">
              <div className="unit-head">
                <h2>{unit.name}</h2>
                <p className="unit-tag">
                  {unit.subject}／{unit.grade}
                </p>
              </div>
              <div className="unit-count">
                <p className="unit-meta">
                  {t("{n}問(うち確認済み{m}問)", {
                    n: unit.question_count,
                    m: unit.confirmed_count,
                  })}
                </p>
                {unit.question_count > 0 && (
                  <progress
                    className="unit-progress"
                    max={unit.question_count}
                    value={unit.confirmed_count}
                    aria-hidden="true"
                  />
                )}
              </div>
              <div className="form-actions">
                <LinkButton to={`/questions/generate?unit_id=${unit.id}`} variant="ai">
                  {t("この単元で問題を作る")}
                </LinkButton>
              </div>
              <div className="form-actions card-footer">
                <LinkButton to={`/units/${unit.id}/edit`}>{t("編集")}</LinkButton>
                <ConfirmDelete
                  message={t(
                    "この単元の問題{n}問(うち確認済み{m}問)も一緒に削除されます。元に戻せません",
                    { n: unit.question_count, m: unit.confirmed_count },
                  )}
                  onConfirm={() => remove(unit.id)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
