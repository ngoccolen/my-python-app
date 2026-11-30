import { Card, PageHeader } from "../components/ui";
import { useSession } from "../session";

// ログインした人のホーム。工程3で、docs/design.md の画面に置き換えていく
export default function HomePage() {
  const { user } = useSession();
  return (
    <>
      <PageHeader title="ホーム" />
      <Card>
        <p>{user?.name} さんがログインしています。</p>
        <p>工程3で、docs/design.md の画面を作っていきます。</p>
      </Card>
    </>
  );
}
