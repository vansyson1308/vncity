// Kiểm phần tính của quán xá, chạy trong Node, không cần trình duyệt: ba ngày trọn ở một quán nước, kho không âm, mở đóng đúng giờ, tắt mở lại còn nguyên, giá không cày được.
import fs from 'node:fs';
import { decodeWorld, CS } from '../src/world/data.js';
import { buildContext } from '../src/world/gen/context.js';
import { genBuildings } from '../src/world/gen/buildings.js';
import { genProps } from '../src/world/gen/props.js';
import { resolveSites } from '../src/world/landmarks/sites.js';
import { Clock } from '../src/sim/clock.js';
import { Bus } from '../src/sim/bus.js';
import { Memory, LifeSave } from '../src/sim/memory.js';
import { Life } from '../src/sim/life.js';
import { Shop } from '../src/sim/shop.js';
import { GOODS, KIND, STOCK, OPT, menu } from '../src/sim/shop-goods.js';
import { L, noi, nghin } from '../src/sim/shop-lines.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  HỎNG', m); } return c; }, in1 = (m) => console.log(m);

const world = decodeWorld(JSON.parse(fs.readFileSync(new URL('../public/world/hanoi.json', import.meta.url), 'utf8'))), ctx = buildContext(world, resolveSites(world)), b = world.bounds, chunks = new Map();
const [px, pz] = [241, -549], CX = Math.floor((px - b.x0) / CS), CZ = Math.floor((pz - b.z0) / CS);
for (let cx = CX - 1; cx <= CX + 1; cx++) for (let cz = CZ - 1; cz <= CZ + 1; cz++) { const p = genProps(ctx, cx, cz, genBuildings(ctx, cx, cz)); chunks.set(cx * 1000 + cz, { cx, cz, x: b.x0 + (cx + 0.5) * CS, z: b.z0 + (cz + 0.5) * CS, venues: p.extra.venues, doors: p.extra.doors, folk: p.extra.folk }); }
// một "phố" tối giản: đồng hồ, bus, trí nhớ, dân phố thật; ví tiền giả
function pho(kho, tien = 200000) {
  const clock = new Clock(), bus = new Bus(clock), memory = new Memory(clock), life = new Life({ world, clock, bus, memory }); life.chunks = chunks; const sim = { clock, bus, memory, life, g: { world, passport: { money: tien } }, by: {}, pay(n) { const P = sim.g.passport; if (P.money + n < 0) return false; P.money += n; return true; } }, luu = new LifeSave(kho), shop = new Shop(); shop.sim = sim; luu.add('nho', { save: () => memory.pack(), load: (v) => memory.unpack(v) }); luu.add('shop', shop); return { sim, shop, luu };
}
const kho = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };
const gio = ({ sim, shop }, day, h, { heat = 1, rain = 0 } = {}) => { sim.clock.play += 60; sim.clock.tick(0, { h, day, dow: (day + 4) % 7, month: heat ? 6 : 1, speed: 1 / 360 }); sim.clock.heat = heat; sim.clock.rain = rain; sim.clock.cold = heat ? 0 : 0.8; shop.troi.tick(sim.clock); };

{ // 1. số liệu: món nào cũng có hai tiếng, giá chẵn nghìn, thực đơn hai tới bốn món
  for (const k in GOODS) { const g = GOODS[k]; ok(g.n.length === 2 && g.n[0] && g.n[1], `${k} thiếu tên`); ok(g.p >= 5000 && g.p % 1000 === 0, `${k} giá lạ`); ok(['bao', 'cu', 'doan'].includes(g.chac), `${k} chưa ghi nguồn giá`); for (const t of g.tuy || []) ok(OPT[t], `${k} dặn lạ ${t}`); }
  for (const kind in KIND) for (let h = 0; h < 24; h += 0.5) for (const cold of [false, true]) for (const da of [0, 1]) { const m = menu(kind, 12345 + h * 7, h, cold, { da }); ok(m.length >= 1 && m.length <= 4 && new Set(m).size === m.length, `${kind} ${h}h thực đơn ${m}`); for (const k of m) ok(GOODS[k] && (!GOODS[k].kho || STOCK[kind][GOODS[k].kho]), `${kind} bán ${k} mà không có kho ${GOODS[k] && GOODS[k].kho}`); }
  const B = [{ s: 5, age: 70, fem: true }, { s: 9, age: 50, fem: false }, { s: 2, age: 30, fem: true }]; let n = 0; for (const k in L) for (const q of L[k]) { ok(q.length === 2 && q[0] && q[1], `câu ${k} thiếu tiếng`); ok(!/—|–/.test(q.join('')), `câu ${k} có gạch dài`); n++; } for (const k in L) for (const o of B) for (let i = 0; i < 6; i++) { const r = noi(k, o, { mon: ['trà đá', 'iced tea'], tien: nghin(5000), ai: ['bà Tư', 'Granny Tư'] }, i); ok(!/[{}]/.test(r.join('')) && /^[A-ZÀ-Ỹ0-9]/.test(r[0]), `câu ${k}: ${r}`); } in1(`số liệu: ${Object.keys(GOODS).length} món, ${n} câu, ${Object.values(GOODS).filter((g) => g.chac === 'doan').length} giá còn là đoán`);
}
const p0 = pho(kho()), tra = p0.shop.near(px, pz, 200).filter((e) => e.q.kind === 'trada').map((e) => e.q), Q = tra[0]; ok(!!Q, 'không thấy quán nước nào');
{ // 2. ba ngày hè ở một quán nước, mua một cốc mỗi hai mươi phút: kho nguyên vẹn, không âm, chỉ đầy lên lúc hàng về
  const p = pho(kho(), 1e9), q = Q, S = p.shop, dong = []; let ban = 0, het = 0;
  for (let day = 20; day < 23; day++) { let cu = null, canH = null, veH = null, moH = null, dongH = null; for (let m = 0; m < 1440; m += 5) { const h = m / 60; gio(p, day, h); const s = S.con1(q, 'da'), st = S.stock(q); ok(s >= 0 && Number.isFinite(s), `kho lạ ${s} lúc ${h}`); if (cu !== null && s > cu + 0.01) { veH = h > 12 ? h : veH; ok(Math.abs(S.ve1(q, 'da').t - p.sim.clock.t) <= 5.01, `kho tự đầy lúc ${h.toFixed(2)}`); } if (s < 1 && canH === null && h > 6) canH = h; if (st.mo && moH === null) moH = h; if (!st.mo && moH !== null && dongH === null) dongH = h; cu = s;
      const o = S.mo(q); if (o.b) ok(st.mo === (h >= o.h0 && h <= o.h1), `mở cửa sai lúc ${h}`); if (m % 20 === 0) { const r = S.buy(q, 'tra_da'), s2 = S.con1(q, 'da'); if (r.ok) { ban++; ok(Math.abs(s - s2 - 1) < 1e-6, `bán một cốc mà kho đổi ${s} → ${s2}`); } else { ok(['dong', 'khong', 'het'].includes(r.vi), `không bán vì ${r.vi}`); ok(s2 === s, 'không bán mà kho vẫn vơi'); if (r.vi !== 'dong') het++; } cu = s2; } }
    dong.push(`ngày ${day}: ${moH === null ? 'nghỉ' : `mở ${moH.toFixed(1)}h đóng ${dongH ? dongH.toFixed(1) : '...'}h`}, hết đá ${canH ? canH.toFixed(1) : 'không'}, đá về ${veH ? veH.toFixed(1) : '?'}`); ok(canH > 12 && canH < 16.9, `hè mà hết đá lúc ${canH}`); }
  in1(`ba ngày ở quán ${q.id}: bán ${ban} cốc, ${het} lần hỏi mà hết\n   ${dong.join('\n   ')}`);
}
{ // 3. trời kéo theo hàng: nóng hết sớm, dịu thì đủ, mưa to thì ô chạy
  const luc = (heat, rain) => { const p = pho(kho()), r = []; for (const q of tra.slice(0, 5)) for (let d = 30; d < 36; d++) { let c = null; for (let h = 0; h < 16.4; h += 0.5) { gio(p, d, h, { heat, rain }); if (h > 6 && p.shop.con1(q, 'da') < 1) { c = h; break; } } r.push(c); } return r; }, nong = luc(1, 0), diu = luc(0.4, 0), mua = luc(1, 0.6), tb = nong.filter(Boolean).reduce((a, v, i, l) => a + v / l.length, 0); in1(`hết đá: ngày nóng ${nong.filter(Boolean).length}/${nong.length} hôm, trung bình ${tb.toFixed(1)}h · ngày dịu ${diu.filter(Boolean).length}/${diu.length} · ngày mưa ${mua.filter(Boolean).length}/${mua.length}`); ok(nong.filter(Boolean).length / nong.length > 0.6 && tb > 13.5 && tb < 16.3, 'ngày nóng phải hết đá quãng ba giờ chiều'); ok(diu.filter(Boolean).length < nong.length * 0.2 && mua.filter(Boolean).length === 0, 'trời dịu, trời mưa không được hết đá sớm');
  const p = pho(kho()), t = p.shop.near(px, pz, 260).find((e) => e.q.kind === 'taphoa'); if (t) { const o = (rain) => { const s = pho(kho()); for (let h = 0; h <= 16; h += 1) gio(s, 40, h, { rain: h >= 13 ? rain : 0 }); return s.shop.con1(t.q, 'o'); }; ok(o(0.6) < o(0) - 1.5, 'mưa to mà ô không bán được'); in1(`ô ở tạp hoá lúc 16h: ngày tạnh còn ${o(0).toFixed(1)}, mưa từ 13h còn ${o(0.6).toFixed(1)}`); }
}
{ // 4. lưu, đọc lại: kho, nợ, món quen, sổ trời còn nguyên; bản lưu hỏng thì bỏ qua
  const k = kho(), p = pho(k), S = p.shop, q = Q; for (let h = 0; h <= 11; h += 0.5) gio(p, 50, h, { rain: h === 8 ? 0.5 : 0 }); for (let i = 0; i < 7; i++) S.lay(q, 'da'); const r = S.r(q, true); Object.assign(r, { d: 50, n: 3, mon: ['tra_da', 'duong', 3], no: 5000, moi: 1, giup: 2 }); S.tui.o = 1; S.tui.qua.push('khan'); p.sim.memory.meet(S.mo(q).pid, 0.35); const s0 = S.con1(q, 'da'); p.luu.save(); const byte = JSON.stringify(S.save()).length;
  const p2 = pho(k); gio(p2, 50, 11); const s1 = p2.shop.con1(q, 'da'); ok(Math.abs(s0 - s1) < 0.6, `đọc lại lệch kho ${s0} → ${s1}`); ok(JSON.stringify(p2.shop.r(q).mon) === '["tra_da","duong",3]' && p2.shop.r(q).no === 5000 && p2.shop.tui.o === 1 && p2.shop.tui.qua[0] === 'khan', 'mất món quen, nợ hoặc túi đồ'); gio(p2, 51, 9); ok(p2.shop.con1(q, 'da') > 40, 'hôm sau phải có đá mới');
  for (const v of [null, 3, {}, { r: { 'trada:1:2': [1, 2, ['xyz', null, 1], -5, 0, 0, 0, 0, { da: [5, -3] }] }, tr: ['x'] }]) { const s = new Shop(); s.sim = p.sim; try { s.load(v); s.save(); for (const r of s.ghi.values()) ok(r.no >= 0 && !r.mon, 'đọc nhầm bản hỏng'); } catch (e) { ok(false, `vỡ khi đọc bản lưu hỏng: ${e.message}`); } }
  const p3 = pho(kho()); for (let i = 0; i < 300; i++) { const f = p3.shop.r({ id: `an:${i}:0` }, true); f.n = 1 + (i % 9); f.d = i; f.mon = ['pho', null, 1]; f.a = { pho: { t: p3.sim.clock.t, s: 9 } }; } gio(p3, 1, 9); const to = JSON.stringify(p3.shop.save()).length; ok(p3.shop.ghi.size <= 70 && to < 9000, `bản lưu quá to ${to}`); in1(`lưu: một quán ${byte} byte, đầy sổ 70 quán ${to} byte`);
}
{ // 5. tiền: ở quán chỉ có đi ra. Cả năm mua đủ thứ không lúc nào lãi; công việc vặt có trần
  const p = pho(kho(), 5e8), S = p.shop, L0 = S.near(px, pz, 160).map((e) => e.q); let ban = 0; for (let d = 60; d < 160; d += 3) for (const h of [7.5, 12, 15, 19]) { gio(p, d, h, { heat: d % 2 }); for (const q of L0) for (const m of S.stock(q).mon) { const a = p.sim.g.passport.money, r = S.buy(q, m.k), n = p.sim.g.passport.money - a; ok(r.ok ? n === -r.gia && r.gia >= 4000 : n === 0, `mua ${m.k} mà tiền đổi ${n}`); if (r.ok) ban++; } } const src = fs.readFileSync(new URL('../src/sim/shop-viec.js', import.meta.url), 'utf8'), cong = [...src.matchAll(/sim\.pay\((\d+)\)/g)].map((m) => +m[1]), MAX = +/MAX = (\d+)/.exec(src)[1]; ok(Math.max(0, ...cong) * MAX <= 45000, 'công việc vặt một ngày nhiều hơn một cuốc xe'); in1(`tiền: ${ban} lần mua đều mất tiền thật; việc vặt cả ngày nhiều nhất ${(Math.max(...cong) * MAX) / 1000}k (một cuốc xe ôm từ 15k)`);
  // 6. chủ nào, mở lúc nào: bà bán nước nghỉ lác đác, không nghỉ cả tuần
  let nghi = 0, tong = 0; for (const q of tra.slice(0, 6)) for (let d = 1; d < 90; d++) { gio(p, d, 12); tong++; if (!S.mo(q).mo) nghi++; } ok(nghi / tong > 0.01 && nghi / tong < 0.16, `bà bán nước nghỉ ${nghi}/${tong}`); const pid = new Set(); for (let d = 1; d < 9; d++) { gio(p, d, 12); const s = S.mo(Q); if (s.pid) pid.add(s.pid); } ok(pid.size === 1, 'mỗi hôm một chủ khác'); in1(`chủ quán nước nghỉ ${((nghi / tong) * 100).toFixed(1)}% số ngày, hôm nào cũng đúng một người`);
  // 7. tốc độ
  const t0 = performance.now(); let n = 0; for (let i = 0; i < 40; i++) { S.gan = S.near(px, pz, 78); for (const e of S.gan) { S.mo(e.q); if (e.q.kind === 'trada') S.con1(e.q, 'da'); n++; } } const ms = (performance.now() - t0) / 40; in1(`quét ${n / 40} quán quanh mình: ${ms.toFixed(3)} ms, hai lần một giây`); ok(ms < 2, 'quét quán chậm');
}
console.log(bad ? `\nCÒN ${bad} CHỖ HỎNG` : '\nquán xá: phần tính ổn'); process.exit(bad ? 1 : 0);
