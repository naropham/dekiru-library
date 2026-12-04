import type { VerbFormKey, VerbFormPattern } from "./conjugation";

/**
 * Comprehensive JLPT N3 & N2 grammar patterns for all 13 verb forms.
 * Merged with FORM_PATTERNS (N5-N3) to form a complete N5 -> N2 reference.
 */
export const FORM_PATTERNS_N3_N2: Record<VerbFormKey, VerbFormPattern[]> = {
  // =========================================================================
  // 1. THỂ TỪ ĐIỂN (辞書形) — +11 mẫu N3–N2
  // =========================================================================
  dict: [
    {
      pattern: "Vる + べきだ / べきではない",
      meaning: "Nên / Phải làm gì (nghĩa vụ đạo đức, lẽ đương nhiên)",
      level: "N3",
      explanation:
        "Diễn tả lời khuyên mạnh hoặc nghĩa vụ theo lẽ phải xã hội. Ngoại lệ đặc biệt: động từ する có thể dùng cả するべきだ lẫn すべきだ.",
      exampleJp: "約束は必ず守るべきです。",
      exampleKana: "やくそくは かならず まもる べきです。",
      exampleVi: "Lời hứa thì nhất định phải giữ.",
    },
    {
      pattern: "Vる + わけだ / わけではない",
      meaning: "Thảo nào / Không hẳn là...",
      level: "N3",
      explanation:
        "Vるわけだ nêu kết luận hợp lý từ dữ kiện có sẵn ('hèn gì / đương nhiên là'); Vるわけではない dùng để phủ định một phần ('không hẳn là...').",
      exampleJp: "高いからといって、必ずおいしいわけではない。",
      exampleKana: "たかいからと いって、かならず おいしい わけでは ない。",
      exampleVi: "Không phải cứ đắt thì nhất định là ngon.",
    },
    {
      pattern: "Vる + たびに",
      meaning: "Mỗi lần... thì lại...",
      level: "N3",
      explanation:
        "Diễn tả mỗi khi hành động vế trước lặp lại thì kết quả/cảm xúc ở vế sau cũng luôn xảy ra tương tự.",
      exampleJp: "この曲を聞くたびに、高校時代を思い出す。",
      exampleKana: "この きょくを きく たびに、こうこうじだいを おもいだす。",
      exampleVi: "Mỗi lần nghe bản nhạc này tôi lại nhớ về thời cấp ba.",
    },
    {
      pattern: "Vる + ついでに",
      meaning: "Nhân tiện... thì làm luôn...",
      level: "N3",
      explanation:
        "Nhân dịp làm hành động chính V1 thì tiện thể làm luôn việc phụ V2 để tiết kiệm công sức (dùng được cả Vる và Vた).",
      exampleJp: "スーパーへ行くついでに、はがきを出してきて。",
      exampleKana: "すーぱーへ いく ついでに、はがきを だして きて。",
      exampleVi: "Nhân tiện đi siêu thị thì gửi bưu thiếp giúp anh nhé.",
    },
    {
      pattern: "Vる + ことがある",
      meaning: "Thỉnh thoảng / Đôi khi có lúc...",
      level: "N3",
      explanation:
        "Khác với Vたことがある (đã từng), Vる + ことがある (thường đi với たまに, 時々) diễn tả sự việc đôi khi vẫn xảy ra.",
      exampleJp: "忙しいときは、昼ごはんを食べないこともある。",
      exampleKana: "いそがしい ときは、ひるごはんを たべない ことも ある。",
      exampleVi: "Những lúc bận rộn, thỉnh thoảng tôi cũng bỏ bữa trưa.",
    },
    {
      pattern: "Vる + 一方だ (いっぽうだ)",
      meaning: "Ngày càng... theo một chiều hướng không ngừng",
      level: "N2",
      explanation:
        "Đi với các động từ chỉ sự biến đổi (増える, 減る, 悪化する, 上がる, 下がる) để nhấn mạnh xu hướng tăng/giảm liên tục theo một chiều.",
      exampleJp: "最近、物価は上がる一方だ。",
      exampleKana: "さいきん、ぶっかは あがる いっぽうだ。",
      exampleVi: "Gần đây vật giá chỉ có tăng lên mãi không ngừng.",
    },
    {
      pattern: "Vる + ことはない",
      meaning: "Không cần thiết phải... đâu",
      level: "N2",
      explanation:
        "Khuyên nhủ, trấn an đối phương rằng không việc gì phải làm hành động đó (tương tự ～なくてもいい nhưng mang sắc thái khuyên giải mạnh hơn).",
      exampleJp: "まだ時間はたっぷりあるから、急ぐことはないよ。",
      exampleKana: "まだ じかんは たっぷり あるから、いそぐ ことは ないよ。",
      exampleVi: "Thời gian vẫn còn dư dả lắm, không việc gì phải vội đâu.",
    },
    {
      pattern: "Vる + にあたって / に際して",
      meaning: "Nhân dịp / Trước khi bắt đầu (sự kiện trọng đại)",
      level: "N2",
      explanation:
        "Văn phong trang trọng dùng trong bài phát biểu, lễ khai mạc, khởi nghiệp, bắt đầu dự án lớn.",
      exampleJp: "新しいプロジェクトを始めるにあたって、一言ご挨拶申し上げます。",
      exampleKana: "あたらしい ぷろじぇくとを はじめるに あたって、ひとこと ごあいさつ もうしあげます。",
      exampleVi: "Nhân dịp khởi động dự án mới, tôi xin đôi lời phát biểu chào mừng.",
    },
    {
      pattern: "Vる + に限る (にかぎる)",
      meaning: "Không gì bằng... / Là nhất",
      level: "N2",
      explanation:
        "Khẳng định theo quan điểm chủ quan của người nói rằng phương án/hành động đó là tốt nhất trong hoàn cảnh đang xét.",
      exampleJp: "風邪をひいたときは、暖かくして早く寝るに限る。",
      exampleKana: "かぜを ひいた ときは、あたたかくして はやく ねるに かぎる。",
      exampleVi: "Lúc bị cảm thì không gì bằng giữ ấm rồi đi ngủ sớm.",
    },
    {
      pattern: "Vる + ものだ / ものではない",
      meaning: "Vốn dĩ là / Không nên làm (đạo lý chung)",
      level: "N2",
      explanation:
        "Nêu lên lẽ thường, quy tắc ứng xử xã hội hoặc lời khuyên mang tính đạo đức phổ quát (VD: 人の悪口を言うものではない).",
      exampleJp: "お年寄りには親切にするものです。",
      exampleKana: "おとしよりには しんせつに する ものです。",
      exampleVi: "Đối với người lớn tuổi thì vốn dĩ phải cư xử tử tế.",
    },
    {
      pattern: "Vる + に違いない (にちがいない)",
      meaning: "Chắc chắn là... (suy đoán tự tin cao)",
      level: "N2",
      explanation:
        "Thể hiện niềm tin chắc chắn của người nói dựa trên trực giác hoặc căn cứ (mang sắc thái chủ quan hơn ～はずだ).",
      exampleJp: "あのチームはきっと優勝するに違いない。",
      exampleKana: "あの ちーむは きっと ゆうしょうするに ちがいない。",
      exampleVi: "Đội bóng đó chắc chắn sẽ giành chức vô địch.",
    },
  ],

  // =========================================================================
  // 2. THỂ ます (Gốc bỏ ます) — +12 mẫu N3–N2
  // =========================================================================
  masu: [
    {
      pattern: "V(bỏ ます) + かける",
      meaning: "Đang làm dở dang / Sắp sửa...",
      level: "N3",
      explanation:
        "Diễn tả hành động đã bắt đầu nhưng chưa xong (読みかけの本 = cuốn sách đọc dở) hoặc sắp sửa xảy ra ngay tức thì (溺れかける = suýt chết đuối).",
      exampleJp: "テーブルの上に読みかけの本が置いてある。",
      exampleKana: "てーぶるの うえに よみかけの ほんが おいて ある。",
      exampleVi: "Trên bàn có đặt một cuốn sách đang đọc dở.",
    },
    {
      pattern: "V(bỏ ます) + きる / きれない",
      meaning: "Làm hết trọn vẹn / Không thể làm hết nổi",
      level: "N3",
      explanation:
        "～きる nhấn mạnh thực hiện đến tận cùng (走りきる = chạy hết chặng); ～きれない nghĩa là nhiều/khó quá không thể xử lý hết (食べきれない = ăn không hết).",
      exampleJp: "料理が多すぎて、全部食べきれませんでした。",
      exampleKana: "りょうりが おおすぎて、ぜんぶ たべきれませんでした。",
      exampleVi: "Đồ ăn nhiều quá nên tôi không thể ăn hết nổi.",
    },
    {
      pattern: "V(bỏ ます) + だす",
      meaning: "Bỗng nhiên bắt đầu... (đột ngột)",
      level: "N3",
      explanation:
        "Khác với ～始める (bắt đầu có kế hoạch), ～だす diễn tả hành động đột ngột bùng phát bất ngờ (降りだす = bỗng đổ mưa, 笑い出す = bật cười).",
      exampleJp: "さっきまで晴れていたのに、急に雨が降り出しました。",
      exampleKana: "さっきまで はれていたのに、きゅうに あめが ふりだしました。",
      exampleVi: "Mới nãy trời còn nắng mà bỗng dưng đổ mưa ào xuống.",
    },
    {
      pattern: "V(bỏ ます) + 直す (なおす)",
      meaning: "Làm lại từ đầu cho tốt / đúng hơn",
      level: "N3",
      explanation:
        "Thực hiện lại hành động một lần nữa để sửa sai hoặc cải thiện chất lượng (書き直す = viết lại, 考え直す = suy nghĩ lại).",
      exampleJp: "間違いが多かったので、レポートを書き直しました。",
      exampleKana: "まちがいが おおかったので、れぽーとを かきなおしました。",
      exampleVi: "Vì có nhiều lỗi sai quá nên tôi đã viết lại bài báo cáo.",
    },
    {
      pattern: "V(bỏ ます) + がちだ",
      meaning: "Hay có xu hướng / Dễ bị... (thường tiêu cực)",
      level: "N3",
      explanation:
        "Diễn tả khuynh hướng dễ lặp đi lặp lại một trạng thái không mong muốn (忘れがち = hay quên, 遅れがち = hay đến muộn).",
      exampleJp: "忙しくなると、運動不足になりがちだ。",
      exampleKana: "いそがしく なると、うんどうぶそくに なりがちだ。",
      exampleVi: "Hễ bận rộn là người ta rất dễ rơi vào tình trạng thiếu vận động.",
    },
    {
      pattern: "V(bỏ ます) + っぱなし",
      meaning: "Cứ để mặc nguyên trạng thái không thu dọn/tắt",
      level: "N3",
      explanation:
        "Mang sắc thái phàn nàn, chê trách về việc làm xong mà bỏ mặc không tắt/đóng/cất (つけっぱなし = bật suốt, 開けっぱなし = mở toang).",
      exampleJp: "テレビをつけっぱなしにして寝てしまった。",
      exampleKana: "てれびを つけっぱなしに して ねて しまった。",
      exampleVi: "Tôi cứ để tivi bật suốt như vậy rồi ngủ quên mất.",
    },
    {
      pattern: "V(bỏ ます) + つつある",
      meaning: "Đang dần dần chuyển biến theo hướng...",
      level: "N2",
      explanation:
        "Văn viết trang trọng (báo chí, tin tức) diễn tả quá trình biến đổi đang diễn ra từng bước một (tương đương ～てきている nhưng trang trọng hơn).",
      exampleJp: "景気は少しずつ回復しつつある。",
      exampleKana: "けいきは すこしずつ かいふくしつつ ある。",
      exampleVi: "Nền kinh tế đang từng bước phục hồi dần.",
    },
    {
      pattern: "V(bỏ ます) + かねる",
      meaning: "Khó lòng mà... / Không thể (từ chối lịch sự)",
      level: "N2",
      explanation:
        "Cách từ chối rất lịch sự trong môi trường công sở, dịch vụ vì lý do quy định hoặc hoàn cảnh không cho phép (分かりかねます, お受けしかねます).",
      exampleJp: "その件については、私には分かりかねます。",
      exampleKana: "その けんに ついては、わたしには わかりかねます。",
      exampleVi: "Về vấn đề đó, e rằng tôi khó lòng trả lời được ạ.",
    },
    {
      pattern: "V(bỏ ます) + かねない",
      meaning: "Có nguy cơ / E rằng rất dễ xảy ra (kết quả xấu)",
      level: "N2",
      explanation:
        "Cảnh báo rằng nếu cứ tiếp tục tình trạng hiện tại thì rất có khả năng dẫn đến một hậu quả nghiêm trọng, bất lợi.",
      exampleJp: "そんなにスピードを出したら、事故を起こしかねない。",
      exampleKana: "そんなに すぴーどを だしたら、じこを おこしかねない。",
      exampleVi: "Chạy tốc độ nhanh như thế thì rất có nguy cơ gây tai nạn đấy.",
    },
    {
      pattern: "V(bỏ ます) + 気味 (ぎみ)",
      meaning: "Hơi có dấu hiệu / Có vẻ hơi...",
      level: "N2",
      explanation:
        "Diễn tả cảm giác hoặc triệu chứng nhẹ mới chớm xuất hiện (疲れ気味 = hơi mệt, 遅れ気味 = có dấu hiệu hơi chậm tiến độ).",
      exampleJp: "最近、仕事が忙しくて少し疲れ気味です。",
      exampleKana: "さいきん、しごとが いそがしくて すこし つかれぎみです。",
      exampleVi: "Gần đây công việc bận rộn nên tôi hơi có dấu hiệu mệt mỏi.",
    },
    {
      pattern: "V(bỏ ます) + 次第 (しだい)",
      meaning: "Ngay sau khi... thì lập tức...",
      level: "N2",
      explanation:
        "Văn phong lịch sự (email công việc, thông báo) diễn tả hành động vế sau sẽ được tiến hành ngay tức khắc khi vế trước hoàn tất. Vế sau không dùng quá khứ.",
      exampleJp: "結果が分かり次第、すぐにご連絡いたします。",
      exampleKana: "けっかが わかりしだい、すぐに ごれんらく いたします。",
      exampleVi: "Ngay khi có kết quả, tôi sẽ lập tức liên hệ với quý khách.",
    },
    {
      pattern: "V(bỏ ます) + 得る (うる / える) ・ 得ない (えない)",
      meaning: "Có khả năng xảy ra / Hoàn toàn không thể xảy ra",
      level: "N2",
      explanation:
        "Văn viết logic, học thuật biểu thị khả năng tồn tại về mặt lý thuyết. Lưu ý cách đọc: khẳng định đọc うる hoặc える, phủ định luôn đọc えない (あり得ない).",
      exampleJp: "どんなに注意しても、ミスは起こり得る。",
      exampleKana: "どんなに ちゅういしても、みすは おこりうる。",
      exampleVi: "Dù có cẩn thận đến mấy thì sai sót vẫn có khả năng xảy ra.",
    },
  ],

  // =========================================================================
  // 3. THỂ ない (ない形) — +9 mẫu N3–N2
  // =========================================================================
  nai: [
    {
      pattern: "V(ない bỏ ない) + ずに",
      meaning: "Mà không làm... (dạng trang trọng của ～ないで)",
      level: "N3",
      explanation:
        "Cách nói trang trọng, văn viết hơn của Vないで. Lưu ý ngoại lệ duy nhất: động từ する đổi thành せずに (KHÔNG dùng しずに).",
      exampleJp: "今朝は朝ごはんを食べずに会社へ行った。",
      exampleKana: "けさは あさごはんを たべずに かいしゃへ いった。",
      exampleVi: "Sáng nay tôi đã đi làm mà không ăn sáng.",
    },
    {
      pattern: "Vない + で済む (ですむ)",
      meaning: "Không cần phải làm... mà vẫn ổn thỏa",
      level: "N3",
      explanation:
        "Diễn tả việc may mắn tránh được một phiền phức, tổn thất hoặc hành động không mong muốn (入院しないで済んだ = may không phải nhập viện).",
      exampleJp: "軽いけがだったので、手術をしないで済んだ。",
      exampleKana: "かるい けがだったので、しゅじゅつを しないで すんだ。",
      exampleVi: "Vì chỉ bị thương nhẹ nên may mắn không cần phải phẫu thuật.",
    },
    {
      pattern: "V(ない bỏ ない) + ずにはいられない",
      meaning: "Không kìm lòng nổi / Không thể không làm",
      level: "N2",
      explanation:
        "Diễn tả cảm xúc hay phản xạ tự nhiên trào dâng khiến bản thân không thể kìm chế được (笑わずにはいられない = không nhịn cười nổi). する → せずにはいられない.",
      exampleJp: "その映画を見て、泣かずにはいられなかった。",
      exampleKana: "その えいがを みて、なかずには いられなかった。",
      exampleVi: "Xem bộ phim đó xong tôi không sao kìm được nước mắt.",
    },
    {
      pattern: "Vない + ことはない / こともない",
      meaning: "Không phải là không... (khẳng định dè dặt)",
      level: "N2",
      explanation:
        "Phủ định 2 lần để đưa ra sự khẳng định nhẹ nhàng, có điều kiện ('nếu cố thì cũng được, nhưng không hoàn toàn dễ dàng').",
      exampleJp: "歩いて行けないことはないが、30分ぐらいかかる。",
      exampleKana: "あるいて いけない ことは ないが、さんじゅっぷんぐらい かかる。",
      exampleVi: "Không phải là không đi bộ được, nhưng mất khoảng 30 phút đấy.",
    },
    {
      pattern: "Vない + ことには～ない",
      meaning: "Nếu không làm A thì không thể B",
      level: "N2",
      explanation:
        "Nhấn mạnh điều kiện tiên quyết bắt buộc: nếu chưa thực hiện A thì kết quả B chắc chắn không xảy ra. Vế sau luôn mang nghĩa phủ định.",
      exampleJp: "実際にやってみないことには、できるかどうか分からない。",
      exampleKana: "じっさいに やってみない ことには、できるか どうか わからない。",
      exampleVi: "Nếu không thử làm thực tế thì không thể biết có làm được hay không.",
    },
    {
      pattern: "Vない + わけにはいかない",
      meaning: "Không thể không làm (vì trách nhiệm / lẽ thường)",
      level: "N2",
      explanation:
        "Dù bản thân không muốn nhưng vì quy tắc xã hội, lời hứa hay trách nhiệm nên bắt buộc phải làm. (Phân biệt: Vるわけにはいかない = không thể làm được).",
      exampleJp: "大切な会議なので、熱があっても出席しないわけにはいかない。",
      exampleKana: "たいせつな かいぎなので、ねつが あっても しゅっせきしない わけには いかない。",
      exampleVi: "Vì là cuộc họp quan trọng nên dù bị sốt tôi cũng không thể không tham dự.",
    },
    {
      pattern: "V(ない bỏ ない) + ざるを得ない (ざるをえない)",
      meaning: "Đành phải / Buộc lòng phải (không còn cách nào khác)",
      level: "N2",
      explanation:
        "Văn phong trang trọng diễn tả sự bất đắc dĩ phải làm vì hoàn cảnh ép buộc. Ngoại lệ đặc biệt: する → せざるを得ない.",
      exampleJp: "台風が近づいているので、試合を中止せざるを得ない。",
      exampleKana: "たいふうが ちかづいているので、しあいを ちゅうし せざるを えない。",
      exampleVi: "Vì bão đang đến gần nên chúng tôi buộc lòng phải hủy trận đấu.",
    },
    {
      pattern: "Vない + ではいられない",
      meaning: "Không thể chịu nổi nếu không làm...",
      level: "N2",
      explanation:
        "Gần nghĩa với ～ずにはいられない nhưng dùng dạng Vない + ではいられない, mang sắc thái mềm mại và gần văn nói hơn một chút.",
      exampleJp: "困っている人を見ると、手伝わないではいられない。",
      exampleKana: "こまっている ひとを みると、てつだわないでは いられない。",
      exampleVi: "Hễ thấy người gặp khó khăn là tôi không thể đứng nhìn mà không giúp.",
    },
    {
      pattern: "Vない + までも",
      meaning: "Dù không đến mức... nhưng ít ra cũng...",
      level: "N2",
      explanation:
        "Thừa nhận không cần đạt mức độ cao ở vế trước, nhưng nhấn mạnh ít nhất cũng cần mức độ tối thiểu ở vế sau.",
      exampleJp: "毎日話さないまでも、週に一度は電話してほしい。",
      exampleKana: "まいにち はなさない までも、しゅうに いちどは でんわして ほしい。",
      exampleVi: "Dù không đến mức nói chuyện mỗi ngày, nhưng ít ra mỗi tuần hãy gọi điện một lần nhé.",
    },
  ],

  // =========================================================================
  // 4. THỂ た (た形) — +9 mẫu N3–N2
  // =========================================================================
  ta: [
    {
      pattern: "Vた + とたん (に)",
      meaning: "Ngay khoảnh khắc vừa mới... thì bất ngờ...",
      level: "N3",
      explanation:
        "Diễn tả ngay tích tắc sau khi hành động V1 xảy ra thì một sự việc bất ngờ (không có ý chí chủ ngữ) lập tức ập đến ở vế sau.",
      exampleJp: "立ち上がったとたん、めまいがした。",
      exampleKana: "たちあがった とたん、めまいが した。",
      exampleVi: "Ngay khoảnh khắc vừa đứng bật dậy thì tôi thấy chóng mặt.",
    },
    {
      pattern: "Vた + きり",
      meaning: "Kể từ khi... đến nay vẫn mãi (không thay đổi)",
      level: "N3",
      explanation:
        "Diễn tả một hành động xảy ra một lần trong quá khứ rồi từ đó trở đi không có sự tiếp diễn hay thay đổi nào nữa (thường đi với phủ định).",
      exampleJp: "彼とは3年前に会ったきり、連絡していない。",
      exampleKana: "かれとは さんねん まえに あったきり、れんらくして いない。",
      exampleVi: "Kể từ lần gặp anh ấy 3 năm trước đến nay tôi vẫn chưa liên lạc lại.",
    },
    {
      pattern: "Vた + ところ",
      meaning: "Khi thử làm... thì phát hiện ra kết quả...",
      level: "N3",
      explanation:
        "Khác với Vたところだ (vừa mới xong), Vたところ + vế sau diễn tả: sau khi thực hiện một hành động (hỏi, tra, khám...) thì nhận được kết quả/thông tin bất ngờ.",
      exampleJp: "病院で検査を受けたところ、どこも異常はなかった。",
      exampleKana: "びょういんで けんさを うけた ところ、どこも いじょうは なかった。",
      exampleVi: "Khi đi kiểm tra ở bệnh viện thì hóa ra chẳng có chỗ nào bất thường cả.",
    },
    {
      pattern: "Vた + ものだ (Hồi ức quá khứ)",
      meaning: "Trước đây đã từng hay... (hoài niệm)",
      level: "N3",
      explanation:
        "Nhớ lại những thói quen lặp đi lặp lại trong quá khứ (thường đi với 子供の頃, 昔, よく) kèm cảm xúc bồi hồi, hoài niệm.",
      exampleJp: "子供の頃、よくこの川で泳いだものだ。",
      exampleKana: "こどもの ころ、よく この かわで およいだ ものだ。",
      exampleVi: "Hồi nhỏ tôi từng rất hay bơi ở con sông này.",
    },
    {
      pattern: "Vた + あげく (に)",
      meaning: "Sau bao lâu... rốt cuộc lại dẫn đến (kết cục xấu)",
      level: "N2",
      explanation:
        "Sau một quá trình dài đầy cố gắng hoặc tranh cãi nhưng kết quả cuối cùng lại đáng thất vọng, không như mong đợi.",
      exampleJp: "長い時間悩んだあげく、留学を諦めることにした。",
      exampleKana: "ながい じかん なやんだ あげく、りゅうがくを あきらめる ことに した。",
      exampleVi: "Sau thời gian dài trăn trở, rốt cuộc tôi đành quyết định từ bỏ du học.",
    },
    {
      pattern: "Vた + 末に (すえに)",
      meaning: "Sau một quá trình dài cuối cùng cũng... (kết cục)",
      level: "N2",
      explanation:
        "Tương tự ～あげく nhưng dùng được cho cả kết quả TÍCH CỰC lẫn tiêu cực sau quá trình nỗ lực, bàn bạc kéo dài.",
      exampleJp: "家族で話し合った末に、引っ越すことに決めた。",
      exampleKana: "かぞくで はなしあった すえに、ひっこす ことに きめた。",
      exampleVi: "Sau khi gia đình bàn bạc kỹ lưỡng, cuối cùng chúng tôi đã quyết định chuyển nhà.",
    },
    {
      pattern: "Vた + ばかりに",
      meaning: "Chỉ tại lỡ... mà dẫn đến hậu quả tệ hại",
      level: "N2",
      explanation:
        "Nhấn mạnh một nguyên nhân nhỏ/duy nhất ở vế trước đã gây ra kết cục hối tiếc, bất lợi ở vế sau ('chỉ vì... mà ra nông nỗi này').",
      exampleJp: "小さなうそをついたばかりに、信用を失ってしまった。",
      exampleKana: "ちいさな うそを ついた ばかりに、しんようを うしなって しまった。",
      exampleVi: "Chỉ tại lỡ nói một lời nói dối nhỏ mà tôi đánh mất hết lòng tin.",
    },
    {
      pattern: "Vた + 甲斐がある (かいがある)",
      meaning: "Bõ công đã làm... / Đáng công sức",
      level: "N2",
      explanation:
        "Thể hiện sự hài lòng vì công sức bỏ ra ở vế trước đã mang lại thành quả xứng đáng. Phủ định: Vた甲斐がない (uổng công).",
      exampleJp: "毎日遅くまで練習した甲斐があって、試合に勝てた。",
      exampleKana: "まいにち おそくまで れんしゅうした かいが あって、しあいに かてた。",
      exampleVi: "Thật bõ công ngày nào cũng luyện tập tới khuya, đội tôi đã thắng trận.",
    },
    {
      pattern: "Vた + ところで",
      meaning: "Dù có làm... đi nữa thì cũng vô ích thôi",
      level: "N2",
      explanation:
        "Giả định rằng cho dù có thực hiện hành động đó thì kết quả cũng chẳng thay đổi hay không đạt được kỳ vọng (vế sau thường mang nghĩa phủ định/vô ích).",
      exampleJp: "今から急いだところで、最終電車には間に合わないよ。",
      exampleKana: "いまから いそいだ ところで、さいしゅうでんしゃには まにあわないよ。",
      exampleVi: "Bây giờ có chạy vội đi nữa thì cũng chẳng kịp chuyến tàu cuối đâu.",
    },
  ],

  // =========================================================================
  // 5. THỂ て (て形) — +10 mẫu N3–N2
  // =========================================================================
  te: [
    {
      pattern: "Vて + ばかりいる",
      meaning: "Suốt ngày chỉ toàn làm... (phàn nàn)",
      level: "N3",
      explanation:
        "Mang sắc thái phê phán, không hài lòng vì đối tượng chỉ lặp đi lặp lại mãi một hành động mà không chịu làm việc khác.",
      exampleJp: "弟は勉強しないで、ゲームをしてばかりいる。",
      exampleKana: "おとうとは べんきょうしないで、げーむを して ばかり いる。",
      exampleVi: "Em trai tôi chẳng chịu học hành, suốt ngày chỉ toàn chơi game.",
    },
    {
      pattern: "Vて + はじめて",
      meaning: "Phải đến khi làm... rồi mới lần đầu nhận ra",
      level: "N3",
      explanation:
        "Nhấn mạnh trước khi trải qua sự việc ở vế trước thì chưa hề hiểu, chỉ sau khi thực sự trải nghiệm rồi mới thấm thía.",
      exampleJp: "一人暮らしをしてはじめて、母の大変さが分かった。",
      exampleKana: "ひとりぐらしを して はじめて、ははの たいへんさが わかった。",
      exampleVi: "Phải đến khi sống tự lập một mình rồi tôi mới thấu hiểu nỗi vất vả của mẹ.",
    },
    {
      pattern: "Vて + しかたがない / しょうがない",
      meaning: "Vô cùng... / Không sao chịu nổi",
      level: "N3",
      explanation:
        "Diễn tả cảm xúc, cảm giác tự nhiên dâng trào mãnh liệt không thể kìm nén được (hay đi với động từ/tính từ cảm xúc như 気になる, 腹が立つ, 嬉しい).",
      exampleJp: "試験の結果が気になってしかたがない。",
      exampleKana: "しけんの けっかが きに なって しかたが ない。",
      exampleVi: "Tôi lo lắng đứng ngồi không yên về kết quả kỳ thi.",
    },
    {
      pattern: "Vて + たまらない",
      meaning: "Quá đỗi... đến không chịu nổi",
      level: "N2",
      explanation:
        "Mức độ cảm xúc hoặc cảm giác cơ thể còn mạnh hơn ～てしかたがない (会いたくてたまらない = nhớ muốn gặp đến phát điên).",
      exampleJp: "久しぶりに故郷の家族に会えて、嬉しくてたまらない。",
      exampleKana: "ひさしぶりに こきょうの かぞくに あえて、うれしくて たまらない。",
      exampleVi: "Lâu lắm mới được gặp lại gia đình ở quê, tôi vui sướng khôn xiết.",
    },
    {
      pattern: "Vて + ならない",
      meaning: "Vô cùng... / Tự nhiên cứ thấy... mãi không thôi",
      level: "N2",
      explanation:
        "Văn phong trang trọng hơn ～てたまらない, diễn tả cảm xúc hoặc suy nghĩ tự nhiên dâng lên trong lòng (思えてならない, 心配でならない).",
      exampleJp: "一人で行かせた子供が無事かどうか、心配でならない。",
      exampleKana: "ひとりで いかせた こどもが ぶじか どうか、しんぱいで ならない。",
      exampleVi: "Tôi cứ thấy lo lắng không yên chẳng biết đứa con đi một mình có bình an không.",
    },
    {
      pattern: "Vて + からでないと / からでなければ",
      meaning: "Nếu chưa làm xong A thì không thể B",
      level: "N2",
      explanation:
        "Nhấn mạnh thứ tự điều kiện nghiêm ngặt: bắt buộc phải hoàn tất xong A trước rồi mới có thể thực hiện B (vế sau luôn phủ định).",
      exampleJp: "実際に話を聞いてからでないと、判断できません。",
      exampleKana: "じっさいに はなしを きいてからで ないと、はんだん できません。",
      exampleVi: "Nếu chưa trực tiếp nghe câu chuyện thì tôi chưa thể phán đoán được.",
    },
    {
      pattern: "Vて + はいられない",
      meaning: "Không thể cứ ngồi yên / tiếp tục... được nữa",
      level: "N2",
      explanation:
        "Vì tình huống cấp bách hoặc tâm trạng nôn nóng nên không thể duy trì trạng thái nhàn nhã/trì hoãn ở vế trước thêm nữa.",
      exampleJp: "もうすぐ締め切りだから、のんびり休んではいられない。",
      exampleKana: "もうすぐ しめきりだから、のんびり やすんでは いられない。",
      exampleVi: "Sắp đến hạn chót rồi, không thể cứ thong thả nghỉ ngơi thế này được nữa.",
    },
    {
      pattern: "Vて + こそ",
      meaning: "Chính nhờ có làm... thì mới thực sự...",
      level: "N2",
      explanation:
        "Nhấn mạnh điều kiện cốt lõi mang lại giá trị đích thực ('chính khi trải qua A thì B mới thực sự có ý nghĩa').",
      exampleJp: "自分で働いてこそ、お金の大切さが分かるものだ。",
      exampleKana: "じぶんで はたらいて こそ、おかねの たいせつさが わかる ものだ。",
      exampleVi: "Chính khi tự mình đi làm rồi thì mới thực sự hiểu giá trị của đồng tiền.",
    },
    {
      pattern: "Vて + まで",
      meaning: "Đến mức phải làm cả... để mà...",
      level: "N2",
      explanation:
        "Nhấn mạnh sự cực đoan khi ai đó sẵn sàng làm một việc thái quá, phi lý ở vế trước chỉ để đạt mục đích ở vế sau.",
      exampleJp: "睡眠時間を削ってまで、ゲームをする必要はない。",
      exampleKana: "すいみんじかんを けずってまで、げーむを する ひつようは ない。",
      exampleVi: "Không cần thiết phải cắt xén cả giờ ngủ chỉ để chơi game như vậy.",
    },
    {
      pattern: "Vて + やまない",
      meaning: "Hằng mong / Vô cùng... không nguôi (trang trọng)",
      level: "N2",
      explanation:
        "Văn viết rất trang trọng dùng trong thư chúc mừng, diễn văn (願ってやまない = tha thiết cầu chúc, 感謝してやまない = vô cùng biết ơn).",
      exampleJp: "皆様のご健康とご活躍を心より願ってやみません。",
      exampleKana: "みなさまの ごけんこうと ごかつやくを こころより ねがって やみません。",
      exampleVi: "Tôi xin chân thành cầu chúc quý vị luôn dồi dào sức khỏe và thành công.",
    },
  ],

  // =========================================================================
  // 6. THỂ KHẢ NĂNG (可能形) — +5 mẫu N3–N2
  // =========================================================================
  potential: [
    {
      pattern: "V(可能形ない) + こともない",
      meaning: "Cũng không phải là hoàn toàn không thể...",
      level: "N2",
      explanation:
        "Kết hợp Thể Khả năng phủ định + こともない để xác nhận khả năng một cách thận trọng ('nếu cố gắng thì vẫn có thể làm được').",
      exampleJp: "頑張れば、1年でN2に合格できないこともない。",
      exampleKana: "がんばれば、いちねんで えぬにに ごうかくできない ことも ない。",
      exampleVi: "Nếu cố gắng thì cũng không phải là không thể đỗ N2 trong 1 năm.",
    },
    {
      pattern: "V(可能形) + ものなら",
      meaning: "Nếu mà có thể làm được... thì (giả định khó xảy ra)",
      level: "N2",
      explanation:
        "Đặt giả thiết về một điều mà thực tế gần như không thể thực hiện được ('giá mà làm được thì tôi sẵn sàng...').",
      exampleJp: "やり直せるものなら、もう一度学生時代に戻りたい。",
      exampleKana: "やりなおせる ものなら、もう いちど がくせいじだいに もどりたい。",
      exampleVi: "Nếu có thể làm lại được thì tôi muốn quay về thời sinh viên một lần nữa.",
    },
    {
      pattern: "V(可能形) + 限り (かぎり)",
      meaning: "Trong phạm vi khả năng cho phép / Hết mức có thể",
      level: "N2",
      explanation:
        "Biểu thị sẽ nỗ lực tối đa đến giới hạn năng lực của bản thân (できる限り = hết sức có thể, 許せる限り = trong giới hạn chấp nhận được).",
      exampleJp: "できる限り、早めに返事をするようにします。",
      exampleKana: "できる かぎり、はやめに へんじを する ように します。",
      exampleVi: "Tôi sẽ cố gắng trả lời sớm nhất trong khả năng có thể.",
    },
    {
      pattern: "V(可能形) + わけではない",
      meaning: "Không hẳn là cứ... là có thể làm được",
      level: "N3",
      explanation:
        "Phủ định một phần năng lực: dù có điều kiện thuận lợi nhưng không đồng nghĩa ai cũng làm được.",
      exampleJp: "日本に住んでいれば、誰でも日本語が話せるわけではない。",
      exampleKana: "にほんに すんでいれば、だれでも にほんごが はなせる わけでは ない。",
      exampleVi: "Không phải cứ sống ở Nhật là ai cũng có thể nói được tiếng Nhật.",
    },
    {
      pattern: "V(可能形) + どころではない",
      meaning: "Chẳng còn tâm trí/điều kiện đâu mà... được",
      level: "N2",
      explanation:
        "Nhấn mạnh tình huống hiện tại quá bận rộn hoặc nghiêm trọng đến mức hoàn toàn không thể làm việc gì khác.",
      exampleJp: "風邪で熱が高くて、とても遊びに行けるどころではない。",
      exampleKana: "かぜで ねつが たかくて、とても あそびに いける どころでは ない。",
      exampleVi: "Bị cảm sốt cao thế này thì còn tâm trí đâu mà đi chơi được nữa.",
    },
  ],

  // =========================================================================
  // 7. THỂ Ý CHÍ (意向形) — +5 mẫu N3–N2
  // =========================================================================
  volitional: [
    {
      pattern: "V(意向形) + にも～ない",
      meaning: "Dù muốn làm... cũng không thể nào làm nổi",
      level: "N2",
      explanation:
        "Lặp lại cùng động từ (trước ở Thể Ý chí + にも, sau ở Thể Khả năng phủ định) để nhấn mạnh dù rất muốn nhưng bị hoàn cảnh cản trở hoàn toàn.",
      exampleJp: "財布を落としてしまって、帰ろうにも帰れない。",
      exampleKana: "さいふを おとして しまって、かえろうにも かえれない。",
      exampleVi: "Tôi lỡ đánh rơi ví mất rồi, muốn về cũng chẳng thể về được.",
    },
    {
      pattern: "V(意向形) + が / と (Bất kể...)",
      meaning: "Cho dù có... hay không đi nữa thì vẫn...",
      level: "N2",
      explanation:
        "Kết hợp cặp đối lập VようがVまいが hoặc từ để hỏi + Vようと để nhấn mạnh kết quả không hề bị ảnh hưởng bởi điều kiện vế trước.",
      exampleJp: "誰が何を言おうと、自分の信念は曲げない。",
      exampleKana: "だれが なにを いおうと、じぶんの しんねんは まげない。",
      exampleVi: "Dù ai có nói gì đi chăng nữa, tôi cũng không lay chuyển niềm tin của mình.",
    },
    {
      pattern: "V(意向形) + としている",
      meaning: "Đang sắp sửa / Đang nỗ lực cố gắng làm gì",
      level: "N3",
      explanation:
        "Diễn tả trạng thái đang ở ngay ngưỡng cửa của sự thay đổi (日が沈もうとしている = mặt trời sắp lặn) hoặc đang ra sức làm việc gì.",
      exampleJp: "ちょうど太陽が山の向こうに沈もうとしている。",
      exampleKana: "ちょうど たいようが やまの むこうに しずもうと している。",
      exampleVi: "Mặt trời đang dần khuất xuống phía sau dãy núi.",
    },
    {
      pattern: "V(意向形) + ではないか (Văn viết / Diễn thuyết)",
      meaning: "Chúng ta hãy cùng nhau... (trang trọng)",
      level: "N2",
      explanation:
        "Dạng trang trọng của ～ようじゃないか, thường gặp trong xã luận báo chí, bài phát biểu kêu gọi hành động tập thể.",
      exampleJp: "未来の子供たちのために、今こそ環境を守ろうではないか。",
      exampleKana: "みらいの こどもたちの ために、いまこそ かんきょうを まもろうでは ないか。",
      exampleVi: "Vì thế hệ trẻ tương lai, ngay lúc này chúng ta hãy cùng nhau bảo vệ môi trường.",
    },
    {
      pattern: "V(意向形) + か～まいか",
      meaning: "Phân vân nên làm hay không nên làm",
      level: "N2",
      explanation:
        "Lặp lại động từ ở Thể Ý chí + か và Thể từ điển/gốc + まいか (dạng phủ định ý chí cổ) để diễn đạt sự đắn đo sâu sắc trong văn viết.",
      exampleJp: "本当のことを話そうか話すまいか、ずっと迷っている。",
      exampleKana: "ほんとうの ことを はなそうか はなすまいか、ずっと まよっている。",
      exampleVi: "Tôi cứ phân vân mãi không biết nên nói sự thật hay giấu đi.",
    },
  ],

  // =========================================================================
  // 8. THỂ MỆNH LỆNH (命令形) — +4 mẫu N3–N2
  // =========================================================================
  imperative: [
    {
      pattern: "Vてみろ / V(命令形)、そうすれば～",
      meaning: "Thử làm xem! (Cảnh báo hậu quả / Thách thức)",
      level: "N2",
      explanation:
        "Dùng Thể Mệnh lệnh ở vế đầu như một giả định mang tính cảnh báo hoặc thách thức ('Cứ thử làm vậy xem, chắc chắn sẽ gặp rắc rối lớn đấy!').",
      exampleJp: "そんな大事な会議に遅刻してみろ、部長に怒られるぞ。",
      exampleKana: "そんな だいじな かいぎに ちこくして みろ、ぶちょうに おこられるぞ。",
      exampleVi: "Cứ thử đi muộn cuộc họp quan trọng như thế xem, sẽ bị trưởng phòng mắng cho đấy.",
    },
    {
      pattern: "～にせよ / ～にしろ",
      meaning: "Cho dù là... đi nữa thì cũng...",
      level: "N2",
      explanation:
        "Bắt nguồn trực tiếp từ Thể Mệnh lệnh của する (せよ / しろ)! Dùng để đưa ra sự nhượng bộ ('dù trường hợp nào đi nữa thì vẫn...').",
      exampleJp: "どんな理由があるにせよ、無断欠席はよくない。",
      exampleKana: "どんな りゆうが あるに せよ、むだんけっせきは よくない。",
      exampleVi: "Cho dù có lý do gì đi nữa, việc nghỉ học không phép vẫn là không tốt.",
    },
    {
      pattern: "V(命令形) + と言わんばかりに",
      meaning: "Như thể muốn bảo rằng... (ánh mắt/thái độ)",
      level: "N2",
      explanation:
        "Dùng khi ai đó không nói thành lời nhưng ánh mắt, cử chỉ toát ra vẻ như đang ra lệnh hay thúc giục.",
      exampleJp: "店員は「早く帰れ」と言わんばかりに、掃除を始めた。",
      exampleKana: "てんいんは「はやく かえれ」と いわんばかりに、そうじを はじめた。",
      exampleVi: "Nhân viên bắt đầu dọn dẹp như thể muốn đuổi khéo 'Mau về đi'.",
    },
    {
      pattern: "V(命令形) + とばかりに",
      meaning: "Như thể hô hào / thúc giục...",
      level: "N2",
      explanation:
        "Văn viết mô tả hành động đầy khí thế như thể đang truyền đi khẩu lệnh trực tiếp.",
      exampleJp: "「今だ、走れ」とばかりに、選手は一気に加速した。",
      exampleKana: "「いまだ、はしれ」と ばかりに、せんしゅは いっきに かそくした。",
      exampleVi: "Như thể tự hô 'Chính lúc này, chạy đi!', vận động viên tăng tốc bứt phá ngay lập tức.",
    },
  ],

  // =========================================================================
  // 9. THỂ CẤM CHỈ (禁止形) — +4 mẫu N3–N2
  // =========================================================================
  prohibitive: [
    {
      pattern: "Vるな + とは言わないが",
      meaning: "Không hẳn là cấm hoàn toàn..., nhưng ít ra...",
      level: "N2",
      explanation:
        "Nhượng bộ ở vế trước ('tôi không bảo bạn tuyệt đối không được làm') rồi đưa ra điều kiện chừng mực ở vế sau.",
      exampleJp: "遊ぶなとは言わないが、やるべきことは先に済ませなさい。",
      exampleKana: "あそぶなとは いわないが、やるべき ことは さきに すませなさい。",
      exampleVi: "Mẹ không cấm con chơi, nhưng việc cần làm thì phải xong trước đã.",
    },
    {
      pattern: "Vるな + と釘を刺す / 厳しく注意する",
      meaning: "Nhắc nhở răn đe trước để tránh vi phạm",
      level: "N2",
      explanation:
        "Thường dùng khi thuật lại lời cảnh báo nghiêm khắc từ cấp trên, giáo viên hoặc quy định pháp luật.",
      exampleJp: "個人情報を絶対に漏らすなと、上司から厳しく注意された。",
      exampleKana: "こじんじょうほうを ぜったいに もらすなと、じょうしから きびしく ちゅういされた。",
      exampleVi: "Tôi bị cấp trên nhắc nhở nghiêm khắc là tuyệt đối không được làm lộ thông tin cá nhân.",
    },
    {
      pattern: "Vるな + と言われても",
      meaning: "Dù có bị bảo là đừng... nhưng cũng khó mà...",
      level: "N3",
      explanation:
        "Phản ứng tự nhiên khi đối phương khuyên đừng lo/đừng giận, nhưng hoàn cảnh thực tế khiến bản thân khó làm theo được.",
      exampleJp: "「心配するな」と言われても、結果が出るまで落ち着かない。",
      exampleKana: "「しんぱいするな」と いわれても、けっかが でるまで おちつかない。",
      exampleVi: "Dù mọi người bảo 'Đừng lo lắng', nhưng trước khi có kết quả tôi vẫn chẳng yên tâm nổi.",
    },
    {
      pattern: "Vるな + と言わんばかりに",
      meaning: "Với thái độ như muốn cấm đoán / ngăn cản",
      level: "N2",
      explanation:
        "Miêu tả thái độ, biểu cảm lạnh lùng hay cản trở như thể ngầm nói 'Đừng lại gần / Đừng hỏi nữa'.",
      exampleJp: "彼は「これ以上聞くな」と言わんばかりに、急に話題を変えた。",
      exampleKana: "かれは「これいじょう きくな」と いわんばかりに、きゅうに わだいを かえた。",
      exampleVi: "Anh ấy đột ngột đổi chủ đề như thể ngầm bảo 'Đừng hỏi thêm nữa'.",
    },
  ],

  // =========================================================================
  // 10. THỂ ĐIỀU KIỆN (条件形 / ば形) — +5 mẫu N3–N2
  // =========================================================================
  conditional: [
    {
      pattern: "Vば + こそ",
      meaning: "Chính vì có... nên mới... (nhấn mạnh lý do)",
      level: "N2",
      explanation:
        "Nhấn mạnh nguyên nhân duy nhất, sâu xa dẫn đến kết quả ở vế sau (tương tự ～からこそ nhưng mang âm hưởng trang trọng, văn viết hơn).",
      exampleJp: "あなたのためを思えばこそ、厳しいことも言うのです。",
      exampleKana: "あなたの ためを おもえば こそ、きびしい ことも いうのです。",
      exampleVi: "Chính vì nghĩ cho bạn nên tôi mới nói những lời nghiêm khắc như vậy.",
    },
    {
      pattern: "Vば + それまでだ",
      meaning: "Nếu mà... thì coi như chấm hết / xong đời",
      level: "N2",
      explanation:
        "Cảnh báo rằng chỉ cần một sự cố xảy ra ở vế trước thì toàn bộ công sức trước đó sẽ đổ sông đổ bể hết.",
      exampleJp: "どんなに努力しても、本番で失敗すればそれまでだ。",
      exampleKana: "どんなに どりょくしても、ほんばんで しっぱいすれば それまでだ。",
      exampleVi: "Dù có nỗ lực bao nhiêu đi nữa, nếu thi thật mà trượt thì coi như công cốc.",
    },
    {
      pattern: "Vば + Vるだけ",
      meaning: "Càng làm... thì càng... (tỷ lệ thuận)",
      level: "N2",
      explanation:
        "Tương đương ～ば～ほど, lặp lại cùng động từ để diễn tả sự gia tăng tương ứng theo mức độ.",
      exampleJp: "この仕事はやればやるだけ収入が増える。",
      exampleKana: "この しごとは やれば やるだけ しゅうにゅうが ふえる。",
      exampleVi: "Công việc này càng làm nhiều thì thu nhập càng tăng theo.",
    },
    {
      pattern: "Vば + ～も (Vừa... lại vừa...)",
      meaning: "Không chỉ... mà còn... (liệt kê song song)",
      level: "N2",
      explanation:
        "Dùng cặp V1ば、V2も (VD: 読むこともできれば書くこともできる, 雨も降れば風も吹く) để liệt kê hai mặt cùng tồn tại song song.",
      exampleJp: "人生には嬉しい日もあれば、悲しい日もある。",
      exampleKana: "じんせいには うれしい ひも あれば、かなしい ひも ある。",
      exampleVi: "Trong cuộc sống có những ngày vui thì cũng có những ngày buồn.",
    },
    {
      pattern: "V(ない bỏ い) + ければならないわけではない",
      meaning: "Không nhất thiết bắt buộc phải...",
      level: "N3",
      explanation:
        "Phủ định sự bắt buộc tuyệt đối ('không hẳn là nhất định phải làm thế đâu').",
      exampleJp: "全員が参加しなければならないわけではない。",
      exampleKana: "ぜんいんが さんかしなければ ならない わけでは ない。",
      exampleVi: "Không nhất thiết tất cả mọi người đều bắt buộc phải tham gia.",
    },
  ],

  // =========================================================================
  // 11a. THỂ BỊ ĐỘNG (受身形) — +5 mẫu N3–N2
  // =========================================================================
  passive: [
    {
      pattern: "V(受身形) + つつある / てきている",
      meaning: "Đang dần được... (xu hướng xã hội)",
      level: "N2",
      explanation:
        "Thường gặp trong bài đọc hiểu JLPT N2 nói về xu hướng công nghệ, giáo dục hay môi trường đang dần được áp dụng rộng rãi.",
      exampleJp: "近年、AI技術は多くの分野で活用されつつある。",
      exampleKana: "きんねん、えーあい ぎじゅつは おおくの ぶんやで かつようされつつ ある。",
      exampleVi: "Những năm gần đây, công nghệ AI đang dần được ứng dụng trong nhiều lĩnh vực.",
    },
    {
      pattern: "V(受身形) + ざるを得ない",
      meaning: "Buộc phải bị / Đành chấp nhận bị...",
      level: "N2",
      explanation:
        "Kết hợp Bị động + ざるを得ない khi đối tượng không thể tránh khỏi việc bị đánh giá, bị từ chối hay bị chỉ trích.",
      exampleJp: "準備不足だったので、批判されざるを得ない。",
      exampleKana: "じゅんびぶそくだったので、ひはんされざるを えない。",
      exampleVi: "Vì chuẩn bị thiếu chu đáo nên khó tránh khỏi việc bị chỉ trích.",
    },
    {
      pattern: "N に基づいて V(受身形) / N をもとに V(受身形)",
      meaning: "Được xây dựng / biên soạn dựa trên...",
      level: "N2",
      explanation:
        "Cặp cấu trúc N2 kinh điển trong bài đọc báo/khoa học: mô tả bộ phim, báo cáo hay chính sách được tạo ra dựa trên dữ liệu thực tế.",
      exampleJp: "この映画は実話をもとに作られた。",
      exampleKana: "この えいがは じつわを もとに つくられた。",
      exampleVi: "Bộ phim này được dựng dựa trên một câu chuyện có thật.",
    },
    {
      pattern: "V(受身形) + やすい / にくい",
      meaning: "Dễ bị... / Khó bị...",
      level: "N3",
      explanation:
        "Gắn やすい / にくい vào gốc bỏ ます của Thể Bị động để nêu đặc tính dễ hay khó chịu tác động (誤解されやすい = dễ bị hiểu lầm).",
      exampleJp: "言い方に気をつけないと、相手に誤解されやすい。",
      exampleKana: "いいかたに きを つけないと、あいてに ごかいされやすい。",
      exampleVi: "Nếu không chú ý cách nói thì rất dễ bị đối phương hiểu lầm.",
    },
    {
      pattern: "N1 は N2 として V(受身形)",
      meaning: "Được biết đến / công nhận với tư cách là...",
      level: "N3",
      explanation:
        "Rất hay đi cùng 知られている (được biết đến), 認められている (được công nhận), 評価されている (được đánh giá cao).",
      exampleJp: "京都は世界的な観光地として広く知られている。",
      exampleKana: "きょうとは せかいてきな かんこうちと して ひろく しられている。",
      exampleVi: "Kyoto được biết đến rộng rãi với tư cách là điểm du lịch nổi tiếng thế giới.",
    },
  ],

  // =========================================================================
  // 11b. THỂ SAI KHIẾN (使役形) — +5 mẫu N3–N2
  // =========================================================================
  causative: [
    {
      pattern: "V(使役て形) + いただきます (Kính ngữ công sở)",
      meaning: "Tôi xin phép được... (khiêm nhường ngữ bậc cao)",
      level: "N2",
      explanation:
        "Mẫu câu cực kỳ phổ biến trong tiếng Nhật thương mại (Keigo N2): thể hiện sự trân trọng rằng mình nhận được sự cho phép từ đối phương để thực hiện hành động.",
      exampleJp: "来週の月曜日に有給休暇を取らせていただきます。",
      exampleKana: "らいしゅうの げつようびに ゆうきゅうきゅうかを とらせて いただきます。",
      exampleVi: "Tôi xin phép được nghỉ phép có lương vào thứ Hai tuần sau ạ.",
    },
    {
      pattern: "V(使役て形) + おく",
      meaning: "Tạm cứ để cho ai đó làm vậy đã",
      level: "N3",
      explanation:
        "Thể Sai khiến + ておく mang nghĩa tạm thời cho phép hoặc để mặc đối phương tiếp tục trạng thái hiện tại mà không can thiệp.",
      exampleJp: "疲れているようだから、もう少し寝かせておこう。",
      exampleKana: "つかれている ようだから、もう すこし ねかせて おこう。",
      exampleVi: "Trông có vẻ mệt lắm nên cứ để em ấy ngủ thêm chút nữa đi.",
    },
    {
      pattern: "V(使役形) + ようとする",
      meaning: "Cố gắng bắt / khiến cho ai đó làm gì",
      level: "N3",
      explanation:
        "Kết hợp Sai khiến + Thể Ý chí + とする diễn tả ý đồ muốn thúc ép hoặc tác động ai đó làm theo ý mình.",
      exampleJp: "親は自分の夢を子供に叶えさせようとしている。",
      exampleKana: "おやは じぶんの ゆめを こどもに かなえさせようと している。",
      exampleVi: "Bố mẹ đang cố gắng bắt con cái thực hiện ước mơ dang dở của mình.",
    },
    {
      pattern: "N を V(使役形) + きっかけになる",
      meaning: "Trở thành động lực / cơ duyên khiến ai đó...",
      level: "N2",
      explanation:
        "Chủ ngữ là sự kiện/trải nghiệm (vô tri) tác động khiến con người thay đổi nhận thức hoặc đưa ra quyết định.",
      exampleJp: "その本との出会いが、私に日本語を学ばせるきっかけになった。",
      exampleKana: "その ほんとの であいが、わたしに にほんごを まなばせる きっかけに なった。",
      exampleVi: "Cơ duyên gặp cuốn sách đó đã trở thành động lực khiến tôi học tiếng Nhật.",
    },
    {
      pattern: "V(使役形) + っぱなし",
      meaning: "Bắt ai đó phải... mãi không ngừng (phàn nàn)",
      level: "N2",
      explanation:
        "Diễn tả việc để ai đó phải chờ đợi, đứng hoặc làm việc liên tục mà không quan tâm giải quyết.",
      exampleJp: "お客様をロビーで30分も待たせっぱなしにしてしまった。",
      exampleKana: "おきゃくさまを ろびーで さんじゅっぷんも またせっぱなしに して しまった。",
      exampleVi: "Tôi lỡ để quý khách phải ngồi chờ suốt 30 phút ngoài sảnh mất rồi.",
    },
  ],

  // =========================================================================
  // 11c. THỂ SAI KHIẾN–BỊ ĐỘNG (使役受身形) — +4 mẫu N3–N2
  // =========================================================================
  causativePassive: [
    {
      pattern: "痛感させられる / 思い知らされる",
      meaning: "Khiến tôi thấm thía sâu sắc / nhận ra rõ ràng",
      level: "N2",
      explanation:
        "Cặp từ N2 cực hay xuất hiện trong Đọc hiểu: hoàn cảnh hoặc trải nghiệm thực tế khiến người nói thấm thía một bài học đắt giá.",
      exampleJp: "今回の失敗で、準備の大切さを痛感させられた。",
      exampleKana: "こんかいの しっぱいで、じゅんびの たいせつさを つうかんさせられた。",
      exampleVi: "Qua thất bại lần này, tôi thấm thía sâu sắc tầm quan trọng của việc chuẩn bị.",
    },
    {
      pattern: "気づかされる / 教えさせられる",
      meaning: "Được (khiến cho) chợt nhận ra điều quan trọng",
      level: "N2",
      explanation:
        "Dùng trong văn viết khi một người (trẻ nhỏ, thiên nhiên, tác phẩm) vô tình khiến ta nhận ra chân lý mình từng bỏ quên.",
      exampleJp: "子供の純粋な言葉に、大切なことを気づかされた。",
      exampleKana: "こどもの じゅんすいな ことばに、たいせつな ことを きづかされた。",
      exampleVi: "Lời nói ngây thơ của đứa trẻ khiến tôi chợt nhận ra một điều thật quý giá.",
    },
    {
      pattern: "V(使役受身形) + ばかりだ / てばかりいる",
      meaning: "Suốt ngày chỉ toàn bị bắt làm... (bức xúc)",
      level: "N3",
      explanation:
        "Nhấn mạnh cảm giác chán nản, bức xúc vì liên tục bị giao việc vặt hoặc bị ép làm những việc mình không muốn.",
      exampleJp: "新入社員の頃は、毎日コピーばかり取らされていた。",
      exampleKana: "しんにゅうしゃいんの ころは、まいにち こぴーばかり とらされていた。",
      exampleVi: "Hồi mới vào công ty, ngày nào tôi cũng toàn bị sai đi photocopy.",
    },
    {
      pattern: "V(使役受身形) + 羽目になる (はめになる)",
      meaning: "Rơi vào cảnh khốn đốn buộc phải...",
      level: "N2",
      explanation:
        "Kết hợp Sai khiến–Bị động với ～羽目になる (N2) để nhấn mạnh tình huống éo le không mong muốn khiến bản thân bị bắt gánh trách nhiệm.",
      exampleJp: "同僚が急に休んだせいで、休日出勤させられる羽目になった。",
      exampleKana: "どうりょうが きゅうに やすんだ せいで、きゅうじつしゅっきん させられる はめに なった。",
      exampleVi: "Chỉ vì đồng nghiệp đột ngột nghỉ làm mà tôi rơi vào cảnh bị bắt đi làm cuối tuần.",
    },
  ],
};
