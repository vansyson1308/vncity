// Lên xe, xuống xe: chỗ đứng phải khô, ra được, và không đổi gì khi không có chỗ. Chạy trong Node, không cần trình duyệt: node tools/xuong_xe_test.mjs
// Phần xét đúng sai KHÔNG dùng lại actors/cho_dung.js: loang một lưới 12 cm từ chỗ xe tới chỗ đứng bằng chính Nav.collide và Nav.isWater.
import fs from 'node:fs';
import { nav, world, standable } from './reach_check.mjs';
import { Nav } from '../src/world/nav.js';
import { Player } from '../src/actors/player.js';
let sai = 0; const dung = (ok, m) => { console.log(ok ? '✓' : '✗', m); if (!ok) sai++; return ok; };
let nap = 0; // lần đặt lại vật lý xe: chỉ được tăng khi thật sự lên hay xuống
const nguoi = (N, x, z, yaw, mode = 'bike', o = {}) => Object.assign(Object.create(Player.prototype), { nav: N, pos: { x, z }, y: N.groundY(x, z, o.y ?? 0), yaw, mode, speed: 0, vx: 0, vz: 0, _col: { x: 0, z: 0 }, bikePos: { x, z, yaw, y: undefined }, ride: { reset() { nap++; } }, helmet: { visible: mode === 'bike' }, noRide: null, sync() {}, ...o });
const chup = (p) => JSON.stringify([p.pos, p.y, p.yaw, p.mode, p.speed, p.vx, p.vz, p.bikePos, p.helmet.visible, nap]);
const uot = (N, x, z, y) => N.isWater(x, z) && !N.deckAt(x, z, 0) && !(y > 0.7 && N.elevatedAt(x, z, y, 0) && N.eY > 0.7);
const dung1 = (N, x, z, y, r = 0.27) => { const q = { x, z }; N.collide(q, r, false, y); return Math.hypot(q.x - x, q.z - z) < 0.02 && !uot(N, x, z, y); };
// có lối người đi (vòng tròn 27 cm) từ (x0,z0) tới (x1,z1) trong vòng 2,6 m quanh xe không
function loang(N, x0, z0, x1, z1, y) {
  const S = 0.12, R = 22, seen = new Set(), k = (i, j) => (i + R) * 99 + j + R, at = (i, j) => [x0 + i * S, z0 + j * S], Q = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (dung1(N, ...at(i, j), y)) { Q.push([i, j]); seen.add(k(i, j)); } // chỗ xe có thể đang tì vào tường: bắt đầu từ các ô đứng được ngay quanh yên
  for (let h = 0; h < Q.length; h++) { const [i, j] = Q[h], [x, z] = at(i, j); if (Math.hypot(x - x1, z - z1) < 0.13) return true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (Math.abs(u) > R || Math.abs(v) > R || seen.has(k(u, v))) continue; const [p, q] = at(u, v); if (dung1(N, p, q, y)) { seen.add(k(u, v)); Q.push([u, v]); } } } return false;
}
const xet = (N, p, x, z, y) => { const a = p.pos.x, b = p.pos.z; return !Number.isFinite(a + b) ? 'không phải số' : uot(N, a, b, p.y) ? 'xuống nước' : !dung1(N, a, b, p.y) ? 'vướng tường' : Math.hypot(a - x, b - z) > 1.6 ? 'văng xa' : Math.abs(N.groundY(a, b, y) - y) > 0.45 ? 'lệch cao độ' : !loang(N, x, z, a, b, y) ? 'xuyên tường' : ''; };

// ----- 1. 48 chỗ của R6 (đầu xe quay để bên trái là mặt hồ), hai chiều -----
const R6 = JSON.parse(fs.readFileSync(new URL('./mau/r6_48_cho_xuong_xe.json', import.meta.url), 'utf8'));
for (const lat of [0, 1]) { const loi = []; for (const [x, z, yaw] of R6) { standable(x, z); const p = nguoi(nav, x, z, yaw + lat * Math.PI), y = p.y, r = p.toggleBike(), e = r !== 'off' ? r : xet(nav, p, x, z, y); if (e) loi.push([x, z, e]); } dung(R6.length === 48 && !loi.length, `48 chỗ sát kè của R6, ${lat ? 'chiều ngược' : 'mặt hồ bên trái'}: ${48 - loi.length}/48 xuống được, khô chân${loi[0] ? ' · hỏng đầu tiên ' + loi[0] : ''}`); }

// ----- 2. rải khắp bản đồ: xe sát tường, sát kè, trong ngõ, trước cửa hàng, trên cầu, chân dốc cầu, mép ô phố -----
{ let a = 7; const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const RD = world.roads.filter((r) => r.veh && !r.skip && r.len > 8), dem = {}, loi = {}, chat = {}; const thu = (nhom, x, z, yaw, y0 = 0) => {
    standable(x, z); const q = { x, z }; nav.collide(q, 0.42, false, y0); nav.collide(q, 0.42, false, y0); if (Math.hypot(q.x - x, q.z - z) > 1 || uot(nav, q.x, q.z, y0) || !dung1(nav, q.x, q.z, y0, 0.4)) return; const p = nguoi(nav, q.x, q.z, yaw, 'bike', { y: y0 }), y = p.y, truoc = chup(p), r = p.toggleBike(); dem[nhom] = (dem[nhom] || 0) + 1;
    if (r === 'chat') { chat[nhom] = (chat[nhom] || 0) + 1; if (chup(p) !== truoc) (loi[nhom] ||= []).push([q.x, q.z, 'từ chối mà vẫn đổi trạng thái']); return; } const e = r !== 'off' ? r : xet(nav, p, q.x, q.z, y); if (e) (loi[nhom] ||= []).push([+q.x.toFixed(2), +q.z.toFixed(2), +yaw.toFixed(2), e]); };
  const diem = (r, s, lat) => { const c = r.cum; let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++; const L = c[i + 1] - c[i] || 1, t = (s - c[i]) / L, dx = (r.p[i * 2 + 2] - r.p[i * 2]) / L, dz = (r.p[i * 2 + 3] - r.p[i * 2 + 1]) / L; return [r.p[i * 2] + dx * t * L - dz * lat, r.p[i * 2 + 1] + dz * t * L + dx * lat, Math.atan2(dx, dz)]; };
  for (let n = 0; n < 900; n++) { const r = RD[(rnd() * RD.length) | 0], [x, z, w] = diem(r, rnd() * r.len, (rnd() - 0.5) * (r.w + 9)); if (!r.elev) thu(r.w < 4.5 ? 'trong ngõ' : 'phố và vỉa hè', x, z, w + (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 0.9); }
  for (const r of RD.filter((q) => q.elev)) for (let n = 0; n < 9; n++) { const [x, z, w] = diem(r, n < 6 ? rnd() * r.len : (n & 1 ? r.len - rnd() * 14 : rnd() * 14), (rnd() - 0.5) * (r.w - 1.2)); if (nav.elevatedAt(x, z, Infinity)) thu(nav.eY > 0.7 ? 'trên cầu' : 'chân dốc cầu', x, z, w, nav.eY); }
  { const b = world.bounds; for (let n = 0; n < 150; n++) { const r = RD[(rnd() * RD.length) | 0]; if (r.elev) continue; const [x, z, w] = diem(r, rnd() * r.len, (rnd() - 0.5) * r.w); thu('mép ô phố', b.x0 + Math.round((x - b.x0) / 64) * 64 + 0.05, z, w); } }
  for (const w of world.water) if (w.bb[2] - w.bb[0] > 60) for (let n = 0; n < 24; n++) { const m = w.p.length / 2, i = ((rnd() * m) | 0) * 2, j = (i + 2) % w.p.length, dx = w.p[j] - w.p[i], dz = w.p[j + 1] - w.p[i + 1], L = Math.hypot(dx, dz) || 1, t = rnd(); for (const k of [1, -1]) { const x = w.p[i] + dx * t - (dz / L) * 0.47 * k, z = w.p[i + 1] + dz * t + (dx / L) * 0.47 * k, b = world.bounds; if (x > b.x0 + 8 && x < b.x1 - 8 && z > b.z0 + 8 && z < b.z1 - 8 && !nav.isWater(x, z)) thu('bờ hồ khác', x, z, Math.atan2(dx, dz) + (rnd() < 0.5 ? 0 : Math.PI)); } }
  for (const k in dem) dung(!loi[k] && dem[k] > 5 && (chat[k] || 0) <= dem[k] * 0.02, `${k}: ${dem[k]} chỗ, ${dem[k] - (chat[k] || 0)} xuống được, ${chat[k] || 0} chỗ báo chật${loi[k] ? ` · ${loi[k].length} hỏng, đầu tiên ${loi[k][0]}` : ''}`); }

// ----- 3. các thế khó dựng riêng -----
{ const the = () => { const N = new Nav({ roads: [], water: [], names: [], bounds: { x0: -100, z0: -100, x1: 100, z1: 100 } }), tuong = (L) => N.addChunk('t', new Float32Array(L.flatMap(([a, b, c, d]) => [a, b, c, d, 4])), new Float32Array(0)); return [N, tuong]; };
  let [N, T] = the(); T([[-0.45, -9, -0.45, 9], [0.45, -9, 0.45, 9]]); let p = nguoi(N, 0, 0, 0), r = p.toggleBike(); dung(r === 'off' && Math.abs(p.pos.x) < 0.16 && Math.abs(p.pos.z) > 0.9, `giữa hai bức tường cách nhau 0,9 m: lùi ra sau xe (${p.pos.x.toFixed(2)}, ${p.pos.z.toFixed(2)})`);
  [N, T] = the(); T([[-0.45, -0.9, -0.45, 0.9], [0.45, -0.9, 0.45, 0.9], [-0.45, 0.9, 0.45, 0.9], [-0.45, -0.9, 0.45, -0.9]]); p = nguoi(N, 0, 0, 0); let t = chup(p); r = p.toggleBike(); dung(r === 'chat' && chup(p) === t, `kẹt bốn phía: trả lời «${r}», người, xe, mũ, tốc độ, vật lý xe giữ nguyên`);
  [N, T] = the(); T([[0.5, -9, 0.5, 9]]); p = nguoi(N, 0, 0, 0); r = p.toggleBike(); dung(r === 'off' && p.pos.x < 0, `tường sát bên trái: xuống bên phải (${p.pos.x.toFixed(2)})`);
  [N, T] = the(); T([[0.5, 0.2, 0.52, 0.2], [0.52, 0.2, 0.52, 0.6]]); p = nguoi(N, 0, 0, 0); r = p.toggleBike(); dung(r === 'off' && dung1(N, p.pos.x, p.pos.z, 0) && loang(N, 0, 0, p.pos.x, p.pos.z, 0), 'cạnh góc tường: không lách xuyên góc');
  p = nguoi(N, 0, 0, 0, 'bike', { speed: 3.4 }); t = chup(p); dung(p.toggleBike() === 'fast' && chup(p) === t, 'xe còn chạy: vẫn không cho xuống');
  // xe dựng cách một bức tường 1,2 m: không được nhảy qua tường để lên, xe phải về phía người
  [N, T] = the(); T([[1, -9, 1, 9]]); p = nguoi(N, 0, 0, 0, 'walk'); p.bikePos = { x: 2, z: 0, yaw: 1, y: undefined }; r = p.toggleBike(); dung(r === 'on' && p.pos.x < 0.7, `lên xe khi xe ở bên kia tường: người vẫn ở bên này (${p.pos.x.toFixed(2)})`);
  p = nguoi(N, 0, 0, 0, 'walk'); p.bikePos = { x: -2, z: 0.5, yaw: 1, y: undefined }; r = p.toggleBike(); dung(r === 'on' && p.pos.x === -2 && p.yaw === 1, 'xe cùng phía, lối thông: bước tới chỗ xe như trước');
  [N, T] = the(); T([[-0.35, -9, -0.35, 9], [0.35, -9, 0.35, 9]]); p = nguoi(N, 0, 0, 0, 'walk'); p.bikePos = { x: 50, z: 0, yaw: 0 }; t = chup(p); r = p.toggleBike(); dung(r === 'chat' && chup(p) === t, 'khe hẹp 0,7 m: xe không vào được, nói cho biết chứ không nhét xe vào tường');
  p = nguoi(nav, R6[0][0], R6[0][1], R6[0][2]); const x0 = p.pos.x, z0 = p.pos.z; let xau = 0, xa = 0; for (let i = 0; i < 60; i++) { p.toggleBike(); if (uot(nav, p.pos.x, p.pos.z, p.y)) xau++; xa = Math.max(xa, Math.hypot(p.pos.x - x0, p.pos.z - z0)); } dung(!xau && xa < 1.6, `bấm F 60 lần liền sát kè: không xuống nước, không trôi đi (xa nhất ${xa.toFixed(2)} m)`);
  // chỗ có người, có ghế: tránh nếu còn chỗ khác, còn nếu quanh xe toàn ghế thì vẫn xuống được
  [N, T] = the(); p = nguoi(N, 0, 0, 0, 'bike', { vuong: (x) => x > 0.2 }); r = p.toggleBike(); dung(r === 'off' && p.pos.x < 0.2, 'bên trái có ghế, có người: xuống bên phải'); p = nguoi(N, 0, 0, 0, 'bike', { vuong: () => true }); dung(p.toggleBike() === 'off', 'quanh xe toàn ghế: vẫn xuống được, không khoá chân người chơi'); }

// ----- 4. dịch chỗ rồi để xe: không trên cầu Thê Húc, không trên nền đình, không trong sân đền, không dưới nước, và F vẫn gọi được xe -----
{ const solemn = JSON.parse(fs.readFileSync(new URL('../public/world/places.json', import.meta.url), 'utf8')).items.filter((i) => i.solemn), cam = (x, z) => solemn.some((s) => Math.hypot(x - s.x, z - s.z) < (s.id === 'quang_truong_ba_dinh' ? 150 : 100));
  for (const [ten, x, z, yaw, dao] of [['giữa cầu Thê Húc', 60.5, -217.7, -1.5, 1], ['sân đền Ngọc Sơn', 35.9, -207, -1.75, 1], ['trong đình Trấn Ba', 23.7, -186.9, 0, 1], ['trước nghi môn', 121, -211, -1.67], ['bờ đông', 97.3, -203.6, -1.94]]) {
    standable(x, z); const p = nguoi(nav, x, z, yaw, 'walk', { noRide: cam }); p.teleport(x, z, yaw); { const b = p.bikePos, x0 = p.pos.x, z0 = p.pos.z; standable(b.x, b.z); p.pos.x = b.x + 20; p.pos.z = b.z; if (p.xeXa) p.soatXe(); p.pos.x = x0; p.pos.z = z0; } const b = p.bikePos, xa = Math.hypot(b.x - x, b.z - z); standable(b.x, b.z); dung(!nav.isWater(b.x, b.z) && !nav.deckAt(b.x, b.z, 0.6) && !nav.floorAt(b.x, b.z) && dung1(nav, b.x, b.z, 0, 0.4) && (xa < 3) === !dao, `${ten}: xe để ở (${b.x.toFixed(1)}, ${b.z.toFixed(1)}), cách ${xa.toFixed(0)} m`); } }
console.log(sai ? `${sai} mục KHÔNG đạt` : 'đạt cả'); process.exit(sai ? 1 : 0);
