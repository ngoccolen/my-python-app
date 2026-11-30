import { Card, LinkButton } from "../components/ui";

// 無いページや、ほかの人のデータの URL を開いたときの画面
export default function NotFoundPage() {
  return (
    <Card>
      <div className="empty">
        <h1 className="empty-title">見つかりません</h1>
        <p className="empty-text">消されたか、ほかの人のものか、URL が違います。</p>
        <LinkButton to="/">ホームへ</LinkButton>
      </div>
    </Card>
  );
}
