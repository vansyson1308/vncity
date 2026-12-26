// Chụp nhanh vài góc bất kỳ: node tools/chup_goc.mjs <thư mục> [--dist=dist] [--q=low] [--size=960x540] "ten|h=10&at=x,z|x,y,z>tx,ty,tz>fov" ...
// Bỏ phần máy quay thì chụp đúng góc của người chơi (yaw trong đường dẫn). Dùng khi soi mô hình, không phải bài kiểm.
import fs from 'node:fs'; import path from 'node:path';
const A = process.argv.slice(2), opt = Object.fromEntries(A.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split(/=(.*)/s))), [dir, ...G] = A.filter((a) => !a.startsWith('--'));
if (opt.dist) process.env.DIST = opt.dist; const { openGame, save } = await import('./ride_lib.mjs'), [w, h] = (opt.size || '960x540').split('x').map(Number); fs.mkdirSync(dir, { recursive: true });
const mot = async (s) => { const [ten, q, may] = s.split('|'), g = await openGame(`q=${opt.q || 'low'}&${/wx=/.test(q) ? '' : 'wx=clear&'}${q}`, { w, h }); try {
  await g.page.evaluate(async () => { const g = window.__game; for (let i = 0; i < 900 && (g.chunks.queue?.length || g.chunks.pending?.size || i < 20); i++) { await new Promise((r) => setTimeout(r, 15)); window.__step(1, 1 / 30); } window.__step(30, 1 / 30); });
  if (may) { const [a, b, f] = may.split('>'); await page(g, [...a.split(',').map(Number), ...b.split(',').map(Number), Number(f || 45)]); }
  await save(fs, g.page, path.join(dir, `${ten}.jpg`), () => { window.__norender = false; const d = window.__shot(0.88); window.__norender = true; return d; }); const m = await g.page.evaluate(() => { const i = window.__game.R.r.info.render; return [i.calls, i.triangles]; }); console.log(ten, m.join(' '), g.errs[0] || ''); } finally { await g.close(); } };
const page = (g, a) => g.page.evaluate((a) => window.__look(...a), a); const hang = [...G]; await Promise.all(Array.from({ length: Number(opt.jobs || 2) }, async () => { while (hang.length) await mot(hang.shift()); }));
