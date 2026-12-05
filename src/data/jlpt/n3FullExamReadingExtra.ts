import type { N3ReadingPassage } from "./types";

/**
 * Bổ sung Bài Đọc hiểu chuẩn JLPT N3 cho đủ 3 đề thi chính thức (48 câu đọc hiểu không trùng):
 * - +10 Đoạn ngắn 短文 (gộp 2 cũ = 12 bài = 3 đề × 4 bài)
 * - +4 Đoạn trung 中文 × 3 câu (gộp 2 cũ = 6 bài = 3 đề × 2 bài)
 * - +2 Đoạn dài 長文 × 4 câu (gộp 1 cũ = 3 bài = 3 đề × 1 bài)
 * - +1 Tìm kiếm thông tin 情報検索 × 2 câu (gộp 2 cũ = 3 bài = 3 đề × 1 bài)
 */
export const N3_READING_EXTRA_PASSAGES: N3ReadingPassage[] = [
  // =========================================================================
  // +10 ĐOẠN NGẮN (短文 — 問題4)
  // =========================================================================
  {
    id: "n3r-short-3",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Thông báo thư viện",
    titleJp: "図書館の臨時休館のお知らせ",
    titleVi: "Thông báo đóng cửa đột xuất của thư viện",
    paragraphs: [
      "利用者の皆さまへ",
      "館内のエアコン修理工事のため、来週の火曜日（8日）は臨時休館といたします。なお、借りている本の返却については、正面入口の横にある返却ポストをご利用いただけます。",
      "ご不便をおかけしますが、ご理解のほどよろしくお願いいたします。",
    ],
    paragraphsHira: [],
    translationVi:
      "Do thi công sửa điều hòa, thư viện nghỉ đột xuất thứ Ba tuần sau (ngày 8). Sách đang mượn vẫn có thể trả qua hòm trả sách cạnh cổng chính.",
    questions: [
      {
        id: "n3r-short-3-q1",
        questionJp: "来週の火曜日に図書館でできることは何ですか。",
        questionVi: "Thứ Ba tuần sau có thể làm việc gì tại thư viện?",
        options: [
          "新しい本を借りること",
          "返却ポストに本を返すこと",
          "館内の閲覧室で勉強すること",
          "カウンターで予約をすること",
        ],
        correctIndex: 1,
        evidenceJp: "借りている本の返却については、正面入口の横にある返却ポストをご利用いただけます。",
        explanation: "Thư viện đóng cửa nhưng vẫn mở hòm trả sách (返却ポスト) bên cạnh cổng chính.",
      },
    ],
  },
  {
    id: "n3r-short-4",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Tin nhắn bạn bè",
    titleJp: "明日の映画の約束",
    titleVi: "Lời nhắn hẹn xem phim ngày mai",
    paragraphs: [
      "ケンさんへ",
      "明日の映画、チケットは私のほうで2枚まとめてオンライン予約しておきました！映画は14時スタートなので、13時30分に駅の東口改札の前で待ち合わせしよう。チケット代（1,800円）は明日会ったときで大丈夫だよ。楽しみにしてるね！",
      "ユキ",
    ],
    paragraphsHira: [],
    translationVi:
      "Gửi Ken, tớ đã đặt online sẵn 2 vé rồi! Phim chiếu lúc 14h nên 13h30 gặp trước cổng soát vé phía Đông nhà ga nhé. Tiền vé 1,800 yên mai gặp đưa cũng được.",
    questions: [
      {
        id: "n3r-short-4-q1",
        questionJp: "ケンさんは明日、どうしなければなりませんか。",
        questionVi: "Ngày mai Ken cần phải làm gì?",
        options: [
          "自分で映画のチケットを予約する",
          "14時に駅の東口改札へ行く",
          "13時30分に東口改札へ行き、ユキさんにチケット代を渡す",
          "今日中にオンラインで1,800円を支払う",
        ],
        correctIndex: 2,
        evidenceJp: "13時30分に駅の東口改札の前で待ち合わせしよう。チケット代（1,800円）は明日会ったときで大丈夫だよ。",
        explanation: "Yuki đã mua sẵn vé; Ken chỉ cần đến cổng Đông lúc 13:30 và đưa tiền vé lúc gặp.",
      },
    ],
  },
  {
    id: "n3r-short-5",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Ghi chú cửa hàng",
    titleJp: "パン屋「ひまわり」スタンプカードのご案内",
    titleVi: "Thông báo thẻ tích điểm tiệm bánh Himawari",
    paragraphs: [
      "お買い上げ500円ごとにスタンプを1個押します。スタンプが10個たまると、次回のお買い物から500円引きになります。なお、雨の日はスタンプが2倍になります。ただし、セール品はスタンプの対象外となりますのでご了承ください。",
    ],
    paragraphsHira: [],
    translationVi:
      "Mỗi 500 yên mua hàng được đóng 1 dấu. Đủ 10 dấu giảm 500 yên cho lần sau. Ngày mưa nhân đôi số dấu. Tuy nhiên hàng giảm giá không được tích dấu.",
    questions: [
      {
        id: "n3r-short-5-q1",
        questionJp: "このお店の説明と合っているものはどれですか。",
        questionVi: "Câu nào khớp với quy định của tiệm bánh?",
        options: [
          "セール品を買っても雨の日ならスタンプがもらえる。",
          "スタンプが10個たまると、その場で500円引きになる。",
          "雨の日に通常商品を500円分買うと、スタンプが2個もらえる。",
          "スタンプは1,000円ごとに1個押してもらえる。",
        ],
        correctIndex: 2,
        evidenceJp: "お買い上げ500円ごとにスタンプを1個押します。雨の日はスタンプが2倍になります。",
        explanation: "Hàng thường 500 yên = 1 dấu, ngày mưa nhân đôi = 2 dấu (B sai vì áp dụng 次回 lần sau; A sai vì hàng sale không tính).",
      },
    ],
  },
  {
    id: "n3r-short-6",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Suy ngẫm đọc sách",
    titleJp: "本を読む時間を作るコツ",
    titleVi: "Mẹo tạo thời gian đọc sách",
    paragraphs: [
      "「忙しくて本を読む時間がない」と嘆く人は多い。しかし、一日のうちスマートフォンをなんとなく眺めている時間を合計すると、1時間以上になっていることも珍しくない。まとまった時間を探すより、通勤電車の中や寝る前の10分間を「読書タイム」と決めてしまえば、月に2〜3冊は無理なく読めるようになる。",
    ],
    paragraphsHira: [],
    translationVi:
      "Nhiều người than bận không có giờ đọc sách, nhưng tổng thời gian lướt điện thoại vu vơ thường hơn 1 tiếng. Thay vì tìm khoảng thời gian dài, hãy ấn định 10 phút trên tàu hay trước khi ngủ là giờ đọc sách.",
    questions: [
      {
        id: "n3r-short-6-q1",
        questionJp: "筆者が勧めている読書の習慣はどれですか。",
        questionVi: "Thói quen đọc sách tác giả khuyên là gì?",
        options: [
          "休日にまとめて5時間以上読むこと",
          "スマートフォンを完全に解約すること",
          "通勤中や寝る前などの短いすきま時間を決めて読むこと",
          "月に10冊以上読む高い目標を立てること",
        ],
        correctIndex: 2,
        evidenceJp: "通勤電車の中や寝る前の10分間を「読書タイム」と決めてしまえば、月に2〜3冊は無理なく読めるようになる。",
        explanation: "Tác giả khuyên tận dụng 10 phút khoảng trống cố định trên tàu hoặc trước khi đi ngủ.",
      },
    ],
  },
  {
    id: "n3r-short-7",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Quy định chung cư",
    titleJp: "ごみ出しルールのお願い",
    titleVi: "Lưu ý quy định đổ rác",
    paragraphs: [
      "入居者の皆さまへ。最近、収集日の前日の夜にごみを出す方が増えています。前日の夜に出すとカラスに荒らされてしまい、周囲が不衛生になります。ごみは必ず収集日の朝8時30分までに出してください。ご協力をお願いします。",
    ],
    paragraphsHira: [],
    translationVi:
      "Gần đây nhiều người đổ rác từ tối hôm trước khiến quạ bới gây mất vệ sinh. Xin nhất định đổ rác trước 8:30 sáng đúng ngày thu gom.",
    questions: [
      {
        id: "n3r-short-7-q1",
        questionJp: "このお知らせで最も伝えたいことは何ですか。",
        questionVi: "Điều thông báo này muốn truyền đạt nhất là gì?",
        options: [
          "ごみは前日の夜に出さなければならない。",
          "ごみは収集日の朝8時30分までに出してほしい。",
          "収集日の朝8時30分以降に出すようにしてほしい。",
          "カラスにエサを与えてはいけない。",
        ],
        correctIndex: 1,
        evidenceJp: "ごみは必ず収集日の朝8時30分までに出してください。",
        explanation: "Nội dung yêu cầu rõ ràng: phải bỏ rác trước 8:30 sáng đúng ngày thu gom (までに).",
      },
    ],
  },
  {
    id: "n3r-short-8",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Email công việc",
    titleJp: "資料送付のお礼と確認",
    titleVi: "Cảm ơn gửi tài liệu và xác nhận",
    paragraphs: [
      "株式会社ABC 山田様",
      "いつもお世話になっております。先ほどご送付いただいた見積書を拝見いたしました。金額および納期について問題ございません。つきましては、正式に発注させていただきたく存じます。契約書は明日郵送いたしますので、よろしくお願いいたします。",
    ],
    paragraphsHira: [],
    translationVi:
      "Kính gửi anh Yamada, tôi đã xem bảng báo giá gửi lúc nãy. Giá tiền và thời hạn giao hàng không có vấn đề gì. Chúng tôi xin đặt hàng chính thức và sẽ gửi hợp đồng qua bưu điện vào ngày mai.",
    questions: [
      {
        id: "n3r-short-8-q1",
        questionJp: "このメールを送った人は、明日何をしますか。",
        questionVi: "Người gửi email này ngày mai sẽ làm gì?",
        options: [
          "見積書を作り直す",
          "山田様に契約書を郵送する",
          "納期の変更を相談する",
          "注文をキャンセルする",
        ],
        correctIndex: 1,
        evidenceJp: "契約書は明日郵送いたしますので、よろしくお願いいたします。",
        explanation: "Người gửi đồng ý báo giá và ngày mai sẽ gửi hợp đồng qua bưu điện (郵送).",
      },
    ],
  },
  {
    id: "n3r-short-9",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Ghi chú khoa học đời sống",
    titleJp: "観葉植物の水やり",
    titleVi: "Tưới nước cho cây cảnh trong nhà",
    paragraphs: [
      "観葉植物を枯らしてしまう原因で最も多いのは、実は「水のやりすぎ」だ。土がまだ湿っているのに毎日水をあげると、根が呼吸できなくなって腐ってしまう。土の表面がしっかり乾いてから、鉢の底から水が流れ出るくらいたっぷり与えるのが正しい育て方である。",
    ],
    paragraphsHira: [],
    translationVi:
      "Nguyên nhân phổ biến nhất làm chết cây cảnh thực ra là tưới quá nhiều nước khiến rễ úng không thở được. Cách đúng là đợi mặt đất khô hẳn rồi tưới đẫm chảy xuống đáy chậu.",
    questions: [
      {
        id: "n3r-short-9-q1",
        questionJp: "観葉植物への正しい水のやり方はどれですか。",
        questionVi: "Cách tưới nước đúng cho cây cảnh là gì?",
        options: [
          "土が湿っていても毎日少しずつ水をあげる。",
          "土の表面が乾いてから、たっぷりと水をあげる。",
          "根が腐らないように、1か月に1回だけ水をあげる。",
          "鉢の底から水が出ないように少量だけあげる。",
        ],
        correctIndex: 1,
        evidenceJp: "土の表面がしっかり乾いてから、鉢の底から水が流れ出るくらいたっぷり与えるのが正しい育て方である。",
        explanation: "Câu cuối chốt rõ: đợi bề mặt đất khô hẳn (乾いてから) rồi tưới đẫm (たっぷり).",
      },
    ],
  },
  {
    id: "n3r-short-10",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Thông báo bệnh viện",
    titleJp: "予約制導入のお知らせ",
    titleVi: "Thông báo áp dụng đặt lịch khám",
    paragraphs: [
      "当院では待ち時間を減らすため、来月1日より完全予約制を導入いたします。受診をご希望の方は、前日までに電話またはホームページからご予約ください。ただし、急な発熱やけがなどの場合は予約なしでも診察いたしますので、まずはお電話でご相談ください。",
    ],
    paragraphsHira: [],
    translationVi:
      "Từ ngày 1 tháng sau phòng khám áp dụng đặt lịch trước 1 ngày qua điện thoại hoặc website. Tuy nhiên trường hợp sốt đột ngột hay chấn thương không đặt trước vẫn khám, hãy gọi điện trao đổi trước.",
    questions: [
      {
        id: "n3r-short-10-q1",
        questionJp: "来月以降、急に高い熱が出た患者はどうすればよいですか。",
        questionVi: "Từ tháng sau, bệnh nhân đột nhiên sốt cao thì nên làm thế nào?",
        options: [
          "予約していないので診察は一切受けられない。",
          "ホームページから翌日の予約を取るまで待つ。",
          "予約なしでも診てもらえるので、まず病院に電話で相談する。",
          "電話せず直接病院へ行って1日待つ。",
        ],
        correctIndex: 2,
        evidenceJp: "急な発熱やけがなどの場合は予約なしでも診察いたしますので、まずはお電話でご相談ください。",
        explanation: "Đọc kỹ sau chữ ただし: sốt đột ngột được khám không cần hẹn nhưng hãy gọi điện báo trước.",
      },
    ],
  },
  {
    id: "n3r-short-11",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Chia sẻ tâm lý",
    titleJp: "メモに書いて頭をすっきりさせる",
    titleVi: "Viết ra giấy giúp nhẹ đầu",
    paragraphs: [
      "やらなければならない仕事がたくさんあると、焦ってミスが増えやすくなる。そんなときは、まず頭の中にある用事をすべて紙に書き出してみるといい。目に見える形にして優先順位をつければ、「今はこれだけに集中すればいい」と気持ちが落ち着き、作業もスムーズに進むようになる。",
    ],
    paragraphsHira: [],
    translationVi:
      "Khi có quá nhiều việc dễ rối và mắc lỗi. Lúc đó hãy viết hết việc trong đầu ra giấy, xếp thứ tự ưu tiên để bình tĩnh tập trung từng việc một.",
    questions: [
      {
        id: "n3r-short-11-q1",
        questionJp: "仕事が多いとき、紙に書き出すとどんな効果がありますか。",
        questionVi: "Khi nhiều việc, viết ra giấy mang lại hiệu quả gì?",
        options: [
          "仕事の数そのものが半分に減る。",
          "優先順位が見えて気持ちが落ち着き、作業が進みやすくなる。",
          "他の人にすべての仕事を任せられる。",
          "メモを書いただけで仕事が終わった気持ちになる。",
        ],
        correctIndex: 1,
        evidenceJp: "優先順位をつければ、気持ちが落ち着き、作業もスムーズに進むようになる。",
        explanation: "Viết ra giấy giúp thấy rõ thứ tự ưu tiên, bình tĩnh hơn và làm việc trôi chảy hơn.",
      },
    ],
  },
  {
    id: "n3r-short-12",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Ghi chú du lịch",
    titleJp: "旅先での写真の撮り方",
    titleVi: "Cách chụp ảnh khi đi du lịch",
    paragraphs: [
      "旅行に行くと、有名な建物をきれいに撮ることに夢中になり、気づけば画面ばかり見ていたということがある。写真に残すのも素敵だが、カメラを下ろしてその場の風や匂い、音を感じる時間も大切にしたい。そうやって五感で味わった記憶のほうが、何年たっても鮮やかに心に残るからだ。",
    ],
    paragraphsHira: [],
    translationVi:
      "Đi du lịch nhiều lúc mải chụp ảnh mà chỉ nhìn màn hình. Nên hạ máy ảnh xuống cảm nhận gió, mùi hương, âm thanh vì ký ức bằng ngũ quan sẽ đọng lại rõ nét suốt nhiều năm.",
    questions: [
      {
        id: "n3r-short-12-q1",
        questionJp: "筆者は旅行中、どう過ごすのがよいと考えていますか。",
        questionVi: "Tác giả cho rằng khi đi du lịch nên trải nghiệm thế nào?",
        options: [
          "写真は1枚も撮らずに景色だけを見るべきだ。",
          "カメラを下ろして五感でその場を感じる時間も大切にするべきだ。",
          "有名な建物だけをプロのように撮影するべきだ。",
          "画面越しに見たほうが何年たっても記憶に残る。",
        ],
        correctIndex: 1,
        evidenceJp: "カメラを下ろしてその場の風や匂い、音を感じる時間も大切にしたい。",
        explanation: "Tác giả không cấm chụp ảnh mà khuyên nên dành thời gian hạ máy xuống cảm nhận bằng 5 giác quan.",
      },
    ],
  },

  // =========================================================================
  // +4 ĐOẠN TRUNG (中文 — 問題5, mỗi bài 3 câu = 12 câu)
  // =========================================================================
  {
    id: "n3r-med-3",
    type: "medium",
    typeLabel: "Đoạn trung (中文)",
    mondaiLabel: "問題5 • Xã hội & Công nghệ",
    titleJp: "キャッシュレス決済と家計管理",
    titleVi: "Thanh toán không tiền mặt và quản lý chi tiêu",
    paragraphs: [
      "近年、スマートフォンやクレジットカードを使ったキャッシュレス決済が急速に広がっている。小銭を数える手間がなく、レジでの支払いが数秒で終わるため、忙しい現代人にとって非常に便利な仕組みだ。",
      "しかし、便利さの裏側で「お金を使っている感覚が薄れる」という問題も指摘されている。現金なら財布の中身が減っていくのを目で見て実感できるが、画面をタッチするだけではつい買いすぎてしまう人が多いのである。①この点には注意が必要だろう。",
      "そのため、キャッシュレスを使う人ほど、月に一度は利用履歴を確認したり、予算の上限をあらかじめ決めたりする工夫が求められる。道具を上手に使いこなすことで初めて、本当に豊かな生活につながるのだ。",
    ],
    paragraphsHira: [],
    translationVi:
      "Thanh toán không tiền mặt rất tiện và nhanh nhưng dễ làm mất cảm giác đang tiêu tiền nên nhiều người mua quá tay. Do đó người dùng càng cần kiểm tra lịch sử chi tiêu hàng tháng và đặt hạn mức ngân sách.",
    questions: [
      {
        id: "n3r-med-3-q1",
        questionJp: "キャッシュレス決済の欠点として挙げられているのは何ですか。",
        questionVi: "Nhược điểm của thanh toán không tiền mặt được nêu trong bài là gì?",
        options: [
          "レジでの支払いに現金より長い時間がかかること。",
          "お金を使っている実感が薄れ、つい買いすぎてしまうこと。",
          "小銭が増えて財布が重くなってしまうこと。",
          "スマートフォンを持っていないと買い物自体ができないこと。",
        ],
        correctIndex: 1,
        evidenceJp: "「お金を使っている感覚が薄れる」という問題も指摘されている。つい買いすぎてしまう人が多い。",
        explanation: "Đoạn 2 sau chữ しかし nêu rõ: chạm màn hình làm mất cảm giác tiền vơi đi nên dễ mua quá đà.",
      },
      {
        id: "n3r-med-3-q2",
        questionJp: "①「この点」とは何を指していますか。",
        questionVi: "① 'Điểm này' chỉ điều gì?",
        options: [
          "支払いが数秒で終わる便利さ",
          "現金よりポイントがたくさん貯まること",
          "お金を使った実感が薄れて買いすぎてしまいやすいこと",
          "店側がキャッシュレスを導入するコスト",
        ],
        correctIndex: 2,
        evidenceJp: "画面をタッチするだけではつい買いすぎてしまう人が多いのである。",
        explanation: "Dò ngược 1 câu trước この点: chính là việc thiếu cảm giác tiêu tiền dẫn đến vung tay quá trán.",
      },
      {
        id: "n3r-med-3-q3",
        questionJp: "キャッシュレス決済と上手に付き合うために、筆者は何を勧めていますか。",
        questionVi: "Để sử dụng thanh toán không tiền mặt khéo léo, tác giả khuyên điều gì?",
        options: [
          "キャッシュレスをやめてすべて現金に戻すこと。",
          "利用履歴を定期的に確認し、予算の上限を決めておくこと。",
          "クレジットカードを複数枚作って使い分けること。",
          "買い物を週に1回だけに制限すること。",
        ],
        correctIndex: 1,
        evidenceJp: "月に一度は利用履歴を確認したり、予算の上限をあらかじめ決めたりする工夫が求められる。",
        explanation: "Đoạn 3 nêu rõ 2 cách quản lý: xem lịch sử chi tiêu hàng tháng và đặt trần ngân sách.",
      },
    ],
  },
  {
    id: "n3r-med-4",
    type: "medium",
    typeLabel: "Đoạn trung (中文)",
    mondaiLabel: "問題5 • Văn hóa & Giao tiếp",
    titleJp: "「聞く力」が信頼を生む",
    titleVi: "Kỹ năng lắng nghe tạo nên sự tin tưởng",
    paragraphs: [
      "コミュニケーションが上手な人というと、話題が豊富で面白い話ができる人を思い浮かべるかもしれない。確かに話し上手な人は場を明るくしてくれる。",
      "ところが、実際に多くの人から信頼されているのは、実は「聞き上手」な人であることが多い。人は誰でも自分の気持ちを理解してほしいと思っている。相手の話を途中でさえぎらず、うなずきながら最後まで真剣に聞いてくれる相手に対して、人は自然と心を開くものだ。",
      "もし会話に自信がないと感じているなら、無理に面白い話をしようとしなくてもよい。まずは相手の言葉に興味を持ち、丁寧に耳を傾けることから始めてみてはどうだろうか。",
    ],
    paragraphsHira: [],
    translationVi:
      "Nhiều người tưởng giỏi giao tiếp là giỏi nói chuyện hài hước. Thế nhưng người được tin tưởng nhất thường là người giỏi lắng nghe không ngắt lời. Nếu thiếu tự tin giao tiếp, hãy bắt đầu bằng việc chăm chú lắng nghe.",
    questions: [
      {
        id: "n3r-med-4-q1",
        questionJp: "人はどんな相手に対して自然と心を開くと言っていますか。",
        questionVi: "Bài viết nói con người tự nhiên mở lòng với kiểu người nào?",
        options: [
          "面白い冗談を次々に話してくれる人",
          "自分の意見を強く主張してくれる人",
          "話を途中で止めず、最後まで真剣に聞いてくれる人",
          "アドバイスをすぐにたくさん与えてくれる人",
        ],
        correctIndex: 2,
        evidenceJp: "相手の話を途中でさえぎらず、うなずきながら最後まで真剣に聞いてくれる相手に対して、人は自然と心を開く。",
        explanation: "Đoạn 2 chỉ rõ: không ngắt lời (さえぎらず), gật đầu lắng nghe nghiêm túc đến cuối.",
      },
      {
        id: "n3r-med-4-q2",
        questionJp: "会話に自信がない人に対して、筆者はどうアドバイスしていますか。",
        questionVi: "Tác giả khuyên gì cho người thiếu tự tin giao tiếp?",
        options: [
          "毎日ニュースを見て面白い話題を暗記するべきだ。",
          "無理に面白い話をしようとせず、まず相手の話を丁寧に聞くといい。",
          "できるだけ自分から話し続けたほうがいい。",
          "苦手な人とは会話しないようにしたほうがいい。",
        ],
        correctIndex: 1,
        evidenceJp: "無理に面白い話をしようとしなくてもよい。まずは相手の言葉に興味を持ち、丁寧に耳を傾けることから始めてみてはどうだろうか。",
        explanation: "Đoạn 3 đưa ra lời khuyên rất nhẹ nhàng: đừng gồng nói chuyện hài, hãy bắt đầu bằng lắng nghe.",
      },
      {
        id: "n3r-med-4-q3",
        questionJp: "この文章のテーマとして最もふさわしいものはどれですか。",
        questionVi: "Chủ đề nào phù hợp nhất với bài viết này?",
        options: [
          "面白いスピーチの作り方",
          "信頼関係を築く「聞く力」の大切さ",
          "話し上手になるための発声練習",
          "友達を増やすためのイベント参加法",
        ],
        correctIndex: 1,
        evidenceJp: "実際に多くの人から信頼されているのは、実は「聞き上手」な人であることが多い。",
        explanation: "Toàn bài xoay quanh tầm quan trọng của kỹ năng lắng nghe (聞く力) trong việc xây dựng niềm tin.",
      },
    ],
  },
  {
    id: "n3r-med-5",
    type: "medium",
    typeLabel: "Đoạn trung (中文)",
    mondaiLabel: "問題5 • Môi trường & Đời sống",
    titleJp: "食品ロスを減らす小さな工夫",
    titleVi: "Những mẹo nhỏ giảm lãng phí thực phẩm",
    paragraphs: [
      "まだ食べられるのに捨てられてしまう食べ物のことを「食品ロス」と呼ぶ。日本では毎年大量の食品ロスが発生しており、その約半分はレストランやスーパーではなく、実は一般の家庭から出ているという。",
      "家庭で食品ロスが起きる主な理由は、冷蔵庫の奥にしまった食材の存在を忘れて賞味期限を切らしてしまったり、特売だからといって食べきれない量を買ってしまったりすることだ。",
      "これを防ぐには、買い物の前に冷蔵庫の中を確認する習慣をつけることが効果的だ。また、手前から古い食材を並べる「てまえどり」を家庭の冷蔵庫でも意識すれば、無駄な廃棄をぐっと減らすことができる。",
    ],
    paragraphsHira: [],
    translationVi:
      "Lãng phí thực phẩm (食品ロス) tại Nhật có tới khoảng một nửa xuất phát từ các hộ gia đình do quên đồ trong tủ lạnh hoặc mua quá nhiều đồ khuyến mãi. Cách phòng là kiểm tra tủ lạnh trước khi đi chợ và xếp đồ cũ ra phía trước.",
    questions: [
      {
        id: "n3r-med-5-q1",
        questionJp: "日本の食品ロスについて、文章の内容と合っているものはどれですか。",
        questionVi: "Về lãng phí thực phẩm tại Nhật, câu nào đúng với bài viết?",
        options: [
          "ほとんどすべてがレストランや工場から発生している。",
          "およそ半分が一般の家庭から出ている。",
          "日本では食品ロスはほとんど問題になっていない。",
          "賞味期限が切れる前に食べきる家庭が増えすぎている。",
        ],
        correctIndex: 1,
        evidenceJp: "その約半分はレストランやスーパーではなく、実は一般の家庭から出ているという。",
        explanation: "Đoạn 1 nêu rõ khoảng một nửa (約半分) xuất phát từ hộ gia đình thông thường.",
      },
      {
        id: "n3r-med-5-q2",
        questionJp: "家庭で食品ロスが起きてしまう主な原因は何ですか。",
        questionVi: "Nguyên nhân chính gây lãng phí thực phẩm ở gia đình là gì?",
        options: [
          "冷蔵庫の故障が増えているから。",
          "食材を奥にしまって忘れたり、安いからと買いすぎたりするから。",
          "家族全員が外食ばかりするから。",
          "スーパーの食材が新鮮ではないから。",
        ],
        correctIndex: 1,
        evidenceJp: "冷蔵庫の奥にしまった食材の存在を忘れて賞味期限を切らしてしまったり、特売だからといって食べきれない量を買ってしまったりすることだ。",
        explanation: "Đoạn 2 chỉ ra 2 nguyên nhân trực tiếp: để sâu trong tủ lạnh rồi quên hạn và mua thừa đồ giảm giá.",
      },
      {
        id: "n3r-med-5-q3",
        questionJp: "食品ロスを減らす工夫として紹介されていないものはどれですか。",
        questionVi: "Cách nào KHÔNG được nhắc đến như giải pháp giảm lãng phí thực phẩm?",
        options: [
          "買い物に行く前に冷蔵庫の中をチェックする。",
          "古い食材を手前に並べて先に使うようにする。",
          "特売の日だけまとめ買いして冷凍庫に詰める。",
          "無駄な廃棄を減らす意識を持つ。",
        ],
        correctIndex: 2,
        evidenceJp: "買い物の前に冷蔵庫の中を確認する / 手前から古い食材を並べる",
        explanation: "Cẩn thận câu hỏi phủ định 紹介されていない (KHÔNG được giới thiệu): mua gom ngày sale chính là nguyên nhân gây lãng phí!",
      },
    ],
  },
  {
    id: "n3r-med-6",
    type: "medium",
    typeLabel: "Đoạn trung (中文)",
    mondaiLabel: "問題5 • Giáo dục & Học tập",
    titleJp: "「教えること」が一番の勉強になる",
    titleVi: "Dạy lại cho người khác là cách học hiệu quả nhất",
    paragraphs: [
      "テスト勉強をするとき、教科書を何度も読み返したり、ノートをきれいにまとめたりする人は多い。しかし、頭の中で「分かったつもり」になっていても、いざ本番になると解けないことがよくある。",
      "そんなとき試してほしいのが、「学んだ内容を誰かに説明してみる」という方法だ。人に分かりやすく教えようとすると、自分が本当に理解できていない部分があっという間に明らかになる。相手がいなければ、ぬいぐるみや壁に向かって声に出して説明するだけでも十分な効果がある。",
      "知識を受け取るだけでなく、自分の言葉で外に出してみることで、記憶はより強く定着するのである。",
    ],
    paragraphsHira: [],
    translationVi:
      "Chỉ đọc lại sách hay chép vở đẹp dễ rơi vào ảo giác 'tưởng đã hiểu'. Hãy thử giảng lại cho người khác (hoặc nói thành tiếng trước tường) để lộ ra lỗ hổng và khắc sâu trí nhớ.",
    questions: [
      {
        id: "n3r-med-6-q1",
        questionJp: "教科書を読み返すだけの勉強法には、どんな問題がありますか。",
        questionVi: "Cách học chỉ đọc lại sách giáo khoa có vấn đề gì?",
        options: [
          "時間がかかりすぎて眠くなってしまう。",
          "分かったつもりになっても、本番で解けないことがある。",
          "ノートが汚くなって後で見返せない。",
          "友達に説明できなくなる。",
        ],
        correctIndex: 1,
        evidenceJp: "頭の中で「分かったつもり」になっていても、いざ本番になると解けないことがよくある。",
        explanation: "Đoạn 1 chỉ rõ nhược điểm: dễ rơi vào cảm giác 'tưởng mình đã hiểu' nhưng vào thi không giải được.",
      },
      {
        id: "n3r-med-6-q2",
        questionJp: "人に説明するとどんな良い点がありますか。",
        questionVi: "Giảng giải cho người khác có điểm tốt gì?",
        options: [
          "自分が本当に理解していない部分がすぐ分かる。",
          "教科書を一度も読まずに合格できる。",
          "相手のテストの点数だけが高くなる。",
          "暗記する単語の数が半分になる。",
        ],
        correctIndex: 0,
        evidenceJp: "自分が本当に理解できていない部分があっという間に明らかになる。",
        explanation: "Đoạn 2 nêu rõ: khi cố giải thích dễ hiểu, những chỗ bản thân còn mơ hồ lập tức lộ ra ngay.",
      },
      {
        id: "n3r-med-6-q3",
        questionJp: "説明する相手がいない場合、筆者はどうすればよいと言っていますか。",
        questionVi: "Nếu không có ai để giảng cùng, tác giả nói nên làm thế nào?",
        options: [
          "説明するのは諦めてノートを書き直す。",
          "ぬいぐるみや壁に向かって声に出して説明する。",
          "インターネットで動画を見るだけにする。",
          "友達が来るまで勉強を待つ。",
        ],
        correctIndex: 1,
        evidenceJp: "相手がいなければ、ぬいぐるみや壁に向かって声に出して説明するだけでも十分な効果がある。",
        explanation: "Tự nói thành tiếng trước thú bông hoặc bức tường vẫn đạt hiệu quả rất tốt.",
      },
    ],
  },

  // =========================================================================
  // +2 ĐOẠN DÀI (長文 — 問題6, mỗi bài 4 câu = 8 câu)
  // =========================================================================
  {
    id: "n3r-long-2",
    type: "long",
    typeLabel: "Đoạn dài (長文)",
    mondaiLabel: "問題6 • Trải nghiệm làm thêm",
    titleJp: "初めてのアルバイトで学んだこと",
    titleVi: "Điều tôi học được từ công việc làm thêm đầu tiên",
    paragraphs: [
      "私が大学1年生の春に始めた初めてのアルバイトは、駅前にある小さなカフェの店員だった。コーヒーが好きだったこともあり、「おしゃれな店で楽しく働けそうだ」と軽い気持ちで応募したのである。",
      "ところが、働き始めてみると想像以上に大変だった。朝は通勤客が次々と来店し、注文を聞きながらレジを打ち、同時にコーヒーを用意しなければならない。最初のうちは焦って注文を間違えてしまい、店長に注意されることも多かった。「自分には向いていないのではないか」と辞めたくなった日も一度や二度ではない。",
      "そんな私を救ってくれたのは、先輩スタッフの鈴木さんの言葉だった。落ち込んでいた私に、鈴木さんは①「最初から完璧にできる人なんていないよ。まずはお客さんの顔を見て笑顔で挨拶することだけ意識してみて」と優しく声をかけてくれたのだ。そのアドバイスどおり、私は手順を急ぐよりも、一人ひとりのお客さんに丁寧に向き合うことを心がけるようにした。",
      "すると不思議なことに、気持ちに余裕が生まれ、ミスも少しずつ減っていった。常連のお客さんから「あなたの笑顔を見ると元気が出るよ」と言われたときは、本当に続けてよかったと心から思った。このアルバイトを通して、仕事とは単に作業を速くこなすことではなく、相手を思いやる気持ちが何より大切だということを学んだのである。",
    ],
    paragraphsHira: [],
    translationVi:
      "Lần đầu làm thêm ở quán cà phê vì nghĩ nhẹ nhàng vui vẻ, nhưng thực tế sáng rất đông và hay nhầm đơn đến mức muốn nghỉ. Nhờ lời khuyên của đàn chị Suzuki 'trước hết hãy nhìn mặt khách và chào bằng nụ cười', tôi bình tĩnh hơn, giảm sai sót và nhận được lời khen từ khách quen. Tôi học ra rằng công việc quan trọng nhất không phải thao tác thật nhanh mà là tấm lòng quan tâm đến đối phương.",
    questions: [
      {
        id: "n3r-long-2-q1",
        questionJp: "筆者がカフェのアルバイトに応募した最初の理由は何ですか。",
        questionVi: "Lý do ban đầu tác giả ứng tuyển làm thêm ở quán cà phê là gì?",
        options: [
          "時給が他の店よりずっと高かったから。",
          "コーヒーが好きで、おしゃれな店で楽しく働けそうだと思ったから。",
          "先輩の鈴木さんに強く誘われたから。",
          "将来自分のカフェを開くために修行したかったから。",
        ],
        correctIndex: 1,
        evidenceJp: "コーヒーが好きだったこともあり、「おしゃれな店で楽しく働けそうだ」と軽い気持ちで応募した。",
        explanation: "Đoạn 1 nêu rõ tác giả thích cà phê và nghĩ quán đẹp làm sẽ vui.",
      },
      {
        id: "n3r-long-2-q2",
        questionJp: "働き始めたばかりのころ、筆者が辞めたくなったのはなぜですか。",
        questionVi: "Lúc mới đi làm, tại sao tác giả lại muốn xin nghỉ?",
        options: [
          "店長や先輩がとても冷たかったから。",
          "朝がとても忙しく、焦って注文を間違えることが多かったから。",
          "お客さんが全く来なくて退屈だったから。",
          "大学の授業と時間が重なってしまったから。",
        ],
        correctIndex: 1,
        evidenceJp: "最初のうちは焦って注文を間違えてしまい、店長に注意されることも多かった。",
        explanation: "Đoạn 2: khách sáng quá đông, luống cuống nhầm đơn bị cửa hàng trưởng nhắc nên thấy mình không hợp.",
      },
      {
        id: "n3r-long-2-q3",
        questionJp: "①鈴木さんのアドバイスを聞いて、筆者は何を変えることにしましたか。",
        questionVi: "Nghe lời khuyên ① của chị Suzuki, tác giả đã thay đổi điều gì?",
        options: [
          "作業のスピードをこれまでの2倍に上げるようにした。",
          "急ぐことよりも、お客さん一人ひとりに笑顔で丁寧に向き合うようにした。",
          "レジの担当を辞めて洗い場だけを担当することにした。",
          "注文をすべてメモ帳に書くのをやめた。",
        ],
        correctIndex: 1,
        evidenceJp: "手順を急ぐよりも、一人ひとりのお客さんに丁寧に向き合うことを心がけるようにした。",
        explanation: "Đoạn 3: thay vì vội vàng thao tác, tác giả chú trọng chào mỉm cười và tận tâm với từng vị khách.",
      },
      {
        id: "n3r-long-2-q4",
        questionJp: "このアルバイトを通して、筆者が最も大切だと学んだことは何ですか。",
        questionVi: "Qua công việc này, tác giả học được điều gì là quan trọng nhất?",
        options: [
          "どんな仕事でもとにかく速くこなすこと。",
          "最初の1か月で完璧に仕事を覚えること。",
          "単なるスピードではなく、相手を思いやる気持ちを持つこと。",
          "常連のお客さんだけに特別に優しくすること。",
        ],
        correctIndex: 2,
        evidenceJp: "仕事とは単に作業を速くこなすことではなく、相手を思いやる気持ちが何より大切だということを学んだ。",
        explanation: "Câu kết chốt trọn thông điệp: tấm lòng quan tâm đến đối phương (相手を思いやる気持ち) là quan trọng nhất.",
      },
    ],
  },
  {
    id: "n3r-long-3",
    type: "long",
    typeLabel: "Đoạn dài (長文)",
    mondaiLabel: "問題6 • Đời sống & Cộng đồng",
    titleJp: "町の小さな本屋さんが残る理由",
    titleVi: "Lý do những hiệu sách nhỏ trong khu phố vẫn tồn tại",
    paragraphs: [
      "インターネット通販や電子書籍が普及し、欲しい本は家から一歩も出ずに手に入る時代になった。その影響で、昔ながらの小さな本屋さんは全国で年々減少していると言われている。",
      "しかし、私の家の近くにある「みどり書店」は、そんな時代でも週末になると多くの常連客でにぎわっている。店の広さはコンビニエンスストアよりも狭く、置いている本の数も大型書店には全くかなわない。それなのに、なぜこの店はこれほど愛されているのだろうか。",
      "先日、久しぶりに店を訪れてその理由が分かった。棚に並んだ一冊一冊に、店主が手書きしたおすすめコメントのカードが添えられているのだ。「雨の日にコーヒーを飲みながら読みたい一冊」「元気が出ないときにそっと背中を押してくれる話」など、どの言葉も温かく、思わず手に取ってみたくなる。さらに店主は、お客さんの好みを覚えていて、①「先週の小説、どうでしたか？次はこれもおすすめですよ」と気軽に声をかけてくれる。",
      "ネット検索は「自分がすでに知っている本」を探すのには最適だが、思いがけない一冊と出会う喜びは、人との温かいつながりがある小さな本屋さんならではの価値なのだろう。これからもこの町の大切な場所として、ずっと続いてほしいと願っている。",
    ],
    paragraphsHira: [],
    translationVi:
      "Dù mua sách online và sách điện tử phổ biến làm nhiều hiệu sách nhỏ đóng cửa, tiệm 'Midori' gần nhà tôi cuối tuần vẫn đông khách. Lý do là chủ tiệm viết tay thẻ giới thiệu ấm áp gắn trên từng cuốn sách và nhớ sở thích của khách để trò chuyện gợi ý. Tìm online tiện cho sách mình đã biết, nhưng niềm vui tình cờ gặp cuốn sách mới là giá trị riêng của hiệu sách nhỏ.",
    questions: [
      {
        id: "n3r-long-3-q1",
        questionJp: "昔ながらの小さな本屋さんが減っている理由は何だと書かれていますか。",
        questionVi: "Bài viết nói lý do các hiệu sách nhỏ truyền thống giảm dần là gì?",
        options: [
          "本を読む人自体がいなくなったから。",
          "ネット通販や電子書籍が広がり、家にいながら本が買えるようになったから。",
          "本の値段が昔の3倍以上に高くなったから。",
          "小さな本屋さんの店員が親切ではないから。",
        ],
        correctIndex: 1,
        evidenceJp: "インターネット通販や電子書籍が普及し、欲しい本は家から一歩も出ずに手に入る時代になった。その影響で...",
        explanation: "Đoạn 1 nêu rõ do mua sắm online và e-book phổ biến.",
      },
      {
        id: "n3r-long-3-q2",
        questionJp: "「みどり書店」の特徴として正しいものはどれですか。",
        questionVi: "Đặc điểm nào đúng về hiệu sách 'Midori'?",
        options: [
          "大型書店と同じくらい膨大な数の本を置いている。",
          "手書きのおすすめカードがあり、店主がお客さんの好みに合わせて声をかけてくれる。",
          "電子書籍だけを専門に販売している。",
          "平日しか開いていないため週末は静かだ。",
        ],
        correctIndex: 1,
        evidenceJp: "店主が手書きしたおすすめコメントのカードが添えられている / お客さんの好みを覚えていて気軽に声をかけてくれる。",
        explanation: "Đoạn 3 miêu tả rõ 2 điểm hút khách: thẻ giới thiệu viết tay và chủ tiệm nhớ gu của khách.",
      },
      {
        id: "n3r-long-3-q3",
        questionJp: "①店主がこのように声をかけることから、どんなことが分かりますか。",
        questionVi: "Từ lời hỏi thăm ① của chủ tiệm, ta thấy được điều gì?",
        options: [
          "お客さんに高い本を無理やり買わせようとしていること。",
          "一人ひとりのお客さんとの交流を大切にしていること。",
          "先週売った本の値段を忘れてしまったこと。",
          "ネット通販の使い方を教えていること。",
        ],
        correctIndex: 1,
        evidenceJp: "お客さんの好みを覚えていて、「先週の小説、どうでしたか？次はこれもおすすめですよ」と気軽に声をかけてくれる。",
        explanation: "Chủ tiệm nhớ từng khách và quan tâm trải nghiệm đọc của họ → trân trọng giao lưu gắn kết.",
      },
      {
        id: "n3r-long-3-q4",
        questionJp: "筆者が考える、小さな本屋さんならではの価値とは何ですか。",
        questionVi: "Theo tác giả, giá trị riêng chỉ có ở hiệu sách nhỏ là gì?",
        options: [
          "ネットより安く早く本を手に入れられること。",
          "人との温かいつながりの中で、思いがけない本と出会える喜びがあること。",
          "24時間いつでも買い物ができること。",
          "自分がすでに知っている本だけを確実に探せること。",
        ],
        correctIndex: 1,
        evidenceJp: "思いがけない一冊と出会う喜びは、人との温かいつながりがある小さな本屋さんならではの価値なのだろう。",
        explanation: "Đoạn 4 đối chiếu: mạng hợp tìm sách đã biết, hiệu sách nhỏ mang lại niềm vui bất ngờ gặp cuốn sách hay nhờ kết nối con người.",
      },
    ],
  },

  // =========================================================================
  // +1 TÌM KIẾM THÔNG TIN (情報検索 — 問題7, 2 câu)
  // =========================================================================
  {
    id: "n3r-info-3",
    type: "info",
    typeLabel: "Tìm kiếm thông tin (情報検索)",
    mondaiLabel: "問題7 • Lịch lớp học nấu ăn",
    titleJp: "あおば料理教室・1日体験レッスン",
    titleVi: "Lớp học thử 1 ngày — Trung tâm nấu ăn Aoba",
    paragraphs: [
      "初めての方でも安心して参加できる1日体験レッスンを開催します。ご希望のメニューをお選びください。",
    ],
    paragraphsHira: [],
    infoTable: {
      headers: ["メニュー (Thực đơn)", "日時 (Ngày giờ)", "参加費 (Phí)", "定員 (Sĩ số)"],
      rows: [
        ["1. 手作りラーメン (Mì Ramen)", "5月17日（土）10:00〜12:30", "3,500円", "12名"],
        ["2. 和菓子づくり (Bánh Wagashi)", "5月17日（土）14:00〜16:00", "2,800円", "10名"],
        ["3. 基本の和食 (Cơm Nhật cơ bản)", "5月18日（日）10:30〜13:00", "3,000円", "12名"],
        ["4. 焼きたてパン (Bánh mì nướng)", "5月18日（日）14:30〜17:00", "3,200円", "8名"],
      ],
      notes: [
        "※ 2人以上で一緒に申し込むと、1人あたり500円割引になります（ペア割）。",
        "※ エプロンとハンドタオルをご持参ください。材料費は参加費に含まれています。",
        "※ キャンセルは開催日の2日前（17:00）まで無料です。それ以降は参加費の50%がかかります。",
      ],
    },
    translationVi:
      "Lớp học thử 1 ngày trung tâm Aoba (4 thực đơn thứ 7 ngày 17/5 & Chủ nhật 18/5).\n※ Đăng ký từ 2 người trở lên giảm 500 yên/người. Tự mang tạp dề và khăn tay (nguyên liệu đã bao gồm trong phí). Hủy miễn phí trước 17:00 cách ngày học 2 ngày; sau đó mất 50% phí.",
    questions: [
      {
        id: "n3r-info-3-q1",
        questionJp:
          "アンさんは友達と2人で参加したいと思っています。2人とも土曜日は予定があり、日曜日の午前中しか空いていません。2人合計の参加費はいくらになりますか。",
        questionVi:
          "Bạn An muốn tham gia cùng 1 người bạn (2 người). Cả hai bận thứ Bảy và chỉ rảnh sáng Chủ nhật. Tổng phí của 2 người là bao nhiêu?",
        options: ["3,000円", "5,000円", "5,500円", "6,000円"],
        correctIndex: 1,
        evidenceJp: "3. 基本の和食：5月18日（日）10:30〜13:00 / 3,000円 • ※ 2人以上で1人あたり500円割引",
        explanation:
          "Sáng Chủ nhật chỉ có lớp 3 (3,000 yên/người). Đi 2 người được giảm 500 yên MỖI NGƯỜI → còn 2,500 × 2 = 5,000 yên! (Bẫy tính 1 lần giảm thành 5,500 yên!).",
      },
      {
        id: "n3r-info-3-q2",
        questionJp: "この体験レッスンについて、正しい説明はどれですか。",
        questionVi: "Câu giải thích nào đúng về lớp học thử này?",
        options: [
          "材料費は参加費とは別に当日支払う必要がある。",
          "エプロンは教室で無料で借りられるので持って行かなくてよい。",
          "5月17日のレッスンを5月16日にキャンセルすると、参加費の半額がかかる。",
          "5月18日の午後のレッスンは定員が12名である。",
        ],
        correctIndex: 2,
        evidenceJp: "※ キャンセルは開催日の2日前（17:00）まで無料です。それ以降は参加費の50%がかかります。",
        explanation:
          "Lớp ngày 17/5 hủy miễn phí hạn chót là 15/5 (2 ngày trước); hủy ngày 16/5 là quá hạn nên mất 50% (半額)!",
      },
    ],
  },
];
