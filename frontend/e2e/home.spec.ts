import { expect, test } from "@playwright/test";

// AI_MOCK=true のとき、バックエンドが返す素案(backend/app/ai/mocks/generate_questions.py と同じ内容)
const mockAnswer = "鉛筆1本 60円、ノート1冊 150円";
const mockExplanation =
  "鉛筆の値段をx円、ノートの値段をy円とすると、3x+2y=480、5x+y=450。下の式を2倍して引くと7x=420となり、x=60、y=150となる。";
const mockDrafts = [1, 2, 3].map((number) => ({
  question_text: `(${number}問目)鉛筆3本とノート2冊を買うと480円、鉛筆5本とノート1冊を買うと450円になります。鉛筆1本とノート1冊の値段をそれぞれ求めなさい。`,
  answer: mockAnswer,
  explanation: mockExplanation,
}));

// 発表で見せる操作を通すテスト。「登録 → 単元の登録・一覧表示 → ログアウト」
test("登録すると、名前が出て、単元を登録・一覧表示でき、ログアウトできる", async ({ page }) => {
  const username = `e2e-${Date.now()}`;
  const stamp = Date.now();
  const testUnit = {
    subject: `E2Eテスト科目${stamp}`,
    grade: `E2Eテスト学年${stamp}`,
    name: `E2Eテスト単元${stamp}`,
  };

  await page.goto("/");
  await page.getByRole("button", { name: "アカウントを作成" }).click();
  await page.getByLabel("ユーザー名").fill(username);
  await page.getByLabel("メールアドレス").fill(`${username}@example.com`);
  await page.getByLabel("パスワード（8文字以上）").fill("password-1234");
  await page.getByRole("button", { name: "登録する" }).click();

  await expect(page.getByText(`${username} さんがログインしています。`)).toBeVisible();

  // タスク1: 単元を登録して、単元一覧に出ることを確認
  await page.getByRole("link", { name: "単元を登録" }).click();
  await page.getByLabel("科目").fill(testUnit.subject);
  await page.getByLabel("学年/レベル").fill(testUnit.grade);
  await page.getByLabel("単元名").fill(testUnit.name);
  await page.getByRole("button", { name: "保存" }).click();

  await expect(page).toHaveURL(/\/units$/);
  const row = page.getByRole("listitem").filter({ hasText: testUnit.name });
  await expect(row).toBeVisible();
  await expect(row).toContainText(testUnit.subject);
  await expect(row).toContainText(testUnit.grade);
  await expect(row).toContainText("0問(うち確認済み0問)");

  // タスク2: AI(E2E では AI_MOCK の決まった出力)で素案を作り、1問外して保存する
  await row.getByRole("link", { name: "この単元で問題を作る" }).click();
  await expect(page.getByText("個人情報は入れない")).toBeVisible();
  await page.getByLabel("問題数").selectOption("3");
  await page.getByLabel("ねらい").fill("問題文から式を立てられるか確かめる");
  await page.getByRole("button", { name: "AIで素案を作る" }).click();

  await expect(page.getByRole("button", { name: "この問題を外す" })).toHaveCount(3);

  // backend/app/ai/mocks/generate_questions.py の決まった出力が、問題ごとに表示される
  await expect(page.getByLabel("正答")).toHaveCount(3);
  for (const [index, draft] of mockDrafts.entries()) {
    await expect(page.getByLabel("問題文").nth(index)).toHaveValue(draft.question_text);
    await expect(page.getByLabel("正答").nth(index)).toHaveValue(draft.answer);
    await expect(page.getByLabel("解説").nth(index)).toHaveValue(draft.explanation);
  }

  await page.getByRole("button", { name: "この問題を外す" }).first().click();
  await page.getByRole("button", { name: "保存" }).click();

  await expect(page).toHaveURL(/\/units$/);
  await expect(page.getByRole("listitem").filter({ hasText: testUnit.name })).toContainText(
    "2問(うち確認済み0問)",
  );

  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page.getByRole("heading", { name: "ログイン" })).toBeVisible();
});
