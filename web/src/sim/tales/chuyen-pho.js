// Tám chuyện phố. Chỉ là dữ liệu: không phụ thuộc three.js, Node đọc được. Dòng thoại cùng dạng với story/script.js: [ai, vi, en, { neu | khong: cờ }].
// khi: phép điều kiện, cùng tên trường với common.schema.json#condition (hours, weather, flags, not_flags, events_active) thêm dow, months, rain_max, story_min
// bước: { o: chỗ, say, cho: [[vi, en, bước sau, cờ thêm]], den: tới chỗ nào thì xong, next, end } ; cat: bị ngắt thì sang bước nào ; loi: chuyện còn lại về sau (đồ vật, chỗ đứng của từng câu ở canh.js)
// tien ở lựa chọn: số tiền trả hoặc nhận; không đủ tiền thì trả hết những gì có và đặt cờ thieu
const m = 'minh';
export const VAI = {
  minh: ['🧢', 'Minh', 'Minh'],
  nghia: ['🛵', 'Cậu giao hàng', 'Delivery kid'], minh2: ['🔊', 'Anh Minh sửa loa', 'Minh the speaker man'], minh3: ['💈', 'Ông Minh cắt tóc', 'Minh the barber'],
  hoe: ['👴', 'Ông Hoè', 'Ông Hoè'], que: ['🧓', 'Ông Quế', 'Ông Quế'], tinh: ['🍵', 'Cô hàng nước', 'Tea seller'], nhoc: ['🎒', 'Thằng nhóc', 'Schoolboy'],
  thieu: ['🔨', 'Bác thợ gò', 'Tinsmith'], hoa: ['🍜', 'Cô bún riêu', 'Noodle lady'],
  kien: ['🙋‍♂️', 'Anh Kiên', 'Kiên'], diep: ['🙎‍♀️', 'Chị Diệp', 'Diệp'], suu: ['👨‍🦳', 'Bác hàng xóm', 'Neighbour'],
  thom: ['🌽', 'Chị bán ngô', 'Corn seller'], sv: ['👩‍🎓', 'Cô sinh viên', 'Student'], tay: ['🧳', 'Anh khách Tây', 'Tourist'], bin: ['👦', 'Thằng cu Bin', 'Bin'],
  vuong: ['🎶', 'Bác thổi sáo', 'Flute player'], ly: ['🎵', 'Cô đàn tranh', 'Zither player'],
  lieu: ['🧺', 'Cô tạp hoá', 'Grocer'], tu: ['☕', 'Anh pha cà phê', 'Barista'], can: ['🪑', 'Ông cụ ghế mây', 'Old man in the cane chair'],
  dau: ['🍚', 'Cô Dậu xôi', 'Cô Dậu, sticky rice'], nham: ['🤵', 'Bố chú rể', "Groom's father"], bach: ['🤵‍♂️', 'Chú rể', 'Groom'], khach: ['🙂', 'Khách', 'A guest'],
  ban: ['💬', 'Hàng nước khác', 'Another tea stall'],
};
export const TALES = [
{ id: 'hai_minh', nhan: ['Giờ ăn trưa, ngõ có ba người tên Minh', 'Lunchtime, and three men called Minh in one lane'], giup: ['ban','an_nham','ba_minh','dung'], name: ['Hai anh Minh', 'The other Minh'],
  cho_dien: { a: ['Ngõ Gạch', -204, -836], c: ['Ngõ Gạch', -256, -841] }, khi: { hours: [11.2, 12.8], story_min: 1 }, bat: 'mo', cat: { xa: 'tu_xong' },
  buoc: {
    mo: { o: 'a', say: [
      ['nghia', 'Anh Minh đúng không? Hai suất bún chả, trả tiền rồi nhá.', 'You Minh? Two bún chả, already paid for.'],
      [m, 'Anh là Minh. Nhưng anh có đặt gì đâu.', "I'm Minh. But I didn't order anything."],
      ['nghia', 'Minh, Ngõ Gạch, đứng dưới đường. Còn ai nữa?', 'Minh, Ngõ Gạch, standing outside. Who else?']],
      cho: [['Để anh gọi thử một tiếng.', 'Let me try calling the name.', 'goi'], ['Số cuối bao nhiêu em?', 'What are the last two digits?', 'so'], ['Ừ thì Minh. Cảm ơn em.', "Fine, I'm Minh. Thanks.", 'nhan']] },
    goi: { say: [
      [m, 'Anh Minh ơi! Bún chả!', 'Minh! Your bún chả!'],
      ['minh3', 'Ơi! Ai gọi đấy?', "Yes? Who's calling?"]], next: 'goi1' },
    goi1: { den: 'c', mang: 'bun', nhac: ['Có người thưa ở cuối ngõ', 'Someone answered from the end of the lane'], next: 'goi2' },
    goi2: { o: 'c', say: [
      ['minh3', 'Tôi vừa ăn xong. Chắc của thằng Minh sửa loa.', "I've just had lunch. Must be for Minh the speaker man."],
      ['minh3', 'Nghe chỗ nào có tiếng nhạc thì gõ cửa.', 'Follow the music and knock.']], next: 'goi3' },
    goi3: { den: 'a', mang: 'bun', nhac: ['Tìm cửa có tiếng nhạc', 'Find the door with music'], next: 'goi4' },
    goi4: { o: 'a', say: [
      ['minh2', 'Đây! Xuống ngay!', 'Here! Coming down!'],
      ['nghia', 'Thế là ba anh Minh.', "That makes three of you."],
      ['minh2', 'Bạn anh bận rồi, thừa một suất. Ngồi ăn với anh.', "My friend can't make it, so there's one going spare. Eat with me."]],
      cho: [['Vâng, em ăn với.', "Sure, I'll join you.", 'an'], ['Em ăn rồi. Hay mời ông Minh cắt tóc?', "I've eaten. How about Minh the barber?", 'cattoc']] },
    an: { viec: 40, lam: ['Ngồi ăn', 'Eating'], kieu: 'ngoi', tua: 15, next: 'an2' },
    an2: { say: [
      ['minh2', 'Nước chấm hơi nhạt. Được cái nhiều chả.', 'Dipping sauce is a bit weak. Plenty of meat, though.'],
      ['minh2', 'Anh sửa loa trên gác. Cái nào rè thì mang đây.', 'I fix speakers upstairs. If yours crackles, bring it round.']], end: 'ban' },
    cattoc: { den: 'c', mang: 'bun', nhac: ['Mang suất thừa ra hàng cắt tóc', 'Take the spare one to the barber'], next: 'cattoc2' },
    cattoc2: { say: [
      ['minh3', 'Lại gọi tôi à? Đã bảo ăn rồi mà.', "Me again? I told you, I've eaten."],
      ['nghia', 'Thì chú để tối ạ.', 'Keep it for tonight, then.'],
      ['minh3', 'Thế có phải cắt tóc cho ai không?', 'Do I owe somebody a haircut?']], end: 'ba_minh' },
    so: { say: [
      ['nghia', 'Sáu tám ạ.', 'Sixty-eight.'],
      [m, 'Của anh chín ba. Không phải rồi.', "Mine's ninety-three. Not me."],
      ['nghia', 'Chết, khách gọi. Vâng, em ở ngay dưới đây ạ!', "Uh-oh, he's ringing. Yes sir, I'm right downstairs!"],
      ['nghia', 'Anh cầm hộ em. Em chạy ra đầu ngõ xem số nhà.', "Hold this a second. I'll check the house numbers."]], next: 'so2' },
    so2: { viec: 45, lam: ['Cầm hộ hai suất bún chả', 'Holding two lunches'], kieu: 'dung', next: 'so3' },
    so3: { say: [
      ['minh2', 'Thế anh này là ai?', "So who's this?"],
      ['nghia', 'Anh Minh. Nhưng không phải anh Minh.', "That's Minh. Just not Minh."]], end: 'dung' },
    nhan: { viec: 45, lam: ['Bún chả còn nóng', 'Still warm'], kieu: 'tu_do', next: 'nhan2' },
    nhan2: { say: [
      ['nghia', 'Anh ơi… Anh Minh kia vừa gọi.', 'Um... The other Minh just rang.']],
      cho: [['Đây, anh chưa mở.', "Here, I haven't opened it.", 'tra'], ['Anh ăn mất rồi. Để anh trả tiền.', "I've eaten it. Let me pay.", 'den', { tien: -90000 }]] },
    tra: { say: [['nghia', 'May quá. Em leo ba tầng rồi đấy.', "Phew. I've been up three floors already."]], end: 'dung' },
    den: { say: [
      ['nghia', 'Chín chục ạ. Ngon không anh?', 'Ninety thousand. Was it any good?'],
      ['nghia', 'Còn thiếu. Thôi em ghi: anh Minh, Ngõ Gạch, nợ.', "That's a bit short. I'll write it down: Minh, Ngõ Gạch, owes me.", { neu: 'thieu' }],
      [m, 'Nước chấm hơi nhạt.', 'The dipping sauce was a bit weak.']], end: 'an_nham' },
    tu_xong: { say: [], end: 'dung' },
  },
  ket: { ban: 'Ngồi ăn cùng', ba_minh: 'Suất thứ hai về tay ông Minh cắt tóc', dung: 'Đúng người', an_nham: 'Ăn nhầm, trả tiền' },
  loi: [
    { ket: ['ban', 'dung', 'ba_minh'], sau: 1, o: 'a', gio: [11, 14], thay: 'Trưa nào trong ngõ cũng có tiếng loa thử nhạc từ gác hai; đứng gần nghe rõ', say: [['minh2', 'Minh Một! Đi đâu đấy?', 'Minh Number One! Where are you off to?']] },
    { ket: ['ban'], sau: 1, o: 'a', gio: [11, 14], thay: 'Một ghế nhựa để trống cạnh cửa nhà anh Minh sửa loa, bấm E thì ngồi được', say: [['minh2', 'Ghế của chú đấy. Nước chấm hôm nay anh tự pha.', "That's your stool. I made the sauce myself today."]] },
    { ket: ['ba_minh'], sau: 1, o: 'c', gio: [8, 18], thay: 'Tờ giấy dán ở gương cắt tóc: “Minh cắt tóc. Không nhận bún chả.”', say: [['minh3', 'Dán thế cho lành. Hôm qua lại có đứa mang phở.', 'Safer that way. Yesterday somebody brought phở.']] },
    { ket: ['an_nham', 'dung'], sau: 1, o: '*', thay: 'Gặp lại cậu giao hàng ở bất cứ phố nào, cậu bấm còi hai tiếng', say: [['nghia', 'Anh Minh nào đấy ạ?', 'Which Minh are you?']] },
  ] },

{ id: 'nuoc_co', nhan: ['Hai ông giận nhau từ năm ngoái, ván cờ còn dở', 'Two old friends not speaking, one game unfinished'], giup: ['quan','dua_tin','giay'], name: ['Nước cờ đi bộ', 'The walking chess game'],
  cho_dien: { a: ['Phố Hàng Vải', -545, -747], b: ['Phố Hàng Đồng', -471, -796], g: ['Phố Hàng Vải', -486, -739] }, khi: { hours: [14, 17], rain_max: 0.1, story_min: 1 }, bat: 'mo', cat: { xa: 'bo' },
  buoc: {
    mo: { o: 'a', say: [
      ['hoe', 'Này cháu. Có đi qua Hàng Đồng không?', 'Young man. Are you going past Hàng Đồng?'],
      ['hoe', 'Nhắn lão Quế hộ ông: pháo hai bình năm.', 'Tell old Quế for me: cannon two to five.'],
      [m, 'Sao ông không sang đấy ạ?', "Why don't you go over there yourself?"],
      ['hoe', 'Ông đang giận lão. Nhưng cờ là cờ.', "We're not speaking. But chess is chess."]],
      cho: [['Pháo hai bình năm. Cháu đi đây.', "Cannon two to five. I'm off.", 'di1'], ['Hay ông gọi điện?', 'Why not phone him?', 'dt'], ['Cháu đang vội ông ạ.', "I'm in a rush, sir.", 'bo']] },
    dt: { say: [['hoe', 'Gọi thì phải nói chuyện với lão à?', 'And have to talk to him?']], cho: [['Thôi để cháu đi.', "All right, I'll go.", 'di1'], ['Vâng, thế cháu xin phép.', "Fair enough. I'll be off, then.", 'bo']] },
    di1: { den: 'b', nhac: ['Pháo hai bình năm, tới Hàng Đồng', 'Cannon two to five, to Hàng Đồng'], next: 'b1' },
    b1: { o: 'b', say: [['que', 'Lão ấy bảo gì?', 'Well? What did he say?']],
      cho: [['Pháo hai bình năm.', 'Cannon two to five.', 'b2'], ['Pháo năm bình hai.', 'Cannon five to two.', 'b1sai'], ['Ông Hoè mời ông sang chơi.', 'He says come over.', 'b1khon']] },
    b1sai: { say: [['que', 'Đầu ván làm gì có pháo ở lộ năm. Lão lẫn, hay cháu lẫn?', "There's no cannon on five at the start. Is he slipping, or are you?"]], next: 'b2' },
    b1khon: { say: [['que', 'Lão mà nói thế thì trời mưa.', "The day he says that, it'll rain."]], next: 'b2' },
    b2: { say: [
      ['que', 'Biết ngay pháo đầu. Bốn chục năm lão đi mỗi nước ấy.', 'Central cannon, I knew it. Forty years, one opening.'],
      ['que', 'Mã tám tiến bảy. Đi nhanh, kẻo lão bảo ông nghĩ lâu.', "Horse eight to seven. Hurry, or he'll say I had to think."],
      [m, 'Hai ông giận nhau chuyện gì ạ?', 'What did you two fall out over?'],
      ['que', 'Lão bảo ông đi lại một nước. Từ năm ngoái.', 'He says I took a move back. Last year.']], next: 'di2' },
    di2: { den: 'a', nhac: ['Mã tám tiến bảy, về Hàng Vải', 'Horse eight to seven, back to Hàng Vải'], next: 'a2' },
    a2: { o: 'a', say: [
      ['hoe', 'Mã tám tiến bảy? Vẫn nhát như thế.', 'Horse eight to seven? Still a coward.'],
      ['hoe', 'Mã hai tiến ba. Uống ngụm nước đã rồi hẵng đi.', 'Horse two to three. Have some water first, then go.']],
      cho: [['Cháu đưa nốt nước này.', "I'll take this one over too.", 'di3'], ['Góc phố có quán nước. Hai ông ra đấy, khỏi ai sang nhà ai.', "There's a tea stall on the corner. Then nobody visits anybody.", 'giua'], ['Ông viết ra giấy, ai đi qua thì gửi.', "Write it down and send it with whoever's passing.", 'giay']] },
    di3: { den: 'b', nhac: ['Mã hai tiến ba, tới Hàng Đồng', 'Horse two to three, to Hàng Đồng'], next: 'b3' },
    b3: { o: 'b', say: [
      ['que', 'Xe chín bình tám. Thôi, mai đi tiếp.', "Chariot nine to eight. That'll do. More tomorrow."],
      ['que', 'Cháu mà không qua thì ông gửi chị bán xôi.', "If you don't come by, I'll send it with the sticky-rice lady."]], end: 'dua_tin' },
    giua: { den: 'g', mang: 'ban_co', nhac: ['Bê bàn cờ ra quán góc phố', 'Carry the board to the corner stall'], next: 'giua2' },
    giua2: { o: 'g', say: [
      ['tinh', 'Đặt đây. Nhưng ai thua thì trả tiền nước.', 'Put it here. Loser pays for the tea.'],
      ['hoe', 'Thế ai phải ra trước?', 'And who has to get there first?'],
      [m, 'Cả hai ông cùng bốn giờ.', "Both of you. Four o'clock."],
      ['hoe', 'Bốn giờ kém năm. Ông không thích chờ.', "Five to four. I don't like waiting."]], end: 'quan' },
    giay: { say: [
      ['hoe', 'Được. Nhưng ghi rõ: ông không hỏi thăm lão.', "Fine. But put this down: I'm not asking how he is."]], end: 'giay' },
    bo: { say: [], end: 'chau' },
  },
  ket: { quan: 'Kê bàn ở quán góc phố', dua_tin: 'Đưa tin mỗi ngày một nước', giay: 'Nước cờ dán giấy', chau: 'Thằng cháu chạy hộ' },
  loi: [
    { ket: ['quan'], sau: 1, o: 'g', gio: [15.9, 17.6], thay: 'Bàn cờ và hai ông ở quán góc Hàng Vải, Hàng Đồng mỗi chiều không mưa', say: [['hoe', 'Lão đến muộn hai phút. Ông ghi rồi.', 'Two minutes late. I wrote it down.'], ['que', 'Lão vừa đi lại một nước. Cháu làm chứng nhá.', "He just took a move back. You're my witness."]] },
    { ket: ['dua_tin'], sau: 1, o: 'a', gio: [14, 17], thay: 'Mỗi ngày đi qua được nhờ đưa một nước, tối đa ba ngày; bàn cờ trước nhà ông Hoè đổi thế theo', say: [['hoe', 'Xe một bình hai. Lão mà thở dài thì về kể ông.', 'Chariot one to two. If he sighs, come back and tell me.']] },
    { ket: ['giay'], sau: 1, o: 'g', gio: [8, 21], thay: 'Mảnh giấy ghi nước cờ kẹp dưới lọ kẹo lạc quán góc, mỗi ngày một nước', say: [['tinh', 'X1-2. Cô đọc được rồi đấy, chỉ chưa biết ai thắng.', "Ch1-2. I can read them now. I just can't tell who's winning."]] },
    { ket: ['chau'], sau: 1, o: 'g', gio: [16, 17.5], thay: 'Một thằng nhóc đeo cặp chạy qua chạy lại giữa hai phố', say: [['nhoc', 'Mã hai tiến ba! Mã hai tiến ba!', 'Horse two to three! Horse two to three!']] },
  ] },

{ id: 'dau_hoi', nhan: ['Bác thợ gò quen tay, biển thừa một dấu', 'A tinsmith’s hand slipped and added an accent'], giup: ['lom','cua_hoa','cua','nap','treo'], name: ['Cái dấu hỏi', 'The stray accent'],
  cho_dien: { a: ['Phố Hàng Thiếc', -443, -546], b: ['Phố Hàng Quạt', -290, -435], g: ['Phố Hàng Phèn', -470, -612] }, khi: { hours: [8, 16], story_min: 1 }, bat: 'mo', cat: { xa: 'bo' },
  buoc: {
    mo: { o: 'a', say: [
      ['thieu', 'Cháu xem hộ bác cái biển. Có gì sai không?', 'Have a look at this sign. Anything wrong with it?'],
      [m, 'Bún riêu… của?', '“Bún riêu của.” Crab noodles... of?'],
      ['thieu', 'Cua. Bác gò quen tay, thừa cái dấu hỏi.', 'Crab! CUA. My hand slipped and gave it an accent. Now it says “of”.']],
      cho: [['Gò bẹp cái dấu đi là xong bác ạ.', 'Just hammer the accent flat.', 'go'], ['Để cháu mang cho cô chủ xem đã.', 'Let me show the owner first.', 'di_m'], ['Bác làm tấm khác đi ạ.', 'Make another one.', 'moi']] },
    go: { viec: 25, lam: ['Giữ tấm tôn cho bác gò', 'Hold the sheet while he hammers'], kieu: 'giu', next: 'go2' },
    go2: { say: [['thieu', 'Xong, nhưng nhìn nghiêng vẫn thấy. Cháu treo cho thẳng nhá.', 'Done, but it still shows from the side. So hang it straight.']], next: 'di_l' },
    di_l: { den: 'b', mang: 'bien', nhac: ['Mang biển sang Hàng Quạt', 'Take the sign to Hàng Quạt'], next: 'lom' },
    lom: { o: 'b', say: [['hoa', 'Sao chỗ này nó lõm?', 'Why is there a dent here?']], cho: [['Chỗ ấy con cua nằm ạ.', "That's where the crab sits.", 'lom1'], ['Bác Thiệu gò nhầm cô ạ.', 'The tinsmith slipped.', 'lom2']] },
    lom1: { say: [['hoa', 'Ừ. Cua đồng nó hay đào.', 'Fair enough. Field crabs do dig.']], next: 'treo_l' },
    lom2: { say: [['hoa', 'Bác ấy nhầm quen rồi. Máng nước nhà cô chảy ngược.', "He's good at that. Our gutter runs uphill."]], next: 'treo_l' },
    treo_l: { viec: 25, lam: ['Giữ thang cho cô treo biển', 'Hold the ladder'], kieu: 'giu', end: 'lom' },
    di_m: { den: 'b', mang: 'bien', nhac: ['Mang biển sang Hàng Quạt', 'Take the sign to Hàng Quạt'], next: 'cua' },
    cua: { o: 'b', say: [['hoa', 'Bún riêu của. Của ai?', 'Crab noodles of. Of who?']], cho: [['Của cô chứ của ai.', 'Of you, who else?', 'cua1'], ['Để cháu mang về bác ấy sửa.', "I'll take it back to be fixed.", 'cua2']] },
    cua1: { say: [['hoa', 'Thế thêm chữ Hoa vào. Đằng nào cũng mất tiền sơn.', "Then add “Hoa” on the end. I've paid for the paint anyway."]], next: 'treo_h' },
    treo_h: { viec: 40, lam: ['Viết chữ Hoa rồi treo lên', 'Paint “Hoa”, then hang it'], kieu: 've', end: 'cua_hoa' },
    cua2: { say: [['hoa', 'Thôi, treo luôn. Người ta đói ai đọc dấu.', 'No, put it up. Hungry people don’t read accents.']], next: 'treo_c' },
    treo_c: { viec: 25, lam: ['Giữ thang cho cô treo biển', 'Hold the ladder'], kieu: 'giu', end: 'cua' },
    moi: { say: [['thieu', 'Thế tấm này bỏ đi à?', 'And throw this one away?']], cho: [['Cháu xin về làm nắp thùng đá cho hàng nước.', "I'll take it. It'll make a lid for a tea stall's ice box.", 'nap'], ['Bác treo ở đây cho vui.', 'Hang it up here, for fun.', 'treo']] },
    nap: { say: [['thieu', 'Hàng nước đầu phố ấy. Đo rồi, vừa khít.', "The one on the corner. I've measured. Perfect fit."]], next: 'nap1' },
    nap1: { den: 'g', mang: 'bien', nhac: ['Mang nắp ra hàng nước Hàng Phèn', 'Take the lid to the stall on Hàng Phèn'], next: 'nap2' },
    nap2: { o: 'g', say: [['tinh', 'Nắp hay biển đây? Thôi, kín là được.', 'Is it a lid or a sign? Never mind, it shuts.']], next: 'nap3' },
    nap3: { viec: 40, lam: ['Ngồi uống cốc trà đá mới mở nắp', 'Have a glass from under the new lid'], kieu: 'ngoi', end: 'nap' },
    treo: { say: [['thieu', 'Treo thì treo. Ai hỏi thì bác bán dấu hỏi.', "Fine, up it goes. If anyone asks, I sell accents."]], next: 'treo2' },
    treo2: { viec: 90, lam: ['Giữ tôn cho bác gò tấm mới, lần này không dấu', 'Hold the new sheet. No accent this time'], kieu: 'giu', end: 'treo' },
    bo: { say: [], end: 'cua' },
  },
  ket: { lom: 'BÚN RIÊU CUA, lõm một chỗ', cua_hoa: 'BÚN RIÊU CỦA HOA', cua: 'BÚN RIÊU CỦA', nap: 'Biển làm nắp thùng đá', treo: 'Biển treo ở hàng gò' },
  loi: [
    { ket: ['cua_hoa'], sau: 1, o: 'b', gio: [6, 14], thay: 'Tấm biển BÚN RIÊU CỦA HOA treo hẳn ở Hàng Quạt', say: [['hoa', 'Có ông khách hỏi Hoa là ai. Cô bảo con cua.', 'A customer asked who Hoa is. I said the crab.']] },
    { ket: ['cua'], sau: 1, o: 'b', gio: [6, 14], thay: 'Tấm biển BÚN RIÊU CỦA treo hẳn ở Hàng Quạt', say: [['hoa', 'Khách gọi quán cô là quán Của rồi.', 'Everyone calls it the “Of” place now.']] },
    { ket: ['lom'], sau: 1, o: 'b', gio: [6, 14], thay: 'Tấm biển BÚN RIÊU CUA có vết lõm; nắng xiên thì vết ấy hiện lên', say: [['hoa', 'Chiều nắng xiên là cái dấu nó lại hiện ra.', 'When the sun comes in low, the accent comes back.']] },
    { ket: ['nap'], sau: 1, o: 'g', gio: [6, 21], thay: 'Quán nước Hàng Phèn có thùng đá đậy bằng tấm biển', say: [['tinh', 'Nắp này kín. Mỗi tội khách toàn hỏi bún.', 'Good tight lid. Trouble is, now they all ask for noodles.']] },
    { ket: ['treo'], sau: 1, o: 'a', gio: [8, 17], thay: 'Tấm biển hỏng treo trước hàng gò, hai hôm sau có thêm tấm nữa', say: [['thieu', 'Có người mua rồi đấy. Bác lại phải gò sai tấm nữa.', 'Somebody bought it. Now I have to make another mistake.']] },
  ] },

{ id: 'cai_tu', nhan: ['Mây kéo tới mà cái tủ còn kẹt ngoài cửa', 'Rain is coming and the wardrobe is still outside'], giup: ['xoay','thao','hien'], name: ['Cái tủ kẹt cửa', 'The wardrobe'],
  cho_dien: { a: ['Ngõ Đào Duy Từ', 33, -719] }, khi: { hours: [15, 18.3], rain_max: 0.05, over_min: 0.5, story_min: 1 }, bat: 'mo', cat: { xa: 'tu_xong', mua: 'mua' },
  buoc: {
    mo: { o: 'a', say: [
      ['kien', 'Em ơi, đỡ hộ anh một đầu.', 'Hey, could you take the other end?'],
      ['diep', 'Em đã bảo đo cửa trước rồi mà.', 'I did say to measure the door.'],
      ['kien', 'Anh đo tủ rồi. Ai lại đi đo cửa.', 'I measured the wardrobe. Who measures a door?'],
      [m, 'Mây kéo đến rồi anh chị ạ.', 'Rain’s on its way, you know.']],
      cho: [['Dựng đứng lên rồi xoay.', 'Stand it up and turn it.', 'xoay'], ['Tháo cánh ra, mang từng thứ.', 'Take the doors off.', 'thao'], ['Gửi tạm hiên nhà đối diện.', "Leave it on the porch opposite for now.", 'hien']] },
    xoay: { viec: 55, lam: ['Đỡ đầu tủ, đi cùng nhịp với anh Kiên', "Take your end and keep in step with Kiên"], kieu: 'be', next: 'xoay2' },
    xoay2: { kin: 1, say: [
      ['kien', 'Hai, ba… Ấy, ấy, cái đèn!', 'Two, three... Whoa, mind the lamp!'],
      ['diep', 'Lọt rồi. Xước mỗi cái tường.', "It's in. Only the wall got scratched."],
      ['kien', 'Tường cũ mà em.', 'It was an old wall.']], next: 'nuoc_x' },
    nuoc_x: { kin: 1, viec: 45, lam: ['Ngồi bậc cửa uống nước, nhìn mưa tới', 'Sit on the step with a drink and watch the rain arrive'], kieu: 'ngoi', end: 'xoay' },
    thao: { say: [
      ['kien', 'Tua vít đâu em?', "Where's the screwdriver?"],
      ['diep', 'Trong tủ.', 'In the wardrobe.'],
      ['kien', 'Tủ này á? Ngăn khoá rồi.', "This wardrobe? That drawer's locked."]],
      cho: [['Em có đồ sửa xe đây.', "I've got my bike tools.", 'thao2'], ['Thôi, dựng đứng lên vậy.', 'Right. Stand it up, then.', 'xoay']] },
    thao2: { viec: 55, lam: ['Tháo cánh tủ', 'Unscrew the doors'], kieu: 'sua', tua: 10, next: 'thao3' },
    thao3: { kin: 1, say: [
      ['diep', 'Tháo bốn con ốc, lắp vào còn ba.', 'Four screws came out. Three went back.'],
      ['kien', 'Con kia để dự phòng.', "The other one's a spare."]], next: 'nuoc_t' },
    nuoc_t: { kin: 1, viec: 35, lam: ['Ngồi bậc cửa uống nước, nhìn mưa tới', 'Sit on the step with a drink and watch the rain arrive'], kieu: 'ngoi', end: 'thao' },
    hien: { say: [
      ['suu', 'Để đấy. Nhưng mai bác còn dắt xe.', 'Leave it. But I need to get my bike out tomorrow.'],
      ['diep', 'Mai bọn cháu chuyển ngay ạ.', "We'll move it first thing tomorrow."]], next: 'hien2' },
    hien2: { viec: 60, lam: ['Bê tủ sang hiên, phủ bạt', 'Carry it across and throw a sheet over it'], kieu: 'be', next: 'hien3' },
    hien3: { kin: 1, viec: 45, lam: ['Trú mưa cùng cả nhà và cái tủ', 'Wait out the rain with everyone, and the wardrobe'], kieu: 'dung', end: 'hien' },
    mua: { say: [['suu', 'Mưa rồi! Đẩy hết vào hiên bác!', "Here it comes! Shove it all on my porch!"]], next: 'hien3' },
    tu_xong: { say: [], end: 'hien' },
  },
  ket: { xoay: 'Xoay lọt, xước tường', thao: 'Tháo cánh, thừa một con ốc', hien: 'Tủ ngủ nhờ hiên nhà bác Sửu' },
  loi: [
    { ket: ['hien'], sau: 1, den: 4, o: 'a', gio: [7, 21], thay: 'Tủ đứng ở hiên ba ngày: hôm đầu phủ bạt, hôm sau có chậu cây trên nóc, hôm thứ ba có con mèo; hôm thứ tư biến mất', say: [['suu', 'Bác treo áo mưa vào đấy rồi. Tiện phết.', "I've hung my raincoat in it. Rather handy."]] },
    { ket: ['xoay'], sau: 1, o: 'a', gio: [7, 21], thay: 'Vệt xước dài cạnh cửa, ngang vai; hai hôm sau có người vẽ thêm bánh xe', say: [['kien', 'Trẻ con nó vẽ đấy. Trông lại đẹp hơn trước.', 'The kids drew that. Looks better than before, honestly.']] },
    { ket: ['thao'], sau: 1, o: 'a', gio: [7, 21], thay: 'Một cánh tủ dựng ngoài cửa, chờ đúng con ốc còn thiếu', say: [['diep', 'Tìm thấy con ốc rồi em ạ. Trong túi anh Kiên.', "Found the screw. It was in Kiên's pocket."]] },
  ] },

{ id: 'trong_hang', nhan: ['Giờ tan học, chị bán ngô phải đi đón con', 'School’s out and the corn seller has a boy to fetch'], giup: ['trong'], name: ['Trông hàng mười phút', 'Ten minutes at the grill'],
  cho_dien: { a: ['Phố Lý Quốc Sư', -330, -148] }, khi: { hours: [17, 20.5], rain_max: 0.1, story_min: 1 }, bat: 'mo', cat: { xa: 'bo_quay', mua: 've' },
  buoc: {
    mo: { o: 'a', say: [
      ['thom', 'Em ơi, trông hộ chị cái bếp mười phút. Chị đón thằng cu.', 'Could you mind the grill for ten minutes? I have to fetch my boy.'],
      ['thom', 'Mười lăm nghìn một bắp. Đừng để cháy là được.', "Fifteen thousand a cob. Just don't burn them."]],
      cho: [['Vâng, chị đi đi.', 'Sure, off you go.', 'q1'], ['Em chưa nướng ngô bao giờ.', "I've never grilled corn.", 'day'], ['Em phải đi ngay chị ạ.', 'Sorry, I have to run.', 'thoi']] },
    day: { say: [['thom', 'Thơm thì lật. Khét thì xin lỗi khách.', 'Smells good, turn it. Smells burnt, say sorry.']], next: 'q1' },
    q1: { viec: 35, lam: ['Quạt than, lật ngô', 'Fan the coals, turn the corn'], kieu: 'nuong', next: 'k1' },
    k1: { say: [['sv', 'Hai bắp ba mươi hả anh? Bớt em năm nghìn.', 'Two for thirty? Knock off five for me?']],
      cho: [['Hàng người ta gửi, anh không bớt được.', "It's not my stall. I can't.", 'k1g'], ['Ừ, hai lăm.', 'All right, twenty-five.', 'k1r', { re: 1 }], ['Không bớt. Cho em thêm mỡ hành.', 'No discount. Extra spring-onion oil, though.', 'k1m']] },
    k1g: { say: [['sv', 'Anh khó tính hơn cả chị ấy.', "You're stricter than she is."]], next: 'q2' },
    k1r: { say: [['sv', 'Thế mai anh lại bán nhá.', 'Will you be here tomorrow, then?']], next: 'q2' },
    k1m: { say: [['sv', 'Ơ, chị kia chả cho bao giờ.', 'She never gives us that.']], next: 'q2' },
    q2: { viec: 35, lam: ['Quạt than, lật ngô', 'Fan the coals, turn the corn'], kieu: 'nuong', next: 'k2' },
    k2: { say: [['tay', 'Xin chào, cái này bao nhiêu tuổi?', 'Xin chào, how old is this?'], [m, 'Mười lăm. Mười lăm nghìn.', 'Fifteen. Fifteen thousand.']], next: 'q3' },
    q3: { viec: 25, lam: ['Khách đứng xem, ngô để quên', 'He is watching. The corn is forgotten'], kieu: 'nuong', next: 'k3' },
    k3: { say: [[m, 'Ơ, khét.', 'Uh-oh. Something’s burning.']], cho: [['Lật!', 'Turn it!', 've'], ['Thôi, bắp này mình mua.', "Fine, I'll buy this one myself.", 've', { chay: 1, tien: -15000 }]] },
    ve: { say: [
      ['thom', 'Chị về rồi. Bán được mấy bắp?', "I'm back. How many did you sell?"],
      [m, 'Bốn bắp chị ạ. Một bắp em mua.', 'Four. I bought one of them.', { neu: 'chay' }],
      ['thom', 'Chưa đủ tiền thì trả chị bằng công vậy.', 'You’re short. Fine, call it wages.', { neu: 'thieu' }],
      ['bin', 'Mẹ ơi, chú này nướng cháy giống mẹ.', 'Mum, he burns them just like you do.', { neu: 'chay' }],
      [m, 'Ba bắp chị ạ. Không cháy bắp nào.', 'Three. Not one of them burnt.', { khong: 'chay' }],
      ['thom', 'Thế lại hỏng. Khách chị quen mùi khét rồi.', "That's a problem. My regulars like the burnt smell.", { khong: 'chay' }]], end: 'trong' },
    thoi: { say: [['thom', 'Ừ, em đi đi. Chị nhờ bác bên cạnh.', "No bother. I'll ask next door."]], end: 'bac' },
    bo_quay: { say: [], end: 'bac' },
  },
  ket: { trong: 'Trông tới lúc chị về', bac: 'Bác bên cạnh trông hộ' },
  loi: [
    { ket: ['trong'], sau: 1, o: 'a', gio: [17, 21], thay: 'Một cái ghế nhựa khác màu đặt sau bếp; ngồi được, hơ tay được', say: [['thom', 'Ghế của em đấy. Có khách quen hỏi em rồi.', "That's your stool. You've got regulars asking."]] },
    { ket: ['trong'], neu: 're', sau: 1, o: 'a', gio: [17, 21], thay: 'Tấm bìa mới cạnh bếp: “KHÔNG BỚT. Anh kia bớt, chị không bớt.”', say: [['sv', 'Anh ơi, hôm nay anh có bán không?', 'Are you the one selling today?']] },
    { ket: ['bac'], sau: 1, o: 'a', gio: [17, 21], thay: 'Bác hàng xóm ngồi hẳn cạnh bếp, quạt than', say: [['suu', 'Hôm nọ tôi bán hộ tám bắp. Giờ thành nghề.', "I sold eight the other night. Now it's a career."]] },
  ] },

{ id: 'sao_tranh', nhan: ['Tối cuối tuần, hai người chơi nhạc cùng một góc hồ', 'Weekend evening, two musicians, one corner of the lake'], giup: ['chung','thay','nuoc'], name: ['Sáo với tranh', 'Flute and zither'],
  cho_dien: { a: ['dam:busker', 143, 156], s: ['bờ hồ', 124, 153] }, khi: { hours: [19.3, 22], dow: [4, 5, 6], rain_max: 0.1, events_active: ['ho'], story_min: 1 }, bat: 'mo', cat: { xa: 'bo', mua: 'bo' },
  buoc: {
    mo: { o: 'a', viec: 20, lam: ['Hai tiếng đàn sáo chồng lên nhau', 'Two tunes on top of each other'], kieu: 'nghe', next: 'mo2' },
    mo2: { o: 'a', say: [
      ['ly', 'Bác thổi thế cháu không nghe thấy dây của mình.', "With you blowing like that I can't hear my own strings."],
      ['vuong', 'Bác đứng đây từ hồi phố còn xe chạy.', "I was standing here when this street still had traffic."],
      ['ly', 'Cháu đứng đây từ bảy giờ ạ.', "I've been here since seven."],
      ['vuong', 'Cậu kia, cậu đang nghe ai?', 'You there. Which of us are you listening to?']],
      cho: [['Cháu nghe cả hai, chưa ra bài nào.', "Both. It isn't a tune yet.", 'ca'], ['Hay mỗi người một bài, thay nhau?', 'How about taking turns?', 'thay'], ['Bác ra sát mặt nước mà thổi, vang hơn.', 'Try the water’s edge, sir. It carries further.', 'nuoc']] },
    ca: { say: [
      ['vuong', 'Thử một bài xem. Cháu theo kịp không?', 'Let’s try one, then. Can you keep up?'],
      ['ly', 'Bác đừng hụt hơi là được.', "If you don't run out of breath."]], next: 'ca2' },
    ca2: { viec: 80, lam: ['Nghe hết bài', 'Hear it through'], kieu: 'nghe', end: 'chung' },
    thay: { say: [
      ['ly', 'Thế bác trước đi ạ.', 'You go first, then.'],
      ['vuong', 'Ai lại thế. Cháu trước.', "Wouldn't hear of it. After you."]],
      cho: [['Em trước đi, bác đang uống nước.', "You start. He's having his tea.", 'thay_l'], ['Bác trước, em còn lên dây.', "You start, sir. She's still tuning.", 'thay_v']] },
    thay_l: { say: [['vuong', 'Uống nước bao giờ? Ờ, thôi thì uống.', "Since when am I having tea? Well. All right."]], next: 'nghe2' },
    thay_v: { say: [['ly', 'Dây em chuẩn rồi mà. Thôi, bác trước.', "They're in tune already. Fine, he can start."]], next: 'nghe2' },
    nghe2: { viec: 75, lam: ['Nghe mỗi người một bài', 'Hear one tune each'], kieu: 'nghe', end: 'thay' },
    nuoc: { den: 's', nhac: ['Đi cùng bác ra mép hồ', 'Walk him to the water'], next: 'nuoc2' },
    nuoc2: { viec: 60, lam: ['Nghe sáo đi qua mặt nước', 'Listen to the flute cross the water'], kieu: 'nghe', next: 'nuoc3' },
    nuoc3: { say: [['vuong', 'Ừ, vang thật. Mỗi tội muỗi.', 'It does carry. So do the mosquitoes.']], end: 'nuoc' },
    bo: { say: [], end: 'xa_nhau' },
  },
  ket: { chung: 'Chơi chung', thay: 'Thay nhau', nuoc: 'Bác ra bờ nước', xa_nhau: 'Tự xê ra hai đầu' },
  loi: [
    { ket: ['chung'], sau: 5, o: 'a', gio: [19, 22], thay: 'Cuối tuần sau hai tiếng đàn sáo hoà một bài; đám nghe đông gấp rưỡi', say: [['ly', 'Bác Vượng đòi tập trước. Em bảo tập luôn đây này.', 'He wants to rehearse first. I said this is the rehearsal.']] },
    { ket: ['thay'], sau: 5, o: 'a', gio: [19, 22], thay: 'Dòng phấn trên mặt đường: “Lẻ: sáo. Chẵn: tranh.” Đổi người theo giờ chẵn lẻ', say: [['vuong', 'Tám giờ là chẵn. Bác nghỉ, bác nghe nó.', "Eight is even. I'm off. I'm the audience."]] },
    { ket: ['nuoc'], sau: 5, o: 's', gio: [19, 22], thay: 'Tiếng sáo từ mép hồ, nghe từ bên kia phố; đàn tranh ở chỗ cũ', say: [['vuong', 'Cá quen bác rồi. Khách thì chưa.', 'The fish know me now. The public, not yet.']] },
    { ket: ['xa_nhau'], sau: 5, o: 'a', gio: [19, 22], thay: 'Hai đám đứng cách nhau năm chục mét, đứng giữa nghe được cả hai', say: [['ly', 'Đứng giữa nghe buồn cười lắm. Anh thử xem.', "It sounds funny in the middle. Try it."]] },
  ] },

{ id: 'meo', nhan: ['Một con mèo, ba nhà nuôi, nhà nào cũng tưởng nó đói', 'One cat, three homes, each sure it is starving'], giup: ['lich','bien'], name: ['Con mèo ba bữa', 'The three-lunch cat'],
  cho_dien: { a: ['Phố Hàng Buồm', -118, -757], b: ['Phố Hàng Buồm', -86, -769], c: ['Phố Hàng Buồm', -52, -780] }, khi: { hours: [9, 17.5], rain_max: 0.1, story_min: 1 }, bat: 'mo', cat: { xa: 'bo', mua: 'bo' },
  buoc: {
    mo: { o: 'a', say: [['lieu', 'Khổ thân con Mướp, cả ngày chưa được miếng nào.', 'Poor Mướp. Not a bite all day.']], next: 'theo1' },
    theo1: { den: 'b', theo: 'meo', toc: 0.65, nhac: ['Đi theo con mèo', 'Follow the cat'], next: 'b1' },
    b1: { o: 'b', say: [['tu', 'Latte, ăn trưa! Từ sáng nó nhịn đấy anh ạ.', "Latte, lunch! She's had nothing since morning."]], next: 'theo2' },
    theo2: { den: 'c', theo: 'meo', toc: 0.65, nhac: ['Đi theo con mèo', 'Follow the cat'], next: 'c1' },
    c1: { o: 'c', say: [
      ['can', 'Trạng đấy à? Nó kén lắm, chỉ ăn cơm ông.', 'There you are, Professor. Fussy cat. Only eats what I cook.']],
      cho: [['Ông ơi, nó vừa ăn hai bữa rồi.', "Sir, it's already had two lunches.", 'noi'], ['Để cháu đeo cho nó cái biển.', 'Let me hang a little sign on it.', 'bien'], ['(Gãi tai con mèo.)', '(Scratch its ear.)', 'im']] },
    noi: { say: [
      ['can', 'Hai bữa? Thảo nào nó hiền thế.', 'Two? No wonder it’s so even-tempered.'],
      ['lieu', 'Mướp nhà cháu mà ông.', "That's our Mướp, sir."],
      ['tu', 'Khoan, Latte là con đực ạ?', 'Hang on. Latte is a boy?']], end: 'lich' },
    bien: { say: [
      [m, '“Tôi ăn rồi.”', '“I have eaten.”'],
      ['can', 'Nó biết nói thật từ bao giờ thế?', 'Since when does it tell the truth?']], end: 'bien' },
    im: { say: [['can', 'Nó quý cháu đấy. Hay cháu có cá trong túi?', "It likes you. Or have you got fish in your pocket?"]], end: 'im' },
    bo: { say: [], end: 'im' },
  },
  ket: { lich: 'Ba nhà chia lịch', bien: 'Mèo đeo biển', im: 'Không nói gì' },
  loi: [
    { ket: ['lich'], sau: 1, o: 'c', gio: [8, 18], thay: 'Bảng phấn ở gốc cây: “2, 4, 6: Mướp. 3, 5, 7: Latte. CN: Trạng.” Năm hôm sau mèo thon lại, chịu trèo', say: [['can', 'Chủ nhật mới đến lượt ông. Nó biết xem lịch đấy.', "I only get Sundays. The cat can read the calendar."]] },
    { ket: ['bien'], sau: 1, o: 'b', gio: [8, 18], thay: 'Mèo đeo biển đi khắp phố; hôm sau biển đổi chữ: “Tôi ăn rồi. Thật.”', say: [['tu', 'Em viết thêm chữ “thật” đấy. Vẫn chưa ai tin.', 'I added “honestly”. Still nobody believes it.']] },
    { ket: ['im'], sau: 2, o: 'a', gio: [8, 18], thay: 'Mèo to hơn (tỉ lệ 1,15), ngủ giữa vỉa hè, người đi phải vòng', say: [['lieu', 'Dạo này nó béo ra. Cả phố cho ăn, có mỗi nhà ai.', "It's filling out. The whole street feeds it, not just one house."]] },
  ] },

{ id: 'co_dau', nhan: ['Rạp cưới kín ngõ, sáng mai xe xôi không ra được', 'A wedding tent blocks the lane and tomorrow’s sticky rice'], giup: ['trong','nang','dau_ngo'], name: ['Cô Dậu, cô dâu', 'Here comes the sticky rice'],
  cho_dien: { a: ['Ngõ Trung Yên', 32, -514], b: ['Ngõ Trung Yên', 85, -471] }, khi: { hours: [18, 21], dow: [4, 5, 6], rain_max: 0.3, months: [8, 9, 10, 11, 0, 1, 2], story_min: 1 }, bat: 'mo', cat: { xa: 'tu_xong' },
  buoc: {
    mo: { o: 'a', say: [
      ['dau', 'Rạp kín ngõ thế này, sáng mai cô đẩy xe ra lối nào?', "With this tent across the lane, how does my cart get out tomorrow?"],
      ['nham', 'Có một sáng thôi mà. Cả đời nó cưới một lần.', "It's one morning. He only gets married once."],
      ['dau', 'Khách của tôi thì sáng nào cũng đói.', 'My customers get hungry every morning.']],
      cho: [['Cô bán luôn trong rạp đi.', 'Then sell inside the tent.', 'trong'], ['Nâng góc bạt lên là xe lọt.', 'Lift that corner and the cart fits.', 'nang'], ['Mai cô ra đầu ngõ, cháu bê bàn hộ.', "Set up at the end of the lane. I'll carry the table.", 'dau_ngo']] },
    trong: { say: [
      ['nham', 'Nhà tôi năm mươi suất. Cô làm kịp không?', "We'd need fifty. Can you do it?"],
      ['dau', 'Sáu mươi. Nhà trai bao giờ cũng đếm thiếu.', "Sixty. The groom's side always counts short."]], next: 'trong2' },
    trong2: { viec: 95, lam: ['Dắt xe xôi vào, kê lại hai dãy ghế', 'Wheel the cart in and shift two rows of chairs'], kieu: 'be', end: 'trong' },
    nang: { say: [
      ['bach', 'Em kéo dây kia hộ anh. Không, dây kia.', 'Pull that rope for me. No, that one.'],
      [m, 'Dây nào cũng là dây kia anh ạ.', "They're all “that one”."],
      ['bach', 'Ừ nhỉ. Thôi kéo cả đi.', 'Good point. Pull them all.']], next: 'nang2' },
    nang2: { viec: 50, lam: ['Giữ dây cho bạt nâng lên', 'Hold the ropes while the canopy goes up'], kieu: 'giu', next: 'nang3' },
    nang3: { viec: 45, lam: ['Dắt thử xe xôi qua', 'Test-drive the cart underneath'], kieu: 'be', end: 'nang' },
    dau_ngo: { den: 'b', mang: 'ban', toc: 1, nhac: ['Bê bàn ra đầu ngõ', 'Carry the table to the end of the lane'], next: 'dn2' },
    dn2: { o: 'b', say: [['dau', 'Đầu ngõ gió lắm. Thôi được, một hôm.', "It's windy out here. All right. One day."]], next: 'dn3' },
    dn3: { viec: 30, lam: ['Kê ghế, buộc bạt cho đỡ gió', 'Set out stools and tie a windbreak'], kieu: 'be', end: 'dau_ngo' },
    tu_xong: { say: [], end: 'nang' },
  },
  ket: { trong: 'Xôi trong rạp cưới', nang: 'Nâng bạt cho xe qua', dau_ngo: 'Dọn ra đầu ngõ' },
  loi: [
    { ket: ['trong'], sau: 0.4, o: 'a', gio: [5.5, 9.5], thay: 'Sáng hôm sau xe xôi nằm giữa rạp, hai hàng ghế khách cưới bưng xôi', say: [['khach', 'Cô dâu đâu rồi?', "Where's the bride? The cô dâu?"], ['dau', 'Dậu đây. Xôi gì?', 'Cô Dậu? Right here. What’ll it be?']] },
    { ket: ['trong', 'nang'], sau: 2, o: 'a', gio: [5.5, 9.5], thay: 'Chữ hỷ đỏ dán trên tủ kính xe xôi, nửa tháng mới bạc', say: [['dau', 'Khách tưởng cô mới cưới. Cô cũng kệ.', "Customers think I just got married. I let them."]] },
    { ket: ['dau_ngo'], sau: 1, o: 'b', gio: [5.5, 9.5], thay: 'Xe xôi chuyển hẳn ra đầu ngõ', say: [['dau', 'Ngoài này bán hết từ bảy giờ. Cô ở luôn.', 'Sold out by seven out here. I’m staying.']] },
  ] },
];
// Phố đồn: hàng nước ở phố khác nhắc lại, mỗi chuyện một câu, chỉ nói một lần. Không dùng cho bà ở Hàng Bè.
// Ai đang bán thì người ấy nói: {me} {you} điền theo chủ quán Minh đang ngồi (tales.js traDa)
export const DON = {
  hai_minh: ['Nghe bảo Ngõ Gạch gọi Minh là ba người thưa.', 'They say if you shout Minh on Ngõ Gạch, three people answer.'],
  nuoc_co: ['Có hai ông đánh cờ mà nhờ cả phố đi hộ.', 'Two old men are playing chess, and the whole street is moving the pieces.'],
  dau_hoi: ['{You} ăn bún riêu của chưa? Của, chứ không phải cua.', 'Tried the noodles “of”? Not crab. Of.'],
  cai_tu: ['Ngõ Đào Duy Từ có nhà mua tủ to hơn cửa.', 'Someone on Ngõ Đào Duy Từ bought a wardrobe bigger than their door.'],
  trong_hang: ['Ngô ở Lý Quốc Sư dạo này nhiều mỡ hành hẳn.', 'The corn on Lý Quốc Sư has got generous with the oil lately.'],
  sao_tranh: ['Cuối tuần ra bờ hồ mà nghe sáo. Hoặc nghe tranh.', 'Go to the lake at the weekend for the flute. Or the zither.'],
  meo: ['Con mèo Hàng Buồm ăn sướng hơn {me}.', 'That cat on Hàng Buồm eats better than I do.'],
  co_dau: ['Ngõ Trung Yên cưới mà khách cứ hỏi cô xôi.', 'At the wedding on Ngõ Trung Yên, everyone kept asking for the sticky-rice lady.'],
};
// Hàng nước mách trước: phố nào đang có chuyện. Nghe xong thì la bàn chỉ sang đó một ngày.
export const MACH = {
  hai_minh: ['Ngõ Gạch trưa nào cũng có người gọi Minh. Mà có mỗi Minh đâu.', 'Every lunchtime someone shouts for Minh on Ngõ Gạch. There’s more than one, too.'],
  nuoc_co: ['Hàng Vải có ông cụ ngồi trước bàn cờ, mà chả thấy ai ngồi đối diện.', 'There’s an old man at a chessboard on Hàng Vải. Nobody ever sits opposite.'],
  dau_hoi: ['Bác thợ gò Hàng Thiếc đang bí vì một cái dấu hỏi.', 'The tinsmith on Hàng Thiếc is stuck on one small accent mark.'],
  cai_tu: ['Hôm nào trời sầm thì qua Đào Duy Từ. Nhà ấy đang chuyển đồ.', 'When the sky darkens, go by Đào Duy Từ. Someone’s moving house.'],
  trong_hang: ['Chị bán ngô Lý Quốc Sư chiều nào cũng thiếu người trông hộ bếp.', 'The corn seller on Lý Quốc Sư is always short of a pair of hands around five.'],
  sao_tranh: ['Tối cuối tuần ra bờ hồ mà xem hai người tranh nhau một góc.', 'Go to the lake on a weekend evening. Two musicians, one corner.'],
  meo: ['Hàng Buồm có con mèo ba nhà nuôi. Nhà nào cũng bảo nó đói.', 'There’s a cat on Hàng Buồm that three families feed. All three say it’s starving.'],
  co_dau: ['Cuối tuần Ngõ Trung Yên dựng rạp cưới. Cô bán xôi đang rối lắm.', 'There’s a wedding tent going up on Ngõ Trung Yên. The sticky-rice lady is beside herself.'],
};
