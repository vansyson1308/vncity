// Từ lúc mở trang tới lúc điều khiển được Minh, đo như người chơi mới: không ?shot, bản lưu trống, bấm Bắt đầu ngay khi nút hiện
// node tools/vao_choi.mjs --dist=<bản cũ>,<bản mới> [--q=low] [--size=390x844] [--lan=7]   Các bản được đo xen kẽ, đảo thứ tự sau mỗi lượt
// nut: nút Bắt đầu hiện và bấm được · dieu_khien: đã bấm, bàn phím và cần điều khiển mở, khung kế tiếp đã vẽ xong. Tính bằng mili giây từ lúc mở trang
import { launch } from './postcards.mjs';
import { banDung } from './ban_dung.mjs';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
const ban = arg('dist', 'dist').split(','), q = arg('q', 'low'), [w, h] = arg('size', '390x844').split('x').map(Number), lan = +arg('lan', 7), R = ban.map(() => ({ nut: [], dieu_khien: [] }));
const giua = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
for (let i = 0; i < lan; i++) for (const k of i % 2 ? ban.map((_, j) => ban.length - 1 - j) : ban.map((_, j) => j)) {
  const L = await launch(ban[k]), ctx = await L.browser.newContext({ viewport: { width: w, height: h } }), page = await ctx.newPage();
  await page.addInitScript((q) => { localStorage.setItem('hn-quality', q); let xong = false; const xem = () => { const s = document.getElementById('start'); if (s && !s.classList.contains('hidden') && !xong) { xong = true; window.__nut = performance.now(); document.getElementById('play').click(); requestAnimationFrame(() => requestAnimationFrame(() => { window.__dk = performance.now(); })); } if (!xong) setTimeout(xem, 5); }; xem(); }, q);
  await page.goto(`${L.url}?q=${q}`); await page.waitForFunction(() => window.__dk, null, { timeout: 180000 }); const r = await page.evaluate(() => [window.__nut, window.__dk]); R[k].nut.push(Math.round(r[0])); R[k].dieu_khien.push(Math.round(r[1]));
  await L.close();
}
const O = ban.map((b, k) => ({ ban: b, bam: banDung(b).bam, nut: R[k].nut, dieu_khien: R[k].dieu_khien, trung_vi: { nut: giua(R[k].nut), dieu_khien: giua(R[k].dieu_khien) } })); console.log(JSON.stringify({ q, size: `${w}x${h}`, node: process.version, cac_ban: O }, null, 1));
if (O.length > 1) for (const m of ['nut', 'dieu_khien']) console.log(`${m}: ${O[0].trung_vi[m]} → ${O[1].trung_vi[m]} ms, ${((O[1].trung_vi[m] / O[0].trung_vi[m] - 1) * 100).toFixed(1)}%`);
