// Bài chơi của vòng 8, tuyến Hàng Đào, Hàng Ngang, Hàng Đường, Đồng Xuân: node tools/pho_co_r8.mjs [bài ...] [--dist=dist] [--q=low] [--size=960x540] [--anh=shots/r8]
// Cùng cách chạy với vòng 7 (bo_ho_r7.mjs): game chạy mã của nó, bài bấm nhịp 1/30 giây. Không dịch chuyển giữa tuyến, không nhấc xe hộ, không tắt người và xe.
// Hỏng thì in chỗ hỏng đầu tiên, lưu ảnh ở đó, ghi <anh>/r8.json (kết quả từng mục, băm bản dựng), thoát khác 0.
import fs from 'node:fs'; import path from 'node:path';
import { mo, moLuu, chup, phimF } from './bo_ho_r7.mjs';
import { openGame } from './ride_lib.mjs';
import { banDung } from './ban_dung.mjs';
import { duongXa, gon } from './duong.mjs';
import { mongDau, xetDau } from './dau.mjs';
import { nav, sites } from './reach_check.mjs';
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split(/=(.*)/s))), ten = args.filter((a) => !a.startsWith('--')), ANH = opt.anh || 'shots/r7', Q = opt.q || 'low';
const so = { ban: banDung(opt.dist), node: process.version, q: Q, muc: [] }; let sai = 0, bai = ''; const dung = (ok, m, x) => { console.log(ok ? '✓' : '✗', m); if (!ok) sai++; so.muc.push({ bai, ok: !!ok, m, ...(x ? { x } : {}) }); return !!ok; };
const DIEM = JSON.parse(fs.readFileSync(new URL('../public/world/places.json', import.meta.url), 'utf8')).items, diem = (id) => DIEM.find((i) => i.id === id);
const day = (a, b) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); };
const gonR = (r) => { const { duong: _, ...k } = r || {}; return JSON.stringify(k); };
// Đi bộ như người thật: gặp xe hay người đứng chắn quá 1,5 giây thì bước tạt sang bên rồi đi tiếp, ghi lại từng lần. Tường chắn thì không né: vẫn tính là kẹt.
const neXe = () => { const g = window.__game, P = g.player; window.__diNe = (pts, o = {}) => {
  const T = { ok: false, t: 0, dai: 0, nhay: 0, nuoc: 0, dau: [], duong: [], ne: [] }; let L = pts, han = o.han || 600; for (let lan = 0; lan < 40; lan++) {
    let lx = P.pos.x, lz = P.pos.z, y = 0; const gan = () => [...g.traffic.agents, ...g.crowd.all].filter((a) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) < 2.6 + (a.r || 0)); const r = window.__diBo(L, { ...o, han: han - T.t, moi: () => { if (Math.hypot(P.pos.x - lx, P.pos.z - lz) > 0.25) { lx = P.pos.x; lz = P.pos.z; y = 0; return false; } y++; return y > 45 && gan().length > 0; } });
    T.t = +(T.t + r.t).toFixed(1); T.dai = +(T.dai + r.dai).toFixed(1); T.nhay = Math.max(T.nhay, r.nhay); T.nuoc += r.nuoc; T.dau.push(...r.dau); T.duong.push(...r.duong); T.at = r.at; if (r.ok) { T.ok = true; break; } if (r.ket || T.t >= han - 0.5) { T.ket = r.ket || 'hết giờ'; break; }
    const [tx, tz] = L[r.i], d = Math.hypot(tx - P.pos.x, tz - P.pos.z) || 1, ux = (tx - P.pos.x) / d, uz = (tz - P.pos.z) / d, k = lan & 1 ? -1 : 1; let q = null; for (const [b, f] of [[1.7 * k, 0.4], [-1.7 * k, 0.4], [2.6 * k, 0], [-2.6 * k, 0], [1.4 * k, -1.2]]) { const c = { x: P.pos.x - uz * b + ux * f, z: P.pos.z + ux * b + uz * f }, x0 = c.x, z0 = c.z; g.nav.collide(c, 0.35, false, 0); if (Math.hypot(c.x - x0, c.z - z0) < 0.05 && !g.nav.isWater(c.x, c.z) && !g.traffic.agents.some((a) => Math.hypot(a.x - c.x, a.z - c.z) < 1)) { q = [c.x, c.z]; break; } }
    if (!q) { T.ket = { ne: 'không còn chỗ tạt sang', at: r.at }; break; } T.ne.push([+P.pos.x.toFixed(1), +P.pos.z.toFixed(1)]); const q2 = [q[0] + ux * 3.4, q[1] + uz * 3.4], c = { x: q2[0], z: q2[1] }; g.nav.collide(c, 0.35, false, 0); L = [q, ...(d > 5 && Math.hypot(c.x - q2[0], c.z - q2[1]) < 0.05 ? [q2] : []), ...L.slice(r.i)]; }
  return T; }; };
const moR = async (q, o) => { const G = await mo(q, o); await G.page.evaluate(neXe); return G; };
const CHO = sites.find((s) => s.id === 'cho_dong_xuan'), choW = (x, z) => [CHO.x + x * Math.cos(CHO.yaw) + z * Math.sin(CHO.yaw), CHO.z - x * Math.sin(CHO.yaw) + z * Math.cos(CHO.yaw)];

const BAI = {
  // A2. Đúng bài tái hiện của đề: trên vòng 7 Minh kẹt ở (−328,38; −988,26) giữa lòng phố Đồng Xuân
  async cho_ket() {
    const G = await moR('h=10&thu=2&at=-324.35,-981&yaw=-2.66', { w: 800, h: 450 }), { page } = G; try {
      await page.evaluate(() => window.__step(10, 1 / 30)); await chup(page, 'cho_1_toi'); const P = [[-327.43, -987], [-328.48, -989], [-329.52, -991], [-330.56, -993], [-331.6, -995], [-333.2, -998]];
      const nua = await page.evaluate((p) => window.__diNe(p, { toi: 0.35, chay: false, han: 25 }), P.slice(0, 2)); await chup(page, 'cho_2_cho_ket_cu'); const r = await page.evaluate((p) => window.__diNe(p, { toi: 0.35, chay: false, han: 25 }), P.slice(1)); await chup(page, 'cho_3_qua');
      dung(nua.ok && r.ok && r.nhay < 0.3, `đi bộ giữa lòng đường qua chỗ kẹt của vòng 7: ${gonR(r)}`); const v = await page.evaluate((p) => window.__diNe(p, { toi: 0.35, chay: false, han: 40 }), [...P].reverse().concat([[-324.35, -981]])); dung(v.ok, `quay lại, chiều ngược: ${gonR(v)}`); dung(!G.errs.length, `không lỗi ${G.errs[0] || ''}`);
    } finally { await G.close(); }
  },
  // hai vỉa hè và lòng đường trước chợ, đi bộ rồi lái xe, hai chiều
  async cho_quanh() {
    const G = await moR('h=10&thu=2&at=-300,-925'), { page } = G; try {
      for (const [t, a, b] of [['hè sát cửa chợ', choW(38, 34), choW(-38, 34)], ['hè đối diện', choW(38, 45.5), choW(-38, 45.5)]]) for (const [chieu, p, q] of [['lên bắc', a, b], ['về nam', b, a]]) { const P = duongXa(p, q, 0.5, 200, 0.3); if (!dung(!!P, `${t}, ${chieu}: có lối`)) continue; await page.evaluate(([x, z]) => { window.__game.player.teleport(x, z); window.__step(20, 1 / 30); }, P[0]); const r = await page.evaluate((p) => window.__diNe(p, { chay: false, han: 160 }), gon(P)); if (!dung(r.ok && r.nhay < 0.35, `${t}, ${chieu}: ${gonR(r)}`)) await chup(page, `quanh_${chieu}`); }
      for (const [t, a, b] of [['lên bắc', [-290, -903], [-369, -1048]], ['về nam', [-369, -1048], [-290, -903]]]) { const r = await page.evaluate(([a, b]) => { const g = window.__game, P = window.__route(...a, ...b); g.player.teleport(...P[0], Math.atan2(P[1][0] - P[0][0], P[1][1] - P[0][1])); if (g.player.mode !== 'bike') g.player.toggleBike(); window.__step(20, 1 / 30); return window.__laiXe(P, { vmax: 6, xa: 4, han: 150 }); }, [a, b]); if (!dung(r.ok && !r.ket && r.nhay < 0.6, `lái xe qua mặt chợ, ${t}: ${JSON.stringify(r)}`)) await chup(page, `lai_${t}`); }
      dung(!G.errs.length, `không lỗi ${G.errs[0] || ''}`);
    } finally { await G.close(); }
  },
  // tường bên, tường sau kín; tệp mô hình hỏng hay nạp muộn thì vẫn đúng một lớp tường, đúng chỗ
  async cho_kin() {
    for (const [t, q] of [['bình thường', ''], ['mô hình không nạp được', '&hong=cho_dong_xuan']]) { const G = await moR(`h=10&thu=2&at=${diem('cho_dong_xuan').s}${q}`), { page } = G; try { await page.evaluate(() => window.__step(20, 1 / 30));
      const r = await page.evaluate(([S, tu]) => { const g = window.__game, P = g.player, l = g.landmarks.filter((q) => q.site.id === 'cho_dong_xuan'), o = { luoi: l.length, dinh: l[0]?.mesh.geometry.attributes.position.count, tuong: g.nav.chunks.has('lm:cho_dong_xuan') ? g.nav.chunks.get('lm:cho_dong_xuan').segs.length / 5 : 0, lot: [] }; const c = Math.cos(S.yaw), s = Math.sin(S.yaw), loc = () => { const dx = P.pos.x - S.x, dz = P.pos.z - S.z; return [dx * c - dz * s, dx * s + dz * c]; };
        for (const [ten, x, z] of tu) { P.teleport(x, z); window.__step(4, 1 / 30); g.cam.yaw = Math.atan2(S.x - P.pos.x, S.z - P.pos.z) + Math.PI; for (let i = 0; i < 260; i++) { g.input.lastLook = performance.now(); g.cam.yaw = Math.atan2(S.x - P.pos.x, S.z - P.pos.z) + Math.PI; window.__keys('w'); window.__step(1, 1 / 30); } window.__keys(''); const [a, b] = loc(); if (a > -34.2 && a < 41.8 && b > -52.5 && b < 23.2) o.lot.push([ten, +a.toFixed(1), +b.toFixed(1)]); } return o; }, [{ x: CHO.x, z: CHO.z, yaw: CHO.yaw }, [['mặt trước', ...choW(3.3, 34)], ['hồi nam', ...choW(44.4, 0)], ['hồi bắc', ...choW(-36.6, 0)], ['lưng chợ', ...choW(0, -55)]]]);
      dung(r.luoi === 1 && !r.lot.length && r.tuong === 32, `${t}: ép vào bốn mặt không lọt, một mô hình, một lớp tường ${r.tuong} đoạn ${JSON.stringify(r)}`); await page.evaluate(([x, z]) => { const g = window.__game; g.player.teleport(x, z); g.cam.yaw = Math.atan2(-331 - x, -1008.5 - z) + Math.PI; g.cam.snap(g.player); window.__step(6, 1 / 30); }, diem('cho_dong_xuan').s); await chup(page, q ? 'cho_khoi_tam' : 'cho_di_nhanh'); } finally { await G.close(); } }
  },
};
export { BAI, dung, so };
if (import.meta.url === `file://${process.argv[1]}`) { console.log(`Vòng 8: ${process.argv.slice(2).join(' ')} · Node ${process.version} · bản dựng ${JSON.stringify(so.ban)}`); for (const k of ten.length ? ten : Object.keys(BAI)) { const t = Date.now(); bai = k; console.log(`== ${k}`); try { if (!BAI[k]) throw new Error('không có bài ' + k); await BAI[k](); } catch (e) { dung(false, `${k}: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); } console.log(`   ${((Date.now() - t) / 1000).toFixed(0)} giây`); }
  fs.mkdirSync(ANH, { recursive: true }); so.sai = sai; fs.writeFileSync(path.join(ANH, `r8${ten.length ? '_' + ten.join('_').slice(0, 60) : ''}.json`), JSON.stringify(so, null, 1)); console.log(sai ? `${sai} mục KHÔNG đạt` : 'đạt cả'); process.exit(sai ? 1 : 0); }
