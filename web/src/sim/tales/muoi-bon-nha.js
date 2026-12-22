// “Danh sách mười bốn nhà”: rút gọn từ game/content (c1_03, c1_05, c2_03) và docs/gdd/08-nhan-qua.md, cùng khuôn dữ liệu với chuyen-pho.js.
// Minh chở chị Thảo của một tập đoàn đất đai (hư cấu) đi xem nhà phố cổ, đọc được cái danh sách trên tay chị, rồi chọn: nhận tiền làm tiếp, không dò nhà ai, hay đem đọc cho ông tổ trưởng.
// Vài hôm sau Tuấn, bạn cùng phòng trọ, gọi ra Hàng Đậu và nhắc đúng câu Minh đã nói. Thái độ, dáng đứng, việc rủ làm chung của Tuấn đi theo câu ấy; nhận tiền rồi vẫn quay lại được.
// Chọn đường nào thì ngày mai cũng có người cầm thước đi đo nhà: lựa chọn của Minh đổi chỗ đứng của Minh, không cứu cả phố.
const m = 'minh';
export const VAI14 = {
  thao: ['👩‍💼', 'Chị Thảo', 'Thảo'], tuan: ['🧡', 'Tuấn', 'Tuấn'], khang: ['📒', 'Ông Khang tổ trưởng', 'Mr Khang, block leader'],
  to14: ['📋', 'Tờ danh sách', 'The list'], do: ['📐', 'Anh đo nhà', 'Surveyor'],
};
const HD = ['Phố Hàng Đậu', -441, -1250.8], HT = ['Phố Hàng Than', -496.5, -1350];
// giao trà sữa: hai anh em mỗi người mười cốc. xoc: chạy ẩu, va quệt thì đổ (cờ do)
const giao = (end) => ({
  g1: { den: 'b', mang: 'thung', xoc: 1, nhac: ['Mang mười cốc trà sữa tới Hàng Than', 'Take ten milk teas to Hàng Than'], next: 'g2', xa: 'g_xa' },
  g2: { o: 'b', tien: 60000, say: [
    ['tuan', 'Mười trên mười. Tuyệt đối điện ảnh.', 'Ten out of ten. Absolute cinema.', { khong: 'do' }],
    ['tuan', 'Chín cốc rưỡi. Nửa cốc kia đường uống hộ.', 'Nine and a half. The road drank the rest.', { neu: 'do' }],
    ['tuan', 'Phần mày sáu chục. Mai lại ra nhá.', 'Sixty thousand, your share. Come by tomorrow.']], end },
  g_xa: { say: [], end: end === 'chung' ? 'khac' : 'thoi' },
});
export const MUOI_BON = [
{ id: 'danh_sach', nhom: 'm14', tay: 1, giup: ['bao'], nhan: ['Chị Thảo thuê xe đi xem nhà phố cổ', 'Thảo hired a ride to look at old houses'], name: ['Danh sách mười bốn nhà', 'The fourteen houses'],
  cho_dien: { a: ['Phố Mã Mây', 123.6, -727], b: ['Phố Hàng Buồm', 40, -802], c: ['Phố Hàng Buồm', -20, -791.5] }, khi: { hours: [7.5, 16.5], story_min: 1 }, bat: 'mo', cat: { xa: 'lang' },
  buoc: {
    mo: { o: 'a', say: [
      ['thao', 'Nhà này mặt tiền còn nguyên. Cầm hộ chị cái bìa.', 'This front is still intact. Hold my clipboard, would you?'],
      [m, 'Chị chụp nhà cũ làm gì ạ?', 'What are the photos for?'],
      ['thao', 'Khảo sát thôi. Đi bộ nhé, nhà sau gần lắm.', "Just a survey. Let's walk, the next one's close."]], next: 'di' },
    di: { den: 'b', theo: 'thao', toc: 1.3, mang: 'bia', nhac: ['Đi bộ cùng chị Thảo', 'Walk with Thảo'], doc: ['thao', 'Alô, chị Thảo Kim Long đây. Align lại deadline giúp chị. Không, hôm nay.', 'Hello, Thảo from Kim Long. Re-align that deadline for me. No. Today.'], next: 'b1' },
    b1: { o: 'b', say: [
      ['thao', 'Chờ chị một phút, chị nghe điện thoại.', 'Give me a minute, I have to take this.'],
      ['to14', 'Mười bốn số nhà. Bốn nhà khoanh đỏ.', 'Fourteen house numbers. Four circled in red.'],
      ['to14', '“Cụ ở một mình.” “Anh em đang kiện nhau.” “Con trai nợ.”', '“Elderly, lives alone.” “Brothers in court.” “Son in debt.”'],
      ['thao', 'Em đọc xong chưa?', 'Finished reading?']],
      cho: [['Xong rồi ạ. Khoanh đỏ là sao chị?', "I have. What's the red for?", 'hoi', { hoi: 1 }], ['Chữ bé quá, em chưa kịp đọc.', "The print's tiny. I'd barely started.", 'cho']] },
    hoi: { say: [
      ['thao', 'Là nhà sắp phải bán.', 'Houses that will have to sell.'],
      [m, 'Sắp phải, hay sắp muốn ạ?', 'Have to, or want to?'],
      ['thao', 'Bốn đời chen ba mươi mét vuông. Có nhà họ mong bán đấy.', "Four generations in thirty square metres. Some of them can't wait."]], next: 'moi' },
    cho: { say: [['thao', 'Chạy xe đọc biển từ xa trăm mét mà. Thôi được.', 'You read street signs at a hundred metres. All right, then.']], next: 'moi' },
    moi: { say: [
      ['thao', 'Em lái êm, lại quen hết giới xe ôm.', 'You ride smoothly, and you know every driver round here.'],
      ['thao', 'Nghe nhà nào sắp bán thì nhắn chị. Ứng trước hai trăm.', 'Hear of a house about to sell, text me. Two hundred thousand up front.']],
      cho: [['Em nhận. Em đang cần tiền.', "I'll take it. I need the money.", 'nhan', { tien: 200000 }], ['Em chở khách thôi, không dò nhà ai.', "I drive people. I don't look into their homes.", 'tu'], ['Để em nghĩ. (Đi tìm ông tổ trưởng.)', 'Let me think. (Go and find the block leader.)', 'bao1']] },
    nhan: { say: [
      ['thao', 'Tốt. Tin nào đúng chị trả thêm.', 'Good. I pay extra for the ones that check out.'],
      [m, 'Vâng.', 'Right.']], end: 'nhan' },
    tu: { say: [
      ['thao', 'Thẳng thắn. Thế chị tìm người khác.', "Straight talk. I'll find someone else, then."],
      ['thao', 'Hôm nay em không nghe điện thoại lần nào. Hiếm đấy.', "You didn't touch your phone once today. That's rare."]], end: 'tu' },
    bao1: { say: [['thao', 'Nghĩ nhanh lên. Cái gì tốt cũng có người khác giành.', 'Think fast. Somebody else always wants the good ones.']], next: 'bao2' },
    bao2: { den: 'c', nhac: ['Tìm ông Khang tổ trưởng ở Hàng Buồm', 'Find Mr Khang, the block leader, on Hàng Buồm'], next: 'bao3' },
    bao3: { o: 'c', say: [
      [m, 'Ông ơi, có người cầm danh sách mười bốn nhà phố mình.', 'Sir, someone has a list of fourteen houses round here.'],
      ['khang', 'Cháu nhớ được mấy số?', 'How many of the numbers do you remember?'],
      [m, 'Cháu chạy xe ôm ạ. Cháu nhớ hết.', "I'm a driver, sir. All of them."],
      ['khang', 'Đọc đi. Từ từ thôi, ông viết lên bảng.', "Read them out. Slowly, I'm putting them on the board."]], next: 'bao4' },
    bao4: { viec: 40, lam: ['Đọc từng số nhà cho ông Khang viết', 'Read out the numbers one by one'], kieu: 'doc', next: 'bao5' },
    bao5: { say: [
      ['khang', 'Đủ mười bốn. Số năm trên bảng là nhà ông.', 'Fourteen. Number five on the board is my house.'],
      ['khang', 'Bầu ơi thương lấy bí cùng. Tối nay ông mời cả tổ.', '“Gourd, be kind to the squash.” The whole block meets tonight.']], end: 'bao' },
    lang: { say: [], end: 'lang' },
  },
  ket: { nhan: 'Nhận hai trăm, làm tiếp', tu: 'Không dò nhà ai', bao: 'Đọc danh sách cho ông tổ trưởng', lang: 'Bỏ đi, chưa trả lời' },
  loi: [
    { ket: ['bao'], sau: 0.6, o: 'c', gio: [7, 21], thay: 'Bảng phấn ghi mười bốn số nhà cạnh chỗ ông Khang ngồi', say: [['khang', 'Mười bốn nhà ngồi một bàn rồi. Không nhà nào ký một mình.', 'All fourteen have sat down together. Nobody signs alone.']] },
    { ket: ['tu'], sau: 0.6, o: 'a', gio: [8, 18], thay: 'Một anh dựng chân máy đo mặt tiền', say: [['do', 'Có cậu xe ôm khác dẫn đường rồi. Không phải anh à?', "Some other driver's showing us round. Not you?"]] },
    { ket: ['nhan'], sau: 0.6, o: 'a', gio: [8, 18], thay: 'Một anh dựng chân máy đo mặt tiền, cọc sơn đỏ cắm mép hè', say: [['do', 'Anh Minh hả? Chị Thảo bảo hỏi anh nhà nào dễ.', 'Minh, is it? Thảo said to ask you which houses are easy.']] },
    { ket: ['nhan'], sau: 1, o: 'c', gio: [7, 21], thay: 'Ông Khang ngồi trước cửa, bảng phấn còn trống', say: [['khang', 'Dạo này có người hỏi thăm nhà ông kỹ lắm.', "Someone's been asking after my house lately. Very thorough."]] },
    { ket: ['lang'], sau: 0.6, o: 'a', gio: [8, 18], thay: 'Một anh dựng chân máy đo mặt tiền', say: [['do', 'Chị Thảo bảo hôm nọ có anh xe ôm đang nói thì biến mất.', 'Thảo says a driver vanished on her mid-sentence.']] },
    { ket: ['tu', 'bao'], neu: 'hoi', sau: 1.6, o: 'a', gio: [8, 18], thay: 'Chị Thảo quay lại Mã Mây một mình', say: [['thao', 'Sắp phải hay sắp muốn. Chị vẫn nhớ câu đấy.', 'Have to, or want to. I still think about that.']] },
  ] },

{ id: 'tuan_bao', nhom: 'm14', nhan: ['Cả nhóm xe đang kể chuyện Minh', 'The whole drivers’ group is talking about Minh'], name: ['Tuấn ở Hàng Đậu', 'Tuấn at Hàng Đậu'],
  nhan_tin: ['Ra Hàng Đậu đi mày. Cả nhóm xe đang kể chuyện mày.', "Come to Hàng Đậu. The whole drivers' group is talking about you."],
  cho_dien: { a: HD, b: HT }, khi: { hours: [8.5, 22.5], mot: [['danh_sach', 0.6, ['bao']]] }, bat: 'mo', cat: { xa: 'khac' },
  buoc: {
    mo: { o: 'a', say: [
      ['tuan', 'Ối giời ơi, mày đọc thuộc cả mười bốn số nhà à?', 'Oh my god, you recited all fourteen numbers?'],
      [m, 'Xe ôm mà. Nhớ số nhà là nghề.', "I'm a driver. House numbers are the job."],
      ['tuan', 'Chấn động. Ông Khang viết lên bảng, cả phố ra đọc.', 'Sensational. Mr Khang put them on a board and the whole street came to read.'],
      ['tuan', 'Bà Thảo đặt xe, cả nhóm bận hết. Mày nổi hơn tao rồi.', "Thảo books a ride and we're all busy. You're more famous than me now."]],
      cho: [['Nổi thì có thêm khách không?', 'Does famous come with customers?', 'n1'], ['Tao chỉ đọc số thôi mà.', 'I only read out some numbers.', 'n2']] },
    n1: { say: [['tuan', 'Có. Tao đây.', 'Yes. Me.']], next: 'ru' },
    n2: { say: [['tuan', 'Đọc số mà ông Khang mời trà cả tuần à?', 'And for that Mr Khang pours you tea all week?']], next: 'ru' },
    ru: { say: [['tuan', 'Hai mươi cốc trà sữa. Mày mười, tao mười.', 'Twenty milk teas. Ten you, ten me.']], cho: [['Đi luôn.', "Let's go.", 'g1'], ['Để hôm khác.', 'Another day.', 'khac']] },
    khac: { say: [['tuan', 'Ừ, tao ngồi đây cả tháng.', "Sure. I'm here all month."]], end: 'khac' },
    ...giao('chung'),
  },
  ket: { chung: 'Giao chung một chuyến', khac: 'Hẹn hôm khác' },
  loi: [{ ket: ['chung', 'khac'], sau: 0.9, o: 'a', gio: [8.5, 22.5], thay: 'Tuấn đứng quay mặt ra đường, thấy từ xa đã vẫy', say: [['tuan', 'Minh! Mười bốn số nhà ơi!', 'Minh! Hey, Fourteen Houses!']] }] },

{ id: 'tuan_tu', nhom: 'm14', nhan: ['Có người nhận việc Minh đã chê', 'Someone took the job Minh turned down'], name: ['Tuấn ở Hàng Đậu', 'Tuấn at Hàng Đậu'],
  nhan_tin: ['Tao ở Hàng Đậu. Ra đây, thằng Hùng vừa khoe cái này.', "I'm at Hàng Đậu. Come over, Hùng's showing something off."],
  cho_dien: { a: HD, b: HT }, khi: { hours: [8.5, 22.5], mot: [['danh_sach', 0.6, ['tu', 'lang']]] }, bat: 'mo', cat: { xa: 'khac' },
  buoc: {
    mo: { o: 'a', say: [
      ['tuan', 'Ối giời ơi. Thằng Hùng nhận cái việc mày chê rồi.', 'Oh my god. Hùng took the job you turned down.'],
      ['tuan', 'Tao kể nó nghe: thằng Minh bảo chở khách thôi, không dò nhà ai.', 'I told him: Minh said he drives people, he doesn’t look into their homes.', { neu: 'danh_sach:tu' }],
      ['tuan', 'Bà Thảo bảo đang nói thì mày biến mất. Chấn động.', 'Thảo says you vanished mid-sentence. Sensational.', { neu: 'danh_sach:lang' }]],
      cho: [['Thì tao nói thế thật.', "Well, that's what I said.", 't1', { dung: 1 }], ['Hai trăm cũng tiếc.', "Two hundred would've been nice, though.", 't2']] },
    t1: { say: [['tuan', 'Nghe như phim ấy. Chưa đủ wow, nhưng tao quay rồi.', "Straight out of a film. Could use more wow, but I'd shoot it."]], next: 'ru' },
    t2: { say: [['tuan', 'Tiếc thì chạy với tao. Ít hơn, nhưng có trà sữa.', 'Then ride with me. Pays less. Comes with milk tea.']], next: 'ru' },
    ru: { say: [['tuan', 'Hai mươi cốc. Mày mười, tao mười.', 'Twenty cups. Ten you, ten me.']], cho: [['Đi luôn.', "Let's go.", 'g1'], ['Để hôm khác.', 'Another day.', 'khac']] },
    khac: { say: [['tuan', 'Ừ, tao ngồi đây cả tháng.', "Sure. I'm here all month."]], end: 'khac' },
    ...giao('chung'),
  },
  ket: { chung: 'Giao chung một chuyến', khac: 'Hẹn hôm khác' },
  loi: [
    { ket: ['chung', 'khac'], neu: 'dung', sau: 0.9, o: 'a', gio: [8.5, 22.5], thay: 'Tuấn ngồi chờ khách, thấy Minh thì ngẩng lên', say: [['tuan', 'Anh chở khách thôi đây rồi!', 'Here he is, Mr I-Only-Drive-People!']] },
    { ket: ['chung', 'khac'], sau: 1.9, o: 'a', gio: [8.5, 22.5], thay: 'Tuấn ngồi chờ khách, thấy Minh thì ngẩng lên', say: [['tuan', 'Hùng nó trả lại bà Thảo rồi. Bảo mỏi chân.', 'Hùng quit on Thảo. Says his feet hurt.']] },
  ] },

{ id: 'tuan_nhan', nhom: 'm14', lai: [0.9, ['lanh']], nhan: ['Chị Thảo khoe câu của Minh trong nhóm xe', 'Thảo posted Minh’s words in the drivers’ group'], name: ['Tuấn ở Hàng Đậu', 'Tuấn at Hàng Đậu'],
  nhan_tin: ['Có rảnh thì qua Hàng Đậu. Tao hỏi cái.', 'Drop by Hàng Đậu if you’re free. Need to ask you something.'],
  cho_dien: { a: HD }, khi: { hours: [8.5, 22.5], mot: [['danh_sach', 0.6, ['nhan']]] }, bat: 'mo', cat: { xa: 'roi' },
  buoc: {
    mo: { o: 'a', say: [
      ['tuan', 'Ừ, Minh.', 'Oh. Minh.', { khong: 'tuan_nhan:lanh' }],
      ['tuan', 'Bà Thảo Kim Long khoe trong nhóm rồi. Kèm câu của mày.', 'Thảo from Kim Long showed you off in the group. Quoted you, too.', { khong: 'tuan_nhan:lanh' }],
      ['tuan', '“Em nhận. Em đang cần tiền.” Đúng nguyên văn.', '“I’ll take it. I need the money.” Word for word.', { khong: 'tuan_nhan:lanh' }],
      ['tuan', 'Lại ra à. Vẫn đang cần tiền chứ?', 'You again. Still need the money?', { neu: 'tuan_nhan:lanh' }],
      ['tuan', 'Tao cũng cần. Có điều ông Khang hay mua trà sữa của tao.', "So do I. It's just, Mr Khang buys his milk tea from me."]],
      cho: [['Tao trả lại tiền. Mày đi cùng không?', "I'm giving it back. Coming with me?", 'tra'], ['Việc là việc.', 'Work is work.', 'viec'], ['Tao đã nhắn tin nào đâu.', "I haven't sent her a single tip.", 'chua']] },
    chua: { say: [['tuan', 'Chưa nhắn thì trả vẫn kịp. Tao nói thế thôi.', "Then there's still time to hand it back. Just saying."]], cho: [['Ừ. Để tao đi trả.', "Yeah. I'll go and do it.", 'tra'], ['Để tao tính.', 'Let me think about it.', 'tinh']] },
    viec: { say: [['tuan', 'Ừ. Thế thùng này tao chở một mình.', "Right. I'll take this box on my own, then."]], end: 'lanh' },
    tinh: { say: [['tuan', 'Ừ, tính đi.', 'Sure. You think.']], end: 'lanh' },
    tra: { say: [['tuan', 'Ban ngày bà ấy hay đứng Hàng Bạc. Tao không đi, nhưng tao ngồi đây.', "She's on Hàng Bạc in the daytime. I'm not coming. But I'll be sitting here."]], end: 'di_tra' },
    roi: { say: [], end: 'lanh' },
  },
  ket: { lanh: 'Tuấn quay mặt đi', di_tra: 'Đi trả lại tiền' },
  loi: [
    { ket: ['lanh'], sau: 0.4, o: 'a', gio: [8.5, 22.5], thay: 'Tuấn đứng quay lưng ra đường, xem điện thoại', say: [['tuan', 'Ừ.', 'Yeah.']] },
    { ket: ['di_tra'], sau: 0.4, o: 'a', gio: [8.5, 22.5], thay: 'Tuấn vẫn ngồi chỗ cũ, thùng hàng để bên cạnh', say: [['tuan', 'Trả chưa? Tao vẫn ngồi đây.', 'Done it yet? Still sitting here.']] },
  ] },

{ id: 'tra_tien', nhom: 'm14', lai: [0.4, ['chua_tra']], giup: ['tra_ca', 'tra_mot'], nhan: ['Minh muốn trả lại hai trăm', 'Minh wants to hand back the two hundred'], name: ['Trả lại hai trăm', 'Two hundred, returned'],
  cho_dien: { a: ['Phố Hàng Bạc', -100, -579.4], c: ['Phố Hàng Buồm', -20, -791.5] }, khi: { hours: [8, 18.5], mot: [['tuan_nhan', 0, ['di_tra']]] }, bat: 'mo', cat: { xa: 'cat' },
  buoc: {
    mo: { o: 'a', say: [
      [m, 'Em trả chị hai trăm. Em chưa nhắn tin nào đâu.', "Here's your two hundred. I haven't sent you anything."],
      ['thao', 'Chị có đòi đâu.', 'I never asked for it back.']],
      cho: [['(Đưa tiền.)', '(Hand it over.)', 'xong', { tien: -200000 }], ['(Cất tiền đi.)', '(Put it away.)', 'cat1']] },
    xong: { say: [
      ['thao', 'Còn thiếu thì chị trừ vào cuốc sau.', "You're short. I'll take the rest off the next ride.", { neu: 'thieu' }],
      ['thao', 'Bà ngoại chị ngày trước bán nước ở Hàng Chiếu. Thôi, em đi đi.', 'My grandmother used to sell tea on Hàng Chiếu. Never mind. Off you go.']], next: 'k1' },
    cat1: { say: [['thao', 'Đổi ý cũng nhanh đấy.', 'That was a quick change of heart.']], end: 'chua_tra' },
    k1: { den: 'c', xa: 'k_xa', nhac: ['Nói với ông Khang về danh sách', 'Tell Mr Khang about the list'], next: 'k2' },
    k2: { o: 'c', say: [
      [m, 'Ông ơi, cháu phải đọc cho ông cái này.', "Sir, there's something I have to read to you."],
      ['khang', 'Muộn mấy hôm, nhưng chưa nhà nào ký. Đọc đi.', "A few days late, but nobody's signed. Go on."]], next: 'k3' },
    k3: { viec: 35, lam: ['Đọc từng số nhà cho ông Khang viết', 'Read out the numbers one by one'], kieu: 'doc', next: 'k4', xa: 'k_xa' },
    k4: { say: [['khang', 'Đi một ngày đàng, học một sàng khôn. Cháu đi mấy ngày, chắc được mấy sàng.', '“Travel one day, learn a basketful.” You took a few. Several baskets, then.']], end: 'tra_ca' },
    k_xa: { say: [], end: 'tra_mot' }, cat: { say: [], end: 'chua_tra' },
  },
  ket: { tra_ca: 'Trả tiền, đọc danh sách cho ông Khang', tra_mot: 'Trả tiền, chưa nói với ai', chua_tra: 'Chưa trả' },
  loi: [
    { ket: ['tra_ca'], sau: 0.6, o: 'c', gio: [7, 21], thay: 'Bảng phấn ghi mười bốn số nhà cạnh chỗ ông Khang ngồi', say: [['khang', 'Bảng này ông để nguyên. Ai hỏi mua thì mời ra đây đọc.', 'The board stays up. Anyone who wants to buy can come and read it.']] },
    { ket: ['tra_mot'], sau: 0.6, o: 'c', gio: [7, 21], thay: 'Ông Khang ngồi trước cửa, bảng phấn mới có bốn số', say: [['khang', 'Có người nhét giấy vào khe cửa, ghi bốn số nhà. Chữ xấu lắm.', "Someone pushed a note under my door. Four house numbers, awful handwriting."]] },
    { ket: ['chua_tra'], sau: 0.02, o: 'a', gio: [8, 18.5], thay: 'Chị Thảo vẫn đứng ở Hàng Bạc', say: [['thao', 'Em lại định đưa chị cái gì đấy?', 'What are you about to hand me this time?']] },
  ] },

{ id: 'tuan_lanh', nhom: 'm14', giup: ['chung'], nhan: ['Minh đã trả lại tiền', 'Minh gave the money back'], name: ['Mười cốc của Minh', 'Minh’s ten cups'],
  cho_dien: { a: HD, b: HT }, khi: { hours: [8.5, 22.5], mot: [['tra_tien', 0.01, ['tra_ca', 'tra_mot']]] }, bat: 'mo', cat: { xa: 'khac' },
  buoc: {
    mo: { o: 'a', say: [
      ['tuan', 'Trả thật à?', 'You actually gave it back?'],
      [m, 'Đếm trước mặt luôn.', 'Counted it out in front of her.'],
      ['tuan', 'Hôm nọ mày bảo đang cần tiền. Giờ hết cần rồi à?', "The other day you needed the money. Don't you now?"],
      [m, 'Vẫn cần. Nên mới ra đây.', "Still do. That's why I'm here."],
      ['tuan', 'Ông Khang nhắn tao rồi. Bảo thằng này nhớ dai.', 'Mr Khang texted me. Says you’ve got quite a memory.', { neu: 'tra_tien:tra_ca' }],
      ['tuan', 'Ối giời ơi. Cầm lấy, mười cốc.', 'Oh my god. Here. Ten cups.']],
      cho: [['Đưa đây.', 'Give it here.', 'g1'], ['Mai nhé, giờ tao mỏi rồi.', 'Tomorrow. I’m worn out.', 'khac']] },
    khac: { say: [['tuan', 'Mai thì mai. Mười cốc của mày tao để riêng.', "Tomorrow, then. I'll keep your ten aside."]], end: 'khac' },
    ...giao('chung'),
  },
  ket: { chung: 'Lại chạy chung', khac: 'Để dành mười cốc' },
  loi: [{ ket: ['chung', 'khac'], sau: 0.9, o: 'a', gio: [8.5, 22.5], thay: 'Tuấn quay mặt ra đường, cạnh xe có hai thùng hàng', say: [['tuan', 'Hai thùng rồi nhá. Một thùng ghi tên mày.', "Two boxes now. One's got your name on it."]] }] },

// rủ làm chung hằng ngày, chỉ khi hai anh em đang vui
{ id: 'chay_chung', nhom: 'm14', lai: [0.9, ['xong', 'thoi']], nhan: ['Tuấn có đơn to, một mình chở không xuể', 'Tuấn has a big order, too much for one bike'], name: ['Mười cốc mỗi người', 'Ten cups each'],
  cho_dien: { a: HD, b: HT }, khi: { hours: [8.5, 22], mot: [['tuan_bao', 0.9, ['chung', 'khac']], ['tuan_tu', 0.9, ['chung', 'khac']], ['tuan_lanh', 0.9, ['chung', 'khac']]] }, bat: 'mo', cat: { xa: 'thoi1' },
  buoc: {
    mo: { o: 'a', say: [
      ['tuan', 'Hai mươi cốc, tầng năm, không thang máy. Căng đét.', 'Twenty cups, fifth floor, no lift. Brutal.', { neu: 'ngay0' }],
      ['tuan', 'Khách dặn đừng lắc. Lần trước tao quay video, lắc hơi nhiều.', 'They said no shaking. I was filming last time. There was some shaking.', { neu: 'ngay1' }],
      ['tuan', 'Đơn này hai mươi cốc, hai mươi vị. Tao nhớ được ba.', 'Twenty cups, twenty flavours. I remember three of them.', { neu: 'ngay2' }]],
      cho: [['Đưa tao mười.', 'Give me ten.', 'g1'], ['Hôm nay tao bận.', 'Busy today.', 'thoi']] },
    thoi: { say: [['tuan', 'Ừ, để tao gọi thằng nào rỗi hơn mày.', "Fine, I'll find someone with less to do."]], end: 'thoi' },
    thoi1: { say: [], end: 'thoi' },
    ...giao('xong'),
  },
  ket: { xong: 'Giao đủ', thoi: 'Hôm khác' },
  loi: [{ ket: ['xong', 'thoi'], sau: 0.3, o: 'a', gio: [8.5, 22.5], thay: 'Tuấn đứng cạnh xe, hai thùng hàng', say: [['tuan', 'Video hôm nọ được mười hai tim. Mười là tao.', 'That video got twelve likes. Ten of them were me.']] }] },
];
// Phố đồn theo lựa chọn (hàng nước ở phố khác nói)
export const DON14 = {
  danh_sach: { bao: ['Nghe nói có cậu xe ôm đọc thuộc mười bốn số nhà.', 'They say a driver recited fourteen house numbers from memory.'], tu: ['Có cậu xe ôm chê hai trăm nghìn. Dạo này lạ thế.', 'Some driver turned down two hundred thousand. Strange times.'], nhan: ['Dạo này có người hỏi mua nhà mà biết cả tên con cháu người ta.', 'Someone’s asking after houses, and knows the grandchildren by name.'], lang: ['Có chị váy vest đứng Hàng Buồm gọi xe mãi không được.', 'A lady in a suit stood on Hàng Buồm for ages trying to get a ride.'] },
  tra_tien: { tra_ca: ['Cậu xe ôm ấy trả lại tiền rồi đấy.', 'That driver gave the money back, you know.'], tra_mot: ['Cậu xe ôm ấy trả lại tiền rồi đấy.', 'That driver gave the money back, you know.'] },
};
// Lời chị Thảo trên xe: [đi được bao nhiêu phần quãng, ai, vi, en]
export const TREN_XE = [
  [0.12, 'thao', 'Em đi êm là được. Đừng nghe điện thoại.', 'Just ride smoothly. And no phone calls.'],
  [0.42, 'thao', 'Phố này chỗ nào cũng đẹp, mỗi tội chật.', 'Every corner here is lovely. There’s just no room.'],
  [0.74, 'minh', 'Chật thì ngồi sát vào nhau chị ạ.', 'So people sit closer together.'],
];
// Tuấn đang thế nào với Minh: 'lanh' quay lưng, 'thuong' ngồi chờ khách, 'am' quay mặt ra đường, vẫy từ xa
export function thaiDo(xong) { const k = (id) => (xong[id] || [])[0], chay = ['tuan_bao', 'tuan_lanh', 'chay_chung'].some((id) => xong[id]); if (k('danh_sach') === 'nhan' && !chay) return k('tuan_nhan') === 'di_tra' ? 'thuong' : 'lanh'; return k('danh_sach') === 'bao' || chay ? 'am' : 'thuong'; }
// xuống xe: lời gọi vào chuyện
export const XUONG_XE = ['thao', 'Đỗ xe vào đây. Xem với chị một nhà.', 'Park here. Come and look at a house with me.'];
