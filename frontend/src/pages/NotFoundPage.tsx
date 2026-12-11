import { Card, LinkButton } from "../components/ui";
import { useLocale } from "../i18n";

// 無いページや、ほかの人のデータの URL を開いたときの画面
export default function NotFoundPage() {
  const { t } = useLocale();
  return (
    <Card>
      <div className="empty">
        <h1 className="empty-title">{t("見つかりません")}</h1>
        <p className="empty-text">{t("消されたか、ほかの人のものか、URL が違います。")}</p>
        <LinkButton to="/">{t("ホームへ")}</LinkButton>
      </div>
    </Card>
  );
}
