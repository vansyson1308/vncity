// Chụp phòng thử người (dev/people.html): node tools/people.mjs <thư mục ảnh> <tên>=<tham số> ... Ví dụ: node tools/people.mjs shots "di=s=clips&names=walk&seq=8"
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const [out = 'shots', ...jobs] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const root = path.resolve(new URL('..', import.meta.url).pathname), server = await createServer({ root, server: { port: 5231, fs: { strict: false } }, logLevel: 'error', optimizeDeps: { include: ['three'] } }); await server.listen(); const base = `http://localhost:${server.httpServer.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, channel: process.env.CHROME_PATH ? undefined : 'chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0; for (const j of jobs) { const i = j.indexOf('='), name = j.slice(0, i), [query, size = '1600x800'] = j.slice(i + 1).split('@'), [w, h] = size.split('x').map(Number), page = await browser.newPage({ viewport: { width: w, height: h } }); const er = []; page.on('pageerror', (e) => er.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') er.push(m.text().slice(0, 1500)); });
  await page.goto(`${base}/dev/people.html?${query}`); try { await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); } catch { er.push('quá giờ'); } await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 90, timeout: 60000 }); console.log(name, er.join('\n') || 'xong'); bad += er.length; await page.close(); }
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
