// Lời của chủ quán và khách quen. Mỗi câu là cặp [vi, en]; {b} là tiếng chủ quán tự xưng, {c} là tiếng gọi Minh, {mon} món, {tien} số tiền, {ai} người được nhắc tới. {B}, {C} là bản viết hoa.
import { hash } from '../core/util.js';

export const L = {
  moi_trada: [['Ngồi đi {c}. Uống gì nào?', 'Have a seat. What’ll it be?'], ['Ngồi đây cho mát {c}. Uống gì?', 'Sit here, it’s cooler. What’ll you have?']], moi_cuoi: [['Còn đúng ghế này thôi, ngồi đi {c}. Uống gì nào?', 'Just this one stool left, sit. What’ll it be?']],
  moi_an: [['Ngồi {c} ơi, còn chỗ đây. Ăn gì {b} làm?', 'Sit down, there’s room. What can I make you?'], ['Ăn gì gọi luôn đi {c}, {b} làm cho nóng.', 'Order away, I’ll do it hot.']],
  moi_caphe: [['Ngồi đi {c}. Uống gì để {b} pha?', 'Take a seat. What shall I make you?']],
  moi_bia: [['Ngồi đi {c}. Mấy cốc đây?', 'Sit down. How many glasses?']],
  moi_taphoa: [['Mua gì {c}?', 'What are you after?']], moi_vai: [['Cứ xem thoải mái nhé, không mua cũng không sao.', 'Have a good look. No need to buy.']], moi_long: [['Đèn {b} làm đấy, xem đi {c}.', 'I make these myself. Have a look.']], moi_hang: [['Xem đi {c}, mua làm quà thì mấy cái này nhẹ.', 'Have a look. These travel light, if it’s a present.']],
  moi_suaxe: [['Xe làm sao thế {c}?', 'What’s up with the bike?']], moi_cattoc: [['Ngồi ghế đi {c}. Cắt gọn hay chỉ tỉa thôi?', 'Take the chair. Proper cut or just a trim?']],
  ke_ghe: [['Hết ghế rồi, để {b} kê thêm cái nữa. Uống gì {c}?', 'No stools left, let me fetch another. What’ll it be?']],
  lai: [['Lại {c} đấy à. Ngồi đi.', 'You again. Sit down.'], ['À, {c} hôm nọ. Ngồi đi, hôm nay dùng gì?', 'Ah, you from the other day. Sit. What’ll it be today?']],
  quen: [['Vẫn {mon} hả {c}?', '{Mon} again, is it?'], ['{Mon} như mọi hôm chứ {c}?', 'The usual {mon}?']],
  quen_moi: [['Vẫn {mon} hả {c}? Hôm nọ giúp {b}, cốc này {b} mời.', '{Mon} again, is it? You helped me out, so it’s on me.']],
  lau: [['Mấy hôm không thấy {c}. Vẫn {mon} chứ?', 'Haven’t seen you in days. Still {mon}?']],
  uot: [['Ướt hết rồi kìa. Ngồi sát vào trong này {c}.', 'You’re soaked. Come in under here.']],
  toc: [['Mới cắt tóc à? Trông sáng sủa hẳn.', 'New haircut? You look sharp.']],
  mang: [['Hết chỗ mất rồi. {C} cầm đi nhé?', 'No seats left. Take it with you?']],
  ngoi: [['Ngồi đi, uống gì để {b} làm.', 'Do sit. Tell me what you want.']],
  het_da: [['Hết đá từ nãy rồi {c} ạ, trời này bao nhiêu đá cho đủ. Uống tạm cốc trà nóng nhé?', 'Ice ran out a while ago. Never enough in this heat. Hot tea instead?']],
  het_bom: [['Hết bom mất rồi, mai {c} ra sớm nhé.', 'The keg’s dry. Come earlier tomorrow.']],
  het: [['Hết {mon} rồi {c} ơi. Gọi món khác nhé.', 'We’re out of {mon}. Something else?']],
  da_ve: [['Đá về rồi đây. Làm lại cốc không {c}?', 'Ice is here. Another glass?']],
  rot: [['Ừ, {b} rót ngay.', 'Right, pouring it now.'], ['Có ngay.', 'Coming up.']], lam: [['Đợi {b} tí, có ngay đây.', 'One moment, coming up.'], ['Ừ, ngồi đợi {b} một lát.', 'Sure, give me a minute.']],
  ban: [['Đợi {b} tí nhé, đang dở tay cho khách kia.', 'Bear with me, I’m serving someone.']],
  dua: [['Của {c} đây.', 'Here you go.'], ['Đây {c}, cầm cẩn thận.', 'Here, mind your hands.']],
  tinh: [['Của {c} {tien}.', 'That’s {tien}.'], ['{Tien} {c} nhé.', '{Tien}, please.']], tinh0: [['Thôi, hôm nay {b} mời.', 'No, it’s on me today.']],
  thieu: [['Thôi cứ uống đi, hôm khác trả {b} cũng được.', 'Never mind, drink up. Pay me another day.']],
  no: [['Hôm nọ {c} đi vội, còn {tien} chưa trả {b} đấy nhé.', 'You left in a hurry the other day. You still owe me {tien}.']], tra_no: [['Ừ, {b} nhận nhé. {B} cũng chẳng nhớ đâu.', 'Thanks. I’d half forgotten.']],
  bot: [['Người quen, {b} bớt cho.', 'You’re a regular, so a little off.']], moi_lai: [['Hôm nọ {c} giúp {b}, cốc này {b} mời.', 'You helped me out, so this one’s on me.']],
  thua: [['Ơ, {b} đưa thừa à? Mắt mũi dạo này. Cảm ơn {c} nhé.', 'I gave you too much? My eyes these days. Thank you.']],
  dong: [['{B} dọn hàng đây {c} ạ. Mai lại ra nhé.', 'I’m packing up now. Come back tomorrow.']], dong_mua: [['Mưa to quá, {b} dọn đây. {C} tìm chỗ trú đi.', 'It’s pouring, I’m packing up. Go find some shelter.']],
  xe: [['Uống rồi thì để xe đấy, đi bộ cho lành.', 'You’ve had a drink. Leave the bike and walk.']],
  khong_xe: [['Xe {c} đâu? Dắt lại đây {b} xem.', 'Where’s the bike? Wheel it over.']],
  xong_bom: [['Xong rồi, căng rồi đấy. Đi êm hơn hẳn.', 'Done, nice and firm. It’ll ride smoother.']], xong_va: [['Có cái đinh bé tí đây này. Vá xong rồi.', 'Tiny little nail, look. All patched.']], xong_rua: [['Sạch bong rồi nhé. Tránh mấy vũng nước ra.', 'Spotless. Mind the puddles.']], xong_cat: [['Xong. Soi gương xem được chưa {c}.', 'Done. Check the mirror, how’s that?']],
  ban_o: [['Cầm lấy, bật thử xem. Mưa này còn lâu mới tạnh.', 'Here, try it. This rain’s not stopping soon.'], ['Ô này nan chắc, dùng được lâu.', 'Good strong ribs on this one.']], ban_do: [['Của {c} đây.', 'Here you are.'], ['Cảm ơn {c} nhé.', 'Thank you.']],
  bieu: [['Cho {b} à? Bày vẽ. Cảm ơn {c} nhé, {b} thích lắm.', 'For me? You shouldn’t have. Thank you, I love it.']],
  // việc nhờ
  nho_da: [['Hết sạch đá mà khách còn đông. {C} chạy sang {ai} đằng kia xin hộ {b} ít đá được không?', 'I’m out of ice and still busy. Could you run over to the {ai} and ask for some?']],
  nho_trong: [['{C} trông hộ {b} cái hàng một tí nhé, {b} chạy vào lấy phích nước.', 'Watch the stall a minute, would you? I need to fetch a flask.']],
  nho_giao: [['Nhà {ai} gọi suất {mon} mà {b} không dứt ra được. {C} mang hộ nhé, gần đây thôi.', '{ai} down the way ordered {mon} and I can’t leave. Could you take it over? It’s close.']],
  cho_da: [['Bên ấy lại hết đá à? Đây, xách về nhanh kẻo chảy.', 'They’re out again? Here, hurry before it melts.']], khong_da: [['Bên này cũng hết sạch rồi {c} ạ.', 'We’re clean out here too.']],
  xong_da: [['Còn nguyên cả xô, may quá. Cốc này {b} mời.', 'Hardly melted, lucky me. This glass is on me.']], chay_da: [['Chảy mất nửa rồi, thôi cũng được mấy cốc. Cảm ơn {c}.', 'Half melted, but that’s still a few glasses. Thank you.']],
  xong_trong: [['Có ai hỏi gì không? Ừ, cảm ơn {c}. Uống thêm cốc nữa đi, {b} không tính.', 'Anyone come by? Good, thank you. Have another glass, no charge.']], bo_trong: [['Ơ, {c} đi đâu mất rồi. Thôi cũng chẳng mất gì.', 'Oh, you’d wandered off. No harm done.']],
  nhan_giao: [['Ôi, bên quán nhờ mang sang à? Cảm ơn nhé, còn nóng nguyên.', 'They sent you over with it? Thank you, it’s still hot.']], nguoi_giao: [['Cảm ơn nhé. Hơi nguội một tí nhưng không sao.', 'Thanks. Gone a bit cold, but no matter.']],
  xong_giao: [['{Ai} vừa nhắn là nhận được rồi. Cảm ơn {c}, đây {tien} tiền công.', '{ai} says it arrived. Thank you. Here’s {tien} for your trouble.']],
  thoi: [['Ừ, không sao.', 'That’s all right.'], ['Ừ, thế thôi, để {b} tính.', 'No problem, I’ll manage.']],
  // khách của quán
  goi: [['Cho cháu cốc trà đá.', 'One iced tea, please.'], ['Cho tôi như mọi khi nhé.', 'The usual for me.'], ['Một nhân trần ít đá.', 'One nhân trần, light ice.']], goi_an: [['Cho một suất nhé.', 'One portion, please.'], ['Một bát đầy đủ.', 'One with everything.']], goi_bia: [['Cho hai cốc nữa.', 'Two more glasses.']], goi_caphe: [['Cho cốc nâu.', 'One milk coffee.'], ['Đen đá không đường.', 'Iced black, no sugar.']], tra: [['Tiền đây nhé.', 'Here’s the money.'], ['Gửi tiền này.', 'Leaving it here.']],
};
const VAI = { ba: ['Bà', 'Granny'], ong: ['Ông', 'Grandpa'], co: ['Cô', 'Auntie'], chu: ['Chú', 'Uncle'], chi: ['Chị', 'Ms'], anh: ['Anh', 'Mr'] };
// chủ quán xưng gì, gọi Minh là gì (Minh chừng hai mươi mấy tuổi)
export function xung(b) { const k = b.age >= 62 ? (b.fem ? 'ba' : 'ong') : b.age >= 45 ? (b.fem ? 'co' : 'chu') : b.fem ? 'chi' : 'anh'; return { k, b: VAI[k][0].toLowerCase(), c: b.age >= 45 ? 'cháu' : 'em', vi: VAI[k][0], en: VAI[k][1] }; }
const hoa = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => { const l = k[0].toLowerCase() + k.slice(1), x = v[l]; return x === undefined ? m : k === l ? x : hoa(x); });
// câu k của người b. v: { mon: [vi, en], tien, ai: [vi, en] }; n: chọn câu nào trong mấy câu cùng nghĩa
export function noi(k, b, v = {}, n = 0) { const l = L[k]; if (!l) return ['', '']; const q = l[(hash(n, b.s) * l.length) | 0], X = xung(b), at = (i) => { const o = { b: X.b, c: X.c }; for (const x in v) o[x] = Array.isArray(v[x]) ? v[x][i] : v[x]; return fill(q[i], o); }; return [at(0), at(1)]; }
export const nghin = (d) => [`${Math.round(d / 1000)} nghìn`, `${Math.round(d / 1000)}k`];
