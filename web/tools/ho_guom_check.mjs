// Kiểm tra trục cảnh Hồ Gươm: phố Đinh Tiên Hoàng, nghi môn, cầu Thê Húc, đảo Ngọc. Bộ góc máy cố định để so trước và sau.
//   node tools/ho_guom_check.mjs anh <thư mục> [góc ...] [--q=high] [--size=1280x720] [--dist=dist] [--hud] [--extra=guong=0] [--vang=nguoi: đếm lại khi chỉ ẩn người và xe, sạp cây nhà đèn còn đủ | --vang: ẩn mọi lưới lặp như vòng 7]
//   node tools/ho_guom_check.mjs chuoi <thư mục> [xe] [--q=] [--dist=]   chuỗi khung hình khi đi thật: cầu, xoay ở cổng, chạy xe
//   node tools/ho_guom_check.mjs choi [bài ...] [--dist=dist]      các bài chơi thật (danh sách ở BAI)
// Mỗi ảnh kèm vị trí máy quay thật sau va chạm trong may.json. Mọi thông số ghim trên đường dẫn nên hai bản chụp cùng điều kiện.
import fs from 'node:fs';
import path from 'node:path';
import { launch } from './postcards.mjs';
import { Buffer } from 'node:buffer';
import { openGame, pilot, anVaDem } from './ride_lib.mjs';
import { banDung } from './ban_dung.mjs';

const B = [83.5, -215.5], D = [-0.99524, -0.09736]; // đầu cầu phía bờ, hướng tim cầu ra đảo (world/landmarks/sites.js)
const cau = (d, l = 0) => `${(B[0] + D[0] * d - D[1] * l).toFixed(2)},${(B[1] + D[1] * d + D[0] * l).toFixed(2)}`, RA = -1.668, VE = 1.4734;
export const GOC = {
  mo_dau: 'h=6.66&site=ngoc_son_gate&back=7',
  thap_but: `h=6.66&at=${cau(-22)}&yaw=${RA}&pitch=-0.05`,
  dai_nghien: `h=16.5&at=${cau(-3)}&yaw=${RA}&pitch=0.1`,
  giua_cau_dao: `h=16.5&at=${cau(22)}&yaw=${RA}&pitch=0.06`,
  giua_cau_bo: `h=8&at=${cau(24)}&yaw=${VE}&pitch=0.06`,
  cau_dinh: `h=15&at=${cau(34)}&yaw=-0.62&pitch=0.03`,
  dau_cau: `h=10&at=${cau(-4.5, 1.9)}&yaw=-1.95&pitch=0.22&zoom=0.7`,
  tay_vin: `h=9&first&at=${cau(20, 0.75)}&yaw=-0.95&pitch=0.42`,
  cua_gia: `h=9&first&at=${cau(-14.2, -2.4)}&yaw=-1.55&pitch=0.02`,
  ke_da: `h=9&first&at=101,-231.6&yaw=-2.5&pitch=0.5`,
  gam_cau: 'h=9&at=85.2,-206.6&yaw=-2.1&pitch=-0.02',
  sau_dac_nguyet: 'h=16&at=32.7,-220.5&yaw=-0.75&pitch=0.02',
  san_dong: 'h=9&at=35.9,-207&yaw=-1.75&pitch=0',
  // vòng 7: sân đông nhìn chiều ngược lại, và lệch hai bên lối đi 2 m
  san_dong_nguoc: 'h=9&at=35.9,-207&yaw=1.39&pitch=0',
  san_dong_bac: 'h=9&at=35.5,-209&yaw=-1.75&pitch=0',
  san_dong_nam: 'h=9&at=36.3,-205&yaw=-1.75&pitch=0',
  san_dong_xuong: 'h=9&at=35.2,-212&yaw=-0.1&pitch=0',
  san_dong_len: 'h=9&at=33.4,-198&yaw=3.0&pitch=0',
  // vòng 7: cụm Bưu điện và Tháp Hòa Phong
  hoa_phong_cheo: 'h=16&at=109,268&yaw=1.6&pitch=-0.1',
  hoa_phong_gan: 'h=9&at=111.4,279&yaw=2.55&pitch=-0.02',
  hoa_phong_chan: 'h=9&first&at=112,268.4&yaw=0.95&pitch=0.05',
  qua_vom: 'h=16&first&at=121.5,273.3&yaw=-1.7&pitch=0',
  bd_nguoc: 'h=9&at=132,257&yaw=-0.83&pitch=0.02',
  bd_sanh: 'h=16&at=136.5,239.5&yaw=1.436&pitch=-0.1',
  bd_can: 'h=16&first&at=139.4,247.2&yaw=2.3&pitch=0.02',
  bd_xa: 'h=16&at=112,345&yaw=2.82&pitch=-0.05',
  bd_bac: 'h=16&at=114,212&yaw=0.75&pitch=-0.12',
  qt_bac: 'h=16&at=-88,-395&yaw=0.4&pitch=-0.05', qt_ho: 'h=16&at=-60,-324&yaw=3.4&pitch=-0.05', qt_dai: 'h=16&at=-66,-337&yaw=-2.4&pitch=-0.12', qt_dong: 'h=16&at=60,-318&yaw=1.9&pitch=0', nha_hat: 'h=16&at=101,-318&yaw=1.95&pitch=0.05', nha_hat_dem: 'h=19.5&at=88,-311&yaw=1.95&pitch=0.05',
  plaza_goc: 'h=16&at=95,385&yaw=0.75&pitch=0.05', plaza_khay: 'h=16&at=60,372&yaw=1.35&pitch=0.03', plaza_dem: 'h=19.5&at=95,385&yaw=0.75&pitch=0.05', kem: 'h=16&at=160,384&yaw=1.3&pitch=0', dong_ho: 'h=17.75&first&at=128,252&yaw=2.1&pitch=-0.72&zoom=0.5',
  bd_dem: 'h=19.5&at=109,268&yaw=1.6&pitch=-0.1',
  khay_re: 'h=16&at=84,352.5&yaw=0.55&pitch=-0.04', // đang đi trên Hàng Khay, sắp rẽ sang Tràng Tiền
  mua_phong: 'h=16&wx=rain&at=109,268&yaw=1.6&pitch=-0.1', mua_nha_hat: 'h=19.5&wx=rain&at=88,-311&yaw=1.95&pitch=0.05', mua_plaza: 'h=19.5&wx=rain&at=95,385&yaw=0.75&pitch=0.05', mua_quang_truong: 'h=19.5&wx=rain&at=-66,-337&yaw=-2.4&pitch=-0.12',
  mat_nam: 'h=10&at=22.6,-195&yaw=3.29&pitch=0',
  dinh_gan: 'h=9&at=31.6,-187.6&yaw=-1.5&pitch=0.02',
  dinh_nam: 'h=16&at=13.9,-193&yaw=1.05&pitch=0.02',
  dinh_bo: 'h=16.5&at=104,-200.7&yaw=-1.42&pitch=0.02&zoom=0.6',
  dinh_nguoc: 'h=17.35&at=104,-200.7&yaw=-1.42&pitch=0.02&zoom=0.6',
  hoang_hon: 'h=17.75&at=97.3,-203.6&yaw=-1.94&pitch=0.05',
  dem_den: 'h=19.5&at=97.3,-203.6&yaw=-1.94&pitch=0.05',
  dem_tat: 'h=23.6&at=97.3,-203.6&yaw=-1.94&pitch=0.05',
  mua_phun: 'h=17.75&wx=drizzle&at=97.3,-203.6&yaw=-1.94&pitch=0.05',
  mua_khuya: 'h=23.6&wx=drizzle&at=97.3,-203.6&yaw=-1.94&pitch=0.05',
  thap_rua_ro: 'h=6.3&at=-71.2,114.3&yaw=1.72&pitch=0.04&wx=mist',
  thap_rua: 'h=6.3&wx=mist&at=-69.5,123.8&yaw=1.834&pitch=0.03',
  ra_pho: `h=9&at=${cau(-28)}&yaw=${VE}&pitch=0`,
  bong_bac: 'h=16.8&at=101,-231.4&yaw=-1.22&pitch=0.02',
  bong_dem: 'h=20&at=101,-231.4&yaw=-1.22&pitch=0.02',
  bong_khuya: 'h=23.4&at=101,-231.4&yaw=-1.22&pitch=0.02',
  bong_nam: 'h=16.8&at=95.5,-203.2&yaw=-1.95&pitch=0.02',
  mat_pho: 'h=8.5&at=128,-214&yaw=1.35&pitch=-0.04',
  mat_pho_xien: 'h=16&at=136,-232&yaw=0.9&pitch=-0.06',
  doi_chung: 'h=12&street=Phố Hàng Đào&along=0.5&pitch=0.08',
  // vòng 8: bốn phố từ quảng trường tới chợ Đồng Xuân, xuôi và ngược; chỗ từng kẹt; cửa chính; quầy ô mai; chợ đêm. yaw là hướng Minh nhìn
  hang_dao: 'h=10&thu=2&at=-106,-444&yaw=-2.79&pitch=-0.02', hang_dao_ve: 'h=10&thu=2&at=-140,-536&yaw=0.33&pitch=-0.02', hang_ngang: 'h=10&thu=2&at=-172,-613&yaw=-2.68&pitch=-0.02', hang_ngang_ve: 'h=16&thu=2&at=-214,-698&yaw=0.46&pitch=-0.02',
  hang_duong: 'h=10&thu=2&at=-238,-754&yaw=-2.82&pitch=-0.02', hang_duong_ve: 'h=16&thu=2&at=-270,-850&yaw=0.33&pitch=-0.02', dong_xuan: 'h=10&thu=2&at=-300,-930&yaw=-2.66&pitch=-0.02', dong_xuan_ve: 'h=16&thu=2&at=-362,-1034&yaw=0.5&pitch=-0.02',
  kem_ngoai: 'h=16&at=176,387.5&yaw=1.3&pitch=0', // góc kem (160; 384) ở vòng 7 trở về trước nằm trong một căn nhà vẽ lệch giữa đường, phố chỉ có nửa số người: so hai bản thì dùng góc này
  cho_ket: 'h=10&thu=2&at=-324.35,-981&yaw=-2.66', cho_cua: 'h=10&thu=2&at=-345,-1005.9&yaw=1.99&pitch=0.02', o_mai: 'h=10&thu=2&at=-246.2,-777&yaw=-1.95&pitch=0.03', o_mai_toi: 'h=20&thu=2&at=-246.2,-777&yaw=-1.95&pitch=0.03',
  cho_dem: 'h=20&thu=5&at=-193.5,-649&yaw=-2.68&pitch=0', cho_dem_ve: 'h=20&thu=5&at=-240,-756&yaw=0.42&pitch=0', cho_dem_mua: 'h=20&thu=5&wx=pour&at=-193.5,-649&yaw=-2.68&pitch=0', cho_dem_cho: 'h=20&thu=5&at=-318,-968&yaw=-2.66&pitch=0', pho_mua: 'h=17&thu=2&wx=pour&at=-238,-754&yaw=-2.82&pitch=-0.02',
};
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split(/=(.*)/s))), [bai, ...rest] = args.filter((a) => !a.startsWith('--'));
const [W, H] = (opt.size || '1280x720').split('x').map(Number);

export async function mo(browser, url, q, size = [W, H]) { // mở game trong ngữ cảnh trình duyệt riêng, chưa vẽ cho tới khi sẵn sàng
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] } }), page = await ctx.newPage(); page.loi = [];
  page.on('console', (m) => { if (m.type() === 'error') page.loi.push(m.text().slice(0, 600)); }); page.on('pageerror', (e) => page.loi.push(e.message));
  await page.addInitScript(() => { window.__norender = true; });
  await page.goto(`${url}?shot&fresh&lang=vi&dpr=1&${/(^|&)wx=/.test(q) ? '' : 'wx=clear&'}${q}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 400000 }); return page;
}
export const ve = (page, n = 5) => page.evaluate((n) => new Promise((res) => { const g = window.__game, r0 = g.R.frame; window.__norender = false; const t = setInterval(() => { if (g.R.frame - r0 >= n) { clearInterval(t); res(); } }, 30); }), n);

async function anh() {
  const [out = 'shots/ho_guom', ...names] = rest, Q = names.length ? names : Object.keys(GOC), may = {}; fs.mkdirSync(out, { recursive: true });
  await Promise.all(Array.from({ length: Math.min(+(opt.jobs || 3), Q.length) }, async () => { const { browser, url, close } = await launch(opt.dist);
    while (Q.length) { const k = Q.shift(), page = await mo(browser, url, `q=${opt.q || 'high'}&${GOC[k]}${opt.extra ? '&' + opt.extra : ''}`); try {
      if (!('hud' in opt)) await page.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; });
      await ve(page, +(opt.frames || 5)); await page.screenshot({ path: path.join(out, `${k}.jpg`), type: 'jpeg', quality: 90, timeout: 400000 });
      may[k] = await page.evaluate((vang) => { const g = window.__game, i = g.R.r.info, c = g.camera, r = (v) => +v.toFixed(2); // tinh: lệnh vẽ và tam giác của riêng phố, cây và công trình trong khung (một lượt vẽ, không kể người, xe, bóng đổ), nên hai bản so được từng con số
        const M = c.projectionMatrix.clone().multiply(c.matrixWorldInverse).elements, L = [0, 1, 2].flatMap((a) => [1, -1].map((k) => { const p = [0, 1, 2, 3].map((q) => M[3 + q * 4] + k * M[a + q * 4]), n = Math.hypot(p[0], p[1], p[2]); return p.map((v) => v / n); })), T = [0, 0];
        for (const m of [...g.chunks.group.children, ...g.landmarks.map((l) => l.mesh)]) { if (!m.visible || !m.geometry || !m.geometry.index) continue; m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere, v = b.center.clone().applyMatrix4(m.matrixWorld); if (L.some((p) => p[0] * v.x + p[1] * v.y + p[2] * v.z + p[3] < -b.radius)) continue; T[0]++; T[1] += m.geometry.index.count / 3; }
        // mức Đẹp và Vừa chỉ vẽ bóng đổ cách khung, nên đếm riêng: khung không vẽ bóng (khong) và khung có vẽ bóng (bong), cùng một lúc đứng yên
        window.__norender = true; const K = []; if (vang === '') g.scene.traverse((m) => { if (m.isInstancedMesh || (m.geometry && m.geometry.isInstancedBufferGeometry)) m.visible = false; }); for (let n = 0; n < 6; n++) { g.R.render(16, g.sky.exposure * (g.G.eye || 1), g.sky.night); K.push([i.render.calls, i.render.triangles]); } K.sort((a, b) => a[0] - b[0]);
        return { may: [r(c.position.x), r(c.position.y), r(c.position.z)], fov: r(c.fov), minh: [r(g.player.pos.x), r(g.player.y), r(g.player.pos.z)], calls: i.render.calls, tris: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures, tinh: T, khong: K[0], bong: K.at(-1) }; }, opt.vang); if (opt.vang === 'nguoi') { const v = await anVaDem(page); Object.assign(may[k], { vang: v }); if (!v.nguyen) page.loi.push('ẩn người và xe làm mất cả thứ khác'); }
    } catch (e) { page.loi.push(e.message.split('\n')[0]); } console.log(k.padEnd(15), JSON.stringify(may[k] || null), page.loi.length ? 'LỖI ' + page.loi.join(' | ') : ''); await page.context().close(); }
    await close(); }));
  may._ban = { ...banDung(opt.dist), lenh: `node tools/ho_guom_check.mjs ${args.join(' ')}`, ghi_chu: 'may: máy quay thật sau va chạm; khong/bong: [lệnh vẽ, tam giác] ở khung không vẽ và có vẽ bóng đổ; tinh: chỉ phố, cây, công trình' }; // ma_nguon là HEAD lúc chụp, bam là nội dung bản dựng
  fs.writeFileSync(path.join(out, 'may.json'), JSON.stringify(may, null, 1));
}

// ================= BÀI CHƠI THẬT =================
// gia: dữ liệu giả (thiếu nhà, trùng tên, nhà cùng tên nơi khác) và bảng cao độ cầu, không cần trình duyệt.
// di: đi bộ bằng phím từ nghi môn sang đền, vòng xuống đình, bước lên nền, quay về bờ. xoay: xoay máy quay. va: tì vào cột, tường, mép kè.
// khoanhkhac: hai khoảnh khắc ở hồ. luu: bản lưu cũ. vong: ra vào khu ba vòng. muc: đổi mức hình bằng nút trong Cài đặt. hong: mô hình không nạp được, mạng chậm, 404.
let sai = 0; const dung = (ok, m) => { console.log(ok ? '✓' : '✗', m); if (!ok) sai++; return ok; };
const BAI = {
  async gia() {
    const { decodeWorld, CURB } = await import('../src/world/data.js'), { resolveSites, siteDecks, siteFloors, siteCollision, SITES } = await import('../src/world/landmarks/sites.js');
    const { buildContext } = await import('../src/world/gen/context.js'), { Nav } = await import('../src/world/nav.js'), { deckY, build, SPANS, LENGTH } = await import('../src/world/landmarks/cau_the_huc.js'), { G } = await import('../src/core/geo.js');
    const W = decodeWorld(JSON.parse(fs.readFileSync('public/world/hanoi.json', 'utf8'))), S0 = SITES.filter((s) => s.fit), ten = (b) => W.names[b.name], warn = console.warn; console.warn = () => {};
    const thu = (bs) => { const w = { ...W, buildings: bs, names: W.names }; return resolveSites(w, S0); }, that = thu(W.buildings);
    for (const s of S0) { const r = that.find((q) => q.id === s.id), con = buildContext(W, resolveSites(W)), la = W.buildings.filter((b) => ten(b) === s.name); dung(!r.why && la.length === 1, `${s.id}: bản đồ có đúng ${la.length} nhà «${s.name}», khớp`);
      dung(![...con.chunkBld.values()].flat().some((b) => ten(b) === s.name && !b.ghost), `${s.id}: khối nhà cũ đã bỏ khỏi lưới phố, không giữ bản thứ hai`);
      const goc = la[0], doi = (dx) => ({ ...goc, cx: goc.cx + dx, i: 9e5, p: goc.p.map((v, i) => (i & 1 ? v : v + dx)), bb: [goc.bb[0] + dx, goc.bb[1], goc.bb[2] + dx, goc.bb[3]] }), khac = W.buildings.filter((b) => b !== goc);
      dung(!!thu(khac).find((q) => q.id === s.id).why, `${s.id}: thiếu nhà thì báo lý do, không dựng mô hình`); dung(!!thu([...W.buildings, doi(6)]).find((q) => q.id === s.id).why, `${s.id}: hai nhà trùng tên cạnh nhau thì báo lý do, không xoá nhà nào`);
      const xa = doi(900), w2 = { ...W, buildings: [...W.buildings, xa] }, r2 = resolveSites(w2), c2 = buildContext(w2, r2); dung(!r2.find((q) => q.id === s.id).why && !xa.skip && [...c2.chunkBld.values()].flat().includes(xa), `${s.id}: nhà trùng tên cách 900 m vẫn còn nguyên`);
      dung(!!thu([...khac, { ...goc, area: goc.area * 9 }]).find((q) => q.id === s.id).why, `${s.id}: đúng tên nhưng sai cỡ thì không nhận`); }
    console.warn = warn;
    // cao độ mặt cầu: công thức của mô hình, Nav, và đỉnh lưới ván thật
    const nav = new Nav(W), R = resolveSites(W), th = R.find((s) => s.id === 'cau_the_huc'); for (const d of siteDecks(R)) nav.addDeck(d); for (const f of siteFloors(R)) nav.addFloor(f);
    const g = new G(); build(g); const van = []; for (let i = 0; i < g.idx.length; i += 3) { const v = [0, 1, 2].map((k) => g.idx[i + k] * 3), y = v.map((k) => g.pos[k + 1]), z = v.map((k) => g.pos[k + 2]), x = v.map((k) => g.pos[k]); if (Math.max(...x) - Math.min(...x) > 2 && Math.max(...z) - Math.min(...z) > 0.3 && Math.max(...z) - Math.min(...z) < 0.45 && g.nrm[v[0] + 1] > 0.7) van.push([Math.min(...z), Math.max(...z), z, y]); }
    let max = 0; const bang = []; for (let k = 0; k <= SPANS * 4; k++) { const z = Math.min(LENGTH - 0.02, Math.max(0.02, (LENGTH * k) / SPANS / 4)), t = van.find((q) => z >= q[0] && z <= q[1]); if (!t) continue; const [a, b] = [t[2].indexOf(Math.min(...t[2])), t[2].indexOf(Math.max(...t[2]))], ym = t[3][a] + ((t[3][b] - t[3][a]) * (z - t[2][a])) / (t[2][b] - t[2][a]), yn = nav.groundY(th.x + Math.sin(th.yaw) * z, th.z + Math.cos(th.yaw) * z), e = yn - CURB - ym; max = Math.max(max, Math.abs(e)); if (k % 12 === 0) bang.push({ z: +z.toFixed(2), ván: +(ym + CURB).toFixed(4), Nav: +yn.toFixed(4), lệch_mm: +(e * 1000).toFixed(2), 'deckY+CURB': +(deckY(z) + CURB).toFixed(4) }); }
    console.table(bang); dung(van.length > 50 && max < 0.01, `mặt ván và Nav lệch nhiều nhất ${(max * 1000).toFixed(2)} mm (ván thẳng từng 38 cm, Nav là đường cong)`);
    // mọi khối đặc của đình phải nằm trong cột nhìn thấy, giữa các cột phải lọt người
    const d = R.find((s) => s.id === 'dinh_tran_ba'), col = siteCollision(d, []); dung(col.length === 8 * 4 * 5, `đình: ${col.length / 20} cột có va chạm riêng, không có hộp bao cả mái`);
  },
  async di({ url, browser }) {
    const p = await mo(browser, url, 'q=low&h=10&at=121,-211'); await gan(p);
    const r = await p.evaluate(async () => { const g = window.__game, P = g.passport, S = (id) => g.sites.find((s) => s.id === id), f = (s, z, x = 0) => [s.x + Math.sin(s.yaw) * z + Math.cos(s.yaw) * x, s.z + Math.cos(s.yaw) * z - Math.sin(s.yaw) * x], th = S('cau_the_huc'), gate = S('ngoc_son_gate'), d = S('dinh_tran_ba'), s = P.byId.get('thap_but_dai_nghien').s;
      g.player.teleport(s[0], s[1]); window.__norender = true; const log = window.__log = []; let px = g.player.pos.x, pz = g.player.pos.z, buoc = 0, cao = 0, nuoc = 0; const iv = setInterval(() => { const q = g.player.pos, D = Math.hypot(q.x - px, q.z - pz); buoc = Math.max(buoc, D); px = q.x; pz = q.z; cao = Math.max(cao, Math.abs(g.player.y - g.nav.groundY(q.x, q.z, g.player.y))); log.push([+q.x.toFixed(2), +q.z.toFixed(2), +g.player.y.toFixed(2)]); }, 40), out = {};
      out.di = await window.__walk([f(gate, 0), f(gate, -13.4), f(th, -6), f(th, 0), f(th, 23), f(th, 46), P.byId.get('den_ngoc_son').s]); out.dau = ['cau_the_huc', 'den_ngoc_son'].filter((i) => P.visited.has(i)); out.dao = [px, pz];
      out.xuong = await window.__walk([[35.2, -212], [35.9, -205], [32.6, -196.6], [23.2, -194.6], f(d, -6.2)]); out.len = await window.__walk([f(d, -4.2), f(d, 0)], false); out.yDinh = g.player.y; out.qua = await window.__walk([f(d, 5.2)], false); out.yNam = g.player.y; out.tren = await window.__walk([f(d, 0), f(d, -6.2)], false);
      out.ve = await window.__walk([[23.2, -194.6], [32.6, -196.6], [35.9, -205], [35.2, -212], P.byId.get('den_ngoc_son').s, f(th, 46), f(th, 23), f(th, 0), f(th, -6), f(gate, -13.4), f(gate, 0), f(gate, 6)]); clearInterval(iv); out.bo = [px, pz]; out.buoc = buoc; out.cao = cao; out.n = log.length; return out; });
    console.log(JSON.stringify(r)); if (opt.log) fs.writeFileSync(opt.log, JSON.stringify(await p.evaluate(() => window.__log)));
    dung(r.di === -1 && r.dau.length === 2, `A1 bằng phím: qua nghi môn, nghi môn nội, Đài Nghiên, cầu, tới đền; dấu ${r.dau}`); dung(r.xuong === -1 && r.len === -1 && Math.abs(r.yDinh - 0.61) < 0.03, `vòng xuống đình, bước lên nền cao ${(r.yDinh - 0.16).toFixed(2)} m so với sân`);
    dung(r.qua === -1 && r.yNam < 0.25 && r.tren === -1, 'xuống bậc nam rồi quay lên được'); dung(r.ve === -1, 'quay về bờ, ra phố'); dung(r.buoc < 1.2, `không nhảy cóc: bước dài nhất giữa hai lần đo ${r.buoc.toFixed(2)} m`); return p.loi;
  },
  async xoay({ url, browser }) {
    const p = await mo(browser, url, 'q=low&h=10&at=121,-211', [640, 360]); await gan(p);
    for (const [ten, x, z] of [['giữa nghi môn nội', 94.1, -214.5], ['sau Đắc Nguyệt', 32.7, -220.5], ['hiên tiền tế', 20.1, -201.6], ['trong đình', 23.7, -186.9], ['giữa cầu', 60.5, -217.7]]) {
      const r = await p.evaluate(async ([x, z]) => { const g = window.__game; window.__norender = false; g.player.teleport(x, z); await new Promise((q) => setTimeout(q, 1500)); let den = 0, gan = 9; for (let k = 0; k < 12; k++) { g.cam.yaw = (k / 12) * 6.2832; g.input.lastLook = performance.now(); den = Math.max(den, await window.__dark()); gan = Math.min(gan, g.cam.close); } return { den, gan, y: g.player.y, at: [g.player.pos.x, g.player.pos.z] }; }, [x, z]);
      dung(r.den < 0.5, `xoay 360° ${ten}: khung tối nhất ${(r.den * 100).toFixed(0)}% điểm đen, máy quay gần nhất ${r.gan.toFixed(2)} m, y ${r.y.toFixed(2)}`); } return p.loi;
  },
  // Tì vào vật rồi giữ phím: phải thật sự tới sát mặt vật, dừng ở đúng phía, từng bước đều không lọt sang bên kia. Bước theo nhịp của bài nên máy chậm không được tính là "đã chặn".
  async va() {
    const { page: p, errs, close } = await openGame('q=low&h=10&wx=clear&at=30,-196', { w: 640, h: 360 }); try {
    const r = await p.evaluate(() => { const g = window.__game, S = (id) => g.sites.find((s) => s.id === id), out = [], nuoc = (x, z) => g.nav.isWater(x, z) && !g.nav.deckAt(x, z, 0); const W = (s, x, z) => [s.x + Math.cos(s.yaw) * x + Math.sin(s.yaw) * z, s.z - Math.sin(s.yaw) * x + Math.cos(s.yaw) * z];
      // mat: khoảng cách từ chỗ xuất phát tới mặt vật, đo bằng tia của bản đồ va chạm, hoặc tới mép nước, độc lập với việc người có tới đó không
      const day = (ten, [x, z], [tx, tz], s = 2.4, loai = 'vat', phim = 'w') => { g.player.teleport(x, z, 0, false); window.__keys(''); window.__step(4, 1 / 30); x = g.player.pos.x; z = g.player.pos.z; const L = Math.hypot(tx - x, tz - z), dx = (tx - x) / L, dz = (tz - z) / L, y = g.player.y; let mat = null;
        if (loai === 'nuoc') { for (let d = 0; d < 14; d += 0.02) if (nuoc(x + dx * d, z + dz * d)) { mat = d; break; } } else if (loai === 'bac') { for (let d = 0; d < 9; d += 0.02) if (g.nav.groundY(x + dx * d, z + dz * d, y + 0.6) > y + 0.3) { mat = d; break; } } else if (loai === 'vat') { const h = g.nav.raycast(x, z, dx, dz, 9, y + 1); mat = h < 9 ? h : null; }
        const buoc = []; let uot = 0; for (let i = 0; i < Math.round(s * 30); i++) { g.cam.yaw = Math.atan2(dx, dz) + Math.PI; g.input.lastLook = performance.now(); window.__keys(phim); window.__step(1, 1 / 30); const q = g.player.pos; buoc.push([(q.x - x) * dx + (q.z - z) * dz, (q.x - x) * -dz + (q.z - z) * dx]); if (nuoc(q.x, q.z)) uot++; } window.__keys('');
        out.push({ ten, loai, phim, mat, toi: Math.max(...buoc.map((b) => b[0])), cuoi: buoc.at(-1)[0], ngang: buoc.at(-1)[1], uot, dai: Math.hypot(...buoc.at(-1)) }); };
      const d = S('dinh_tran_ba'), t = S('den_ngoc_son_dien'), n = S('ngoc_son_gate'); for (const a of [-1, 1]) for (const b of [-1, 1]) day(`cột ngoài đình (${a}, ${b})`, W(d, a * 2.95, b * 3.5 - b * 1.6), W(d, a * 2.95, b * 3.5));
      day('mép nền đình phía đông', W(d, 5.2, 0), W(d, 0, 0), 2.4, 'bac'); day('cửa tiền tế', W(t, 0.8, 11.6), W(t, 0.8, 8)); day('cửa giả nghi môn nội', W(n, 3.4, -11.5), W(n, 3.4, -13.4)); day('kè nam đảo', [29, -183.5], [29, -170], 3, 'nuoc'); day('kè bờ hồ', [97, -203.6], [90, -190], 4, 'nuoc');
      day('đối chứng, không bấm phím', [35.9, -207], [35.9, -200], 2, 'yen', ''); day('đối chứng, cùng phím ấy ở chỗ trống', [35.9, -207], [35.2, -212], 2, 'trong'); day('đi song song mép kè', [100.5, -203], [100.5 + 7, -203 + 9], 3, 'trong'); return out; });
    for (const q of r) { const m = `${q.ten}: `; if (q.loai === 'yen') dung(q.dai < 0.03, `${m}người đứng yên, lệch ${q.dai.toFixed(3)} m`); else if (q.loai === 'trong') dung(q.cuoi > 2.2 && !q.uot, `${m}đi được ${q.cuoi.toFixed(2)} m, không vướng, không ướt`);
      else dung(q.mat !== null && !q.uot && q.toi <= q.mat - 0.05 && q.toi >= q.mat - 0.75 && (q.mat < 0.8 || q.toi > 0.3), `${m}mặt vật cách ${q.mat === null ? '? (không thấy vật)' : q.mat.toFixed(2)} m, đi xa nhất ${q.toi.toFixed(2)} m, dừng còn ${(q.mat - q.toi).toFixed(2)} m, đúng phía, ${q.uot ? 'RƠI XUỐNG NƯỚC' : 'không ướt'}`); } return errs; } finally { await close(); }
  },
  async khoanhkhac({ url, browser }) {
    for (const [id, q] of [['thap_rua_suong', 'h=6.3&wx=mist&at=-69.5,123.8&yaw=1.834&pitch=0.03'], ['the_huc_den', 'h=17.9&at=101,-231.4&yaw=-1.22&pitch=0.02']]) { const p = await mo(browser, url, `q=low&${q}`, [640, 360]); await ve(p, 6);
      const r = await p.evaluate(() => { const g = window.__game, m = g.moments.shoot({ ...g, lit: 0.5, roof: 0 }, document.querySelector('canvas')); return { id: m && m.id, luu: Object.keys(JSON.parse(localStorage.getItem('hn-save-v2') || '{"flags":{}}').flags.moments || {}) }; }); dung(r.id === id, `khoảnh khắc ${id}: máy ảnh nhận ra «${r.id}»`); if (p.loi.length) return p.loi; await p.context().close(); } return [];
  },
  async luu({ browser, url }) {
    const { CU } = await import('./exp_saves.mjs');
    for (const [ten, kho] of Object.entries(CU)) { const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } }), p = await ctx.newPage(), loi = []; p.on('pageerror', (e) => loi.push(e.message)); await p.addInitScript((k) => { window.__norender = true; if (!localStorage.getItem('hn-save-v2')) { for (const [a, b] of Object.entries(k)) localStorage.setItem(a, b); } }, kho); await p.goto(`${url}?q=low&dpr=1&lang=vi`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 200000 });
      const r = await p.evaluate(() => { const P = window.__game.passport; return { v: [...P.visited], m: P.money, r: P.rides, f: P.flags, n: P.items.length }; }), c = JSON.parse(kho['hn-save-v2']); dung(!loi.length && r.n === 44 && r.m === c.money && r.r === c.rides && c.visited.every((x) => r.v.includes(x)) && JSON.stringify(r.f.moments || {}) === JSON.stringify(c.flags.moments || {}) && (r.f.story?.ch ?? 0) === (c.flags.story?.ch ?? 0), `bản lưu «${ten}»: ${r.v.length} dấu, ${r.m} đồng, ${r.r} cuốc, ảnh và chương truyện giữ nguyên; vẫn 44 điểm`); await ctx.close(); } return [];
  },
  async vong({ url, browser }) {
    const p = await mo(browser, url, 'q=low&h=17&at=35.9,-207&yaw=-1.75', [390, 844]); await gan(p); await ve(p, 5);
    const r = await p.evaluate(async () => { const g = window.__game, out = [], cho = async (x, z) => { g.player.teleport(x, z); window.__norender = false; for (let i = 0; i < 160; i++) { await new Promise((q) => setTimeout(q, 150)); if (g.chunks.missingNear(x, z, 140)[0] === 0 && i > 12) break; } };
      for (let k = 0; k < 4; k++) { await cho(35.9, -207); const l = g.landmarks.filter((q) => /^(dinh_tran_ba|den_ngoc_son_dien|cau_the_huc|ngoc_son_gate)$/.test(q.mesh.name)); window.gc && window.gc(); out.push({ calls: window.__info.calls, tris: window.__info.tris, geo: g.R.r.info.memory.geometries, tex: g.R.r.info.memory.textures, heap: Math.round(performance.memory.usedJSHeapSize / 1048576), hien: l.map((q) => `${q.mesh.name}:${q.mesh.visible ? 1 : 0}`).join(), doi: g.nav.chunks.size }); if (k < 3) await cho(-362, 60 + k); } return out; });
    console.table(r.map(({ hien, ...q }) => q)); const a = r[1], b = r.at(-1); dung(new Set(r.map((q) => q.hien)).size === 1 && r[0].hien.split(',').length === 4 && !/:0/.test(r[0].hien), `ra vào ba vòng: bốn công trình đều hiện đúng một bản (${a.hien})`); dung(Math.abs(b.geo - a.geo) <= 6 && b.tex <= a.tex + 2, `sau vòng khởi động, hai vòng nữa không phình: hình học ${a.geo} → ${b.geo}, texture ${a.tex} → ${b.tex}, bộ nhớ JS ${a.heap} → ${b.heap} MB`); return p.loi;
  },
  async muc({ url, browser }) {
    const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } }), p = await ctx.newPage(), loi = []; p.on('pageerror', (e) => loi.push(e.message)); p.on('dialog', (d) => d.accept()); await p.goto(`${url}?shot&dpr=1&q=low&h=10&at=35.9,-207`); const san = () => p.waitForFunction(() => window.__ready === true, null, { timeout: 200000 }); await san(); const nen = () => p.evaluate(() => { const g = window.__game; return g.sites.filter((s) => s.floor).map((s) => { const [a, b, c, d] = s.floor.reduce((m, q) => (q[4] > m[4] ? q : m)), x = (a + c) / 2, z = (b + d) / 2, k = Math.cos(s.yaw), n = Math.sin(s.yaw); return `${s.id}:${g.nav.groundY(s.x + x * k + z * n, s.z - x * n + z * k, 9).toFixed(2)}`; }).join(' '); }), nen0 = await nen();
    for (const q of ['medium', 'high', 'low']) { await p.evaluate((q) => { window.__cu = 1; window.__norender = true; document.querySelector(`#s-quality button[data-q="${q}"]`).click(); }, q); await p.waitForFunction(() => !window.__cu, null, { timeout: 60000 }); await san(); const r = await p.evaluate(() => { const g = window.__game; return [localStorage.getItem('hn-quality'), g.landmarks.filter((l) => /dinh_tran|son_dien/.test(l.mesh.name)).length, new Set(g.nav.floors.map((f) => `${f.x},${f.z}`)).size === g.nav.floors.length, g.R.r.getContext().getError()]; }), n1 = await nen(); dung(r[0] === q && r[1] === 2 && r[2] && n1 === nen0 && /den_ngoc_son|dinh/.test(nen0) && r[3] === 0, `đổi sang ${q} bằng nút Cài đặt: đình và đền có mặt, mọi nền cao còn đúng và không trùng (${n1}), không lỗi WebGL`); } await ctx.close(); return loi;
  },
  // trình duyệt lấy mất ngữ cảnh WebGL rồi trả lại (điện thoại chuyển ứng dụng): hình phải vẽ lại được
  async gl({ url, browser }) {
    const p = await mo(browser, url, 'q=low&h=10&at=35.9,-207&yaw=-1.75', [390, 844]); await gan(p); await ve(p, 5); const anh = async (k) => { const b = await p.screenshot({ type: 'jpeg', quality: 88 }); if (opt.out) fs.writeFileSync(path.join(opt.out, `gl_${k}.jpg`), b); }; await anh('truoc');
    const r = await p.evaluate(async () => { const g = window.__game, gl = g.R.r.getContext(), e = gl.getExtension('WEBGL_lose_context'), sl = (t) => new Promise((q) => setTimeout(q, t)), a = await window.__dark(); e.loseContext(); await sl(1500); const mat = gl.isContextLost(); e.restoreContext(); await sl(1500); window.__norender = false; await sl(12000); return { mat, con: gl.isContextLost(), a, b: await window.__dark(), err: gl.getError() }; });
    await anh('sau'); dung(r.mat && !r.con && r.b < r.a + 0.15, `mất rồi có lại ngữ cảnh WebGL: phần đen trong khung ${Math.round(r.a * 100)}% → ${Math.round(r.b * 100)}%, lỗi ${r.err}`); return p.loi;
  },
  async hong({ url, browser }) {
    for (const id of ['dinh_tran_ba', 'den_ngoc_son_dien']) { const p = await mo(browser, url, `q=low&h=10&at=22.6,-195&yaw=${id[1] === 'i' ? 0.1 : 3.29}&hong=${id}`, [640, 360]); await ve(p, 5); if (opt.out) await p.screenshot({ path: path.join(opt.out, `hong_${id}.jpg`), type: 'jpeg', quality: 88 }); const r = await p.evaluate((id) => { const l = window.__game.landmarks.filter((q) => q.mesh.name === id); return [l.length, l[0] && l[0].mesh.geometry.index.count / 3, window.__game.nav.chunks.has('lm:' + id)]; }, id); dung(r[0] === 1 && r[1] > 10 && r[2], `${id} không nạp được: có khối tạm ${r[1]} tam giác, va chạm vẫn đúng, game vẫn chạy`); await p.context().close(); }
    for (const [ten, xu] of [['mạng chậm thêm 1,5 giây mỗi mô hình', async (r) => { await new Promise((q) => setTimeout(q, 1500)); return r.continue(); }], ['tệp mô hình trả 404', (r) => r.fulfill({ status: 404, body: '' })]]) { const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } }), p = await ctx.newPage(), loi = []; p.on('pageerror', (e) => loi.push(e.message)); await p.addInitScript(() => { window.__norender = true; }); let n = 0; await p.route(/(dinh_tran_ba|den_ngoc_son_dien)[^/]*\.js/, (r) => { n++; return xu(r); }); await p.goto(`${url}?shot&fresh&q=low&dpr=1&h=10&at=22.6,-195`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 200000 }); const r = await p.evaluate(() => window.__game.landmarks.filter((l) => /dinh_tran|son_dien/.test(l.mesh.name)).length); dung(!loi.length && r === 2, `${ten}: chặn ${n} yêu cầu, game vào được, ${r} công trình có hình${n ? '' : ' (mô hình nằm trong gói chính nên không có yêu cầu riêng)'}`); await ctx.close(); } return [];
  },
};
async function gan(page) { await page.evaluate(() => { const g = window.__game;
  window.__dark = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => { const c = document.createElement('canvas'); c.width = 96; c.height = 54; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(document.querySelector('canvas'), 0, 0, 96, 54); const d = x.getImageData(0, 0, 96, 54).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 24) n++; res(n / (d.length / 4)); })));
  window.__push = async (a, ms, run) => { const t0 = performance.now(); g.input.keys.add('w'); if (run) g.input.keys.add('shift'); while (performance.now() - t0 < ms) { g.cam.yaw = a + Math.PI; g.input.lastLook = performance.now(); await new Promise((r) => setTimeout(r, 30)); } g.input.keys.delete('w'); g.input.keys.delete('shift'); };
  window.__walk = (pts, run = true) => new Promise((res) => { let i = 0, t = performance.now(), lx = 1e9, lz = 0; const end = (v) => { clearInterval(iv); g.input.keys.delete('w'); g.input.keys.delete('shift'); res(v); }, iv = setInterval(() => { const p = g.player.pos, [x, z] = pts[i], d = Math.hypot(x - p.x, z - p.z); if (d < (run ? 1.2 : 0.5)) { if (++i >= pts.length) end(-1); return; } g.cam.yaw = Math.atan2(x - p.x, z - p.z) + Math.PI; g.input.lastLook = performance.now(); g.input.keys.add('w'); if (run) g.input.keys.add('shift'); else g.input.keys.delete('shift'); if (Math.hypot(p.x - lx, p.z - lz) > 0.4) { lx = p.x; lz = p.z; t = performance.now(); } else if (performance.now() - t > 5000) { console.log('kẹt', i, p.x, p.z); end(i + ' tại ' + p.x.toFixed(1) + ',' + p.z.toFixed(1)); } }, 25); });
}); }
// Chuỗi khung hình khi đang đi thật bằng phím: qua cổng và cầu, xoay một vòng ở cổng, chạy xe dọc Đinh Tiên Hoàng.
async function chuoi() {
  const [out = 'shots/ho_guom_chuoi'] = rest; fs.mkdirSync(out, { recursive: true });
  const chup = async (p, k) => { await ve(p, 3); await p.screenshot({ path: path.join(out, k + '.jpg'), type: 'jpeg', quality: 88, timeout: 400000 }); await p.evaluate(() => { window.__norender = true; }); }, so = (i) => String(i).padStart(2, '0');
  const viec = { async cau(b, url) { const p = await mo(b, url, `q=${opt.q || 'high'}&h=16.5&at=${cau(-26)}&yaw=${RA}`); await gan(p); await p.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; });
    let i = 0; for (const d of [-22, -17, -11, -6, -1, 6, 14, 23, 32, 41, 47, 51.5]) { const r = await p.evaluate((q) => window.__walk([q], false), cau(d).split(',').map(Number)); if (r !== -1) console.log('✗ kẹt', d, r); await p.evaluate((y) => { window.__game.cam.yaw = y + Math.PI; window.__game.cam.pitch = 0.08; }, RA); await chup(p, 'cau_' + so(i++)); } },
  async cong(b, url) { const p = await mo(b, url, `q=${opt.q || 'high'}&h=8&at=${cau(-13.4)}&yaw=${RA}`); await gan(p); await p.evaluate(() => { document.getElementById('hud').style.visibility = 'hidden'; }); for (let i = 0; i < 8; i++) { await p.evaluate((a) => { const g = window.__game; g.cam.yaw = a; g.input.lastLook = performance.now() + 1e6; }, RA + Math.PI + (i / 8) * 6.2832); await chup(p, 'cong_' + so(i)); } },
  };
  // chạy xe thì bước tay từng khung và lái bằng cần điều khiển của game, xem ride_lib.mjs (mức Vừa, bản dựng trong dist/)
  const xe = async () => { const { page: p, errs, close } = await openGame('h=16.5&at=122.5,-270.5&yaw=0.47', { w: 960, h: 540 }); await p.evaluate(pilot);
    const r = await p.evaluate(() => { const g = window.__game, P = g.player; if (P.mode !== 'bike') P.toggleBike(); window.__step(60, 1 / 30); const q = window.__route(P.pos.x, P.pos.z, 152, -212); window.__setPath(q); return q.length; }); console.log('đường xe chạy', r, 'điểm');
    for (let i = 0; i < 8; i++) { const v = await p.evaluate(() => { const g = window.__game; window.__step(30, 1 / 30, () => window.__drive(1 / 30, { vmax: 6 }) < 1.5); return [g.player.mode, +g.player.pos.x.toFixed(1), +g.player.pos.z.toFixed(1), +g.player.speed.toFixed(1)]; }); console.log('xe', ...v); fs.writeFileSync(path.join(out, 'xe_' + so(i) + '.jpg'), Buffer.from((await p.evaluate(() => window.__shot())).split(',')[1], 'base64')); }
    const ket = await p.evaluate(() => (window.__ket || []).length); if (ket || errs.length) { console.log('✗ xe kẹt', ket, errs[0] || ''); process.exitCode = 1; } else console.log('xong xe'); await close(); };
  const muon = rest[1]; if (!muon || muon === 'xe') await xe(); if (muon === 'xe') return;
  await Promise.all(Object.entries(viec).map(async ([k, f]) => { const { browser, url, close } = await launch(opt.dist); try { await f(browser, url); console.log('xong', k); } catch (e) { console.log('✗', k, e.message.split('\n')[0]); process.exitCode = 1; } await close(); }));
}
async function choi() {
  const Q = rest.length ? rest : Object.keys(BAI), viec = async () => { while (Q.length) { const k = Q.shift(), t = Date.now(); if (k === 'gia') { await BAI.gia(); continue; } const L = await launch(opt.dist, ['--enable-precise-memory-info', '--js-flags=--expose-gc']); try { const loi = await BAI[k](L); dung(!(loi && loi.length), `${k}: ${loi && loi.length ? 'lỗi trong bảng điều khiển: ' + loi.join(' | ') : 'không lỗi'} (${((Date.now() - t) / 1000).toFixed(0)} s)`); } catch (e) { dung(false, `${k}: ${e.message.split('\n')[0]}`); } await L.close(); } };
  await Promise.all(Array.from({ length: +(opt.jobs || 2) }, viec)); console.log(sai ? `${sai} mục KHÔNG đạt` : 'đạt cả'); process.exit(sai ? 1 : 0);
}
if (import.meta.url === `file://${process.argv[1]}`) { if (bai === 'anh') await anh(); else if (bai === 'choi') await choi(); else if (bai === 'chuoi') await chuoi(); else { console.error('dùng: anh <thư mục> [góc ...] | choi [' + Object.keys(BAI).join('|') + ']'); process.exit(2); } }
