// Thời gian JavaScript mỗi bước game (không vẽ), hai bản đo xen kẽ, đảo thứ tự sau mỗi lượt: node tools/do_cpu.mjs --dist=<cũ>,<mới> [--lan=3] [--q=low] [--ghi=tệp.json]
//   mo_cho: đứng ở Hàng Ngang, tối thứ Sáu, game tự trôi từ 17:59 qua 18:01 (sạp dựng, xe rời phố). quay_xe: chạy xe Hàng Đường, quay đầu giữa phố, chạy về.
// Chỉ để so hai bản trên cùng một máy đang rảnh. Không suy ra điện thoại.
import fs from 'node:fs';
import { banDung } from './ban_dung.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split(/=(.*)/s))), ban = opt.dist.split(','), lan = Number(opt.lan || 3); process.argv.push(`--q=${opt.q || 'low'}`);
const { moLuu } = await import('./bo_ho_r7.mjs'), pt = (a, p) => { const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(2); }, giua = (a) => pt(a, 0.5);
const KICH = {
  mo_cho: [[17.975, 4, [-193.5, -649, 0]], '', () => { window.__step(450, 1 / 30); }],
  quay_xe: [[10, 2, [-231, -735, -2.8]], '&bike', () => { const g = window.__game; if (g.player.mode !== 'bike') g.player.toggleBike(); const di = window.__route(-231, -735, -262, -826), ve = window.__route(-262, -826, -231, -735); window.__laiXe([...di, ...ve], { vmax: 6, xa: 3, han: 120 }); }],
};
const R = ban.map((b) => ({ ban: b, bam: banDung(b).bam, ...Object.fromEntries(Object.keys(KICH).map((k) => [k, []])) }));
for (let i = 0; i < lan; i++) for (const k of i % 2 ? ban.map((_, j) => ban.length - 1 - j) : ban.map((_, j) => j)) { process.env.DIST = ban[k]; for (const [t, [luu, q, viec]] of Object.entries(KICH)) { const G = await moLuu(...luu, q); try {
  await G.page.evaluate(() => { window.__step(90, 1 / 30); const s = window.__step; window.__ms = []; window.__step = (n, dt, each) => { for (let i = 0; i < n; i++) { const t = performance.now(); s(1, dt); window.__ms.push(performance.now() - t); if (each && each(i)) return i + 1; } return n; }; }); await G.page.evaluate(viec);
  const m = await G.page.evaluate(() => ({ ms: window.__ms, dem: window.__game.hours.on.cho_dem || false })); R[k][t].push({ buoc: m.ms.length, trung_vi: pt(m.ms, 0.5), p95: pt(m.ms, 0.95), p99: pt(m.ms, 0.99), lau_nhat: pt(m.ms, 1), cho_mo: !!m.dem }); console.log(`lượt ${i + 1} bản ${k} ${t}`, JSON.stringify(R[k][t].at(-1))); } finally { await G.close(); } } }
for (const t of Object.keys(KICH)) console.log(t, ...['trung_vi', 'p95', 'p99', 'lau_nhat'].map((m) => `${m}: ${R.map((r) => giua(r[t].map((q) => q[m]))).join(' → ')} ms`)); if (opt.ghi) fs.writeFileSync(opt.ghi, JSON.stringify({ q: opt.q || 'low', node: process.version, ban: R }, null, 1));
