// Kiểm thân thể đám đông bằng số, không cần trình duyệt: node tools/body_check.mjs
// 1 hoạt hình (chân không trượt, tay với tới được, vòng khép kín) · 2 chuyển dáng mượt · 3 đầu quay · 4 quần áo theo nghề, mùa · 5 nhân vật truyện giữ nguyên dáng · 6 cả phố chạy thật
import fs from 'node:fs';
import * as THREE from 'three';
import { loadGlb } from './glb_node.mjs';
import { bodyGeometry, rigOf } from '../src/actors/humans.js';
import { B, NB, CLIPS, SITTING, bakeClips } from '../src/actors/pose.js';
import { play, frames, gaze, MAXTURN, seated, walking } from '../src/actors/play.js';
import { GEAR } from '../src/actors/gear.js';
import { Crowd } from '../src/actors/crowd.js';
import { Nav } from '../src/world/nav.js';
import { decodeWorld, CS } from '../src/world/data.js';
import { buildContext } from '../src/world/gen/context.js';
import { genBuildings } from '../src/world/gen/buildings.js';
import { genProps } from '../src/world/gen/props.js';
import { resolveSites } from '../src/world/landmarks/sites.js';
import { Clock } from '../src/sim/clock.js';
import { Bus } from '../src/sim/bus.js';
import { Memory } from '../src/sim/memory.js';
import { Life } from '../src/sim/life.js';
import { bio } from '../src/sim/bio.js';
import { JOB } from '../src/sim/kinds.js';

let bad = 0, rnd = 7; const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) bad++; }; Math.random = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647; // gieo cố định để lần nào cũng ra cùng kết quả
const lod = await loadGlb(new URL('../public/models/human_lod.glb', import.meta.url).pathname), full = await loadGlb(new URL('../public/models/human.glb', import.meta.url).pathname), thua = await loadGlb(new URL('../public/models/human_far.glb', import.meta.url).pathname);
const rig = rigOf(lod, full), bk = bakeClips(rig), D = bk.data, C = Object.fromEntries(CLIPS.map((c) => [c.name, c]));
const J = (row, b) => { const f = Math.floor(row), k = row - f, o = (f * NB + b) * 8 + 4, q = o + (k ? NB * 8 : 0); return [0, 1, 2].map((i) => D[o + i] + (D[q + i] - D[o + i]) * k); }, Q = (row, b) => { const o = (Math.round(row) * NB + b) * 8; return [0, 1, 2, 3].map((i) => D[o + i]); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

{ // 1. hoạt hình
  const old = ['walk', 'stand', 'sit', 'tea', 'phone', 'talk', 'work', 'lean', 'sitphone', 'sitwork'], want = ['vay', 'giatminh', 'chay_chedau', 'chedau', 'duongsinh', 'quet', 'rot', 'chi', 'nhat', 'be', 'khoatay', 'chupanh', 'quat', 'ngoixuong'];
  ok([...old, ...want].every((n) => C[n]), `${CLIPS.length} đoạn, đủ mười tên cũ và ${want.length} đoạn mới (${bk.rows} hàng khung, ${(D.byteLength / 1024) | 0} KB)`);
  // chân trụ đứng yên so với mặt đất: thân tiến bao nhiêu thì bàn chân chạm đất lùi bấy nhiêu
  for (const [n, L] of Object.entries(bk.stride)) { const [r0, N] = bk.ranges[n]; let worst = 0, sum = 0, k = 0; for (let i = 0; i < N; i++) { const low = ['L_Foot', 'L_Toe0', 'R_Foot', 'R_Toe0'].map((b) => [J(r0 + i, B[b]), J(r0 + i + 1, B[b]), b]).map(([p, q, b]) => ({ y: p[1] - (b.endsWith('Foot') ? 0.1 : 0.0), dz: q[2] - p[2] })).sort((a, b) => a.y - b.y)[0], slip = Math.abs(low.dz + L / N); if (low.y > 0.03) continue; // đang bay: không chân nào chạm đất
      worst = Math.max(worst, slip * N / L); sum += slip * N / L; k++; } ok(sum / k < 0.09, `${n}: bước ${L.toFixed(2)} m, chân trụ trượt trung bình ${((sum / k) * 100).toFixed(1)}% quãng đi, chỗ tệ nhất ${(worst * 100).toFixed(0)}%`); }
  let gap = 0, gn = '', low = 9, ln = '', arm = 0, an = '', nan = 0, jump = 0, jn = ''; for (const c of CLIPS) { const [r0, N] = bk.ranges[c.name]; for (let b = 0; b < NB - 2; b++) { if (!c.once) { const g = dist(J(r0, b), J(r0 + N, b)); if (g > gap) { gap = g; gn = c.name; } } for (let i = 0; i <= N; i++) { const p = J(r0 + i, b); if (!p.every(Number.isFinite)) nan++; if (b >= B.L_Thigh && p[1] < low) { low = p[1]; ln = c.name; } if (i) { const v = dist(p, J(r0 + i - 1, b)) / (c.dur / N); if (!c.loco && v > jump) { jump = v; jn = c.name; } } } }
    for (const s of ['L_', 'R_']) for (let i = 0; i < N; i++) { const e = Math.abs(dist(J(r0 + i, B[s + 'UpperArm']), J(r0 + i, B[s + 'Forearm'])) - rig.rest[B[s + 'UpperArm']].distanceTo(rig.rest[B[s + 'Forearm']])); if (e > arm) { arm = e; an = c.name; } } }
  ok(!nan && gap < 0.012, `đoạn lặp khép kín: chỗ hở lớn nhất ${(gap * 1000).toFixed(1)} mm (${gn})`); ok(low > -0.03, `không ai lún chân: khớp thấp nhất ${(low * 100).toFixed(1)} cm (${ln})`); ok(arm < 0.012, `cánh tay không bị kéo dài: lệch ${(arm * 1000).toFixed(1)} mm (${an})`); ok(jump < 4, `tay chân không giật: nhanh nhất ${jump.toFixed(1)} m/s (${jn})`);
  const hs = bk.ranges.sit[0], hq = bk.ranges.ngoixuong; ok(dist(J(hq[0] + hq[1] - 1, 0), J(hs, 0)) < 0.05 && dist(J(hq[0], 0), J(bk.ranges.stand[0], 0)) < 0.05, 'ngồi xuống: đầu đoạn khớp dáng đứng, cuối đoạn khớp dáng ngồi');
}
// chạy một người qua chuỗi yêu cầu, đo khớp nào đi nhanh nhất giữa hai khung hình 1/30 giây
const run = (list, dt = 1 / 30) => { const a = { scale: 1, phase: 0.3, yaw: 0 }, F = [0, 0, 0]; let prev = null, top = 0, tn = '', hist = []; for (const [want, sec, v = 0] of list) for (let t = 0; t < sec; t += dt) { play(a, want, dt, v * dt, v, bk.stride); frames(a, bk.ranges, false, F); const P = [B.Pelvis, B.Head, B.L_Hand, B.R_Hand, B.L_Foot, B.R_Foot].map((b) => { const p = J(F[0], b); if (F[2] <= 0) return p; const q = J(F[1], b); return p.map((x, i) => x + (q[i] - x) * F[2]); }); if (prev) P.forEach((p, i) => { const d = dist(p, prev[i]) / dt; if (d > top) { top = d; tn = `${a.p}→${a.c}`; } }); prev = P; hist.push([a.c, a.w]); } return { top, tn, hist, a }; };
{ // 2. chuyển dáng
  const S = CLIPS.filter((c) => !c.loco && c.name !== 'ngoixuong').map((c) => c.name); let top = 0, tn = ''; for (const x of S) for (const y of ['stand', 'sit', 'vay', 'khoatay']) { const r = run([[x, 1.2], [y, 2.6], ['walk', 1, 1.2]]); if (r.top > top) { top = r.top; tn = `${x}, ${y}: ${r.tn}`; } }
  ok(top < 9, `${S.length * 4} chuỗi đổi dáng: bàn tay, bàn chân, hông, đầu không khớp nào vọt quá ${top.toFixed(1)} m/s (${tn})`);
  const r = run([['stand', 1], ['tea', 3], ['stand', 3]]), seq = [...new Set(r.hist.map((h) => h[0]))]; ok(seq.join() === 'stand,ngoixuong,tea' && r.a.c === 'stand' && r.hist.filter((h) => h[0] === 'ngoixuong').length > 40, 'đứng xuống ghế và ngược lại đều đi qua đoạn ngồi xuống');
  const w = run([['walk', 2, 1.2], ['walk', 1, 0.6], ['stand', 1]]); ok(w.top < 4.2, `đang đi chậm dần rồi đứng: khớp nhanh nhất ${w.top.toFixed(1)} m/s`);
  ok(seated('vay') === 'ngoi_vay' && walking('vay') === 'di_vay' && seated('duongsinh') === null && SITTING.has('tea'), 'cùng một tên, người ngồi vẫy kiểu ngồi, người đi vẫy kiểu đi');
}
{ // 3. đầu
  const a = { yaw: 0 }; let top = 0, max = 0, t90 = 0, back = 0; for (let i = 0; i < 90; i++) { const h = a.hy || 0; gaze(a, 1.1, 0, 1 / 60); top = Math.max(top, Math.abs(a.hy - h) * 60); if (!t90 && a.hy > 0.95) t90 = i / 60; } for (let i = 0; i < 200; i++) { gaze(a, 2.2, 0, 1 / 60); max = Math.max(max, a.hy); } for (let i = 0; i < 90; i++) gaze(a, 2.9, 0, 1 / 60); back = Math.abs(a.hy); ok(max <= MAXTURN + 1e-6 && MAXTURN < 1.23 && top <= 5.01 && back < 0.02, `đầu quay tối đa ${((max * 180) / Math.PI).toFixed(0)} độ, nhanh nhất ${top.toFixed(1)} rad/s, gần tới nơi sau ${t90.toFixed(2)} giây, chuyện sau lưng thì không ngoái gãy cổ`);
}
// ----- cả phố, không vẽ -----
const world = decodeWorld(JSON.parse(fs.readFileSync(new URL('../public/world/hanoi.json', import.meta.url), 'utf8'))), nav = new Nav(world), ctx = buildContext(world, resolveSites(world)), P0 = [162, -412], b = world.bounds, CX = Math.floor((P0[0] - b.x0) / CS), CZ = Math.floor((P0[1] - b.z0) / CS), loaded = new Map();
for (let cx = CX - 2; cx <= CX + 2; cx++) for (let cz = CZ - 2; cz <= CZ + 2; cz++) { const g = genBuildings(ctx, cx, cz), p = genProps(ctx, cx, cz, g); if (g && g.col) nav.addChunk(cx * 1000 + cz, g.col, new Float32Array(0)); loaded.set(cx * 1000 + cz, { cx, cz, x: b.x0 + (cx + 0.5) * CS, z: b.z0 + (cz + 0.5) * CS, venues: p.extra.venues, doors: p.extra.doors, folk: p.extra.folk }); }
const scene = { add() {} }, weather = { month: 9.6, v: { over: 0.1 } };
const city = (h, { month = 9.6, cold = 0, rain = 0, coat = 0, dow = 4, day = 0, over = 0.1 } = {}) => { const clock = new Clock(), life = new Life({ world, clock, bus: new Bus(clock), memory: new Memory(clock) }), c = new Crowd(scene, world, nav, lod, { crowd: 55, name: 'medium', shadow: 0 }, null, full, thua); life.chunks = loaded; c.life = life; c.chunks = { loaded }; c.cold = cold; c.rain = rain; c.coat = coat; c.weather = { month, v: { over } }; void weather;
  const g = { clock, life, c, h, player: { pos: { x: P0[0], z: P0[1] }, y: 0, speed: 0, mode: 'walk' }, camera: { position: new THREE.Vector3(P0[0], 1.6, P0[1] + 3), getWorldDirection: (v) => v.set(0, 0, -1) }, step(dt) { g.h += dt / 360; clock.tick(dt, { h: g.h, day, dow, month, speed: 1 / 360 }); c.hours = g.h % 24; c.update(dt, g.player, g.camera); } }; clock.tick(0, { h, day, dow, month, speed: 1 / 360 }); c.hours = h; c.warming = true; for (let i = 0; i < 60; i++) g.step(0.1); c.warming = false; return g; };
{ // 4. áo quần
  const g = city(9), c = g.c, make = (job, act, n = 60, hint = {}) => Array.from({ length: n }, (_, i) => c.embody(bio(`v:t${job}${hint.t || ''}:${i}`, { job, ...(job === 'khach' ? { khach: 1 } : {}), ...hint }), 0, act)), has = (L, n) => L.filter((a) => a.hat === n || a.items.some((i) => i[0] === n)).length / L.length, pat = (L, k) => L.filter((a) => a.code % 16 === k).length / L.length, hold = (L, k) => L.filter((a) => a.hold === k).length / L.length;
  const hs = make('hocsinh', 'hoc'), vp = make('vanphong', 'lam'), qr = make('quetrac', 'quet'), hr = make('hangrong', 'ban'), nt = make('noitro', 'cho'), ht = make('huutri', 'theduc'), kh = make('khach', 'thamquan');
  ok(has(hs, 'balo') > 0.95 && pat(hs, 6) > 0.95 && has(hs, 'khanquang') > 0.4, `học trò: áo trắng ${(pat(hs, 6) * 100).toFixed(0)}%, cặp sách ${(has(hs, 'balo') * 100).toFixed(0)}%, khăn quàng ${(has(hs, 'khanquang') * 100).toFixed(0)}%`); ok(pat(vp, 6) > 0.95, 'đi làm văn phòng thì mặc sơ mi'); ok(pat(qr, 5) === 1 && hold(qr, 'quet') === 1, 'công nhân vệ sinh: áo phản quang, có chổi'); ok(has(hr, 'nonla') === 1 && hold(hr, 'ganh') === 1, 'hàng rong: nón lá, quang gánh'); ok(nt.filter((a) => a.left === 'lan').length > 12 && pat(nt, 3) > 0.35, `nội trợ đi chợ: đồ bộ ${(pat(nt, 3) * 100).toFixed(0)}%, xách làn ${((nt.filter((a) => a.left === 'lan').length / 60) * 100).toFixed(0)}%`); ok(pat(ht, 2) > 0.1 && pat(ht, 3) > 0.2, 'các cụ tập thể dục: pyjama, đồ bộ'); ok(kh.filter((a) => a.tone === 2).length > 20 && has(kh, 'balo') + has(kh, 'balophuot') > 0.6, 'khách: ba lô, có người Tây');
  c.cold = 1; const vr = make('vanphong', 'dao', 60, { t: 'r' }); ok(pat(vr, 7) > 0.85 && has(vr, 'khanlen') > 0.25, `trời rét: ${(pat(vr, 7) * 100).toFixed(0)}% khoác áo, ${(has(vr, 'khanlen') * 100).toFixed(0)}% quàng khăn`); c.cold = 0; c.weather.month = 6; c.hours = 12; const nn = make('buonban', 'viec', 60, { t: 'n' }), nl = nn.filter((a) => a.hat).length; c.weather.v.over = 1; const nm = make('buonban', 'viec', 60, { t: 'n' }).filter((a) => a.hat).length; ok(nl > nm, `trưa hè nắng ${nl}/60 người đội mũ, trời râm ${nm}/60`);
  const all = Object.keys(JOB).flatMap((j) => make(j, 'dao', 40, { t: 'k' })), sig = new Set(all.map((a) => [a.code, a.pants, a.hair, a.hat, a.items.map((i) => i[0]), a.tint.map((v) => v.toFixed(2)), a.scale.toFixed(2)].join('|'))); ok(sig.size > all.length * 0.97, `${all.length} người, ${sig.size} bộ dạng khác nhau`); const names = new Set(GEAR), lost = all.flatMap((a) => [...a.items.map((i) => i[0]), a.hat, a.hair, a.left].filter(Boolean)).filter((n) => !names.has(n)); ok(!lost.length, 'mọi món đồ đều có hình');
  const one = bio('d:3:4:5'), x = c.embody(one, 0, 've'), y = c.embody(one, 0, 've'); ok(JSON.stringify(x) === JSON.stringify(y), 'cùng một người, cùng hôm ấy: đúng bộ đồ ấy');
  const gia = make('huutri', 'dao', 80, { t: 'g' }); ok(gia.filter((a) => a.hunch > 0.15).length > 10 && make('hocsinh', 'choi', 20, { t: 'e', age: 7 }).every((a) => a.head > 1.2), 'có cụ lưng còng, trẻ con đầu to hơn thân');
}
{ // 5. nhân vật truyện
  const c = city(9).c, look = { fem: 1, grey: 1, belly: 0.35, tint: [0.3, 0.16, 0.2], pants: 1, hat: false, hair: false, scale: 0.885, umbAt: 9, kid: false }, a = c.actor({ id: 'ba', x: 1, z: 2, yaw: 0, clip: 'sitwork', look }); ok(!a.code && !a.items && !a.hunch && (a.head ?? 1) === 1 && a.tone === undefined && Object.keys(look).every((k) => a[k] === look[k]), 'bà hàng nước, ông Thắng, ông Quý: dáng và áo đúng như tác giả đặt'); ok(c.pose(a, 0, 0, false, false, 0.1) === 'sitwork', 'nhân vật truyện chỉ diễn đúng đoạn truyện giao');
}
{ // 6. phố chạy thật 60 giây: không ai nhảy dáng, chân khớp đất, đầu trong giới hạn, có nhìn nhau, có nhóm
  for (const [name, h, o] of [['7h36 sáng', 7.6, {}], ['17h trời mưa', 17, { rain: 0.7, coat: 0.9 }], ['5h30 sáng', 5.5, {}]]) {
    const g = city(h, o), c = g.c, st = {}, clips = {}, seen = new Map(), DT = 1 / 30; let ms = 0, k = 0, maxH = 0, looks = 0, n = 0, slip = 0, pops = 0, sitpop = 0, group = 0, hand = 0, tro = 0, tan = 0, truoc = new Set(); for (let t = 0; t < 60; t += DT, k++) { const t0 = performance.now(); g.step(DT); ms += performance.now() - t0; for (const a of c.people) { truoc.delete(a); if (!a.mate && !a.trip || !Number.isFinite(a.x + a.yaw + a.hy + a.sp)) tro++; } for (const a of truoc) if (Math.hypot(a.x - P0[0], a.z - P0[1]) < 45 && !a.sat && !(a.gone && a.trip && !a.trip.to.xa)) tan++; truoc = new Set(c.people); for (const a of c.all) { n++; clips[a.c] = (clips[a.c] || 0) + 1; maxH = Math.max(maxH, Math.abs(a.hy)); if (Math.abs(a.hy) > 0.2) looks++; if (a.nhom && a.nhom.length) group++; if (a.dat) hand++; const q = seen.get(a); if (q) { if (q.c !== a.c && q.w + DT / q.wd < 0.999) pops++; if (q.c !== a.c && SITTING.has(q.c) !== SITTING.has(a.c) && ![q.c, a.c].some((v) => v === 'ngoixuong' || v === 'xom')) sitpop++; if (a.mov && CLIPS.find((x) => x.name === a.c).loco && a.w >= 1 && q.mov && q.c === a.c) { const L = (a.c.startsWith('chay') ? bk.stride.chay : ['cham', 'di_chaptay', 'di_quet', 'di_gay'].includes(a.c) ? bk.stride.cham : bk.stride.walk + (bk.stride.cham - bk.stride.walk) * a.g) * a.scale, d = Math.hypot(a.x - q.x, a.z - q.z), f = ((a.foot - q.foot + 1.5) % 1) - 0.5; if (d < 0.3) { slip += Math.abs(f * L - d); st.d = (st.d || 0) + d; } } } seen.set(a, { c: a.c, w: a.w, wd: a.wd, x: a.x, z: a.z, foot: a.foot, mov: a.mov }); } }
    console.log(`  ${name}: ${c.people.length} đi, ${c.folk.length} ngồi/đứng chỗ, ${(ms / k).toFixed(2)} ms mỗi bước (cả lộ trình, tránh nhau), ${Object.entries(clips).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([x, v]) => `${x} ${((v / n) * 100).toFixed(0)}%`).join(' ')}`);
    ok(!pops && !sitpop, `${name}: 60 giây không ai đổi dáng khi chưa trộn xong, không ai đứng bật khỏi ghế`); ok(!tro, `${name}: tách khỏi nhóm thì ai cũng còn đường để đi tiếp, không ai đứng trơ`); ok(!tan, `${name}: không ai tan biến giữa phố trong vòng 45 m`); ok(maxH <= MAXTURN + 1e-6 && looks / n > 0.08, `${name}: ${((looks / n) * 100).toFixed(0)}% số lúc đầu đang ngoảnh nhìn gì đó, không quá ${((maxH * 180) / Math.PI).toFixed(0)} độ`); ok(slip / (st.d || 1) < 0.06, `${name}: bước chân lệch quãng đường ${((slip / (st.d || 1)) * 100).toFixed(1)}%`); if (h !== 5.5) ok(group > 0, `${name}: có người đi thành nhóm (${(group / k).toFixed(1)} nhóm, ${(hand / k / 2).toFixed(1)} cặp dắt tay)`);
  }
}
{ // giờ ăn trưa: vào quán thì ngồi, hết ghế thì đi tiếp, không đứng chụm giữa hè
  const g = city(12.1), c = g.c; let dong = 0, ngoi = 0; for (let k = 0; k < 1500; k++) { g.step(1 / 15); if (k % 15 || k < 300) continue; const S = c.people.filter((a) => !a.mov && !SITTING.has(a.c)); ngoi = Math.max(ngoi, c.people.filter((a) => a.den).length); for (const a of S) dong = Math.max(dong, S.filter((b) => (b.x - a.x) ** 2 + (b.z - a.z) ** 2 < 4).length); }
  ok(dong <= 6 && ngoi > 0, `12h trưa: đông nhất ${dong} người đứng trong 2 m, có lúc ${ngoi} khách đi đường ngồi xuống ghế quán`);
}
{ // 7. lưới thưa cho người ở xa: cùng cỡ, cùng chỗ khớp với lưới gần, và thật sự bớt tam giác
  const G = [bodyGeometry(lod, rig), bodyGeometry(thua, rig)], tri = G.map((L) => L.reduce((s, g) => s + g.geo.index.count / 3, 0)); let off = 0; for (const g of G[0]) { const o = G[1].find((x) => x.name === g.name); g.geo.computeBoundingBox(); o.geo.computeBoundingBox(); off = Math.max(off, g.geo.boundingBox.min.distanceTo(o.geo.boundingBox.min), g.geo.boundingBox.max.distanceTo(o.geo.boundingBox.max)); }
  const c = city(17.5).c, xa = c.distant.n, gan = c.bodies.n; ok(off < 0.03 && tri[1] < tri[0] * 0.3 && xa > 0, `người quá 34 m vẽ lưới thưa: ${tri[1]} thay cho ${tri[0]} tam giác, khung bao lệch ${(off * 1000).toFixed(0)} mm; 17h30 có ${gan} gần, ${xa} xa trong khung hình, thân còn ${(((gan * tri[0] + xa * tri[1]) / ((gan + xa) * tri[0])) * 100).toFixed(0)}% tam giác`);
}
console.log(bad ? `\n${bad} chỗ hỏng` : '\nthân thể: đạt'); process.exit(bad ? 1 : 0);
