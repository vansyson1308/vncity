// Phố có vắng không? Dựng phố không vẽ (tools/mind_check.mjs), đứng yên và đi dạo ở mấy chỗ, đếm người thấy được: node tools/density_check.mjs
import { town } from './mind_check.mjs';
const NOI = [['Hàng Bè 7h40', 7.6, [165, -426]], ['Hàng Bạc 17h30', 17.5, [100, -380]], ['Mã Mây 18h20', 18.4, [124, -300]], ['Hàng Bè 9h30', 9.5, [150, -405]]]; let bad = 0; const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) bad++; };
for (const q of ['low', 'medium']) for (const [ten, h, at] of NOI) {
  const G = town({ h, at, warm: 1, quality: q }), C = G.C, p = G.player.pos, S = { n: 0, gan: 0, ghe: 0, khung: 0, dan: 0, bat: 0 }; let t = 0, ms = 0, k = 0, dinh = 0, cu = new Set([...C.people, ...C.folk]); const cam = () => ({ x: p.x, z: p.z, fx: 0, fz: -1 });
  G.run(60, () => { const t0 = performance.now(); void t0; for (const a of C.people) if (!cu.has(a) && Math.hypot(a.x - p.x, a.z - p.z) < 60 && C.lo(a.x, a.z, cam()) && !(a.trip && a.trip.s < 3)) { S.bat++; if (process.argv.includes('-v')) console.log('   ', a.pid, a.mate ? 'đi cùng' : '', a.trip && [a.trip.s.toFixed(1), a.trip.len.toFixed(0), a.trip.act, a.trip.dir, a.trip.seen], Math.hypot(a.x - p.x, a.z - p.z).toFixed(0)); } cu = new Set([...C.people, ...C.folk]); if ((t += 1 / 20) < 0.5) return; t = 0; S.khung++; for (const a of C.people) { S.n++; const d = Math.hypot(a.x - p.x, a.z - p.z); if (d < 45 && C.thay(p.x, p.z, a.x, a.z)) S.gan++; if (a.pid[0] === 'd') S.dan++; } for (const a of C.folk) if (Math.hypot(a.x - p.x, a.z - p.z) < 45 && C.thay(p.x, p.z, a.x, a.z)) S.ghe++; }, 1 / 20);
  for (let i = 0; i < 600; i++) { const t0 = performance.now(); C.update(1 / 30, G.player, { position: { x: p.x, y: 2, z: p.z }, getWorldDirection: (v) => v.set(0, 0, -1) }); const d = performance.now() - t0; ms += d; k++; dinh = Math.max(dinh, d); }
  const f = S.khung; ok(S.gan / f >= (q === 'low' ? 3 : 6), `${q} ${ten}: ${(S.n / f).toFixed(0)} người đi, ${(S.gan / f).toFixed(1)} trong tầm mắt dưới 45 m, thêm ${(S.ghe / f).toFixed(1)} người ngồi; ${((S.dan / S.n) * 100).toFixed(0)}% là dân phố; hiện ra trước mắt ${S.bat} lần; ${(ms / k).toFixed(2)} ms, đỉnh ${dinh.toFixed(1)}`); ok(S.bat <= 1, `${q} ${ten}: không ai hiện ra trước mắt`);
}
// Có ai giậm chân một chỗ không, có ai đi xuyên qua người đang ngồi không
{
  let ket = 0, tong = 0, xuyen = 0, khung = 0; for (const [h, at] of [[9.5, [150, -405]], [7.6, [165, -426]], [18.4, [124, -300]], [20.5, [-16, -700]]]) {
    const G = town({ h, at, warm: 1, quality: 'medium' }), C = G.C; G.run(10);
    for (let r = 0; r < 6; r++) {
      const cu = new Map(C.people.map((a) => [a, [a.x, a.z]])); G.run(15, () => { for (const a of C.people) { if (!a.mov || a.sat || a.den || a.ghost > 0) continue; khung++; const s = a.spot; if (s && (s.x - a.x) ** 2 + (s.z - a.z) ** 2 < 1.4 || a.trip && a.trip.s < 1.6) continue; for (const f of C.folk) if ((f.x - a.x) ** 2 + (f.z - a.z) ** 2 < 0.05) { xuyen++; break; } } });
      for (const [a, c] of cu) if (C.people.includes(a) && a.trip && !a.mate && !(a.trip.wait > 0) && !a.den) { tong++; if (Math.hypot(a.x - c[0], a.z - c[1]) < 1.5) ket++; }
    }
  }
  ok(ket / tong < 0.03, `giậm chân một chỗ quá 15 giây: ${ket}/${tong} lượt người`); ok(xuyen / khung < 0.001, `đi xuyên qua người đang ngồi: ${xuyen}/${khung} khung hình người`);
}
// Một người không thể ở hai chỗ một lúc
{
  let trung = 0, lan = 0; const ai = new Set(); for (const [q, h, at] of [['low', 7.6, [163, -405]], ['low', 17.5, [124, -300]], ['high', 12, [100, -380]]]) {
    const G = town({ h, at, warm: 1, quality: q }), C = G.C; G.run(150, () => { const M = new Set(); lan++; for (const a of C.all) { if (!a.pid) continue; if (M.has(a.pid)) { trung++; ai.add(a.pid); } M.add(a.pid); } });
  }
  ok(trung === 0, `không ai ở hai chỗ một lúc: ${trung} lần trong ${lan} khung${ai.size ? ` (${[...ai].slice(0, 4).join(', ')})` : ''}`);
}
console.log(bad ? `HỎNG ${bad}` : 'Phố có người'); process.exit(bad ? 1 : 0);
