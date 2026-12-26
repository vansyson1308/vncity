// Mốc chỉ đường của 44 địa danh: node tools/moc_test.mjs [--du-lieu=đường/dẫn/places.json]
// reach_check.mjs chỉ hỏi "trong tầm đóng dấu có chỗ đứng không", nên cột sáng cắm giữa mái đền vẫn xanh. Bài này hỏi thêm:
//   chân cột sáng có đứng được, thoáng, nối ra phố; cột sáng có xuyên mái, xuyên nhà không; đi từ đúng phía thì thấy nó và nhận dấu trước khi chạm cột; tải lại không nhận hai lần.
import fs from 'node:fs';
import { nav, world, ctx, sites, standable, connected, roomy, onBridge, reach } from './reach_check.mjs';
import { duong, thay } from './duong.mjs';
import { banKinh, moc } from '../src/game/moc.js';
import { G } from '../src/core/geo.js';
const tep = (process.argv.find((a) => a.startsWith('--du-lieu=')) || '').slice(10) || new URL('../public/world/places.json', import.meta.url);
const places = JSON.parse(fs.readFileSync(tep, 'utf8')), byId = new Map(places.items.map((i) => [i.id, i])); let sai = 0; const dung = (ok, m) => { console.log(ok ? '✓' : '✗', m); if (!ok) sai++; return ok; };

// ----- cột sáng có xuyên mái không: tia thẳng đứng qua lưới của công trình dựng tay, và khối nhà của phố -----
const LUOI = new Map(); async function luoi(s) { if (!LUOI.has(s.id)) { const g = new G(); try { (await import(`../src/world/landmarks/${s.id}.js`)).build(g, { lf: new G(), hf: new G() }); } catch { /* không có mô hình */ } LUOI.set(s.id, g); } return LUOI.get(s.id); }
async function maiTren(x, z, y0 = 2.4, y1 = 24) { // tên vật đầu tiên mà cột sáng cắt phải ở độ cao y0..y1; '' là trống trời
  for (const s of sites) { if (s.why || Math.hypot(s.x - x, s.z - z) > 90) continue; const g = await luoi(s), P = g.pos, I = g.idx, c = Math.cos(s.yaw), n = Math.sin(s.yaw);
    for (const [ox, oz] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) { const dx = x + ox - s.x, dz = z + oz - s.z, px = dx * c - dz * n, pz = dx * n + dz * c;
      for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, d = I[i + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[d], cz = P[d + 2], D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(D) < 1e-9) continue; const u = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / D, v = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / D; if (u < 0 || v < 0 || u + v > 1) continue; const y = u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[d + 1]; if (y > y0 && y < y1) return `${s.id} ở cao ${y.toFixed(1)} m`; } } }
  return ctx.insideSolid(x, z) ? 'khối nhà của phố' : '';
}

// ----- 1. kiểm kê 44 điểm -----
// Những điểm biết là chưa đẹp nhưng nằm ngoài tuyến vòng 7, vòng 8: ghi rõ vì sao, không tự dời hàng loạt. Có điểm mới rơi vào diện này là bài đỏ.
const CAN_XEM = JSON.parse(fs.readFileSync(new URL('./mau/moc_can_xem.json', import.meta.url), 'utf8')), TUYEN = ['thap_but_dai_nghien', 'cau_the_huc', 'den_ngoc_son', 'ho_hoan_kiem', 'buu_dien_bo_ho', 'kem_trang_tien', 'thap_rua'], bang = [];
for (const it of places.items) {
  const [x, z] = moc(it), cau = !!nav.deckAt(x, z, 0) || onBridge(x, z), dungDuoc = standable(x, z) || cau, ho = nav.isWater(x, z) && !cau, mai = await maiTren(x, z), thoang = cau || roomy(x, z, 0.8), noi = cau || (dungDuoc && connected(x, z)), xa = Math.hypot(x - it.x, z - it.z);
  const loi = ho ? 'dưới nước' : !dungDuoc ? 'trong tường, trong nhà' : mai ? `cột sáng xuyên ${mai}` : !noi ? 'không nối ra phố' : !thoang ? 'chật, sát tường' : xa > banKinh(it) - 1.5 ? `ngoài tầm đóng dấu (${xa.toFixed(1)} m)` : ''; bang.push({ id: it.id, x, z, loi, rieng: !!it.g });
}
for (const b of bang.filter((q) => TUYEN.includes(q.id))) dung(!b.loi, `${b.id}: chân cột sáng (${b.x}, ${b.z})${b.rieng ? ', mốc riêng' : ''} ${b.loi || 'đứng được, trống trời, nối ra phố, trong tầm đóng dấu'}`);
{ const ngoai = bang.filter((q) => q.loi && !TUYEN.includes(q.id)), la = ngoai.filter((q) => !CAN_XEM[q.id]); dung(places.items.length === 44 && !la.length, `44 điểm: ${bang.filter((q) => !q.loi).length} mốc tốt, ${ngoai.length} mốc ngoài tuyến đã ghi vào danh sách cần xem${la.length ? ` · MỚI hỏng: ${la.map((q) => `${q.id} (${q.loi})`)}` : ''}`); if (process.argv.includes('-v')) console.table(ngoai); for (const id in CAN_XEM) if (!ngoai.some((q) => q.id === id)) console.log(`  · ${id} nay đã tốt, bỏ khỏi tools/mau/moc_can_xem.json được rồi`); }

// ----- 1b. ba câu hỏi khác nhau, báo riêng cả 44 điểm: vào được vùng nhận dấu không, đi nhanh tới thì đứng ở đâu, mốc chỉ đường cắm chỗ nào -----
{ const hong = { vung: [], dung: [], moc: bang.filter((b) => b.loi).map((b) => b.id) };
  for (const it of places.items) { const r = reach(it.x, it.z, banKinh(it)); if (!r.ok) hong.vung.push(it.id); const s = it.s, cau = s && (!!nav.deckAt(...s, 0) || onBridge(...s)); if (!s || !(cau || (standable(...s) && connected(...s)))) hong.dung.push(it.id); }
  dung(!hong.vung.length, `vùng nhận dấu: ${44 - hong.vung.length}/44 điểm có lối đi bộ từ phố vào${hong.vung.length ? ' · hỏng ' + hong.vung : ''}`);
  dung(!hong.dung.length, `chỗ đứng khi đi nhanh: ${44 - hong.dung.length}/44 điểm đứng được và nối ra phố${hong.dung.length ? ' · hỏng ' + hong.dung : ''}`);
  dung(hong.moc.length === Object.keys(CAN_XEM).length, `mốc chỉ đường: ${44 - hong.moc.length}/44 cắm đúng chỗ, còn ${hong.moc.length} ngoại lệ ghi trong tools/mau/moc_can_xem.json (danh sách không có mục thừa)`); }
// ----- 1c. ba mốc bỏ khỏi danh sách ngoại lệ ở vòng 8: giữ cho khỏi tái phát, và chỗ cũ phải vẫn bị bài này bắt -----
{ const ten = (x, z) => { const h = nav.nearestRoad(x, z, 30, (r) => r.veh && !r.elev); return h ? world.names[h.r.name] : ''; };
  for (const [id, pho, cu] of [['den_bach_ma', /Hàng Buồm/, [-125.5, -786.7]], ['pho_ta_hien', /Tạ Hiện|Lương Ngọc Quyến/, [-31.2, -696.6]], ['o_quan_chuong', /Ô Quan Chưởng|Hàng Chiếu/, [0, -943.4]]]) {
    const g = moc(byId.get(id)), b = bang.find((q) => q.id === id), cuHong = !standable(...cu) || !!(await maiTren(...cu)); dung(!b.loi && pho.test(ten(...g)) && !nav.onRoad(...g) && cuHong && !CAN_XEM[id], `${id}: mốc (${g}) trên hè ${ten(...g)}, trống trời; chỗ của vòng 7 (${cu}) vẫn bị bắt lỗi`); }
  const c = byId.get('cho_dong_xuan'), S = sites.find((s) => s.id === 'cho_dong_xuan'), truoc = (x, z) => (x - S.x) * Math.sin(S.yaw) + (z - S.z) * Math.cos(S.yaw); dung(truoc(c.x, c.z) > 32 && truoc(...c.s) > truoc(c.x, c.z) && ten(...c.s) === 'Phố Đồng Xuân' && !nav.onRoad(...c.s) && thay(...c.s, c.x, c.z), `cho_dong_xuan: dấu ở trước cửa (cách tâm nhà ${truoc(c.x, c.z).toFixed(1)} m), đi nhanh thì đứng bên hè đối diện và nhìn thẳng vào cửa`); }

// ----- 2. đi từ đúng phía: đường tới được, thấy cột sáng, nhận dấu đúng lúc -----
const th = sites.find((s) => s.id === 'cau_the_huc'), cauZ = (x, z) => (x - th.x) * Math.sin(th.yaw) + (z - th.z) * Math.cos(th.yaw); // quãng đã đi trên cầu Thê Húc
for (const [id, tu, ten, them] of [
  ['den_ngoc_son', [101, -215], 'từ Đài Nghiên qua cầu', (q) => [cauZ(...q) > 44, `đã qua ${cauZ(...q).toFixed(0)} m cầu`]],
  ['buu_dien_bo_ho', [112, 215], 'dọc bờ đông xuống', (q) => [q[0] < 141, 'ở phía mặt hồ']],
  ['buu_dien_bo_ho', [112, 285], 'từ Tháp Hòa Phong băng sang', (q) => [q[0] < 141, 'ở phía mặt hồ']],
  ['kem_trang_tien', [109, 372], 'từ góc Hàng Khay vào Tràng Tiền', () => [true, '']],
]) {
  const it = byId.get(id), g = moc(it), P = duong(tu, g); if (!dung(!!P, `${id}, ${ten}: có đường bộ${P ? ` ${Math.round(P.length * 0.55)} m` : ''}`)) continue; const at = P.findIndex(([x, z]) => Math.hypot(x - it.x, z - it.z) <= banKinh(it)), q = P[at], cuoi = P.slice(-28), ro = cuoi.filter(([x, z]) => thay(x, z, ...g)).length / cuoi.length, [ok, vi] = at >= 0 ? them(q) : [false, ''];
  dung(at >= 0 && ok, `${id}, ${ten}: nhận dấu ở (${q ? q.map((v) => v.toFixed(1)) : '-'}), còn ${at < 0 ? '?' : Math.round((P.length - 1 - at) * 0.5)} m tới cột sáng${vi ? ', ' + vi : ''}`); dung(ro > 0.75, `${id}, ${ten}: ${Math.round(ro * 100)}% của 14 m cuối nhìn thấy chân cột sáng, không bị tường che`);
}

// ----- 3. hộ chiếu thật: đi qua hai lần, tải lại, đi lần nữa; bản lưu cũ đã có dấu thì tâm dời không cấp lại -----
{ const kho = new Map(); globalThis.localStorage = { getItem: (k) => kho.get(k) ?? null, setItem: (k, v) => kho.set(k, v), removeItem: (k) => kho.delete(k) }; const { Passport } = await import('../src/game/passport.js'), moi = () => { const p = new Passport({ add() {} }, nav, places); p.dau = []; p.onStamp = (i) => p.dau.push(i.id); return p; };
  for (const id of ['den_ngoc_son', 'buu_dien_bo_ho']) { kho.clear(); const g = moc(byId.get(id)), di = (p) => { for (let k = 0; k < 2; k++) for (let d = 60; d >= -60; d -= 0.5) p.update(g[0], g[1] + d); }; let p = moi(); di(p); const a = p.dau.filter((i) => i === id).length, tien = p.money; p = moi(); di(p); dung(a === 1 && !p.dau.length && p.money === tien, `${id}: đi qua bốn lượt và tải lại, đúng một dấu, tiền không cộng thêm`); }
  kho.clear(); kho.set('hn-save-v2', JSON.stringify({ visited: ['buu_dien_bo_ho', 'den_ngoc_son'], money: 123000, rides: 4, flags: {} })); const p = moi(); for (const id of ['den_ngoc_son', 'buu_dien_bo_ho']) p.update(...moc(byId.get(id))); dung(!p.dau.filter((i) => i === 'buu_dien_bo_ho' || i === 'den_ngoc_son').length && p.visited.has('buu_dien_bo_ho'), 'bản lưu cũ đã có dấu đền Ngọc Sơn và Bưu điện: giữ nguyên, không cấp lại');
  { const s = p.suggestions(100, -215), b = s.every((q) => { const [x, z] = moc(q.it); return q.x === x && q.z === z && Math.abs(q.d - Math.hypot(x - 100, z + 215)) < 1e-6; }); dung(b, 'la bàn, khoảng cách và cột sáng dùng chung một mốc'); } }
console.log(sai ? `${sai} mục KHÔNG đạt` : 'đạt cả'); process.exit(sai ? 1 : 0);
