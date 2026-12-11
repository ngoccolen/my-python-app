import { useState } from "react";
import { useLocale } from "../i18n";
import { Button, ErrorText } from "./ui";

// 削除の前に、同じページの中で確かめる（window.confirm は使わない）
// onConfirm が失敗したら（例外を投げたら）、決まった文を出して、もう一度押せるようにする
export default function ConfirmDelete({
  message,
  onConfirm,
}: {
  message: string;
  onConfirm: () => Promise<void>;
}) {
  const { t } = useLocale();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!asking) {
    return (
      <Button variant="danger" onClick={() => setAsking(true)}>
        {t("削除する")}
      </Button>
    );
  }
  return (
    <div className="confirm" role="alertdialog" aria-label={t("削除の確認")}>
      <p>{message}</p>
      <div className="form-actions">
        <Button
          className="btn-danger-solid"
          variant="danger"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setFailed(false);
            try {
              await onConfirm();
            } catch {
              setFailed(true);
            } finally {
              setBusy(false);
            }
          }}
        >
          {t("はい")}
        </Button>
        {/* 間違えて押しても消えないように、最初は「いいえ」を選んでおく */}
        <Button
          variant="secondary"
          disabled={busy}
          autoFocus
          onClick={() => {
            setFailed(false);
            setAsking(false);
          }}
        >
          {t("いいえ")}
        </Button>
      </div>
      {failed && <ErrorText>{t("削除できませんでした。もう一度お試しください。")}</ErrorText>}
    </div>
  );
}
