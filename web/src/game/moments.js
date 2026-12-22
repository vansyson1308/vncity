// Khoảnh khắc Hà Nội: không có mốc sáng, không có danh sách việc phải làm. Người chơi đưa máy ảnh lên đúng lúc thành phố đang đẹp
// (sương trên hồ, tàu qua cầu, người nép mưa dưới mái hiên) thì tấm ảnh được dán vào cuốn sổ kèm một câu ghi.
// Trang còn trống chỉ gợi ý mơ hồ; các bà bán nước cũng hay kể. Ảnh thu nhỏ do chính người chơi chụp, chỉ nằm trong máy của họ.
import * as THREE from 'three';
import { photos, crop, toBlob } from '../story/photos.js';
import { dien } from '../sim/address.js';

const KEY = 'hn-moment-';
// id, biểu tượng, tên, câu ghi, gợi ý (vi, en) và điều kiện nhận ra khoảnh khắc trong khung hình
export const MOMENTS = [
  { id: 'thap_rua_suong', icon: '🌫️', name: ['Tháp Rùa trong sương', 'Turtle Tower in the mist'], note: ['Tháp như nổi trên không, hồ chưa tỉnh ngủ.', 'The tower floats; the lake is not awake yet.'], hint: ['Sáng sớm có sương, ra bờ hồ mà xem, tháp như nổi trên không.', 'On a misty dawn, go to the lake shore. The tower seems to float.'], ok: (c) => c.mist > 0.005 && c.h > 4.8 && c.h < 8.2 && c.sees('thap_rua', 380) },
  { id: 'the_huc_den', icon: '🌉', name: ['Thê Húc lên đèn', 'Thê Húc at lamp-lighting'], note: ['Giọt nắng cuối đậu lại trên cầu đỏ.', 'The last drop of sun rests on the red bridge.'], hint: ['Cầu Thê Húc nghĩa là “giữ lại ánh mặt trời”. Đứng ở bờ lúc trời vừa tắt nắng thì hiểu.', 'Thê Húc means “where the sunlight rests”. Stand on the shore just as it sets.'], ok: (c) => c.h > c.sunset - 0.4 && c.h < c.sunset + 1.2 && c.sees('cau_the_huc', 190) },
  { id: 'tau_qua_pho', icon: '🚂', name: ['Tàu qua', 'Train passing'], note: ['Còi một hồi, cả phố nép vào, rồi ghế lại kê ra.', 'One long horn, the whole street tucks in, then the stools come back out.'], hint: ['Nghe còi tàu thì đứng nép vào. Tàu chạy từ ga qua phố đường tàu, lên cầu Long Biên.', 'When you hear the horn, stand well back. The train runs from the station through the houses and up onto Long Biên.'], ok: (c) => c.train < 130 && c.inTrain },
  { id: 'long_bien_hoang_hon', icon: '🌇', name: ['Hoàng hôn Long Biên', 'Long Biên at sunset'], note: ['Cây cầu hơn trăm tuổi mặc áo đỏ.', 'A bridge over a century old, dressed in red.'], hint: ['Chiều xuống, cầu Long Biên đổi màu theo sông.', 'At dusk Long Biên changes colour with the river.'], ok: (c) => c.h > c.sunset - 1.3 && c.h < c.sunset + 0.45 && c.rain < 0.1 && c.sees('cau_long_bien', 700, 260) },
  { id: 'ao_mua', icon: '🏍️', name: ['Phố áo mưa', 'Poncho traffic'], note: ['Xanh, vàng, tím: cả dòng xe nở hoa.', 'Blue, yellow, purple: the whole stream blooms.'], hint: ['Mưa xuống là phố nở hoa. Hoa áo mưa ấy.', 'When it rains the street blooms, in ponchos.'], ok: (c) => c.rain > 0.15 && c.ponchos >= 3 },
  { id: 'o_trong_mua', icon: '☔', name: ['Ô trong mưa', 'Umbrellas'], note: ['Người cầm ô đi chậm hơn cả cơn mưa.', 'People with umbrellas walk slower than the rain.'], hint: ['Người ta cầm ô đi trong mưa trông thong thả lắm.', 'People under umbrellas always look unhurried.'], ok: (c) => c.rain > 0.1 && c.umbrellas >= 2 },
  { id: 'tru_mua', icon: '🏚️', name: ['Trú mưa', 'Waiting out the rain'], note: ['Đứng nhờ hiên nhà người lạ, nghe mái tôn kể chuyện.', 'Under a stranger’s awning, listening to the tin roof talk.'], hint: ['Mưa to thì cứ nép vào hiên nhà ai đó. Không ai đuổi đâu.', 'In a downpour, just step under someone’s awning. Nobody minds.'], ok: (c) => c.rain > 0.5 && c.roof > 0.9 },
  { id: 'vung_nuoc', icon: '💧', name: ['Phố lộn ngược', 'The street upside down'], note: ['Mưa vừa tạnh, đèn biển nằm dưới chân.', 'The rain has just stopped and the neon lies at your feet.'], hint: ['Mưa tối vừa tạnh thì cúi xuống nhìn mặt đường.', 'Just after an evening rain, look down at the road.'], ok: (c) => c.puddle > 0.3 && c.rain < 0.12 && c.lit > 0.7 && c.pitch < -0.08 && c.road },
  { id: 'tra_da', icon: '🍵', name: ['Cốc trà đá', 'Iced tea'], note: ['Năm nghìn một cốc, chuyện thì bà cho không.', 'Five thousand a glass; the stories are free.'], hint: ['Quán nước chỉ cần một cái bàn con với bà cụ thích nói chuyện.', 'All a tea stall needs is a small table and an old lady who likes to talk.'], ok: (c) => c.folk((f) => f.role === 1, 9) },
  { id: 'cat_toc', icon: '💈', name: ['Hiệu cắt tóc không mái', 'The open-air barber'], note: ['Một tấm gương, một cái ghế, cả vỉa hè là phòng chờ.', 'One mirror, one chair, and the pavement for a waiting room.'], hint: ['Có hiệu cắt tóc chỉ gồm tấm gương treo tường và cái ghế.', 'Some barbershops are only a mirror on a wall and a chair.'], ok: (c) => c.folk((f) => f.role === 3 && f.clip === 'work', 11) },
  { id: 'ganh_hang', icon: '🧺', name: ['Gánh hàng rong', 'The shoulder pole'], note: ['Cả khu vườn đi qua phố trên một bên vai.', 'A whole garden crosses the city on one shoulder.'], hint: ['Hoa quả ở phố cổ biết đi. Để ý mấy chiếc nón.', 'In the Old Quarter the fruit walks. Look for the conical hats.'], ok: (c) => c.walker((p) => p.vendor, 16) },
  { id: 'ta_hien_dem', icon: '🍺', name: ['Tạ Hiện về đêm', 'Tạ Hiện at night'], note: ['Ghế nhựa, đèn lồng, tiếng “dô” vọng từ đầu ngõ.', 'Plastic stools, lanterns, and a cheer from the end of the lane.'], hint: ['Muốn biết Hà Nội thức khuya thế nào thì ra Tạ Hiện sau bảy giờ.', 'To see how late Hanoi stays up, go to Tạ Hiện after seven.'], ok: (c) => c.street === 'Phố Tạ Hiện' && (c.h > 19 || c.h < 1) },
  { id: 'nang_qua_ngo', icon: '🌤️', name: ['Nắng qua ngõ', 'Sun in the alley'], note: ['Ngõ hẹp chỉ có nắng nửa giờ một ngày.', 'The alley gets half an hour of sun a day.'], hint: ['Ngõ nhỏ mà đúng lúc nắng rọi vào thì đẹp hơn phố lớn.', 'A small alley, when the sun finds it, beats any avenue.'], ok: (c) => /^(Ngõ|Ngách|Hẻm)/.test(c.street) && c.h > 8 && c.h < 16 && c.sun > 0.6 },
  { id: 'tran_quoc_chieu', icon: '🛕', name: ['Trấn Quốc buổi chiều', 'Trấn Quốc in the afternoon'], note: ['Tháp đỏ soi xuống Hồ Tây, nước cũng thành chùa.', 'The red stupa looks down at West Lake and the water becomes a temple.'], hint: ['Hồ Tây chiều nào cũng đẹp, nhất là chỗ ngọn tháp đỏ.', 'West Lake is lovely every evening, most of all by the red stupa.'], ok: (c) => c.h > 15.5 && c.h < 18.8 && c.sees('thap_tran_quoc', 260) },
  { id: 'nha_tho_dem', icon: '⛪', name: ['Nhà thờ Lớn lên đèn', 'The cathedral after dark'], note: ['Đá xám, đèn vàng, tiếng nói cười trước cửa.', 'Grey stone, yellow light, laughter by the door.'], hint: ['Buổi tối cứ ra trước Nhà thờ Lớn, đứng đâu cũng được.', 'In the evening go to the front of the cathedral and stand anywhere.'], ok: (c) => c.lit > 0.8 && c.sees('nha_tho_lon', 150) },
  { id: 'hang_cay_sang', icon: '🌳', name: ['Hàng cây Phan Đình Phùng', 'The trees of Phan Đình Phùng'], note: ['Nắng sớm phải xin phép mấy hàng cây mới xuống được tới đất.', 'Morning light must ask the trees before it reaches the ground.'], hint: ['Con phố nhiều sấu già nhất, sáng sớm đi bộ là thích nhất.', 'There is a street lined with old sấu trees; walk it early.'], ok: (c) => /Phan Đình Phùng/.test(c.street) && c.h > 5.5 && c.h < 10.5 },
];
// chuyện vặt của người bán nước, chen giữa những lời gợi ý; bốn câu đầu lúc nào cũng nói được. {me} {you}: người ấy tự xưng, gọi Minh (shop.js nguoiKe)
const CHAT = [
  [() => true, ['Ngồi đây lâu mới thấy, phố lúc nào cũng vội mà chẳng ai đi đâu cả.', 'Sit here long enough and you see it: the street is always in a hurry, going nowhere.']],
  [() => true, ['Vỉa hè này trước rộng lắm, trẻ con đá bóng được cơ.', 'This pavement used to be wide. Children played football on it.']],
  [() => true, ['Uống đi {you}. Trà {me} ủ từ năm giờ sáng.', 'Drink up. I have kept this tea warm since five this morning.']],
  [() => true, ['Sang đường thì đừng nhìn xe, nhìn người lái ấy.', 'Crossing the road, never look at the bikes. Look at the riders.']],
  [(c) => c.rain > 0.15 && c.rain < 0.5, ['Mưa bóng mây thôi, ngồi thêm chén nữa là tạnh.', 'Just a passing shower. One more glass and it will be gone.']],
  [(c) => c.rain < 0.1 && c.wind > 0.7, ['Gió nổi rồi. Lát nữa mưa đấy, {me} ngửi thấy mùi đất.', 'The wind is up. Rain soon, I can smell the earth.']],
  [(c) => c.h > 11 && c.h < 14 && c.month > 3.8 && c.month < 7.5 && c.rain < 0.1, ['Trưa thế này chỉ có ve với {me} là còn thức.', 'At noon like this only the cicadas and I are awake.']],
  [(c) => (c.h > 18.5 || c.h < 4) && !(c.cold > 0.4) && !(c.nom > 0.5), ['Tối đến phố mát, người ta mới chịu ngồi xuống.', 'In the evening the street cools and people finally sit down.']],
  [(c) => c.h > 4 && c.h < 8, ['Giờ này các cụ đi tập thể dục về, đông vui lắm.', 'This is when the old folks come back from their exercises. Good company.']],
  [(c) => c.rain >= 0.5, ['Mưa này còn lâu. Kéo ghế vào trong bạt đi {you}.', 'This one’s settling in. Pull your stool under the tarp.']],
  [(c) => c.cold > 0.5, ['Rét thế này cầm chén trà cho ấm tay, uống sau cũng được.', 'Cold like this, hold the cup first. Drink it later.']],
];

export class Moments {
  constructor(passport) { this.p = passport; this.found = passport.flags.moments || {}; this.talkI = Math.floor(Math.random() * 99); }
  get count() { return Object.keys(this.found).length; }
  thumb(id) { try { return localStorage.getItem(KEY + id); } catch { return null; } }
  clear() { this.found = {}; photos.clear((id) => String(id).startsWith('m-')); try { for (const m of MOMENTS) localStorage.removeItem(KEY + m.id); } catch { /* bộ nhớ bị chặn */ } }

  // Những gì đang có trong khung hình. g: các hệ thống của game (main.js) kèm lit (đèn phố 0..1) và roof (đang đứng dưới mái).
  look(g) {
    const { camera, nav, crowd, traffic, train, weather, sky, sites } = g, v = this._v || (this._v = new THREE.Vector3()), C = camera.position; camera.updateMatrixWorld();
    const vis = (x, y, z, max, rad = 1) => { const dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz); if (d > max) return false; v.set(x, y, z).project(camera); if (v.z > 1 || Math.abs(v.x) > 0.9 || Math.abs(v.y) > 0.92) return false; return d < 1 || nav.raycast(C.x, C.z, dx / d, dz / d, d, C.y, (y - C.y) / d) > d - rad; };
    const d = new THREE.Vector3(), P = g.player.pos; camera.getWorldDirection(d); const rd = nav.nearestRoad(P.x, P.z, 14);
    return {
      h: sky.hours, sunset: sky.setAt, mist: weather.v.mist, rain: weather.v.rain, wind: weather.v.wind, puddle: weather.puddle, sun: (1 - weather.v.over) * (1 - weather.v.dark), lit: g.lit, roof: g.roof, pitch: d.y, road: nav.onRoad(P.x, P.z), street: rd && rd.r.name >= 0 ? g.world.names[rd.r.name] : '',
      train: train.active ? train.near : Infinity, inTrain: train.active && train.cars.some((c) => c.y > -9 && vis(c.x, c.y + 2, c.z, 140, 4)),
      sees: (id, max, rad = 45) => { const s = sites.find((q) => q.id === id) || this.p.byId.get(id); return !!s && [0, 1, 2, 3, 4, 5, 6].some((i) => vis(s.x + (i ? Math.cos(i) * rad * 0.4 : 0), 8, s.z + (i ? Math.sin(i) * rad * 0.4 : 0), max, rad)); },
      folk: (f, max) => crowd.folk.some((a) => f(a) && vis(a.x, 1, a.z, max)), walker: (f, max) => crowd.people.some((a) => f(a) && vis(a.x, 1.2, a.z, max)),
      umbrellas: crowd.people.reduce((n, a) => n + (a.umbAt < crowd.coat && !a.vendor && vis(a.x, 1.6, a.z, 45) ? 1 : 0), 0), ponchos: traffic.agents.reduce((n, a) => n + (a.coat && vis(a.x, a.y + 1.2, a.z, 60) ? 1 : 0), 0),
    };
  }
  // Chụp: trả về khoảnh khắc mới nhận ra (nếu có) và dán ảnh thu nhỏ của khung hình vào sổ.
  shoot(g, canvas) {
    const c = this.look(g), hit = MOMENTS.find((m) => !this.found[m.id] && m.ok(c)); if (!hit) return null;
    this.found[hit.id] = +c.h.toFixed(1); this.p.flags.moments = this.found; this.p.save();
    try { const w = 260, h = 174, t = document.createElement('canvas'); t.width = w; t.height = h; const k = Math.max(w / canvas.width, h / canvas.height), sw = w / k, sh = h / k; t.getContext('2d').drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 0, 0, w, h); localStorage.setItem(KEY + hit.id, t.toDataURL('image/jpeg', 0.74)); } catch { /* hết chỗ lưu: vẫn giữ dấu, chỉ thiếu ảnh */ }
    toBlob(crop(canvas, 1.5, 1200)).then((b) => photos.put(`m-${hit.id}`, b)); return hit; // bản lớn nằm trong IndexedDB, để làm bưu thiếp
  }
  // một khoảnh khắc chưa gặp, cho bà hàng nước ở Hàng Bè hỏi (story/script.js ASK)
  get spare() { const rest = MOMENTS.filter((m) => !this.found[m.id]); return rest.length ? rest[(this.talkI++ * 7) % rest.length].id : null; }
  // lời người bán nước (ke: { me, you }): xen kẽ chuyện vặt hợp cảnh và gợi ý về một khoảnh khắc chưa gặp
  talk(c, L, ke = { me: 'bà', you: 'cháu' }) {
    const i = this.talkI++, k = L === 'en' ? 1 : 0, rest = MOMENTS.filter((m) => !this.found[m.id]);
    if (i % 2 && rest.length) return rest[(i * 7) % rest.length].hint[k];
    const own = CHAT.slice(4).filter((q) => q[0](c)); return dien((own.length && i % 4 === 0 ? own[(i >> 2) % own.length] : CHAT[(i >> 1) % 4])[1][k], ke);
  }
}
