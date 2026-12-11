// ベトナム語の訳。キーは日本語の文。{名前} は、そのまま残す
export const vi: Record<string, string> = {
  // 共通
  小テストメーカー: "Trình tạo bài kiểm tra",
  "{name} さん": "{name}",
  ログアウト: "Đăng xuất",
  "読み込み中…": "Đang tải…",
  "読み込み中です…": "Đang tải…",
  保存: "Lưu",
  削除する: "Xóa",
  削除の確認: "Xác nhận xóa",
  はい: "Có",
  いいえ: "Không",
  "削除できませんでした。もう一度お試しください。": "Không thể xóa. Vui lòng thử lại.",
  任意: "Không bắt buộc",
  編集: "Sửa",
  すべて: "Tất cả",
  "保存できませんでした。もう一度お試しください。": "Không thể lưu. Vui lòng thử lại.",
  "入力を確かめてください。": "Vui lòng kiểm tra lại nội dung nhập.",

  // 入力の理由(サーバーのものを含む)
  "入力してください。": "Vui lòng nhập.",
  "{n}文字までにしてください。": "Tối đa {n} ký tự.",
  "{n}文字以上にしてください。": "Tối thiểu {n} ký tự.",
  "{n}個以上にしてください。": "Chọn ít nhất {n} mục.",
  "{n}個までにしてください。": "Chọn tối đa {n} mục.",
  "{n}以上の数を入れてください。": "Nhập số từ {n} trở lên.",
  "{n}以下の数を入れてください。": "Nhập số từ {n} trở xuống.",
  "{n}より大きい数を入れてください。": "Nhập số lớn hơn {n}.",
  "{n}より小さい数を入れてください。": "Nhập số nhỏ hơn {n}.",
  "{n}の倍数を入れてください。": "Nhập bội số của {n}.",
  "整数を入れてください。": "Nhập số nguyên.",
  "数を入れてください。": "Nhập một số.",
  "一覧から選んでください。": "Hãy chọn từ danh sách.",
  "今より後の日時を入れてください。": "Nhập thời điểm trong tương lai.",
  "今より前の日時を入れてください。": "Nhập thời điểm trong quá khứ.",
  "日時を入れてください。": "Nhập ngày giờ.",
  "今日より後の日を入れてください。": "Nhập ngày sau hôm nay.",
  "今日より前の日を入れてください。": "Nhập ngày trước hôm nay.",
  "日付を入れてください。": "Nhập ngày.",
  "決まった形で入れてください。": "Hãy nhập đúng định dạng.",
  "送った内容の形が正しくありません。": "Dữ liệu gửi đi không đúng định dạng.",
  "メールアドレスの形で入れてください。": "Nhập địa chỉ email hợp lệ.",

  // メッセージ
  "単元を読み込めませんでした。もう一度お試しください。":
    "Không thể tải danh sách đơn vị. Vui lòng thử lại.",
  "単元がまだありません。「単元を登録」から登録してください。":
    "Chưa có đơn vị nào. Hãy thêm bằng “Đăng ký đơn vị”.",
  "条件に合う単元はありません。": "Không có đơn vị nào phù hợp.",
  同じ単元がすでに登録されています: "Đơn vị này đã được đăng ký.",
  "問題を読み込めませんでした。もう一度お試しください。":
    "Không thể tải câu hỏi. Vui lòng thử lại.",
  "問題がまだありません。単元から「この単元で問題を作る」を押してください。":
    "Chưa có câu hỏi. Hãy bấm “Tạo câu hỏi cho đơn vị này” ở một đơn vị.",
  "条件に合う問題はありません。": "Không có câu hỏi nào phù hợp.",
  "確認済みの状態を変えられませんでした。もう一度お試しください。":
    "Không thể đổi trạng thái đã xác nhận. Vui lòng thử lại.",
  確認済み: "Đã xác nhận",
  未確認: "Chưa xác nhận",
  "AIで素案を作れませんでした。しばらくしてからもう一度お試しください。":
    "AI không thể tạo bản nháp. Vui lòng thử lại sau.",
  "AIが素案を作っています。しばらくお待ちください…": "AI đang tạo bản nháp. Vui lòng đợi…",
  "AIの提案を作れませんでした。しばらくしてからもう一度お試しください。":
    "AI không thể đưa ra gợi ý. Vui lòng thử lại sau.",
  "AIが考えています。しばらくお待ちください…": "AI đang suy nghĩ. Vui lòng đợi…",
  "問題として適切です。": "Đây là câu hỏi phù hợp.",
  "見直したほうがよい点があります。": "Có điểm nên xem lại.",
  個人情報は入れない: "Không nhập thông tin cá nhân",
  "問題を作るには、先に単元を登録してください。": "Hãy đăng ký đơn vị trước để tạo câu hỏi.",
  "素案がすべて外されました。もう一度「AIで素案を作る」を押してください。":
    "Đã gỡ hết bản nháp. Hãy bấm lại “Tạo bản nháp bằng AI”.",
  "AIの応答に時間がかかりすぎました。しばらくしてからもう一度お試しください。":
    "AI phản hồi quá lâu. Vui lòng thử lại sau.",
  見つかりません: "Không tìm thấy",
  "このユーザー名は登録されています。": "Tên người dùng này đã được đăng ký.",
  "このメールアドレスは登録されています。": "Email này đã được đăng ký.",
  "この単元の問題{n}問(うち確認済み{m}問)も一緒に削除されます。元に戻せません":
    "{n} câu hỏi của đơn vị này ({m} đã xác nhận) cũng sẽ bị xóa. Không thể hoàn tác.",

  // ログイン・登録
  "ユーザー名かパスワードが違います。": "Sai tên người dùng hoặc mật khẩu.",
  登録: "Đăng ký",
  ログイン: "Đăng nhập",
  ユーザー名: "Tên người dùng",
  メールアドレス: "Địa chỉ email",
  "パスワード（8文字以上）": "Mật khẩu (từ 8 ký tự)",
  パスワード: "Mật khẩu",
  登録する: "Đăng ký",
  ログインする: "Đăng nhập",
  すでにアカウントがあります: "Tôi đã có tài khoản",
  アカウントを作成: "Tạo tài khoản",

  // ホーム
  "小テストの問題を、AIと一緒に作る": "Cùng AI tạo câu hỏi kiểm tra",
  "単元を決めて、AIの素案を読んで直し、確認済みの問題だけをためていきます。":
    "Chọn đơn vị, đọc và sửa bản nháp của AI, chỉ giữ lại những câu hỏi đã xác nhận.",
  "{name} さんがログインしています。": "Đã đăng nhập: {name}.",
  登録した単元: "Đơn vị đã đăng ký",
  保存した問題: "Câu hỏi đã lưu",
  個: "đơn vị",
  問: "câu",
  はじめる: "Bắt đầu",
  つかいかた: "Cách dùng",
  "科目・学年/レベル・単元名を登録します。": "Đăng ký môn học, khối lớp/trình độ và tên đơn vị.",
  "単元と難易度を選んで、問題の素案を作ります。": "Chọn đơn vị và độ khó để tạo bản nháp câu hỏi.",
  "保存した問題を確認し、確認済みにします。": "Xem lại câu hỏi đã lưu và đánh dấu đã xác nhận.",
  "単元ごとの問題数と確認の進み具合を見ます。":
    "Xem số câu hỏi của từng đơn vị và tiến độ xác nhận.",
  単元を登録する: "Đăng ký đơn vị",
  "教える科目と単元を決めます。": "Chọn môn học và đơn vị bạn dạy.",
  "難易度とねらいを選び、素案を確かめて保存します。":
    "Chọn độ khó và mục tiêu, kiểm tra bản nháp rồi lưu.",
  確認済みにする: "Đánh dấu đã xác nhận",
  "内容を読んで、問題ごとに確認済みにします。": "Đọc từng câu hỏi rồi đánh dấu đã xác nhận.",

  // 単元
  単元一覧: "Danh sách đơn vị",
  単元を登録: "Đăng ký đơn vị",
  単元を編集: "Sửa đơn vị",
  単元一覧へ: "Về danh sách đơn vị",
  科目: "Môn học",
  "学年/レベル": "Khối lớp/trình độ",
  単元名: "Tên đơn vị",
  科目で絞り込む: "Lọc theo môn học",
  "学年/レベルで絞り込む": "Lọc theo khối lớp/trình độ",
  "{n}問(うち確認済み{m}問)": "{n} câu hỏi ({m} đã xác nhận)",
  この単元で問題を作る: "Tạo câu hỏi cho đơn vị này",

  // 問題
  問題一覧: "Danh sách câu hỏi",
  問題一覧へ: "Về danh sách câu hỏi",
  問題の詳細: "Chi tiết câu hỏi",
  単元で絞り込む: "Lọc theo đơn vị",
  難易度で絞り込む: "Lọc theo độ khó",
  確認済み状態で絞り込む: "Lọc theo trạng thái xác nhận",
  問題文: "Đề bài",
  正答: "Đáp án",
  解説: "Lời giải",
  やさしい: "Dễ",
  ふつう: "Trung bình",
  むずかしい: "Khó",
  AIで正答を作り直す: "AI tạo lại đáp án",
  AIで解説を作り直す: "AI tạo lại lời giải",
  AIで問題をチェックする: "AI kiểm tra câu hỏi",
  AIの提案: "Gợi ý của AI",
  使う: "Dùng",
  "保存しました。": "Đã lưu.",
  "この問題を削除します。元に戻せません。": "Câu hỏi này sẽ bị xóa. Không thể hoàn tác.",

  // 問題をAIで作る
  問題をAIで作る: "Tạo câu hỏi bằng AI",
  単元: "Đơn vị",
  難易度: "Độ khó",
  問題数: "Số câu hỏi",
  "{n}問": "{n} câu",
  ねらい: "Mục tiêu",
  "この問題で何を確かめたいかを書きます(100文字まで)。例: 問題文から式を立てられるか確かめる":
    "Nhập điều bạn muốn kiểm tra qua câu hỏi này (tối đa 100 ký tự). Ví dụ: kiểm tra xem học sinh có lập được phương trình từ đề bài không.",
  AIで素案を作る: "Tạo bản nháp bằng AI",
  "{n}問目": "Câu {n}",
  この問題を外す: "Gỡ câu hỏi này",

  // 見つかりません
  "消されたか、ほかの人のものか、URL が違います。":
    "Có thể đã bị xóa, thuộc về người khác hoặc URL sai.",
  ホームへ: "Về trang chủ",
};
