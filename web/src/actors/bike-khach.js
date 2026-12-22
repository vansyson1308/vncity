// Người ngồi sau. Nghe bằng cái lưng, cái mông và cái tai: phanh chúi người, ổ gà nảy lên, mưa tạt, kẹt xe, còi inh ỏi. Chịu được thì im,
// quá ngưỡng thì nói một câu, và câu nào cũng đúng cái vừa xảy ra. Xuống xe thì nhớ mình đi thế nào, lần sau gặp lại còn nhắc.
// Hàm thuần số và chữ, không three.js: tools/ride_check.mjs chạy trong Node. Ngưỡng: nhận ra từ 0,15 g, thành lời từ khoảng 0,3 tới 0,45 g tuỳ kiểu (ước lượng, chưa thử với người thật).

// khách quen của Minh, cùng thứ tự với NAMES trong game/fares.js: [tự xưng, gọi Minh, đã đứng tuổi]
export const XUNG = [['chị', 'em', 0], ['anh', 'em', 0], ['bác', 'cháu', 1], ['em', 'anh', 0], ['cô', 'cháu', 1], ['chú', 'cháu', 1], ['bà', 'cháu', 1], ['anh', 'em', 0], ['chị', 'em', 0], ['mình', 'bạn', 0]];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function noi(line, k) { const [me, you] = XUNG[k] || XUNG[0]; return [cap(line[0].replace(/\{me\}/g, me).replace(/\{you\}/g, you).replace(/\{Me\}/g, cap(me)).replace(/\{You\}/g, cap(you))), line[1]]; }

export const CAU = {
  phanh: [['{you} phanh gấp thế, {me} suýt cộc đầu vào mũ của {you}.', 'That was a hard stop. My nose nearly met your helmet.'], ['Từ từ thôi {you} ơi, {me} có phải túi rau đâu mà dồn hết lên trước.', 'Easy on the brake. I am not a bag of greens.'], ['Phanh sớm lên một tí {you} nhé, {me} chúi cả người.', 'Brake a little earlier next time, I tipped right over.']],
  phanh_nguoi: [['May mà {you} phanh kịp. Người ta sang đường cứ tỉnh bơ.', 'Good thing you stopped in time. They cross without even looking.'], ['Phanh thế là phải, họ ra bất ngờ quá.', 'You had to brake there, they came out of nowhere.']],
  phanh_xe: [['Xe trước dừng đột ngột quá. Cách xa nó ra một tí {you} nhé.', 'The one in front stopped dead. Leave a bit more room, will you?'], ['Ái chà, sát đuôi xe người ta rồi. Giãn ra tí {you}.', 'Whoa, close behind that one. Hang back a little.']],
  vot: [['Ấy ấy, vọt ga thế này {me} rơi mất dép.', 'Hey, hey, take off like that and I lose a sandal.'], ['Có ai đuổi đâu {you} ơi.', 'Nobody is chasing us, you know.'], ['Vặn ga nhẹ thôi {you}, {me} ngả cả ra sau rồi.', 'Gently on the throttle, I am leaning off the back here.']],
  cua: [['Cua gắt thế, {me} tưởng đang đi xem xiếc.', 'Sharp turn. I did not buy a circus ticket.'], ['Vào cua nhẹ tay thôi {you}, đầu gối {me} sắp quét đường rồi.', 'Softer in the corners, my knee is about to sweep the road.'], ['Nghiêng vừa thôi {you} ơi, {me} ngồi sau không có tay lái đâu.', 'Lean a bit less, there are no handlebars back here.']],
  truot_nhua: [['Đường ướt, bánh trượt một cái {me} hết cả hồn. Chậm lại {you} nhé.', 'Wet road, that slide scared me. Slow down a little.'], ['Trượt đấy {you} ơi. Trời này thì cứ đi như rùa cho lành.', 'We slid there. In this weather a turtle has the right idea.']],
  truot_kho: [['Bánh lết một vệt rồi kìa. Bóp phanh từ từ thôi {you}.', 'You left a skid mark back there. Squeeze the brake, do not grab it.']],
  truot_son: [['Vạch sơn ướt trơn như mỡ, {you} tránh nó ra một tí.', 'Wet road paint is slick as lard. Steer around it.']],
  truot_thep: [['Trượt trên nắp cống đấy. Sắt ướt trơn lắm, đừng phanh lên nó {you} nhé.', 'That was the manhole lid. Wet iron is slippery, do not brake on it.']],
  truot_la: [['Lá rụng đẹp thì đẹp, mà trơn quá {you} ơi.', 'Pretty leaves, but slippery ones.']],
  truot_da: [['Đá lát ướt trơn thật, {me} phải bám chặt {you} đây này.', 'Wet paving stones. I am holding on tight back here.']],
  oga: [['Ổ gà to thế mà {you} không thấy à? {Me} nảy cả người lên.', 'How did you miss a pothole that size? I left the seat.'], ['Ối, cái lưng {me}. Lần sau tránh ổ gà ra {you} nhé.', 'Oh, my back. Go around the next pothole, please.'], ['Ổ gà phố này {me} thuộc gần hết, còn sót đúng cái vừa rồi.', 'I know nearly every pothole around here. That one was new to me.']],
  cong: [['Cái nắp cống thấp hơn mặt đường, đi qua là nảy. {You} lách sang bên một tí.', 'That manhole sits lower than the road. Swing around it next time.'], ['Nắp cống đấy {you}. {Me} ngồi sau nhắm mắt cũng biết.', 'Manhole. I could tell with my eyes shut.']],
  em_oga: [['Có cái ổ gà mà {you} rón rén đi qua, {me} chẳng thấy gì.', 'You crept over that pothole so gently I hardly felt it.']],
  bo: [['Leo cả lên vỉa hè à {you}? Ngồi sau nảy lắm đấy.', 'Up on the pavement now? It is bouncy back here.']],
  via: [['Mình đang đi trên vỉa hè đấy. Xuống đường đi {you}, không các bà mắng cho.', 'We are on the pavement. Get back on the road before the grannies tell us off.']],
  va: [['Ối! Va rồi. {You} có sao không?', 'Ouch! We hit something. Are you all right?'], ['Đâm rồi {you} ơi. Bình tĩnh, thở cái đã.', 'We bumped it. Calm down, take a breath.']],
  va_xe: [['Quệt vào xe người ta rồi. {You} ngoái lại xin lỗi một câu đi.', 'You brushed their bike. Turn round and say sorry.']],
  mua: [['Mưa rồi {you} ơi. {Me} nép vào lưng {you} là được, cứ đi chậm thôi.', 'It is raining. I will hide behind your back, just take it slow.'], ['Mưa đấy. Đi từ từ, ướt thì về phơi, ngã thì phiền.', 'Rain. Take it easy, wet clothes dry on their own.']],
  tanh: [['Tạnh rồi kìa. Đường còn ướt đấy, {you} cứ từ từ.', 'It stopped. The road is still wet though, no hurry.']],
  vung: [['Vũng nước đấy! Ướt hết ống quần {me} rồi.', 'That was a puddle! My trouser legs are soaked.'], ['{you} rửa xe thì để {me} xuống đã.', 'If you are washing the bike, let me off first.']],
  ket: [['Tắc cứng rồi. Thôi cứ từ từ, {me} ngồi ngắm phố cũng được.', 'Jammed solid. Never mind, I will look at the street.'], ['Đông thế này đi bộ khéo còn nhanh hơn {you} nhỉ.', 'Walking might be quicker, do you not think?']],
  coi_minh: [['{you} bấm còi ít thôi, người ta cũng có bay lên được đâu.', 'Easy on the horn. They cannot fly either.'], ['Còi nữa là {me} điếc trước cả người ta đấy.', 'One more honk and I go deaf before they do.']],
  coi_pho: [['Còi đâu mà lắm thế, inh cả tai.', 'So many horns. My ears are ringing.']],
  nhanh: [['Nhanh thế {you}, gió bay hết cả tóc {me}.', 'Fast, are we? The wind has taken my hair.'], ['{Me} không vội đâu, đi chậm còn ngắm phố.', 'I am in no hurry. Slower, so I can see the street.']],
  em: [['{you} đi êm thật, {me} suýt ngủ gật.', 'You ride so smoothly I almost dozed off.'], ['Ngồi xe {you} dễ chịu nhỉ, chẳng thấy xóc gì.', 'Nice and steady. I hardly feel the road.']],
};
// chuyện để nhắc lại lúc xuống xe và lần sau gặp: theo cái nhớ nhất trong cuốc
const NHO = {
  phanh: ['mấy cú phanh', 'the hard braking'], vot: ['cú vọt ga', 'that launch'], cua: ['mấy khúc cua', 'the corners'], truot: ['cú trượt bánh', 'that slide'], oga: ['cái ổ gà', 'that pothole'], cong: ['cái nắp cống', 'the manhole'], bo: ['đoạn leo vỉa hè', 'the pavement'],
  va: ['cú va', 'the bump'], va_xe: ['cú quệt xe', 'the scrape'], vung: ['cái vũng nước', 'the puddle'], coi_minh: ['tiếng còi', 'the honking'], nhanh: ['cái đoạn phóng nhanh', 'the speeding'], via: ['đoạn đi trên vỉa hè', 'riding on the pavement'],
};
const goc = (k) => (k.startsWith('truot') ? 'truot' : k.startsWith('phanh') ? 'phanh' : k);

// Vì sao người ta đi: theo nơi đến, theo giờ. h0..h1 là khung giờ nói câu ấy; gia: 1 chỉ người đứng tuổi, 0 chỉ người trẻ.
export const VIEC = {
  ga: [{ l: ['Em gái {me} đi tàu về, {me} ra đón. Tàu thì chưa chắc đúng giờ, {me} thì phải đúng.', 'My sister is coming in by train. The train may be late, I may not.'] }],
  cholb: [{ h: [20, 29], l: ['{Me} ra lấy hoa quả về bán. Chợ này khuya mới vào hàng.', 'I am buying fruit to sell. This market only wakes up late.'] }, { l: ['{Me} ra lấy ít hoa quả, mua cả thùng cho rẻ rồi chia với hàng xóm.', 'Getting fruit by the crate, then splitting it with the neighbours.'] }],
  chodx: [{ h: [6, 18], l: ['{Me} đi mua vải may rèm. Đo cửa rồi mà để quên tờ giấy ở nhà.', 'Buying curtain fabric. I measured the window, then left the note at home.'] }],
  hoguom: [{ h: [4.5, 8], l: ['{Me} ra hồ tập thể dục. Đi xe ra để tập đi bộ, nghe cũng buồn cười.', 'Off to exercise by the lake. Taking a bike to go for a walk, I know.'] }, { l: ['{Me} hẹn người ta đi một vòng hồ. Hẹn ở gốc cây, mà hồ thì bao nhiêu cây.', 'Meeting someone for a lap of the lake, by the tree. There are rather a lot of trees.'] }],
  chua: [{ l: ['{Me} đi thắp nén hương. Hứa từ đầu tháng mà giờ mới đi.', 'I am going to light some incense. I promised at the start of the month.'] }],
  nhathat: [{ h: [17, 21], l: ['{Me} có vé xem hát tối nay. Là lượt cả buổi chiều đấy, đi êm cho {me} nhờ.', 'I have a theatre ticket tonight. I ironed this all afternoon, so ride gently.'] }],
  baotang: [{ gia: 1, h: [7, 17], l: ['{Me} đi xem bảo tàng. Mấy thứ hồi trẻ nhà {me} dùng, giờ người ta để trong tủ kính.', 'Off to the museum. Things we used when I was young are behind glass now.'] }, { gia: 0, h: [7, 17], l: ['{Me} đi bảo tàng về viết bài. Nộp sáng mai.', 'I have to see the museum and write it up. It is due tomorrow morning.'] }],
  sach: [{ h: [7, 21], l: ['{Me} đi tìm quyển sách cũ. Hỏi ba hiệu rồi, hiệu nào cũng chỉ sang hiệu khác.', 'Looking for an old book. Three shops so far, each sent me to the next.'] }],
  hangma: [{ h: [7, 22], l: ['{Me} đi mua đèn lồng cho bọn trẻ trong ngõ. Đứa nào cũng đòi màu đỏ.', 'Buying lanterns for the kids in our lane. Every one of them wants red.'] }],
  tau: [{ l: ['Bạn {me} ở xa đến, cứ đòi xem tàu chạy sát nhà. {Me} thì nghe tàu cả đời rồi.', 'A friend in town wants to see the train squeeze past the houses. I have heard it all my life.'] }],
  cau: [{ l: ['{Me} ra cầu hóng gió. Ngồi nhà mãi, cái ghế nó lõm theo người rồi.', 'I want some air on the bridge. My chair at home has taken my shape.'] }],
  food: [{ h: [5, 10.5], l: ['{Me} chưa ăn sáng. Đi quá tí nữa là {me} ăn cả quai mũ.', 'I have not had breakfast. Much further and I will eat the helmet strap.'] }, { l: ['{Me} hẹn đứa bạn đi ăn. Lần nào nó cũng đến trước rồi bảo là vừa mới tới.', 'Lunch with a friend. They always get there first and say they only just arrived.'], h: [10.5, 14] }, { l: ['Cả tuần {me} nghĩ mỗi món này. Hôm nay phải đi cho bằng được.', 'I have been thinking about this dish all week. Today is the day.'] }],
  khac: [{ l: ['{Me} có hẹn. Chỗ thì nhớ, giờ thì phải hỏi lại.', 'I am meeting someone. I remember where, I have to ask again when.'] }, { l: ['{Me} đi qua chỗ ấy bao nhiêu lần mà chưa vào bao giờ. Hôm nay rảnh thì đi.', 'I have passed that place a hundred times and never gone in. Today I am free.'] }],
};
const NOI = { ga_long_bien: 'ga', ga_ha_noi: 'ga', cho_long_bien: 'cholb', cho_dong_xuan: 'chodx', ho_hoan_kiem: 'hoguom', thap_rua: 'hoguom', cau_the_huc: 'hoguom', ho_truc_bach: 'hoguom', den_ngoc_son: 'chua', den_bach_ma: 'chua', den_quan_thanh: 'chua', chua_tran_quoc: 'chua', chua_mot_cot: 'chua', nha_hat_lon: 'nhathat', bao_tang_lich_su_quoc_gia: 'baotang', bao_tang_my_thuat: 'baotang', pho_sach_dinh_le: 'sach', pho_hang_ma: 'hangma', pho_duong_tau: 'tau', cau_long_bien: 'cau', cau_chuong_duong: 'cau' };
export function lyDo(place, k, h, n = 0) { const L = VIEC[NOI[place.id] || (place.kind === 'food' ? 'food' : 'khac')], gia = XUNG[k][2], ok = (o) => (o.gia === undefined || o.gia === gia) && (!o.h || (h >= o.h[0] && h < o.h[1]) || (h + 24 >= o.h[0] && h + 24 < o.h[1])); let q = L.filter(ok); if (!q.length) q = VIEC.khac; const gio = q.filter((o) => o.h); if (gio.length) q = gio; return q[n % q.length].l; }

// ----- cảm nhận -----
const NGUONG = { phanh: 0.42, vot: 0.183, cua: 0.44, xoc: 0.75 }; // g; vot thấp vì xe số chở hai người mở hết ga cũng chỉ được chừng ấy
const NANG = { phanh: 0.05, phanh_nguoi: 0.01, phanh_xe: 0.025, vot: 0.035, cua: 0.045, truot: 0.09, oga: 0.05, cong: 0.025, bo: 0.02, via: 0.03, va: 0, va_xe: 0, vung: 0.04, coi_minh: 0.03, nhanh: 0.03 };
const HON = { va: 9, va_xe: 8, truot: 7, phanh: 6, oga: 5, vung: 5, cua: 4, cong: 3, vot: 3, bo: 3, mua: 3, via: 2, nhanh: 2, coi_minh: 2, ket: 1, tanh: 1, coi_pho: 1, em_oga: 1, em: 0 };
export class Khach {
  constructor(k = 0, rnd = Math.random) { this.k = k; this.rnd = rnd; this.t = 0; this.log = []; this.n = {}; this.last = {}; this.used = {}; this.quiet = 3.5; this.ax = 0; this.al = 0; this.wait = null; this.jam = 0; this.up = 0; this.calm = 0; this.side = 0; this.wetT = 0; this.rainy = null; this.horn = []; this.others = []; this.jolt = 0; this.worst = null; }
  // một chuyện vừa xảy ra; w: nặng nhẹ so với ngưỡng (1 là vừa chạm ngưỡng). Trả về độ êm mất đi.
  hit(kind, w = 1, info = null) {
    const g = goc(kind); if (this.t - (this.last[g] ?? -9) < 1.2) return 0; this.last[g] = this.t; this.n[g] = (this.n[g] || 0) + 1; const good = g === 'em' || g === 'em_oga' || g === 'mua' || g === 'tanh' || g === 'ket' || g === 'coi_pho', lose = (NANG[kind] ?? NANG[g] ?? 0) * Math.min(2, w);
    if (!good) { if (kind !== 'phanh_nguoi') { this.jolt += Math.min(2, w); this.calm = 0; } const s = (HON[g] || 0) + Math.min(2, w); if (kind !== 'phanh_nguoi' && NHO[g] && (!this.worst || s > this.worst.s)) this.worst = { g, s, t: this.t }; }
    const e = { t: +this.t.toFixed(2), k: kind, w: +w.toFixed(2), info, said: null }; this.log.push(e); if (this.log.length > 60) this.log.shift();
    const pri = HON[g] ?? 1; if (!this.wait || pri >= this.wait.pri) this.wait = { e, kind, pri, t: this.t + (g === 'va' ? 0.5 : 0.35) }; return lose;
  }
  // x: { ax, al: gia tốc dọc, ngang đang chịu (m/s²) · v · rain · roof · side: đang trên vỉa hè · ahead: 'nguoi' | 'xe' | null thứ ngay trước mũi xe · jam: số xe sát quanh }
  // Trả về { lose, line, kind } · line là câu vừa bật ra hoặc null
  feel(dt, x) {
    this.t += dt; const G = 9.81, f = 1 - Math.exp(-dt * 7); this.ax += (x.ax / G - this.ax) * f; this.al += (Math.abs(x.al) / G - this.al) * f; let lose = 0; this.calm += dt;
    if (this.ax < -NGUONG.phanh) lose += this.hit(x.ahead === 'nguoi' ? 'phanh_nguoi' : x.ahead === 'xe' ? 'phanh_xe' : 'phanh', -this.ax / NGUONG.phanh); else if (this.ax > NGUONG.vot && x.v > 1.5) lose += this.hit('vot', this.ax / NGUONG.vot);
    if (this.al > NGUONG.cua) lose += this.hit('cua', this.al / NGUONG.cua);
    this.up = x.v > 12.8 ? this.up + dt : 0; if (this.up > 3) { this.up = -30; lose += this.hit('nhanh', 1); }
    this.side = x.side && x.v > 1.5 ? this.side + dt : Math.max(0, this.side - dt * 2); if (this.side > 2.5) { this.side = -25; lose += this.hit('via', 1); }
    this.jam = x.v < 1.2 && x.jam >= 3 ? this.jam + dt : Math.max(0, this.jam - dt * 3); if (this.jam > 7) { this.jam = -60; this.hit('ket', 1); }
    // mưa: lúc lên xe đã mưa thì thôi, đang đi mà mưa đổ xuống (và không ở dưới mái) mới giật mình
    const r = x.rain > 0.12; if (this.rainy === null) this.rainy = r; if (r && !x.roof) this.wetT += dt; if (r !== this.rainy) { this.turn = (this.turn || 0) + dt; if (this.turn > (r ? 1.5 : 5) && !(r && x.roof)) { this.rainy = r; this.turn = 0; this.hit(r ? 'mua' : 'tanh', 1); } } else this.turn = 0;
    while (this.horn.length && this.t - this.horn[0] > 9) this.horn.shift(); while (this.others.length && this.t - this.others[0] > 9) this.others.shift(); if (this.horn.length >= 4) { this.horn.length = 0; lose += this.hit('coi_minh', 1); } if (this.others.length >= 6) { this.others.length = 0; this.hit('coi_pho', 1); }
    if (this.calm > 40 && this.t > 40 && x.v > 3 && !this.n.em) this.hit('em', 1);
    this.quiet -= dt; const w = this.wait; if (!w || this.t < w.t) return { lose, line: null }; if (this.quiet > 0 && (w.kind === 'mua' || w.kind === 'tanh') && this.t < w.t + 10) return { lose, line: null }; this.wait = null; // trời mưa thì lát nữa nói vẫn đúng, không như cú xóc
    const g = goc(w.kind), het = this.used[w.kind] !== undefined && (this[`_c${w.kind}`] || 0) >= (CAU[w.kind] || CAU[g] || []).length, again = this.t - (this[`_${g}`] ?? -999) < (w.pri >= 8 ? 12 : 28) * (this[`_n${g}`] || 1); // chuyện nào nói rồi thì lần sau thưa hơn, khỏi thành cái máy
    if ((this.quiet > 0 && w.pri < 7) || again || het) return { lose, line: null };
    const L = CAU[w.kind] || CAU[g]; if (!L) return { lose, line: null }; let u = this.used[w.kind]; if (u === undefined) u = Math.floor(this.rnd() * L.length); this.used[w.kind] = u + 1; this[`_c${w.kind}`] = (this[`_c${w.kind}`] || 0) + 1; this[`_${g}`] = this.t; this[`_n${g}`] = (this[`_n${g}`] || 0) + 2; this.quiet = 7; w.e.said = w.kind; return { lose, line: noi(L[u % L.length], this.k), kind: w.kind };
  }
  // Tiền thưởng theo cách đi thật: mỗi cú xóc, cú phanh trừ đi một ít; đội mưa mà vẫn êm thì thêm.
  tip(stars) { const s = stars >= 5 ? Math.max(0.12, 0.33 - 0.03 * this.jolt) : stars === 4 ? Math.max(0.05, 0.14 - 0.01 * this.jolt) : 0; return s ? s + (this.wetT > 20 ? 0.05 : 0) : 0; }
  // câu lúc xuống xe: khen thì khen đúng cái đã làm được, chê thì chê đúng cái đáng nhớ nhất
  bye(stars) {
    const w = this.worst && NHO[this.worst.g]; let l;
    if (stars >= 5) l = this.wetT > 20 && !(this.worst && HON[this.worst.g] >= 7) ? ['Mưa thế mà {you} đi vẫn êm. {Me} gửi thêm tí, mua cốc trà nóng.', 'Smooth ride, even in that rain. A little extra, get yourself a hot tea.'] : this.n.em_oga ? ['Ổ gà cũng tránh, cua cũng nhẹ. Lần sau {me} lại gọi {you}.', 'You eased over the potholes and round the corners. I will ask for you again.'] : w ? [`Trừ ${w[0]} ra thì êm. Cảm ơn {you} nhé.`, `Apart from ${w[1]}, a smooth ride. Thank you.`] : ['Êm từ đầu đến cuối. {Me} chưa kịp mỏi lưng đã tới rồi.', 'Smooth from start to finish. We arrived before my back could complain.'];
    else if (stars === 4) l = w ? [`Đi được đấy. Có ${w[0]} là {me} hơi giật mình.`, `Good enough. Only ${w[1]} made me jump.`] : ['Đi được đấy, cảm ơn {you}.', 'Good ride, thank you.'];
    else l = w ? [stars === 3 ? `Tới nơi là được. Nhưng ${w[0]} thì {me} còn nhớ lâu.` : `May mà tới nơi. ${cap(w[0])} vừa rồi làm {me} run cả tay, {you} đi cẩn thận nhé.`, stars === 3 ? `We got here. I will remember ${w[1]} for a while, though.` : `We made it, just. After ${w[1]} my hands are still shaking. Ride carefully.`] : ['Hơi xóc, nhưng tới nơi là được.', 'A bit bumpy, but we made it.'];
    return noi(l, this.k);
  }
  static line(l, k) { return noi(l, k); }
  // lần sau gặp lại: r = { n: số cuốc, s: sao lần trước, w: cái nhớ nhất, d: ngày }
  static again(r, k) { const w = r.w && NHO[r.w]; return noi(r.s >= 5 ? ['Lại gặp {you} à. Lần trước {you} đi êm, {me} vẫn nhớ đấy.', 'You again. You rode smoothly last time, I have not forgotten.'] : r.s <= 3 && w ? [`Lại {you} à. Lần này mình bỏ qua ${w[0]} nhé.`, `You again. Let us skip ${w[1]} this time, shall we?`] : ['Ơ, {you} đây à. Quen xe rồi, {me} lên luôn nhé.', 'Oh, it is you. I know this bike, so up I get.'], k); }
}
