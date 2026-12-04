import { GROUP_1_RAW, GROUP_2_RAW, GROUP_3_RAW, RawVerbRow } from "./conjugationVerbsRaw";

export type VerbFormKey =
  | "dict"
  | "masu"
  | "nai"
  | "ta"
  | "te"
  | "potential"
  | "volitional"
  | "imperative"
  | "prohibitive"
  | "conditional"
  | "passive"
  | "causative"
  | "causativePassive";

export interface VerbFormAnswer {
  kana: string;
  kanji: string;
  accepted?: string[]; // optional alternate valid forms (e.g. shortened causative-passive)
}

export interface VerbEntry {
  id: string;
  dict: string;
  kana: string;
  meaning: string;
  group: "I" | "II" | "III";
  endingHint?: string;
  forms: Record<VerbFormKey, VerbFormAnswer>;
}

export interface VerbFormPattern {
  pattern: string;
  meaning: string;
  exampleJp: string;
  exampleVi: string;
}

export interface VerbFormGuide {
  order: string;
  label: string;
  jpName: string;
  desc: string;
  usage: string;
  rules: {
    group1: string[];
    group2: string;
    group3: string;
  };
  history: string;
  patterns: VerbFormPattern[];
  note?: string;
}

export const CONJUGATION_HISTORY_INTRO =
  "Hệ thống 11 thể hiện đại là sự tái cấu trúc từ 6 gốc biến hình (活用形) cổ đại kết hợp các trợ động từ (助動詞) theo Ngữ pháp Quốc ngữ học Nhật Bản (国文法 - Kokubunpō) để giảng dạy từ giữa thế kỷ 20.";

export const FORM_GUIDES: Record<VerbFormKey, VerbFormGuide> = {
  dict: {
    order: "1",
    label: "Thể Từ điển",
    jpName: "辞書形 (Jishokei)",
    desc: "Dạng nguyên mẫu thân mật (hiện tại / tương lai)",
    usage:
      "Dạng nguyên mẫu của động từ, dùng trong giao tiếp thân mật (hiện tại / tương lai) và trước các mẫu ngữ pháp như ～ことができる, ～つもりだ, ～前に.",
    rules: {
      group1: [
        "Đuôi nằm ở hàng う (VD: 書く - kaku, 飲む - nomu, 買う - kau). Từ thể ます: bỏ ます, chuyển âm hàng い → hàng う (書きます → 書く).",
      ],
      group2: "Đuôi là ～る (VD: 食べる - taberu, 見る - miru). Từ thể ます: bỏ ます + る.",
      group3: "する (します → する) | 来る・くる (きます → くる).",
    },
    history:
      "Bắt nguồn từ Thể Chung chỉ (終止形 - Shūshikei) và Thể Liên thể (連体形 - Rentaikei) trong tiếng Nhật cổ (thời Nara–Heian). Đến thời Muromachi (thế kỷ 14–16), Thể Liên thể lấn át và hợp nhất hoàn toàn với Thể Chung chỉ, tạo thành đuôi hàng う như ngày nay. Tên gọi 'Thể Từ điển' là thuật ngữ sư phạm hiện đại vì từ điển dùng dạng này làm mục từ gốc.",
    patterns: [
      {
        pattern: "～ことができる",
        meaning: "Có thể làm gì",
        exampleJp: "日本語を話すことができます。",
        exampleVi: "Tôi có thể nói tiếng Nhật.",
      },
      {
        pattern: "～前に",
        meaning: "Trước khi làm gì",
        exampleJp: "寝る前に歯を磨きます。",
        exampleVi: "Tôi đánh răng trước khi ngủ.",
      },
      {
        pattern: "～つもりだ",
        meaning: "Dự định sẽ làm gì",
        exampleJp: "来年、日本へ行くつもりです。",
        exampleVi: "Năm sau tôi định đi Nhật.",
      },
    ],
    note: "Khi đứng cuối câu trong giao tiếp thân mật, thể này mang nghĩa hiện tại (thói quen/sự thật) hoặc tương lai (ý định chắc chắn), không mang nghĩa đang diễn ra. Khi luyện tập bên dưới, hệ thống sẽ cho đề ở Thể ます để bạn chuyển ngược về Thể Từ điển.",
  },
  masu: {
    order: "2",
    label: "Thể ます",
    jpName: "ます形 (Masukei)",
    desc: "Lịch sự dùng trong giao tiếp hằng ngày",
    usage:
      "Dùng trong giao tiếp lịch sự hằng ngày và làm gốc ghép các mẫu như ～たい, ～ながら, ～やすい / ～にくい.",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng い + ます (VD: 書く → 書きます, 飲む → 飲みます, 買う → 買います).",
      ],
      group2: "Bỏ る + ます (VD: 食べる → 食べます, 見る → 見ます).",
      group3: "する → します | 来る (くる) → 来ます (きます).",
    },
    history:
      "Cấu tạo từ Gốc Liên dụng (連用形 - Ren'yōkei, hàng い) kết hợp trợ động từ lịch sự ます (masu). Trợ động từ này tiến hóa từ động từ cổ まゐらす (mairasu — 'dâng lên, kính trình'). Qua quá trình ngữ pháp hóa thời Edo (thế kỷ 17–19), mairasu rút gọn thành marasu → massu → masu, trở thành hậu tố lịch sự đối thoại (丁寧語).",
    patterns: [
      {
        pattern: "～ましょう / ～ましょうか",
        meaning: "Cùng làm nhé / Để tôi làm giúp nhé",
        exampleJp: "一緒に昼ごはんを食べましょう。",
        exampleVi: "Cùng ăn trưa nhé.",
      },
      {
        pattern: "V(bỏ ます) + たいです",
        meaning: "Muốn làm gì",
        exampleJp: "水を飲みたいです。",
        exampleVi: "Tôi muốn uống nước.",
      },
      {
        pattern: "V(bỏ ます) + ながら",
        meaning: "Vừa làm A vừa làm B",
        exampleJp: "音楽を聞きながら勉強します。",
        exampleVi: "Tôi vừa nghe nhạc vừa học bài.",
      },
    ],
    note: "Gốc bỏ ます (Masu-stem / 連用形) rất quan trọng vì nó còn hoạt động như một danh từ độc lập (VD: 休み yasumi — kỳ nghỉ, 話 hanashi — câu chuyện).",
  },
  nai: {
    order: "3",
    label: "Thể ない",
    jpName: "ない形 (Naikei)",
    desc: "Phủ định ngắn thông thường",
    usage:
      "Dùng để phủ định ở dạng thông thường (thân mật) và cấu tạo nhiều mẫu câu quan trọng (～ないでください, ～なければならない).",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng あ + ない (VD: 書く → 書かない, 飲む → 飲まない).",
        "Đặc biệt: Đuôi う chuyển thành わ + ない (VD: 買う → 買わない, 会う → 会わない).",
      ],
      group2: "Bỏ る + ない (VD: 食べる → 食べない, 見る → 見ない).",
      group3: "する → しない | 来る (くる) → 来ない (こない).",
    },
    history:
      "Cấu tạo từ Gốc Vị nhiên (未然形 - Mizenkei, hàng あ — trạng thái 'chưa xảy ra') + tính từ phủ định ない. Trong tiếng Nhật cổ vùng Kyoto/Kansai, dạng phủ định chuẩn là ず (zu) / ぬ (nu), còn vùng phương ngữ phía Đông (Kanto/Edo) dùng なふ (nafu) rồi biến âm thành ない. Khi Edo trở thành trung tâm chính trị thời Tokugawa, ない trở thành chuẩn toàn quốc. Riêng đuôi う → わ là do âm cổ hàng ワ (wa-wi-wu-we-wo): chữ 買う xưa đọc là 'kafu/kawu', nên khi lùi về hàng あ vẫn giữ phụ âm /w/ thành 買わない.",
    patterns: [
      {
        pattern: "～ないでください",
        meaning: "Xin đừng làm gì",
        exampleJp: "ここで写真を撮らないでください。",
        exampleVi: "Xin đừng chụp ảnh ở đây.",
      },
      {
        pattern: "～なければなりません",
        meaning: "Phải làm gì",
        exampleJp: "薬を飲まなければなりません。",
        exampleVi: "Tôi phải uống thuốc.",
      },
      {
        pattern: "～なくてもいいです",
        meaning: "Không cần làm cũng được",
        exampleJp: "明日は来なくてもいいです。",
        exampleVi: "Ngày mai không cần đến cũng được.",
      },
    ],
    note: "Động từ ある (có — dùng cho vật vô tri) không có dạng あらない, mà được thay thế hoàn toàn bằng tính từ ない (không có).",
  },
  ta: {
    order: "4",
    label: "Thể た",
    jpName: "た形 (Takei)",
    desc: "Quá khứ ngắn thông thường",
    usage:
      "Diễn tả hành động đã xảy ra ở dạng thông thường (thân mật), hoặc dùng trong các mẫu ～たことがある (đã từng), ～たほうがいい (nên), ～たり～たり.",
    rules: {
      group1: [
        "Đuôi う, つ, る → った (買う → 買った, 待つ → 待った, 作る → 作った).",
        "Đuôi む, ぶ, ぬ → んだ (飲む → 飲んだ, 遊ぶ → 遊んだ, 死ぬ → 死んだ).",
        "Đuôi く → いた (書く → 書いた) • Ngoại lệ: 行く → 行った.",
        "Đuôi ぐ → いだ (泳ぐ → 泳いだ).",
        "Đuôi す → した (話す → 話した).",
      ],
      group2: "Bỏ る + た (VD: 食べる → 食べた, 見る → 見た).",
      group3: "する → した | 来る (くる) → 来た (きた).",
    },
    history:
      "Bắt nguồn từ Gốc Liên dụng + trợ động từ hoàn thành cổ たり (tari, vốn rút gọn từ てあり te ari — 'đã làm và trạng thái đó vẫn còn'). Về sau たり rụng đuôi り thành た. Hiện tượng biến âm ở Nhóm 1 (kaku → kaita, nomu → nonda) gọi là Âm tiện (音便 - Onbin), hình thành mạnh vào thời Heian (thế kỷ 9–12) giúp phát âm lướt nhanh, mượt hơn thay vì đọc cứng nhắc như kakita.",
    patterns: [
      {
        pattern: "～たことがあります",
        meaning: "Đã từng làm gì",
        exampleJp: "富士山に登ったことがあります。",
        exampleVi: "Tôi đã từng leo núi Phú Sĩ.",
      },
      {
        pattern: "～たり、～たりします",
        meaning: "Lúc thì làm A, lúc thì làm B",
        exampleJp: "日曜日は本を読んだり、映画を見たりします。",
        exampleVi: "Chủ nhật tôi lúc thì đọc sách, lúc thì xem phim.",
      },
      {
        pattern: "～たほうがいいです",
        meaning: "Nên làm gì",
        exampleJp: "早く寝たほうがいいですよ。",
        exampleVi: "Bạn nên đi ngủ sớm đi.",
      },
    ],
    note: "Trong mệnh đề phụ, thể た biểu thị sự hoàn tất của hành động chứ không nhất thiết là quá khứ (VD: 駅に着いたら、電話してください — 'Khi nào tới ga [hoàn tất việc tới] thì gọi điện cho tôi nhé', hành động vẫn ở tương lai).",
  },
  te: {
    order: "5",
    label: "Thể て",
    jpName: "て形 (Tekei)",
    desc: "Nối hành động, yêu cầu, xin phép, tiếp diễn",
    usage:
      "Dùng để nối nhiều hành động liên tiếp, nhờ vả (～てください), xin phép (～てもいいですか) hoặc diễn tả trạng thái đang tiếp diễn (～ている).",
    rules: {
      group1: [
        "Chia giống hệt Thể た, chỉ thay た → て và だ → で:",
        "う, つ, る → って (買う → 買って) | む, ぶ, ぬ → んで (飲む → 飲んで).",
        "く → いて (書く → 書いて) • Ngoại lệ: 行く → 行って.",
        "ぐ → いで (泳ぐ → 泳いで) | す → して (話す → 話して).",
      ],
      group2: "Bỏ る + て (VD: 食べる → 食べて, 見る → 見て).",
      group3: "する → して | 来る (くる) → 来て (きて).",
    },
    history:
      "Xuất phát từ Gốc Liên dụng (連用形) + trợ từ nối cổ て (te — vốn là gốc liên dụng của trợ động từ hoàn thành つ tsu). Do cùng đứng ngay sau Gốc Liên dụng nên Thể て chịu chung toàn bộ quy luật biến âm Âm tiện (音便 - Onbin) giống hệt Thể た.",
    patterns: [
      {
        pattern: "～てください",
        meaning: "Hãy / Xin vui lòng làm gì",
        exampleJp: "ちょっと待ってください。",
        exampleVi: "Xin hãy đợi một chút.",
      },
      {
        pattern: "～ています",
        meaning: "Đang làm gì / Trạng thái kết quả",
        exampleJp: "今、雨が降っています。",
        exampleVi: "Bây giờ trời đang mưa. (Hoặc: 結婚しています — Đã/đang kết hôn.)",
      },
      {
        pattern: "～てもいいですか",
        meaning: "Tôi làm gì có được không?",
        exampleJp: "窓を開けてもいいですか。",
        exampleVi: "Tôi mở cửa sổ được không?",
      },
    ],
    note: "Không nhầm sắc thái giữa ～てはいけません (Cấm làm — mang tính quy định, luật lệ) và ～ないでください (Xin đừng làm — mang tính nhờ vả, yêu cầu nhẹ nhàng).",
  },
  potential: {
    order: "6",
    label: "Thể Khả năng",
    jpName: "可能形 (Kanoukei)",
    desc: "Có thể làm việc gì đó",
    usage:
      "Diễn tả năng lực hoặc khả năng có thể làm việc gì đó. Khi chia sang thể này, tất cả động từ đều hoạt động như động từ Nhóm 2.",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng え + る (VD: 書く → 書ける, 飲む → 飲める, 買う → 買える).",
      ],
      group2: "Bỏ る + られる (VD: 食べる → 食べられる, 見る → 見られる).",
      group3: "する → できる | 来る (くる) → 来られる (こられる).",
    },
    history:
      "Trong tiếng Nhật cổ đại không có thể khả năng riêng biệt mà dùng chung với Thể Bị động (る/られる — nghĩa 'tự nhiên mà làm được'). Đến thời Muromachi–Edo, để tránh nhầm giữa 'bị viết' và 'viết được', động từ Nhóm 1 rút gọn âm tiết: kak-areru → kakeru (biến thành Nhóm 2). Động từ Nhóm 2 (như taberareru) không rút gọn theo quy luật ngữ âm truyền thống nên vẫn giữ đuôi られる.",
    patterns: [
      {
        pattern: "N が + V(可能形)",
        meaning: "Có thể làm gì (đổi trợ từ を → が)",
        exampleJp: "私は漢字が書けます。",
        exampleVi: "Tôi có thể viết chữ Hán.",
      },
      {
        pattern: "～ようになりました",
        meaning: "Trở nên có thể làm gì",
        exampleJp: "自転車に乗れるようになりました。",
        exampleVi: "Tôi đã có thể đi xe đạp rồi.",
      },
    ],
    note: "Hiện tượng ら抜き言葉 (Ra-nuki kotoba — lược bỏ ら ở Nhóm 2 thành 食べれる / 見れる) rất phổ biến trong văn nói để phân biệt với Thể Bị động, nhưng trong văn viết trang trọng, công sở và kỳ thi JLPT vẫn bắt buộc dùng dạng chuẩn ～られる.",
  },
  volitional: {
    order: "7",
    label: "Thể Ý chí",
    jpName: "意向形 (Ikoukei)",
    desc: "Rủ rê thân mật / dự định bản thân",
    usage:
      "Dùng để rủ rê thân mật ('cùng làm nhé') hoặc bày tỏ ý định bản thân (～ようと思う / ～ようと思っている). Đây là dạng ngắn của thể ～ましょう.",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng お + う (VD: 書く → 書こう, 飲む → 飲もう, 買う → 買おう).",
      ],
      group2: "Bỏ る + よう (VD: 食べる → 食べよう, 見る → 見よう).",
      group3: "する → しよう | 来る (くる) → 来よう (こよう).",
    },
    history:
      "Bắt nguồn từ Gốc Vị nhiên (未然形, hàng あ) + trợ động từ suy đoán/ý chí cổ む (mu). Qua biến đổi ngữ âm thời trung đại, đuôi -amu biến thành -au rồi thành trường âm hàng お: kakamu → kakau → kakō. Vì thế chữ viết hiện đại quy ước chuyển đuôi sang hàng お + う (書こう) để biểu thị trường âm này.",
    patterns: [
      {
        pattern: "～と思っています",
        meaning: "Đang dự định sẽ làm gì (đã lên kế hoạch)",
        exampleJp: "週末は家でゆっくり休もうと思っています。",
        exampleVi: "Cuối tuần tôi định sẽ nghỉ ngơi thư giãn ở nhà.",
      },
      {
        pattern: "V(意向形)？ (lên giọng)",
        meaning: "Rủ rê thân mật với bạn bè",
        exampleJp: "一緒に行こう？",
        exampleVi: "Cùng đi không?",
      },
    ],
    note: "～ようと思う thể hiện ý định vừa mới nảy ra ngay lúc nói; nếu ý định đã được lên kế hoạch từ trước và kéo dài tới hiện tại, bắt buộc dùng ～ようと思っている.",
  },
  imperative: {
    order: "8",
    label: "Thể Mệnh lệnh",
    jpName: "命令形 (Meireikei)",
    desc: "Ra lệnh trực tiếp, dứt khoát",
    usage:
      "Dùng để ra lệnh trực tiếp, dứt khoát (thường gặp trong tình huống khẩn cấp, cổ vũ thể thao, biển báo giao thông hoặc trích dẫn nội quy).",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng え (VD: 書く → 書け, 飲む → 飲め, 買う → 買え, 行く → 行け).",
      ],
      group2: "Bỏ る + ろ (VD: 食べる → 食べろ, 見る → 見ろ; văn viết cổ dùng よ).",
      group3: "する → しろ (văn viết: せよ) | 来る (くる) → 来い (こい).",
    },
    history:
      "Là một trong 6 gốc biến hình nguyên thủy (命令形) tồn tại từ tiếng Nhật cổ đại (thế kỷ thứ 8) mà không cần gắn trợ động từ. Ở Nhóm 1, đuôi động từ tự biến sang hàng え; ở Nhóm 2, người ta gắn thêm hậu tố cảm thán cổ よ (yo — văn viết) hoặc ろ (ro — khẩu ngữ vùng phía Đông/Edo).",
    patterns: [
      {
        pattern: "Cổ vũ thể thao",
        meaning: "Động viên mạnh mẽ, khích lệ",
        exampleJp: "頑張れ！走れ！",
        exampleVi: "Cố lên! Chạy đi!",
      },
      {
        pattern: "Biển báo giao thông",
        meaning: "Hiệu lệnh ngắn gọn, bắt buộc",
        exampleJp: "止まれ。",
        exampleVi: "Dừng lại.",
      },
      {
        pattern: "「～V(命令形)」と言いました",
        meaning: "Trích dẫn lời ra lệnh gián tiếp",
        exampleJp: "先生は「もっと勉強しろ」と言いました。",
        exampleVi: "Thầy giáo đã bảo là 'Hãy học chăm chỉ hơn nữa đi'.",
      },
    ],
    note: "Trong giao tiếp thường ngày, nam giới lớn tuổi hoặc cấp trên đôi khi dùng với người dưới thân thiết, nhưng tuyệt đối tránh dùng với người lạ, đồng nghiệp ngang hàng hay cấp trên vì sắc thái rất thô lỗ, áp đặt.",
  },
  prohibitive: {
    order: "9",
    label: "Thể Cấm chỉ",
    jpName: "禁止形 (Kinshikei)",
    desc: "Cấm đoán trực tiếp ('Không được làm!')",
    usage:
      "Dùng để ra lệnh cấm đoán trực tiếp ('không được làm...'), sắc thái rất mạnh — hay xuất hiện trên biển cảnh báo hoặc trích dẫn quy tắc.",
    rules: {
      group1: ["Lấy Thể Từ điển + な (VD: 書くな, 飲むな, 買うな, 行くな)."],
      group2: "Lấy Thể Từ điển + な (VD: 食べるな, 見るな).",
      group3: "する → するな | 来る (くる) → 来るな (くるな).",
    },
    history:
      "Cấu tạo từ Thể Chung chỉ (Thể Từ điển) kết hợp trực tiếp với trợ từ cuối câu mang nghĩa cấm đoán な (na) có từ thời cổ đại — vốn bắt nguồn từ cấu trúc phó từ phủ định cổ 'na ... so'.",
    patterns: [
      {
        pattern: "Biển cảnh báo nguy hiểm",
        meaning: "Cấm trực tiếp tại nơi công cộng",
        exampleJp: "入るな。触るな。",
        exampleVi: "Cấm vào. Cấm sờ vào.",
      },
      {
        pattern: "Khẩu ngữ khuyên ngăn thân mật",
        meaning: "Đừng... (dùng giữa bạn bè thân)",
        exampleJp: "心配するな。諦めるな。",
        exampleVi: "Đừng lo lắng. Đừng bỏ cuộc.",
      },
    ],
    note: "Cần phân biệt kỹ ngữ điệu chữ な sau Thể Từ điển: xuống giọng dứt khoát (食べるな！) = Cấm ăn! (Thể Cấm chỉ); kéo dài cảm thán (よく食べるなぁ) = Ăn khỏe thật đấy nhỉ! (Trợ từ cảm thán).",
  },
  conditional: {
    order: "10",
    label: "Thể Điều kiện (ば)",
    jpName: "条件形 / ば形 (Joukenkei)",
    desc: "Điều kiện giả định ('Nếu... thì...')",
    usage: "Diễn tả điều kiện giả định ('Nếu làm V thì...'), đưa ra lời khuyên hoặc quy luật tất yếu.",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng え + ば (VD: 書く → 書けば, 飲む → 飲めば, 買う → 買えば).",
      ],
      group2: "Bỏ る + れば (VD: 食べる → 食べれば, 見る → 見れば).",
      group3: "する → すれば | 来る (くる) → 来れば (くれば).",
    },
    history:
      "Bắt nguồn từ Gốc Dĩ nhiên (已然形 - Izenkei, hàng え — diễn tả sự việc 'đã diễn ra rồi') + trợ từ nối ば (ba). Trong tiếng Nhật cổ, Izenkei + ba vốn mang nghĩa 'Bởi vì / Khi mà...' (điều kiện xác định). Sang thời Muromachi, nó dịch chuyển nghĩa và thay thế hoàn toàn chức năng giả định ('Nếu... thì...') của cấu trúc cổ Mizenkei + ba (hàng あ + ば).",
    patterns: [
      {
        pattern: "～ばいいですか",
        meaning: "Tôi nên làm gì thì được ạ?",
        exampleJp: "どこへ行けばいいですか。",
        exampleVi: "Tôi nên đi đâu thì được ạ?",
      },
      {
        pattern: "～ば～ほど",
        meaning: "Càng... càng...",
        exampleJp: "日本語は勉強すればするほど面白いです。",
        exampleVi: "Tiếng Nhật càng học càng thấy thú vị.",
      },
    ],
    note: "Vế sau của ～ば không dùng từ biểu thị ý chí/mệnh lệnh/rủ rê (～たい, ～つもり, ～てください) trừ khi vế trước là động từ trạng thái (ある, いる, 分かる), tính từ hoặc khác chủ ngữ. VD sai: 東京へ行けば見たいです → Đúng: 東京へ行ったら、スカイツリーを見たいです.",
  },
  passive: {
    order: "11a",
    label: "Thể Bị động",
    jpName: "受身形 (Ukemikei)",
    desc: "Bị / Được làm gì",
    usage:
      "Diễn tả việc chịu tác động từ người/vật khác ('bị mắng, bị giẫm chân, được khen') hoặc công trình/tác phẩm được tạo ra (～によって).",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng あ + れる (VD: 書く → 書かれる, 飲む → 飲まれる).",
        "Đặc biệt: Đuôi う → わ + れる (VD: 買う → 買われる).",
      ],
      group2: "Bỏ る + られる (VD: 食べる → 食べられる, 見る → 見られる).",
      group3: "する → される | 来る (くる) → 来られる (こられる).",
    },
    history:
      "Xuất phát từ Gốc Vị nhiên (未然形, hàng あ) + trợ động từ cổ る (ru) / らる (raru), sau biến đổi thành れる / られる. Trong tiếng Nhật cổ, ru/raru gánh chung 4 sắc thái cùng một gốc: Tự nhiên xảy ra (自発), Bị động (受身), Khả năng (可能) và Tôn kính (尊敬).",
    patterns: [
      {
        pattern: "A は B に V(受身形)",
        meaning: "Bị động trực tiếp (A bị/được B làm gì)",
        exampleJp: "私は母に叱られました。",
        exampleVi: "Tôi bị mẹ mắng.",
      },
      {
        pattern: "Bị động gián tiếp (phiền toái)",
        meaning: "Chịu ảnh hưởng bất lợi từ sự việc khác",
        exampleJp: "雨に降られて、服が濡れました。",
        exampleVi: "Tôi bị dính mưa nên quần áo ướt hết.",
      },
    ],
    note: "Khác tiếng Việt hay tiếng Anh, tiếng Nhật truyền thống hạn chế dùng thể bị động với chủ ngữ là vật vô tri (trừ văn dịch, báo chí hoặc khoa học); luôn ưu tiên đặt con người làm chủ ngữ chịu tác động.",
  },
  causative: {
    order: "11b",
    label: "Thể Sai khiến",
    jpName: "使役形 (Shiekikei)",
    desc: "Bắt / Cho phép ai làm gì",
    usage:
      "Diễn tả việc bắt buộc hoặc cho phép ai đó làm việc gì, đồng thời dùng trong mẫu xin phép lịch sự ～させてください.",
    rules: {
      group1: [
        "Chuyển âm cuối hàng う → hàng あ + せる (VD: 書く → 書かせる, 飲む → 飲ませる).",
        "Đặc biệt: Đuôi う → わ + せる (VD: 買う → 買わせる).",
      ],
      group2: "Bỏ る + させる (VD: 食べる → 食べさせる, 見る → 見させる).",
      group3: "する → させる | 来る (くる) → 来させる (こさせる).",
    },
    history:
      "Xuất phát từ Gốc Vị nhiên (未然形, hàng あ) kết hợp trợ động từ cổ す (su) / さす (sasu), về sau biến đổi thành せる (seru) / させる (saseru). Tùy ngữ cảnh và địa vị người nói, cùng một dạng sai khiến mang sắc thái bắt buộc hoặc cho phép.",
    patterns: [
      {
        pattern: "Sai khiến bắt buộc",
        meaning: "Bắt ai đó phải làm việc gì",
        exampleJp: "部長は私に出張させました。",
        exampleVi: "Trưởng phòng bắt tôi đi công tác.",
      },
      {
        pattern: "～させてください",
        meaning: "Xin phép cho tôi được làm gì",
        exampleJp: "ちょっと休ませてください。",
        exampleVi: "Hãy cho phép tôi nghỉ ngơi một chút.",
      },
    ],
    note: "Khi là ngoại động từ (đã có を), người thực hiện hành động dùng trợ từ に; khi là nội động từ, dùng を (bắt buộc) hoặc に (cho phép).",
  },
  causativePassive: {
    order: "11c",
    label: "Sai khiến–Bị động",
    jpName: "使役受身形",
    desc: "Bị bắt phải làm gì (miễn cưỡng)",
    usage:
      "Dạng kết hợp giữa Sai khiến và Bị động: diễn tả người nói bị ai đó (bố mẹ, sếp, thầy cô) bắt phải làm việc gì một cách miễn cưỡng.",
    rules: {
      group1: [
        "Hàng あ + せられる (thường rút gọn thành Hàng あ + される: 書く → 書かされる, 飲む → 飲まされる, 買う → 買わされる).",
        "Ngoại lệ đuôi す: KHÔNG rút gọn, giữ nguyên させられる (話す → 話させられる).",
      ],
      group2: "Bỏ る + させられる (VD: 食べる → 食べさせられる, 見る → 見させられる).",
      group3: "する → させられる | 来る (くる) → 来させられる (こさせられる).",
    },
    history:
      "Là sự ghép nối cơ học liên tiếp hai trợ động từ cổ trên: Sai khiến (せる/させる) + Bị động (られる) → せられる / させられる. Để phát âm gọn hơn ở Nhóm 1 (trừ đuôi す), せられる được nói lướt rút gọn thành される (như 書かせられる → 書かされる).",
    patterns: [
      {
        pattern: "A は B に V(使役受身形)",
        meaning: "Bị ai đó bắt phải làm gì (miễn cưỡng)",
        exampleJp: "子供の頃、嫌いな野菜を食べさせられました。",
        exampleVi: "Hồi nhỏ tôi từng bị bắt ăn loại rau mình ghét.",
      },
    ],
    note: "Với động từ Nhóm 1 (trừ đuôi す), hệ thống chấp nhận cả dạng đầy đủ (書かせられる) lẫn dạng rút gọn phổ biến (書かされる). Luôn ưu tiên chủ ngữ là người chịu cảm giác miễn cưỡng.",
  },
};

export const FORM_KEYS: VerbFormKey[] = [
  "dict",
  "masu",
  "nai",
  "ta",
  "te",
  "potential",
  "volitional",
  "imperative",
  "prohibitive",
  "conditional",
  "passive",
  "causative",
  "causativePassive",
];

// Backward-compatible export
export const FORM_LABELS: Record<VerbFormKey, { label: string; desc: string }> = Object.fromEntries(
  FORM_KEYS.map((k) => [k, { label: FORM_GUIDES[k].label, desc: FORM_GUIDES[k].desc }])
) as Record<VerbFormKey, { label: string; desc: string }>;

// Helper to cleanly build complete 13-form conjugation table for Group I / II / III verbs
const U_TO_I: Record<string, string> = {
  う: "い", つ: "ち", る: "り", む: "み", ぶ: "び", ぬ: "に", く: "き", ぐ: "ぎ", す: "し",
};
const U_TO_A: Record<string, string> = {
  う: "わ", つ: "た", る: "ら", む: "ま", ぶ: "ば", ぬ: "な", く: "か", ぐ: "が", す: "さ",
};
const U_TO_E: Record<string, string> = {
  う: "え", つ: "て", る: "れ", む: "め", ぶ: "べ", ぬ: "ね", く: "け", ぐ: "げ", す: "せ",
};
const U_TO_O: Record<string, string> = {
  う: "お", つ: "と", る: "ろ", む: "も", ぶ: "ぼ", ぬ: "の", く: "こ", ぐ: "ご", す: "そ",
};

function teTaSuffix(ending: string, isIku: boolean): { te: string; ta: string } {
  if (isIku) return { te: "って", ta: "った" };
  if ("うつる".includes(ending)) return { te: "って", ta: "った" };
  if ("むぶぬ".includes(ending)) return { te: "んで", ta: "んだ" };
  if (ending === "く") return { te: "いて", ta: "いた" };
  if (ending === "ぐ") return { te: "いで", ta: "いだ" };
  return { te: "して", ta: "した" };
}

function makeGroup1(
  id: string,
  dict: string,
  kana: string,
  meaning: string,
  tag?: RawVerbRow[3]
): VerbEntry {
  const isIku = tag === "iku";
  const isAru = tag === "aru";
  const isHonorificAru = tag === "honorific-aru";

  const end = kana.slice(-1);
  const kStem = kana.slice(0, -1);
  const jStem = dict.slice(0, -1);
  const { te, ta } = teTaSuffix(end, isIku);
  const iCh = U_TO_I[end] ?? "";
  const aCh = U_TO_A[end] ?? "";
  const eCh = U_TO_E[end] ?? "";
  const oCh = U_TO_O[end] ?? "";

  const isSu = end === "す";
  const cpKana = isSu ? `${kStem}させられる` : `${kStem}${aCh}される`;
  const cpKanji = isSu ? `${jStem}させられる` : `${jStem}${aCh}される`;
  const cpAccepted = isSu
    ? [cpKana, cpKanji]
    : [cpKana, cpKanji, `${kStem}${aCh}せられる`, `${jStem}${aCh}せられる`];

  const masuAnswer: VerbFormAnswer = isHonorificAru
    ? {
        kana: `${kStem}います`,
        kanji: `${jStem}います`,
        accepted: [`${kStem}います`, `${jStem}います`, `${kStem}ります`, `${jStem}ります`],
      }
    : { kana: `${kStem}${iCh}ます`, kanji: `${jStem}${iCh}ます` };

  const naiAnswer: VerbFormAnswer = isAru
    ? { kana: "ない", kanji: "ない" }
    : { kana: `${kStem}${aCh}ない`, kanji: `${jStem}${aCh}ない` };

  const imperativeAnswer: VerbFormAnswer = isHonorificAru
    ? {
        kana: `${kStem}い`,
        kanji: `${jStem}い`,
        accepted: [`${kStem}い`, `${jStem}い`, `${kStem}れ`, `${jStem}れ`],
      }
    : { kana: `${kStem}${eCh}`, kanji: `${jStem}${eCh}` };

  const endingHint = isIku
    ? "Đuôi く (Ngoại lệ て/た)"
    : isAru
      ? "Đuôi る (Ngoại lệ ない)"
      : isHonorificAru
        ? "Tôn kính ngữ (～います)"
        : `Đuôi ${end}`;

  return {
    id,
    dict,
    kana,
    meaning,
    group: "I",
    endingHint,
    forms: {
      dict: { kana, kanji: dict },
      masu: masuAnswer,
      nai: naiAnswer,
      ta: { kana: `${kStem}${ta}`, kanji: `${jStem}${ta}` },
      te: { kana: `${kStem}${te}`, kanji: `${jStem}${te}` },
      potential: { kana: `${kStem}${eCh}る`, kanji: `${jStem}${eCh}る` },
      volitional: { kana: `${kStem}${oCh}う`, kanji: `${jStem}${oCh}う` },
      imperative: imperativeAnswer,
      prohibitive: { kana: `${kana}な`, kanji: `${dict}な` },
      conditional: { kana: `${kStem}${eCh}ば`, kanji: `${jStem}${eCh}ば` },
      passive: { kana: `${kStem}${aCh}れる`, kanji: `${jStem}${aCh}れる` },
      causative: { kana: `${kStem}${aCh}せる`, kanji: `${jStem}${aCh}せる` },
      causativePassive: { kana: cpKana, kanji: cpKanji, accepted: cpAccepted },
    },
  };
}

function makeGroup2(id: string, dict: string, kana: string, meaning: string): VerbEntry {
  const kStem = kana.slice(0, -1);
  const jStem = dict.slice(0, -1);
  const isKureru = kana === "くれる";

  return {
    id,
    dict,
    kana,
    meaning,
    group: "II",
    endingHint: isKureru ? "Đuôi る (Nhóm 2 • Mệnh lệnh: くれ)" : "Đuôi る (Nhóm 2)",
    forms: {
      dict: { kana, kanji: dict },
      masu: { kana: `${kStem}ます`, kanji: `${jStem}ます` },
      nai: { kana: `${kStem}ない`, kanji: `${jStem}ない` },
      ta: { kana: `${kStem}た`, kanji: `${jStem}た` },
      te: { kana: `${kStem}て`, kanji: `${jStem}て` },
      potential: {
        kana: `${kStem}られる`,
        kanji: `${jStem}られる`,
        accepted: [`${kStem}られる`, `${jStem}られる`, `${kStem}れる`, `${jStem}れる`],
      },
      volitional: { kana: `${kStem}よう`, kanji: `${jStem}よう` },
      imperative: isKureru
        ? {
            kana: "くれ",
            kanji: `${jStem}`,
            accepted: ["くれ", `${jStem}`, "くれろ", `${jStem}ろ`],
          }
        : {
            kana: `${kStem}ろ`,
            kanji: `${jStem}ろ`,
            accepted: [`${kStem}ろ`, `${jStem}ろ`, `${kStem}よ`, `${jStem}よ`],
          },
      prohibitive: { kana: `${kana}な`, kanji: `${dict}な` },
      conditional: { kana: `${kStem}れば`, kanji: `${jStem}れば` },
      passive: { kana: `${kStem}られる`, kanji: `${jStem}られる` },
      causative: { kana: `${kStem}させる`, kanji: `${jStem}させる` },
      causativePassive: { kana: `${kStem}させられる`, kanji: `${jStem}させられる` },
    },
  };
}

function makeGroup3Suru(id: string, dict: string, kana: string, meaning: string): VerbEntry {
  const jPre = dict.endsWith("する") ? dict.slice(0, -2) : dict;
  const kPre = kana.endsWith("する") ? kana.slice(0, -2) : kana;

  return {
    id,
    dict,
    kana,
    meaning,
    group: "III",
    endingHint: dict === "する" ? "Bất quy tắc (する)" : "Danh động từ (～する)",
    forms: {
      dict: { kana, kanji: dict },
      masu: { kana: `${kPre}します`, kanji: `${jPre}します` },
      nai: { kana: `${kPre}しない`, kanji: `${jPre}しない` },
      ta: { kana: `${kPre}した`, kanji: `${jPre}した` },
      te: { kana: `${kPre}して`, kanji: `${jPre}して` },
      potential: {
        kana: `${kPre}できる`,
        kanji: `${jPre}できる`,
        accepted: [`${kPre}できる`, `${jPre}できる`, `${kPre}出来る`, `${jPre}出来る`],
      },
      volitional: { kana: `${kPre}しよう`, kanji: `${jPre}しよう` },
      imperative: {
        kana: `${kPre}しろ`,
        kanji: `${jPre}しろ`,
        accepted: [`${kPre}しろ`, `${jPre}しろ`, `${kPre}せよ`, `${jPre}せよ`],
      },
      prohibitive: { kana: `${kana}な`, kanji: `${dict}な` },
      conditional: { kana: `${kPre}すれば`, kanji: `${jPre}すれば` },
      passive: { kana: `${kPre}される`, kanji: `${jPre}される` },
      causative: { kana: `${kPre}させる`, kanji: `${jPre}させる` },
      causativePassive: { kana: `${kPre}させられる`, kanji: `${jPre}させられる` },
    },
  };
}

function makeGroup3Kuru(id: string, dict: string, kana: string, meaning: string): VerbEntry {
  const jPre = dict.endsWith("来る")
    ? dict.slice(0, -2)
    : dict.endsWith("くる")
      ? dict.slice(0, -2)
      : "";
  const kPre = kana.endsWith("くる") ? kana.slice(0, -2) : "";

  return {
    id,
    dict,
    kana,
    meaning,
    group: "III",
    endingHint: dict === "来る" ? "Bất quy tắc (来る)" : "Động từ ghép (～来る)",
    forms: {
      dict: { kana, kanji: dict },
      masu: { kana: `${kPre}きます`, kanji: `${jPre}来ます` },
      nai: { kana: `${kPre}こない`, kanji: `${jPre}来ない` },
      ta: { kana: `${kPre}きた`, kanji: `${jPre}来た` },
      te: { kana: `${kPre}きて`, kanji: `${jPre}来て` },
      potential: {
        kana: `${kPre}こられる`,
        kanji: `${jPre}来られる`,
        accepted: [
          `${kPre}こられる`,
          `${jPre}来られる`,
          `${kPre}これる`,
          `${jPre}来れる`,
        ],
      },
      volitional: { kana: `${kPre}こよう`, kanji: `${jPre}来よう` },
      imperative: { kana: `${kPre}こい`, kanji: `${jPre}来い` },
      prohibitive: { kana: `${kana}な`, kanji: `${dict}な` },
      conditional: { kana: `${kPre}くれば`, kanji: `${jPre}来れば` },
      passive: { kana: `${kPre}こられる`, kanji: `${jPre}来られる` },
      causative: { kana: `${kPre}こさせる`, kanji: `${jPre}来させる` },
      causativePassive: { kana: `${kPre}こさせられる`, kanji: `${jPre}来させられる` },
    },
  };
}

export const CONJUGATION_VERBS: VerbEntry[] = [
  ...GROUP_1_RAW.map(([dict, kana, meaning, tag], idx) =>
    makeGroup1(`v-g1-${idx + 1}`, dict, kana, meaning, tag)
  ),
  ...GROUP_2_RAW.map(([dict, kana, meaning], idx) =>
    makeGroup2(`v-g2-${idx + 1}`, dict, kana, meaning)
  ),
  ...GROUP_3_RAW.map(([dict, kana, meaning, tag], idx) =>
    tag === "kuru"
      ? makeGroup3Kuru(`v-g3-${idx + 1}`, dict, kana, meaning)
      : makeGroup3Suru(`v-g3-${idx + 1}`, dict, kana, meaning)
  ),
];
