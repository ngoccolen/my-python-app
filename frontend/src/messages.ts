// 画面に出す、決まった日本語の文。画面とテストはここの定数を使う

export const REQUIRED = "入力してください。";
export const tooLong = (max: number) => `${max}文字までにしてください。`;

export const UNITS_LOAD_ERROR = "単元を読み込めませんでした。もう一度お試しください。";
export const LOADING = "読み込み中です…";
export const UNITS_EMPTY = "単元がまだありません。「単元を登録」から登録してください。";
export const UNITS_NO_MATCH = "条件に合う単元はありません。";
export const DUPLICATE_UNIT = "同じ単元がすでに登録されています";

export const QUESTIONS_LOAD_ERROR = "問題を読み込めませんでした。もう一度お試しください。";
export const QUESTIONS_EMPTY =
  "問題がまだありません。単元から「この単元で問題を作る」を押してください。";
export const QUESTION_LOAD_ERROR = "問題を読み込めませんでした。もう一度お試しください。";
export const QUESTIONS_NO_MATCH = "条件に合う問題はありません。";
export const CONFIRM_FAILED = "確認済みの状態を変えられませんでした。もう一度お試しください。";
export const CONFIRMED_LABEL = "確認済み";
export const UNCONFIRMED_LABEL = "未確認";

export const AI_FAILED = "AIで素案を作れませんでした。しばらくしてからもう一度お試しください。";
export const GENERATE_WAITING = "AIが素案を作っています。しばらくお待ちください…";
export const ASSIST_FAILED = "AIの提案を作れませんでした。しばらくしてからもう一度お試しください。";
export const ASSIST_WAITING = "AIが考えています。しばらくお待ちください…";
export const REVIEW_REASONABLE = "問題として適切です。";
export const REVIEW_NOT_REASONABLE = "見直したほうがよい点があります。";
export const PERSONAL_INFO_NOTICE = "個人情報は入れない";
export const NO_UNITS_GUIDE = "問題を作るには、先に単元を登録してください。";
export const DRAFTS_ALL_REMOVED =
  "素案がすべて外されました。もう一度「AIで素案を作る」を押してください。";
export const AI_TIMEOUT =
  "AIの応答に時間がかかりすぎました。しばらくしてからもう一度お試しください。";
export const unitDeleteMessage = (questionCount: number, confirmedCount: number) =>
  `この単元の問題${questionCount}問(うち確認済み${confirmedCount}問)も一緒に削除されます。元に戻せません`;
