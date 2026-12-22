// Lời thoại của truyện, tiếng Việt và tiếng Anh. Mỗi lượt không quá hai câu.
// Luật viết: ông Thắng chỉ nói tránh, không câu nào sai sự thật (trừ hai chữ “giao rồi” ông từng nói với ông thợ ảnh, và ông tự thú);
// bà hàng nước trước cú lật chỉ hỏi, không bao giờ nói “bà thấy”; không ai nói ra bài học; không ai khóc; không nhắc chỗ giống bố Minh.
// Dòng: [ai, vi, en, thêm?]; ai = ba | thang | minh | me | quy | chi | giay (chữ trên giấy); thêm = { k: tấm ảnh đi kèm, side: 'old' | 'back', cho: lựa chọn }
export const WHO = {
  ba: ['👵', 'Bà hàng nước', 'Tea lady'], nu: ['👵', 'Bà Nụ', 'Bà Nụ'], thang: ['🧓', 'Ông Thắng', 'Ông Thắng'], minh: ['🧢', 'Minh', 'Minh'], me: ['💬', 'Mẹ nhắn', 'Text from Mum'],
  quy: ['🧔', 'Bác Quý', 'Bác Quý'], chi: ['👩', 'Chị cửu vạn', 'The porter'], giay: ['✉️', '', ''],
};
export const LINES = {
  mo: [
    ['thang', 'Minh đấy à. Lò xo chọc thủng cả đệm, tớ phải lật lên thay.', 'Minh, is that you? A spring came through the seat, so I had the cushion up.'],
    ['thang', 'Thì thấy cái này. Cuốc này tớ nhận tiền rồi. Mà chưa giao.', 'And there was this. The fare’s been paid. I just never delivered it.'],
    ['giay', 'Giao cho người trong ảnh.', 'Deliver to the person in the photo.', { k: 0 }],
    ['minh', 'Trong ảnh có ai đâu ông?', 'But there’s nobody in the photo.', { k: 7, side: 'old' }],
    ['thang', 'Ừ, thế mới khó giao. Mắt cháu còn tinh, nhìn hộ tớ.', 'Mm. That’s what makes it hard to deliver. Your eyes are younger. Have a look for me.'],
  ],
  s7: [
    ['minh', 'Khít rồi. Cả cái bóng cũng khít.', 'It fits. Even the shadow fits.'],
    ['minh', 'Trừ cái đầu. Thợ ảnh nào lại đội nón hả ông?', 'Except the head. What sort of photographer wears a conical hat?', { k: 7, side: 'old' }],
    ['thang', 'Ừ. Lạ nhỉ.', 'Mm. Odd, that.'],
    ['thang', 'Mấy tấm kia dính hết vào nhau rồi. Cháu đem ra quán nước Hàng Bè, nhờ bà ấy hơ hơi nước cho bong.', 'The rest are all stuck together. Take them to the tea stall on Hàng Bè. She’ll loosen them over the kettle.'],
  ],
  ba1: [
    ['ba', 'Uống gì cháu?', 'What’ll it be?'],
    ['minh', 'Cho cháu chén trà. Với lại nhờ bà hơ hộ tệp ảnh này.', 'A tea, please. And could you steam these photos apart for me?'],
    ['ba', 'Để đấy. Ba phút là bong.', 'Leave them there. Three minutes.'],
    ['ba', 'Cầu Thê Húc đây hả? Nó đỏ thế nào cháu? Đỏ gạch hay đỏ cờ?', 'Thê Húc, is it? What kind of red is it, then? Brick red or flag red?', { k: 7, side: 'old', cho: [['Đỏ gạch ạ', 'Brick red', 'red', 'gach'], ['Đỏ cờ ạ', 'Flag red', 'red', 'co']] }],
    [(S) => (S.red === 'co' ? ['ba', 'Đỏ cờ. Thế thì đứng xa cũng thấy, nhỉ?', 'Flag red. So you’d see it from a long way off, wouldn’t you?'] : ['ba', 'Đỏ gạch. Thế thì hiền, nhỉ?', 'Brick red. A quiet sort of red, then, isn’t it?'])],
    ['ba', 'Đây, bong được hai tấm. Một tấm có cái cổng, một tấm đen thui.', 'There, two came loose. One has a gate in it. One’s just black.', { k: 8, side: 'old' }],
    ['minh', 'Đen thế này mà người ta cũng rửa ra ạ?', 'They printed one that’s completely black?', { k: 9, side: 'old' }],
    ['ba', 'Trả tiền cả cuộn thì rửa cả cuộn chứ.', 'You pay for the whole roll, you get the whole roll.'],
  ],
  s8: [
    ['minh', 'Lần này cái bóng dắt theo xe đạp. Hai bên hai cái sọt.', 'This time the shadow has a bicycle. A basket on either side.', { k: 8, side: 'old' }],
    ['minh', 'Thế ra người chụp đi bán hàng rong.', 'So whoever took these sold things in the street.'],
    ['me', 'Phố đẹp. Thế con đâu?', 'Nice street. And where are you?'],
    ['minh', 'Con cầm máy mà mẹ.', 'I’m the one holding the camera, Mum.'],
  ],
  s9: [['minh', 'Đen là phải. Máy nào chụp được mùi.', 'No wonder it came out black. You can’t photograph a smell.']],
  ba2: [
    ['ba', 'Đưa bà xem nào. Cái tấm có cổng ấy.', 'Let me see. The one with the gate.', { k: 8, side: 'old' }],
    ['ba', 'Chị… Người ta đứng giữa đường mà chụp cơ đấy.', 'She… Whoever it was, they stood right in the middle of the road.'],
    ['minh', 'Sao bà biết ạ?', 'How can you tell?'],
    ['ba', 'Cái bóng nằm giữa đường kia còn gì. Uống đi, nguội rồi.', 'There’s the shadow, middle of the road. Drink up, it’s gone cold.'],
    { season: 2, label: ['Tháng Chạp', 'The last month before Tết'] },
    ['ba', 'Rét rồi đấy. Bong thêm được một tấm, với một tờ giấy.', 'Winter’s here. One more has come loose. And a slip of paper.', { k: 10, side: 'old' }],
    ['giay', 'Nhờ bác chép hộ ra mặt sau, chữ em xấu. Ngoài bì bác đề: Giao cho người trong ảnh.', 'Please copy these onto the backs for me, my writing is poor. On the envelope put: Deliver to the person in the photo.', { k: 0 }],
    ['minh', 'Chữ thì của ông thợ ảnh, còn lời là của người khác.', 'So it’s the photo man’s writing, but someone else’s words.'],
    ['minh', 'Hai tấm cuối thì sao bà? Cửa sổ nhà ai đây ạ?', 'And the last two? Whose window is this?', { k: 11, side: 'old' }],
    ['ba', 'Cửa sổ nhà ai chả thế. Tấm sau dính chặt lắm, bóc là rách.', 'All windows look like that. The one behind it is stuck fast. Peel it and it’ll tear.'],
  ],
  thang2: [
    ['minh', 'Ông chở cháu vào Hàng Lược chụp tấm này nhé?', 'Would you take me up to Hàng Lược for this one?', { k: 10, side: 'old' }],
    ['thang', 'Phố ấy giáp Tết tớ không vào.', 'I don’t go up that street before Tết.'],
    ['minh', 'Vì tắc đường ạ?', 'Because of the crowds?'],
    ['thang', 'Đông lắm. Cháu đi một mình cho nhanh.', 'It’s very crowded. You’ll be quicker alone.'],
  ],
  s10: [
    ['minh', '“Chỗ mình đứng.” Người ấy bán hoa, ngay ở đây.', '“My pitch.” So they sold flowers, right here.', { k: 10, side: 'back' }],
    ['me', 'Ảnh nào cũng không thấy con. Có ốm đau gì không đấy?', 'You’re never in any of them. You’re not ill, are you?'],
    ['minh', 'Con khoẻ mà mẹ.', 'I’m fine, Mum.'],
  ],
  s11: [
    ['minh', 'Cái ròng rọc vẫn còn. Giờ bà treo đèn.', 'The pulley’s still there. She hangs the lamp from it now.'],
    ['minh', 'Hoá ra chụp ngay quán bà.', 'So it was taken right at her stall.'],
  ],
  ba3: [
    ['ba', 'Người ấy bán đào à? Đào bích hay đào phai?', 'Sold peach blossom, did they? The dark kind or the pale?'],
    ['minh', 'Ảnh đen trắng, cháu chịu.', 'It’s black and white. I couldn’t say.'],
    ['ba', 'Ừ. Thì bà mới phải hỏi.', 'Right. That’s why I have to ask.'],
    { season: 3, label: ['Ra giêng, trời nồm', 'After Tết, the damp weeks'] },
    ['ba', 'Nồm thế này khỏi cần hơ. Nó tự bong, dính cả vào tay cháu kia kìa.', 'No need for steam in this damp. They’re coming off by themselves. One’s stuck to your hand.', { k: 1, side: 'old' }],
    ['quy', 'Trời này tàu chậm là cái chắc. Bốn phút.', 'Weather like this, the train’s sure to be late. Four minutes.'],
  ],
  thang3: [
    ['thang', 'Nhìn mấy tấm ảnh, tớ lại nhớ một cô khách. Thuê tớ chở mỗi cái ròng rọc với cuộn dây thừng.', 'Those photos put me in mind of a fare I had. A woman who hired me to carry a pulley and a coil of rope. Nothing else.'],
    ['thang', 'Đến đầu phố cô ấy xuống, tự xách vào. Nhà trong phố, có giếng đâu mà ròng rọc.', 'She got off at the corner and carried it in herself. Houses in the Old Quarter have no wells. What’s a pulley for?'],
    ['minh', 'Ông không hỏi ạ?', 'You didn’t ask?'],
    ['thang', 'Khách trả tiền rồi, tớ hỏi làm gì.', 'She’d paid. Why would I ask?'],
  ],
  s1: [['minh', 'Chẳng ai rắc gạo. Hoa sưa đấy.', 'Nobody spilled any rice. It’s sưa blossom.']],
  s2: [['minh', 'Lá bay ngược thật.', 'They really do fly back up.']],
  s3: [
    [(S) => (S.seen.chi ? ['minh', 'Chị ấy ngủ ngồi, người này ngủ đứng. Cả chợ thiếu ngủ.', 'My passenger slept sitting up, this one sleeps standing. The whole market is short of sleep.'] : ['minh', 'Giờ này mà đông như giữa trưa.', 'This hour, and it’s as busy as noon.'])],
  ],
  ba4: [
    [(S) => (S.got[2] ? ['ba', 'Tàu qua, lá có bay ngược lên cây thật không cháu?', 'When the train goes by, do the leaves really fly back up?'] : ['ba', 'Ba giờ sáng ở chợ, người ta ngủ đứng thật hả cháu?', 'At the market, at three in the morning, do they really sleep standing up?'])],
    ['minh', 'Thật bà ạ.', 'They really do.'],
    ['ba', 'Thế mà bà cứ tưởng nói điêu.', 'And all this time I thought that was made up.'],
    { season: 4, label: ['Tháng Sáu', 'June'] },
    ['ba', 'Nóng rồi. Hai tấm đen, một tấm sáng. Người này gan thật, đen vẫn cứ bấm.', 'Summer’s here. Two black, one good. Stubborn, this one. Pitch dark and still pressing the button.', { k: 5, side: 'old' }],
    ['thang', 'Đen thì cũng mất tiền phim như nhau.', 'A black one costs the same film as a good one.'],
  ],
  s4: [['minh', 'Khỏi cần nhìn. Nghe là biết Hàng Thiếc.', 'No need to look. You can hear it’s Hàng Thiếc.']],
  s5: [['minh', 'Hồ Tây to hơn. To hơn nhiều.', 'West Lake is bigger. By a lot.']],
  s6: [['minh', 'Tháp vẫn ở đấy thật.', 'The tower’s still there all right.']],
  thang4: [
    ['thang', 'Mưa này thì có ma nào đi xích lô. Bà ấy vào trong đun nước rồi, tớ kể.', 'Nobody takes a cyclo in this. She’s gone in to boil the water, so I’ll tell you.'],
    ['thang', 'Phong bì ấy người ta đưa tớ giáp Tết. Đang đông khách, tớ nhét dưới đệm, để qua Tết.', 'They gave me that envelope just before Tết. I was busy. I put it under the cushion, to do afterwards.'],
    ['thang', 'Ra giêng tớ mới lên Hàng Lược hỏi. Người ta bảo cô bán hoa mất từ tháng Chạp.', 'It was after Tết when I went up to Hàng Lược and asked. They said the flower seller had died just before Tết.'],
    ['minh', 'Thế ông nói với ông thợ ảnh thế nào ạ?', 'What did you tell the photo man?'],
    ['thang', 'Ông ấy hỏi, tớ bảo giao rồi. Ông ấy còn khen tớ nhanh.', 'He asked. I said it was delivered. He told me I was quick.'],
    ['thang', 'Ông ấy dặn đưa tận tay cô ấy. Giờ còn tay ai mà đưa.', 'Put it in her own hand, he’d said. Whose hand is there now?'],
  ],
  ba5: [
    ['quy', 'Nghe còi kìa. Chậm bốn phút.', 'Hear that horn? Four minutes late.'],
    ['minh', 'Bà ơi, người chụp mấy tấm này mất rồi ạ.', 'Bà, the person who took these… they’ve died.'],
    ['ba', 'Ừ. Tháng Chạp.', 'Mm. Just before Tết.'],
    ['minh', 'Mình đã nói tháng nào đâu nhỉ…', 'I never said when…', { think: true }],
    ['ba', 'Thế phong bì này bấy lâu ai giữ hả cháu?', 'And who’s been keeping this envelope all this time?', { cho: [['Ông Thắng ạ, dưới đệm xích lô', 'Ông Thắng, under his cyclo seat', 'a', 1], ['Cái này cháu không nói được ạ', 'I’d rather not say', 'a', 0]] }],
    [(S) => (S.a ? ['ba', 'Cái ông ngồi ghế ngoài kia ấy hả. Từ mai trà tính cả lãi.', 'Him, on the end stool? From tomorrow his tea comes with interest.'] : ['ba', 'Nó sặc mùi đệm xích lô. Bà hỏi thế thôi.', 'It reeks of cyclo seat. I was only asking.'])],
    [(S) => (S.got[11] ? ['ba', 'Đâu, cái cửa sổ cháu chụp đâu?', 'Now then. That window you photographed. Where is it?'] : ['ba', 'Thế còn cái cửa sổ, cháu tìm ra chưa?', 'And that window. Have you found it yet?'])],
  ],
  lat: [
    ['minh', 'Đây ạ. Cháu đứng ngay đằng kia.', 'Here. I stood just over there.', { k: 11, side: 'mine' }],
    ['ba', 'Đưa bà hai tấm dính. Ba phút là xong.', 'Give me the two that are stuck. Three minutes.'],
    ['minh', 'Bà bảo bóc là rách mà?', 'You said they’d tear.'],
    ['ba', 'Ừ. Bà bảo thế.', 'Yes. I did say that.'],
    ['giay', 'Đừng mắng, chụp trộm đấy. Từ dưới đường trông bé như cái cúc áo.', 'Don’t scold, I took it on the sly. Looks no bigger than a shirt button from down in the street.', { k: 11, side: 'old', big: true }],
    ['giay', 'Chưa bấm. Ra giêng ấm trời, chị đèo Nụ ra cầu. Kiểu này để Nụ bấm.', 'Not taken yet. After Tết, when it’s warm, I’ll cycle you to the bridge, Nụ. This one’s yours to take.', { k: 12, side: 'old', big: true }],
    ['minh', 'Cái chấm đen trong cửa sổ…', 'The black dot in the window…', { k: 11, side: 'dot', big: true }],
    ['nu', 'Cúc áo đấy. Hồi ấy chân bà không xuống được thang, chị Thêm chụp phố đem về cho.', 'That’s the button. In those days my legs couldn’t manage the stairs. My sister Thêm photographed the streets and brought them home to me.'],
    ['nu', 'Giờ thì xuống được đến vỉa hè này. Xa hơn thì chưa.', 'Now they’ll bring me down as far as this pavement. No further, so far.'],
    ['minh', 'Thế sao chỗ nào bà cũng biết mà chỉ cháu?', 'Then how did you know all those places you sent me to?'],
    ['nu', 'Biết gì. Bà hỏi đấy chứ.', 'Know? I was asking.'],
    ['thang', 'Của bà. Tớ giao muộn.', 'This is yours. I’m late with it.', { k: 0 }],
    ['nu', 'Muộn mấy hôm thôi.', 'Only by a few days.'],
    ['thang', 'Hai chục năm tớ ngồi đúng cái ghế này. Bà có nói đâu!', 'Twenty years I’ve sat on this very stool. You never said!'],
    ['nu', 'Ông có hỏi đâu.', 'You never asked.'],
    ['nu', 'Ba mươi mấy cái giêng rồi. Đi luôn chiều nay, cháu chở bà.', 'That’s thirty-odd Tếts come and gone. We’re going this afternoon. You’re driving.'],
  ],
  cau1: [
    ['nu', 'Bé hơn bà tưởng.', 'It’s smaller than I thought.'],
    [(S) => (S.red === 'co' ? ['nu', 'Cầu này màu gỉ. Đỏ cờ là cầu kia, nhỉ?', 'This one’s rust. Flag red is the other bridge, isn’t it?'] : ['nu', 'Cầu này màu gỉ. Đỏ gạch là cầu kia, nhỉ?', 'This one’s rust. Brick red is the other bridge, isn’t it?'])],
  ],
  cau2: [
    ['nu', 'Tàu thì to hơn.', 'The train is bigger, though.'],
    ['minh', 'Bà ngồi yên, cháu chụp cho.', 'Hold still, I’ll take one of you.'],
    ['nu', 'Đưa đây. Kiểu này để bà bấm.', 'Give it here. This one’s mine to take.', { k: 12, side: 'back' }],
  ],
  cau3: [
    ['nu', 'Ghi hộ bà. Kiểu mười hai. Chiều, gió. Thằng bé đứng như cái cọc.', 'Write this down for me. Number twelve. Afternoon, windy. The boy stood like a post.', { k: 12, side: 'mine', big: true }],
    ['nu', 'Tấm này cháu gửi về nhà, hay để bà treo ở quán?', 'Will you send this one home, or shall I hang it at the stall?', { cho: [['Cháu gửi về nhà', 'I’ll send it home', 'b', 'nha'], ['Bà treo ở quán đi', 'Hang it at the stall', 'b', 'quan']] }],
    [(S) => (S.b === 'quan' ? ['nu', 'Thế thì treo chính giữa. Ai hỏi, bà bảo xe ôm nhà.', 'Right in the middle, then. If anyone asks, that’s the family driver.'] : ['me', 'Con đây rồi. Gầy đi đấy.', 'There you are. You’ve got thin.'])],
  ],
  het: [
    ['nu', 'Cuốc này bao nhiêu hả cháu?', 'What do I owe you for the ride?'],
    ['minh', 'Có người trả rồi ạ.', 'It’s already been paid for.'],
    ['thang', 'Cho tớ cốc trà.', 'I’ll have a tea.'],
    [(S) => (S.a ? ['nu', 'Năm nghìn. Cả lãi là sáu nghìn.', 'Five thousand. Six with the interest.'] : ['nu', 'Năm nghìn. Thôi cất tiền đi, hôm nay tôi mời.', 'Five thousand. Oh, put it away, today’s on me.'])],
    [(S) => (S.a ? ['thang', 'Ngày xưa có mấy trăm một cốc!', 'It used to be a few hundred a glass!'] : ['thang', 'Hai chục năm bà mới mời một cốc!', 'Twenty years, and that’s the first glass you’ve stood me!'])],
    [(S) => (S.a ? ['nu', 'Ngày xưa ông giao hàng đúng hẹn chắc?', 'And you used to deliver on time, did you?'] : ['nu', 'Thì ông cũng ba mươi mấy năm mới giao.', 'Well, it took you longer than that to deliver.'])],
  ],
  // khách đi đường
  quy0: [['quy', 'Cho bác về Quán Thánh. Tối đi phố ấy cho nó thơm.', 'Quán Thánh for me. That street smells good at night.']],
  quy1: [['quy', 'Bác làm ca đêm ở ga. Ga tàu ấy. Mùi cá nào?', 'I work nights at the station. The railway station. What smell of fish?']],
  quy2: [['quy', 'Đấy, ngửi xem. Hoa sữa nó át hết, về nhà vợ khỏi hỏi.', 'There, smell that? Milk flower covers everything. My wife won’t ask.']],
  chi0: [['chi', 'Ra chợ Long Biên em ơi. Đừng phanh gấp, chị ngủ.', 'Long Biên market, please. Go easy on the brakes, I’ll be asleep.']],
  chi1: [['chi', 'Cứ đi. Chị vẫn ngủ đấy.', 'Keep going. I’m still asleep.']],
  chi2: [['chi', 'Đến rồi à? Bằng cả đêm qua.', 'Here already? That’s as much sleep as I got all last night.']],
  nu0: [['nu', 'Cứ đi đi, bà đọc đường cho. Tìm cái cổng trước đã.', 'You drive, I’ll tell you the way. First find the gate.']],
  nu1: [['nu', 'Cổng đây rồi. Đứng giữa đường mới đúng.', 'There’s the gate. Middle of the road, that’s where to stand.']],
  nu2: [['nu', 'Hết nhà rồi. Gió đấy.', 'No more houses. That’s the wind.']],
  nu3: [['nu', 'Ra phía sông cháu ạ.', 'Towards the river, dear.']],
  nu4: [['nu', 'Lối lên cầu ở chỗ ga Long Biên ấy.', 'The way up is by Long Biên station.']],
  nu5: [['nu', 'Dừng đây được rồi.', 'Here will do.']],
  nu6: [['nu', 'Chậm thôi. Có ai đuổi đâu.', 'Slowly. Nobody’s chasing us.']],
  nu7: [['nu', 'Đi nữa đi, đã thấy sông đâu.', 'Keep going. I can’t see the river yet.']],
  nuthieu: [['nu', 'Được cả cái cầu, thiếu mất cháu. Lại nào.', 'Got the whole bridge and missed you. Let’s try again.']],
  nudung: [['nu', 'Đứng tự nhiên. Không phải tự nhiên thế.', 'Stand naturally. No, not that naturally.']],
};
// Ba bậc gợi ý cho mỗi kiểu: bóng gió, rõ hơn, gần như nói tên. Bà luôn hỏi; ông Thắng và bác Quý thì nói thẳng.
export const HINT = {
  7: ['thang', ['Lùi ra phía đường ấy, đứng giữa hai cái trụ.', 'Step back toward the road and stand between the two pillars.']],
  8: ['ba', ['Cổng to thế này mà trên nóc lại có chòi, lạ nhỉ?', 'A gate that size with a little tower on top. Odd, isn’t it?'], ['Nghe bảo phố cổ chỉ còn mỗi một cái cổng, có phải không cháu?', 'They say there’s only one old gate left in the Old Quarter. Is that right?'], ['Có phải Ô Quan Chưởng không? Đứng bên Hàng Chiếu trông ra, tầm chiều ấy?', 'Would it be Ô Quan Chưởng? Seen from Hàng Chiếu, some time in the afternoon?']],
  9: ['ba', ['Hoa sữa phải tối mới thơm, nhỉ?', 'Milk flower only smells after dark, doesn’t it?'], ['Nghe bảo Quán Thánh lắm hoa sữa, có phải không cháu?', 'They say Quán Thánh is full of milk flower. Is that right?'], ['Quán Thánh, Thụy Khuê, Nguyễn Du, tối đến phố nào thơm nhất hả cháu?', 'Quán Thánh, Thụy Khuê, Nguyễn Du. Which one smells strongest after seven in the evening?']],
  10: ['ba', ['Đào với quất bày ra tận lòng đường, phố nào thế nhỉ?', 'Peach and kumquat trees out in the roadway. Which street would that be?'], ['Chợ hoa Tết họp ở Hàng Lược, năm nay có đông không cháu?', 'The Tết flower market on Hàng Lược. Is it busy this year?'], ['Đứng nửa trên Hàng Lược mà nhìn xuống phía Chả Cá, có phải không?', 'Would you be standing up Hàng Lược, looking down toward Chả Cá?']],
  1: ['ba', ['Trắng như gạo mà rụng đầy đường, hoa gì nhỉ?', 'White as rice and all over the road. What flower would that be?'], ['Hoa sưa nở có mươi hôm, nghe bảo Phan Đình Phùng nhiều, phải không cháu?', 'Sưa blossom lasts ten days or so. They say Phan Đình Phùng has plenty, is that right?'], ['Buổi sáng, trên Phan Đình Phùng, quãng giữa Hàng Bún với Hoè Nhai, có đúng không?', 'In the morning, on Phan Đình Phùng, between Hàng Bún and Hoè Nhai. Would that be it?']],
  2: ['ba', ['Tàu mà cắt ngang phố thì xe đứng đợi cả à cháu?', 'When a train cuts across a street, does everyone just stop and wait?'], ['Nghe bảo phố Trần Phú có chỗ tàu chạy ngang, phải không?', 'They say the train crosses Trần Phú street somewhere. Does it?'], ['Đứng bên Trần Phú, cách đường ray một quãng, đợi tàu qua thì bấm, nhỉ?', 'You’d stand on Trần Phú, a good way back from the rails, and press when the train goes by, wouldn’t you?']],
  3: ['ba', ['Ba giờ sáng thì chỗ nào còn đông được nhỉ?', 'Where would you still find a crowd at three in the morning?'], ['Chợ nào đêm mới họp, hoa quả đổ về hàng xe ấy cháu?', 'Which market only wakes up at night, with fruit coming in by the truckload?'], ['Có phải chợ Long Biên không? Sau mười một giờ đêm ấy?', 'Would it be Long Biên market? After eleven at night?']],
  4: ['ba', ['Phố nào mưa xuống mà nghe đinh cả tai nhỉ?', 'Which street is deafening when it rains?'], ['Phố toàn thợ gò, mái cũng bằng tôn, có phải không cháu?', 'A street of tinsmiths, with tin roofs to match. Isn’t there one?'], ['Hàng Thiếc, lúc mưa to ấy, có phải không?', 'Hàng Thiếc, in heavy rain. Would that be it?']],
  5: ['ba', ['Đường gì mà hai bên đều là hồ nhỉ?', 'What road has a lake on both sides?'], ['Nghe bảo đường Thanh Niên sáng sớm mát lắm, phải không cháu?', 'They say Thanh Niên road is lovely and cool at dawn. Is it?'], ['Đứng bên này đường Thanh Niên, trông sang cái tháp chùa Trấn Quốc, lúc vừa sáng, có đúng không?', 'From this side of Thanh Niên road, looking across at the Trấn Quốc stupa, just at first light. Is that right?']],
  6: ['ba', ['Tháp nào tắt đèn rồi mà vẫn bảo là còn đấy nhỉ?', 'Which tower would you swear was still there with the lights off?'], ['Đèn Hồ Gươm khuya mới tắt, mấy giờ hả cháu?', 'They turn the lake lights off late. What time would that be?'], ['Quá mười giờ đêm, cuối tuần thì mười một giờ, ra bờ hồ trông về Tháp Rùa, có phải không?', 'After ten at night, eleven at weekends, from the lake shore, looking at Turtle Tower. Is that it?']],
  11: ['quy', ['Cái đèn của bà ấy treo bằng ròng rọc đấy. Nhà có giếng đâu.', 'Her lamp hangs from a pulley, look. And there’s no well in the house.'], ['Ngồi đây ngẩng gãy cổ cũng không thấy hết. Phải ra xa mà nhìn.', 'You’ll break your neck looking from here. Go and see it from a distance.'], ['Ra đầu Hàng Bè phía Cầu Gỗ, quay lại nhìn cái ô vàng.', 'Walk up Hàng Bè toward Cầu Gỗ and look back at the yellow umbrella.']],
};
// Sổ tay: những chỗ còn hở, hiện theo thứ tự xảy ra
export const NOTES = [
  ['mo', 'Trong ảnh không có ai.', 'There is nobody in the photo.'], ['s7', 'Thợ ảnh nào lại đội nón? Ông Thắng không hỏi lại.', 'What photographer wears a conical hat? Ông Thắng didn’t wonder.'], ['s8', 'Người chụp bán hàng rong. Bán gì?', 'The photographer sold things in the street. What things?'],
  ['s9', 'Tấm đen vẫn được rửa, vẫn được ghi.', 'Even the black ones were printed, and captioned.'], ['ba2', 'Chữ của ông thợ ảnh. Lời của ai?', 'The photo man’s handwriting. Whose words?'], ['s10', 'Bán hoa ở Hàng Lược. Thế thì giao cho người bán hoa?', 'Sold flowers on Hàng Lược. So, deliver to the flower seller?'],
  ['thang3', 'Mua ròng rọc làm gì, nhà không có giếng?', 'Why buy a pulley for a house with no well?'], ['thang4', 'Người chụp mất rồi. Còn ai để giao?', 'The photographer is dead. Who is left to deliver to?'], ['ba5', 'Mình chưa nói tháng nào. Sao bà biết tháng Chạp?', 'I never said when. How did she know?'],
  ['lat', 'Người trong ảnh ở đó từ đầu. Bé bằng cái cúc áo.', 'The person in the photo was there all along. The size of a button.'], ['het', 'Đã giao.', 'Delivered.'],
];
// Bà hỏi về mười sáu khoảnh khắc (sổ Khoảnh khắc): trước cú lật thì toàn câu hỏi
export const ASK = {
  thap_rua_suong: ['Sáng có sương thì tháp ngoài hồ có còn thấy không cháu?', 'On a misty morning, can you still see the tower in the lake?'], the_huc_den: ['Cầu Thê Húc lúc vừa tắt nắng thì còn đỏ không nhỉ?', 'Is Thê Húc still red just after sunset?'],
  tau_qua_pho: ['Tàu chạy sát nhà thế, người ta dọn ghế có kịp không cháu?', 'With the train that close to the houses, do they get the stools in on time?'], long_bien_hoang_hon: ['Cầu Long Biên buổi chiều có đông người đứng không cháu?', 'Do many people stop on Long Biên bridge in the evening?'],
  ao_mua: ['Áo mưa bây giờ có những màu gì hả cháu?', 'What colours do ponchos come in these days?'], o_trong_mua: ['Đi ô thì có ai đi nhanh được không nhỉ?', 'Can anyone hurry under an umbrella, do you think?'], tru_mua: ['Trú nhờ hiên nhà người ta, họ có đuổi không cháu?', 'If you shelter under someone’s awning, do they shoo you off?'],
  vung_nuoc: ['Mưa tạnh rồi, đèn soi xuống đường có rõ không nhỉ?', 'After the rain, can you see the lights in the road?'], tra_da: ['Quán khác người ta ngồi có vui không cháu?', 'The other stalls. Are they good company?'], cat_toc: ['Cắt tóc ngoài vỉa hè, tóc bay đi đâu hết nhỉ?', 'When they cut hair on the pavement, where does the hair go?'],
  ganh_hang: ['Dạo này còn mấy người gánh hàng hả cháu?', 'Are there still many with shoulder poles?'], ta_hien_dem: ['Tạ Hiện khuya rồi, người ta nói gì mà lắm thế nhỉ?', 'Tạ Hiện, that late at night. What do they find to talk about?'], nang_qua_ngo: ['Ngõ bé thì nắng có lọt vào được không cháu?', 'Does the sun ever get into the small alleys?'],
  tran_quoc_chieu: ['Tháp Trấn Quốc soi xuống nước thì thành mấy cái tháp?', 'With its reflection, how many towers does Trấn Quốc have?'], nha_tho_dem: ['Nhà thờ Lớn tối có thắp đèn không cháu?', 'Do they light the cathedral at night?'], hang_cay_sang: ['Hàng cây Phan Đình Phùng, sáng ra có râm hết đường không nhỉ?', 'The trees on Phan Đình Phùng. Do they shade the whole road in the morning?'],
};
// Chuyện vặt ở quán của bà: [điều kiện (S, c), vi, en]
export const CHAT = [
  [(S) => S.ch < 6 && S.ch > 0, 'Phố này đông thế, họ đi đâu cả hả cháu?', 'All these people. Where are they all going?'], [(S) => S.ch < 6, 'Điện thoại nó chụp đẹp quá, bà không tin.', 'Phones make everything too pretty. I don’t trust them.'],
  [(S, c) => c.nom > 0.5, 'Nồm thế này, lau xong lại ướt. Thôi kệ.', 'You wipe it down and it’s wet again. Leave it.'], [(S, c) => c.cold > 0.6, 'Rét thì uống trà nóng, đừng có đòi đá.', 'In this cold you drink it hot. Don’t ask for ice.'], [(S, c) => c.rain > 0.2, 'Ngồi dịch vào đây, chỗ ấy dột đấy.', 'Shift in a bit, it drips there.'],
  [(S) => S.ch >= 6, 'Hôm nọ bà ra cầu, gió bay cả cốc. Bà thấy rồi, đúng là gió.', 'I went out to the bridge the other day and the wind took my cup. I’ve seen it now. It is windy.'], [(S) => S.ch >= 6, 'Thê Húc bà ra rồi. Đỏ kiểu khác.', 'I’ve been to Thê Húc now. It’s a different sort of red.'],
  [(S) => S.ch >= 6, 'Ảnh các năm trước còn cả hộp trên gác. Hôm nào rảnh bà thả giỏ xuống.', 'There’s a whole box from the other years upstairs. Some day I’ll let the basket down.'], [(S) => S.ch >= 6 && S.b === 'quan', 'Hôm qua có người hỏi mua tấm của cháu đấy. Bà không bán.', 'Someone wanted to buy your photo yesterday. It’s not for sale.'],
];
// Quen mặt dần: áp cho mọi quán nước (số lần đã ngồi → câu chào)
export const GREET = { 1: ['Uống gì cháu?', 'What’ll it be?'], 2: ['Trà đá nhá?', 'Iced tea?'], 3: ['Vẫn thế nhá.', 'The usual.'], 5: ['Ngồi đi, bà rót rồi đấy.', 'Sit, I’ve already poured it.'], away: ['Dạo này đi đâu mà mất mặt thế?', 'Where have you been hiding?'], free: ['Thôi, hôm khác trả bà cũng được.', 'Never mind, pay me another day.'] };
export const at = (p, l) => p[l === 'en' ? 1 : 0];
