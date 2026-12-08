import { Card, LinkButton, PageHeader } from "../components/ui";
import { useSession } from "../session";

// ログインした人のホーム。ここから単元の画面へ進む
export default function HomePage() {
  const { user } = useSession();
  return (
    <>
      <PageHeader title="ホーム" />
      <Card>
        <p>{user?.name} さんがログインしています。</p>
        <div className="form-actions">
          <LinkButton to="/units">単元一覧</LinkButton>
          <LinkButton to="/questions">問題一覧</LinkButton>
          <LinkButton to="/units/new" variant="primary">
            単元を登録
          </LinkButton>
        </div>
      </Card>
    </>
  );
}
