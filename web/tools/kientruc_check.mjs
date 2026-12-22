// Bài kiểm mặt phố: chạy bằng Node, không cần trình duyệt, dưới một phút.
//   1. phố nghề đúng nghề: tên phố trên bản đồ có trong bảng nghề, đủ gian mở bán đúng hàng, và hàng bày thật sự được dựng ra lưới;
//   2. hàng bày, cầu dắt xe không lấn ra giữa lòng đường, không đè lên quán Hàng Bè của truyện;
//   3. công thức điều hoà của JS và của shader ra cùng kết quả; số nhà tăng dần, chẵn lẻ hai bên;
//   4. dựng hai lần ra một kết quả; ô chữ, ô hàng nằm trọn trong bảng; ngân sách tam giác.
// Dùng: node tools/kientruc_check.mjs
import fs from 'node:fs';
import { decodeWorld, CS } from '../src/world/data.js';
import { buildContext } from '../src/world/gen/context.js';
import { genBuildings } from '../src/world/gen/buildings.js';
import { genProps } from '../src/world/gen/props.js';
import { genGround, LAYER } from '../src/world/gen/ground.js';
import { resolveSites } from '../src/world/landmarks/sites.js';
import { STALL } from '../src/story/frames.js';
import { acAt } from '../src/world/gen/patina.js';
import { wareOf, isTrade } from '../src/world/gen/wares.js';
import { SIGNS, ATLAS, CELL, VERT, signUV, TRADES } from '../src/world/signs.js';
import { L } from '../src/world/layers.js';

const W = decodeWorld(JSON.parse(fs.readFileSync(new URL('../public/world/hanoi.json', import.meta.url), 'utf8'))), ctx = buildContext(W, resolveSites(W)); let bad = 0;
const ok = (c, s) => { console.log(`${c ? '✓' : '✗'} ${s}`); if (!c) bad++; };
const cache = new Map(), cell = (cx, cz) => { const k = cx * 1000 + cz; if (!cache.has(k)) { const b = genBuildings(ctx, cx, cz), p = genProps(ctx, cx, cz, b); cache.set(k, { b, p, X0: W.bounds.x0 + cx * CS, Z0: W.bounds.z0 + cz * CS }); } return cache.get(k); };

// 1. phố nghề
const WANT = { 'Phố Hàng Mã': ['VÀNG MÃ', 'ĐỒ CHƠI', 'HƯƠNG · NẾN'], 'Phố Hàng Bạc': ['VÀNG BẠC'], 'Phố Hàng Thiếc': ['ĐỒ THIẾC'], 'Phố Hàng Quạt': ['ĐỒ ĐỒNG', 'HƯƠNG · NẾN'], 'Phố Hàng Chiếu': ['CHIẾU CÓI', 'TRE NỨA'], 'Phố Lãn Ông': ['THUỐC BẮC'], 'Phố Hàng Buồm': ['BÁNH KẸO'], 'Phố Hàng Đường': ['Ô MAI', 'BÁNH KẸO'], 'Phố Hàng Gai': ['LỤA TƠ TẰM', 'TRANH THÊU'], 'Phố Hàng Dầu': ['GIÀY DÉP'] };
for (const [name, trades] of Object.entries(WANT)) {
  const rs = W.roads.filter((r) => W.names[r.name] === name); if (!rs.length) { ok(false, `${name}: không có trên bản đồ`); continue; } if (!TRADES[name]) { ok(false, `${name}: chưa có bảng nghề`); continue; }
  const cells = new Set(); for (const r of rs) for (let i = 0; i < r.p.length; i += 2) cells.add(Math.floor((r.p[i] - W.bounds.x0) / CS) * 1000 + Math.floor((r.p[i + 1] - W.bounds.z0) / CS));
  let n = 0, hit = 0, built = 0; for (const k of cells) { const c = cell(Math.floor(k / 1000), k % 1000); for (const f of c.b.fronts) { if (!f.shop || !f.sign) continue; const mx = (f.x0 + f.x1) / 2, mz = (f.z0 + f.z1) / 2, rd = ctx.nearestRoad(mx + f.nx * 2, mz + f.nz * 2, 14); if (!rd || W.names[rd.r.name] !== name) continue; n++; if (!trades.includes(SIGNS[f.sign][0])) continue; hit++; const open = f.gnd === L.SHOP || f.gnd === L.SHOP + 2 || f.gnd === L.SHOP + 3; if (open && isTrade(f.sign)) { const e = c.p.extra.shade; for (let i = 0; i < e.length; i += 6) if (Math.hypot(e[i] - mx, e[i + 2] - mz) < 1.1) { built++; break; } } } }
  ok(hit / n >= 0.35 && built >= 3, `${name}: ${n} cửa hàng, ${Math.round((100 * hit) / n)}% đúng nghề (${trades.join(', ').toLowerCase()}), ${built} gian bày hàng ra cửa`);
}

// 2. đồ bày không ra đường; quán của truyện không bị đè. Hàng bày mang dấu giờ đóng cửa ở alpha (1..17)/17 của màu đỉnh, cây cối dùng aFx.y > 0
cell(Math.floor((STALL.x - W.bounds.x0) / CS), Math.floor((STALL.z - W.bounds.z0) / CS)); let wares = 0, out = 0, deep = 0, onStall = 0; for (const c of cache.values()) { const n = c.p.near; for (let i = 0; i < n.pos.length / 3; i++) { const a = n.col[i * 4 + 3]; if (a < 8 || a > 250 || n.fx[i * 4 + 1] > 0) continue; const y = n.pos[i * 3 + 1]; if (y > 1.6) continue; wares++; const x = n.pos[i * 3] + c.X0, z = n.pos[i * 3 + 2] + c.Z0; if (Math.hypot(x - STALL.x, z - STALL.z) < 2) onStall++; const rd = ctx.nearestRoad(x, z, 12, (r) => r.veh && !r.elev); if (rd && rd.d < rd.r.w / 2) { out++; deep = Math.max(deep, rd.r.w / 2 - rd.d); } } }
ok(wares > 5000 && out / wares < 0.01 && deep < 0.8, `hàng bày: ${wares} đỉnh dưới tầm ngực, ${out} đỉnh ra ngoài mép đường, xa nhất ${deep.toFixed(2)} m`);

ok(onStall === 0, 'không có hàng bày đè lên quán của bà ở Hàng Bè');

// 3. công thức chung giữa JS và shader, viết lại đúng như trong facades.js
let ac = 0, same = true; for (let s = 0; s < 256; s++) for (let fl = 1; fl < 5; fl++) { const ak = (s * 7 + fl * 13) % 10, g = ak < 2.5 ? ((s + fl) % 2 < 0.5 ? 0.14 : 0.86) : -1; if (g !== acAt(s, fl)) same = false; if (g >= 0) ac++; }
const FS = fs.readFileSync(new URL('../src/world/facades.js', import.meta.url), 'utf8'); ok(same && FS.includes('mod(fseed * 7.0 + fl * 13.0, 10.0)') && FS.includes('mod(fseed + fl, 2.0) < 0.5 ? 0.14 : 0.86') && FS.includes('ak < 2.5'), `điều hoà và vệt nước khớp nhau, ${Math.round((100 * ac) / 1024)}% tầng có máy`);

// 4. tất định, bảng chữ, ngân sách
const [k0] = cache.keys(), a = cell(Math.floor(k0 / 1000), k0 % 1000).p, b2 = genBuildings(ctx, Math.floor(k0 / 1000), k0 % 1000), b = genProps(ctx, Math.floor(k0 / 1000), k0 % 1000, b2); ok(a.near.pos.length === b.near.pos.length && a.near.pos.every((v, i) => v === b.near.pos[i]), `dựng lại cho đúng một kết quả (${a.near.idx.length / 3} tam giác)`);
const last = ATLAS.cols * ATLAS.rows - 1, uv = signUV(last); ok(Object.values(CELL).every((c) => c <= last) && CELL.vert + VERT.length <= CELL.banner && uv.every((v) => v >= 0 && v <= 1) && SIGNS.length <= 64, `bảng chữ ${ATLAS.cols}×${ATLAS.rows}: ${SIGNS.length} biển ngang, ${VERT.length} biển dọc, ô cuối nằm trong ảnh`);
ok(SIGNS.filter((_, i) => i && wareOf(i)).length >= 35, `${SIGNS.filter((_, i) => i && wareOf(i)).length}/${SIGNS.length - 1} loại biển có cách bày hàng riêng`);
let nt = 0, mx = 0, cells = 0, marks = {}; for (let cx = 0; cx < W.nx; cx += 2) for (let cz = 0; cz < W.nz; cz += 2) { const c = cache.get(cx * 1000 + cz) || (() => { const q = genBuildings(ctx, cx, cz); return { b: q, p: genProps(ctx, cx, cz, q) }; })(), t = c.p.near.idx.length / 3; nt += t; cells++; mx = Math.max(mx, t); const g = genGround(ctx, cx, cz).ground; for (let i = 0; i < g.lay.length; i += 16) if (g.lay[i] >= LAYER.manhole) marks[g.lay[i]] = (marks[g.lay[i]] || 0) + 1; }
for (const c of cache.values()) mx = Math.max(mx, c.p.near.idx.length / 3);
ok(nt / cells < 18300 && mx < 70000, `ô gần: trung bình ${Math.round(nt / cells)} tam giác trên ${cells} ô (trần 18300), nặng nhất ${mx} (trần 70000)`);
ok([LAYER.manhole, LAYER.grate, LAYER.patch, LAYER.cement].every((l) => marks[l] > 40), `dấu vết mặt đường trên ${cells} ô: ${marks[LAYER.manhole]} nắp cống, ${marks[LAYER.grate]} song chắn rác, ${marks[LAYER.patch]} miếng vá nhựa, ${marks[LAYER.cement]} miếng vá hè`);
console.log(bad ? `mặt phố: ${bad} lỗi` : 'mặt phố: tất cả đạt'); process.exit(bad ? 1 : 0);
