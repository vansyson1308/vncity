// Soi mặt phố ở tầm mắt người: đứng trên vỉa hè (hoặc giữa lòng đường) nhìn dọc phố, mỗi phố vài giờ khác nhau, để so trước/sau cùng góc.
// Dùng: node tools/pho_shots.mjs <thư mục ảnh> [tên phố ...] [--gio=8,12,17.4,20] [--q=medium] [--dist=dist] [--size=960x540] [--extra=wx=rain] [--jobs=1]
// Đo luôn: số lệnh vẽ, tam giác, thời gian vẽ một khung (phần mềm, chỉ để so trước/sau trên cùng máy).
import fs from 'node:fs';
import path from 'node:path';
import { Buffer } from 'node:buffer';
import { launch } from './postcards.mjs';
import { decodeWorld, alongAt } from '../src/world/data.js';

// [tên phố, đoạn thứ mấy (dài nhất trước), quãng 0..1, chỗ đứng ngang (m tính từ mép đường: dương là trên vỉa hè phải, âm là dưới lòng đường, null: giữa đường), lệch hướng nhìn]
const P = (name, t = 0.45, off = -1.2, dy = 0.5) => [name, 0, t, off, dy];
export const PHO = { hang_ma: P('Phố Hàng Mã'), hang_bac: P('Phố Hàng Bạc', 0.4), hang_thiec: P('Phố Hàng Thiếc', 0.35), hang_quat: P('Phố Hàng Quạt'), hang_chieu: P('Phố Hàng Chiếu'), lan_ong: P('Phố Lãn Ông'), hang_buom: P('Phố Hàng Buồm'), hang_dao: P('Phố Hàng Đào'), hang_be: P('Phố Hàng Bè'), hang_tre: P('Phố Hàng Tre', 0.4), ta_hien: P('Phố Tạ Hiện', 0.45, null, 0.3), trang_tien: P('Phố Tràng Tiền', 0.5), ngo_gach: P('Ngõ Gạch', 0.5), phan_dinh_phung: P('Phố Phan Đình Phùng', 0.5), dinh_tien_hoang: P('Phố Đinh Tiên Hoàng', 0.4), hang_duong: P('Phố Hàng Đường'), hang_gai: P('Phố Hàng Gai', 0.5) };
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split(/=(.*)/s)));
const [out = 'shots', ...names] = args.filter((a) => !a.startsWith('--')), H = (opt.gio || '8,12,17.4,20').split(',').map(Number), [w, h] = (opt.size || '960x540').split('x').map(Number);
const W = decodeWorld(JSON.parse(fs.readFileSync(new URL('../public/world/hanoi.json', import.meta.url), 'utf8'))); fs.mkdirSync(out, { recursive: true });
const where = ([name, n, t, off, dy]) => { const rs = W.roads.filter((r) => W.names[r.name] === name).sort((a, b) => b.len - a.len); if (!rs.length) throw new Error(`không thấy ${name}`); const r = rs[Math.min(n, rs.length - 1)], o = [0, 0, 0, 0, 0]; alongAt(r, r.len * t, o); const d = off === null ? 0 : r.w / 2 + (opt.off ? +opt.off : off); return [o[0] - o[3] * d, o[1] + o[2] * d, Math.atan2(o[2], o[3]) + (opt.lech ? +opt.lech : dy)]; };
const Q = names.length ? names : Object.keys(PHO), at = Q.map((k) => where(PHO[k])), rf = path.join(out, 'report.json'), rep = fs.existsSync(rf) ? JSON.parse(fs.readFileSync(rf, 'utf8')) : {};
// Một trang cho cả loạt: nạp lần đầu lâu, sau đó chỉ việc bay sang phố khác.
const { browser, url, close } = await launch(opt.dist), page = await browser.newPage({ viewport: { width: w, height: h } }), er = [], t0 = Date.now(), sec = () => `${((Date.now() - t0) / 1000).toFixed(0)}s`;
page.on('pageerror', (e) => er.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') er.push(m.text().slice(0, 1500)); }); await page.addInitScript(() => { window.__norender = true; });
await page.goto(`${url}?shot&fresh&first&lang=vi&dpr=1&q=${opt.q || 'medium'}&h=${H[0]}&at=${at[0][0].toFixed(2)},${at[0][1].toFixed(2)}&yaw=${at[0][2].toFixed(3)}&pitch=${opt.pitch || 0.02}${opt.extra ? '&' + opt.extra : ''}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 150000 }); await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; window.__game.player.bike.visible = false; }); console.log('nạp xong', sec());
for (let i = 0; i < Q.length; i++) { const k = Q[i];
  if (i) await page.evaluate(async ([x, z, yaw]) => { const g = window.__game; g.warp(x, z, yaw); for (let n = 0; n < 900 && g.warping; n++) await new Promise((r) => setTimeout(r, 50)); g.player.pos.x = x; g.player.pos.z = z; for (let n = 0; n < 400 && (g.chunks.want.length || g.chunks.pending.size || g.chunks.lampsDirty); n++) await new Promise((r) => setTimeout(r, 50)); }, at[i]);
  for (const hh of H) { // vài khung cho trường đèn, bóng đổ kịp dựng, rồi vẽ thêm một khung và lấy thẳng ảnh từ canvas
    const [r, jpg] = await page.evaluate(([hh, yaw]) => new Promise((res) => { const g = window.__game; g.sim.g.jumpTo(hh); g.cam.yaw = yaw + Math.PI; g.cam.pyaw = yaw; const f0 = g.R.frame; window.__norender = false; const t = setInterval(() => { if (g.R.frame - f0 < 3) return; clearInterval(t); window.__norender = true; g.R.render(16, g.sky.exposure * (g.G.eye || 1), g.sky.night); const c = g.R.r.domElement.toDataURL('image/jpeg', 0.88), q = g.R.r.info.render; res([{ calls: q.calls, tris: q.triangles }, c]); }, 10); }), [hh, at[i][2]]);
    fs.writeFileSync(path.join(out, `${k}_${String(hh).replace('.', 'g')}.jpg`), Buffer.from(jpg.split(',')[1], 'base64')); rep[`${k}_${hh}`] = r; fs.writeFileSync(rf, JSON.stringify(rep, null, 1)); }
  console.log(k, sec(), JSON.stringify(rep[`${k}_${H[0]}`]), er.length ? `LỖI ${er.join(' | ')}` : ''); er.length = 0; }
await close(); process.exit(0);
