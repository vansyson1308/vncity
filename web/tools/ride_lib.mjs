// Dừng vòng lặp của game rồi bước tay từng khung: bài kiểm chạy đúng mã của game, đúng thứ tự, không chờ đồng hồ thật.
import { Buffer } from 'node:buffer';
import { launch } from './postcards.mjs';
export const HAT = Number(process.env.HAT || 20011); // hạt ngẫu nhiên của cả phiên. Đổi bằng biến môi trường HAT để dò ca hiếm, và để chạy lại đúng ca đã hỏng
export async function openGame(q, { w = 960, h = 540, touch = false, kho = null, mang = null } = {}) { // mang(page): chặn, làm chậm đường tải trước khi mở trang
  const { browser, url, close } = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 700)); });
  await page.addInitScript((hat) => {
    { let a = hat; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } // lần nào cũng ra một ngày như nhau
    window.__norender = true; const raf = window.requestAnimationFrame.bind(window); let held = null, T = 0; window.requestAnimationFrame = (f) => (window.__pause ? ((held = f), 0) : raf(f));
    window.__freeze = () => new Promise((ok) => { window.__pause = true; const t = setInterval(() => { if (held) { clearInterval(t); T = performance.now(); ok(); } }, 10); });
    window.__thaw = () => { const f = held; held = null; if (f) raf(f); }; // sau khi đặt __pause = false: thả cho game tự chạy lại theo khung hình thật
    // bước n khung, mỗi khung dt giây; each(i) gọi sau mỗi khung, trả về true là dừng
    window.__step = (n, dt, each) => { for (let i = 0; i < n; i++) { const f = held; held = null; T += dt * 1000; f(T); if (each && each(i)) return i + 1; } return n; };
    window.__keys = (s) => { const k = window.__game.input.keys; k.clear(); for (const c of s.split('')) k.add(c === '_' ? ' ' : c === '^' ? 'shift' : c); };
    // vẽ đúng một khung của lúc này (thời gian đứng yên), trả về ảnh jpeg
    window.__shot = (qual = 0.85) => { const g = window.__game, c = g.R.r.domElement; for (let i = 0; i < 3; i++) g.R.render(16, g.sky.exposure * (g.G.eye || 1), g.sky.night); return c.toDataURL('image/jpeg', qual); };
    window.__look = (x, y, z, tx, ty, tz, fov = 40) => { const g = window.__game, c = g.camera; c.position.set(x, y, z); c.up.set(0, 1, 0); c.lookAt(tx, ty, tz); c.fov = fov; c.near = 0.1; c.updateProjectionMatrix(); c.updateMatrixWorld(true); g.scene.updateMatrixWorld(true); };
  }, HAT);
  if (mang) await mang(page);
  if (kho) await page.addInitScript((k) => { if (!localStorage.getItem('hn-save-v2')) for (const a in k) localStorage.setItem(a, k[a]); }, kho); // kho: mở như người chơi thật với bản lưu này, không ?shot, không ?fresh
  const ts = new URLSearchParams(q), md = Object.entries({ lang: 'vi', dpr: '1', q: 'medium' }).filter(([k]) => !ts.has(k)).map(([k, v]) => `${k}=${v}`); /* game đọc giá trị đầu tiên của mỗi tham số, nên mặc định chỉ thêm khi bài thử không tự đặt */ const t0 = Date.now(); await page.goto(`${url}?${[...(kho ? [] : ['shot', 'fresh']), ...md, q].filter(Boolean).join('&')}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 90000 }); if (Date.now() - t0 > 45000) console.log(`  (mở trang mất ${((Date.now() - t0) / 1000).toFixed(0)} giây, trần 90: máy đang quá tải?)`); await page.evaluate(() => window.__freeze());
  return { page, errs, close };
}
export const save = async (fs, page, file, fn, arg) => { const d = await page.evaluate(fn, arg); fs.writeFileSync(file, Buffer.from(d.split(',')[1], 'base64')); };

// Người lái máy: tìm đường qua các phố xe chạy, đi bên phải, giảm tốc trước cua và trước người. Lái bằng đúng cần điều khiển của game (stick, phím).
export const pilot = () => {
  const g = window.__game, P = g.player, key = (x, z) => Math.round(x * 10) + '_' + Math.round(z * 10), RD = g.world.roads.filter((r) => r.veh && !r.skip && !r.bridge && !r.elev && !r.closed && r.len > 3), N = new Map(); for (const r of RD) { const n = r.p.length, a = key(r.p[0], r.p[1]), b = key(r.p[n - 2], r.p[n - 1]); r._a = a; r._b = b; for (const k of [a, b]) { if (!N.has(k)) N.set(k, []); N.get(k).push(r); } }
  const flt = (r) => r._a !== undefined, at = (r, s) => { const c = r.cum; let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++; const L = c[i + 1] - c[i] || 1, t = Math.max(0, Math.min(1, (s - c[i]) / L)), dx = (r.p[i * 2 + 2] - r.p[i * 2]) / L, dz = (r.p[i * 2 + 3] - r.p[i * 2 + 1]) / L; return [r.p[i * 2] + dx * t * L, r.p[i * 2 + 1] + dz * t * L, dx, dz]; };
  const snap = (x, z) => { const h = g.nav.nearestRoad(x, z, 60, flt); return h && { r: h.r, s: h.r.cum[h.seg / 2] + h.t * (h.r.cum[h.seg / 2 + 1] - h.r.cum[h.seg / 2]) }; };
  window.__route = (x0, z0, x1, z1) => {
    const A = snap(x0, z0), B = snap(x1, z1), D = new Map(), from = new Map(), Q = [[A.s, A.r._a, null, A.r], [A.r.len - A.s, A.r._b, null, A.r]]; if (A.r === B.r) return pts([[A.r, A.s, B.s]]);
    while (Q.length) { Q.sort((a, b) => b[0] - a[0]); const [d, k, pk, via] = Q.pop(); if (D.has(k)) continue; D.set(k, d); from.set(k, [pk, via]); for (const r of N.get(k) || []) { const o = r._a === k ? r._b : r._a; if (!D.has(o)) Q.push([d + r.len * (r.kind === 4 ? 2 : 1), o, k, r]); } }
    let k = (D.get(B.r._a) ?? 1e9) + B.s < (D.get(B.r._b) ?? 1e9) + B.r.len - B.s ? B.r._a : B.r._b; if (!D.has(k)) return null; const legs = [[B.r, k === B.r._a ? 0 : B.r.len, B.s]]; while (k) { const [pk, r] = from.get(k), end = r._a === k ? 0 : r.len; legs.unshift([r, pk ? (r._a === pk ? 0 : r.len) : A.s, end]); k = pk; } return pts(legs);
  };
  const pts = (legs) => { const out = []; for (const [r, a, b] of legs) { const d = b > a ? 1 : -1, n = Math.max(1, Math.round(Math.abs(b - a) / 2)); for (let i = 0; i <= n; i++) { const q = at(r, a + ((b - a) * i) / n), lat = Math.min(r.w * 0.24, 2.2) * d; out.push([q[0] - q[3] * lat, q[1] + q[2] * lat]); } } return out; };
  let i = 0, path = null, stuck = 0; window.__setPath = (p) => { path = p; i = 0; stuck = 0; };
  // gọi trước mỗi khung; act: việc bày sẵn ('phanh', 'vot') lấn quyền người lái
  window.__drive = (dt, { vmax = 7.5, act = null, wild = 1, doi = 4 } = {}) => { // doi: đợi mấy giây sau vật cản rồi mới lách
    const I = g.input, v = P.speed, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); while (i < path.length - 1 && Math.hypot(path[i][0] - P.pos.x, path[i][1] - P.pos.z) < 3 + v * 0.55) i++; const [tx, tz] = path[i], dx = tx - P.pos.x, dz = tz - P.pos.z, L = Math.max(2, Math.hypot(dx, dz)), err = Math.atan2(-(dx * fz - dz * fx), dx * fx + dz * fz);
    const k = (2 * Math.sin(Math.max(-1.4, Math.min(1.4, err)))) / L, low = Math.atan(k * 1.23) / 0.6, hi = Math.atan((v * v * k) / 9.81) / 0.45, w = Math.min(1, Math.max(0, (v - 2) / 3.5)); let st = (low * (1 - w) + hi * w) * wild;
    let bend = 0; for (let j = i; j < Math.min(path.length - 2, i + 9); j++) { const a = Math.atan2(path[j + 1][0] - path[j][0], path[j + 1][1] - path[j][1]), b = Math.atan2(path[j + 2][0] - path[j + 1][0], path[j + 2][1] - path[j + 1][1]); bend = Math.max(bend, Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)))); }
    const end = path[path.length - 1], left = Math.hypot(end[0] - P.pos.x, end[1] - P.pos.z) + (i < path.length - 6 ? 20 : 0); let vt = Math.min(vmax, bend > 0.5 ? 3 : bend > 0.2 ? 4.5 : vmax, Math.sqrt(2 * 1.3 * Math.max(0, left - 1.5)));
    let gan = 99, ben = 0; for (const L2 of [g.traffic.agents, g.crowd.all]) for (const a of L2) { const ax = a.x - P.pos.x, az = a.z - P.pos.z, f = ax * fx + az * fz, s = ax * fz - az * fx; if (f > 0.4 && f < 11 && Math.abs(s) < 0.9 + (a.r || 0.3) * 0.6) { vt = Math.min(vt, Math.max(0, (f - 3.2 - (a.r || 0)) * 0.55)); if (f < gan) { gan = f; ben = s; } } }
    if (v < 0.4) stuck += dt; else stuck = Math.max(0, stuck - dt * 2); if (stuck > doi) { vt = Math.max(vt, 1.8); st += doi < 4 && gan < 99 && stuck < 4 ? 0.8 * (ben > 0 ? 1 : -1) : 0.5 * (Math.floor(stuck / 6) & 1 ? 1 : -1); }
    if (stuck > 45) { // người lái máy không biết lách như người thật: kẹt quá 45 giây thì nhấc xe qua chỗ kẹt, và ghi lại là vì cái gì
      const near = (L2) => L2.filter((a) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) < 6).length; (window.__ket ||= []).push({ x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1), xe: near(g.traffic.agents), nguoi: near(g.crowd.all) }); i = Math.min(path.length - 2, i + 8); const [ax, az] = path[i], [bx, bz] = path[i + 1]; P.teleport(ax, az, Math.atan2(bx - ax, bz - az), false); stuck = 0; }
    if (Math.abs(err) > 1.4) { vt = Math.min(vt, 2); st = Math.sign(err); }
    I.keys.clear(); I.stick.x = Math.max(-1, Math.min(1, st)); let y = v < vt - 0.2 ? Math.min(0.95, (vt - v) * 0.55 + 0.12) : v > vt + 0.6 ? -Math.min(0.9, (v - vt) * 0.4) : 0; if (act === 'phanh') { I.keys.add(' '); y = 0; } if (act === 'vot') { I.keys.add('shift'); y = 1; } I.stick.y = -y; return left;
  };
};

// Ẩn đúng người và xe rồi vẽ lại, để hai bản so được từng cặp khung: người là lưới có thuộc tính aAnim, đồ họ mang là lưới instanced dùng Lambert không tên, xe là traffic.meshes; Minh và xe của Minh ẩn riêng.
// Trả về [lệnh, tam giác] ở khung không vẽ bóng, khung có vẽ bóng, và bản kiểm: sạp, đèn, ô phố (nhà, cây), công trình, kim đồng hồ trước và sau khi ẩn phải y nguyên.
export const anVaDem = (page) => page.evaluate(() => { const g = window.__game, T = g.traffic, xe = new Set([...T.meshes, T.ponchos]), i = g.R.r.info; window.__norender = true;
  const thay = (m) => { for (let q = m; q; q = q.parent) if (!q.visible) return 0; return m && m.layers.mask ? 1 : 0; }, ke = () => ({ sap: Object.values(g.hours.mesh).reduce((n, m) => n + (thay(m) ? m.count ?? m.geometry.instanceCount ?? 1 : 0), 0), den: g.hours.lamps.length / 6, o: g.chunks.group.children.reduce((n, m) => n + thay(m), 0), cong_trinh: g.landmarks.reduce((n, l) => n + thay(l.mesh), 0), kim: g.scene.getObjectByName('buu_dien_kim') ? thay(g.scene.getObjectByName('buu_dien_kim')) : null }), truoc = ke();
  g.scene.traverse((m) => { const q = m.geometry; if (q && (xe.has(m) || q.attributes.aAnim || (q.isInstancedBufferGeometry && m.material.isMeshLambertMaterial && !m.name))) m.layers.disableAll(); }); for (const o of [g.player.root, g.player.bike, g.player.rig && g.player.rig.mesh, g.player.helmet]) if (o) o.traverse((m) => m.layers.disableAll());
  const K = []; for (let n = 0; n < 6; n++) { g.R.render(16, g.sky.exposure * (g.G.eye || 1), g.sky.night); K.push([i.render.calls, i.render.triangles]); } K.sort((a, b) => a[1] - b[1]); const sau = ke(); return { khong: K[0], bong: K.at(-1), truoc, sau, nguyen: JSON.stringify(truoc) === JSON.stringify(sau) }; });
export const anNguoiXe = async (page) => { const r = await anVaDem(page); return [...r.khong, '|', ...r.bong]; };
