/**
 * NGÂN HÀNG TỪ VỰNG CHUẨN ĐỀ THI JLPT N3 (PHẦN 1: 問題3, 問題4, 問題5) CHO 3 ĐỀ THI CHÍNH THỨC:
 * - 問題3 (文脈規定 — Ngữ cảnh điền từ): 33 câu (11 câu / đề)
 * - 問題4 (言い換え類義 — Từ đồng nghĩa): 15 câu (5 câu / đề)
 * - 問題5 (用法 — Cách dùng từ trong câu): 15 câu (5 câu / đề)
 */

export interface N3VocabContextItem {
  id: string;
  before: string;
  after: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  translationVi: string;
  explanation: string;
}

export interface N3VocabSynonymItem {
  id: string;
  before: string;
  target: string;
  after: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  translationVi: string;
  explanation: string;
}

export interface N3VocabUsageItem {
  id: string;
  word: string;
  reading: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

// =========================================================================
// 問題3: NGỮ CẢNH ĐIỀN TỪ (文脈規定) — 33 CÂU (3 ĐỀ × 11 CÂU)
// =========================================================================
export const N3_VOCAB_MONDAI3_CONTEXT: N3VocabContextItem[] = [
  // --- ĐỀ 01 (11 câu) ---
  {
    id: "v3-1",
    before: "この仕事は一人では大変なので、同僚に",
    after: "してもらった。",
    options: ["協力", "競争", "交換", "吸収"],
    correctIndex: 0,
    translationVi: "Công việc này làm một mình vất vả nên tôi đã nhờ đồng nghiệp hợp tác giúp.",
    explanation: "協力 (きょうりょく) = hợp tác, chung sức.",
  },
  {
    id: "v3-2",
    before: "来月の旅行に向けて、今からホテルを",
    after: "しておこう。",
    options: ["予想", "予約", "予定", "予習"],
    correctIndex: 1,
    translationVi: "Chuẩn bị cho chuyến du lịch tháng sau, ngay bây giờ hãy đặt trước khách sạn đi.",
    explanation: "予約 (よやく) = đặt trước phòng/vé/bàn.",
  },
  {
    id: "v3-3",
    before: "会議の開始時間が遅れてしまい、参加者に",
    after: "をかけた。",
    options: ["心配", "迷惑", "遠慮", "後悔"],
    correctIndex: 1,
    translationVi: "Giờ bắt đầu cuộc họp bị trễ khiến người tham gia bị làm phiền.",
    explanation: "Cụm cố định JLPT N3: 迷惑をかける = gây phiền hà cho người khác.",
  },
  {
    id: "v3-4",
    before: "スーパーの野菜がどれも新鮮で、値段も",
    after: "だった。",
    options: ["手頃", "適当", "単純", "丁寧"],
    correctIndex: 0,
    translationVi: "Rau ở siêu thị loại nào cũng tươi ngon và giá cả lại phải chăng.",
    explanation: "手頃 (てごろ) = vừa tầm, giá cả phải chăng.",
  },
  {
    id: "v3-5",
    before: "雨が激しく降ってきたので、試合は来週に",
    after: "された。",
    options: ["延長", "延期", "中止", "停止"],
    correctIndex: 1,
    translationVi: "Vì trời đổ mưa lớn nên trận đấu đã bị hoãn sang tuần sau.",
    explanation: "延期 (えんき) = dời lịch sang ngày khác (khác 中止 = hủy bỏ hẳn).",
  },
  {
    id: "v3-6",
    before: "毎日寝る前に、その日あったことを日記に",
    after: "している。",
    options: ["記憶", "記録", "記念", "記号"],
    correctIndex: 1,
    translationVi: "Mỗi ngày trước khi ngủ tôi đều ghi chép lại những chuyện trong ngày vào nhật ký.",
    explanation: "記録 (きろく) = ghi chép lại (khác 記憶 = trí nhớ).",
  },
  {
    id: "v3-7",
    before: "彼の説明はとても",
    after: "で、初めて聞く私にもよく分かった。",
    options: ["具体的", "個人的", "世界的", "自動的"],
    correctIndex: 0,
    translationVi: "Lời giải thích của anh ấy rất cụ thể nên người lần đầu nghe như tôi cũng hiểu rõ.",
    explanation: "具体的 (ぐたいてき) = cụ thể, rõ ràng.",
  },
  {
    id: "v3-8",
    before: "古いパソコンが急に動かなくなったので、修理を",
    after: "した。",
    options: ["依頼", "招待", "紹介", "案内"],
    correctIndex: 0,
    translationVi: "Chiếc máy tính cũ đột nhiên ngừng chạy nên tôi đã yêu cầu sửa chữa.",
    explanation: "依頼 (いらい) = nhờ cậy, yêu cầu dịch vụ/công việc.",
  },
  {
    id: "v3-9",
    before: "久しぶりに会った友達は髪型が変わっていて、最初",
    after: "気づかなかった。",
    options: ["ぜんぜん", "だんだん", "どんどん", "ますます"],
    correctIndex: 0,
    translationVi: "Người bạn lâu ngày gặp lại đổi kiểu tóc nên ban đầu tôi hoàn toàn không nhận ra.",
    explanation: "ぜんぜん + phủ định = hoàn toàn không.",
  },
  {
    id: "v3-10",
    before: "駅のホームはとても混雑しているので、白線の",
    after: "に下がってお待ちください。",
    options: ["内側", "表面", "左右", "周辺"],
    correctIndex: 0,
    translationVi: "Sân ga rất đông đúc nên xin hãy lùi vào phía bên trong vạch trắng để chờ.",
    explanation: "Câu thông báo kinh điển trên ga tàu Nhật: 白線の内側 (うちがわ).",
  },
  {
    id: "v3-11",
    before: "彼女はいつも明るくて、誰に対しても",
    after: "に接してくれる。",
    options: ["親切", "熱心", "真剣", "真面目"],
    correctIndex: 0,
    translationVi: "Cô ấy lúc nào cũng tươi vui và đối xử tử tế với tất cả mọi người.",
    explanation: "親切 (しんせつ) = tử tế, tốt bụng.",
  },

  // --- ĐỀ 02 (11 câu) ---
  {
    id: "v3-12",
    before: "この薬を飲むと眠くなることがあるので、車の運転は",
    after: "ください。",
    options: ["遠慮して", "我慢して", "反省して", "緊張して"],
    correctIndex: 0,
    translationVi: "Uống thuốc này có thể gây buồn ngủ nên xin hãy hạn chế/tránh lái xe.",
    explanation: "遠慮する (えんりょする) trong biển báo mang nghĩa trang trọng 'xin vui lòng tránh/không làm'.",
  },
  {
    id: "v3-13",
    before: "新しいアルバイトの条件を確認してから、電話で",
    after: "した。",
    options: ["応募", "応援", "応用", "応答"],
    correctIndex: 0,
    translationVi: "Sau khi xác nhận điều kiện công việc làm thêm mới, tôi đã gọi điện ứng tuyển.",
    explanation: "応募 (おうぼ) = ứng tuyển, nộp đơn đăng ký.",
  },
  {
    id: "v3-14",
    before: "レポートを提出する前に、間違いがないかもう一度",
    after: "した。",
    options: ["確認", "承認", "認定", "記憶"],
    correctIndex: 0,
    translationVi: "Trước khi nộp báo cáo tôi đã kiểm tra xác nhận lại lần nữa xem có lỗi sai không.",
    explanation: "確認 (かくにん) = kiểm tra, xác nhận lại.",
  },
  {
    id: "v3-15",
    before: "最近のスマートフォンは機能が豊富で、使いこなすのが少し",
    after: "だ。",
    options: ["複雑", "単純", "正確", "明確"],
    correctIndex: 0,
    translationVi: "Điện thoại thông minh dạo này nhiều chức năng nên việc dùng thành thạo hơi phức tạp.",
    explanation: "複雑 (ふくざつ) = phức tạp.",
  },
  {
    id: "v3-16",
    before: "会議で自分の意見を",
    after: "伝える練習をしている。",
    options: ["はっきり", "ぼんやり", "うっかり", "がっかり"],
    correctIndex: 0,
    translationVi: "Tôi đang luyện tập truyền đạt ý kiến của mình thật rõ ràng trong cuộc họp.",
    explanation: "はっきり = rõ ràng, rành mạch (うっかり = lơ đễnh, がっかり = thất vọng).",
  },
  {
    id: "v3-17",
    before: "今年の夏は雨が少なく、ダムの水が大幅に",
    after: "している。",
    options: ["減少", "増加", "拡大", "発展"],
    correctIndex: 0,
    translationVi: "Mùa hè năm nay ít mưa nên lượng nước hồ đập đang giảm sút mạnh.",
    explanation: "減少 (げんしょう) = giảm sút, trái nghĩa 増加.",
  },
  {
    id: "v3-18",
    before: "友達との約束を",
    after: "忘れてしまい、本当に申し訳なかった。",
    options: ["うっかり", "しっかり", "ゆっくり", "すっきり"],
    correctIndex: 0,
    translationVi: "Tôi lỡ đãng trí quên mất cuộc hẹn với bạn, thật sự rất xin lỗi.",
    explanation: "うっかり = lơ đễnh, vô ý quên mất.",
  },
  {
    id: "v3-19",
    before: "この地域の伝統的なお祭りは、毎年多くの観光客で",
    after: "。",
    options: ["にぎわう", "さわぐ", "あわてる", "おどろく"],
    correctIndex: 0,
    translationVi: "Lễ hội truyền thống vùng này hàng năm đều nhộn nhịp đông vui du khách.",
    explanation: "にぎわう = đông vui, nhộn nhịp (rất hay ra trong N3!).",
  },
  {
    id: "v3-20",
    before: "試験に合格したときは、努力が報われて本当に",
    after: "した。",
    options: ["ほっと", "どきっと", "いらいら", "わくわく"],
    correctIndex: 0,
    translationVi: "Khi thi đỗ, nỗ lực được đền đáp khiến tôi thực sự thở phào nhẹ nhõm.",
    explanation: "ほっとする = thở phào nhẹ nhõm.",
  },
  {
    id: "v3-21",
    before: "海外へ引っ越すことになったので、大きな家具は友達に",
    after: "ことにした。",
    options: ["譲る", "奪う", "雇う", "祈る"],
    correctIndex: 0,
    translationVi: "Vì sắp chuyển ra nước ngoài nên tôi quyết định nhượng lại đồ nội thất lớn cho bạn.",
    explanation: "譲る (ゆずる) = nhượng lại, nhường (nhường ghế trên tàu cũng dùng 席を譲る).",
  },
  {
    id: "v3-22",
    before: "引っ越しの荷物を段ボール箱に",
    after: "作業は思ったより大変だった。",
    options: ["詰める", "集める", "並べる", "重ねる"],
    correctIndex: 0,
    translationVi: "Công việc nhét/đóng gói đồ đạc chuyển nhà vào thùng carton vất vả hơn tôi tưởng.",
    explanation: "箱に詰める (つめる) = đóng gói, nhét đầy vào hộp/vali.",
  },

  // --- ĐỀ 03 (11 câu) ---
  {
    id: "v3-23",
    before: "パソコンのデータが消えないように、こまめに",
    after: "しておいたほうがいい。",
    options: ["保存", "保護", "保証", "保管"],
    correctIndex: 0,
    translationVi: "Để dữ liệu máy tính không bị mất, nên thường xuyên lưu (save) lại.",
    explanation: "データを保存する (ほぞんする) = lưu dữ liệu.",
  },
  {
    id: "v3-24",
    before: "長年の夢だった自分のカフェを開くことがついに",
    after: "した。",
    options: ["実現", "実行", "実施", "実用"],
    correctIndex: 0,
    translationVi: "Ước mơ mở quán cà phê riêng suốt nhiều năm cuối cùng đã trở thành hiện thực.",
    explanation: "夢が実現する (じつげんする) = ước mơ trở thành hiện thực.",
  },
  {
    id: "v3-25",
    before: "この小説は登場人物の心理が丁寧に描かれていて、とても",
    after: "深かった。",
    options: ["興味", "趣味", "意味", "風味"],
    correctIndex: 0,
    translationVi: "Cuốn tiểu thuyết này khắc họa tâm lý nhân vật tỉ mỉ nên cực kỳ lôi cuốn, thú vị.",
    explanation: "Cụm N3 kinh điển: 興味深い (きょうみぶかい) = đầy hứng thú, rất thú vị.",
  },
  {
    id: "v3-26",
    before: "風邪がまだ完全に治っていないので、無理をせず家で",
    after: "することにした。",
    options: ["休養", "栄養", "教養", "養成"],
    correctIndex: 0,
    translationVi: "Bệnh cảm vẫn chưa khỏi hẳn nên tôi quyết định không gắng sức mà nghỉ dưỡng ở nhà.",
    explanation: "休養 (きゅうよう) = nghỉ ngơi dưỡng sức.",
  },
  {
    id: "v3-27",
    before: "初めて会ったときの彼の",
    after: "はとても優しそうだった。",
    options: ["印象", "現象", "対象", "象徴"],
    correctIndex: 0,
    translationVi: "Ấn tượng lần đầu tiên gặp anh ấy là trông rất hiền lành.",
    explanation: "印象 (いんしょう) = ấn tượng.",
  },
  {
    id: "v3-28",
    before: "この問題については、次の会議でさらに詳しく",
    after: "しましょう。",
    options: ["議論", "結論", "理論", "世論"],
    correctIndex: 0,
    translationVi: "Về vấn đề này, chúng ta hãy thảo luận kỹ hơn ở cuộc họp tiếp theo.",
    explanation: "議論する (ぎろんする) = thảo luận, bàn luận.",
  },
  {
    id: "v3-29",
    before: "電車の中で急に気分が悪くなり、次の駅で",
    after: "ホームのベンチに座った。",
    options: ["降りて", "乗って", "渡って", "過ぎて"],
    correctIndex: 0,
    translationVi: "Trên tàu đột nhiên thấy khó chịu nên tôi đã xuống ở ga tiếp theo và ngồi lên ghế băng.",
    explanation: "駅で降りる = xuống tàu ở nhà ga.",
  },
  {
    id: "v3-30",
    before: "子供が寝ているので、音を立てないようにドアを",
    after: "閉めた。",
    options: ["そっと", "さっと", "じっと", "ずっと"],
    correctIndex: 0,
    translationVi: "Em bé đang ngủ nên tôi nhẹ nhàng khép cửa lại để không phát ra tiếng động.",
    explanation: "そっと = nhẹ nhàng, khẽ khàng (rất hay gặp trong JLPT N3!).",
  },
  {
    id: "v3-31",
    before: "申込書には必要事項をすべて",
    after: "の上、受付までご提出ください。",
    options: ["記入", "入力", "加入", "導入"],
    correctIndex: 0,
    translationVi: "Xin hãy điền đầy đủ các mục cần thiết vào đơn đăng ký rồi nộp tại quầy tiếp nhận.",
    explanation: "申込書に記入する (きにゅうする) = điền thông tin vào giấy/đơn.",
  },
  {
    id: "v3-32",
    before: "毎日少しずつ単語を覚えることで、語彙力が",
    after: "ついてきた。",
    options: ["着実に", "偶然に", "突然に", "極端に"],
    correctIndex: 0,
    translationVi: "Nhờ học thuộc từ vựng mỗi ngày một ít mà vốn từ của tôi đã vững chắc lên từng bước.",
    explanation: "着実に (ちゃくじつに) = vững chắc, từng bước một.",
  },
  {
    id: "v3-33",
    before: "図書館で借りた本の返却",
    after: "が明日までなので、忘れずに返そう。",
    options: ["期限", "期間", "時刻", "時期"],
    correctIndex: 0,
    translationVi: "Hạn chót trả sách mượn ở thư viện là hết ngày mai nên đừng quên trả.",
    explanation: "返却期限 (へんきゃくきげん) = hạn chót trả sách.",
  },
];

// =========================================================================
// 問題4: TỪ ĐỒNG NGHĨA (言い換え類義) — 15 CÂU (3 ĐỀ × 5 CÂU)
// =========================================================================
export const N3_VOCAB_MONDAI4_SYNONYM: N3VocabSynonymItem[] = [
  // --- ĐỀ 01 (5 câu) ---
  {
    id: "v4-1",
    before: "この説明書の内容は",
    target: "単純",
    after: "で分かりやすい。",
    options: ["簡単", "複雑", "丁寧", "正確"],
    correctIndex: 0,
    translationVi: "Nội dung tờ hướng dẫn này đơn giản và dễ hiểu.",
    explanation: "単純 (たんじゅん = đơn giản) đồng nghĩa sát nhất với 簡単 (かんたん).",
  },
  {
    id: "v4-2",
    before: "来月のスケジュールを",
    target: "変更",
    after: "することになった。",
    options: ["変える", "決める", "守る", "調べる"],
    correctIndex: 0,
    translationVi: "Lịch trình tháng sau đã được quyết định thay đổi.",
    explanation: "変更する (へんこうする) = 変える (thay đổi).",
  },
  {
    id: "v4-3",
    before: "仕事が終わってから、友達と",
    target: "食事",
    after: "をする予定だ。",
    options: ["ご飯を食べる", "買い物に行く", "運動をする", "散歩をする"],
    correctIndex: 0,
    translationVi: "Sau khi tan làm tôi dự định đi ăn cùng bạn.",
    explanation: "食事する = ご飯を食べる (ăn bữa ăn).",
  },
  {
    id: "v4-4",
    before: "彼はいつも",
    target: "にこにこ",
    after: "しながら話してくれる。",
    options: ["笑顔で", "怒って", "急いで", "黙って"],
    correctIndex: 0,
    translationVi: "Anh ấy lúc nào cũng vừa tủm tỉm cười vừa nói chuyện với tôi.",
    explanation: "にこにこ = cười tươi vui vẻ = 笑顔で.",
  },
  {
    id: "v4-5",
    before: "テストの結果を聞いて、とても",
    target: "がっかりした",
    after: "。",
    options: ["残念に思った", "安心した", "驚いた", "緊張した"],
    correctIndex: 0,
    translationVi: "Nghe kết quả bài kiểm tra tôi thấy rất thất vọng.",
    explanation: "がっかりする = thất vọng = 残念に思う.",
  },

  // --- ĐỀ 02 (5 câu) ---
  {
    id: "v4-6",
    before: "駅まで歩いて",
    target: "およそ",
    after: "15分かかります。",
    options: ["だいたい", "ちょうど", "めったに", "かならず"],
    correctIndex: 0,
    translationVi: "Đi bộ ra nhà ga mất khoảng 15 phút.",
    explanation: "およそ (ước chừng) = だいたい (khoảng chừng).",
  },
  {
    id: "v4-7",
    before: "会場に着いたら、まず受付で",
    target: "手続き",
    after: "を済ませてください。",
    options: ["申し込みなどの作業", "食事の準備", "会場の掃除", "荷物の発送"],
    correctIndex: 0,
    translationVi: "Khi đến hội trường, trước hết hãy làm xong thủ tục ở quầy tiếp nhận.",
    explanation: "手続き (てつづき) = các bước làm thủ tục đăng ký/giấy tờ.",
  },
  {
    id: "v4-8",
    before: "台風が近づいているので、",
    target: "ただちに",
    after: "安全な場所へ避難してください。",
    options: ["すぐに", "ゆっくり", "あとで", "たまに"],
    correctIndex: 0,
    translationVi: "Bão đang tiến gần nên xin hãy lập tức sơ tán tới nơi an toàn.",
    explanation: "ただちに (văn trang trọng) = すぐに (ngay lập tức).",
  },
  {
    id: "v4-9",
    before: "彼は約束の時間に",
    target: "めったに",
    after: "遅れない。",
    options: ["ほとんど", "いつも", "ときどき", "かならず"],
    correctIndex: 0,
    translationVi: "Anh ấy hầu như hiếm khi nào đi trễ giờ hẹn.",
    explanation: "めったに〜ない = ほとんど〜ない (hầu như không bao giờ).",
  },
  {
    id: "v4-10",
    before: "あの店の料理は量が",
    target: "たっぷり",
    after: "あって満足できる。",
    options: ["十分に", "少しだけ", "半分ほど", "あまり"],
    correctIndex: 0,
    translationVi: "Đồ ăn quán đó khẩu phần đầy đặn nên ăn rất thỏa mãn.",
    explanation: "たっぷり = 十分に (đầy đủ, dồi dào).",
  },

  // --- ĐỀ 03 (5 câu) ---
  {
    id: "v4-11",
    before: "この問題はとても",
    target: "重要",
    after: "なので、全員で話し合いましょう。",
    options: ["大切", "不要", "簡単", "危険"],
    correctIndex: 0,
    translationVi: "Vấn đề này rất quan trọng nên cả nhóm cùng thảo luận nhé.",
    explanation: "重要 (じゅうよう) = 大切 (quan trọng).",
  },
  {
    id: "v4-12",
    before: "彼はどんなに忙しくても、",
    target: "決して",
    after: "諦めない人だ。",
    options: ["絶対に", "たぶん", "ときどき", "すでに"],
    correctIndex: 0,
    translationVi: "Anh ấy dù bận đến đâu cũng là người tuyệt đối không bỏ cuộc.",
    explanation: "決して〜ない (けっして) = 絶対に〜ない (tuyệt đối không).",
  },
  {
    id: "v4-13",
    before: "会議の資料を全員に",
    target: "配布",
    after: "した。",
    options: ["配った", "集めた", "捨てた", "隠した"],
    correctIndex: 0,
    translationVi: "Tôi đã phân phát tài liệu cuộc họp cho toàn thể mọi người.",
    explanation: "配布する (はいふする) = 配る (くばる = phát tài liệu).",
  },
  {
    id: "v4-14",
    before: "引っ越しが終わって、部屋が",
    target: "すっきり",
    after: "片付いた。",
    options: ["きれいに", "めちゃくちゃに", "少しずつ", "うるさく"],
    correctIndex: 0,
    translationVi: "Chuyển nhà xong, căn phòng đã được dọn gọn gàng sạch sẽ.",
    explanation: "すっきり = gọn gàng, sảng khoái = きれいに.",
  },
  {
    id: "v4-15",
    before: "来週の出張の費用を",
    target: "計算",
    after: "している。",
    options: ["数えて調べて", "支払って", "借りて", "貯めて"],
    correctIndex: 0,
    translationVi: "Tôi đang tính toán chi phí cho chuyến công tác tuần sau.",
    explanation: "計算する = tính toán, cộng đếm chi phí.",
  },
];

// =========================================================================
// 問題5: CÁCH DÙNG TỪ TRONG CÂU (用法) — 15 CÂU (3 ĐỀ × 5 CÂU)
// =========================================================================
export const N3_VOCAB_MONDAI5_USAGE: N3VocabUsageItem[] = [
  // --- ĐỀ 01 (5 câu) ---
  {
    id: "v5-1",
    word: "預ける",
    reading: "あずける",
    options: [
      "駅のコインロッカーに重い荷物を預けて観光した。",
      "友達に借りた本を今日中に預けなければならない。",
      "先生にレポートの書き方を預けてもらった。",
      "明日の会議の時間をメールで預けました。",
    ],
    correctIndex: 0,
    explanation: "預ける = gửi giữ hộ đồ đạc hoặc tiền (ở tủ đồ, quầy lễ tân, ngân hàng). Câu 2 phải dùng 返す, câu 3 dùng 教える, câu 4 dùng 知らせる.",
  },
  {
    id: "v5-2",
    word: "断る",
    reading: "ことわる",
    options: [
      "はさみを使って厚い紙を半分に断った。",
      "先約があったので、友達からの食事の誘いを断った。",
      "部屋の電気が明るすぎるので、スイッチを断った。",
      "雨が強くなったので、歩くスピードを断った。",
    ],
    correctIndex: 1,
    explanation: "断る = từ chối lời mời/yêu cầu (誘いを断る). Cắt giấy dùng 切る, tắt điện dùng 消す.",
  },
  {
    id: "v5-3",
    word: "偶然",
    reading: "ぐうぜん",
    options: [
      "来週の日曜日に友達と偶然会う約束をした。",
      "駅前を歩いていたら、高校時代の先生に偶然会った。",
      "毎日朝6時に偶然起きるようにしている。",
      "テストのために偶然たくさん勉強した。",
    ],
    correctIndex: 1,
    explanation: "偶然 (ngẫu nhiên, tình cờ) KHÔNG đi với việc có chủ đích hay hẹn trước!",
  },
  {
    id: "v5-4",
    word: "せっかく",
    reading: "せっかく",
    options: [
      "せっかく作った料理を、うっかり床に落としてしまった。",
      "昨日、せっかく風邪を引いて会社を休んだ。",
      "雨がせっかく降ってきたので、傘を買った。",
      "電車がせっかく遅れて、会議に間に合わなかった。",
    ],
    correctIndex: 0,
    explanation: "せっかく = mất công/khó khăn lắm mới có dịp làm điều tích cực (thường đi với のに tiếc nuối hoặc だから hãy tận hưởng). Không đi với việc xấu như bị cảm, mưa, tàu trễ.",
  },
  {
    id: "v5-5",
    word: "集中",
    reading: "しゅうちゅう",
    options: [
      "図書館は静かなので、試験勉強によく集中できる。",
      "公園にたくさんの落ち葉を集中して掃除した。",
      "切手を世界各国から集中するのが趣味です。",
      "荷物を一つの箱に集中して送りました。",
    ],
    correctIndex: 0,
    explanation: "集中する = tập trung tinh thần vào việc gì (勉強に集中する). Gom đồ vật/sưu tầm dùng 集める.",
  },

  // --- ĐỀ 02 (5 câu) ---
  {
    id: "v5-6",
    word: "節約",
    reading: "せつやく",
    options: [
      "電気代を節約するために、使わない部屋の明かりを消している。",
      "友達と来週映画を見る節約をした。",
      "時間が足りないので、テストの問題を節約した。",
      "風邪を早く治すために、たくさん睡眠を節約した。",
    ],
    correctIndex: 0,
    explanation: "節約 (tiết kiệm tiền/điện/nước/thời gian). Hẹn bạn là 約束!",
  },
  {
    id: "v5-7",
    word: "確か",
    reading: "たしか",
    options: [
      "明日の会議は確か10時からだったと思います。",
      "彼は背が確か高くて、スポーツも得意だ。",
      "このケーキは確か甘くておいしいですね。",
      "毎日確か6時に起きて散歩します。",
    ],
    correctIndex: 0,
    explanation: "Phó từ 確か = 'nếu tôi nhớ không nhầm thì...' (luôn đi với đuôi suy đoán/nhớ lại như 〜と思います / 〜だったはずです).",
  },
  {
    id: "v5-8",
    word: "発揮",
    reading: "はっき",
    options: [
      "本番の試合では、これまで練習してきた実力を十分に発揮できた。",
      "新しい商品の名前をホームページで発揮した。",
      "部屋の換気が悪いので、窓を開けて空気を発揮した。",
      "風邪をひいて高い熱を発揮してしまった。",
    ],
    correctIndex: 0,
    explanation: "Cụm chuẩn N3: 実力・能力を発揮する (はっきする) = phát huy thực lực/năng lực.",
  },
  {
    id: "v5-9",
    word: "さっぱり",
    reading: "さっぱり",
    options: [
      "シャワーを浴びて汗を流したら、気分がさっぱりした。",
      "この鞄はとてもさっぱりしていて重い荷物が入る。",
      "駅のホームは人が多くてさっぱりしている。",
      "冬になって気温がさっぱり高くなった。",
    ],
    correctIndex: 0,
    explanation: "さっぱりする = cảm thấy sảng khoái, sạch sẽ nhẹ nhõm (hoặc đi phủ định さっぱり分からない = hoàn toàn không hiểu).",
  },
  {
    id: "v5-10",
    word: "身につく",
    reading: "みにつく",
    options: [
      "毎日声に出して練習すれば、自然な発音が身につく。",
      "雨の中を歩いたので、靴に泥が身についた。",
      "冬は寒いので、厚いコートを身についた。",
      "新しい時計を腕に身につきました。",
    ],
    correctIndex: 0,
    explanation: "身につく (tự động từ) = kiến thức/kỹ năng/thói quen thấm vào người, nắm vững được (mặc đồ lên người là 身につける).",
  },

  // --- ĐỀ 03 (5 câu) ---
  {
    id: "v5-11",
    word: "遠慮",
    reading: "えんりょ",
    options: [
      "お菓子がたくさんありますから、どうぞ遠慮しないで食べてください。",
      "明日の試験が心配で、夜も遠慮して眠れない。",
      "友達に親切にされて、とても遠慮した。",
      "高い山に登って、遠くの景色を遠慮した。",
    ],
    correctIndex: 0,
    explanation: "遠慮する (ngại ngùng, khách sáo) → 遠慮しないでください = xin đừng khách sáo!",
  },
  {
    id: "v5-12",
    word: "解決",
    reading: "かいけつ",
    options: [
      "みんなで知恵を出し合って、やっと難しい問題を解決した。",
      "靴のひもがきつく結ばれていて、なかなか解決できない。",
      "テストの計算問題を5分で解決した。",
      "氷が温かくなって水に解決した。",
    ],
    correctIndex: 0,
    explanation: "解決する = giải quyết rắc rối/vấn đề xã hội, công việc. Gỡ dây hay giải bài toán dùng 解く (とく), tan băng dùng 溶ける.",
  },
  {
    id: "v5-13",
    word: "わざわざ",
    reading: "わざわざ",
    options: [
      "お忙しいところ、わざわざお越しいただきありがとうございます。",
      "昨日、わざわざ財布を電車の中に忘れてしまった。",
      "急に雨がわざわざ降ってきて濡れてしまった。",
      "道で転んで、わざわざ足を怪我した。",
    ],
    correctIndex: 0,
    explanation: "わざわざ = cất công làm một việc có chủ ý (thường đi kèm cảm ơn hoặc ngạc nhiên); KHÔNG dùng cho tai nạn/quên đồ vô ý.",
  },
  {
    id: "v5-14",
    word: "応用",
    reading: "おうよう",
    options: [
      "基本のレシピを応用して、オリジナルの料理を作った。",
      "新しいアルバイトの募集に応用した。",
      "友達の誕生日にプレゼントを応用した。",
      "駅から歩いて5分のマンションに応用した。",
    ],
    correctIndex: 0,
    explanation: "応用する (おうよう) = ứng dụng kiến thức cơ bản vào thực tế. Ứng tuyển việc là 応募!",
  },
  {
    id: "v5-15",
    word: "めったに",
    reading: "めったに",
    options: [
      "この地域は暖かいので、冬でもめったに雪が降らない。",
      "私はコーヒーが好きなので、めったに毎日飲んでいる。",
      "来週めったに大阪へ出張する予定です。",
      "テストの点数がめったに良くて嬉しかった。",
    ],
    correctIndex: 0,
    explanation: "めったに luôn là phó từ hô ứng BẮT BUỘC đi với phủ định (〜ない) = hiếm khi nào.",
  },
];
