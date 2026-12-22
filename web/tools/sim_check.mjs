// Kiểm tra phần mô phỏng bằng số, không cần trình duyệt: node tools/sim_check.mjs
// Dựng 7 × 7 ô quanh phố cổ bằng đúng bộ sinh của game rồi hỏi: ai đi đâu giờ nào, có lặp lại đúng không, khuất đi rồi có còn đấy không.
import fs from 'node:fs';
import { decodeWorld, CS } from '../src/world/data.js';
import { buildContext } from '../src/world/gen/context.js';
import { genBuildings } from '../src/world/gen/buildings.js';
import { genProps } from '../src/world/gen/props.js';
import { resolveSites } from '../src/world/landmarks/sites.js';
import { Clock } from '../src/sim/clock.js';
import { Bus, MAXD } from '../src/sim/bus.js';
import { Memory, LifeSave } from '../src/sim/memory.js';
import { Life } from '../src/sim/life.js';
import { bio, kin } from '../src/sim/bio.js';
import { truyen } from '../src/game/noilai.js';
import { ACT, JOB } from '../src/sim/kinds.js';

let bad = 0; const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) bad++; };
const world = decodeWorld(JSON.parse(fs.readFileSync(new URL('../public/world/hanoi.json', import.meta.url), 'utf8'))), ctx = buildContext(world, resolveSites(world)), P = [162, -412], b = world.bounds, CX = Math.floor((P[0] - b.x0) / CS), CZ = Math.floor((P[1] - b.z0) / CS), loaded = new Map();
for (let cx = CX - 3; cx <= CX + 3; cx++) for (let cz = CZ - 3; cz <= CZ + 3; cz++) { const p = genProps(ctx, cx, cz, genBuildings(ctx, cx, cz)); loaded.set(cx * 1000 + cz, { cx, cz, venues: p.extra.venues, doors: p.extra.doors, folk: p.extra.folk }); }
const city = () => { const clock = new Clock(), bus = new Bus(clock), mem = new Memory(clock), life = new Life({ world, clock, bus, memory: mem }); life.chunks = loaded; return { clock, bus, mem, life }; };
const set = (g, h, day = 0, dt = 0) => g.clock.tick(dt, { h, day, dow: (4 + day) % 7, month: 9.55, speed: 24 / (24 * 360) });
const gather = (g, n = 60) => { const out = []; for (let i = 0; i < 400 && out.length < n; i++) { g.clock.play += 0.02; const t = g.life.next(P[0], P[1], true); if (t) { g.life.active.set(t.id, t); out.push(t); } } return out; };

{ // 0. vừa vào game (đồng hồ chơi còn bằng 0) là đã có cư dân, nhảy sang phố khác cũng vậy
  const A = city(); set(A, 7.6); const got = (x, z) => { const l = []; for (let i = 0; i < 40; i++) { const t = A.life.next(x, z, true); if (t) { A.life.active.set(t.id, t); l.push(t); } } return l; }, a = got(...P), c = got(P[0] - 200, P[1] - 200);
  ok(a.length >= 8 && c.length >= 8, `vừa vào game có ${a.length} cư dân, vừa sang phố khác có ${c.length}`);
}
{ // 1. người có danh tính, lặp lại đúng
  const A = city(), B = city(); set(A, 7.4); set(B, 7.4); const a = gather(A), c = gather(B);
  ok(a.length >= 12, `7:24 sáng thứ Sáu quanh Hàng Bè: ${a.length} dân phố đang có chuyến đi`);
  ok(a.map((t) => t.id).join() === c.map((t) => t.id).join() && a.every((t, i) => Math.abs(t.s - c[i].s) < 0.01), 'hai lần chơi khác nhau, cùng ngày giờ: đúng những người ấy ở đúng chỗ ấy');
  for (const t of a.slice(0, 6)) console.log(`    ${t.b.name}, ${t.b.age} tuổi, ${JOB[t.b.job].vi}: ${ACT[t.act].vi}, ${t.s.toFixed(0)}/${t.len.toFixed(0)} m`);
}
{ // 2. nhịp ngày: số người theo giờ, ngày nào gặp lại ai
  const row = []; let am = 0, night = 0; for (const h of [3, 5.5, 7.5, 10, 12, 15, 17.5, 19.8, 22, 23.5]) { const g = city(); set(g, h); const n = gather(g, 200).length; row.push(`${h}h:${n}`); if (h === 7.5) am = n; if (h === 3) night = n; } console.log('    ' + row.join('  ')); ok(am > 14 && night <= 3, 'sáng đông, ba giờ đêm vắng');
  const g0 = city(), g3 = city(); set(g0, 7.4, 0); set(g3, 7.4, 3); const s0 = new Set(gather(g0, 200).map((t) => t.id)), again = gather(g3, 200).filter((t) => s0.has(t.id)).length; ok(again >= 3, `ba hôm sau cùng giờ gặp lại ${again} người quen mặt`);
}
{ // 3. khuất mắt vẫn đi tiếp
  const g = city(); set(g, 7.4); const t = gather(g, 40).find((q) => q.len - q.s > 60 && q.dir > 0), a = { pid: t.id, trip: t, mood: null }; g.life.active.set(t.id, a); g.life.release(a); g.clock.tick(30, { h: 7.4 + 30 / 360, day: 0, dow: 4, month: 9.55, speed: 1 / 360 }); const p = g.life.onPaper(g.life.ledger.get(t.id)); ok(p && Math.abs(p.s - t.s - Math.max(0, 30 - t.wait) * t.v) < 1, `${t.b.name} khuất 30 giây, trên giấy đã đi thêm ${(p.s - t.s).toFixed(1)} m`);
}
{ // 4. đường đi thật sự liền
  const g = city(); set(g, 17.3); const L = gather(g, 80); let gap = 0, o = [], q = []; for (const t of L) for (let s = 0; s < t.len; s += 1) { g.life.pointAt(t, s, o); g.life.pointAt(t, Math.min(t.len, s + 1), q); gap = Math.max(gap, Math.hypot(q[0] - o[0], q[1] - o[1])); } ok(gap < 3.5, `${L.length} lộ trình, bước nhảy lớn nhất ${gap.toFixed(2)} m trên mỗi mét đi`);
  const t0 = performance.now(); let n = 0, D = []; for (const c of loaded.values()) for (let i = 0; i < c.doors.length; i += 5) D.push({ x: c.doors[i], z: c.doors[i + 1] }); D = D.filter((d) => Math.hypot(d.x - P[0], d.z - P[1]) < 260); for (let i = 0; i < 200; i++) if (g.life.legsOf(D[(i * 37) % D.length], D[(i * 101 + 7) % D.length])) n++; const ms = (performance.now() - t0) / 200; ok(n > 185 && ms < 1.5, `tìm đường: ${n}/200 thành công, ${ms.toFixed(2)} ms mỗi lần`);
}
{ // 5. bus: có nguyên nhân, không bão, không vòng
  const g = city(); set(g, 9); let n = 0; g.bus.on('coi', (e) => { n++; g.bus.emit('va', { x: e.x + 5, z: e.z, who: 'a' + n, from: e }); }).on('va', (e) => { n++; g.bus.emit('coi', { x: e.x + 5, z: e.z, who: 'b' + n, from: e }); }); g.bus.emit('coi', { x: 0, z: 0, who: 'minh' }); for (let i = 0; i < 50; i++) { g.clock.play += 0.02; g.bus.pump(); } ok(n === MAXD + 1, `phản ứng vòng tự tắt sau ${n} mắt xích`); const last = g.bus.log.at(-1); ok(g.bus.chain(last).at(-1).who === 'minh', `lần ngược về gốc: ${g.bus.why(last)}`);
  for (let i = 0; i < 500; i++) g.bus.emit('do', { x: i * 10, z: 0, who: 'x' + i }); ok(g.bus.pump() <= 12, 'mỗi khung không quá 12 việc');
  { const q = city(); set(q, 9); let shown = 0, total = 0, rnd = 1; const R = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647; q.bus.on('*', (e) => { total++; if (e.show) shown++; for (let i = 0; i < 3; i++) if (R() < 0.5 * q.bus.fade(e)) q.bus.emit('do', { x: R() * 900, z: R() * 900, who: 'p' + ((R() * 30) | 0), from: e }); }); for (let f = 0; f < 3600; f++) { q.clock.play += 1 / 60; if (R() < 2 / 60) q.bus.emit('coi_xe', { x: R() * 900, z: R() * 900, who: 'xe' }); q.bus.pump(); } ok(shown / 60 < 1.8, `một phút ầm ĩ: ${(total / 60).toFixed(1)} việc mỗi giây vào sổ, ${(shown / 60).toFixed(2)} việc được diễn`); }
}
{ // 6. trí nhớ, lưu rồi mở lại
  const st = new Map(), storage = { getItem: (k) => st.get(k) ?? null, setItem: (k, v) => st.set(k, v), removeItem: (k) => st.delete(k) }, g = city(); set(g, 9); const sv = new LifeSave(storage); sv.add('nho', { save: () => g.mem.pack(), load: (v) => g.mem.unpack(v) });
  const id = 'd:1:2:3'; for (let i = 0; i < 9; i++) g.mem.meet(id); ok(g.mem.level(id) === 0, 'một ngày không cày được thân quen'); set(g, 9, 1); g.mem.meet(id); g.mem.meet(id); g.mem.meet(id); ok(g.mem.level(id) === 1, 'hôm sau gặp lại: biết mặt'); g.mem.learn(id, 'bat_nuoc', { w: 0.7 }); g.mem.like(id, -0.4); ok(sv.save(), 'lưu được');
  const g2 = city(); set(g2, 9, 2); const s2 = new LifeSave(storage); s2.add('nho', { save: () => g2.mem.pack(), load: (v) => g2.mem.unpack(v) }); ok(g2.mem.level(id) === 1 && g2.mem.recall(id, 'bat_nuoc'), 'mở lại vẫn nhớ hôm qua bị bắn nước'); set(g2, 9, 120); ok(!g2.mem.recall(id, 'bat_nuoc') && g2.mem.level(id) === 1, 'bốn tháng sau quên chuyện nước, vẫn nhớ mặt');
  st.set('hn-life-v1', '{hỏng'); ok(new LifeSave(storage).old === null, 'bản lưu hỏng thì bắt đầu lại, không sập');
}
{ // 7. truyện chính: đóng game ở chương nào thì mở lại đúng chương ấy
  const moi = { v: 1, ch: 0, got: {}, seen: {}, hint: {}, miss: {}, tea: {} }, sai = []; for (let ch = 0; ch <= 6; ch++) if (truyen(JSON.parse(JSON.stringify({ ...moi, ch })), moi).ch !== ch) sai.push(ch); ok(!sai.length, `bảy chương truyện, mở lại đúng chương ${sai.length ? 'SAI ' + sai : ''}`);
  ok(truyen({ ...moi, ch: 3, seen: { het: 1 } }, moi).ch === 6 && truyen(null, moi) === moi, 'đã xem cảnh cuối thì không bị kéo lùi; không có bản lưu thì bắt đầu mới');
}
{ const n = new Map(); for (let i = 0; i < 4000; i++) { const q = bio(`d:9:9:${i}`); n.set(q.job, (n.get(q.job) || 0) + 1); if (q.age < 5 || q.age > 90 || !q.name) bad++; } console.log('    ' + [...n].map(([k, v]) => `${JOB[k].vi} ${(v / 40).toFixed(0)}%`).join(', ')); }
{ const F = {}; let homeless = 0; for (let i = 0; i < 300; i++) for (const k of kin(`d:9:9:${i}`)) { F[k.la] = (F[k.la] || 0) + 1; if (!kin(k.id).some((q) => q.id === `d:9:9:${i}`)) homeless++; } ok(!homeless && F.vochong > 10 && F.con > 30, `người nhà nhận nhau hai chiều: ${JSON.stringify(F)}`); }
{ const g = city(); set(g, 9.5); let seats = 0, here = 0; for (const c of loaded.values()) for (let i = 0; i < c.folk.length; i += 8) { const f = c.folk; seats++; const s = g.life.sitter(f[i], f[i + 2], f[i + 5], f[i + 6], f[i + 7]); if (s) here++; } ok(here / seats > 0.6 && here / seats < 0.95, `hôm nay ${here}/${seats} chỗ có chủ`); }
console.log(bad ? `HỎNG ${bad}` : 'mô phỏng: tất cả đạt'); process.exit(bad ? 1 : 0);
