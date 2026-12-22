/* global K */ // Hộp đồ nghề cho các bài chơi thử quán xá: mở trang, dựng K trong trang để tua phố, nhảy giờ, đứng trước một quán, bấm E, bấm nút trên thực đơn.
export async function vao(page, url, q) {
  await page.goto(`${url}?shot&q=medium&${q}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 80000 });
  await page.evaluate(() => {
  const g = window.__game, S = g.sim, B = S.by.shop; window.K = { g, S, B, noi: [] }; const t0 = g.hud.toast.bind(g.hud); g.hud.toast = (t, ...a) => { K.noi.push(t); return t0(t, ...a); };
  K.buoc = (sec, dt = 0.1, nhanh = 1) => { for (let t = 0; t < sec; t += dt) { g.sky.hours += dt * g.sky.speed * nhanh; if (g.sky.hours >= 24) { g.sky.hours -= 24; g.season.nextDay(); } S.tick(dt); g.player.update(dt, g.input, g.cam.yaw); g.crowd.hours = g.sky.hours; g.crowd.update(dt, g.player, g.camera); S.update(dt); } };
  K.toi = (h) => { while (g.sky.hours > h) { g.sky.hours -= 24; g.season.nextDay(); } g.sky.hours = h; K.S.tick(0.05); g.crowd.quick = true; g.crowd.folkT = 0; K.buoc(1); };
  K.E = () => { const o = S.prompt() || S.grab; if (o) o.act(S); return o ? o.text : null; }; K.menu = () => (B.ui && B.ui.on ? [...document.querySelectorAll('#quan .mon button')].map((b) => b.textContent) : null); K.loi = () => document.querySelector('#quan .loi')?.textContent; K.bam = (re) => { const b = [...document.querySelectorAll('#quan button')].find((q) => new RegExp(re, 'i').test(q.textContent)); if (b) b.click(); return !!b; };
  K.quan = (id) => { const L = B.near(g.player.pos.x, g.player.pos.z, 200); return (id ? L.find((e) => e.q.id === id) : L[0]).q; }; K.dung = (q, lx, lz, w = q.yaw + Math.PI) => { const [x, z] = q.out(lx, lz); g.player.teleport(x, z, w); g.cam.snap(g.player); K.S.tick(0.05); g.crowd.quick = true; g.crowd.folkT = 0; K.buoc(1.2); };
  K.ghi = () => S.store();
  });
}
// vẽ vài khung rồi chụp
export async function chup(page, file, f = null, a = null) { await page.evaluate(() => { window.__norender = false; }); if (f) await page.evaluate(f, a); await page.waitForTimeout(2200); await page.screenshot({ path: file, type: 'jpeg', quality: 86, timeout: 60000 }); await page.evaluate(() => { window.__norender = true; }); }
