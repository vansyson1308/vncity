// Kiểm tra đồ vật vỉa hè, không cần trình duyệt: khung hình thất thường, chồng ghế, bản lưu, và ghế có đúng chỗ người ngồi không.
// Dùng: node tools/props_check.mjs [số khung mỗi lượt ngẫu nhiên]
import fs from 'node:fs';
import { decodeWorld, CS } from '../src/world/data.js';
import { Nav } from '../src/world/nav.js';
import { buildContext } from '../src/world/gen/context.js';
import { genGround } from '../src/world/gen/ground.js';
import { genBuildings } from '../src/world/gen/buildings.js';
import { genProps } from '../src/world/gen/props.js';
import { resolveSites } from '../src/world/landmarks/sites.js';
import { MON, MON_N, HINH, YEN } from '../src/world/gen/life.js';
import { STALL } from '../src/story/frames.js';
import { DoVat, DO, THAN, CAP } from '../src/sim/dovat.js';
import { rng } from '../src/core/util.js';

let bad = 0; const ok = (c, s) => { console.log(`${c ? 'đạt ' : 'HỎNG'} ${s}`); if (!c) bad++; }, KIEU = Object.keys(DO);
const N = +process.argv[2] || 20000, T0 = performance.now();

// ----- sân thử: nền có bó vỉa cao 16 cm, bốn bức tường quây lại, hai bức mỏng ở giữa -----
const W = 9, TUONG = [[-W, -W, W, -W], [W, -W, W, W], [W, W, -W, W], [-W, W, -W, -W], [-3, -4, -3, 4], [2, -6, 6, -2]];
const san = { groundY: (x) => (x > 1 ? 0.16 : x < 0.75 ? 0 : ((x - 0.75) / 0.25) * 0.16), eachSeg: (x, z, r, fn) => TUONG.forEach((s) => fn(new Float32Array([...s, 6]), 0)) };
const cat = (a, b, c, d, s) => { const [x0, z0, x1, z1] = s, k = (p, q, r, u, v, w) => (r - p) * (w - q) - (u - q) * (v - p), s1 = k(a, b, c, d, x0, z0), s2 = k(a, b, c, d, x1, z1), s3 = k(x0, z0, x1, z1, a, b), s4 = k(x0, z0, x1, z1, c, d); return s1 * s2 < 0 && s3 * s4 < 0; };

// 1. khung hình dài ngắn thất thường (1/144 tới 1/20 giây), người và xe lao qua liên tục
{ let xuyen = 0, lun = 0, no = 0, nan = 0, ra = 0, vmax = 0, ms = 0, k = 0, wmax = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const r = rng(seed * 7919), D = new DoVat(san, { max: 90, tam: 40 }); for (let i = 0; i < 80; i++) { const kind = KIEU[i % KIEU.length]; let x, z, n = 0; do { x = r() * 16 - 8; z = r() * 16 - 8; } while (n++ < 60 && (Math.abs(x + 3) < 0.7 && Math.abs(z) < 4.7 || Math.abs((x - 2) - (z + 6)) < 1.2 && x > 1 && x < 7 && z < -1 || [...D.ds.values()].some((o) => Math.hypot(o.x - x, o.z - z) < 0.62))); D.them(`${i}`, kind, x, z, { yaw: r() * 6 }); } D.quanh(0, 0);
    let bx = -8, bz = 0, ang = 0, v = 0, t = 0; const truoc = new Map();
    for (let f = 0; f < N; f++) {
      const dt = 1 / 144 + r() ** 3 * (1 / 20 - 1 / 144); t += dt; if (f % 240 === 0) { ang = r() * 6.283; v = 2 + r() * 11; bx = -Math.sin(ang) * 8; bz = -Math.cos(ang) * 8; } bx += Math.sin(ang) * v * dt; bz += Math.cos(ang) * v * dt; if (Math.abs(bx) < 8.5 && Math.abs(bz) < 8.5) D.than('xe', f % 480 < 240 ? THAN.xe : THAN.nguoi, bx, 0.02, bz, ang, Math.sin(ang) * v, Math.cos(ang) * v);
      if (f % 900 === 0) for (const o of D.ds.values()) if (o.b >= 0 && r() < 0.3) D.da(o, r() * 2 - 1, r() * 2 - 1, D.hinh(o).m * r() * 9, r());
      for (const o of D.ds.values()) if (o.b >= 0) truoc.set(o, [D.w.P[o.b * 3], D.w.P[o.b * 3 + 2]]);
      const q = performance.now(); const buoc = D.update(dt, t); ms += performance.now() - q; k++;
      for (const [o, p] of truoc) { const i = o.b * 3; if (o.b < 0) continue; const x = D.w.P[i], y = D.w.P[i + 1], z = D.w.P[i + 2], s = Math.hypot(D.w.V[i], D.w.V[i + 1], D.w.V[i + 2]); if (!Number.isFinite(x + y + z)) { nan++; continue; } for (const g of TUONG) if (cat(p[0], p[1], x, z, g)) { xuyen++; if (process.env.SOI) console.log('xuyên', o.kind, 'khung', f, 'dt', dt.toFixed(4), 'từ', p, 'tới', [x, y, z], 'v', [...D.w.V.slice(i, i + 3)], 'xe', bx.toFixed(2), bz.toFixed(2)); } if (Math.abs(x) > W || Math.abs(z) > W) ra++; if (y < san.groundY(x) - 0.12) lun++; if (y > 6) no++; if (buoc) vmax = Math.max(vmax, s); wmax = Math.max(wmax, D.w.stat.awake); }
    } }
  ok(vmax < 8.01 && !nan && !xuyen && !ra && !lun && !no, `6 lượt × ${N} khung thất thường, 80 món: xuyên tường ${xuyen}, ra ngoài ${ra}, lọt đất ${lun}, bay quá 6 m ${no}, NaN ${nan}; nhanh nhất ${vmax.toFixed(1)} m/s, thức nhiều nhất ${wmax}, ${(ms / k).toFixed(3)} ms một khung`); }

// 2. chồng đồ đứng yên, chồng ghế lồng đổ thì bung ra mà không mất chiếc nào
{ const D = new DoVat(san, { max: 60, tam: 40 }); for (let i = 0; i < 4; i++) D.them(`k${i}`, 'ket', 5, 5, { y: 0.16 + i * 0.245 }); for (let i = 0; i < 3; i++) D.them(`b${i}`, 'ban', 5, 2, { y: 0.16 + i * 0.432 }); const g = D.them('g', 'ghe', 7, 3, { n: 8 }); D.quanh(5, 3); for (const o of D.ds.values()) if (o.b >= 0) D.w.wake(o.b); for (let i = 0; i < 900; i++) D.update(1 / 60, i / 60);
  let lech = 0; for (const o of D.ds.values()) if (!o.trong) lech = Math.max(lech, Math.hypot(o.x - o.nha.x, o.y - o.nha.y, o.z - o.nha.z)); ok(lech < 0.05 && D.w.stat.awake === 0, `chồng 4 két, 3 bàn, 8 ghế lồng đứng yên 15 giây: lệch nhiều nhất ${(lech * 1000).toFixed(1)} mm, còn thức ${D.w.stat.awake}`);
  D.da(g, -1, 0, 26, 0.2); for (let i = 0; i < 900; i++) D.update(1 / 60, 20 + i / 60); const roi = [...D.ds.values()].filter((o) => o.kind === 'ghe' && !o.trong).length; ok(roi > 1 && D.ds.size === 15, `đá đổ chồng 8 ghế: bung thành ${roi} cụm, vẫn đủ ${D.ds.size}/15 món`); }

// 3. tay: nhấc, đặt, lồng, chỗ vướng tường thì từ chối
{ const D = new DoVat(san, { max: 60, tam: 40 }); D.them('a', 'ghe', 5, 5); D.them('b', 'ghe', 6, 5); D.quanh(5, 5); const o = D.nhac(D.ds.get('a'), 'minh'), t1 = D.thu(o, 8.95, 0, 0, 0.16).cach, t2 = D.thu(o, 4, 3, 0, 0.16).cach, r = D.dat(o, 6, 5, 0, 0.16); ok(t1 === false && t2 === 'nen' && r === 'long' && o.trong === D.ds.get('b'), `đặt sát tường: ${t1}, chỗ trống: ${t2}, lên ghế khác: ${r}`); const c = D.nhac(D.ds.get('b'), 'minh'); ok(c === o && !D.ds.get('b').gop.length, 'nhấc từ chồng: lấy chiếc trên cùng'); }

// 4. lưu rồi nạp: đúng chỗ, hôm sau thì về chỗ cũ, không quá hạn mức
{ const dung = () => { const D = new DoVat(san, { max: 60, tam: 40 }); for (let i = 0; i < 20; i++) D.them(`m${i}`, KIEU[i % KIEU.length], (i % 5) * 1.4 + 2.2, Math.floor(i / 5) * 1.6 + 1); D.quanh(4, 3); return D; }, A = dung(); for (let i = 0; i < 900; i++) { if (i < 200) A.than('xe', THAN.xe, 4, 0.16, i * 0.06 - 2, 0, 0, 3.6); A.update(1 / 60, i / 60); } const s = JSON.parse(JSON.stringify(A.luu())), B = dung(); B.nap(s); for (const o of B.ds.values()) B.gio(o); let sai = 0; for (const o of A.ds.values()) { const p = B.ds.get(o.id); if (A.lech.has(o.id)) sai = Math.max(sai, Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z)); } ok(s.length > 3 && sai < 0.02, `lưu ${s.length}/20 món lệch chỗ (${JSON.stringify(s).length} byte), nạp lại sai nhiều nhất ${(sai * 1000).toFixed(0)} mm`);
  const C = dung(); C.ngay = 1; C.nap(s); let ve = 0; for (const o of C.ds.values()) if (!C.gio(o)) ve++; ok(ve === 20, `sang hôm sau: ${ve}/20 món ở chỗ gốc`); const E = dung(); for (let i = 0; i < 700; i++) { E.lech.set(`x${i}`, [0, 0, 0, 0, 0, 0, 1, 0]); } E.nho(Object.assign(E.ds.get('m0'), { x: 7 })); ok(E.lech.size <= CAP + 300, 'hạn mức'); const F = dung(); F.nap(E.luu()); ok(F.lech.size <= CAP, `nạp tối đa ${F.lech.size} món`); F.nap('hỏng'); F.nap([[1, 2], null]); ok(F.lech.size === 0, 'bản lưu hỏng thì bỏ qua'); }

// 5. phố thật: 9 ô quanh phố cổ. Ghế trùng khít chỗ ngồi, mã không trùng, hình nào cũng có, không món nào nằm trong tường
{ const S = new URL('../public/world/hanoi.json', import.meta.url), world = decodeWorld(JSON.parse(fs.readFileSync(S, 'utf8'))), ctx = buildContext(world, resolveSites(world)), nav = new Nav(world), B = world.bounds; let mon = 0, ngoi = 0, coGhe = 0, trung = 0, la = 0, nhieu = 0; const D = new DoVat(nav, { max: 150, tam: 60 }), cx0 = Math.floor((-110 - B.x0) / CS), cz0 = Math.floor((-460 - B.z0) / CS), R = (v) => Math.round(v * 10);
  for (let cx = cx0 - 1; cx <= cx0 + 1; cx++) for (let cz = cz0 - 1; cz <= cz0 + 1; cz++) { const b = genBuildings(ctx, cx, cz), p = genProps(ctx, cx, cz, b), g = genGround(ctx, cx, cz); nav.addChunk(cx * 1000 + cz, b.col, g.shore, p.extra.walls); const q = p.extra.props, F = p.extra.folk; if (!q) { la++; continue; } nhieu = Math.max(nhieu, q.length / MON_N); const ghe = new Set(); for (let i = 0; i < q.length; i += MON_N) { const k = MON[q[i]]; if (!k || !HINH[k] || !DO[k]) la++; mon++; if (k === 'ghe') ghe.add(`${R(q[i + 1])},${R(q[i + 3])}`); const id = `${k}:${R(q[i + 1])}:${R(q[i + 3])}:${R(q[i + 2])}`; if (D.ds.has(id)) trung++; else D.them(id, k, q[i + 1], q[i + 3], { y: q[i + 2], yaw: q[i + 4], n: q[i + 9] }); } if (F) for (let i = 0; i < F.length; i += 8) if ([1, 2, 13, 15].includes(F[i + 4])) { ngoi++; if (ghe.has(`${R(F[i])},${R(F[i + 2])}`)) coGhe++; } }
  ok(!la && mon > 500, `${mon} món trong 9 ô, ô nhiều nhất ${nhieu}, loại lạ ${la}, mã trùng ${trung}`); ok(trung <= mon * 0.002, 'mã món gần như không trùng'); console.log(`     người ngồi có ghế đúng chỗ: ${coGhe}/${ngoi}`); ok(coGhe >= ngoi * 0.95, 'ai ngồi cũng có ghế');
  let gan = 0; D.quanh(-110, -460); const n0 = D.n; for (const o of D.ds.values()) if (o.b >= 0) D.w.wake(o.b); const goc = new Map(); for (const o of D.ds.values()) goc.set(o, [o.x, o.z]); for (let i = 0; i < 600; i++) D.update(1 / 60, i / 60); let xe = 0, roi = 0; for (const [o, p] of goc) if (o.b >= 0) { const d = Math.hypot(o.x - p[0], o.z - p[1]); if (d > 0.12) xe++; if (o.do && o.L.shape !== 2) roi++; gan++; } ok(xe <= gan * 0.05 && roi <= gan * 0.03, `đánh thức ${n0} món quanh một điểm phố thật, 10 giây sau: xê dịch quá 12 cm ${xe}, đổ ${roi}, còn thức ${D.w.stat.awake}`); }

// 6. quán của truyện để yên: vùng chừa trong life.js phải trùng chỗ quán trong story/stall.js
ok(Math.hypot(YEN[0] - STALL.x, YEN[1] - STALL.z) < 3, `vùng yên của quán bà Nụ cách STALL ${Math.hypot(YEN[0] - STALL.x, YEN[1] - STALL.z).toFixed(2)} m`);
console.log(bad ? `còn ${bad} chỗ hỏng` : `đồ vật: đạt hết, ${((performance.now() - T0) / 1000).toFixed(1)} giây`); process.exit(bad ? 1 : 0);
