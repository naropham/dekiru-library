import type { N3ReadingPassage, N3ReadingTip } from "./types";

/**
 * 6 CHIẾN THUẬT VÀNG ĐỌC HIỂU JLPT N3 DÀNH CHO NGƯỜI XUẤT PHÁT TỪ N5
 * Tối ưu điểm tối đa trong 70 phút thi chung Ngữ pháp + Đọc hiểu.
 */
export const N3_READING_TIPS: N3ReadingTip[] = [
  {
    id: "rtip-1",
    step: "01",
    title: "Chiến thuật phân bổ 70 phút (Tuyệt đối không sa lầy)",
    summary:
      "Ngữ pháp (20–23 câu) làm tối đa 18–20 phút. Dành hẳn 50 phút cho Đọc hiểu: làm bài Tìm kiếm thông tin (問題7 — dễ ăn điểm nhất!) và Đoạn ngắn (問題4) TRƯỚC, sau đó mới tới Đoạn trung và Đoạn dài.",
    keywords: ["Ngữ pháp: 18p", "Tìm thông tin: 6p", "Đoạn ngắn: 12p", "Đoạn trung & dài: 30p"],
    trapWarning: "Cấm kẹt quá 4 phút ở 1 câu khó — khoanh tạm, đánh dấu và sang bài Tìm kiếm thông tin lấy chắc 2 câu điểm cao!",
  },
  {
    id: "rtip-2",
    step: "02",
    title: "Luôn đọc CÂU HỎI trước — Khoanh từ khóa rồi mới đọc bài",
    summary:
      "Với người từ N5 lên N3, đọc cả bài từ đầu rất dễ choáng Kanji. Hãy đọc câu hỏi trước để biết đề hỏi 'Tại sao?', 'Gạch chân chỉ điều gì?', hay 'Tác giả nghĩ gì?', rồi quét đúng đoạn chứa câu trả lời.",
    keywords: ["なぜ (Tại sao)", "どういうことか (Nghĩa là gì)", "最も言いたいこと (Điều muốn nói nhất)"],
    trapWarning: "Nếu câu hỏi có cụm gạch chân, đáp án 90% nằm trong 1–2 câu NGAY TRƯỚC hoặc NGAY SAU phần gạch chân đó.",
  },
  {
    id: "rtip-3",
    step: "03",
    title: "Bắt sóng 'Từ nối đảo chiều' — Ý chính tác giả nằm NGAY SAU ĐÓ",
    summary:
      "Văn nghị luận Nhật Bản thường nêu quan điểm phổ thông ở đầu bài, rồi LẬT NGƯỢC bằng từ nối tương phản. Câu đứng ngay sau các từ nối này chính là trái tim của bài đọc.",
    keywords: ["しかし (Tuy nhiên)", "ところが (Thế nhưng)", "だが / けれども", "実は (Thực ra)", "つまり (Tóm lại)"],
    trapWarning: "Đáp án bẫy thường lấy ý của đoạn MỞ ĐẦU (trước chữ しかし) để lừa thí sinh đọc lướt.",
  },
  {
    id: "rtip-4",
    step: "04",
    title: "Tránh bẫy 'Chép nguyên văn từ vựng' — Ưu tiên câu diễn đạt đồng nghĩa",
    summary:
      "Đáp án đúng trong JLPT N3 hiếm khi chép y nguyên từng chữ trong bài, mà thường đổi sang từ đồng nghĩa hoặc cách nói khái quát hơn. Ngược lại, câu nhiễu hay bê nguyên chữ trong bài nhưng đổi đuôi phủ định/mức độ.",
    keywords: ["ばかり (chỉ toàn)", "必ず (nhất định)", "まったく〜ない (hoàn toàn không)"],
    trapWarning: "Cẩn thận các từ cực đoan trong đáp án (必ず, すべて, まったく) — nếu bài chỉ nói 〜かもしれない (có lẽ) thì đáp án cực đoan là SAI.",
  },
  {
    id: "rtip-5",
    step: "05",
    title: "Bắt chuẩn đuôi câu quan điểm & Đại từ chỉ thị",
    summary:
      "Khi đề hỏi 'Tác giả nghĩ gì?', hãy nhìn thẳng vào ĐOẠN CUỐI CÙNG và các đuôi câu nhận định. Khi đề hỏi これ・それ・その〜, luôn dò ngược lên 1–2 câu phía trước.",
    keywords: ["〜と思う", "〜ではないだろうか (Chẳng phải là... sao?)", "〜べきだ", "〜ことが大切だ"],
    trapWarning: "Trong tiếng Nhật, 〜ではないだろうか là cách tác giả khẳng định nhẹ nhàng quan điểm của mình, KHÔNG phải câu hỏi tu từ phủ định!",
  },
  {
    id: "rtip-6",
    step: "06",
    title: "Mẹo ăn trọn 100% bài Tìm kiếm thông tin (情報検索)",
    summary:
      "TUYỆT ĐỐI KHÔNG ĐỌC HẾT TỜ RƠI. Gạch chân 3–4 điều kiện của nhân vật trong câu hỏi (ngày, giờ, giá tiền, độ tuổi, lưu ý dấu ※ ở chân trang), rồi quét bảng loại dần từng dòng sai.",
    keywords: ["※ Chú thích dấu sao", "ただし (Tuy nhiên)", "対象 (Đối tượng)", "締切 (Hạn chót)", "無料 / 割引"],
    trapWarning: "95% đề JLPT N3 giấu 1 điều kiện loại trừ cực hiểm ở dòng chú thích nhỏ ※ phía dưới bảng!",
  },
];

/**
 * 7 BÀI ĐỌC HIỂU CHUẨN 4 DẠNG ĐỀ THI JLPT N3 (14 CÂU HỎI)
 */
export const N3_READING_PASSAGES: N3ReadingPassage[] = [
  // =========================================================================
  // 問題4: ĐOẠN NGẮN (短文) — 2 BÀI
  // =========================================================================
  {
    id: "n3r-short-1",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Thông báo nội bộ",
    titleJp: "来週の全体会議について（変更のお知らせ）",
    titleVi: "Về cuộc họp toàn thể tuần sau (Thông báo thay đổi)",
    paragraphs: [
      "社員のみなさんへ",
      "来週の水曜日（15日）の午前10時から予定していた全体会議ですが、部長が急に出張することになったため、木曜日（16日）の午後2時からに変更します。場所はこれまでと同じ第2会議室です。",
      "なお、当日は新しい商品の資料を配りますので、各自ノートと筆記用具だけ持ってきてください。パソコンは必要ありません。",
      "総務部 佐藤",
    ],
    paragraphsHira: [
      "しゃいんの みなさんへ",
      "らいしゅうの すいようび（じゅうごにち）の ごぜん じゅうじから よていしていた ぜんたい かいぎですが、ぶちょうが きゅうに しゅっちょう することに なったため、もくようび（じゅうろくにち）の ごご にじからに へんこうします。ばしょは これと おなじ だいに かいぎしつです。",
      "なお、とうじつは あたらしい しょうひんの しりょうを くばりますので、かくじ のーとと ひっきようぐだけ もってきてください。ぱそこんは ひつようありません。",
      "そうむぶ さとう",
    ],
    translationVi:
      "Gửi toàn thể nhân viên,\nCuộc họp toàn thể dự kiến vào 10 giờ sáng thứ Tư tuần sau (ngày 15), do trưởng phòng đột xuất phải đi công tác nên sẽ đổi sang 2 giờ chiều thứ Năm (ngày 16). Địa điểm vẫn là phòng họp số 2 như trước đây.\nNgoài ra, vào ngày hôm đó chúng tôi sẽ phát tài liệu về sản phẩm mới nên mỗi người chỉ cần mang theo vở và đồ dùng viết. Không cần mang máy tính.\nPhòng Hành chính — Sato.",
    questions: [
      {
        id: "n3r-short-1-q1",
        questionJp: "社員は全体会議の日に、何を持っていかなければなりませんか。",
        questionVi: "Vào ngày họp toàn thể, nhân viên cần mang theo thứ gì?",
        options: [
          "新しい商品の資料とノート",
          "ノートと筆記用具",
          "パソコンと筆記用具",
          "新しい商品の資料とパソコン",
        ],
        correctIndex: 1,
        evidenceJp: "各自ノートと筆記用具だけ持ってきてください。パソコンは必要ありません。",
        explanation:
          "Tài liệu sản phẩm mới sẽ được phát tại chỗ (配ります), máy tính không cần (必要ありません) → nhân viên chỉ cần mang vở và dụng cụ viết (ノートと筆記用具).",
      },
    ],
  },
  {
    id: "n3r-short-2",
    type: "short",
    typeLabel: "Đoạn ngắn (短文)",
    mondaiLabel: "問題4 • Đoạn văn cảm nhận",
    titleJp: "毎日の少しの運動",
    titleVi: "Vận động một chút mỗi ngày",
    paragraphs: [
      "健康のために運動を始めたいと思っても、「毎日1時間走ろう」のように高い目標を立てると、忙しかったり疲れたりした日に休んでしまい、そのまま続かなくなることが多い。",
      "しかし、1日5分のストレッチや、一駅分だけ歩くことなら、誰でも無理なく続けられる。大切なのは、最初から完璧を目指すことではなく、少しでも毎日続ける習慣を作ることなのだ。",
    ],
    paragraphsHira: [
      "けんこうの ために うんどうを はじめたいと おもっても、「まいにち いちじかん はしろう」の ように たかい もくひょうを たてると、いそがしかったり つかれたりした ひに やすんでしまい、そのまま つづかなくなる ことが おおい。",
      "しかし、いちにち ごふんの すとれっちや、ひとえきぶんだけ あるく ことなら、だれでも むりなく つづけられる。たいせつなのは、さいしょから かんぺきを めざす ことではなく、すこしでも まいにち つづける しゅうかんを つくる ことなのだ。",
    ],
    translationVi:
      "Dù muốn bắt đầu vận động vì sức khỏe, nhưng nếu đặt mục tiêu quá cao như 'mỗi ngày chạy 1 tiếng', thì vào những ngày bận hay mệt ta dễ nghỉ và từ đó bỏ luôn. Tuy nhiên, nếu chỉ giãn cơ 5 phút mỗi ngày hay đi bộ 1 trạm tàu thì ai cũng có thể duy trì nhẹ nhàng. Điều quan trọng không phải hướng tới sự hoàn hảo ngay từ đầu, mà là tạo thói quen duy trì dù chỉ một chút mỗi ngày.",
    questions: [
      {
        id: "n3r-short-2-q1",
        questionJp: "筆者がこの文章で最も言いたいことは何ですか。",
        questionVi: "Điều tác giả muốn nói nhất trong đoạn văn này là gì?",
        options: [
          "健康のために毎日1時間以上走るべきだ。",
          "忙しい日は無理をせず、運動を完全に休んだほうがいい。",
          "高い目標を立てるより、無理なく毎日続ける習慣が大切だ。",
          "ストレッチよりも一駅分歩くほうが健康に効果がある。",
        ],
        correctIndex: 2,
        evidenceJp: "大切なのは、最初から完璧を目指すことではなく、少しでも毎日続ける習慣を作ることなのだ。",
        explanation:
          "Áp dụng mẹo từ nối đảo chiều しかし + câu kết 大切なのは〜: ý chính là thay vì đặt mục tiêu quá cao/hoàn hảo, hãy duy trì thói quen nhẹ nhàng mỗi ngày.",
      },
    ],
  },

  // =========================================================================
  // 問題5: ĐOẠN TRUNG (中文) — 2 BÀI
  // =========================================================================
  {
    id: "n3r-med-1",
    type: "medium",
    typeLabel: "Đoạn trung (中文)",
    mondaiLabel: "問題5 • Văn nghị luận đời sống",
    titleJp: "「ありがとう」を声に出す力",
    titleVi: "Sức mạnh của việc nói lời 'Cảm ơn' thành tiếng",
    paragraphs: [
      "親しい家族や毎日顔を合わせる同僚に対しては、「言わなくても分かっているだろう」と思い、つい感謝の言葉を省略してしまうことがある。私も以前は、妻が毎日作ってくれるお弁当に対して、心の中では感謝しながらも、ほとんど言葉にしていなかった。",
      "ところが、ある日、仕事で疲れて帰宅したとき、ふと「毎日おいしいお弁当をありがとう」と声に出して伝えてみた。すると、妻はとても嬉しそうな笑顔を見せて、「こちらこそ、毎日お仕事お疲れさま」と言ってくれたのである。①その瞬間、家の中の空気がぐっと温かくなったように感じた。",
      "感謝の気持ちは、心の中にしまっておくだけでは相手には十分に伝わらない。たとえ小さなことであっても、言葉にして伝えることで、相手を幸せにするだけでなく、自分自身の心も穏やかになるのではないだろうか。",
    ],
    paragraphsHira: [
      "したしい かぞくや まいにち かおを あわせる どうりょうに たいしては、「いわなくても わかっているだろう」と おもい、つい かんしゃの ことばを しょうりゃく してしまう ことが ある。わたしも いぜんは、つまが まいにち つくってくれる おべんとうに たいして、こころの なかでは かんしゃ しながらも、ほとんど ことばに していなかった。",
      "ところが、あるひ、しごとで つかれて きたくした とき、ふと「まいにち おいしい おべんとうを ありがとう」と こえに だして つたえてみた。すると、つまは とても うれしそうな えがおを みせて、「こちらこそ、まいにち おしごと おつかれさま」と いってくれたのである。①その しゅんかん、いえの なかの くうきが ぐっと あたたかくなった ように かんじた。",
      "かんしゃの きもちは、こころの なかに しまっておく だけでは あいてには じゅうぶんに つたわらない。たとえ ちいさな ことで あっても、ことばに して つたえる ことで、あいてを しあわせに する だけでなく、じぶんじしんの こころも おだやかに なるのではないだろうか。",
    ],
    translationVi:
      "Đối với gia đình thân thiết hay đồng nghiệp gặp mặt hàng ngày, ta hay nghĩ 'không nói chắc họ cũng hiểu' nên lỡ lược bỏ lời cảm ơn. Trước đây tôi cũng vậy, dù trong lòng biết ơn hộp cơm vợ làm mỗi ngày nhưng hầu như không nói thành lời.\nThế nhưng, một hôm khi đi làm mệt về nhà, tôi chợt nói thành tiếng: 'Cảm ơn em mỗi ngày đều làm cơm hộp ngon'. Lập tức, vợ tôi nở nụ cười rạng rỡ và đáp: 'Em mới phải cảm ơn anh, anh đi làm vất vả rồi'. ①Khoảnh khắc đó, tôi cảm thấy bầu không khí trong nhà ấm áp hẳn lên.\nLòng biết ơn nếu chỉ giữ trong lòng thì không thể truyền đạt trọn vẹn tới đối phương. Cho dù là chuyện nhỏ nhặt, việc nói ra thành lời chẳng phải không chỉ làm đối phương hạnh phúc mà còn khiến chính lòng mình trở nên bình yên hơn sao?",
    questions: [
      {
        id: "n3r-med-1-q1",
        questionJp: "筆者が以前、妻に感謝の言葉をあまり言わなかったのはなぜですか。",
        questionVi: "Tại sao trước đây tác giả ít nói lời cảm ơn với vợ?",
        options: [
          "妻の作るお弁当があまりおいしくなかったから。",
          "忙しくて妻と顔を合わせる時間がなかったから。",
          "言葉にしなくても気持ちは伝わっていると思っていたから。",
          "恥ずかしくて感謝の気持ちを持てなかったから。",
        ],
        correctIndex: 2,
        evidenceJp: "「言わなくても分かっているだろう」と思い、つい感謝の言葉を省略してしまうことがある。",
        explanation: "Đoạn 1 nêu rõ tâm lý 'không nói chắc đối phương cũng hiểu' (言わなくても分かっているだろう).",
      },
      {
        id: "n3r-med-1-q2",
        questionJp: "①「その瞬間」とは、どんなときですか。",
        questionVi: "① 'Khoảnh khắc đó' chỉ lúc nào?",
        options: [
          "仕事で疲れて帰宅したとき",
          "感謝を伝えたら、妻が笑顔で優しい言葉を返してくれたとき",
          "妻がお弁当を作り終えたとき",
          "同僚から「ありがとう」と言われたとき",
        ],
        correctIndex: 1,
        evidenceJp: "妻はとても嬉しそうな笑顔を見せて、「こちらこそ、毎日お仕事お疲れさま」と言ってくれたのである。",
        explanation: "Áp dụng mẹo dò ngược đại từ その: nằm ngay câu trước đó — lúc vợ mỉm cười đáp lại lời cảm ơn.",
      },
      {
        id: "n3r-med-1-q3",
        questionJp: "筆者の考えに合っているものはどれですか。",
        questionVi: "Nhận định nào khớp với suy nghĩ của tác giả?",
        options: [
          "親しい人ほど、感謝の言葉は心の中で思うだけで十分だ。",
          "大きな親切を受けたときだけ、お礼を言えばよい。",
          "感謝を言葉で伝えると、相手だけでなく自分の心も良くなる。",
          "言葉で伝えるより、プレゼントを贈るほうが気持ちが伝わる。",
        ],
        correctIndex: 2,
        evidenceJp: "言葉にして伝えることで、相手を幸せにするだけでなく、自分自身の心も穏やかになるのではないだろうか。",
        explanation: "Câu cuối dùng đuôi のではないだろうか để khẳng định quan điểm: nói lời cảm ơn tốt cho cả đối phương lẫn chính mình.",
      },
    ],
  },
  {
    id: "n3r-med-2",
    type: "medium",
    typeLabel: "Đoạn trung (中文)",
    mondaiLabel: "問題5 • Khoa học & Thói quen",
    titleJp: "効果的な昼寝のとり方",
    titleVi: "Cách ngủ trưa hiệu quả",
    paragraphs: [
      "午後の仕事や勉強中に強い眠気を感じ、集中力が落ちてしまう人は多い。そんなとき、短い昼寝をすると頭がすっきりして、その後の作業効率が上がることが研究で分かっている。",
      "ただし、昼寝の長さには注意が必要だ。30分以上眠ってしまうと、脳が深い眠りに入ってしまい、起きた後にぼんやりしたり、夜の睡眠に悪影響が出たりすることがある。最も効果的とされているのは、15分から20分程度の短い昼寝である。",
      "また、寝る直前にコーヒーなどを一杯飲んでおくと、ちょうど起きる頃にカフェインの効果が現れ、目覚めやすくなると言われている。",
    ],
    paragraphsHira: [
      "ごごの しごとや べんきょうちゅうに つよい ねむけを かんじ、しゅうちゅうりょくが おちてしまう ひとは おおい。そんな とき、みじかい ひるねを すると あたまが すっきりして、そのごの さぎょう こうりつが あがる ことが けんきゅうで わかっている。",
      "ただし、ひるねの ながさには ちゅういが ひつようだ。さんじゅっぷん いじょう ねむって しまうと、のうが ふかい ねむりに はいってしまい、おきた あとに ぼんやりしたり、よるの すいみんに あくえいきょうが でたり する ことが ある。もっとも こうかてきと されているのは、じゅうごふんから にじゅっぷん ていどの みじかい ひるねで ある。",
      "また、ねる ちょくぜんに こーひーなどを いっぱい のんでおくと、ちょうど おきる ころに かふぇいんの こうかが あらわれ、めざめやすく なると いわれている。",
    ],
    translationVi:
      "Nhiều người cảm thấy buồn ngủ nặng và giảm tập trung vào buổi chiều khi làm việc hay học tập. Nghiên cứu cho thấy khi đó chỉ cần ngủ trưa ngắn sẽ giúp đầu óc tỉnh táo và tăng hiệu suất làm việc sau đó.\nTuy nhiên, cần chú ý độ dài giấc ngủ trưa. Nếu ngủ quá 30 phút, não sẽ bước vào giấc ngủ sâu khiến sau khi dậy bị mơ màng hoặc ảnh hưởng xấu đến giấc ngủ ban đêm. Thời lượng hiệu quả nhất được cho là ngủ ngắn khoảng 15 đến 20 phút.\nNgoài ra, người ta nói rằng nếu uống một tách cà phê ngay trước khi chợp mắt, đúng lúc thức dậy tác dụng của caffeine sẽ phát huy giúp dễ tỉnh táo hơn.",
    questions: [
      {
        id: "n3r-med-2-q1",
        questionJp: "昼寝を30分以上すると、どんな問題が起きることがありますか。",
        questionVi: "Nếu ngủ trưa trên 30 phút thì có thể xảy ra vấn đề gì?",
        options: [
          "カフェインの効果が全く出なくなる。",
          "起きた後ぼんやりしたり、夜眠りにくくなったりする。",
          "午後の作業効率が2倍以上上がる。",
          "頭が痛くなって仕事ができなくなる。",
        ],
        correctIndex: 1,
        evidenceJp: "30分以上眠ってしまうと、起きた後にぼんやりしたり、夜の睡眠に悪影響が出たりすることがある。",
        explanation: "Đoạn 2 sau chữ ただし (tuy nhiên) nêu rõ 2 hệ quả: tỉnh dậy mơ màng và ảnh hưởng xấu giấc ngủ đêm.",
      },
      {
        id: "n3r-med-2-q2",
        questionJp: "この文章の内容と合っているものはどれですか。",
        questionVi: "Nội dung nào khớp với bài viết?",
        options: [
          "昼寝は長ければ長いほど、集中力が回復する。",
          "コーヒーは昼寝から起きた後に飲むと最も効果的だ。",
          "15分から20分ほどの昼寝の前にコーヒーを飲むと起きやすい。",
          "午後眠くなっても、昼寝は絶対にしないほうがいい。",
        ],
        correctIndex: 2,
        evidenceJp: "15分から20分程度の短い昼寝である。また、寝る直前にコーヒーなどを一杯飲んでおくと、目覚めやすくなる。",
        explanation: "Kết hợp đoạn 2 (15–20 phút) và đoạn 3 (uống cà phê ngay trước khi ngủ trưa → dễ tỉnh dậy).",
      },
      {
        id: "n3r-med-2-q3",
        questionJp: "寝る直前にコーヒーを飲むことが勧められているのはなぜですか。",
        questionVi: "Tại sao lại khuyên uống cà phê ngay trước khi ngủ trưa?",
        options: [
          "すぐに深い眠りに入れるようになるから。",
          "ちょうど起きる頃にカフェインが効いて目覚めやすくなるから。",
          "夜の睡眠時間を短くすることができるから。",
          "昼寝の時間を1時間以上に延ばせるから。",
        ],
        correctIndex: 1,
        evidenceJp: "ちょうど起きる頃にカフェインの効果が現れ、目覚めやすくなると言われている。",
        explanation: "Đoạn cuối giải thích rõ: uống ngay trước khi chợp mắt thì đúng lúc thức dậy caffeine phát huy tác dụng giúp dễ tỉnh táo.",
      },
    ],
  },

  // =========================================================================
  // 問題6: ĐOẠN DÀI (長文) — 1 BÀI (3 CÂU HỎI)
  // =========================================================================
  {
    id: "n3r-long-1",
    type: "long",
    typeLabel: "Đoạn dài (長文)",
    mondaiLabel: "問題6 • Bài luận trải nghiệm",
    titleJp: "間違いを恐れずに話すこと",
    titleVi: "Nói chuyện mà không sợ mắc lỗi",
    paragraphs: [
      "私が日本語の勉強を始めたばかりのころ、一番苦手だったのは会話だった。文法や単語をテストで答えることはできても、いざ日本人と話そうとすると、「間違えたら恥ずかしい」「変な日本語だと思われるのではないか」と不安になり、言葉が出てこなくなってしまったのである。",
      "そんな私の考えが変わったのは、日本の大学で留学生向けの交流会に参加したときのことだ。そこで出会った日本人の学生が、たどたどしい英語で一生懸命私に話しかけてくれた。彼の英語には文法の間違いもいくつかあったが、私はそれを「恥ずかしい」とは全く思わなかった。むしろ、「自分の国の言葉で話そうとしてくれて嬉しい」と温かい気持ちになったのである。",
      "その経験を通して、私は大切なことに気づいた。相手が求めているのは、①完璧な文法で話すことではなく、自分の気持ちを伝えようとする姿勢なのだ。間違えても、相手はきっと理解しようとしてくれる。",
      "それ以来、私は失敗を恐れずに積極的に日本語で話しかけることにしている。もちろん今でも言い間違えることは多いが、以前よりずっと会話が楽しくなり、友達もたくさん増えた。語学を上達させる一番の近道は、間違いを気にしすぎず、まずは口に出してみることだと思う。",
    ],
    paragraphsHira: [
      "わたしが にほんごの べんきょうを はじめたばかりの ころ、いちばん にがてだったのは かいわだった。ぶんぽうや たんごを てすとで こたえる ことは できても、いざ にほんじんと はなそうと すると、「まちがえたら はずかしい」「へんな にほんごだと おもわれるのではないか」と ふあんに なり、ことばが でてこなく なってしまったのである。",
      "そんな わたしの かんがえが かわったのは、にほんの だいがくで りゅうがくせい むけの こうりゅうかいに さんかした ときの ことだ。そこで であった にほんじんの がくせいが、たどたどしい えいごで いっしょうけんめい わたしに はなしかけてくれた。かれの えいごには ぶんぽうの まちがいも いくつか あったが、わたしは それを「はずかしい」とは まったく おもわなかった。むしろ、「じぶんの くにの ことばで はなそうと してくれて うれしい」と あたたかい きもちに なったのである。",
      "その けいけんを とおして、わたしは たいせつな ことに きづいた。あいてが もとめているのは、①かんぺきな ぶんぽうで はなす ことではなく、じぶんの きもちを つたえようと する しせいなのだ。まちがえても、あいては きっと りかいしようと してくれる。",
      "それいらい、わたしは しっぱいを おそれずに せっきょくてきに にほんごで はなしかける ことに している。もちろん いまでも いいまちがえる ことは おおいが、いぜんより ずっと かいわが たのしくなり、ともだちも たくさん ふえた。ごがくを じょうたつさせる いちばんの ちかみちは、まちがいを きにしすぎず、まずは くちに だしてみる ことだと おもう。",
    ],
    translationVi:
      "Hồi mới bắt đầu học tiếng Nhật, kỹ năng tôi kém nhất là hội thoại. Dù làm bài kiểm tra ngữ pháp hay từ vựng được, nhưng hễ định nói chuyện với người Nhật là tôi lại lo 'sai thì xấu hổ', 'nhỡ bị nghĩ tiếng Nhật kỳ cục' nên không thốt nên lời.\nSuy nghĩ đó của tôi thay đổi khi tôi tham gia buổi giao lưu du học sinh tại đại học Nhật Bản. Một sinh viên Nhật tôi gặp ở đó đã cố gắng bắt chuyện với tôi bằng thứ tiếng Anh còn bập bẹ. Tiếng Anh của cậu ấy có vài lỗi ngữ pháp nhưng tôi hoàn toàn không nghĩ đó là 'xấu hổ', trái lại còn thấy rất ấm áp vì cậu ấy cố gắng nói bằng ngôn ngữ nước mình.\nQua trải nghiệm đó tôi nhận ra điều quan trọng: điều đối phương mong đợi ①không phải là nói đúng ngữ pháp hoàn hảo, mà là thái độ muốn truyền đạt tâm ý. Dù có sai, đối phương chắc chắn vẫn sẽ cố gắng hiểu.\nTừ đó trở đi, tôi tập thói quen chủ động nói tiếng Nhật không sợ sai. Tất nhiên bây giờ vẫn hay nói nhầm, nhưng hội thoại vui hơn trước rất nhiều và có thêm nhiều bạn. Con đường ngắn nhất để giỏi ngoại ngữ theo tôi là đừng quá bận tâm lỗi sai mà trước hết hãy mở miệng nói ra.",
    questions: [
      {
        id: "n3r-long-1-q1",
        questionJp: "日本語を始めたころ、筆者が日本人と話せなかった理由は何ですか。",
        questionVi: "Lúc mới học tiếng Nhật, lý do tác giả không nói chuyện được với người Nhật là gì?",
        options: [
          "文法や単語を全く覚えていなかったから。",
          "間違えることを恥ずかしいと思い、不安になってしまったから。",
          "日本人の話すスピードが速すぎて聞き取れなかったから。",
          "交流会に参加する機会が一度もなかったから。",
        ],
        correctIndex: 1,
        evidenceJp: "「間違えたら恥ずかしい」「変な日本語だと思われるのではないか」と不安になり、言葉が出てこなくなってしまった。",
        explanation: "Đoạn 1 nêu rõ tác giả làm được bài test nhưng sợ sai/xấu hổ nên không nói ra lời.",
      },
      {
        id: "n3r-long-1-q2",
        questionJp: "日本人学生の英語を聞いて、筆者はどう感じましたか。",
        questionVi: "Khi nghe tiếng Anh của bạn sinh viên Nhật, tác giả cảm thấy thế nào?",
        options: [
          "文法の間違いが多くて恥ずかしいと思った。",
          "英語をもっと勉強するべきだと厳しく感じた。",
          "一生懸命話しかけてくれて嬉しいと感じた。",
          "意味が全く分からず困ってしまった。",
        ],
        correctIndex: 2,
        evidenceJp: "むしろ、「自分の国の言葉で話そうとしてくれて嬉しい」と温かい気持ちになったのである。",
        explanation: "Bẫy chép từ '恥ずかしい' ở đáp án A bị phủ định (全く思わなかった). Sau chữ むしろ là cảm giác ấm áp, vui vẻ.",
      },
      {
        id: "n3r-long-1-q3",
        questionJp: "筆者が語学を上達させるために最も大切だと考えていることは何ですか。",
        questionVi: "Điều tác giả cho là quan trọng nhất để giỏi ngoại ngữ là gì?",
        options: [
          "まず文法を完璧にしてから会話を始めること。",
          "間違いを恐れすぎず、積極的に声に出して話すこと。",
          "日本語ではなく英語だけで交流すること。",
          "毎日単語テストを100問以上解くこと。",
        ],
        correctIndex: 1,
        evidenceJp: "語学を上達させる一番の近道は、間違いを気にしすぎず、まずは口に出してみることだと思う。",
        explanation: "Câu kết đoạn 4 chốt rõ quan điểm: đừng quá sợ sai, hãy chủ động mở lời nói ra.",
      },
      {
        id: "n3r-long-1-q4",
        questionJp: "①「完璧な文法で話すことではなく、自分の気持ちを伝えようとする姿勢」とあるが、その結果、筆者の生活はどう変わったか。",
        questionVi: "Sau khi nhận ra điều ①, cuộc sống của tác giả đã thay đổi như thế nào?",
        options: [
          "言い間違いを一度もしなくなった。",
          "以前より会話が楽しくなり、友達もたくさん増えた。",
          "文法や単語の勉強を完全にやめてしまった。",
          "交流会に参加するのが嫌になってしまった。",
        ],
        correctIndex: 1,
        evidenceJp: "以前よりずっと会話が楽しくなり、友達もたくさん増えた。",
        explanation: "Đoạn 4 nêu rõ dù vẫn đôi khi nói nhầm nhưng hội thoại vui hơn trước rất nhiều và kết thêm nhiều bạn mới.",
      },
    ],
  },

  // =========================================================================
  // 問題7: TÌM KIẾM THÔNG TIN (情報検索) — 2 BÀI (4 CÂU HỎI)
  // =========================================================================
  {
    id: "n3r-info-1",
    type: "info",
    typeLabel: "Tìm kiếm thông tin (情報検索)",
    mondaiLabel: "問題7 • Tờ rơi trung tâm thể thao",
    titleJp: "さくら市民プール・秋の水泳教室のご案内",
    titleVi: "Thông báo Lớp học bơi mùa thu — Bể bơi công dân Sakura",
    paragraphs: [
      "初心者から経験者まで、目的に合わせて選べる4つのコースをご用意しています。ぜひご応募ください。",
    ],
    paragraphsHira: [
      "しょしんしゃから けいけんしゃまで、もくてきに あわせて えらべる よっつの こーすを ごようい しています。ぜひ ごおうぼください。",
    ],
    infoTable: {
      headers: ["コース名 (Khóa)", "曜日・時間 (Lịch)", "対象 (Đối tượng)", "参加費 (Phí / 8 buổi)"],
      rows: [
        ["A. 初心者コース (Cơ bản)", "火・木 10:00〜11:30", "18歳以上・泳げない人", "6,000円"],
        ["B. ナイト健康コース (Tối)", "水・金 19:00〜20:30", "18歳以上・誰でもOK", "7,000円"],
        ["C. 週末ステップアップ (Cuối tuần)", "土 14:00〜15:30", "中学生以上・25m泳げる人", "5,500円"],
        ["D. 親子ふれあい水泳 (Gia đình)", "日 10:00〜11:00", "小学生と保護者", "4,000円"],
      ],
      notes: [
        "※ さくら市に住んでいる人（または市内に通勤・通学している人）は、どのコースも参加費が1,000円割引になります。",
        "※ 申し込み方法：10月10日（金）までに、受付窓口またはメールにてお申し込みください。（電話不可）",
        "※ 水泳帽とゴーグルは各自でご持参ください。",
      ],
    },
    translationVi:
      "Lớp học bơi mùa thu Bể bơi Sakura (4 khóa A/B/C/D).\nLưu ý quan trọng (※): Người sống/đi làm/đi học trong thành phố Sakura được giảm 1,000 yên cho mọi khóa. Hạn đăng ký trước thứ Sáu 10/10 tại quầy hoặc qua email (KHÔNG nhận qua điện thoại). Tự mang mũ bơi và kính bơi.",
    questions: [
      {
        id: "n3r-info-1-q1",
        questionJp:
          "山田さん（28歳・会社員）は平日の昼間は仕事があり、まだ25m泳ぐことができません。山田さんが参加できるコースはどれですか。",
        questionVi:
          "Anh Yamada (28 tuổi, nhân viên văn phòng) bận làm ban ngày các ngày thường và chưa bơi được 25m. Anh Yamada có thể tham gia khóa nào?",
        options: [
          "A. 初心者コース",
          "B. ナイト健康コース",
          "C. 週末ステップアップ",
          "D. 親子ふれあい水泳",
        ],
        correctIndex: 1,
        evidenceJp: "B. ナイト健康コース：水・金 19:00〜20:30 / 18歳以上・誰でもOK",
        explanation:
          "Loại trừ theo điều kiện: Bận ban ngày ngày thường → loại A (10:00 T3/T5). Chưa bơi được 25m → loại C (yêu cầu bơi được 25m). Không có con tiểu học → loại D. Chỉ còn B (tối 19:00, ai cũng tham gia được)!",
      },
      {
        id: "n3r-info-1-q2",
        questionJp:
          "さくら市内の会社に勤めているリンさん（24歳）がBコースに申し込む場合、正しい組み合わせはどれですか。",
        questionVi:
          "Bạn Linh (24 tuổi) làm việc tại công ty trong TP Sakura đăng ký khóa B thì tổ hợp nào đúng?",
        options: [
          "参加費は7,000円で、電話で申し込む。",
          "参加費は6,000円で、10月10日までにメールで申し込む。",
          "参加費は7,000円で、10月10日までに窓口で申し込む。",
          "参加費は6,000円で、電話かメールで申し込む。",
        ],
        correctIndex: 1,
        evidenceJp: "※ 市内に通勤している人は1,000円割引 / 10月10日までに窓口またはメール（電話不可）",
        explanation:
          "Bẫy chú thích ※ kinh điển! Khóa B giá gốc 7,000 yên, nhưng bạn Linh làm việc trong TP Sakura (市内に通勤) nên được giảm 1,000 yên còn 6,000 yên, và KHÔNG nhận qua điện thoại (電話不可) → chọn đáp án 2!",
      },
    ],
  },
  {
    id: "n3r-info-2",
    type: "info",
    typeLabel: "Tìm kiếm thông tin (情報検索)",
    mondaiLabel: "問題7 • Thông báo sự kiện",
    titleJp: "国際交流フェスティバル・ボランティア募集",
    titleVi: "Tuyển tình nguyện viên Lễ hội Giao lưu Quốc tế",
    paragraphs: [
      "11月23日（日）に開催する国際交流フェスティバルをお手伝いいただけるボランティアを募集します。",
    ],
    paragraphsHira: [
      "じゅういちがつ にじゅうさんにち（にち）に かいさいする こくさい こうりゅう ふぇすてぃばるを おてつだい いただける ぼらんてぃあを ぼしゅうします。",
    ],
    infoTable: {
      headers: ["担当 (Vị trí)", "活動時間 (Giờ)", "条件 (Điều kiện)", "昼食・交通費"],
      rows: [
        ["① 受付・案内 (Lễ tân)", "9:00〜13:00", "日本語で簡単な案内ができる方", "交通費のみ支給 (1,000円)"],
        ["② 通訳サポート (Phiên dịch)", "10:00〜16:00", "日本語＋外国語（英語・ベトナム語等）", "昼食＋交通費支給"],
        ["③ 会場片付け (Dọn dẹp)", "15:00〜18:00", "体力に自信がある高校生以上", "交通費のみ支給 (1,000円)"],
      ],
      notes: [
        "※ ①と③の両方に申し込むことも可能です（その場合、昼食も支給されます）。",
        "※ 応募締切：11月10日（月）必着。申込書を郵送、または公式Webフォームから送信してください。",
        "※ 事前説明会（11月16日・日 14:00〜）への参加が必須です。",
      ],
    },
    translationVi:
      "Tuyển tình nguyện viên Lễ hội Giao lưu Quốc tế (Chủ nhật 23/11). 3 vị trí: ① Lễ tân (9–13h), ② Phiên dịch (10–16h, có cơm trưa + phí đi lại), ③ Dọn dẹp (15–18h).\nLưu ý (※): Có thể đăng ký cả ① và ③ (khi đó được phát thêm cơm trưa). Hạn chót 10/11 (gửi bưu điện hoặc form web). BẮT BUỘC tham gia buổi hướng dẫn trước ngày 16/11 lúc 14:00.",
    questions: [
      {
        id: "n3r-info-2-q1",
        questionJp:
          "ミンさんは11月23日の午前中はアルバイトがあり、14時半からなら手伝えます。ミンさんが申し込める担当はどれですか。",
        questionVi:
          "Bạn Minh bận làm thêm sáng ngày 23/11 và chỉ giúp được từ 14h30. Minh có thể đăng ký vị trí nào?",
        options: ["① 受付・案内", "② 通訳サポート", "③ 会場片付け", "①と③の両方"],
        correctIndex: 2,
        evidenceJp: "③ 会場片付け：15:00〜18:00",
        explanation: "Chỉ rảnh từ 14:30 trở đi → loại ① (9:00) và ② (10:00), chỉ khớp duy nhất ③ (15:00–18:00).",
      },
      {
        id: "n3r-info-2-q2",
        questionJp: "ボランティアに参加する人が全員必ずしなければならないことは何ですか。",
        questionVi: "Việc mà TẤT CẢ tình nguyện viên tham gia đều bắt buộc phải làm là gì?",
        options: [
          "英語かベトナム語を話すこと",
          "昼食を自分で持って行くこと",
          "11月16日の事前説明会に参加すること",
          "申込書を必ず郵送すること",
        ],
        correctIndex: 2,
        evidenceJp: "※ 事前説明会（11月16日・日 14:00〜）への参加が必須です。",
        explanation:
          "Lưu ý chữ 必須 (bắt buộc) ở dòng chú thích ※ cuối cùng: tất cả phải dự buổi hướng dẫn ngày 16/11 (đăng ký có thể gửi web form nên D sai với từ 必ず).",
      },
    ],
  },
];
