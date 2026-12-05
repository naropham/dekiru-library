export interface N3SynonymPart {
  part: string;
  reading?: string;
  hanViet?: string;
  meaning: string;
}

export interface N3SynonymDetail {
  /** Cách đọc Hiragana tương ứng với cột Đồng nghĩa (synonymJp) */
  reading: string;
  /** Nghĩa cụ thể, sắc thái và liên hệ với từ vựng gốc */
  meaningDetail: string;
  /** Phân tích cấu tạo từng chữ/thành phần trong cụm đồng nghĩa */
  parts: N3SynonymPart[];
}

/**
 * GIẢI THÍCH CÁCH ĐỌC HIRAGANA, CẤU TẠO CỤM & NGHĨA CỤ THỂ
 * CHO TOÀN BỘ 92 CỤM ĐỒNG NGHĨA TRONG BẢNG TỪ VỰNG N3
 */
export const N3_SYNONYM_DETAILS: Record<string, N3SynonymDetail> = {
  // =========================================================================
  // 1. CẶP TỪ ĐỒNG NGHĨA SIÊU TRÚNG TỦ (32 TỪ — MỞ ĐẦU 11 TỪ BẠN GỬI)
  // =========================================================================
  "nv-u1": {
    reading: "ぜんぶうれた（かんばいする）",
    meaningDetail:
      "Diễn tả toàn bộ hàng hóa/vé đã được bán sạch không còn cái nào. Dùng khi quán/cửa hàng hết sạch hàng vì bán chạy (tương đương 売り切れた).",
    parts: [
      { part: "全部", reading: "ぜんぶ", hanViet: "TOÀN BỘ", meaning: "tất cả, toàn bộ số lượng" },
      { part: "売れた", reading: "うれた", hanViet: "MẠI", meaning: "quá khứ của 売れる (được bán ra, bán chạy)" },
      { part: "完売する", reading: "かんばいする", hanViet: "HOÀN MẠI", meaning: "完 (hoàn tất) + 売 (bán) → bán hết sạch (văn trang trọng)" },
    ],
  },
  "nv-u2": {
    reading: "ちょっと・すこし",
    meaningDetail:
      "Chỉ mức độ nhỏ, đôi chút, không đáng kể. ちょっと thiên về khẩu ngữ thân mật, 少し dùng rộng rãi hơn, đều tương đương 多少 trong câu khẳng định.",
    parts: [
      { part: "ちょっと", meaning: "phó từ chỉ lượng nhỏ (một chút, hơi hơi — văn nói)" },
      { part: "少し", reading: "すこし", hanViet: "THIỂU", meaning: "少 (ít) + し → một ít, một chút (dùng được cả văn viết)" },
    ],
  },
  "nv-u3": {
    reading: "とられる",
    meaningDetail:
      "Thể bị động mang sắc thái bất lợi: bị ai đó lấy mất, giật mất hoặc cướp mất đồ của mình (tương đương 奪われる).",
    parts: [
      { part: "取る", reading: "とる", hanViet: "THỦ", meaning: "lấy, cầm lấy, chiếm lấy" },
      { part: "〜られる", meaning: "đuôi chia thể bị động (bị/được) → 取られる = bị lấy mất" },
    ],
  },
  "nv-u4": {
    reading: "いつも",
    meaningDetail:
      "Chỉ tần suất diễn ra đều đặn, lúc nào cũng vậy không đổi theo thời gian (tương đương 年中 = suốt năm/lúc nào cũng).",
    parts: [
      { part: "いつ", meaning: "khi nào, lúc nào" },
      { part: "も", meaning: "trợ từ bao hàm → いつも = bất cứ lúc nào cũng, luôn luôn" },
    ],
  },
  "nv-u5": {
    reading: "もちろん・あたりまえ",
    meaningDetail:
      "Điều hiển nhiên, tất lẽ dĩ ngẫu không cần phải bàn cãi. もちろん hay đứng đầu câu (đương nhiên rồi), 当たり前 hay đứng làm vị ngữ (〜のは当たり前だ).",
    parts: [
      { part: "もちろん", meaning: "dĩ nhiên, tất nhiên (gốc Hán 勿論 = không cần bàn luận)" },
      { part: "当たり前", reading: "あたりまえ", hanViet: "ĐƯƠNG TIỀN", meaning: "当たり (đúng mức) + 前 (phần xứng đáng) → điều hiển nhiên, lẽ thường" },
    ],
  },
  "nv-u6": {
    reading: "じょうず",
    meaningDetail:
      "Giỏi giang, khéo léo, thành thạo một kỹ năng nào đó. Khi tự nói về mình hay dùng 得意 (sở trường), khi khen người khác dùng 上手.",
    parts: [
      { part: "上", reading: "じょう", hanViet: "THƯỢNG", meaning: "trên, trình độ cao" },
      { part: "手", reading: "ず", hanViet: "THỦ", meaning: "tay nghề, bàn tay → 上手 = tay nghề cao, khéo léo" },
    ],
  },
  "nv-u7": {
    reading: "おおごえでおこる",
    meaningDetail:
      "Tức giận đến mức hét toáng lên, quát mắng lớn tiếng bằng giọng rất to (tương đương 怒鳴る = nổi đóa quát tháo).",
    parts: [
      { part: "大声", reading: "おおごえ", hanViet: "ĐẠI THANH", meaning: "大 (to lớn) + 声 (giọng nói) → giọng lớn, tiếng to" },
      { part: "で", meaning: "trợ từ chỉ phương thức/cách thức (bằng giọng lớn)" },
      { part: "怒る", reading: "おこる", hanViet: "NỘ", meaning: "tức giận, mắng mỏ" },
    ],
  },
  "nv-u8": {
    reading: "こわい",
    meaningDetail:
      "Gây cảm giác sợ hãi, rùng mình, kinh hãi. 恐ろしい mang sắc thái mạnh và trang trọng hơn một bậc so với 怖い thông dụng hàng ngày.",
    parts: [
      { part: "怖", reading: "こわ", hanViet: "BỐ", meaning: "bộ Tâm 忄 (cảm xúc) + 布 → lo sợ, khiếp sợ" },
      { part: "い", meaning: "đuôi tính từ đuôi -i → 怖い = đáng sợ, sợ hãi" },
    ],
  },
  "nv-u9": {
    reading: "おれい",
    meaningDetail:
      "Lời cảm ơn, sự bày tỏ lòng biết ơn (hoặc quà cảm ơn) dành cho người đã giúp đỡ mình (tương đương 感謝 trong ngữ cảnh đời thường).",
    parts: [
      { part: "お", meaning: "tiền tố kính ngữ làm từ trang trọng, lịch sự hơn" },
      { part: "礼", reading: "れい", hanViet: "LỄ", meaning: "lễ nghĩa, sự cảm tạ → お礼 = lời cảm ơn, lễ tạ ơn" },
    ],
  },
  "nv-u10": {
    reading: "いそいで・あせる",
    meaningDetail:
      "Trạng thái vội vã, gấp gáp hoặc sốt ruột cuống cuồng vì sợ muộn hay gặp tình huống bất ngờ (tương đương 慌てる / 慌てて).",
    parts: [
      { part: "急いで", reading: "いそいで", hanViet: "CẤP", meaning: "thể て của 急ぐ (vội vàng) → dùng làm trạng từ: một cách vội vàng" },
      { part: "焦る", reading: "あせる", hanViet: "TIÊU", meaning: "bộ Hỏa 灬 (lửa đốt dưới) → nóng ruột, cuống cuồng, mất bình tĩnh" },
    ],
  },
  "nv-u11": {
    reading: "やりかた・ほうほう",
    meaningDetail:
      "Cách thức, biện pháp hoặc phương tiện thực hiện để đạt được mục tiêu (tương đương 手段).",
    parts: [
      { part: "やり", meaning: "gốc động từ やる (làm — khẩu ngữ của する)" },
      { part: "方", reading: "かた", hanViet: "PHƯƠNG", meaning: "Vます + 方 = cách làm việc gì đó → やり方 = cách làm" },
      { part: "方法", reading: "ほうほう", hanViet: "PHƯƠNG PHÁP", meaning: "方 (hướng) + 法 (quy tắc) → phương pháp, biện pháp" },
    ],
  },
  "nv-s12": {
    reading: "たいへん・きびしい・せまい",
    meaningDetail:
      "Từ きつい có 3 nghĩa lớn hay ra đề N3: vất vả về công việc (大変), nghiêm khắc về luật lệ/thái độ (厳しい), và chật chội về quần áo/giày (狭い).",
    parts: [
      { part: "大変", reading: "たいへん", hanViet: "ĐẠI BIẾN", meaning: "vất vả, nặng nhọc, gay go" },
      { part: "厳しい", reading: "きびしい", hanViet: "NGHIÊM", meaning: "nghiêm khắc, khắt khe, khắc nghiệt" },
      { part: "狭い", reading: "せまい", hanViet: "HIỆP", meaning: "hẹp, chật (quần áo/giày bó sát)" },
    ],
  },
  "nv-s13": {
    reading: "つかれる",
    meaningDetail:
      "Mệt mỏi cả thể chất lẫn tinh thần sau khi hoạt động kéo dài. くたびれる là từ thuần Nhật có sắc thái mệt rã rời, kiệt sức hơn 疲れる.",
    parts: [
      { part: "疲", reading: "つか", hanViet: "BÌ", meaning: "bộ Nạch 疒 (bệnh tật/cơ thể yếu) + 皮 → mệt lả, kiệt sức" },
      { part: "れる", meaning: "đuôi động từ nhóm II → 疲れる = bị mệt, mệt mỏi" },
    ],
  },
  "nv-s14": {
    reading: "かんたん・わかりやすい",
    meaningDetail:
      "Cấu trúc không phức tạp, ít rườm rà nên rất dễ hiểu hoặc dễ làm (tương đương 単純 = đơn thuần, đơn giản).",
    parts: [
      { part: "簡単", reading: "かんたん", hanViet: "GIẢN ĐƠN", meaning: "簡 (ngắn gọn) + 単 (một lớp) → đơn giản, dễ dàng" },
      { part: "分かりやすい", reading: "わかりやすい", hanViet: "PHÂN", meaning: "分かる (hiểu) + やすい (dễ) → dễ hiểu, rõ ràng" },
    ],
  },
  "nv-s15": {
    reading: "へんな",
    meaningDetail:
      "Lạ lùng, khác thường, không giống bình thường (như âm thanh lạ, thái độ lạ). Dùng bổ nghĩa trực tiếp cho danh từ giống おかしな.",
    parts: [
      { part: "変", reading: "へん", hanViet: "BIẾN", meaning: "biến đổi khác thường, kỳ lạ" },
      { part: "な", meaning: "đuôi nối tính từ đuôi -na đứng trước danh từ (変な音 = tiếng lạ)" },
    ],
  },
  "nv-s16": {
    reading: "すべての・ぜんぶの",
    meaningDetail:
      "Bao trùm toàn bộ không trừ một đối tượng hay trường hợp nào (tương đương あらゆる — chỉ đứng trước danh từ).",
    parts: [
      { part: "すべて", meaning: "toàn bộ, tất cả mọi thứ (gốc Kanji 全て)" },
      { part: "全部", reading: "ぜんぶ", hanViet: "TOÀN BỘ", meaning: "toàn bộ, trọn vẹn" },
      { part: "の", meaning: "trợ từ nối biến cụm thành định ngữ đứng trước danh từ" },
    ],
  },
  "nv-s17": {
    reading: "ひみつ",
    meaningDetail:
      "Chuyện giữ kín không tiết lộ cho người ngoài biết. 内緒 mang sắc thái đời thường (bí mật giữa bạn bè/gia đình), 秘密 trang trọng hơn.",
    parts: [
      { part: "秘", reading: "ひ", hanViet: "BÍ", meaning: "giấu kín, che giấu" },
      { part: "密", reading: "みつ", hanViet: "MẬT", meaning: "kín đáo, không lọt ra ngoài → 秘密 = điều bí mật" },
    ],
  },
  "nv-s18": {
    reading: "おなじところ",
    meaningDetail:
      "Chỗ giống nhau, đặc điểm chung cùng có ở hai hay nhiều đối tượng (tương đương 共通点).",
    parts: [
      { part: "同じ", reading: "おなじ", hanViet: "ĐỒNG", meaning: "giống nhau, cùng một loại" },
      { part: "ところ", meaning: "chỗ, điểm, khía cạnh (Kanji 所) → 同じところ = điểm giống nhau" },
    ],
  },
  "nv-s19": {
    reading: "わるいところ・たんしょ",
    meaningDetail:
      "Mặt yếu, điểm chưa tốt hoặc thiếu sót cần khắc phục (tương đương 欠点 = khuyết điểm).",
    parts: [
      { part: "悪いところ", reading: "わるいところ", hanViet: "ÁC", meaning: "悪い (xấu, dở) + ところ (điểm, chỗ) → điểm xấu, chỗ chưa tốt" },
      { part: "短所", reading: "たんしょ", hanViet: "ĐOẢN SỞ", meaning: "短 (ngắn, kém) + 所 (chỗ) → sở đoản, điểm yếu (trái nghĩa 長所)" },
    ],
  },
  "nv-s20": {
    reading: "りゆう",
    meaningDetail:
      "Nguyên nhân, lý lẽ giải thích vì sao sự việc lại xảy ra như vậy (tương đương danh từ わけ).",
    parts: [
      { part: "理", reading: "り", hanViet: "LÝ", meaning: "lẽ phải, nguyên lý" },
      { part: "由", reading: "ゆう", hanViet: "DO", meaning: "nguyên do, cớ → 理由 = lý do" },
    ],
  },
  "nv-s21": {
    reading: "ちぇっくする・かくにんする",
    meaningDetail:
      "Kiểm tra lại cẩn thận xem có đúng sự thật, có sai sót hay bỏ quên gì không (tương đương 確かめる).",
    parts: [
      { part: "チェック", reading: "ちぇっく", meaning: "từ mượn tiếng Anh 'check' (rà soát, kiểm tra) + する" },
      { part: "確認する", reading: "かくにんする", hanViet: "XÁC NHẬN", meaning: "確 (chắc chắn) + 認 (nhận biết) → xác nhận cho chắc" },
    ],
  },
  "nv-s22": {
    reading: "かたづける",
    meaningDetail:
      "Thu dọn, sắp xếp lại đồ đạc/tài liệu bừa bộn về đúng chỗ cho gọn gàng ngăn nắp (tương đương 整理する).",
    parts: [
      { part: "片", reading: "かた", hanViet: "PHIẾN", meaning: "một phía, gom về một mối" },
      { part: "付ける", reading: "づける", hanViet: "PHÓ", meaning: "đặt vào vị trí, giải quyết dứt điểm → 片付ける = dọn gọn" },
    ],
  },
  "nv-s23": {
    reading: "もういちどする",
    meaningDetail:
      "Thực hiện lại một lần nữa vì lần trước chưa đạt hoặc bị sai (tương đương やり直す = làm lại từ đầu).",
    parts: [
      { part: "もう", meaning: "thêm nữa" },
      { part: "一度", reading: "いちど", hanViet: "NHẤT ĐỘ", meaning: "一 (một) + 度 (lần) → một lần" },
      { part: "する", meaning: "làm → もう一度する = làm lại một lần nữa" },
    ],
  },
  "nv-s24": {
    reading: "あつめる",
    meaningDetail:
      "Gom nhiều vật/giấy tờ đang phân tán về lại một chỗ (tương đương 回収する = thu hồi, thu bài thi).",
    parts: [
      { part: "集", reading: "あつ", hanViet: "TẬP", meaning: "chim đậu tụ lại trên cây → tụ họp, gom lại" },
      { part: "める", meaning: "đuôi tha động từ nhóm II → 集める = tập hợp, thu gom lại" },
    ],
  },
  "nv-s25": {
    reading: "さいきん",
    meaningDetail:
      "Khoảng thời gian ngắn ngay sát hiện tại trở về trước (tương đương このごろ = dạo này, gần đây).",
    parts: [
      { part: "最", reading: "さい", hanViet: "TỐI", meaning: "nhất, bậc nhất" },
      { part: "近", reading: "きん", hanViet: "CẬN", meaning: "gần → 最近 = gần đây nhất, dạo gần đây" },
    ],
  },
  "nv-s26": {
    reading: "すこしまえに",
    meaningDetail:
      "Cách thời điểm nói chỉ một quãng thời gian ngắn trước đó (vài phút đến vài giờ trước, tương đương さっき).",
    parts: [
      { part: "少し", reading: "すこし", hanViet: "THIỂU", meaning: "một chút, một khoảng ngắn" },
      { part: "前", reading: "まえ", hanViet: "TIỀN", meaning: "trước đây" },
      { part: "に", meaning: "trợ từ chỉ mốc thời điểm → 少し前に = cách đây không lâu" },
    ],
  },
  "nv-s27": {
    reading: "つぎのとし",
    meaningDetail:
      "Năm liền kề ngay sau mốc năm đang được nhắc đến trong câu chuyện (tương đương 翌年; khác 来年 là sang năm tính từ hiện tại).",
    parts: [
      { part: "次", reading: "つぎ", hanViet: "THỨ", meaning: "kế tiếp, tiếp theo" },
      { part: "の", meaning: "trợ từ nối bổ nghĩa" },
      { part: "年", reading: "とし", hanViet: "NIÊN", meaning: "năm → 次の年 = năm kế tiếp sau mốc đó" },
    ],
  },
  "nv-s28": {
    reading: "すぐに",
    meaningDetail:
      "Diễn ra ngay lập tức không chậm trễ giây phút nào (tương đương ただちに — hay dùng trong thông báo khẩn, biển cảnh báo).",
    parts: [
      { part: "すぐ", meaning: "ngay tức thì, liền ngay (gốc Kanji 直ぐ = thẳng tắp không vòng vo)" },
      { part: "に", meaning: "trợ từ tạo phó từ chỉ thời gian → すぐに = ngay lập tức" },
    ],
  },
  "nv-s29": {
    reading: "だいたい",
    meaningDetail:
      "Khoảng chừng, áng chừng gần đúng chứ không phải con số chính xác tuyệt đối (tương đương およそ).",
    parts: [
      { part: "だいたい", meaning: "phó từ chỉ sự ước lượng đại khái (gốc Kanji 大体 = đại thể, đại khái)" },
    ],
  },
  "nv-s30": {
    reading: "くばる",
    meaningDetail:
      "Chia và trao tận tay cho nhiều người cùng nhận như tờ rơi, đề thi, tài liệu (tương đương 配布する).",
    parts: [
      { part: "配", reading: "くば", hanViet: "PHỐI", meaning: "phân phối, chia phát đều cho mọi người" },
      { part: "る", meaning: "đuôi động từ nhóm I → 配る = phân phát, chia phát" },
    ],
  },
  "nv-s31": {
    reading: "かならず",
    meaningDetail:
      "Chắc chắn 100%, không có ngoại lệ hay thay đổi (tương đương 絶対に khi đi với khẳng định/ý chí mạnh).",
    parts: [
      { part: "かならず", meaning: "phó từ khẳng định chắc chắn (gốc Kanji 必ず = TẤT: nhất định, tất yếu)" },
    ],
  },
  "nv-s32": {
    reading: "はなす",
    meaningDetail:
      "Nói chuyện, trao đổi bằng lời. しゃべる thiên về nói nhiều, tán gẫu đời thường; 話す là từ trung tính dùng trong mọi ngữ cảnh.",
    parts: [
      { part: "話", reading: "はな", hanViet: "THOẠI", meaning: "bộ Ngôn 言 (lời nói) + 舌 (lưỡi) → nói chuyện" },
      { part: "す", meaning: "đuôi động từ nhóm I → 話す = nói, trò chuyện" },
    ],
  },

  // =========================================================================
  // 2. ĐỘNG TỪ N3 HAY RA TRONG ĐỀ THI (20 TỪ)
  // =========================================================================
  "nv-v1": {
    reading: "いちじてきにわたす",
    meaningDetail:
      "Trao tạm tài sản/hành lý cho người khác hoặc cơ quan (như lễ tân, ngân hàng) giữ hộ rồi sau đó sẽ lấy lại (tương đương 預ける).",
    parts: [
      { part: "一時的", reading: "いちじてき", hanViet: "NHẤT THỜI ĐÍCH", meaning: "tạm thời, chỉ trong một khoảng thời gian ngắn" },
      { part: "に", meaning: "trợ từ biến tính từ đuôi -na thành phó từ" },
      { part: "渡す", reading: "わたす", hanViet: "ĐỘ", meaning: "trao tay, giao cho người khác" },
    ],
  },
  "nv-v2": {
    reading: "いかないという・きょひする",
    meaningDetail:
      "Bày tỏ không chấp nhận lời mời, yêu cầu hay đề nghị của đối phương (tương đương 断る).",
    parts: [
      { part: "行かないと言う", reading: "いかないという", meaning: "行かない (không đi) + と (trích dẫn) + 言う (nói) → nói là không đi" },
      { part: "拒否する", reading: "きょひする", hanViet: "CỰ PHỦ", meaning: "拒 (cự tuyệt) + 否 (phủ nhận) → từ chối thẳng (văn trang trọng)" },
    ],
  },
  "nv-v3": {
    reading: "あいてにわたす・かわる",
    meaningDetail:
      "Chuyển giao vị trí, chỗ ngồi hoặc quyền sở hữu món đồ của mình sang cho người khác (tương đương 譲る).",
    parts: [
      { part: "相手", reading: "あいて", hanViet: "TƯƠNG THỦ", meaning: "đối phương, người đối diện" },
      { part: "に渡す", reading: "にわたす", hanViet: "ĐỘ", meaning: "trao sang cho đối phương" },
      { part: "替わる", reading: "かわる", hanViet: "THẾ", meaning: "đổi chỗ, nhường vị trí cho người khác" },
    ],
  },
  "nv-v4": {
    reading: "なかにいれる",
    meaningDetail:
      "Xếp, bỏ hoặc nhét đồ đạc gọn vào bên trong hộp, túi, vali cho vừa khít (tương đương 詰める).",
    parts: [
      { part: "中", reading: "なか", hanViet: "TRUNG", meaning: "bên trong (hộp, vali, túi)" },
      { part: "に", meaning: "trợ từ chỉ đích đến bên trong" },
      { part: "入れる", reading: "いれる", hanViet: "NHẬP", meaning: "cho vào, bỏ vào" },
    ],
  },
  "nv-v5": {
    reading: "ひとがたくさんあつまる",
    meaningDetail:
      "Khung cảnh đông đúc, tấp nập, rất nhiều người tụ hội tạo không khí sôi động (tương đương にぎわう).",
    parts: [
      { part: "人", reading: "ひと", hanViet: "NHÂN", meaning: "người, khách tham quan/mua sắm" },
      { part: "が・たくさん", meaning: "trợ từ chủ ngữ が + phó từ たくさん (rất nhiều)" },
      { part: "集まる", reading: "あつまる", hanViet: "TẬP", meaning: "tự động từ: tụ tập lại, đổ về đông" },
    ],
  },
  "nv-v6": {
    reading: "もんだいをなくす",
    meaningDetail:
      "Xử lý dứt điểm rắc rối, khúc mắc để vấn đề không còn tồn tại nữa (tương đương 解決する).",
    parts: [
      { part: "問題", reading: "もんだい", hanViet: "VẤN ĐỀ", meaning: "vấn đề, rắc rối, khúc mắc" },
      { part: "を", meaning: "trợ từ đánh dấu tân ngữ chịu tác động" },
      { part: "なくす", meaning: "làm biến mất, loại bỏ hẳn (tha động từ của ない)" },
    ],
  },
  "nv-v7": {
    reading: "むだをへらす",
    meaningDetail:
      "Cắt giảm những phần tiêu xài dư thừa, lãng phí tiền bạc, điện nước hay thời gian (tương đương 節約する).",
    parts: [
      { part: "無駄", reading: "むだ", hanViet: "VÔ ĐÀ", meaning: "sự lãng phí, phần vô ích dư thừa" },
      { part: "を減らす", reading: "をへらす", hanViet: "GIẢM", meaning: "làm giảm bớt đi (tha động từ của 減る)" },
    ],
  },
  "nv-v8": {
    reading: "ちからをじゅうぶんにだす",
    meaningDetail:
      "Bộc lộ và sử dụng trọn vẹn hết khả năng, thực lực vốn có của bản thân vào thực tế (tương đương 発揮する).",
    parts: [
      { part: "力", reading: "ちから", hanViet: "LỰC", meaning: "sức mạnh, năng lực, thực lực" },
      { part: "十分に", reading: "じゅうぶんに", hanViet: "THẬP PHÂN", meaning: "đầy đủ, trọn vẹn, hết mức" },
      { part: "出す", reading: "だす", hanViet: "XUẤT", meaning: "đưa ra, thể hiện ra ngoài" },
    ],
  },
  "nv-v9": {
    reading: "おぼえてできるようになる",
    meaningDetail:
      "Học thuộc và rèn luyện đến mức kỹ năng/thói quen gắn chặt vào người, làm được một cách tự nhiên (tương đương 身につく).",
    parts: [
      { part: "覚えて", reading: "おぼえて", hanViet: "GIÁC", meaning: "ghi nhớ, tiếp thu (thể て nối hành động)" },
      { part: "できるようになる", meaning: "trở nên có thể làm được (chuyển biến trạng thái năng lực)" },
    ],
  },
  "nv-v10": {
    reading: "くふうしてつかう",
    meaningDetail:
      "Không chỉ dùng rập khuôn mà biết biến tấu, vận dụng sáng tạo kiến thức cơ bản vào tình huống thực tế (tương đương 応用する).",
    parts: [
      { part: "工夫して", reading: "くふうして", hanViet: "CÔNG PHU", meaning: "nghĩ cách khéo léo, cải biến linh hoạt" },
      { part: "使う", reading: "つかう", hanViet: "SỬ", meaning: "sử dụng, áp dụng" },
    ],
  },
  "nv-v11": {
    reading: "のこしておく",
    meaningDetail:
      "Giữ gìn, cất lưu lại nguyên trạng để sau này còn dùng lại được (dữ liệu, thực phẩm — tương đương 保存する).",
    parts: [
      { part: "残して", reading: "のこして", hanViet: "TÀN", meaning: "tha động từ 残す (để lại, lưu lại)" },
      { part: "〜ておく", meaning: "mẫu ngữ pháp làm sẵn từ trước để dùng cho về sau" },
    ],
  },
  "nv-v12": {
    reading: "ほんとうになる",
    meaningDetail:
      "Điều từng là ước mơ, kế hoạch hay ý tưởng nay đã trở thành sự thật ngoài đời (tương đương 実現する).",
    parts: [
      { part: "本当", reading: "ほんとう", hanViet: "BẢN ĐƯƠNG", meaning: "sự thật, có thật" },
      { part: "になる", meaning: "trở thành → 本当になる = trở thành sự thật" },
    ],
  },
  "nv-v13": {
    reading: "かみにかく",
    meaningDetail:
      "Viết các mục thông tin cần thiết (tên, địa chỉ, ngày sinh) vào mẫu giấy tờ, đơn đăng ký (tương đương 記入する).",
    parts: [
      { part: "紙", reading: "かみ", hanViet: "CHỈ", meaning: "tờ giấy, biểu mẫu" },
      { part: "に", meaning: "trợ từ chỉ bề mặt viết lên" },
      { part: "書く", reading: "かく", hanViet: "THƯ", meaning: "viết, ghi vào" },
    ],
  },
  "nv-v14": {
    reading: "ひにちをおくらせる",
    meaningDetail:
      "Dời lịch tổ chức lùi sang một ngày muộn hơn chứ không hủy bỏ hoàn toàn (tương đương 延期する).",
    parts: [
      { part: "日にち", reading: "ひにち", hanViet: "NHẬT", meaning: "ngày tháng, lịch hẹn đã định" },
      { part: "を遅らせる", reading: "をおくらせる", hanViet: "TRÌ", meaning: "làm chậm lại, lùi muộn đi (khác với 中止 = hủy hẳn)" },
    ],
  },
  "nv-v15": {
    reading: "たのむ",
    meaningDetail:
      "Nhờ vả hoặc đặt yêu cầu người khác làm giúp một công việc. 依頼する dùng trang trọng trong công việc/dịch vụ, 頼む dùng thông thường.",
    parts: [
      { part: "頼", reading: "たの", hanViet: "LẠI", meaning: "nhờ cậy, tín thác" },
      { part: "む", meaning: "đuôi động từ nhóm I → 頼む = nhờ vả, yêu cầu" },
    ],
  },
  "nv-v16": {
    reading: "もうしこむ",
    meaningDetail:
      "Nộp đơn đăng ký tham gia tuyển dụng, cuộc thi, học bổng hay sự kiện (tương đương 応募する).",
    parts: [
      { part: "申し", reading: "もうし", hanViet: "THÂN", meaning: "trình bày, bày tỏ nguyện vọng (gốc 申す)" },
      { part: "込む", reading: "こむ", hanViet: "NHẬP", meaning: "đưa sâu vào hệ thống → 申し込む = đăng ký, nộp đơn" },
    ],
  },
  "nv-v17": {
    reading: "ひかえる・きをつかう",
    meaningDetail:
      "Gồm 2 sắc thái hay thi của 遠慮する: tự tiết chế/tránh làm việc gì ở nơi công cộng (控える) và ngại ngùng khách sáo với người khác (気を使う).",
    parts: [
      { part: "控える", reading: "ひかえる", hanViet: "KHỐNG", meaning: "kiềm chế, tránh làm (biển báo: ご遠慮ください)" },
      { part: "気を使う", reading: "きをつかう", hanViet: "KHÍ SỬ", meaning: "気 (tâm trí) + 使う (dùng) → giữ ý, ngại ngùng, khách sáo" },
    ],
  },
  "nv-v18": {
    reading: "たしかめる",
    meaningDetail:
      "Kiểm tra lại kỹ càng cho đến khi chắc chắn không sai sót (tương đương 確認する — từ thuần Nhật của cùng nghĩa).",
    parts: [
      { part: "確か", reading: "たしか", hanViet: "XÁC", meaning: "chắc chắn, xác thực" },
      { part: "〜める", meaning: "hậu tố biến tính từ thành tha động từ → làm cho chắc chắn" },
    ],
  },
  "nv-v19": {
    reading: "こころをうごかされる",
    meaningDetail:
      "Cảm xúc trong lòng bị lay động mạnh mẽ trước điều tốt đẹp, kỳ diệu (tương đương 感動する).",
    parts: [
      { part: "心", reading: "こころ", hanViet: "TÂM", meaning: "trái tim, tấm lòng, cảm xúc" },
      { part: "を動かされる", reading: "をうごかされる", hanViet: "ĐỘNG", meaning: "bị động của 動かす (làm lay động) → bị chạm tới trái tim" },
    ],
  },
  "nv-v20": {
    reading: "なりたいとおもう",
    meaningDetail:
      "Ngưỡng mộ ai đó hoặc một hình mẫu lý tưởng và nuôi ước muốn được trở thành như vậy (tương đương 憧れる).",
    parts: [
      { part: "なりたい", meaning: "なる (trở thành) + たい (muốn) → muốn trở thành" },
      { part: "と思う", reading: "とおもう", hanViet: "TƯ", meaning: "nghĩ rằng, mong ước trong lòng" },
    ],
  },

  // =========================================================================
  // 3. DANH TỪ & CỤM CỐ ĐỊNH HAY RA (16 TỪ)
  // =========================================================================
  "nv-n1": {
    reading: "こまらせる",
    meaningDetail:
      "Khiến người khác rơi vào cảnh lúng túng, phiền toái hoặc gặp rắc rối vì hành động của mình (tương đương 迷惑をかける).",
    parts: [
      { part: "困る", reading: "こまる", hanViet: "KHỐN", meaning: "gặp khó khăn, khốn đốn, phiền lòng" },
      { part: "〜させる", meaning: "thể sai khiến → 困らせる = làm cho ai đó gặp phiền phức" },
    ],
  },
  "nv-n2": {
    reading: "とてもおもしろい",
    meaningDetail:
      "Rất lôi cuốn, đáng suy ngẫm và gợi nhiều hứng thú (tương đương 興味深い — mang sắc thái sâu sắc, học thuật hơn 面白い).",
    parts: [
      { part: "とても", meaning: "phó từ chỉ mức độ rất cao" },
      { part: "面白い", reading: "おもしろい", hanViet: "DIỆN BẠCH", meaning: "thú vị, hay ho, hấp dẫn" },
    ],
  },
  "nv-n3": {
    reading: "きまったやりかた・とどけで",
    meaningDetail:
      "Quy trình, trình tự giấy tờ bắt buộc phải làm theo quy định tại cơ quan/nhà trường (tương đương 手続き).",
    parts: [
      { part: "決まった", reading: "きまった", hanViet: "QUYẾT", meaning: "đã được quy định sẵn" },
      { part: "やり方", reading: "やりかた", hanViet: "PHƯƠNG", meaning: "cách làm, trình tự thực hiện" },
      { part: "届出", reading: "とどけで", hanViet: "GIỚI XUẤT", meaning: "việc nộp đơn khai báo hành chính" },
    ],
  },
  "nv-n4": {
    reading: "かえすひ・しめきり",
    meaningDetail:
      "Ngày cuối cùng bắt buộc phải đem trả lại sách hoặc đồ đã mượn (tương đương 返却期限 — cực hay gặp ở Đọc hiểu thông báo thư viện).",
    parts: [
      { part: "返す日", reading: "かえすひ", hanViet: "PHẢN NHẬT", meaning: "返す (trả lại) + 日 (ngày) → ngày trả đồ" },
      { part: "締め切り", reading: "しめきり", hanViet: "ĐẾ THIẾT", meaning: "hạn chót, thời điểm khóa sổ không nhận nữa" },
    ],
  },
  "nv-n5": {
    reading: "いめーじ・かんじ",
    meaningDetail:
      "Cảm nhận, hình ảnh đọng lại trong đầu người nhìn/nghe ngay khi tiếp xúc với ai đó hay vật gì đó (tương đương 印象).",
    parts: [
      { part: "イメージ", reading: "いめーじ", meaning: "từ mượn 'image' (hình dung, hình ảnh đọng lại)" },
      { part: "感じ", reading: "かんじ", hanViet: "CẢM", meaning: "danh từ hóa của 感じる → cảm giác, cảm nhận" },
    ],
  },
  "nv-n6": {
    reading: "はなしあい",
    meaningDetail:
      "Cuộc trao đổi ý kiến qua lại giữa nhiều người để đi tới thống nhất (tương đương 議論).",
    parts: [
      { part: "話し", reading: "はなし", hanViet: "THOẠI", meaning: "gốc động từ 話す (nói, phát biểu)" },
      { part: "合い", reading: "あい", hanViet: "HỢP", meaning: "Vます + 合う = cùng nhau làm qua lại → cuộc bàn bạc, thảo luận" },
    ],
  },
  "nv-n7": {
    reading: "ゆっくりやすむこと",
    meaningDetail:
      "Việc tạm gác công việc để nghỉ ngơi thư thả, phục hồi thể lực và tinh thần (tương đương 休養).",
    parts: [
      { part: "ゆっくり", meaning: "thong thả, thoải mái, không vội vã" },
      { part: "休む", reading: "やすむ", hanViet: "HƯU", meaning: "nghỉ ngơi" },
      { part: "こと", meaning: "danh từ hóa hành động → việc nghỉ ngơi thư thả" },
    ],
  },
  "nv-n8": {
    reading: "いまのようす",
    meaningDetail:
      "Trạng thái, diễn biến thực tế đang xảy ra ở thời điểm hiện tại (tương đương 状況).",
    parts: [
      { part: "今の", reading: "いまの", hanViet: "KIM", meaning: "của hiện tại, ngay lúc này" },
      { part: "様子", reading: "ようす", hanViet: "DẠNG TỬ", meaning: "tình trạng, dáng vẻ, diện mạo sự việc" },
    ],
  },
  "nv-n9": {
    reading: "ひきうけるやくめ",
    meaningDetail:
      "Nhiệm vụ, bổn phận mà bản thân phải đảm nhận và chịu kết quả đến cùng (tương đương 責任).",
    parts: [
      { part: "引き受ける", reading: "ひきうける", hanViet: "DẪN THỤ", meaning: "đứng ra đảm nhận, gánh vác công việc" },
      { part: "役目", reading: "やくめ", hanViet: "DỊCH MỤC", meaning: "vai trò, bổn phận được giao phó" },
    ],
  },
  "nv-n10": {
    reading: "かんけいしてかわること",
    meaningDetail:
      "Sự việc này tác động sang sự việc khác khiến đối tượng kia thay đổi theo (tương đương 影響).",
    parts: [
      { part: "関係して", reading: "かんけいして", hanViet: "QUAN HỆ", meaning: "có liên quan, tác động tới" },
      { part: "変わること", reading: "かわること", hanViet: "BIẾN", meaning: "việc biến đổi theo do tác động đó" },
    ],
  },
  "nv-n11": {
    reading: "いいけっか・ききめ",
    meaningDetail:
      "Kết quả tích cực thu được hoặc tác dụng thực tế của thuốc, phương pháp học, chiến lược (tương đương 効果).",
    parts: [
      { part: "いい結果", reading: "いいけっか", hanViet: "KẾT QUẢ", meaning: "kết quả tốt đẹp đạt được" },
      { part: "効き目", reading: "ききめ", hanViet: "HIỆU MỤC", meaning: "効く (có tác dụng) + 目 → công hiệu, hiệu nghiệm" },
    ],
  },
  "nv-n12": {
    reading: "いいほうほうをかんがえること",
    meaningDetail:
      "Quá trình suy nghĩ tìm tòi mẹo hay, cải tiến khéo léo để làm việc tốt hơn, ngon hơn hoặc tiện hơn (tương đương 工夫).",
    parts: [
      { part: "いい方法", reading: "いいほうほう", hanViet: "PHƯƠNG PHÁP", meaning: "cách thức hay, giải pháp khéo" },
      { part: "を考えること", reading: "をかんがえること", hanViet: "KHẢO", meaning: "việc suy nghĩ, sáng tạo ra" },
    ],
  },
  "nv-n13": {
    reading: "まいにちのきまり・くせ",
    meaningDetail:
      "Hành động lặp đi lặp lại đều đặn hàng ngày thành nếp sống hoặc thói quen cố hữu (tương đương 習慣).",
    parts: [
      { part: "毎日の決まり", reading: "まいにちのきまり", hanViet: "MỖI NHẬT QUYẾT", meaning: "nếp sinh hoạt cố định mỗi ngày" },
      { part: "癖", reading: "くせ", hanViet: "PHÍCH", meaning: "tật, thói quen ăn sâu vào hành vi" },
    ],
  },
  "nv-n14": {
    reading: "じっさいにしたこと",
    meaningDetail:
      "Những việc bản thân đã trực tiếp trải qua, trực tiếp làm trong thực tế (tương đương 経験).",
    parts: [
      { part: "実際に", reading: "じっさいに", hanViet: "THỰC TẾ", meaning: "trên thực tế, trực tiếp" },
      { part: "したこと", meaning: "thể quá khứ した (đã làm) + こと (việc) → việc đã trực tiếp làm qua" },
    ],
  },
  "nv-n15": {
    reading: "つかうおかねのけいかく",
    meaningDetail:
      "Khoản tiền dự trù sẵn trong kế hoạch chi tiêu cho chuyến đi, dự án hay mua sắm (tương đương 予算).",
    parts: [
      { part: "使うお金", reading: "つかうおかね", hanViet: "SỬ KIM", meaning: "số tiền dự định sẽ chi dùng" },
      { part: "の計画", reading: "のけいかく", hanViet: "KẾ HOẠCH", meaning: "bản dự trù, kế hoạch phân bổ" },
    ],
  },
  "nv-n16": {
    reading: "そういうながれ・うごき",
    meaningDetail:
      "Chiều hướng chung đang nghiêng về một phía trong xã hội hoặc số liệu (tương đương 傾向 — rất hay gặp ở bài Đọc hiểu N3).",
    parts: [
      { part: "そういう", meaning: "như thế, theo kiểu đó" },
      { part: "流れ", reading: "ながれ", hanViet: "LƯU", meaning: "dòng chảy, trào lưu chung" },
      { part: "動き", reading: "うごき", hanViet: "ĐỘNG", meaning: "chuyển động, xu thế dịch chuyển" },
    ],
  },

  // =========================================================================
  // 4. PHÓ TỪ & TỪ LÁY SIÊU TỦ N3 (14 TỪ)
  // =========================================================================
  "nv-a1": {
    reading: "めったにないきかいなのに",
    meaningDetail:
      "Nhấn mạnh cơ hội hiếm có/công sức bỏ ra đáng quý nên muốn tận dụng triệt để hoặc thấy tiếc nếu bỏ lỡ (tương đương せっかく).",
    parts: [
      { part: "めったにない", meaning: "hiếm khi có được" },
      { part: "機会", reading: "きかい", hanViet: "CƠ HỘI", meaning: "cơ hội, dịp may" },
      { part: "なのに", meaning: "thế mà / đã vậy thì (nhấn mạnh sự trân trọng cơ hội)" },
    ],
  },
  "nv-a2": {
    reading: "そのためにとくべつに",
    meaningDetail:
      "Không phải tiện đường mà cố công bỏ thời gian/sức lực riêng vì một mục đích cụ thể (tương đương わざわざ).",
    parts: [
      { part: "そのため", meaning: "vì riêng việc đó, vì mục đích đó" },
      { part: "に", meaning: "trợ từ chỉ mục đích" },
      { part: "特別に", reading: "とくべつに", hanViet: "ĐẶC BIỆT", meaning: "một cách đặc biệt, riêng biệt" },
    ],
  },
  "nv-a3": {
    reading: "たまたま",
    meaningDetail:
      "Xảy ra một cách ngẫu nhiên hoàn toàn không hẹn trước hay tính toán trước (tương đương 偶然 trong văn nói).",
    parts: [
      { part: "たまたま", meaning: "từ láy thuần Nhật: tình cờ, ngẫu nhiên trùng hợp (hay đi với gặp mặt/sự việc bất ngờ)" },
    ],
  },
  "nv-a4": {
    reading: "きおくでは・たぶん",
    meaningDetail:
      "Biểu thị sự không chắc 100% mà dựa vào trí nhớ mơ hồ của bản thân: 'nếu tôi nhớ không nhầm thì...' (tương đương phó từ 確か).",
    parts: [
      { part: "記憶では", reading: "きおくでは", hanViet: "KÝ ỨC", meaning: "記憶 (trí nhớ) + では (theo như) → theo trí nhớ của tôi thì" },
      { part: "たぶん", meaning: "có lẽ, chắc là (thường đi cuối câu với 〜と思います)" },
    ],
  },
  "nv-a5": {
    reading: "ぜったいに〜ない",
    meaningDetail:
      "Phủ định tuyệt đối ở mức cao nhất, khẳng định dứt khoát sẽ không bao giờ xảy ra (tương đương 決して〜ない).",
    parts: [
      { part: "絶対", reading: "ぜったい", hanViet: "TUYỆT ĐỐI", meaning: "絶 (dứt hẳn) + 対 (so sánh) → tuyệt đối, không gì lay chuyển" },
      { part: "に〜ない", meaning: "phó từ luôn bắt buộc đi kèm đuôi phủ định 〜ない ở cuối câu" },
    ],
  },
  "nv-a6": {
    reading: "ほとんど〜ない",
    meaningDetail:
      "Tần suất cực kỳ thấp, gần như không bao giờ xảy ra (tương đương めったに〜ない).",
    parts: [
      { part: "ほとんど", meaning: "hầu như, gần như toàn bộ" },
      { part: "〜ない", meaning: "kết hợp phủ định → hầu như không, cực kỳ hiếm khi" },
    ],
  },
  "nv-a7": {
    reading: "じゅうぶんに",
    meaningDetail:
      "Lượng hoặc thời gian dư dả, dồi dào, đầy đặn tạo cảm giác thỏa mãn (tương đương たっぷり).",
    parts: [
      { part: "十分", reading: "じゅうぶん", hanViet: "THẬP PHÂN", meaning: "đủ 10/10 phần, trọn vẹn không thiếu" },
      { part: "に", meaning: "trợ từ tạo phó từ → một cách đầy đủ, dư dả" },
    ],
  },
  "nv-a8": {
    reading: "しずかに・やさしく",
    meaningDetail:
      "Thực hiện động tác thật nhẹ nhàng, khẽ khàng để không gây tiếng động hay làm giật mình (tương đương そっと).",
    parts: [
      { part: "静かに", reading: "しずかに", hanViet: "TĨNH", meaning: "lặng lẽ, không gây tiếng ồn" },
      { part: "優しく", reading: "やさしく", hanViet: "ƯU", meaning: "dịu dàng, nhẹ tay" },
    ],
  },
  "nv-a9": {
    reading: "きづかずに・ふちゅういで",
    meaningDetail:
      "Vô tình mắc lỗi (quên đồ, lỡ lời) do phút chốc lơ đễnh, không chú ý chứ không hề cố ý (tương đương うっかり).",
    parts: [
      { part: "気づかずに", reading: "きづかずに", hanViet: "KHÍ", meaning: "気づく (nhận ra) + ずに (mà không) → mà không hề hay biết" },
      { part: "不注意で", reading: "ふちゅういで", hanViet: "BẤT CHÚ Ý", meaning: "不 (không) + 注意 (chú ý) + で (vì) → do sơ suất, lơ đễnh" },
    ],
  },
  "nv-a10": {
    reading: "めいかくに・わかりやすく",
    meaningDetail:
      "Rõ ràng rành mạch, nhìn thấy/nghe thấy hoặc trình bày rất rõ không mập mờ (tương đương はっきり).",
    parts: [
      { part: "明確に", reading: "めいかくに", hanViet: "MINH XÁC", meaning: "明 (sáng rõ) + 確 (chắc chắn) → rõ ràng, chuẩn xác" },
      { part: "わかりやすく", meaning: "phó từ của 分かりやすい → một cách dễ hiểu, mạch lạc" },
    ],
  },
  "nv-a11": {
    reading: "あんしんする",
    meaningDetail:
      "Cảm giác nhẹ nhõm, trút bỏ được gánh nặng lo âu hay căng thẳng sau khi mọi chuyện ổn thỏa (tương đương ほっとする).",
    parts: [
      { part: "安", reading: "あん", hanViet: "AN", meaning: "bình an, yên ổn" },
      { part: "心", reading: "しん", hanViet: "TÂM", meaning: "tấm lòng → 安心する = yên tâm, nhẹ lòng" },
    ],
  },
  "nv-a12": {
    reading: "ざんねんにおもう",
    meaningDetail:
      "Cảm thấy tiếc nuối, hụt hẫng, mất tinh thần vì kỳ vọng không thành hiện thực (tương đương がっかりする).",
    parts: [
      { part: "残念", reading: "ざんねん", hanViet: "TÀN NIỆM", meaning: "đáng tiếc, tiếc nuối" },
      { part: "に思う", reading: "におもう", hanViet: "TƯ", meaning: "cảm thấy trong lòng → cảm thấy tiếc nuối, thất vọng" },
    ],
  },
  "nv-a13": {
    reading: "きれいに・さわやかに",
    meaningDetail:
      "Trạng thái sạch gọn không còn thứ thừa thãi, hoặc tâm trạng/đầu óc thông suốt nhẹ nhõm hẳn (tương đương すっきり).",
    parts: [
      { part: "きれいに", meaning: "sạch sẽ, ngăn nắp, gọn gàng (Kanji 綺麗に)" },
      { part: "爽やかに", reading: "さわやかに", hanViet: "SẢNG", meaning: "tươi mát, sảng khoái, nhẹ nhõm" },
    ],
  },
  "nv-a14": {
    reading: "さわやか・まったく〜ない",
    meaningDetail:
      "Có 2 nghĩa lớn hay bẫy trong N3: (1) cảm giác mát mẻ/vị thanh đạm (さわやか), (2) đi với phủ định nghĩa là hoàn toàn không hiểu/không biết gì (全く〜ない).",
    parts: [
      { part: "さわやか", meaning: "sảng khoái, thanh mát, không ngấy (về tắm rửa, vị ăn)" },
      { part: "全く〜ない", reading: "まったく〜ない", hanViet: "TOÀN", meaning: "hoàn toàn không chút nào (vd: さっぱり分からない = chịu thua, chả hiểu gì)" },
    ],
  },

  // =========================================================================
  // 5. KATAKANA ĐỒNG NGHĨA HAY RA TRONG ĐỀ N3 (10 TỪ)
  // =========================================================================
  "nv-k1": {
    reading: "よてい",
    meaningDetail:
      "Lịch trình, kế hoạch đã sắp xếp sẵn cho thời gian sắp tới (tương đương スケジュール).",
    parts: [
      { part: "予", reading: "よ", hanViet: "DỰ", meaning: "định trước, chuẩn bị trước" },
      { part: "定", reading: "てい", hanViet: "ĐỊNH", meaning: "quyết định, ấn định → 予定 = dự định, lịch trình" },
    ],
  },
  "nv-k2": {
    reading: "おおきさ",
    meaningDetail:
      "Độ lớn nhỏ, kích thước hoặc cỡ quần áo, giày dép, vật dụng (tương đương サイズ).",
    parts: [
      { part: "大きい", reading: "おおきい", hanViet: "ĐẠI", meaning: "to, lớn" },
      { part: "〜さ", meaning: "hậu tố biến tính từ đuôi -i thành danh từ chỉ độ đo → 大きさ = kích cỡ" },
    ],
  },
  "nv-k3": {
    reading: "だいどころ",
    meaningDetail:
      "Không gian nấu nướng trong nhà. キッチン là từ Katakana hiện đại, 台所 là từ thuần Nhật/Hán truyền thống cùng nghĩa.",
    parts: [
      { part: "台", reading: "だい", hanViet: "ĐÀI", meaning: "bệ, bàn bếp để sơ chế thức ăn" },
      { part: "所", reading: "どころ", hanViet: "SỞ", meaning: "nơi chốn (biến âm と→ど) → 台所 = gian bếp" },
    ],
  },
  "nv-k4": {
    reading: "とりけし",
    meaningDetail:
      "Hành động rút lại, hủy bỏ đặt phòng, vé máy bay, hợp đồng hay lịch hẹn đã đăng ký trước đó (tương đương キャンセル).",
    parts: [
      { part: "取り", reading: "とり", hanViet: "THỦ", meaning: "lấy lại, rút lại" },
      { part: "消し", reading: "けし", hanViet: "TIÊU", meaning: "xóa bỏ (gốc 消す) → 取り消し = sự hủy bỏ" },
    ],
  },
  "nv-k5": {
    reading: "じょげん・ちゅうこく",
    meaningDetail:
      "Lời khuyên nhủ, góp ý bổ ích giúp đối phương xử lý vấn đề tốt hơn (tương đương アドバイス).",
    parts: [
      { part: "助言", reading: "じょげん", hanViet: "TRỢ NGÔN", meaning: "助 (giúp đỡ) + 言 (lời nói) → lời khuyên hỗ trợ" },
      { part: "忠告", reading: "ちゅうこく", hanViet: "TRUNG CÁO", meaning: "忠 (chân thành) + 告 (báo cho biết) → lời khuyên chân thành/cảnh báo" },
    ],
  },
  "nv-k6": {
    reading: "もんだい・もめごと",
    meaningDetail:
      "Sự cố trục trặc kỹ thuật hoặc xích mích, rắc rối phát sinh bất ngờ (tương đương トラブル).",
    parts: [
      { part: "問題", reading: "もんだい", hanViet: "VẤN ĐỀ", meaning: "vấn đề, trục trặc cần xử lý" },
      { part: "もめごと", meaning: "もめる (tranh cãi/rắc rối) + こと (chuyện, biến âm ご) → chuyện xích mích, rắc rối" },
    ],
  },
  "nv-k7": {
    reading: "ちょうさ",
    meaningDetail:
      "Việc thu thập ý kiến, khảo sát số liệu từ nhiều người để tổng hợp đánh giá (tương đương アンケート).",
    parts: [
      { part: "調", reading: "ちょう", hanViet: "ĐIỀU", meaning: "tìm hiểu, kiểm tra (gốc 調べる)" },
      { part: "査", reading: "さ", hanViet: "TRA", meaning: "tra xét kỹ lưỡng → 調査 = cuộc điều tra, khảo sát" },
    ],
  },
  "nv-k8": {
    reading: "たしかめる・かくにんする",
    meaningDetail:
      "Rà soát lại từng mục để bảo đảm chính xác, không bị lỗi hay sót (tương đương チェックする).",
    parts: [
      { part: "確かめる", reading: "たしかめる", hanViet: "XÁC", meaning: "kiểm tra lại cho chắc chắn" },
      { part: "確認する", reading: "かくにんする", hanViet: "XÁC NHẬN", meaning: "xác nhận lại thông tin/trạng thái" },
    ],
  },
  "nv-k9": {
    reading: "いんしょう",
    meaningDetail:
      "Ấn tượng, hình ảnh còn lưu lại trong tâm trí về một người, địa điểm hay sản phẩm (tương đương イメージ).",
    parts: [
      { part: "印", reading: "いん", hanViet: "ẤN", meaning: "dấu ấn in hằn lại" },
      { part: "象", reading: "しょう", hanViet: "TƯỢNG", meaning: "hình tượng, dáng vẻ → 印象 = ấn tượng" },
    ],
  },
  "nv-k10": {
    reading: "ちょうし",
    meaningDetail:
      "Nhịp điệu đều đặn, phong độ hoặc trạng thái vận hành nhịp nhàng của cơ thể/sinh hoạt (tương đương リズム trong 生活リズム).",
    parts: [
      { part: "調", reading: "ちょう", hanViet: "ĐIỀU", meaning: "điều hòa, âm điệu, trạng thái" },
      { part: "子", reading: "し", hanViet: "TỬ", meaning: "hậu tố danh từ → 調子 = nhịp điệu, tình trạng, phong độ" },
    ],
  },
};
