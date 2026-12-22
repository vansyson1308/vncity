// Soi mặt phố ở tầm mắt người: đứng trên vỉa hè (hoặc giữa lòng đường) nhìn dọc phố, mỗi phố vài giờ khác nhau, để so trước/sau cùng góc.
// Dùng: node tools/pho_shots.mjs <thư mục ảnh> [tên phố ...] [--gio=8,12,17.4,20] [--q=medium] [--dist=dist] [--size=960x540] [--extra=wx=rain] [--jobs=1]
// Đo luôn: số lệnh vẽ, tam giác, thời gian vẽ một khung (phần mềm, chỉ để so trước/sau trên cùng máy).
import fs from 'node:fs';
import path from 'node:path';
import { launch } from './postcards.mjs';
import { decodeWorld, alongAt } from '../src/world/data.js';

// [tên phố, đoạn thứ mấy (dài nhất trước), quãng 0..1, chỗ đứng ngang (m tính từ mép đường, dương là trên vỉa hè phải, null: giữa đường), lệch hướng nhìn, ngẩng]
export const PHO = {
  hang_ma: ['Phố Hàng Mã', 0, 0.45, 1.5, 0.42], hang_bac: ['Phố Hàng Bạc', 0, 0.4, 1.4, 0.42], hang_thiec: ['Phố Hàng Thiếc', 0, 0.35, 1.3, 0.42], hang_quat: ['Phố Hàng Quạt', 0, 0.45, 1.3, 0.42],
  hang_chieu: ['Phố Hàng Chiếu', 0, 0.45, 1.4, 0.42], lan_ong: ['Phố Lãn Ông', 0, 0.45, 1.4, 0.42], hang_buom: ['Phố Hàng Buồm', 0, 0.45, 1.4, 0.42], hang_dao: ['Phố Hàng Đào', 0, 0.45, 1.5, 0.42],
  hang_be: ['Phố Hàng Bè', 0, 0.45, 1.4, 0.42], hang_tre: ['Phố Hàng Tre', 0, 0.4, 1.6, 0.42], ta_hien: ['Phố Tạ Hiện', 0, 0.45, null, 0.1], trang_tien: ['Phố Tràng Tiền', 0, 0.5, 2, 0.4], ngo_gach: ['Phố Ngõ Gạch', 0, 0.5, 1.2, 0.4],
  phan_dinh_phung: ['Phố Phan Đình Phùng', 0, 0.5, 2.4, 0.4], dinh_tien_hoang: ['Phố Đinh Tiên Hoàng', 0, 0.4, 2.4, 0.35], hang_duong: ['Phố Hàng Đường', 0, 0.45, 1.5, 0.42], hang_gai: ['Phố Hàng Gai', 0, 0.5, 1.5, 0.42],
};
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split(/=(.*)/s)));
const [out = 'shots', ...names] = args.filter((a) => !a.startsWith('--')), H = (opt.gio || '8,12,17.4,20').split(',').map(Number), [w, h] = (opt.size || '960x540').split('x').map(Number);
const W = decodeWorld(JSON.parse(fs.readFileSync(new URL('../public/world/hanoi.json', import.meta.url), 'utf8'))); fs.mkdirSync(out, { recursive: true });
const where = ([name, n, t, off, dy]) => { const rs = W.roads.filter((r) => W.names[r.name] === name).sort((a, b) => b.len - a.len); if (!rs.length) throw new Error(`không thấy ${name}`); const r = rs[Math.min(n, rs.length - 1)], o = [0, 0, 0, 0, 0]; alongAt(r, r.len * t, o); const d = off === null ? 0 : r.w / 2 + off; return [o[0] - o[3] * d, o[1] + o[2] * d, Math.atan2(o[2], o[3]) + dy]; };
const Q = names.length ? names : Object.keys(PHO), rep = {};
await Promise.all(Array.from({ length: Math.min(+(opt.jobs || 1), Q.length) }, async () => { const { browser, url, close } = await launch(opt.dist);
  while (Q.length) { const k = Q.shift(), [x, z, yaw] = where(PHO[k]), page = await browser.newPage({ viewport: { width: w, height: h } }), er = [], t0 = Date.now(); page.on('pageerror', (e) => er.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') er.push(m.text().slice(0, 1200)); });
    await page.addInitScript(() => { window.__norender = true; });
    try { await page.goto(`${url}?shot&fresh&first&lang=vi&dpr=1&q=${opt.q || 'medium'}&h=${H[0]}&at=${x.toFixed(2)},${z.toFixed(2)}&yaw=${yaw.toFixed(3)}&pitch=${opt.pitch || 0.02}${opt.extra ? '&' + opt.extra : ''}`);
      await page.waitForFunction(() => window.__ready === true, null, { timeout: 150000 }); await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; });
      for (const hh of H) { const r = await page.evaluate(([hh, first]) => new Promise((res) => { const g = window.__game; if (!first) g.sim.g.jumpTo(hh); const f0 = g.R.frame; window.__norender = false; const t = setInterval(() => { if (g.R.frame - f0 < 5) return; clearInterval(t); const i = g.R.r.info.render; res({ calls: i.calls, tris: i.triangles }); }, 20); }), [hh, hh === H[0]]);
        await page.screenshot({ path: path.join(out, `${k}_${String(hh).replace('.', 'g')}.jpg`), type: 'jpeg', quality: 86, timeout: 90000 }); await page.evaluate(() => { window.__norender = true; }); rep[`${k}_${hh}`] = r; }
    } catch (e) { er.push(e.message.split('\n')[0]); }
    console.log(k, `${((Date.now() - t0) / 1000).toFixed(0)}s`, JSON.stringify(rep[`${k}_${H[0]}`] || null), er.length ? `LỖI ${er.join(' | ')}` : ''); await page.close(); } await close(); }));
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(rep, null, 1)); process.exit(0);
