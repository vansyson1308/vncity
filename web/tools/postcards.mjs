// Bưu thiếp: chụp một bộ góc nhìn cố định của thành phố để so trước/sau bằng mắt và ghi số đo từng cảnh.
// Dùng: node tools/postcards.mjs <thư mục ảnh> [tên cảnh ...] [--q=high] [--size=1280x720] [--dist=dist] [--hud]
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

// Mỗi cảnh: tham số đường dẫn của game (xem docs/17). wx: kịch bản thời tiết, chỉ bản có hệ thời tiết mới hiểu.
export const SCENES = {
  ho_guom_som: 'h=6.1&at=-71.2,114.3&yaw=1.72&pitch=0.04&wx=mist',
  ngoc_son_chieu: 'h=17.2',
  hang_dao_trua: 'h=12&street=Phố Hàng Đào&along=0.5&pitch=0.08',
  hang_bac_sang: 'h=9&street=Phố Hàng Bạc&along=0.4&pitch=0.05',
  ta_hien_mua: 'h=20&street=Phố Tạ Hiện&along=0.5&pitch=0.05&wx=after_rain',
  ngo_nho: 'h=10.5&street=Ngõ Gạch&along=0.5&pitch=0.05',
  long_bien_hoang_hon: 'h=17.7&at=640,-1540&pitch=0.05',
  mua_dem: 'h=20.5&street=Phố Hàng Mã&along=0.4&bike&wx=rain',
  ho_xanh: 'h=18.55&at=-80.7,80.5&yaw=2.1&pitch=0.03',
  pho_phap: 'h=15.5&street=Phố Tràng Tiền&along=0.5&pitch=0.05',
  phan_dinh_phung: 'h=8&street=Phố Phan Đình Phùng&along=0.5&pitch=0.05',
};
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.woff': 'font/woff' };
// goc: đường dẫn con như GitHub Pages ('/vncity/'), tệp hỏi ngoài đó trả 404; tre: số mili giây chờ trước mỗi tệp; hoi: danh sách ghi lại tệp không có
export async function launch(dist = process.env.DIST || 'dist', more = [], { goc = '/', tre = 0, hoi = [] } = {}) {
  const DIST = path.resolve(dist);
  const server = http.createServer(async (req, res) => {
    if (tre) await new Promise((r) => setTimeout(r, tre)); if (!req.url.startsWith(goc)) { hoi.push(req.url); res.writeHead(404); return res.end(); }
    const p = path.join(DIST, decodeURIComponent(req.url.slice(goc.length - 1).split('?')[0]).replace(/\/$/, '/index.html'));
    if (!p.startsWith(DIST) || !fs.existsSync(p)) { hoi.push(req.url); res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
  }).listen(0);
  // channel 'chromium': bản Chromium đầy đủ, chạy ẩn. Không nói gì thì Playwright mở bản rút gọn chrome-headless-shell; ở bản ấy, game xin khóa con trỏ xong thì mỗi lần trang trả lượt cho trình duyệt mất trên 100 ms thay vì dưới 20, và bài dem_mua chạy 90 giây thành 25 phút.
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, channel: process.env.CHROME_PATH ? undefined : 'chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...more] });
  return { browser, url: `http://localhost:${server.address().port}${goc}`, close: async () => { await browser.close(); server.close(); } };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split(/=(.*)/s)));
  const [out = 'shots', ...names] = args.filter((a) => !a.startsWith('--'));
  const [w, h] = (opt.size || '1120x630').split('x').map(Number);
  fs.mkdirSync(out, { recursive: true });
  const report = {}, queue = names.length ? names : Object.keys(SCENES);
  // mỗi luồng một trình duyệt riêng: vẽ bằng CPU nên chụp song song nhanh hơn hẳn chụp lần lượt
  await Promise.all(Array.from({ length: Math.min(+(opt.jobs || 3), queue.length) }, async () => {
  const { browser, url, close } = await launch(opt.dist);
  while (queue.length) { const name = queue.shift();
    const q = SCENES[name] || opt.at; const page = await browser.newPage({ viewport: { width: w, height: h } }); const errs = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 900)); }); page.on('pageerror', (e) => errs.push(e.message));
    const t0 = Date.now(); await page.addInitScript(() => { window.__norender = true; }); // chưa dựng xong phố thì khỏi vẽ
    try {
      await page.goto(`${url}?shot&fresh&lang=vi&dpr=1&q=${opt.q || 'high'}&${q}${opt.extra ? '&' + opt.extra : ''}`);
      await page.waitForFunction(() => window.__ready === true, null, { timeout: 400000 });
      if (!('hud' in opt)) await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; });
      // vẽ vài khung cho bóng đổ, hậu kỳ ổn định rồi mới chụp
      await page.evaluate((n) => new Promise((res) => { const g = window.__game, r0 = g.R.frame; window.__norender = false; const t = setInterval(() => { if (g.R.frame - r0 >= n) { clearInterval(t); res(); } }, 30); }), +(opt.frames || 4));
      await page.screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 88, timeout: 400000 });
      report[name] = await page.evaluate(() => { const i = window.__game.R.r.info; return { ...window.__info, calls: i.render.calls, tris: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures }; });
    } catch (e) { errs.push(e.message.split('\n')[0]); }
    console.log(name, `${((Date.now() - t0) / 1000).toFixed(0)}s`, JSON.stringify(report[name] || null), errs.length ? `LỖI: ${errs.join(' | ')}` : '');
    await page.close();
  }
  await close(); }));
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
}
