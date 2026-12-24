// Đo hiệu năng một bản build, cùng kịch bản cho mọi bản để so trước và sau. Chạy MỘT bản một lúc, máy rảnh.
//   node tools/bench.mjs [--dist=dist] [--q=high] [--size=640x360] [--laps=2] [--at=-108,-468]
//   --at đổi chỗ xuất phát, ví dụ --at=122.5,-270.5 để đo tuyến băng qua Hồ Gươm. tai_*: byte thật sự được yêu cầu (nén gzip), khác với download_kb_gzip là cả thư mục.
// Môi trường không có GPU thì Chromium vẽ bằng CPU (SwiftShader): số khung hình/giây khi đó KHÔNG nói gì về máy thật.
// Các số so được giữa hai bản trong mọi môi trường: dung lượng tải, thời gian JavaScript mỗi khung, lệnh vẽ, tam giác, bộ nhớ, số ô chờ khi chạy nhanh.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { launch } from './postcards.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('='))), dist = opt.dist || 'dist', [w, h] = (opt.size || '640x360').split('x').map(Number);
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(path.join(d, f.name)) : [path.join(d, f.name)]));
const kb = (n) => Math.round(n / 1024), all = files(dist), gz = (f) => zlib.gzipSync(fs.readFileSync(f)).length, out = { dist, q: opt.q || 'high', size: `${w}x${h}` };
out.download_kb_gzip = kb(all.reduce((s, f) => s + gz(f), 0)); out.js_kb_gzip = kb(all.filter((f) => f.endsWith('.js')).reduce((s, f) => s + gz(f), 0));
const { browser, url, close } = await launch(dist, ['--enable-precise-memory-info', '--js-flags=--expose-gc']);
const page = await browser.newPage({ viewport: { width: w, height: h } });
out.renderer = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; });
await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__cb = []; window.__at = []; window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); window.__cb.push(performance.now() - a); window.__at.push(a); }); });
const xin = new Set(), tai = () => kb([...xin].reduce((t, u) => { const f = path.join(dist, decodeURIComponent(new URL(u).pathname).replace(/^\/(vncity\/)?/, '') || 'index.html'); return t + (fs.existsSync(f) && fs.statSync(f).isFile() ? gz(f) : 0); }, 0)); page.on('request', (r) => { if (r.url().startsWith('http')) xin.add(r.url().split('?')[0]); });
await page.goto(`${url}?shot&fresh&dpr=1&q=${out.q}&h=17.3&at=${opt.at || '-108,-468'}`);
await page.waitForFunction(() => window.__info, null, { timeout: 120000 }); out.first_frames_ms = Math.round(await page.evaluate(() => performance.now())); out.tai_khung_dau_kb = tai();
await page.waitForFunction(() => window.__ready, null, { timeout: 180000 }); out.ready_ms = Math.round(await page.evaluate(() => performance.now())); out.tai_san_sang_kb = tai();
Object.assign(out, await page.evaluate(async (laps) => {
  const g = window.__game, sl = (t) => new Promise((r) => setTimeout(r, t)), r = {}, sum = (a) => { const s = [...a].sort((x, y) => x - y), q = (p) => +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(2); return { n: s.length, avg: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(2), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: q(1) }; };
  const mem = () => { if (window.gc) window.gc(); return Math.round(performance.memory.usedJSHeapSize / 1048576); }, geo = () => g.R.r.info.memory.geometries;
  // 1. vẽ thật: khoảng cách giữa hai khung hình
  window.__cb.length = window.__at.length = 0; await sl(12000); const at = window.__at; r.frame_ms_rendered = sum(at.slice(1).map((t, i) => t - at[i])); r.calls = window.__info.calls; r.tris = window.__info.tris;
  // 2. chỉ JavaScript: tắt vẽ, đo thời gian mỗi vòng lặp
  window.__norender = true; await sl(600); window.__cb.length = 0; await sl(6000); r.js_ms_idle = sum(window.__cb);
  // 3. chạy nhanh 150 m/s mỗi vòng 1,8 km (đi và về): nhịp khung, số ô chờ, bộ nhớ có phình không
  const m0 = mem(), g0 = geo(), x0 = g.player.pos.x, z0 = g.player.pos.z; const heaps = [m0]; let pend = 0, hole = 0, n = 0, dinh = 0; window.__cb.length = 0;
  for (let lap = 0; lap < laps; lap++) { const t0 = performance.now(); let k = 0; while (k < 1) { k = Math.min(1, (performance.now() - t0) / 12000); const u = k < 0.5 ? k * 2 : 2 - k * 2; g.player.pos.x = x0 - 150 * u; g.player.pos.z = z0 - 150 + u * 900; await new Promise((f) => requestAnimationFrame(f)); dinh = Math.max(dinh, performance.memory.usedJSHeapSize); const p = g.chunks.pending.size + g.chunks.want.length; pend = Math.max(pend, p); n++; if (p > 8) hole++; } heaps.push(mem()); }
  r.js_ms_fast = sum(window.__cb.filter((v) => v > 0.2)) /* bỏ các callback của chính bài đo */; r.stream_pending_max = pend; r.stream_busy_pct = Math.round(hole / n * 100);
  g.player.pos.x = x0; g.player.pos.z = z0; await sl(3500); r.heap_mb_by_lap = heaps; r.heap_mb_peak = Math.round(dinh / 1048576); r.geometries = [g0, geo()]; r.textures = g.R.r.info.memory.textures; r.agents = g.traffic.agents.length; r.people = g.crowd.people.length + (g.crowd.folk ? g.crowd.folk.length : 0); return r;
}, +(opt.laps || 2)));
out.tai_ca_luot_kb = tai(); console.log(JSON.stringify(out, null, 1)); await close();
