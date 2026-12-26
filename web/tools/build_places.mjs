// Gom các điểm đóng dấu hộ chiếu cho bản web từ nội dung game:
//   game/content/world/landmarks.json (địa danh, toạ độ đã kiểm chứng với OSM) + web/content/foods.json (món ăn theo phố)
// → web/public/world/places.json. Chỉ giữ điểm nằm trong khung bản đồ của bản web.
import fs from 'node:fs';
import path from 'node:path';
import { banKinh } from '../src/game/moc.js';
import { DONG_XUAN } from '../src/world/landmarks/mat_bang.js';
import { QUAY, quayRa, TIEM_KEM } from '../src/world/gen/pho_co.js';

const world = JSON.parse(fs.readFileSync(path.resolve('public/world/hanoi.json'), 'utf8'));
const [x0, z0, x1, z1] = world.bounds.map((v) => v / 10), O = world.origin;
const XZ = (lat, lon) => [(lon - O.lon) * world.mPerLon, -(lat - O.lat) * world.mPerLat];
const ICON = { lake: '🌊', temple: '⛩️', pagoda: '🛕', church: '⛪', bridge: '🌉', market: '🧺', museum: '🏛️', theatre: '🎭', station: '🚉', monument: '🗿', gate: '🏯', street: '🏮', park: '🌳', colonial_building: '🏛️', other: '📍', modern_tower: '🏙️' };
// Điểm trang nghiêm: chỉ đi bộ, không nhận cuốc xe (docs/gdd/00, mục "Địa điểm trang nghiêm")
const SOLEMN = new Set(['lang_bac', 'quang_truong_ba_dinh', 'phu_chu_tich']);
// Trang hộ chiếu theo khu
function page(x, z) {
  if (z < -1300 && x < -900) return 'hotay';
  if (x < -820) return 'badinh';
  if (z > 130) return 'phophap';
  if (z < -290 || x < -330 && z < -100) return 'phoco';
  return 'hoguom';
}
const items = [];
const lm = JSON.parse(fs.readFileSync(path.resolve('../game/content/world/landmarks.json'), 'utf8')).items;
for (const l of lm) {
  const [x, z] = XZ(l.location.lat, l.location.lon);
  if (x < x0 + 40 || x > x1 - 40 || z < z0 + 40 || z > z1 - 40) continue;
  items.push({ id: l.id, kind: l.kind === 'street' ? 'culture' : 'landmark', type: l.kind, icon: ICON[l.kind] || '📍', name: l.name, desc: l.description, year: l.built_year || null, x: +x.toFixed(1), z: +z.toFixed(1), page: page(x, z), solemn: SOLEMN.has(l.id) || undefined });
}
const foods = JSON.parse(fs.readFileSync(path.resolve('content/foods.json'), 'utf8')).items;
const roads = world.roads.map((r) => { const p = []; let x = 0, z = 0; for (let i = 0; i < r[5].length; i += 2) { x += r[5][i]; z += r[5][i + 1]; p.push([x / 10, z / 10]); } return { name: world.names[r[3]], p }; });
for (const f of foods) {
  // đặt vào giữa đoạn dài nhất của con phố có tên trong OSM
  const rs = roads.filter((r) => r.name === f.street); if (!rs.length) { console.warn('Không thấy phố', f.street); continue; }
  let best = null, bl = -1;
  for (const r of rs) { let l = 0; for (let i = 0; i < r.p.length - 1; i++) l += Math.hypot(r.p[i + 1][0] - r.p[i][0], r.p[i + 1][1] - r.p[i][1]); if (l > bl) { bl = l; best = r; } }
  let half = bl / 2, pt = best.p[0];
  for (let i = 0; i < best.p.length - 1; i++) { const d = Math.hypot(best.p[i + 1][0] - best.p[i][0], best.p[i + 1][1] - best.p[i][1]); if (half <= d) { const t = half / d; pt = [best.p[i][0] + (best.p[i + 1][0] - best.p[i][0]) * t, best.p[i][1] + (best.p[i + 1][1] - best.p[i][1]) * t]; break; } half -= d; }
  if (f.id === QUAY.id) pt = quayRa(...QUAY.mua); // món có quầy thật: điểm đóng dấu là chỗ khách đứng trước quầy, không phải giữa lòng đường
  items.push({ id: f.id, kind: f.kind, type: f.kind, icon: f.icon, name: f.name, desc: f.description, street: f.street, price: f.price || 0, x: +pt[0].toFixed(1), z: +pt[1].toFixed(1), page: page(pt[0], pt[1]), ...(f.id === QUAY.id ? { g: quayRa(QUAY.mua[0], 3.1).map((v) => +v.toFixed(1)) } : {}) });
}

// ----- neo điểm vào chỗ người chơi tới được -----
// Toạ độ địa danh lấy từ bản đồ thường rơi vào giữa hồ, trong lòng toà nhà, hoặc lệch khỏi mô hình dựng tay.
// Dùng đúng va chạm của game (tools/reach_check.mjs) để: (1) dời điểm đóng dấu về chỗ tới được nếu cần,
// (2) tính sẵn chỗ đứng thoáng `s` cạnh địa danh cho chức năng đi nhanh trên bản đồ.
{
  const R = await import('./reach_check.mjs');
  const site = (id) => R.sites.find((q) => q.id === id), fwd = (q, d, side = 0) => [q.x + Math.sin(q.yaw) * d + Math.cos(q.yaw) * side, q.z + Math.cos(q.yaw) * d - Math.sin(q.yaw) * side];
  const SITE_OF = { lang_bac: 'lang_bac', cot_co_ha_noi: 'cot_co', cho_dong_xuan: 'cho_dong_xuan', nha_tho_lon: 'nha_tho_lon', nha_hat_lon: 'nha_hat_lon', ga_ha_noi: 'ga_ha_noi', chua_mot_cot: 'chua_mot_cot', o_quan_chuong: 'o_quan_chuong', thap_but_dai_nghien: 'ngoc_son_gate' };
  const th = site('cau_the_huc'), gate = site('ngoc_son_gate');
  const W = R.world, tron = (p) => p.map((v) => +v.toFixed(1)), nhaTen = (t) => W.buildings.find((b) => W.names[b.name] === t);
  const giua = (b, i) => { const p = b.p, j = i * 2, k = (j + 2) % p.length; return [(p[j] + p[k]) / 2, (p[j + 1] + p[k + 1]) / 2]; }; // giữa cạnh thứ i của khối nhà
  const nut = (a, b) => { const P = (t) => W.roads.filter((r) => W.names[r.name] === t).flatMap((r) => [[r.p[0], r.p[1]], [r.p.at(-2), r.p.at(-1)]]), B = P(b); return P(a).find((p) => B.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3)); }; // nút hai phố gặp nhau
  // chỗ trên hè gần (x, z) nhất: thoáng, nối ra phố, không phải lòng đường xe chạy; q, xa: còn phải cách điểm q không quá xa
  const he = (x, z, r, q = null, xa = 0) => { let b = null, bd = r; for (let i = -r * 5; i <= r * 5; i++) for (let j = -r * 5; j <= r * 5; j++) { const p = tron([x + i / 5, z + j / 5]), d = Math.hypot(p[0] - x, p[1] - z); if (d < bd && (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) < xa) && !R.nav.onRoad(...p) && R.roomy(...p, 0.8) && R.connected(...p)) { b = p; bd = d; } } return b; };
  // chỗ đứng khi đi nhanh ở phố hẹp: trên hè, nhìn về q không bị tường che, và sau lưng còn 5 m cho máy quay lùi. Lấy chỗ gần q nhất, cách ít nhất 5 m
  const thoang = (q, xa) => { let b = null, bd = xa; for (let i = -xa * 4; i <= xa * 4; i++) for (let j = -xa * 4; j <= xa * 4; j++) { const x = q[0] + i / 4, z = q[1] + j / 4, d = Math.hypot(i, j) / 4; if (d < 5 || d >= bd) continue; const p = tron([x, z]), ux = (p[0] - q[0]) / d, uz = (p[1] - q[1]) / d; if (R.nav.onRoad(...p) || !R.roomy(...p, 0.8) || !R.connected(...p) || R.nav.raycast(...p, ux, uz, 5.4, 1.5) < 5.3 || R.nav.raycast(...p, -ux, -uz, d, 1.5) < d - 0.1) continue; b = p; bd = d; } return b; };
  let moved = 0;
  for (const it of items) {
    const radius = banKinh(it);
    // kem: điểm cũ rơi giữa làn xe Tràng Tiền. Dời lên hè, ngay trước tiệm treo biển KEM
    if (it.id === TIEM_KEM.id) { const q = he(TIEM_KEM.x + TIEM_KEM.nx * 2.2, TIEM_KEM.z + TIEM_KEM.nz * 2.2, 5); if (q) { it.x = q[0]; it.z = q[1]; it.s = q; continue; } console.warn('không thấy hè trước tiệm kem'); }
    const set = (p) => { it.x = p[0]; it.z = p[1]; };
    if (it.id === 'cau_the_huc' && th) { set(fwd(th, 23.1).map((v) => +v.toFixed(1))); it.s = fwd(th, 9).map((v) => +v.toFixed(1)); continue; }        // dấu ở giữa cầu; đi nhanh thì đứng trên cầu, cách đầu bờ 9 m
    // đền Ngọc Sơn: dấu đặt ở sân trước đền, ngay sau lầu Đắc Nguyệt (toạ độ gốc nằm trong lòng đền, không ai đứng tới được);
    // phải qua hết cầu mới vào tầm đóng dấu. Chỗ đứng khi đi nhanh: đầu cầu phía đảo.
    if (it.id === 'den_ngoc_son' && th) { set(fwd(th, 60).map((v) => +v.toFixed(1))); it.s = R.anchor(...fwd(th, 51), 40, 0.8); it.g = [32.7, -220.5]; continue; } // g: mốc chỉ đường ngoài sân, đúng trục cầu, nhìn qua cổng Đắc Nguyệt là thấy; tâm đóng dấu vẫn ở đền
    // Bưu điện Bờ Hồ: toạ độ OSM của điểm này rơi ra sân sau, phía đông toà nhà. Mặt chính quay ra hồ: tâm dời sang vỉa hè phía tây, trước mặt tháp đồng hồ,
    // nên dấu nhận được khi tới mặt tiền chứ không phải khi vòng ra sau. id giữ nguyên, ai có dấu rồi thì vẫn có.
    if (it.id === 'buu_dien_bo_ho') { set([135, 276.4]); it.s = [133.6, 271.4]; continue; }
    // chợ Đồng Xuân: tâm trên hè, đúng trước cửa gian giữa (gian giữa lệch tâm toà nhà, xem mat_bang.js DONG_XUAN); đi nhanh thì đứng bên hè đối diện, nhìn trọn ba gian
    if (it.id === 'cho_dong_xuan' && site(it.id)?.found) { const c = site(it.id), q = tron(fwd(c, DONG_XUAN.zf + 2.3, DONG_XUAN.tam)); set(q); it.s = he(...fwd(c, DONG_XUAN.zf + 13, DONG_XUAN.tam), 6, q, radius - 2); continue; }
    // đền Bạch Mã: bản đồ có đúng khối nhà mang tên này, dài 49 m, đầu hẹp quay ra Hàng Buồm. Toạ độ gốc là tâm khối, cách cổng 25 m và gần phố Hàng Giầy hơn: dời ra hè Hàng Buồm trước cổng
    if (it.id === 'den_bach_ma') { const b = nhaTen('Đền Bạch Mã'), q = b && he(...giua(b, 1), 6); if (q) { set(q); it.s = thoang(q, radius - 2) || q; continue; } console.warn('không thấy mặt đền Bạch Mã'); }
    // phố Tạ Hiện: lời tả nói về ngã tư với Lương Ngọc Quyến, toạ độ gốc lại rơi vào nhà hát cách đó 50 m. Tâm về đúng nút hai phố gặp nhau, mốc và chỗ đứng ở góc hè
    if (it.id === 'pho_ta_hien') { const n = nut('Phố Tạ Hiện', 'Phố Lương Ngọc Quyến'), q = n && he(...n, 12); if (q) { set(tron(n)); it.g = q; it.s = q; continue; } console.warn('không thấy ngã tư Tạ Hiện'); }
    // Ô Quan Chưởng: tâm giữa vòm (đi xuyên qua là nhận dấu), nhưng cột sáng đứng đó thì xuyên vọng lâu: mốc ra hè trước cổng
    if (it.id === 'o_quan_chuong') it.g = he(it.x + 9, it.z - 1, 8, [it.x, it.z], radius - 2) || undefined;
    if (it.id === 'thap_but_dai_nghien' && gate) set([+gate.x.toFixed(1), +gate.z.toFixed(1)]);
    const q = SITE_OF[it.id] && site(SITE_OF[it.id]);
    if (q) it.s = R.ahead(q.x, q.z, Math.sin(q.yaw), Math.cos(q.yaw), 5);   // đứng trước mặt công trình dựng tay
    const r = R.reach(it.x, it.z, radius);
    if (!r.ok) { const a = it.s || R.anchor(it.x, it.z); if (!a) { console.warn('KHÔNG neo được', it.id); continue; } console.log(`  dời ${it.id}: (${it.x}, ${it.z}) → (${a}) vì ${r.why}`); set(a); it.s = it.s || a; moved++; }
    else if (!it.s) it.s = r.bridge ? r.at.map((v) => +v.toFixed(1)) : R.anchor(r.at[0], r.at[1], 40, 0.8) || r.at.map((v) => +v.toFixed(1));
    if (q && Math.hypot(it.s[0] - it.x, it.s[1] - it.z) > radius - 2) { console.log(`  dời ${it.id} về trước mặt công trình (${it.s})`); set(fwd({ x: it.s[0], z: it.s[1], yaw: q.yaw }, -4).map((v) => +v.toFixed(1))); moved++; }
  }
  console.log(moved, 'điểm được dời về chỗ tới được');
}
fs.writeFileSync(path.resolve('public/world/places.json'), JSON.stringify({ pages: ['hoguom', 'phoco', 'phophap', 'badinh', 'hotay'], items }));
const by = {}; for (const i of items) by[i.page] = (by[i.page] || 0) + 1;
console.log(items.length, 'điểm →', 'public/world/places.json', by);
