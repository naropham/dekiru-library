import type { VerbFormKey, VerbFormPattern } from "./conjugation";
import { FORM_PATTERNS_N3_N2 } from "./conjugationPatternsN3N2";

const FORM_PATTERNS_CORE: Record<VerbFormKey, VerbFormPattern[]> = {
  // =========================================================================
  // 1. THỂ TỪ ĐIỂN (辞書形) — 14 mẫu câu đầy đủ
  // =========================================================================
  dict: [
    {
      pattern: "Vる + ことができる",
      meaning: "Có thể làm gì (khả năng / cho phép)",
      level: "N5",
      explanation:
        "Danh từ hóa động từ bằng こと rồi đi với できる để diễn tả năng lực cá nhân hoặc điều được phép làm ở một địa điểm. Tương đương Thể Khả năng nhưng trang trọng hơn.",
      exampleJp: "日本語を話すことができます。",
      exampleKana: "にほんごを はなす ことができます。",
      exampleVi: "Tôi có thể nói tiếng Nhật.",
    },
    {
      pattern: "Vる + 前に",
      meaning: "Trước khi làm gì",
      level: "N5",
      explanation:
        "Diễn tả hành động vế sau xảy ra trước hành động vế trước. Lưu ý: Dù cả câu ở thì quá khứ, động từ đứng trước 前に vẫn LUÔN chia ở Thể Từ điển (không dùng Thể た).",
      exampleJp: "寝る前に、歯を磨きます。",
      exampleKana: "ねる まえに、はを みがきます。",
      exampleVi: "Tôi đánh răng trước khi ngủ.",
    },
    {
      pattern: "Vる + つもりだ / つもりです",
      meaning: "Dự định sẽ làm gì",
      level: "N4",
      explanation:
        "Bày tỏ ý định, kế hoạch đã được xác lập trong lòng người nói. Dạng phủ định là Vない + つもりだ (dự định không làm) hoặc Vる + つもりはない (hoàn toàn không có ý định).",
      exampleJp: "来年、日本へ留学するつもりです。",
      exampleKana: "らいねん、にほんへ りゅうがくする つもりです。",
      exampleVi: "Năm sau tôi dự định đi du học Nhật Bản.",
    },
    {
      pattern: "趣味は Vる + ことです",
      meaning: "Sở thích là việc... (Danh từ hóa với こと)",
      level: "N5",
      explanation:
        "Thêm こと sau Thể Từ điển biến cả cụm động từ thành một danh từ để làm chủ ngữ, vị ngữ hoặc tân ngữ trong câu (VD: 写真を撮ること = việc chụp ảnh).",
      exampleJp: "私の趣味は写真を撮ることです。",
      exampleKana: "わたしの しゅみは しゃしんを とる ことです。",
      exampleVi: "Sở thích của tôi là chụp ảnh.",
    },
    {
      pattern: "Vる + とき",
      meaning: "Khi / Lúc (sắp) làm gì",
      level: "N5",
      explanation:
        "Khi dùng Vる + とき, hành động ở mệnh đề とき chưa hoàn tất tại thời điểm mệnh đề chính diễn ra (VD: 日本へ行くとき = lúc chuẩn bị đi Nhật, ngược với 行ったとき = khi đã sang tới Nhật).",
      exampleJp: "日本へ行くとき、かばんを買いました。",
      exampleKana: "にほんへ いく とき、かばんを かいました。",
      exampleVi: "Lúc sắp đi Nhật tôi đã mua một chiếc cặp.",
    },
    {
      pattern: "Vる + と",
      meaning: "Hễ... thì... / Cứ... là... (tất yếu)",
      level: "N4",
      explanation:
        "Diễn tả kết quả tự nhiên, quy luật tất yếu, hướng dẫn đường đi hoặc thao tác máy móc. Vế sau của と KHÔNG dùng câu ý chí, yêu cầu, rủ rê (～たい, ～てください, ～ましょう).",
      exampleJp: "このボタンを押すと、お釣りが出ます。",
      exampleKana: "この ぼたんを おすと、おつりが でます。",
      exampleVi: "Hễ bấm nút này thì tiền thừa sẽ ra.",
    },
    {
      pattern: "Vる + ようにする",
      meaning: "Cố gắng / Tập thói quen làm gì",
      level: "N4",
      explanation:
        "Diễn tả sự nỗ lực có ý thức để hình thành thói quen tốt hoặc duy trì một hành động đều đặn. Phủ định: Vない + ようにする (cố gắng tránh không làm gì).",
      exampleJp: "毎日、野菜を食べるようにしています。",
      exampleKana: "まいにち、やさいを たべる ように しています。",
      exampleVi: "Tôi đang cố gắng ăn rau mỗi ngày.",
    },
    {
      pattern: "Vる + ようになる",
      meaning: "Trở nên / Dần dần bắt đầu làm gì",
      level: "N4",
      explanation:
        "Diễn tả sự thay đổi trạng thái hoặc thói quen từ 'chưa làm được / chưa làm' sang 'làm được / có thói quen làm' sau một quá trình. Rất hay đi kèm Thể Khả năng.",
      exampleJp: "最近、日本のニュースが分かるようになりました。",
      exampleKana: "さいきん、にほんの にゅーすが わかる ように なりました。",
      exampleVi: "Gần đây tôi đã dần hiểu được tin tức tiếng Nhật.",
    },
    {
      pattern: "Vる + ために",
      meaning: "Để... (mục đích rõ ràng)",
      level: "N4",
      explanation:
        "Chỉ mục đích có chủ ý của người nói; hai vế trước và sau ために phải có cùng chủ ngữ và động từ trước ために phải là động từ có ý chí (không dùng động từ khả năng).",
      exampleJp: "家を買うために、貯金しています。",
      exampleKana: "いえを かう ために、ちょきんしています。",
      exampleVi: "Tôi đang tiết kiệm tiền để mua nhà.",
    },
    {
      pattern: "Vる + ことにする",
      meaning: "Quyết định sẽ làm gì (ý chí bản thân)",
      level: "N4",
      explanation:
        "Thể hiện quyết định xuất phát từ chính ý chí của chủ ngữ. Nếu dùng ことにしている mang nghĩa 'tôi đặt ra quy tắc / duy trì thói quen làm việc đó'.",
      exampleJp: "来月からジムに通うことにしました。",
      exampleKana: "らいげつから じむに かよう ことに しました。",
      exampleVi: "Tôi đã quyết định từ tháng sau sẽ đi tập gym.",
    },
    {
      pattern: "Vる + ことになる",
      meaning: "Được quyết định là / Hóa ra là (khách quan)",
      level: "N4",
      explanation:
        "Khác với ことにする (tự quyết), ことになる diễn tả quyết định đến từ tổ chức, công ty, hoàn cảnh bên ngoài hoặc kết quả tự nhiên nằm ngoài ý muốn cá nhân.",
      exampleJp: "来週、大阪へ出張することになりました。",
      exampleKana: "らいしゅう、おおさかへ しゅっちょうする ことに なりました。",
      exampleVi: "Có quyết định là tuần sau tôi sẽ đi công tác Osaka.",
    },
    {
      pattern: "Vる + 予定だ (よていだ)",
      meaning: "Có dự định / Lịch trình sẽ làm gì",
      level: "N4",
      explanation:
        "Diễn tả kế hoạch, lịch trình đã được lên lịch cụ thể (thường khách quan, mang tính thông báo lịch trình hơn ～つもりだ).",
      exampleJp: "飛行機は午後3時に到着する予定です。",
      exampleKana: "ひこうきは ごご さんじに とうちゃくする よていです。",
      exampleVi: "Máy bay theo lịch trình sẽ hạ cánh lúc 3 giờ chiều.",
    },
    {
      pattern: "Vる + ところだ",
      meaning: "Sắp sửa / Chuẩn bị làm gì ngay lúc này",
      level: "N4",
      explanation:
        "Nhấn mạnh thời điểm ngay trước khi hành động bắt đầu (thường đi với これから, ちょうど). Phân biệt: Vているところだ (đang làm), Vたところだ (vừa mới làm xong).",
      exampleJp: "今から昼ごはんを食べるところです。",
      exampleKana: "いまから ひるごはんを たべる ところです。",
      exampleVi: "Ngay bây giờ tôi chuẩn bị ăn cơm trưa đây.",
    },
    {
      pattern: "Vる + はずだ",
      meaning: "Chắc chắn là / Đáng lẽ ra là (suy luận có căn cứ)",
      level: "N4",
      explanation:
        "Đưa ra phán đoán có độ tin cậy cao dựa trên lịch trình, quy luật hoặc bằng chứng cụ thể. Phủ định: Vるはずがない (không đời nào có chuyện...).",
      exampleJp: "田中さんはもうすぐ着くはずです。",
      exampleKana: "たなかさんは もうすぐ つく はずです。",
      exampleVi: "Anh Tanaka chắc hẳn sắp đến nơi rồi.",
    },
  ],

  // =========================================================================
  // 2. THỂ ます (ます形 & Gốc bỏ ます) — 15 mẫu câu đầy đủ
  // =========================================================================
  masu: [
    {
      pattern: "Vます / Vません / Vました",
      meaning: "Diễn đạt lịch sự hiện tại, tương lai, quá khứ",
      level: "N5",
      explanation:
        "Dạng câu chuẩn lịch sự (丁寧語) dùng hằng ngày với người lớn tuổi, đồng nghiệp, người mới quen. Đuôi ます biểu thị hiện tại (thói quen) hoặc tương lai; ました là quá khứ.",
      exampleJp: "毎朝7時に起きて、コーヒーを飲みます。",
      exampleKana: "まいあさ しちじに おきて、こーひーを のみます。",
      exampleVi: "Mỗi sáng tôi dậy lúc 7 giờ và uống cà phê.",
    },
    {
      pattern: "V(bỏ ます) + ましょう / ましょうか",
      meaning: "Cùng làm nhé / Để tôi làm giúp nhé",
      level: "N5",
      explanation:
        "～ましょう dùng để rủ rê cùng hành động hoặc đáp lại lời mời một cách tích cực. Thêm か (～ましょうか) dùng để chủ động đề nghị giúp đỡ người khác hoặc hỏi ý kiến rủ rê.",
      exampleJp: "一緒に昼ごはんを食べましょう。",
      exampleKana: "いっしょに ひるごはんを たべましょう。",
      exampleVi: "Chúng ta cùng ăn trưa nhé!",
    },
    {
      pattern: "V(bỏ ます) + ませんか",
      meaning: "Rủ rê lịch sự ('Bạn có muốn... không?')",
      level: "N5",
      explanation:
        "Cách rủ rê tôn trọng ý kiến đối phương hơn ～ましょう, mang sắc thái nhẹ nhàng, lịch sự khi mời ai đó đi ăn, đi chơi hoặc tham gia sự kiện.",
      exampleJp: "週末、一緒に映画を見ませんか。",
      exampleKana: "しゅうまつ、いっしょに えいがを みませんか。",
      exampleVi: "Cuối tuần bạn có muốn đi xem phim cùng tôi không?",
    },
    {
      pattern: "V(bỏ ます) + たいです",
      meaning: "Muốn làm gì (nguyện vọng bản thân)",
      level: "N5",
      explanation:
        "Diễn tả mong muốn của ngôi thứ nhất (hoặc hỏi trực tiếp ngôi thứ hai). Sau khi gắn たい, cụm từ chia giống tính từ đuôi い (たくない / たかった) và trợ từ を có thể đổi sang が.",
      exampleJp: "冷たい水を飲みたいです。",
      exampleKana: "つめたい みずを のみたいです。",
      exampleVi: "Tôi muốn uống nước lạnh.",
    },
    {
      pattern: "V(bỏ ます) + ながら",
      meaning: "Vừa làm A vừa làm B",
      level: "N4",
      explanation:
        "Diễn tả hai hành động do cùng một người thực hiện đồng thời. Hành động đứng SAU ながら là hành động chính, hành động đứng TRƯỚC ながら là hành động phụ đi kèm.",
      exampleJp: "音楽を聞きながら、勉強します。",
      exampleKana: "おんがくを ききながら、べんきょうします。",
      exampleVi: "Tôi vừa nghe nhạc vừa học bài.",
    },
    {
      pattern: "V(bỏ ます) + に行きます / 来ます",
      meaning: "Đi / Đến / Về để làm gì",
      level: "N5",
      explanation:
        "Gắn gốc bỏ ます trước に + động từ di chuyển (行く, 来る, 帰る) để diễn tả mục đích của chuyến đi. Cực kỳ thông dụng trong hội thoại N5.",
      exampleJp: "デパートへ靴を買いに行きます。",
      exampleKana: "でぱーとへ くつを かいに いきます。",
      exampleVi: "Tôi đi đến trung tâm thương mại để mua giày.",
    },
    {
      pattern: "V(bỏ ます) + やすい / にくい",
      meaning: "Dễ làm gì / Khó làm gì",
      level: "N4",
      explanation:
        "Nối gốc bỏ ます với やすい (dễ) hoặc にくい (khó) để mô tả đặc tính thuận tiện hay bất tiện của sự vật/hành động. Chia như tính từ đuôi い.",
      exampleJp: "このペンはとても書きやすいです。",
      exampleKana: "この ぺんは とても かきやすいです。",
      exampleVi: "Cây bút này rất dễ viết.",
    },
    {
      pattern: "V(bỏ ます) + すぎる",
      meaning: "Làm gì quá mức, vượt ngưỡng",
      level: "N4",
      explanation:
        "Diễn tả hành động hoặc trạng thái vượt quá mức bình thường (thường mang sắc thái không tốt). Chia như động từ nhóm II (食べすぎます / 飲みすぎました).",
      exampleJp: "昨日、お酒を飲みすぎました。",
      exampleKana: "きのう、おさけを のみすぎました。",
      exampleVi: "Hôm qua tôi đã uống quá nhiều rượu.",
    },
    {
      pattern: "V(bỏ ます) + 始める / 終わる / 続ける",
      meaning: "Bắt đầu / Làm xong / Tiếp tục làm gì",
      level: "N4",
      explanation:
        "Các động từ ghép chỉ giai đoạn của hành động: 始める (bắt đầu), 終わる (hoàn thành xong), 続ける (duy trì liên tục). Luôn nối trực tiếp sau gốc bỏ ます.",
      exampleJp: "やっとレポートを書き終わりました。",
      exampleKana: "やっと れぽーとを かきおわりました。",
      exampleVi: "Cuối cùng tôi cũng đã viết xong bài báo cáo.",
    },
    {
      pattern: "V(bỏ ます) + 方 (かた)",
      meaning: "Cách làm gì (phương pháp)",
      level: "N4",
      explanation:
        "Gắn 方 (かた) vào gốc bỏ ます tạo thành danh từ chỉ phương pháp thực hiện hành động (VD: 読み方 = cách đọc, 作り方 = cách làm). Tân ngữ đi kèm dùng trợ từ の.",
      exampleJp: "この漢字の読み方を教えてください。",
      exampleKana: "この かんじの よみかたを おしえて ください。",
      exampleVi: "Xin hãy chỉ cho tôi cách đọc chữ Hán này.",
    },
    {
      pattern: "V(bỏ ます) + なさい",
      meaning: "Hãy làm đi (mệnh lệnh nhẹ nhàng)",
      level: "N4",
      explanation:
        "Mệnh lệnh mang sắc thái nhẹ và lịch sự hơn Thể Mệnh lệnh, thường do cha mẹ nói với con cái, giáo viên dặn học sinh hoặc dùng trong đề bài kiểm tra.",
      exampleJp: "もう遅いから、早く寝なさい。",
      exampleKana: "もう おそいから、はやく ねなさい。",
      exampleVi: "Muộn rồi đấy, mau đi ngủ đi con.",
    },
    {
      pattern: "V(bỏ ます) + そうだ (Dự đoán trực quan)",
      meaning: "Có vẻ sắp xảy ra (nhìn dấu hiệu)",
      level: "N4",
      explanation:
        "Dựa vào dấu hiệu trực quan ngay trước mắt để phỏng đoán sự việc sắp sửa xảy ra (thường đi với 今にも). Chia như tính từ đuôi な (降りそうです / 落ちそうな).",
      exampleJp: "黒い雲が出てきました。今にも雨が降りそうです。",
      exampleKana: "くろい くもが でてきました。いまにも あめが ふりそうです。",
      exampleVi: "Mây đen kéo đến rồi. Trời trông có vẻ sắp mưa đến nơi.",
    },
    {
      pattern: "お + V(bỏ ます) + ください / になります",
      meaning: "Tôn kính ngữ lịch sự (Xin vui lòng / Ngài làm...)",
      level: "N4",
      explanation:
        "Cấu trúc kính ngữ nền tảng dành cho động từ nhóm I & II (trừ động từ 1 âm tiết như 見る, 寝る): お + gốc ます + ください (xin vui lòng), お + gốc ます + になります (tôn kính).",
      exampleJp: "こちらでお待ちください。",
      exampleKana: "こちらで おまち ください。",
      exampleVi: "Xin quý khách vui lòng đợi ở đây ạ.",
    },
    {
      pattern: "V(bỏ ます) + 忘れる / 間違える",
      meaning: "Quên làm gì / Làm nhầm gì",
      level: "N4",
      explanation:
        "Gắn 忘れる (quên làm một việc cần làm) hoặc 間違える (làm sai, nhầm lẫn) vào gốc bỏ ます để diễn đạt sự sơ suất ngắn gọn, tự nhiên.",
      exampleJp: "メールを送り忘れてしまいました。",
      exampleKana: "めーるを おくりわすれて しまいました。",
      exampleVi: "Tôi lỡ quên mất chưa gửi email rồi.",
    },
    {
      pattern: "V(bỏ ます) + 合う (あう)",
      meaning: "Làm gì cùng nhau / lẫn nhau",
      level: "N3",
      explanation:
        "Diễn tả hành động tương tác hai chiều giữa hai hay nhiều người (VD: 話し合う = thảo luận cùng nhau, 助け合う = giúp đỡ lẫn nhau).",
      exampleJp: "家族みんなでよく話し合いました。",
      exampleKana: "かぞく みんなで よく はなしあいました。",
      exampleVi: "Cả gia đình tôi đã cùng nhau bàn bạc rất kỹ.",
    },
  ],

  // =========================================================================
  // 3. THỂ ない (ない形) — 12 mẫu câu đầy đủ
  // =========================================================================
  nai: [
    {
      pattern: "Vない (Phủ định thể ngắn)",
      meaning: "Không làm gì (văn nói thân mật & mệnh đề phụ)",
      level: "N5",
      explanation:
        "Dạng phủ định thông thường của động từ dùng với bạn bè/gia đình và đứng trước các liên từ/mẫu ngữ pháp như ～と思う, ～から, ～けど. Quá khứ phủ định: Vなかった.",
      exampleJp: "明日は忙しいから、パーティーに行かない。",
      exampleKana: "あしたは いそがしいから、ぱーてぃーに いかない。",
      exampleVi: "Ngày mai bận nên tớ không đi tiệc đâu.",
    },
    {
      pattern: "Vない + でください",
      meaning: "Xin đừng làm gì",
      level: "N5",
      explanation:
        "Nhờ vả, yêu cầu ai đó không làm một việc gì một cách lịch sự. Khác với ～てはいけません (cấm theo luật lệ), mẫu này mang sắc thái nhờ vả nhẹ nhàng hơn.",
      exampleJp: "ここで写真を撮らないでください。",
      exampleKana: "ここで しゃしんを とらないで ください。",
      exampleVi: "Xin đừng chụp ảnh ở đây.",
    },
    {
      pattern: "V(ない bỏ い) + ければなりません",
      meaning: "Phải làm gì (bắt buộc / nghĩa vụ)",
      level: "N5",
      explanation:
        "Diễn tả nghĩa vụ, quy định bắt buộc phải làm (bỏ い của Thể ない + ければなりません). Có thể thay bằng dạng mềm hơn là ～ないといけません.",
      exampleJp: "毎日、薬を飲まなければなりません。",
      exampleKana: "まいにち、くすりを のまなければ なりません。",
      exampleVi: "Mỗi ngày tôi đều phải uống thuốc.",
    },
    {
      pattern: "V(ない bỏ い) + くてもいいです",
      meaning: "Không cần làm gì cũng được",
      level: "N5",
      explanation:
        "Diễn tả việc không bắt buộc phải thực hiện một hành động nào đó (miễn trừ nghĩa vụ). Là dạng phủ định ý nghĩa của ～なければなりません.",
      exampleJp: "明日は来なくてもいいですよ。",
      exampleKana: "あしたは こなくても いいですよ。",
      exampleVi: "Ngày mai bạn không cần đến cũng được đâu.",
    },
    {
      pattern: "Vない + ほうがいいです",
      meaning: "Không nên làm gì (lời khuyên)",
      level: "N4",
      explanation:
        "Đưa ra lời khuyên tránh làm việc gì đó vì có hại hoặc không tốt. Đối lập với Vた + ほうがいいです (nên làm gì).",
      exampleJp: "夜遅くにコーヒーを飲まないほうがいいです。",
      exampleKana: "よる おそくに こーひーを のまない ほうがいいです。",
      exampleVi: "Đêm khuya bạn không nên uống cà phê đâu.",
    },
    {
      pattern: "V1ない + で、V2",
      meaning: "Làm V2 mà không làm V1",
      level: "N4",
      explanation:
        "Diễn tả hai hành động của cùng một chủ ngữ: lẽ ra làm V1 nhưng lại không làm mà tiến hành V2 (VD: 朝ごはんを食べないで = không ăn sáng mà...).",
      exampleJp: "辞書を見ないで、新聞を読みます。",
      exampleKana: "じしょを みないで、しんぶんを よみます。",
      exampleVi: "Tôi đọc báo mà không tra từ điển.",
    },
    {
      pattern: "Vない + ようにする",
      meaning: "Cố gắng không làm gì",
      level: "N4",
      explanation:
        "Diễn tả sự nỗ lực, kiềm chế để tránh làm một việc xấu hoặc bỏ một thói quen không tốt.",
      exampleJp: "遅刻しないようにしています。",
      exampleKana: "ちこくしない ように しています。",
      exampleVi: "Tôi đang cố gắng không đi học/đi làm muộn.",
    },
    {
      pattern: "Vない + ことにする",
      meaning: "Quyết định không làm gì",
      level: "N4",
      explanation:
        "Diễn tả quyết định dứt khoát từ bản thân sẽ KHÔNG thực hiện hành động đó nữa.",
      exampleJp: "健康のため、もうタバコを吸わないことにしました。",
      exampleKana: "けんこうの ため、もう たばこを すわない ことに しました。",
      exampleVi: "Vì sức khỏe nên tôi đã quyết định không hút thuốc nữa.",
    },
    {
      pattern: "Vない + つもりだ",
      meaning: "Dự định sẽ không làm gì",
      level: "N4",
      explanation:
        "Diễn tả ý định đã định sẵn từ trước là không thực hiện một việc gì đó trong tương lai.",
      exampleJp: "今年の夏はどこへも行かないつもりです。",
      exampleKana: "ことしの なつは どこへも いかない つもりです。",
      exampleVi: "Mùa hè năm nay tôi dự định không đi đâu cả.",
    },
    {
      pattern: "Vない + かもしれない",
      meaning: "Có lẽ sẽ không... (phỏng đoán ~50%)",
      level: "N4",
      explanation:
        "Bày tỏ sự phỏng đoán không chắc chắn về khả năng một sự việc sẽ không xảy ra.",
      exampleJp: "道が混んでいるので、間に合わないかもしれません。",
      exampleKana: "みちが こんでいるので、まにあわない かもしれません。",
      exampleVi: "Vì đường đang tắc nên có lẽ sẽ không kịp giờ mất.",
    },
    {
      pattern: "Vない + うちに",
      meaning: "Tranh thủ lúc chưa... / Trước khi...",
      level: "N3",
      explanation:
        "Diễn tả việc tranh thủ làm hành động vế sau trước khi một trạng thái bất lợi xảy ra ở vế trước (VD: 暗くならないうちに = tranh thủ lúc trời chưa tối).",
      exampleJp: "忘れないうちに、メモを書いておきます。",
      exampleKana: "わすれない うちに、めもを かいて おきます。",
      exampleVi: "Tranh thủ lúc chưa quên, tôi ghi chú lại sẵn đây.",
    },
    {
      pattern: "V(ない bỏ い) + くちゃ / なきゃ",
      meaning: "Phải làm gì (rút gọn trong văn nói)",
      level: "N4",
      explanation:
        "Dạng rút gọn cực kỳ phổ biến trong hội thoại hằng ngày của ～なくてはいけない (→ ～なくちゃ) và ～なければならない (→ ～なきゃ). Thường lược luôn vế sau.",
      exampleJp: "もう6時だ！そろそろ帰らなきゃ。",
      exampleKana: "もう ろくじだ！そろそろ かえらなきゃ。",
      exampleVi: "Đã 6 giờ rồi! Mình phải về thôi.",
    },
  ],

  // =========================================================================
  // 4. THỂ た (た形) — 12 mẫu câu đầy đủ
  // =========================================================================
  ta: [
    {
      pattern: "Vた (Quá khứ thể ngắn)",
      meaning: "Đã làm gì (giao tiếp thân mật & bổ nghĩa danh từ)",
      level: "N5",
      explanation:
        "Dạng quá khứ ngắn dùng trong hội thoại thân mật hoặc đứng trước danh từ để bổ nghĩa (VD: 昨日買った本 = cuốn sách đã mua hôm qua).",
      exampleJp: "これは昨日、本屋で買った小説です。",
      exampleKana: "これは きのう、ほんやで かった しょうせつです。",
      exampleVi: "Đây là cuốn tiểu thuyết tôi đã mua ở hiệu sách hôm qua.",
    },
    {
      pattern: "Vた + ことがあります",
      meaning: "Đã từng làm gì (kinh nghiệm sống)",
      level: "N5",
      explanation:
        "Hỏi hoặc kể về những trải nghiệm từng có ít nhất một lần trong đời. Không dùng cho việc lặp đi lặp lại thường xuyên hôm qua/tuần trước.",
      exampleJp: "富士山に登ったことがあります。",
      exampleKana: "ふじさんに のぼった ことがあります。",
      exampleVi: "Tôi đã từng leo núi Phú Sĩ.",
    },
    {
      pattern: "V1た + り、V2た + りします",
      meaning: "Lúc thì làm A, lúc thì làm B (liệt kê tiêu biểu)",
      level: "N5",
      explanation:
        "Liệt kê vài hành động tiêu biểu trong số nhiều việc làm mà không cần theo thứ tự thời gian. Lưu ý luôn có します (hoặc しました) ở cuối câu.",
      exampleJp: "日曜日は本を読んだり、映画を見たりします。",
      exampleKana: "にちようびは ほんを よんだり、えいがを みたり します。",
      exampleVi: "Chủ nhật tôi lúc thì đọc sách, lúc thì xem phim.",
    },
    {
      pattern: "Vた + ほうがいいです",
      meaning: "Nên làm gì (lời khuyên mạnh)",
      level: "N4",
      explanation:
        "Khuyên đối phương nên làm việc gì đó vì tốt hơn. Chú ý: Trong khẳng định phải dùng Thể た (KHÔNG dùng Thể Từ điển) để câu tự nhiên đúng chuẩn ngữ pháp.",
      exampleJp: "風邪をひいていますから、早く寝たほうがいいですよ。",
      exampleKana: "かぜを ひいていますから、はやく ねた ほうがいいですよ。",
      exampleVi: "Vì bạn đang bị cảm nên đi ngủ sớm thì hơn.",
    },
    {
      pattern: "Vた + あとで",
      meaning: "Sau khi làm gì",
      level: "N4",
      explanation:
        "Diễn tả hành động vế sau xảy ra sau khi hành động vế trước đã hoàn tất. Đối lập với Vる + 前に (trước khi) — luôn dùng Thể た kể cả khi cả câu ở tương lai.",
      exampleJp: "仕事が終わったあとで、飲みに行きませんか。",
      exampleKana: "しごとが おわった あとで、のみに いきませんか。",
      exampleVi: "Sau khi xong việc chúng ta đi uống nhé?",
    },
    {
      pattern: "Vた + ら (Điều kiện たら)",
      meaning: "Nếu... thì... / Khi nào xong thì...",
      level: "N4",
      explanation:
        "Mẫu điều kiện linh hoạt nhất tiếng Nhật: diễn tả cả giả định ('Nếu trời mưa') lẫn thời điểm hoàn tất trong tương lai ('Khi nào tới ga'). Vế sau dùng được cả mệnh lệnh, rủ rê, mong muốn.",
      exampleJp: "駅に着いたら、電話してください。",
      exampleKana: "えきに ついたら、でんわして ください。",
      exampleVi: "Khi nào đến ga thì hãy gọi điện cho tôi nhé.",
    },
    {
      pattern: "Vた + ばかりです",
      meaning: "Vừa mới làm xong (theo cảm giác người nói)",
      level: "N4",
      explanation:
        "Diễn tả việc mới xảy ra cách đây chưa lâu theo cảm nhận chủ quan của người nói (có thể vài phút, vài tuần hay vài tháng như mới sang Nhật 3 tháng).",
      exampleJp: "先月、日本に来たばかりです。",
      exampleKana: "せんげつ、にほんに きた ばかりです。",
      exampleVi: "Tôi mới sang Nhật tháng trước thôi.",
    },
    {
      pattern: "Vた + ところです",
      meaning: "Vừa mới làm xong tức thì",
      level: "N4",
      explanation:
        "Nhấn mạnh hành động vừa mới kết thúc ngay tích tắc trước thời điểm nói (thường đi với たった今, さっき). Khác với ばかり ở tính tức thời khách quan.",
      exampleJp: "たった今、会議が終わったところです。",
      exampleKana: "たった いま、かいぎが おわった ところです。",
      exampleVi: "Cuộc họp vừa mới kết thúc ngay tức thì đây.",
    },
    {
      pattern: "Vた + まま",
      meaning: "Cứ để nguyên trạng thái đã...",
      level: "N4",
      explanation:
        "Diễn tả trạng thái sau hành động V1 vẫn giữ nguyên không thay đổi trong lúc hành động V2 diễn ra (thường là việc bất thường hoặc quên tắt/cởi).",
      exampleJp: "電気をつけたまま、寝てしまいました。",
      exampleKana: "でんきを つけた まま、ねて しまいました。",
      exampleVi: "Tôi cứ để nguyên đèn sáng như vậy rồi ngủ quên mất.",
    },
    {
      pattern: "Vた + とき",
      meaning: "Khi đã làm xong A (hoàn tất trước B)",
      level: "N5",
      explanation:
        "Dùng Vた + とき khi hành động A đã hoàn tất xong rồi hành động B mới diễn ra (khác với Vる + とき là trước/đang làm A).",
      exampleJp: "家に帰ったとき、「ただいま」と言います。",
      exampleKana: "いえに かえった とき、「ただいま」と いいます。",
      exampleVi: "Khi đã về tới nhà, người Nhật nói 'Tadaima'.",
    },
    {
      pattern: "Vた + らどうですか",
      meaning: "Hay là bạn thử... xem sao? (gợi ý nhẹ nhàng)",
      level: "N4",
      explanation:
        "Đưa ra đề xuất, lời khuyên nhẹ nhàng và lịch sự hơn ～たほうがいいです, tránh tạo cảm giác áp đặt.",
      exampleJp: "疲れているなら、少し休んだらどうですか。",
      exampleKana: "つかれているなら、すこし やすんだら どうですか。",
      exampleVi: "Nếu mệt thì hay là bạn nghỉ ngơi một chút xem sao?",
    },
    {
      pattern: "Vた + とおりに",
      meaning: "Đúng theo như đã... (làm y hệt)",
      level: "N4",
      explanation:
        "Thực hiện hành động vế sau giống hệt như những gì đã nghe, đã nhìn thấy hoặc đã được hướng dẫn ở vế trước.",
      exampleJp: "私が言ったとおりに、書いてください。",
      exampleKana: "わたしが いった とおりに、かいて ください。",
      exampleVi: "Xin hãy viết đúng y như lời tôi đã nói.",
    },
  ],

  // =========================================================================
  // 5. THỂ て (て形) — 16 mẫu câu đầy đủ
  // =========================================================================
  te: [
    {
      pattern: "Vて + ください",
      meaning: "Xin vui lòng / Hãy làm gì",
      level: "N5",
      explanation:
        "Dùng để nhờ vả, yêu cầu, hướng dẫn hoặc mời mọc một cách lịch sự. Có thể thêm すみませんが phía trước để câu nhờ vả thêm mềm mại.",
      exampleJp: "すみません、ちょっと待ってください。",
      exampleKana: "すみません、ちょっと まって ください。",
      exampleVi: "Xin lỗi, vui lòng đợi một chút ạ.",
    },
    {
      pattern: "Vて + います",
      meaning: "Đang làm gì / Trạng thái kết quả / Thói quen",
      level: "N5",
      explanation:
        "Có 3 nghĩa lớn: (1) Hành động đang diễn ra ngay lúc nói (雨が降っています), (2) Trạng thái kết quả đang duy trì (結婚しています, 住んでいます), (3) Nghề nghiệp/thói quen lặp lại.",
      exampleJp: "今、外は雨が降っています。",
      exampleKana: "いま、そとは あめが ふっています。",
      exampleVi: "Bây giờ bên ngoài trời đang mưa.",
    },
    {
      pattern: "Vて + もいいですか",
      meaning: "Tôi làm gì có được không? (xin phép)",
      level: "N5",
      explanation:
        "Xin phép người khác cho mình thực hiện một hành động. Trả lời đồng ý: はい、いいですよ / どうぞ; từ chối lịch sự: すみません、ちょっと…",
      exampleJp: "窓を開けてもいいですか。",
      exampleKana: "まどを あけても いいですか。",
      exampleVi: "Tôi mở cửa sổ có được không ạ?",
    },
    {
      pattern: "Vて + はいけません",
      meaning: "Không được phép làm gì (cấm đoán)",
      level: "N5",
      explanation:
        "Diễn tả sự cấm đoán mang tính quy định, luật lệ hoặc cảnh báo nghiêm túc. Văn nói thân mật rút gọn thành Vちゃだめ / Vじゃだめ.",
      exampleJp: "この部屋でタバコを吸ってはいけません。",
      exampleKana: "この へやで たばこを すっては いけません。",
      exampleVi: "Không được hút thuốc trong căn phòng này.",
    },
    {
      pattern: "V1て + から、V2",
      meaning: "Sau khi làm xong V1 rồi mới làm V2",
      level: "N5",
      explanation:
        "Nhấn mạnh trình tự chặt chẽ: phải hoàn thành xong V1 thì mới bắt đầu V2. Trong một câu chỉ dùng 1 lần てから.",
      exampleJp: "手を洗ってから、ご飯を食べます。",
      exampleKana: "てを あらってから、ごはんを たべます。",
      exampleVi: "Sau khi rửa tay xong rồi tôi mới ăn cơm.",
    },
    {
      pattern: "V1て、V2て、V3 (Nối hành động / Nguyên nhân)",
      meaning: "Làm A rồi B rồi C / Vì A nên B",
      level: "N5",
      explanation:
        "Dùng để liệt kê chuỗi hành động liên tiếp theo thứ tự thời gian, hoặc diễn tả nguyên nhân dẫn tới kết quả cảm xúc/trạng thái ở vế sau (thì của cả câu quyết định ở động từ cuối).",
      exampleJp: "朝起きて、シャワーを浴びて、会社へ行きます。",
      exampleKana: "あさ おきて、しゃわーを あびて、かいしゃへ いきます。",
      exampleVi: "Sáng tôi thức dậy, tắm vòi sen rồi đi làm.",
    },
    {
      pattern: "Vて + みます",
      meaning: "Thử làm gì xem sao",
      level: "N4",
      explanation:
        "Diễn tả việc làm thử một hành động nào đó để kiểm chứng kết quả hoặc trải nghiệm lần đầu.",
      exampleJp: "この靴を履いてみてもいいですか。",
      exampleKana: "この くつを はいて みても いいですか。",
      exampleVi: "Tôi đi thử đôi giày này có được không?",
    },
    {
      pattern: "Vて + しまいます",
      meaning: "Làm xong hoàn toàn / Lỡ làm mất (tiếc nuối)",
      level: "N4",
      explanation:
        "Hai sắc thái rất quan trọng: (1) Hoàn tất trọn vẹn 100% một việc gì (本を全部読んでしまった), (2) Cảm giác hối tiếc, bất ngờ vì sự việc ngoài ý muốn (財布を忘れてしまった). Văn nói rút gọn: ～ちゃう / ～じゃう.",
      exampleJp: "電車の中に傘を忘れてしまいました。",
      exampleKana: "でんしゃの なかに かさを わすれて しまいました。",
      exampleVi: "Tôi lỡ để quên ô trên tàu điện mất rồi.",
    },
    {
      pattern: "Vて + おきます",
      meaning: "Làm sẵn trước để chuẩn bị / Để nguyên như vậy",
      level: "N4",
      explanation:
        "Thực hiện trước một hành động nhằm chuẩn bị cho sự việc sắp tới, hoặc dọn dẹp sau khi dùng xong, hoặc cố tình để nguyên trạng thái hiện tại. Văn nói rút gọn: ～とく.",
      exampleJp: "旅行の前に、ホテルを予約しておきます。",
      exampleKana: "りょこうの まえに、ほてるを よやくして おきます。",
      exampleVi: "Trước chuyến du lịch tôi đặt sẵn phòng khách sạn trước.",
    },
    {
      pattern: "V(ngoại động từ)て + あります",
      meaning: "Trạng thái đã được ai đó làm sẵn",
      level: "N4",
      explanation:
        "Đi với ngoại động từ (đổi trợ từ を → が) để mô tả kết quả hiện tại của một hành động có chủ ý do ai đó thực hiện trước đó.",
      exampleJp: "壁にカレンダーが掛けてあります。",
      exampleKana: "かべに かれんだーが かけて あります。",
      exampleVi: "Trên tường có treo sẵn một tờ lịch.",
    },
    {
      pattern: "Vて + あげる / くれる / もらう",
      meaning: "Làm giúp / Ai đó làm giúp mình / Được (nhờ) ai làm giúp",
      level: "N4",
      explanation:
        "Diễn tả hành động mang tính ban ơn, giúp đỡ qua lại: あげる (tôi làm cho bạn), くれる (bạn làm cho tôi — chủ ngữ là người giúp), もらう (tôi được/nhờ bạn làm — chủ ngữ là người nhận).",
      exampleJp: "友達が引っ越しを手伝ってくれました。",
      exampleKana: "ともだちが ひっこしを てつだって くれました。",
      exampleVi: "Bạn tôi đã giúp tôi chuyển nhà.",
    },
    {
      pattern: "Vて + きます / いきます",
      meaning: "Đi làm rồi quay lại / Biến đổi theo thời gian",
      level: "N4",
      explanation:
        "Dùng để diễn tả: (1) Đi đâu làm gì rồi quay lại (ちょっと買ってきます), (2) Sự thay đổi dần dần từ quá khứ tới nay (～てきた) hoặc từ nay về sau (～ていく).",
      exampleJp: "最近、少しずつ暖かくなってきました。",
      exampleKana: "さいきん、すこしずつ あたたかく なって きました。",
      exampleVi: "Gần đây trời đã dần dần ấm lên rồi.",
    },
    {
      pattern: "Vて + も",
      meaning: "Dù cho... đi nữa thì vẫn...",
      level: "N4",
      explanation:
        "Diễn tả điều kiện nghịch đảo: dù điều kiện ở vế trước có xảy ra thì kết quả kỳ vọng cũng không đạt được hoặc vẫn giữ nguyên.",
      exampleJp: "何度説明しても、分かりませんでした。",
      exampleKana: "なんど せつめいしても、わかりませんでした。",
      exampleVi: "Dù đã giải thích bao nhiêu lần tôi vẫn không hiểu.",
    },
    {
      pattern: "Vて + いただけませんか / くれませんか",
      meaning: "Nhờ vả lịch sự ('Anh/chị có thể... giúp tôi không?')",
      level: "N4",
      explanation:
        "Lịch sự và khiêm nhường hơn hẳn ～てください khi nhờ người lớn tuổi, cấp trên hoặc người lạ làm giúp việc gì.",
      exampleJp: "すみませんが、写真を撮っていただけませんか。",
      exampleKana: "すみませんが、しゃしんを とって いただけませんか。",
      exampleVi: "Xin lỗi, anh/chị có thể chụp giúp tôi một tấm ảnh được không ạ?",
    },
    {
      pattern: "Vて + ほしい",
      meaning: "Muốn ai đó làm gì cho mình",
      level: "N4",
      explanation:
        "Bày tỏ mong muốn người khác (dùng trợ từ に) thực hiện hành động nào đó. Phủ định: Vないでほしい (muốn ai đừng làm gì). Không dùng trực tiếp với cấp trên.",
      exampleJp: "もっとゆっくり話してほしいです。",
      exampleKana: "もっと ゆっくり はなして ほしいです。",
      exampleVi: "Tôi muốn bạn nói chậm hơn một chút.",
    },
    {
      pattern: "Vて + すみません / ありがとう",
      meaning: "Xin lỗi vì đã... / Cảm ơn vì đã...",
      level: "N4",
      explanation:
        "Nêu lý do trực tiếp cho lời xin lỗi, cảm ơn hoặc cảm xúc vui buồn (嬉しい, 残念だ, 安心した).",
      exampleJp: "遅れてすみませんでした。",
      exampleKana: "おくれて すみませんでした。",
      exampleVi: "Tôi xin lỗi vì đã đến muộn ạ.",
    },
  ],

  // =========================================================================
  // 6. THỂ KHẢ NĂNG (可能形) — 8 mẫu câu đầy đủ
  // =========================================================================
  potential: [
    {
      pattern: "N が + V(可能形)",
      meaning: "Có thể làm gì (đổi trợ từ を → が)",
      level: "N4",
      explanation:
        "Khi chia ngoại động từ sang Thể Khả năng, tân ngữ vốn đi với を thường chuyển sang trợ từ が. Tất cả động từ sau khi chuyển sang Thể Khả năng đều chia tiếp giống Nhóm II.",
      exampleJp: "私は漢字が書けます。",
      exampleKana: "わたしは かんじが かけます。",
      exampleVi: "Tôi có thể viết được chữ Hán.",
    },
    {
      pattern: "V(可能形) + ようになりました",
      meaning: "Đã trở nên có thể làm gì",
      level: "N4",
      explanation:
        "Diễn tả bước tiến về kỹ năng: từ chỗ trước đây không làm được, sau quá trình rèn luyện thì nay đã có thể làm được.",
      exampleJp: "自転車に乗れるようになりました。",
      exampleKana: "じてんしゃに のれる ように なりました。",
      exampleVi: "Tôi đã có thể đi xe đạp được rồi.",
    },
    {
      pattern: "V(可能形ない) + なくなりました",
      meaning: "Đã không còn làm được nữa",
      level: "N4",
      explanation:
        "Diễn tả sự suy giảm khả năng so với trước đây (do tuổi tác, bệnh tật, quên kiến thức hoặc thay đổi hoàn cảnh).",
      exampleJp: "目が悪くなって、小さい字が読めなくなりました。",
      exampleKana: "めが わるくなって、ちいさい じが よめなく なりました。",
      exampleVi: "Mắt kém đi nên tôi không còn đọc được chữ nhỏ nữa.",
    },
    {
      pattern: "V(可能形) + ように、V2",
      meaning: "Để có thể làm được... (mục đích với động từ vô ý chí)",
      level: "N4",
      explanation:
        "Khác với ために (chỉ đi với động từ có ý chí), khi mục đích là 'để có thể làm được' (Thể Khả năng), BẮT BUỘC dùng ように.",
      exampleJp: "日本語が話せるように、毎日練習しています。",
      exampleKana: "にほんごが はなせる ように、まいにち れんしゅうしています。",
      exampleVi: "Tôi luyện tập mỗi ngày để có thể nói được tiếng Nhật.",
    },
    {
      pattern: "N1 は V(可能形) が、N2 は V(可能形ません)",
      meaning: "So sánh tương phản điều làm được và không làm được",
      level: "N4",
      explanation:
        "Dùng trợ từ tương phản は thay cho が để đối chiếu 2 đối tượng (cái này làm được nhưng cái kia thì không).",
      exampleJp: "ひらがなは書けますが、漢字はまだ書けません。",
      exampleKana: "ひらがなは かけますが、かんじは まだ かけません。",
      exampleVi: "Hiragana thì tôi viết được, nhưng Kanji thì vẫn chưa viết được.",
    },
    {
      pattern: "V(可能形) + うちに / 間に",
      meaning: "Tranh thủ khi vẫn còn có thể làm gì",
      level: "N3",
      explanation:
        "Nhấn mạnh việc tận dụng khoảng thời gian còn đủ sức khỏe, điều kiện hoặc cơ hội để làm điều gì đó.",
      exampleJp: "若くて動けるうちに、いろいろな国へ行きたいです。",
      exampleKana: "わかくて うごける うちに、いろいろな くにへ いきたいです。",
      exampleVi: "Tranh thủ lúc còn trẻ và còn đi lại được, tôi muốn đi nhiều nước.",
    },
    {
      pattern: "V(可能形) + だけ",
      meaning: "Làm hết mức có thể",
      level: "N3",
      explanation:
        "Kết hợp Thể Khả năng + だけ (VD: できるだけのことはした, 食べられるだけ食べる) để diễn tả làm đến giới hạn tối đa năng lực.",
      exampleJp: "食べられるだけ食べてくださいね。",
      exampleKana: "たべられる だけ たべて くださいね。",
      exampleVi: "Bạn cứ ăn thoải mái hết sức có thể nhé.",
    },
    {
      pattern: "Phân biệt 見られる / 聞ける vs 見える / 聞こえる",
      meaning: "Khả năng chủ động (có điều kiện) vs Tự lọt vào giác quan",
      level: "N4",
      explanation:
        "見られる / 聞ける là có cơ hội/điều kiện để xem/nghe (có ý chí); còn 見える / 聞こえる là tự nhiên đập vào mắt/lọt vào tai dù không cố nhìn/nghe.",
      exampleJp: "この部屋から富士山が見えます。／ネットで映画が見られます。",
      exampleKana: "この へやから ふじさんが みえます。／ねっとで えいがが みられます。",
      exampleVi: "Từ phòng này nhìn thấy núi Phú Sĩ. / Trên mạng có thể xem phim.",
    },
  ],

  // =========================================================================
  // 7. THỂ Ý CHÍ (意向形) — 8 mẫu câu đầy đủ
  // =========================================================================
  volitional: [
    {
      pattern: "V(意向形) / V(意向形) か",
      meaning: "Rủ rê thân mật ('Cùng làm nhé!')",
      level: "N4",
      explanation:
        "Dạng ngắn thông thường của ～ましょう / ～ましょうか, dùng với bạn bè, người thân để rủ rê cùng làm việc gì đó hoặc tự nhủ với bản thân.",
      exampleJp: "お腹がすいたね。一緒にラーメンを食べよう！",
      exampleKana: "おなかが すいたね。いっしょに らーめんを たべよう！",
      exampleVi: "Đói bụng rồi nhỉ. Cùng ăn mì Ramen đi!",
    },
    {
      pattern: "V(意向形) + と思います",
      meaning: "Định sẽ làm gì (quyết định vừa nảy ra)",
      level: "N4",
      explanation:
        "Diễn tả ý định vừa mới hình thành tại thời điểm nói, mang sắc thái nhẹ nhàng và mềm mỏng hơn ～つもりです. Chỉ dùng cho ngôi thứ nhất.",
      exampleJp: "雨が降りそうなので、傘を持って行こうと思います。",
      exampleKana: "あめが ふりそうなので、かさを もって いこうと おもいます。",
      exampleVi: "Trời trông sắp mưa nên tôi định mang theo ô.",
    },
    {
      pattern: "V(意向形) + と思っています",
      meaning: "Đang dự định làm gì (đã lên kế hoạch từ trước)",
      level: "N4",
      explanation:
        "Diễn tả ý định đã ấp ủ từ trước và vẫn tiếp diễn đến hiện tại. Khác với ～と思う, dạng ～と思っている có thể dùng cho cả ngôi thứ ba (anh ấy đang định...).",
      exampleJp: "週末は家でゆっくり休もうと思っています。",
      exampleKana: "しゅうまつは いえで ゆっくり やすもうと おもっています。",
      exampleVi: "Cuối tuần tôi đang dự định sẽ nghỉ ngơi thư giãn ở nhà.",
    },
    {
      pattern: "V(意向形) + とする",
      meaning: "Định làm / Đúng lúc sắp sửa làm thì...",
      level: "N3",
      explanation:
        "Diễn tả hành động ngay thời khắc sắp sửa thực hiện (thường bị gián đoạn bởi sự việc khác) hoặc sự cố gắng thử làm một việc khó.",
      exampleJp: "家を出ようとしたとき、電話が鳴りました。",
      exampleKana: "いえを でようと した とき、でんわが なりました。",
      exampleVi: "Đúng lúc tôi vừa định bước ra khỏi nhà thì điện thoại reo.",
    },
    {
      pattern: "V(意向形) + としない",
      meaning: "Nhất quyết không chịu làm",
      level: "N3",
      explanation:
        "Diễn tả thái độ bướng bỉnh, hoàn toàn không có chút ý định hay nỗ lực thực hiện hành động nào đó (dùng cho ngôi thứ ba).",
      exampleJp: "彼は自分の間違いを認めようとしない。",
      exampleKana: "かれは じぶんの まちがいを みとめようと しない。",
      exampleVi: "Anh ấy nhất quyết không chịu thừa nhận lỗi sai của mình.",
    },
    {
      pattern: "V(意向形) + かと迷っています",
      meaning: "Đang phân vân không biết có nên làm không",
      level: "N4",
      explanation:
        "Kết hợp Thể Ý chí + か (hoặc AようかBようか) với 迷っている / 考えている để diễn tả sự lưỡng lự giữa các lựa chọn.",
      exampleJp: "新しいパソコンを買おうかどうか迷っています。",
      exampleKana: "あたらしい ぱそこんを かおうか どうか まよっています。",
      exampleVi: "Tôi đang phân vân không biết có nên mua máy tính mới hay không.",
    },
    {
      pattern: "V(意向形) + ではないか / じゃないか",
      meaning: "Nào chúng ta hãy cùng... (kêu gọi mạnh mẽ)",
      level: "N3",
      explanation:
        "Lời kêu gọi, khích lệ đầy nhiệt huyết trong bài phát biểu, hội họp hoặc giữa nhóm bạn bè cùng chung chí hướng.",
      exampleJp: "みんなで力を合わせて頑張ろうじゃないか！",
      exampleKana: "みんなで ちからを あわせて がんばろう じゃないか！",
      exampleVi: "Mọi người hãy cùng chung sức cố gắng lên nào!",
    },
    {
      pattern: "V(意向形) + としても",
      meaning: "Dù có định làm... đi nữa thì cũng...",
      level: "N3",
      explanation:
        "Giả định rằng dù chủ ngữ có ý định hay cố gắng làm V đi nữa thì kết quả vế sau vẫn không thay đổi hoặc bất khả thi.",
      exampleJp: "早く寝ようとしても、目が覚めて眠れません。",
      exampleKana: "はやく ねようと しても、めが さめて ねむれません。",
      exampleVi: "Dù có cố định đi ngủ sớm đi nữa tôi vẫn tỉnh táo không ngủ được.",
    },
  ],

  // =========================================================================
  // 8. THỂ MỆNH LỆNH (命令形) — 7 mẫu câu đầy đủ
  // =========================================================================
  imperative: [
    {
      pattern: "Cổ vũ thể thao & Khích lệ",
      meaning: "Cố lên! Chạy đi! Thắng đi!",
      level: "N4",
      explanation:
        "Dù bình thường Thể Mệnh lệnh nghe thô lỗ, trong cổ vũ thể thao hay động viên thi đấu nó lại mang sắc thái cực kỳ tích cực, tiếp thêm năng lượng mạnh mẽ.",
      exampleJp: "あと少しだ！頑張れ！走れ！",
      exampleKana: "あと すこしだ！がんばれ！はしれ！",
      exampleVi: "Còn chút nữa thôi! Cố lên! Chạy đi!",
    },
    {
      pattern: "Biển báo giao thông & Tình huống khẩn cấp",
      meaning: "Hiệu lệnh bắt buộc, ngắn gọn tức thì",
      level: "N4",
      explanation:
        "Xuất hiện trên biển báo đường bộ (止まれ = STOP) hoặc khi báo động hỏa hoạn, động đất cần truyền đạt hành động sinh tồn trong tích tắc.",
      exampleJp: "火事だ！早く外へ逃げろ！",
      exampleKana: "かじだ！はやく そとへ にげろ！",
      exampleVi: "Cháy rồi! Mau chạy thoát ra ngoài đi!",
    },
    {
      pattern: "「～V(命令形)」と言いました / 言われました",
      meaning: "Trích dẫn lời ra lệnh gián tiếp",
      level: "N4",
      explanation:
        "Cách phổ biến nhất để sử dụng Thể Mệnh lệnh trong hội thoại lịch sự là đặt nó vào lời trích dẫn báo cáo lại mệnh lệnh của người khác (thầy giáo, bố mẹ, sếp).",
      exampleJp: "先生は「もっと勉強しろ」と言いました。",
      exampleKana: "せんせいは「もっと べんきょうしろ」と いいました。",
      exampleVi: "Thầy giáo đã bảo là 'Hãy học chăm chỉ hơn đi'.",
    },
    {
      pattern: "V(命令形) + よ / ぞ",
      meaning: "Mệnh lệnh thân mật / nhấn mạnh (khẩu ngữ nam giới)",
      level: "N4",
      explanation:
        "Thêm trợ từ cuối câu よ giúp giảm bớt độ gay gắt của mệnh lệnh, biến nó thành lời dặn dò/thúc giục thân thiết giữa bạn bè nam hoặc cha con.",
      exampleJp: "風邪をひくなよ、ちゃんとご飯を食べろよ。",
      exampleKana: "かぜを ひくなよ、ちゃんと ごはんを たべろよ。",
      exampleVi: "Đừng để bị cảm đấy nhé, ăn cơm cho đàng hoàng vào.",
    },
    {
      pattern: "V(命令形) + と命令する / 指示する",
      meaning: "Ra lệnh / Chỉ thị phải làm gì",
      level: "N3",
      explanation:
        "Dùng trong tường thuật báo chí, tiểu thuyết hoặc công việc khi thuật lại một chỉ thị bắt buộc từ cấp trên, huấn luyện viên hay cơ quan chức năng.",
      exampleJp: "警察は犯人に「動くな、手を上げろ」と命じた。",
      exampleKana: "けいさつは はんにんに「うごくな、てを あげろ」と めいじた。",
      exampleVi: "Cảnh sát đã ra lệnh cho nghi phạm: 'Đứng im, giơ tay lên'.",
    },
    {
      pattern: "Văn viết & Đề thi: ～せよ / ～よ (Nhóm II & III)",
      meaning: "Mệnh lệnh trang trọng trong văn viết học thuật",
      level: "N3",
      explanation:
        "Trong đề thi đại học, hướng dẫn kỹ thuật hay văn bản hành chính, đuôi ろ của Nhóm II đổi thành よ (見よ, 答えよ), còn する đổi thành せよ (注意せよ, 提出せよ).",
      exampleJp: "次の文章を読んで、問いに答えよ。",
      exampleKana: "つぎの ぶんしょうを よんで、といに こたえよ。",
      exampleVi: "Hãy đọc đoạn văn sau và trả lời các câu hỏi.",
    },
    {
      pattern: "Tục ngữ & Thành ngữ dùng Thể Mệnh lệnh",
      meaning: "Châm ngôn răn dạy ngắn gọn",
      level: "N3",
      explanation:
        "Rất nhiều câu tục ngữ Nhật dùng Thể Mệnh lệnh để tạo âm hưởng dứt khoát, dễ nhớ (VD: 急がば回れ = Dục tốc bất đạt; 郷に入っては郷に従え = Nhập gia tùy tục).",
      exampleJp: "急がば回れ。",
      exampleKana: "いそがば まわれ。",
      exampleVi: "Càng vội thì càng nên đi đường vòng (Dục tốc bất đạt).",
    },
  ],

  // =========================================================================
  // 9. THỂ CẤM CHỈ (禁止形) — 7 mẫu câu đầy đủ
  // =========================================================================
  prohibitive: [
    {
      pattern: "Vる + な (Biển cảnh báo nguy hiểm)",
      meaning: "Cấm làm! (Biển báo công cộng)",
      level: "N4",
      explanation:
        "Công thức duy nhất cho cả 3 nhóm: Thể Từ điển + な (Nhóm II vẫn giữ nguyên る!). Dùng trên biển cảnh báo nguy hiểm, khu vực cấm.",
      exampleJp: "立入禁止！ここに入るな！機械に触るな！",
      exampleKana: "たちいりきんし！ここに はいるな！きかいに さわるな！",
      exampleVi: "Cấm phận sự! Cấm vào đây! Cấm chạm vào máy móc!",
    },
    {
      pattern: "Vる + な (Khẩu ngữ khuyên ngăn thân mật)",
      meaning: "Đừng... nhé! (Động viên, ngăn bạn bè)",
      level: "N4",
      explanation:
        "Giữa bạn bè thân thiết hoặc người trên với người dưới, Thể Cấm chỉ thường dùng để động viên tinh thần (心配するな = Đừng lo, 諦めるな = Đừng bỏ cuộc, 無理するな = Đừng cố quá sức).",
      exampleJp: "大丈夫だよ、心配するな！最後まで諦めるな！",
      exampleKana: "だいじょうぶだよ、しんぱいするな！さいごまで あきらめるな！",
      exampleVi: "Không sao đâu, đừng lo lắng! Đừng bỏ cuộc tới phút cuối!",
    },
    {
      pattern: "「～Vるな」と書いてあります / と言われました",
      meaning: "Trích dẫn nội dung biển cấm / lời căn dặn",
      level: "N4",
      explanation:
        "Khi kể lại quy định cấm đoán cho người khác nghe một cách lịch sự, đặt Thể Cấm chỉ trong ngoặc 「…」 đi với と書いてあります hoặc と言われました.",
      exampleJp: "あそこに「ここで写真を撮るな」と書いてあります。",
      exampleKana: "あそこに「ここで しゃしんを とるな」と かいて あります。",
      exampleVi: "Ở đằng kia có ghi là 'Cấm chụp ảnh tại đây'.",
    },
    {
      pattern: "Vる + なよ",
      meaning: "Đừng có... đấy nhé! (nhắc nhở nhẹ)",
      level: "N4",
      explanation:
        "Thêm よ sau な làm mềm sắc thái cấm đoán, chuyển thành lời nhắc nhở quan tâm giữa những người thân thiết.",
      exampleJp: "明日のテストを忘れるなよ。",
      exampleKana: "あしたの てすとを わすれるなよ。",
      exampleVi: "Đừng có quên bài kiểm tra ngày mai đấy nhé.",
    },
    {
      pattern: "Phân biệt: Vる + な (Cấm!) vs V(bỏ ます) + な (Làm đi!)",
      meaning: "Tránh nhầm nghĩa ngược hoàn toàn!",
      level: "N4",
      explanation:
        "Cực kỳ quan trọng: Thể Từ điển + な = CẤM (食べるな = Đừng ăn!), nhưng Gốc bỏ ます + な (rút gọn của なさい) = HÃY LÀM ĐI (食べな = Ăn đi!). Nhớ giữ る với nhóm II!",
      exampleJp: "それは古いから食べるな！／温かいから早く食べな！",
      exampleKana: "それは ふるいから たべるな！／あたたかいから はやく たべな！",
      exampleVi: "Cái đó cũ rồi đừng ăn! / Còn nóng đấy mau ăn đi!",
    },
    {
      pattern: "Phân biệt ngữ điệu: Vるな↓ (Cấm) vs Vるなあ〜 (Cảm thán)",
      meaning: "Phân biệt cấm đoán và thán phục",
      level: "N4",
      explanation:
        "Cùng đứng sau Thể Từ điển nhưng nếu đọc ngắn, xuống giọng dứt khoát là Thể Cấm chỉ; còn nếu kéo dài giọng なあ〜 lại là trợ từ cảm thán ('...thật đấy nhỉ!').",
      exampleJp: "よく食べるなあ！（Cảm thán） ≠ 食べるな！（Cấm ăn）",
      exampleKana: "よく たべるなあ！ ≠ たべるな！",
      exampleVi: "Cậu ăn khỏe thật đấy nhỉ! ≠ Cấm ăn!",
    },
    {
      pattern: "Vるな + という規則 / 注意",
      meaning: "Quy định / Cảnh báo không được làm gì",
      level: "N3",
      explanation:
        "Dùng という để biến mệnh đề cấm chỉ thành cụm bổ nghĩa cho các danh từ như 規則 (quy tắc), 注意 (lưu ý), 命令 (mệnh lệnh).",
      exampleJp: "廊下を走るなという注意が貼ってあります。",
      exampleKana: "ろうかを はしるなと いう ちゅういが はって あります。",
      exampleVi: "Có dán tờ lưu ý nhắc nhở không được chạy trên hành lang.",
    },
  ],

  // =========================================================================
  // 10. THỂ ĐIỀU KIỆN (条件形 / ば形) — 9 mẫu câu đầy đủ
  // =========================================================================
  conditional: [
    {
      pattern: "Vば + Mệnh đề kết quả",
      meaning: "Nếu làm V thì... (điều kiện giả định chung)",
      level: "N4",
      explanation:
        "Diễn tả điều kiện cần và đủ: hễ điều kiện ở vế trước được đáp ứng thì kết quả ở vế sau sẽ xảy ra. Mang sắc thái giả thuyết logic rõ ràng.",
      exampleJp: "この薬を飲めば、すぐ良くなりますよ。",
      exampleKana: "この くすりを のめば、すぐ よくなりますよ。",
      exampleVi: "Nếu uống thuốc này thì sẽ nhanh khỏi thôi.",
    },
    {
      pattern: "Vば + いいですか",
      meaning: "Tôi nên làm gì thì được ạ? (xin lời khuyên)",
      level: "N4",
      explanation:
        "Mẫu câu lịch sự cực kỳ thông dụng khi muốn hỏi ý kiến, nhờ chỉ dẫn cách giải quyết vấn đề (thường đi cùng từ để hỏi どう, どこ, いつ, 何を).",
      exampleJp: "この書類はどう書けばいいですか。",
      exampleKana: "この しょるいは どう かけば いいですか。",
      exampleVi: "Tài liệu này tôi nên viết như thế nào thì được ạ?",
    },
    {
      pattern: "Vば + いい / いいのに",
      meaning: "Chỉ cần làm... là được / Giá mà... thì hay biết mấy",
      level: "N4",
      explanation:
        "Vばいい dùng để đưa ra lời khuyên/giải pháp nhẹ nhàng; thêm のに (Vばいいのに) bày tỏ ước muốn khác với thực tế hiện tại kèm chút tiếc nuối.",
      exampleJp: "分からないときは、先生に聞けばいいですよ。",
      exampleKana: "わからない ときは、せんせいに きけば いいですよ。",
      exampleVi: "Khi nào không hiểu thì bạn cứ hỏi thầy giáo là được.",
    },
    {
      pattern: "Vば + よかった",
      meaning: "Giá mà đã làm thì tốt biết mấy (hối tiếc)",
      level: "N4",
      explanation:
        "Diễn tả sự ân hận vì đã không làm một việc gì đó trong quá khứ. Phủ định: Vなければよかった (giá mà đừng làm thì tốt hơn).",
      exampleJp: "もっと早く起きればよかったです。",
      exampleKana: "もっと はやく おきれば よかったです。",
      exampleVi: "Giá mà sáng nay tôi dậy sớm hơn thì tốt biết mấy.",
    },
    {
      pattern: "Vば + Vる + ほど",
      meaning: "Càng... càng...",
      level: "N3",
      explanation:
        "Lặp lại cùng một động từ ở dạng Thể Điều kiện + Thể Từ điển + ほど để diễn tả mức độ ở vế sau tăng tiến tỷ lệ thuận với vế trước.",
      exampleJp: "日本語は勉強すればするほど面白いです。",
      exampleKana: "にほんごは べんきょうすれば するほど おもしろいです。",
      exampleVi: "Tiếng Nhật càng học lại càng thấy thú vị.",
    },
    {
      pattern: "V(ない bỏ い) + ければ",
      meaning: "Nếu không làm V thì... (điều kiện phủ định)",
      level: "N4",
      explanation:
        "Chia động từ sang Thể ない, bỏ い rồi thêm ければ để tạo vế điều kiện phủ định (VD: 行かない → 行かなければ).",
      exampleJp: "今すぐ出発しなければ、電車に間に合いません。",
      exampleKana: "いますぐ しゅっぱつしなければ、でんしゃに まにあいません。",
      exampleVi: "Nếu không xuất phát ngay bây giờ thì sẽ không kịp tàu.",
    },
    {
      pattern: "Vば + わかる / できる (Quy luật tất yếu)",
      meaning: "Hễ làm là sẽ hiểu / sẽ thấy ngay",
      level: "N4",
      explanation:
        "Thể ば đặc biệt tự nhiên khi kết hợp với động từ khả năng hoặc tri giác ở vế sau (分かる, 見える, できる, 間に合う).",
      exampleJp: "辞書で調べれば、意味がすぐ分かります。",
      exampleKana: "じしょで しらべれば、いみが すぐ わかります。",
      exampleVi: "Nếu tra trong từ điển thì sẽ hiểu nghĩa ngay lập tức.",
    },
    {
      pattern: "さえ + Vば",
      meaning: "Chỉ cần... thôi là đủ",
      level: "N3",
      explanation:
        "Nhấn mạnh một điều kiện tối thiểu duy nhất: chỉ cần thỏa mãn điều kiện này thì mọi chuyện còn lại đều ổn thỏa.",
      exampleJp: "毎日練習さえすれば、必ず上手になります。",
      exampleKana: "まいにち れんしゅうさえ すれば、かならず じょうずに なります。",
      exampleVi: "Chỉ cần luyện tập mỗi ngày thôi thì chắc chắn sẽ giỏi lên.",
    },
    {
      pattern: "Quy tắc vế sau của ～ば (Động từ trạng thái)",
      meaning: "Khi nào vế sau dùng được ～たい / ～てください?",
      level: "N4",
      explanation:
        "Vế sau ～ば KHÔNG dùng ý chí/mệnh lệnh nếu vế trước là động từ hành động cùng chủ ngữ. Ngoại lệ: được phép dùng khi vế trước là động từ trạng thái (ある, いる, 分かる, 可能形), tính từ hoặc 2 vế khác chủ ngữ.",
      exampleJp: "時間があれば、一緒に旅行に行きたいです。",
      exampleKana: "じかんが あれば、いっしょに りょこうに いきたいです。",
      exampleVi: "Nếu có thời gian thì tôi muốn cùng đi du lịch.",
    },
  ],

  // =========================================================================
  // 11a. THỂ BỊ ĐỘNG (受身形) — 8 mẫu câu đầy đủ
  // =========================================================================
  passive: [
    {
      pattern: "A は B に V(受身形)",
      meaning: "Bị động trực tiếp (A bị / được B làm gì)",
      level: "N4",
      explanation:
        "Người chịu tác động (A) làm chủ ngữ với は, người gây ra hành động (B) đi với trợ từ に. Tùy động từ mà dịch là 'bị' (叱られる) hoặc 'được' (褒められる).",
      exampleJp: "私は母に叱られました。／先生に褒められました。",
      exampleKana: "わたしは ははに しかられました。／せんせいに ほめられました。",
      exampleVi: "Tôi bị mẹ mắng. / Tôi được thầy giáo khen.",
    },
    {
      pattern: "A は B に N を V(受身形)",
      meaning: "Bị động sở hữu (bị ai làm gì lên đồ vật/bộ phận của mình)",
      level: "N4",
      explanation:
        "Đặc trưng ngữ pháp Nhật: đặt chủ nhân (A) làm chủ ngữ は, còn vật sở hữu hoặc bộ phận cơ thể (N — chân, ví, bánh, nhật ký) giữ nguyên trợ từ を.",
      exampleJp: "電車の中で隣の人に足を踏まれました。",
      exampleKana: "でんしゃの なかで となりの ひとに あしを ふまれました。",
      exampleVi: "Trong tàu điện tôi bị người bên cạnh giẫm lên chân.",
    },
    {
      pattern: "Bị động gián tiếp / phiền toái (迷惑の受身)",
      meaning: "Chịu ảnh hưởng bất lợi từ hành động/thiên nhiên",
      level: "N4",
      explanation:
        "Dùng được cả với NỘI động từ (降る, 泣く, 来る, 死ぬ) để diễn tả cảm giác bị làm phiền, rắc rối bởi một sự việc xảy ra ngoài ý muốn.",
      exampleJp: "帰る途中、雨に降られて服が濡れました。",
      exampleKana: "かえる とちゅう、あめに ふられて ふくが ぬれました。",
      exampleVi: "Trên đường về tôi bị dính mưa nên quần áo ướt hết.",
    },
    {
      pattern: "N は [Người tạo] によって V(受身形)",
      meaning: "Được sáng tác / phát minh / xây dựng bởi ai",
      level: "N4",
      explanation:
        "Khi chủ ngữ là tác phẩm nghệ thuật, công trình kiến trúc, phát minh khoa học được tạo ra bởi một cá nhân/tổ chức, dùng によって thay cho に.",
      exampleJp: "この小説は有名な作家によって書かれました。",
      exampleKana: "この しょうせつは ゆうめいな さっかに よって かかれました。",
      exampleVi: "Cuốn tiểu thuyết này được viết bởi một nhà văn nổi tiếng.",
    },
    {
      pattern: "N は [Địa điểm] で V(受身形)",
      meaning: "Bị động khách quan (được tổ chức / sử dụng / bán)",
      level: "N4",
      explanation:
        "Khi không cần hoặc không xác định cụ thể ai là người thực hiện (hội nghị được tổ chức, tiếng Anh được sử dụng rộng rãi), đặt sự vật/sự kiện làm chủ ngữ.",
      exampleJp: "英語は世界中で話されています。",
      exampleKana: "えいごは せかいじゅうで はなされています。",
      exampleVi: "Tiếng Anh được sử dụng trên khắp thế giới.",
    },
    {
      pattern: "N1 は N2 から / で 作られる",
      meaning: "Được làm từ nguyên liệu gì",
      level: "N4",
      explanation:
        "Dùng で khi vẫn nhìn thấy nguyên liệu gốc (木で作られる = làm bằng gỗ); dùng から khi nguyên liệu đã biến đổi tính chất hóa/lý (米から作られる = làm từ gạo thành rượu sake).",
      exampleJp: "日本酒はお米から作られます。",
      exampleKana: "にほんしゅは おこめから つくられます。",
      exampleVi: "Rượu Sake Nhật Bản được làm từ gạo.",
    },
    {
      pattern: "～と言われている / と思われている",
      meaning: "Được cho rằng / Người ta nói rằng",
      level: "N3",
      explanation:
        "Diễn đạt quan niệm chung của xã hội, truyền thuyết hoặc thông tin phổ biến mà không quy về một người nói cụ thể nào.",
      exampleJp: "このお寺は500年前に建てられたと言われています。",
      exampleKana: "この おてらは ごひゃくねん まえに たてられたと いわれています。",
      exampleVi: "Người ta nói rằng ngôi chùa này được xây từ 500 năm trước.",
    },
    {
      pattern: "Lưu ý: Phân biệt Bị động vs Tôn kính ngữ (～れる/られる)",
      meaning: "Cùng hình thức chia nhưng khác ngữ cảnh",
      level: "N4",
      explanation:
        "Động từ chia ～れる/られる vừa là Thể Bị động vừa là một dạng Tôn kính ngữ. Nhận biết: nếu có chủ ngữ là cấp trên/thầy cô và KHÔNG có tác nhân に gây hại thì đó là Tôn kính ngữ.",
      exampleJp: "社長はもう帰られました。（Tôn kính: Giám đốc đã về rồi ạ.）",
      exampleKana: "しゃちょうは もう かえられました。",
      exampleVi: "Giám đốc đã ra về rồi ạ. (Không phải nghĩa bị động!)",
    },
  ],

  // =========================================================================
  // 11b. THỂ SAI KHIẾN (使役形) — 8 mẫu câu đầy đủ
  // =========================================================================
  causative: [
    {
      pattern: "A は B に N を V(使役形) — Ngoại động từ",
      meaning: "Bắt / Yêu cầu B làm N (dùng trợ từ に)",
      level: "N4",
      explanation:
        "Khi động từ là NGOẠI động từ (đã có tân ngữ N を), người thực hiện hành động (B) BẮT BUỘC đi với trợ từ に để tránh lặp 2 trợ từ を trong cùng một mệnh đề.",
      exampleJp: "母は子供に毎日野菜を食べさせます。",
      exampleKana: "ははは こどもに まいにち やさいを たべさせます。",
      exampleVi: "Mẹ bắt con ăn rau mỗi ngày.",
    },
    {
      pattern: "A は B を / に V(使役形) — Nội động từ",
      meaning: "Bắt buộc (を) hay Cho phép (に) B làm gì",
      level: "N4",
      explanation:
        "Với NỘI động từ (không có N を), trợ từ を thiên về sắc thái bắt buộc/sai bảo (出張させる), còn trợ từ に thiên về sắc thái cho phép làm theo ý muốn của B.",
      exampleJp: "部長は私を（に）大阪へ出張させました。",
      exampleKana: "ぶちょうは わたしを おおさかへ しゅっちょうさせました。",
      exampleVi: "Trưởng phòng đã cử tôi đi công tác ở Osaka.",
    },
    {
      pattern: "V(使役て形) + ください / いただけませんか",
      meaning: "Xin phép cho tôi được làm gì (rất lịch sự)",
      level: "N4",
      explanation:
        "Cấu trúc xin phép lịch sự bậc cao: thực chất mang nghĩa 'Xin hãy cho phép tôi làm V'. Rất hay dùng trong môi trường công sở Nhật khi xin nghỉ, xin phát biểu hay xin về sớm.",
      exampleJp: "体調が悪いので、少し休ませてください。",
      exampleKana: "たいちょうが わるいので、すこし やすませて ください。",
      exampleVi: "Vì sức khỏe không tốt nên xin cho phép tôi nghỉ một chút ạ.",
    },
    {
      pattern: "V(使役て形) + くれる / もらう",
      meaning: "Được ai đó cho phép làm điều mình muốn",
      level: "N4",
      explanation:
        "Kết hợp Thể Sai khiến với くれる / もらう biến sắc thái từ 'bắt buộc' thành 'cho phép với lòng biết ơn'.",
      exampleJp: "両親は私を日本へ留学させてくれました。",
      exampleKana: "りょうしんは わたしを にほんへ りゅうがくさせて くれました。",
      exampleVi: "Bố mẹ đã cho phép tôi sang Nhật du học.",
    },
    {
      pattern: "お + V(使役bỏ る) + しました",
      meaning: "Cụm giao tiếp khiêm nhường (お待たせしました)",
      level: "N4",
      explanation:
        "Cụm chào hỏi kinh điển trong dịch vụ và giao tiếp hằng ngày: お待たせしました (Xin lỗi đã để anh/chị phải đợi lâu) xuất phát từ Thể Sai khiến 待たせる.",
      exampleJp: "お待たせしました！遅れてすみません。",
      exampleKana: "おまたせ しました！おくれて すみません。",
      exampleVi: "Xin lỗi đã để anh/chị chờ lâu! Tôi đến muộn quá.",
    },
    {
      pattern: "Sai khiến cảm xúc (喜ばせる / 心配させる / 驚かせる)",
      meaning: "Làm cho ai đó vui / lo lắng / bất ngờ",
      level: "N3",
      explanation:
        "Các động từ chỉ cảm xúc khi chia sang Thể Sai khiến mang nghĩa 'khiến ai đó nảy sinh cảm xúc ấy' (tác nhân có thể là người hoặc sự việc).",
      exampleJp: "両親を心配させてしまって、申し訳ありません。",
      exampleKana: "りょうしんを しんぱいさせて しまって、もうしわけ ありません。",
      exampleVi: "Tôi thật sự xin lỗi vì đã làm bố mẹ phải lo lắng.",
    },
    {
      pattern: "V(使役形) + ない",
      meaning: "Không cho phép ai làm gì",
      level: "N4",
      explanation:
        "Phủ định của Thể Sai khiến diễn tả việc ngăn cấm, không cho người dưới (con cái, nhân viên...) thực hiện hành động đó.",
      exampleJp: "子供に夜遅くまでゲームをさせません。",
      exampleKana: "こどもに よる おそくまで げーむを させません。",
      exampleVi: "Tôi không cho con chơi điện tử tới khuya.",
    },
    {
      pattern: "Sai khiến vô tình / bỏ mặc (腐らせる / 泣かせる)",
      meaning: "Vô tình để xảy ra hậu quả không mong muốn",
      level: "N3",
      explanation:
        "Ngoài bắt buộc/cho phép, Thể Sai khiến còn chỉ việc do sơ suất mà để đồ vật hư hỏng hoặc vô tình làm ai đó buồn/khóc.",
      exampleJp: "冷蔵庫に入れ忘れて、牛乳を腐らせてしまった。",
      exampleKana: "れいぞうこに いれわすれて、ぎゅうにゅうを くさらせて しまった。",
      exampleVi: "Tôi quên bỏ vào tủ lạnh nên lỡ làm sữa bị hỏng mất rồi.",
    },
  ],

  // =========================================================================
  // 11c. THỂ SAI KHIẾN–BỊ ĐỘNG (使役受身形) — 6 mẫu câu đầy đủ
  // =========================================================================
  causativePassive: [
    {
      pattern: "A は B に V(使役受身形)",
      meaning: "A bị B bắt phải làm gì (miễn cưỡng, không muốn)",
      level: "N4",
      explanation:
        "Kết hợp Sai khiến + Bị động để đặt người phải chịu áp lực (A) làm chủ ngữ は và người ép buộc (B) đi với trợ từ に. Luôn hàm chứa cảm giác miễn cưỡng, khó chịu.",
      exampleJp: "子供の頃、嫌いな野菜を食べさせられました。",
      exampleKana: "こどもの ころ、きらいな やさいを たべさせられました。",
      exampleVi: "Hồi nhỏ tôi từng bị bắt ăn loại rau mình ghét.",
    },
    {
      pattern: "Nhóm I rút gọn (～される) vs Đầy đủ (～せられる)",
      meaning: "Cách nói rút gọn phổ biến của Nhóm I",
      level: "N4",
      explanation:
        "Với động từ Nhóm I (TRỪ đuôi す), để phát âm đỡ dài, ～せられる thường được rút gọn thành ～される (書かせられる → 書かされる, 飲ませられる → 飲まされる). Cả hai đều đúng chuẩn!",
      exampleJp: "飲み会で先輩にお酒をたくさん飲まされました。",
      exampleKana: "のみかいで せんぱいに おさけを たくさん のまされました。",
      exampleVi: "Ở tiệc nhậu tôi bị tiền bối ép uống rất nhiều rượu.",
    },
    {
      pattern: "Ngoại lệ Nhóm I đuôi す: KHÔNG rút gọn (～させられる)",
      meaning: "Tránh lỗi sai kinh điển trong JLPT!",
      level: "N4",
      explanation:
        "Động từ Nhóm I kết thúc bằng す (話す, 出す, 渡す, 消す) TUYỆT ĐỐI KHÔNG rút gọn thành さされる vì bị lặp âm 'sa-sa', mà phải giữ nguyên させられる.",
      exampleJp: "みんなの前で日本語で話させられました。",
      exampleKana: "みんなの まえで にほんごで はなさせられました。",
      exampleVi: "Tôi bị bắt phát biểu bằng tiếng Nhật trước mặt mọi người.",
    },
    {
      pattern: "Nhóm II & Nhóm III: Giữ nguyên ～させられる",
      meaning: "Chia chuẩn cho Nhóm II (～る) và Nhóm III (する / 来る)",
      level: "N4",
      explanation:
        "Nhóm II (bỏ る + させられる: 食べさせられる, 覚えさせられる) và Nhóm III (する → させられる, 来る → 来させられる [こさせられる]) KHÔNG bao giờ rút gọn.",
      exampleJp: "昨日、上司に夜遅くまで残業させられました。",
      exampleKana: "きのう、じょうしに よる おそくまで ざんぎょうさせられました。",
      exampleVi: "Hôm qua tôi bị cấp trên bắt tăng ca đến tận đêm khuya.",
    },
    {
      pattern: "Bị bắt buộc bởi hoàn cảnh (待たされる / 立たされる)",
      meaning: "Phải chịu đựng tình huống bất đắc dĩ",
      level: "N3",
      explanation:
        "Ngay cả khi không có một người cụ thể ra lệnh, vẫn dùng Thể Sai khiến–Bị động để diễn tả việc hoàn cảnh (tàu đông, bệnh viện quá tải) buộc mình phải đứng/chờ lâu.",
      exampleJp: "病院が混んでいて、2時間も待たされました。",
      exampleKana: "びょういんが こんでいて、にじかんも またされました。",
      exampleVi: "Bệnh viện đông nghẹt nên tôi phải chờ đợi tới tận 2 tiếng.",
    },
    {
      pattern: "Cảm xúc tự nhiên dâng trào (考えさせられる / 感動させられる)",
      meaning: "Khiến bản thân phải suy ngẫm / cảm động sâu sắc",
      level: "N3",
      explanation:
        "Một cách dùng rất tinh tế ở trình độ trung cấp: không mang nghĩa bị ép khó chịu mà diễn tả một bộ phim, cuốn sách hay câu chuyện tự nhiên khiến lòng mình phải trăn trở, xúc động.",
      exampleJp: "この映画を見て、人生について深く考えさせられました。",
      exampleKana: "この えいがを みて、じんせいに ついて ふかく かんがえさせられました。",
      exampleVi: "Xem xong bộ phim này, tôi cảm thấy mình phải suy ngẫm sâu sắc về cuộc sống.",
    },
  ],
};

export const FORM_PATTERNS: Record<VerbFormKey, VerbFormPattern[]> = {
  dict: [...FORM_PATTERNS_CORE.dict, ...FORM_PATTERNS_N3_N2.dict],
  masu: [...FORM_PATTERNS_CORE.masu, ...FORM_PATTERNS_N3_N2.masu],
  nai: [...FORM_PATTERNS_CORE.nai, ...FORM_PATTERNS_N3_N2.nai],
  ta: [...FORM_PATTERNS_CORE.ta, ...FORM_PATTERNS_N3_N2.ta],
  te: [...FORM_PATTERNS_CORE.te, ...FORM_PATTERNS_N3_N2.te],
  potential: [...FORM_PATTERNS_CORE.potential, ...FORM_PATTERNS_N3_N2.potential],
  volitional: [...FORM_PATTERNS_CORE.volitional, ...FORM_PATTERNS_N3_N2.volitional],
  imperative: [...FORM_PATTERNS_CORE.imperative, ...FORM_PATTERNS_N3_N2.imperative],
  prohibitive: [...FORM_PATTERNS_CORE.prohibitive, ...FORM_PATTERNS_N3_N2.prohibitive],
  conditional: [...FORM_PATTERNS_CORE.conditional, ...FORM_PATTERNS_N3_N2.conditional],
  passive: [...FORM_PATTERNS_CORE.passive, ...FORM_PATTERNS_N3_N2.passive],
  causative: [...FORM_PATTERNS_CORE.causative, ...FORM_PATTERNS_N3_N2.causative],
  causativePassive: [
    ...FORM_PATTERNS_CORE.causativePassive,
    ...FORM_PATTERNS_N3_N2.causativePassive,
  ],
};

export const TOTAL_GRAMMAR_PATTERNS = Object.values(FORM_PATTERNS).reduce(
  (sum, arr) => sum + arr.length,
  0
);
