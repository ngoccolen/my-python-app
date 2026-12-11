// 英語の訳。キーは日本語の文。{名前} は、そのまま残す
export const en: Record<string, string> = {
  // 共通
  小テストメーカー: "Quiz Maker",
  "{name} さん": "{name}",
  ログアウト: "Log out",
  "読み込み中…": "Loading…",
  "読み込み中です…": "Loading…",
  保存: "Save",
  削除する: "Delete",
  削除の確認: "Confirm deletion",
  はい: "Yes",
  いいえ: "No",
  "削除できませんでした。もう一度お試しください。": "Could not delete. Please try again.",
  任意: "Optional",
  編集: "Edit",
  すべて: "All",
  "保存できませんでした。もう一度お試しください。": "Could not save. Please try again.",
  "入力を確かめてください。": "Please check your input.",

  // 入力の理由(サーバーのものを含む)
  "入力してください。": "Please fill this in.",
  "{n}文字までにしてください。": "Use {n} characters or fewer.",
  "{n}文字以上にしてください。": "Use at least {n} characters.",
  "{n}個以上にしてください。": "Choose at least {n}.",
  "{n}個までにしてください。": "Choose {n} at most.",
  "{n}以上の数を入れてください。": "Enter a number {n} or greater.",
  "{n}以下の数を入れてください。": "Enter a number {n} or less.",
  "{n}より大きい数を入れてください。": "Enter a number greater than {n}.",
  "{n}より小さい数を入れてください。": "Enter a number less than {n}.",
  "{n}の倍数を入れてください。": "Enter a multiple of {n}.",
  "整数を入れてください。": "Enter a whole number.",
  "数を入れてください。": "Enter a number.",
  "一覧から選んでください。": "Choose from the list.",
  "今より後の日時を入れてください。": "Enter a date and time in the future.",
  "今より前の日時を入れてください。": "Enter a date and time in the past.",
  "日時を入れてください。": "Enter a date and time.",
  "今日より後の日を入れてください。": "Enter a date after today.",
  "今日より前の日を入れてください。": "Enter a date before today.",
  "日付を入れてください。": "Enter a date.",
  "決まった形で入れてください。": "Enter it in the required format.",
  "送った内容の形が正しくありません。": "The submitted data is not in the correct format.",
  "メールアドレスの形で入れてください。": "Enter a valid email address.",

  // メッセージ
  "単元を読み込めませんでした。もう一度お試しください。":
    "Could not load the units. Please try again.",
  "単元がまだありません。「単元を登録」から登録してください。":
    "No units yet. Add one with “Add unit”.",
  "条件に合う単元はありません。": "No units match the filters.",
  同じ単元がすでに登録されています: "This unit is already registered.",
  "問題を読み込めませんでした。もう一度お試しください。":
    "Could not load the questions. Please try again.",
  "問題がまだありません。単元から「この単元で問題を作る」を押してください。":
    "No questions yet. Press “Create questions for this unit” on a unit.",
  "条件に合う問題はありません。": "No questions match the filters.",
  "確認済みの状態を変えられませんでした。もう一度お試しください。":
    "Could not change the confirmed status. Please try again.",
  確認済み: "Confirmed",
  未確認: "Unconfirmed",
  "AIで素案を作れませんでした。しばらくしてからもう一度お試しください。":
    "The AI could not create a draft. Please try again in a while.",
  "AIが素案を作っています。しばらくお待ちください…": "The AI is creating a draft. Please wait…",
  "AIの提案を作れませんでした。しばらくしてからもう一度お試しください。":
    "The AI could not create a suggestion. Please try again in a while.",
  "AIが考えています。しばらくお待ちください…": "The AI is thinking. Please wait…",
  "問題として適切です。": "This is a suitable question.",
  "見直したほうがよい点があります。": "There are points worth reviewing.",
  個人情報は入れない: "Do not enter personal information",
  "問題を作るには、先に単元を登録してください。": "Register a unit first to create questions.",
  "素案がすべて外されました。もう一度「AIで素案を作る」を押してください。":
    "All drafts were removed. Press “Create draft with AI” again.",
  "AIの応答に時間がかかりすぎました。しばらくしてからもう一度お試しください。":
    "The AI took too long to respond. Please try again in a while.",
  見つかりません: "Not found",
  "このユーザー名は登録されています。": "This username is already taken.",
  "このメールアドレスは登録されています。": "This email address is already registered.",
  "この単元の問題{n}問(うち確認済み{m}問)も一緒に削除されます。元に戻せません":
    "The {n} questions in this unit ({m} confirmed) will also be deleted. This cannot be undone.",

  // ログイン・登録
  "ユーザー名かパスワードが違います。": "Incorrect username or password.",
  登録: "Sign up",
  ログイン: "Log in",
  ユーザー名: "Username",
  メールアドレス: "Email address",
  "パスワード（8文字以上）": "Password (8+ characters)",
  パスワード: "Password",
  登録する: "Sign up",
  ログインする: "Log in",
  すでにアカウントがあります: "I already have an account",
  アカウントを作成: "Create an account",

  // ホーム
  "小テストの問題を、AIと一緒に作る": "Create quiz questions together with AI",
  "単元を決めて、AIの素案を読んで直し、確認済みの問題だけをためていきます。":
    "Pick a unit, read and fix the AI's draft, and build up only confirmed questions.",
  "{name} さんがログインしています。": "Signed in as {name}.",
  登録した単元: "Registered units",
  保存した問題: "Saved questions",
  個: "units",
  問: "questions",
  はじめる: "Get started",
  つかいかた: "How to use",
  "科目・学年/レベル・単元名を登録します。": "Register a subject, grade/level and unit name.",
  "単元と難易度を選んで、問題の素案を作ります。":
    "Pick a unit and difficulty to create draft questions.",
  "保存した問題を確認し、確認済みにします。": "Review saved questions and mark them confirmed.",
  "単元ごとの問題数と確認の進み具合を見ます。":
    "See the number of questions per unit and the review progress.",
  単元を登録する: "Register a unit",
  "教える科目と単元を決めます。": "Decide the subject and unit you teach.",
  "難易度とねらいを選び、素案を確かめて保存します。":
    "Choose the difficulty and aim, check the draft and save it.",
  確認済みにする: "Mark as confirmed",
  "内容を読んで、問題ごとに確認済みにします。": "Read each question and mark it confirmed.",

  // 単元
  単元一覧: "Unit list",
  単元を登録: "Add unit",
  単元を編集: "Edit unit",
  単元一覧へ: "To unit list",
  科目: "Subject",
  "学年/レベル": "Grade/level",
  単元名: "Unit name",
  科目で絞り込む: "Filter by subject",
  "学年/レベルで絞り込む": "Filter by grade/level",
  "{n}問(うち確認済み{m}問)": "{n} questions ({m} confirmed)",
  この単元で問題を作る: "Create questions for this unit",

  // 問題
  問題一覧: "Question list",
  問題一覧へ: "To question list",
  問題の詳細: "Question details",
  単元で絞り込む: "Filter by unit",
  難易度で絞り込む: "Filter by difficulty",
  確認済み状態で絞り込む: "Filter by confirmed status",
  問題文: "Question",
  正答: "Answer",
  解説: "Explanation",
  やさしい: "Easy",
  ふつう: "Medium",
  むずかしい: "Hard",
  AIで正答を作り直す: "Regenerate answer with AI",
  AIで解説を作り直す: "Regenerate explanation with AI",
  AIで問題をチェックする: "Check question with AI",
  AIの提案: "AI suggestion",
  使う: "Use",
  "保存しました。": "Saved.",
  "この問題を削除します。元に戻せません。": "This question will be deleted. This cannot be undone.",

  // 問題をAIで作る
  問題をAIで作る: "Create questions with AI",
  単元: "Unit",
  難易度: "Difficulty",
  問題数: "Number of questions",
  "{n}問": "{n}",
  ねらい: "Aim",
  "この問題で何を確かめたいかを書きます(100文字まで)。例: 問題文から式を立てられるか確かめる":
    "Write what you want to check with this question (up to 100 characters). Example: check whether students can set up equations from a word problem.",
  AIで素案を作る: "Create draft with AI",
  "{n}問目": "Question {n}",
  この問題を外す: "Remove this question",

  // 見つかりません
  "消されたか、ほかの人のものか、URL が違います。":
    "It was deleted, belongs to someone else, or the URL is wrong.",
  ホームへ: "Go home",
};
