// Kiểm dòng xe trên đúng mã của game (src/actors/traffic-flow.js), không mở trình duyệt, dưới một phút.
// Đo ở năm nút lúc 17 giờ 54: chồng thân xe, cho lướt qua nhau, tốc độ, lưu lượng, kẹt, hiện ra biến mất trong tầm mắt; rồi người qua đường, vật cản giữa đường, đêm khuya, bán kính đô thị, bộ nhớ, tất định.
// Dùng: node tools/traffic_check.mjs [giây mỗi nút, mặc định 45] [xe máy 160] [ô tô 14]      (mã thoát 1 nếu lệch)
import fs from 'node:fs';
import { decodeWorld } from '../src/world/data.js';
import { Nav } from '../src/world/nav.js';
import { Flow, TY } from '../src/actors/traffic-flow.js';
import { Mang } from '../src/sim/mang.js';

const SEC = +(process.argv[2] || 45), Q = { traffic: +(process.argv[3] || 160), cars: +(process.argv[4] || 14) }, DT = 1 / 60;
const world = decodeWorld(JSON.parse(fs.readFileSync(new URL('../public/world/hanoi.json', import.meta.url))), { withBuildings: false }), nav = new Nav(world);
export const SPOTS = { 'Hàng Gai, Lương Văn Can': [-108, -468], 'Hàng Bài, Tràng Tiền': [109, 366], 'Bà Triệu, Lý Thường Kiệt': [-143, 616], 'Bà Triệu, Trần Hưng Đạo': [-199, 800], 'Điện Biên Phủ, Trần Phú': [-1200, -240] };
// số đo của mã cũ (bước ngẫu nhiên, 160 + 14 xe, 3 phút mỗi nút) để so
const OLD = JSON.parse(fs.readFileSync(new URL('./traffic_before.json', import.meta.url)));
let bad = 0; const check = (name, v, lo, hi, unit = '') => { const ok = v >= lo && v <= hi; console.log(`${ok ? '✓' : '✗'} ${name}: ${Math.round(v * 100) / 100}${unit} (cần ${lo} đến ${hi}${unit})`); if (!ok) bad++; };

const pen = (a, b) => { // độ lún của hai thân xe (hộp có hướng, SAT), 0 nếu không chạm
  const A = TY[a.type], B = TY[b.type], dx = b.x - a.x, dz = b.z - a.z, R = A.hl + B.hl + 0.6; if (dx * dx + dz * dz > R * R || Math.abs(a.y - b.y) > 2) return 0; const as = Math.sin(a.yaw), ac = Math.cos(a.yaw), bs = Math.sin(b.yaw), bc = Math.cos(b.yaw); let m = 1e9;
  for (const [ux, uz] of [[as, ac], [-ac, as], [bs, bc], [-bc, bs]]) { const o = A.hl * Math.abs(as * ux + ac * uz) + A.hw * Math.abs(-ac * ux + as * uz) + B.hl * Math.abs(bs * ux + bc * uz) + B.hw * Math.abs(-bc * ux + bs * uz) - Math.abs(dx * ux + dz * uz); if (o <= 0) return 0; if (o < m) m = o; } return m; };
const player = (x, z) => ({ pos: { x, y: 0, z }, y: 0, yaw: 0, speed: 0, mode: 'walk', bikePos: { x: 0, z: 0 }, wobble: 0 });
const start = (x, z, h, seed = 7, q = Q, py = 50) => { const F = new Flow(world, nav, q, seed), P = player(x, z); P.y = py; const cam = { x, z, fx: 0, fz: 1 }; F.warm(P, cam, h); return { F, P, cam, h }; }; // người chơi treo cao 50 m để không ai phải tránh

function measure(x, z, h, secs) {
  const S = start(x, z, h), { F, P, cam } = S; for (let i = 0; i < 1200; i++) F.run(DT, P, cam, h); for (const k in F.stats) F.stats[k] = 0;
  const on = new Set(); let hits = 0, over = 0, n = 0, v = 0, mv = 0, still = 0, jam = 0, ms = 0; const n0 = secs * 60, seen = new Set(), U = new Map(); let uturn = 0;
  for (let i = 0; i < n0; i++) {
    const c = process.cpuUsage(); F.run(DT, P, cam, h); const e = process.cpuUsage(c); ms += (e.user + e.system) / 1000; if (i % 6) continue; const A = F.agents, now = new Set(), G = new Map(), hit = new Set();
    for (const a of A) { n++; v += a.v; seen.add(a.id); if (a.dwell <= 0) mv += a.v < 0.3 ? 0 : 1; else still++; if (a.stuck > 15) jam++; const k = Math.floor(a.x / 10) * 65537 + Math.floor(a.z / 10); if (!G.has(k)) G.set(k, []); G.get(k).push(a); const q = U.get(a.id); if (q && Math.cos(a.yaw - q) < -0.85) uturn++; U.set(a.id, a.yaw); }
    for (const a of A) for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (const b of G.get((Math.floor(a.x / 10) + p) * 65537 + Math.floor(a.z / 10) + q) || []) { if (b.id <= a.id || pen(a, b) < 0.08) continue; const k = a.id * 1e6 + b.id; now.add(k); hit.add(a.id); hit.add(b.id); if (!on.has(k)) hits++; }
    over += hit.size; on.clear(); for (const k of now) on.add(k);
  }
  const m = secs / 60, s = F.stats; return { S, xe: Math.round((n * 6) / n0), chong: hits / m, chong_pct: (100 * over) / n, kmh: (v / n) * 3.6, dung_pct: 100 * (1 - (mv + still) / n), qua_nut: s.cross / m, luot: s.ghost, nhuong: s.force / m, ket: jam / (n0 / 6), bien_mat: s.pop, quay_dau: uturn, vuot_do: s.red, xong: s.done, khac: seen.size, ms: ms / n0 };
}
const t00 = performance.now(), rows = {}, only = process.env.NUT; let tot = { chong: 0, kmh: 0 }, k5 = 0;
for (const [nm, [x, z]] of Object.entries(SPOTS)) { if (only && !nm.includes(only)) continue; const r = measure(x, z, 17.9, SEC); delete r.S; const o = OLD[nm]; rows[nm] = { xe: r.xe, 'chồng/phút trước': o.chong, sau: +r.chong.toFixed(1), '% xe chồng trước': o.pct, 'sau ': +r.chong_pct.toFixed(2), 'km/h trước': o.kmh, 'sau  ': +r.kmh.toFixed(1), 'qua nút/phút trước': o.qua, 'sau   ': Math.round(r.qua_nut), 'cho lướt': r.luot, 'đứng %': +r.dung_pct.toFixed(1), 'kẹt tb': +r.ket.toFixed(1), 'ms/khung': +r.ms.toFixed(3) }; rows[nm].r = r; tot.chong += r.chong; tot.kmh += r.kmh; k5++; }
console.table(Object.fromEntries(Object.entries(rows).map(([k, { r, ...v }]) => [k, (void r, v)])));
for (const [nm, { r }] of Object.entries(rows)) { check(`${nm}: thân xe chồng nhau mỗi phút`, r.chong, 0, 40); check(`${nm}: phần xe đang chồng`, r.chong_pct, 0, 2, '%'); check(`${nm}: lướt qua nhau để gỡ kẹt`, r.luot / (SEC / 60), 0, 2, ' lần/phút'); check(`${nm}: tốc độ trung bình`, r.kmh, 9, 19, ' km/h'); check(`${nm}: hiện ra, biến mất, quay đầu tại chỗ trong tầm mắt`, r.bien_mat + r.quay_dau, 0, 0, ' lần'); check(`${nm}: xe kẹt quá 15 giây, trung bình`, r.ket, 0, 2.5, ' xe'); }
if (process.env.CHI_NUT) process.exit(bad ? 1 : 0);

// người bước đều qua đường, không nhìn xe: dòng xe phải tự tách
const midway = (F, x, z) => { const N = F.net, q = N.snap(x, z, 80, (e) => N.kind[e] <= 1 && N.len[e] > 60), o = [0, 0, 0, 0]; N.along(q.k, N.len[q.k >> 1] / 2, o); return { o: o.slice(), w: N.w[q.k >> 1], k: q.k }; };
function cross(x, z, pace, runs) {
  const A = start(x, z, 17.9, 11, Q, 0), { F, P, cam } = A, { o, w } = midway(F, x, z), W = w + 1.6; let hits = 0, passed = 0; const gaps = [];
  for (let r = 0; r < runs; r++) {
    const sd = r % 2 ? 1 : -1; P.pos.x = o[0] - ((o[3] * W) / 2) * sd; P.pos.z = o[1] + ((o[2] * W) / 2) * sd; P.yaw = Math.atan2(o[3] * sd, -o[2] * sd); P.speed = 0; for (let i = 0; i < 120; i++) F.run(DT, P, cam, 17.9); P.speed = pace; let mn = 9, d = 0, hit = 0;
    while (d < W) { P.pos.x += Math.sin(P.yaw) * pace * DT; P.pos.z += Math.cos(P.yaw) * pace * DT; d += pace * DT; const px = P.pos.x, pz = P.pos.z; F.run(DT, P, cam, 17.9); P.pos.x = px; P.pos.z = pz;
      for (const a of F.agents) { const dx = P.pos.x - a.x, dz = P.pos.z - a.z; if (dx * dx + dz * dz > 60) continue; const s = Math.sin(a.yaw), c = Math.cos(a.yaw), g = Math.hypot(Math.max(0, Math.abs(dx * s + dz * c) - TY[a.type].hl), Math.max(0, Math.abs(dx * c - dz * s) - TY[a.type].hw)) - 0.22; if (g < mn) mn = g; if (g < 0 && a.v > 0.3) hit = 1; if (g < 0.9 && a.v > 0.5) passed++; } }
    hits += hit; gaps.push(mn);
  } gaps.sort((a, b) => a - b); return { hits, med: gaps[gaps.length >> 1], p10: gaps[Math.floor(gaps.length / 10)], w, passed };
}
for (const [nm, x, z, pace] of [['Hàng Bài, bước đều 1,3 m/s', 40, 673, 1.3], ['Bà Triệu, người già 0,8 m/s', -170, 710, 0.8]]) { const r = cross(x, z, pace, 20); check(`Qua đường 20 lượt, ${nm} (rộng ${r.w} m): số lượt bị chạm`, r.hits, 0, 0); console.log(`  khe gần nhất trung vị ${r.med.toFixed(2)} m, một phần mười số lượt dưới ${r.p10.toFixed(2)} m`); }

{ // vật cản giữa đường: dòng tách ra, chậm lại, rồi hồi phục
  const { F, P, cam } = start(40, 673, 17.9, 5), { o, k } = midway(F, 40, 673), e = k >> 1, hw = F.net.w[e] / 2, x = o[0] - o[3] * hw * 0.45, z = o[1] + o[2] * hw * 0.45; // giữa nửa đường bên phải
  const flow = (secs) => { let v = 0, n = 0, thru = 0, touch = 0; const side = new Map(); for (let i = 0; i < secs * 60; i++) { F.run(DT, P, cam, 17.9); for (const a of F.agents) { const dx = a.x - x, dz = a.z - z, al = dx * o[2] + dz * o[3], la = -dx * o[3] + dz * o[2]; if (Math.abs(la) > hw || Math.abs(al) > 12) { side.delete(a.id); continue; } v += a.v; n++; const s = Math.sign(al), q = side.get(a.id); if (q && q !== s) thru++; side.set(a.id, s); const c = Math.cos(a.yaw), sn = Math.sin(a.yaw); if (Math.abs(dx * sn + dz * c) < TY[a.type].hl + 0.3 && Math.abs(dx * c - dz * sn) < TY[a.type].hw + 0.3) touch++; } } return { v: (v / Math.max(1, n)) * 3.6, thru: (thru * 60) / secs, touch }; };
  const a = flow(64); F.hazard(x, z, 0.6, 80); flow(8); const b = flow(64); F.hazard(x, z, 0.6, 0); flow(8); const c = flow(64); /* mỗi lần đo trọn một chu kỳ đèn */ console.log(`Vật cản ở Hàng Bài: trước ${a.v.toFixed(1)} km/h ${a.thru | 0} xe/phút, có vật ${b.v.toFixed(1)} km/h ${b.thru | 0} xe/phút, dọn rồi ${c.v.toFixed(1)} km/h ${c.thru | 0} xe/phút`);
  check('Vật cản: xe vẫn lách qua được', b.thru / Math.max(1, (a.thru + c.thru) / 2) /* so với trung bình trước và sau: một mẫu 64 giây có thể lệch nhau gấp đôi dù không có vật nào */, 0.45, 1.6, ' lần'); check('Vật cản: chậm lại quanh vật', b.v / a.v, 0.2, 0.92, ' lần'); check('Vật cản: khung hình xe đè lên vật', b.touch, 0, 0); check('Vật cản: dọn rồi thì hồi phục', c.v / a.v, 0.75, 1.5, ' lần');
}
{ // ghế đổ ngay trước mũi xe đang đứng: phải tự vòng qua, không đứng bấm còi mãi
  const { F, P, cam } = start(100, -384, 9, 5), o = [0, 0, 0, 0]; let lau = 0, tha = 0; const ghe = []; F.sim = { bus: { emit: (type, e) => ({ type, ...e }) }, g: { player: P, crowd: { people: [], folk: [], all: [] } }, by: { props: { near: () => ghe, push: (x, z, r, vx, vz) => { for (const g of ghe) if (Math.hypot(g.x - x, g.z - z) < r) { g.x += vx * 0.5; g.z += vz * 0.5; } } } } };
  for (let i = 0; i < 240 * 60; i++) { F.run(DT, P, cam, 9); if (i % 300 === 0 && ghe.length < 24) { const a = F.agents.find((q) => q.type < 3 && q.dwell <= 0 && q.s > 14 && F.net.len[q.route[q.i] >> 1] - q.s > 14 && Math.hypot(q.x - 100, q.z + 384) < 85 && !ghe.some((g) => Math.hypot(g.x - q.x, g.z - q.z) < 9)); if (a) { F.net.at(a.route, a.i, a.s + 1.75, a.lat, o); ghe.push({ id: `ghe:${tha++}`, x: o[0], z: o[1], y: 0, r: 0.24 }); a.v = 0; } } if (i % 30 === 0) for (const a of F.agents) if (a.blk && a.blk.vat && a.stuck > lau) lau = a.stuck; }
  console.log(`  ${tha} cái ghế rơi trước mũi xe: vòng qua ${F.stats.vong || 0} lượt, gạt vào lề ${F.stats.gat || 0} lượt`); check('Ghế đổ trước mũi xe đang đứng: xe chờ lâu nhất', lau, 0, 25, ' giây');
}
{ // đêm khuya: thưa, nhanh hơn, đèn nháy vàng
  const d = measure(109, 366, 23.6, 20); console.log(`23 giờ 36 ở Hàng Bài, Tràng Tiền: ${d.xe} xe, ${d.kmh.toFixed(1)} km/h`); check('Đêm khuya: xe còn lại', d.xe, 20, 75, ' xe'); check('Đêm khuya: đi nhanh hơn giờ cao điểm', d.kmh, rows['Hàng Bài, Tràng Tiền'] ? rows['Hàng Bài, Tràng Tiền'].r.kmh : 12, 32, ' km/h');
}
{ // sự kiện có nguyên nhân: vũng nước gần người, đồ rơi giữa đường, và áo mưa mặc so le
  const F = new Flow(world, nav, Q, 9), P = player(40, 673), cam = { x: 40, z: 673, fx: 0, fz: 1 }, h = 17.9; P.y = 50; F.warm(P, cam, h); const { o, k } = midway(F, 40, 673), hw = F.net.w[k >> 1] / 2, px = o[0] - o[3] * hw * 0.7, pz = o[1] + o[2] * hw * 0.7, ev = [], root = { type: 'do', id: 1 }, pushed = [], prop = { id: 'ghe:1', x: px + o[2] * 30, z: pz + o[3] * 30, y: 0, r: 0.2, from: root };
  const near = { x: o[0] - o[3] * (hw + 0.5), z: o[1] + o[2] * (hw + 0.5), pid: 'p1', path: { foot: true } }; F.sim = { bus: { emit: (type, e) => { ev.push({ type, ...e }); return ev[ev.length - 1]; } }, surface: (x, z) => ({ wet: 1, mu: 0.5, puddle: (x - px) ** 2 + (z - pz) ** 2 < 12 ? 0.9 : 0 }), g: { player: P, crowd: { people: [near], folk: [], all: [near] } }, by: { surface: {}, props: { near: () => [prop], push: (...a) => { pushed.push(a); prop.x = 9e3; } } } };
  let vp = 0, np = 0, v0 = 0, n0 = 0; F.rain = 0.7; const wear = []; for (let i = 0; i < 90 * 60; i++) { F.coat = Math.min(1, i / 1800); F.run(DT, P, cam, h); if (i % 600 === 0) wear.push(F.agents.filter((a) => a.wear).length); for (const a of F.agents) { const d = (a.x - px) ** 2 + (a.z - pz) ** 2; if (d < 12) { vp += a.v; np++; } else if (d < 900) { v0 += a.v; n0++; } } }
  const c = {}; for (const e of ev) c[e.type] = (c[e.type] || 0) + 1; console.log(`  sự kiện trong 90 giây: ${JSON.stringify(c)}; số người mặc áo mưa mỗi 10 giây: ${wear.join(' ')}`); check('Vũng nước: có người bị bắn, đúng người đứng cạnh', ev.filter((e) => e.type === 'bat_nuoc' && e.to === 'p1').length, 1, 60, ' lần'); check('Vũng nước: xe chạy chậm lại', (vp / Math.max(1, np)) * 3.6, 3, 19, ' km/h'); { const a = F.agents.find((q) => q.type < 3 && q.v > 4 && (q.x - 40) ** 2 + (q.z - 673) ** 2 < 6000); ev.length = pushed.length = 0; prop.x = a.x + Math.sin(a.yaw) * 1.6; prop.z = a.z + Math.cos(a.yaw) * 1.6; F.walkT = 0; for (let i = 0; i < 60; i++) F.run(DT, P, cam, h); const e = ev.find((q) => q.type === 'va'); check('Ghế đổ ngay trước bánh: có tiếng va, lần được về gốc, ghế bị hất đi', (e && e.from === root ? 1 : 0) + Math.min(1, pushed.length), 2, 2); } check('Áo mưa: mặc dần, không mặc cùng lúc', wear[2] > wear[0] && wear[wear.length - 1] > wear[2] ? 1 : 0, 1, 1);
}
{ // mạng, lai lịch, bộ nhớ, tất định
  const t0 = performance.now(), N = new Mang(world), t1 = performance.now(); check('Đồ thị: phần nút đi lại được lẫn nhau', (100 * N.main.reduce((a, b) => a + b, 0)) / N.n, 95, 100, '%'); console.log(`  dựng mạng ${(t1 - t0).toFixed(0)} ms, ${N.C.length} nút giao, ${N.sig.length} nút có đèn (suy đoán)`); let by = 0; for (const v of Object.values(N)) if (ArrayBuffer.isView(v)) by += v.byteLength; const { F } = start(109, 366, 17.9); for (const a of F.agents) by += a.route.byteLength + a.Q.byteLength; by += F.trips.H.byteLength + F.trips.O.byteLength; check('Bộ nhớ: bảng mạng đường và lộ trình', by / 1024, 0, 1024, ' KB');
  check('Xe nào cũng có việc, nơi đi, nơi đến', F.agents.filter((a) => a.viec && a.tu && a.toi).length / F.agents.length, 1, 1); let br = 0; for (const a of F.agents) for (let i = 1; i < a.route.length; i++) if (N.to(a.route[i - 1]) !== N.from(a.route[i])) br++; check('Lộ trình liền mạch', br, 0, 0, ' chỗ đứt'); const c = {}; for (const a of F.agents) c[a.viec] = (c[a.viec] || 0) + 1; console.log('  việc lúc 17 giờ 54:', Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  const sum = () => { const { F: G, P, cam } = start(-143, 616, 8, 3); for (let i = 0; i < 300; i++) G.run(DT, P, cam, 8); return G.agents.reduce((s, a) => s + a.x * 3 + a.z, 0); }; check('Tất định: hai lần chạy cùng hạt giống lệch nhau', Math.abs(sum() - sum()), 0, 0, ' m');
}
console.log(`${bad ? `${bad} chỗ lệch` : 'Đạt hết'} · ${((performance.now() - t00) / 1000).toFixed(0)} giây`); process.exit(bad ? 1 : 0);
