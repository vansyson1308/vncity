// Kiểm lời nói bằng số, không cần trình duyệt: node tools/talk_check.mjs [--doc: in vài cuộc để đọc]
// Dựng phố bằng đúng bộ sinh của game, lôi cư dân thật ra nói chuyện ba nghìn cuộc với Minh rồi hỏi: có hở biến không, xưng hô có đúng không, có nói điều không có thật không, có lặp như vẹt không.
import fs from 'node:fs';
import { decodeWorld, CS } from '../src/world/data.js';
import { buildContext } from '../src/world/gen/context.js';
import { genBuildings } from '../src/world/gen/buildings.js';
import { genProps } from '../src/world/gen/props.js';
import { resolveSites } from '../src/world/landmarks/sites.js';
import { Clock } from '../src/sim/clock.js';
import { Bus } from '../src/sim/bus.js';
import { Memory } from '../src/sim/memory.js';
import { Life } from '../src/sim/life.js';
import { bio, kin } from '../src/sim/bio.js';
import { plan, shift } from '../src/sim/plan.js';
import { DANH_RIENG } from '../src/sim/names.js';
import { tuKiem, xung } from '../src/sim/address.js';
import { Chat, MINH, gio, nhin } from '../src/sim/chat.js';
import { REPLIES } from '../src/sim/replies.js';

const DOC = process.argv.includes('--doc'); let bad = 0; const T0 = performance.now(), ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) bad++; };
const read = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8')), BANK = read('../src/sim/lines.json'), PLACES = read('../public/world/places.json');
const world = decodeWorld(read('../public/world/hanoi.json')), ctx = buildContext(world, resolveSites(world)), P0 = [162, -412], b0 = world.bounds, CX = Math.floor((P0[0] - b0.x0) / CS), CZ = Math.floor((P0[1] - b0.z0) / CS), loaded = new Map();
for (let cx = CX - 2; cx <= CX + 2; cx++) for (let cz = CZ - 2; cz <= CZ + 2; cz++) { const p = genProps(ctx, cx, cz, genBuildings(ctx, cx, cz)); loaded.set(cx * 1000 + cz, { cx, cz, venues: p.extra.venues, doors: p.extra.doors, folk: p.extra.folk }); }
const items = (Array.isArray(PLACES) ? PLACES : PLACES.items || PLACES.places).map((i) => ({ ...i, name: typeof i.name === 'string' ? { vi: i.name, en: i.name } : i.name }));
let seed = 12345; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const clock = new Clock(), bus = new Bus(clock), mem = new Memory(clock), life = new Life({ world, clock, bus, memory: mem }); life.chunks = loaded;
let me = { x: P0[0], z: P0[1] }, face = 0, SAW = [], HEARD = [], guided = 0; const been = new Set();
const chat = new Chat({ clock, mem, life, r: R, face: () => face, me: () => me, place: (id) => items.find((i) => i.id === id), been: (id) => been.has(id), rides: () => 5, guide: (x, z) => { const L = items.filter((i) => !been.has(i.id) && Math.hypot(i.x - x, i.z - z) > 60).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z)); return L[(R() * 3) | 0]; }, known: () => items[(R() * 5) | 0], saw: () => SAW, heard: () => HEARD, onGuide: () => guided++ });
chat.bank(BANK);
const at = (day, h, o = {}) => { clock.tick(0.02, { h, day, dow: (4 + day) % 7, month: 9.55, speed: 1 / 360 }); Object.assign(clock, { rain: 0, nom: 0, cold: 0, heat: 0.4, nang: h > 7 && h < 17, tanh: false }, o); };

ok(tuKiem() > 1e5, 'bộ xưng hô tự kiểm: đạt'); ok(DANH_RIENG.has('Quý') && (() => { for (let i = 0; i < 20000; i++) if (['Nụ', 'Thêm', 'Thắng', 'Quý', 'Minh', 'Tuấn'].includes(bio(`q:5:5:${i % 48}:${i}`).name)) return false; return true; })(), 'hai vạn cư dân, không ai trùng tên nhân vật truyện');
{ const e = new Set(REPLIES.map((o) => o.id)); ok(e.size === REPLIES.length && REPLIES.every((o) => o.vi && o.en && !/[—–]/.test(o.vi + o.en)), `${REPLIES.length} câu ghép, ${BANK.length} câu ngân hàng, đủ hai tiếng, không gạch ngang dài`); }
ok([[7.4, 'bảy rưỡi sáng', 'half past seven'], [18, 'sáu giờ tối', 'six'], [21.6, 'chín rưỡi tối', 'half past nine'], [12.1, 'mười hai giờ trưa', 'noon']].every(([h, a, b]) => gio(h)[0] === a && gio(h)[1] === b), 'giờ nói miệng đúng');

// ----- lấy người thật ra phố -----
const body = (t) => ({ b: t.b, pid: t.b.id, trip: t, act: t.act, x: life.pointAt(t, t.s)[0], z: life.pointAt(t, t.s)[1], vendor: t.b.job === 'hangrong', hat: t.b.fem && !t.b.kid, kid: t.b.kid, umbAt: 0.5, role: 0, mood: null });
const seats = []; for (const c of loaded.values()) for (let i = 0; i < c.folk.length; i += 8) seats.push([c.folk, i]);
const CLIP = { 0: 'stand', 1: 'sit', 2: 'tea', 3: 'phone', 4: 'talk', 5: 'work', 6: 'lean', 13: 'sitphone', 15: 'sitwork' };
const crowd = (day, h) => { at(day, h); life.active.clear(); life.done.clear(); life.q.length = 0; life.queueT = 0; const out = []; for (let i = 0; i < 60 && out.length < 14; i++) { clock.play += 0.05; const t = life.next(P0[0], P0[1], true) || (i > 20 ? life.passer(P0[0], P0[1]) : null); if (t && !life.active.has(t.id)) { life.active.set(t.id, t); out.push(body(t)); } } for (let k = 0; k < 40 && out.length < 28; k++) { const [F, i] = seats[(R() * seats.length) | 0], s = life.sitter(F[i], F[i + 2], F[i + 5], F[i + 6], F[i + 7]); if (!s || h < s.h0 || h > s.h1) continue; out.push({ b: s.b, pid: s.b.id, seat: true, role: F[i + 5], x: F[i], z: F[i + 2], clip: CLIP[F[i + 4]], h1: s.h1, act: null, kid: false, umbAt: 2 }); } return out; };

const V = { cho: 0, xung: 0, sai: [], biet: [], cau: new Map(), luot: 0, dai: new Map(), hoi: 0, tay: 0, be: 0, mai: 0, kin: 0, act: new Map() }, HOLE = /[{}]|undefined|null|NaN|\[object/, HONOR = /^(cháu|con|em|tớ|mình|tôi|anh|chị|chú|cô|bác|ông|bà)$/;
const check = (c, line) => {
  const { P, a } = c, s = c.src.at(-1); V.luot++; for (const t of line || []) if (!t || HOLE.test(t)) { V.cho++; V.sai.push(`hở: ${t} (${c.lid})`); }
  if (!HONOR.test(c.pair.me) || (P.age < 23 && ['cô', 'chú', 'bác', 'ông', 'bà'].includes(c.pair.me)) || (P.age > 45 && ['cháu', 'em'].includes(c.pair.me) && !c.pair.lech) || (P.age > 56 && c.mp.me !== 'cháu' && P.who !== 'tay')) { V.xung++; V.sai.push(`xưng: ${P.age} ${P.sex} ${c.pair.me}/${c.pair.you}, Minh ${c.mp.me}/${c.mp.you}`); }
  const [k, x, y] = s || []; const no = (m) => V.biet.push(`${m}: “${line[0]}”`);
  if (k === 'trip' && a.trip && y && y.startsWith('lam_') && y !== `lam_${a.trip.act}` && y !== 'lam_ngoi') no('nói sai việc đang làm');
  if (k === 'fact') { const f = mem.get(P.id) && mem.get(P.id).facts.find((q) => q.k === x); if (!f) no('nhắc chuyện không có trong trí nhớ'); else if (y && y !== 'ro' && mem.tone(f) !== y) no('sai giọng nhớ'); }
  if (k === 'event' && !SAW.some((e) => e.type === x)) no('kể việc không thấy'); if (k === 'tin' && !HEARD.length) no('kể tin không nghe'); if (k === 'mai') { V.mai++; if (typeof x === 'number') { const day = clock.day + 1, L = a.seat ? shift(a.b, day, chat.env.seat(a).role, chat.env.seat(a).h0, chat.env.seat(a).h1) : plan(a.b, day, (clock.dow + 1) % 7).map((t) => t.h0); if (!L || !L.some((h) => Math.abs(h - x) < 0.01)) no('hẹn mai mà mai không ra'); } }
  if (k === 'kin') { V.kin++; if (x && !kin(P.id).some((q) => q.id === x)) no('kể đứa con không phải con mình'); }
  if (/\bmưa\b/i.test(line[0]) && /^(troi|m_troi|ban_mat|bark|tranh)/.test(c.lid) && clock.rain < 0.12 && !/mà mưa|mưa thật|mưa xong|sắp mưa|chưa chắc đã mưa/i.test(line[0])) no('kêu mưa lúc trời tạnh');
};
let talks = 0, day = 0; const met = new Map(), t1 = performance.now(), doc = [], mss = [], IDS = [];
while (talks < 3000) {
  day++; const wx = [{}, { rain: 0.7 }, { heat: 1 }, { cold: 0.8, heat: 0 }, { nom: 0.8 }, { tanh: true }][day % 6];
  for (const h of [6.4, 7.6, 9.5, 11.8, 15, 17.4, 19.7, 21.8]) { const C = crowd(day % 25, h); at(day % 25, h, wx); if (clock.day !== day % 25) throw new Error('ngày'); for (const a of C) {
    if (talks >= 3000) break; talks++; clock.play += 25; SAW = []; HEARD = []; a.mood = null; me = { x: a.x + 1.2, z: a.z }; face = R() * 6.28 - 3.14; const u = R();
    if (u < 0.05) { SAW = [{ type: ['coi', 'bat_nuoc', 'suyt', 'va', 'do'][(R() * 5) | 0], who: R() < 0.5 ? 'minh' : 'xe:3', to: a.pid, play: clock.play - 5 }]; a.mood = { v: -0.6, a: 0.7 }; } else if (u < 0.09) SAW = [{ type: ['va', 'do', 'tau', 'giup', 'bat_nuoc'][(R() * 5) | 0], who: 'xe:4', to: 'd:1:1:1', play: clock.play - 60 }]; else if (u < 0.12) HEARD = [{ k: R() < 0.5 ? 'giup' : 'tra_do', who: R() < 0.5 ? 'minh' : 'd:3:3:3', to: 'd:4:4:4', src: 'd:2:2:2' }];
    if (R() < 0.12) mem.learn(a.pid, ['coi', 'bat_nuoc', 'giup', 'tra_do', 'chup', 'suyt'][(R() * 6) | 0], { w: 0.3 + R() * 0.7, src: R() < 0.8 ? 'thay' : 'd:2:2:2' }); if (R() < 0.3) been.add(items[(R() * items.length) | 0].id); if (been.size > 30) been.clear();
    const m0 = performance.now(), c = chat.open(a); mem.meet(a.pid, 0.35); const log = [`${chat.label(a)[0]} [${a.b.name} ${a.b.age} ${a.act || 'ngồi'} quen${c.fam}]`]; let n = 0; const turn = () => { check(c, c.line); if (c.me) { for (const t of c.me) if (HOLE.test(t)) { V.cho++; V.sai.push('hở: ' + t); } log.push(`   — Minh: ${c.me[0]}`); } log.push(`   ${c.line[0]}   | ${c.line[1]}  {${c.lid}}`); const id = c.lid; IDS.push([id, clock.play]); V.cau.set(id, (V.cau.get(id) || 0) + 1); n++; };
    turn(); while (!c.end && n < 9) { clock.play += 5; const L = c.picks; if (!L.length || L.length > 4 || (!c.tim && !L.at(-1).bye)) { V.sai.push('nút hỏng'); break; } for (const q of L) if (HOLE.test(q.line.join())) { V.cho++; V.sai.push(`nút hở: ${q.line[0]}`); } const k = R() < 0.82 ? L[(R() * Math.max(1, L.length - 1)) | 0] : L.at(-1); V.act.set(k.id, (V.act.get(k.id) || 0) + 1); if (k.id === 'm_mai') V.hoi++; chat.choose(c, k.id); turn(); }
    mss.push((performance.now() - m0) / n); V.dai.set(n, (V.dai.get(n) || 0) + 1); if (c.P.who === 'tay') V.tay++; if (c.P.who === 'be') V.be++; const E = chat.entry(a.pid), old = met.get(a.pid); if (E && E.pair) { if (old && old[0] === E.pair[0] && old[0] > 0 && (old[1] !== E.pair[1] || old[2] !== E.pair[2])) V.sai.push(`đổi xưng hô vô cớ: ${old} → ${E.pair}`); met.set(a.pid, [...E.pair]); } doc.push(log.join('\n'));
  } }
}
const secs = (performance.now() - t1) / 1000, top = [...V.cau].sort((a, b) => b[1] - a[1]), all = V.luot; const LAP = new Map(); let lap = 0, last = new Map(); for (const [id, t] of IDS) { if (last.has(id) && t - last.get(id) < 600) { lap++; LAP.set(id, (LAP.get(id) || 0) + 1); } last.set(id, t); }
console.log(`    ${talks} cuộc, ${all} lượt nói, ${chat.so.size} người trong sổ, ${V.tay} khách Tây, ${V.be} trẻ con, chỉ đường ${guided} lần, hẹn mai ${V.mai}, kể con cái ${V.kin}; độ dài ${[...V.dai].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k} lượt: ${v}`).join(', ')}`);
ok(V.cho === 0, `không hở biến (${V.cho})`); ok(V.xung === 0, `không sai xưng hô (${V.xung})`); ok(V.biet.length === 0, `không nói điều không có thật hoặc không thể biết (${V.biet.length})`); ok(V.sai.length === 0, 'không lỗi khác'); for (const s of [...V.sai, ...V.biet].slice(0, 12)) console.log('      ' + s);
ok(lap / all < 0.12, `trong mười phút chơi, câu cả phố vừa nói bị nhắc lại ${(100 * lap / all).toFixed(1)}% số lượt`); ok(V.cau.size > 420, `dùng tới ${V.cau.size} câu khác nhau`); ok(top[0][1] / all < 0.03, `câu hay gặp nhất chiếm ${(100 * top[0][1] / all).toFixed(1)}%: ${top.slice(0, 6).map(([k, v]) => `${k} ${v}`).join(', ')}`);
{ const s = [...mss].sort((a, b) => a - b); ok(s[(s.length * 0.95) | 0] < 3, `mỗi lượt nghĩ ${(1000 * secs / all / 1000).toFixed(2)} ms, 95% dưới ${s[(s.length * 0.95) | 0].toFixed(2)} ms`); }
{ let n = 0, m = 0, bad2 = []; for (let i = 0; i < 400; i++) { const C = i % 20 ? null : crowd(i % 9, 8 + i % 12); if (C) globalThis.__C = C.filter((a) => a.seat); const L = globalThis.__C; if (L.length < 2) continue; const A = L[(R() * L.length) | 0], B = L[(R() * L.length) | 0]; if (A === B) continue; clock.play += 40; SAW = R() < 0.3 ? [{ type: 'va', who: 'xe:1', to: null, play: clock.play - 9 }] : []; HEARD = []; const o = chat.cap(A, B); if (!o) continue; n++; m += o.length; for (const [, l] of o) if (HOLE.test(l.join())) bad2.push(l[0]); if (DOC && n < 9) console.log(`  · ${o.map(([a, l]) => `${a.b.name} ${a.b.age}: ${l[0]}`).join(' / ')}`); } ok(n > 200 && !bad2.length, `nghe lỏm: ${n} cuộc của hai người, trung bình ${(m / n).toFixed(1)} câu`); }
{ let sai = 0; const B = seats.slice(0, 900).map(([F, i]) => life.sitter(F[i], F[i + 2], F[i + 5], F[i + 6], F[i + 7])?.b).filter(Boolean); for (let i = 0; i < 3100; i++) bio(`q:9:9:1:${i}`); for (const b of B) { const q = bio(b.id, { job: b.job, fem: b.fem, age: b.age }); if (q.name !== b.name || q.que !== b.que || q.tinh.coi !== b.tinh.coi || q === b) sai++; } ok(!sai, `người ngồi quán dựng lại từ sổ vẫn là người ấy (${sai} lệch)`); }
{ let n = 0, luc = 0, nho = 0, hong = []; const so = JSON.parse(JSON.stringify([...chat.so.values()])); for (const E of so) { n++; const h = chat.hay(E), g = chat.nhoGi(E); if (h.luc) luc++; if (g.length) nho++; for (const t of [h.luc, h.mai, ...g].filter(Boolean)) if (HOLE.test(t.join()) || !t[0] || !t[1]) hong.push(t); if ((E.pair && E.pair.length !== 5) || E.ke.some((q) => typeof q !== 'string')) hong.push([E.id]); } ok(!hong.length, `sổ người quen: ${n} thẻ, ${luc} biết giờ gặp lại, ${nho} có điều nhớ được; lưu rồi mở lại nguyên vẹn, thẻ nặng ${(JSON.stringify(so).length / n).toFixed(0)} byte`); for (const q of hong.slice(0, 5)) console.log('      ', q); }
{ let same = 0, n = 0; for (let i = 0; i < 500; i++) { const b = bio(`d:7:7:${i}`), P = { age: b.age, sex: b.fem ? 'nu' : 'nam', org: b.que }; n++; const p = xung(P, MINH, { fam: 1 }), q = xung(MINH, P, { fam: 1 }); if (p.rel === 'ngang' || P.org === 'tay' || p.bac === 'bacem' || (p.me === q.you || p.me === 'con' || q.you === 'cụ') && (p.you === q.me || p.you === 'con')) same++; } ok(same === n, `hai chiều xưng hô khớp nhau ${same}/${n}`); void nhin; }
if (DOC) for (let i = 0; i < 40; i++) console.log(doc[(R() * doc.length) | 0]);
if (DOC) console.log('lặp nhiều:', [...LAP].sort((a, b) => b[1] - a[1]).slice(0, 40).map((q) => q.join(' ')).join(', '));
const el = (performance.now() - T0) / 1000; ok(el < 60, `chạy hết ${el.toFixed(1)} giây`); console.log(bad ? `HỎNG ${bad}` : 'lời nói: tất cả đạt'); process.exit(bad ? 1 : 0);
