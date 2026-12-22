// Đồ đội, đồ mang, tóc: cả kho nằm trong MỘT texture, vẽ bằng MỘT lệnh. Mỗi món cắt thành mảnh 32 tam giác; mỗi mảnh đang dùng là một instance, đọc đỉnh từ texture
// theo số thứ tự rồi uốn theo đúng khúc xương của người mang (nên nón quay theo đầu, làn đung đưa theo tay). Người không đội gì thì không tốn gì; thêm món mới không thêm lệnh vẽ.
// Dựng món: hệ người ở dáng gốc (mét, y lên, x sang trái, z ra trước; gót ở y = 0, khớp đầu y 1,59, đỉnh đầu 1,82). Món cầm tay (PropR, PropL) dựng quanh gốc toạ độ, y lên.
import * as THREE from 'three';
import { G } from '../core/geo.js';
import { B } from './pose.js';
import { RIG_GLSL } from './bodies.js';
import { litMaterial } from '../engine/fields.js';

const CH = 32, W = 1024; // tam giác mỗi mảnh, bề ngang texture
const C = [0, 1.7, -0.002]; // giữa hộp sọ

// ----- tóc: bọc theo đúng hộp sọ của mô hình -----
// skull(dx, dy, dz): từ giữa sọ ra tới mặt tiếp tuyến theo hướng ấy. style: chân tóc trước, thả dài tới đâu, bồng bao nhiêu
function hair(g, skull, { vol = 0.014, len = 0, taper = 1, wave = 0, front = 1.768, part = 0.02, seg = 18, side = 1.655 }) {
  const grid = [], rings = 5, down = len > 0 ? Math.max(1, Math.round(len / 0.09)) : 0, open = 0.92; // open: nửa góc của khuôn mặt, tóc không che
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), f = Math.max(0, c), row = [], ang = Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI);
    const y1 = c > 0.35 ? front - (1 - f) * 0.05 : c > -0.35 ? side + (c + 0.35) * 0.09 : 1.585, e1 = Math.asin(Math.max(-0.95, Math.min(0.95, (y1 - C[1]) / 0.125)));
    for (let j = 0; j <= rings; j++) { const e = Math.PI / 2 + (e1 - Math.PI / 2) * (j / rings), dx = s * Math.cos(e), dy = Math.sin(e), dz = c * Math.cos(e), k = skull(dx, dy, dz) + vol * (j === rings && c > 0.3 ? 0.35 : 1) * (1 + 0.35 * Math.max(0, -c)), dip = c > 0.6 && Math.abs(s + 0.12) < 0.1 && j > 1 ? -part * 0.3 : 0, wv = wave ? 1 + wave * (((i * 7 + j * 13) % 5) / 5 - 0.4) : 1; row.push([C[0] + dx * (k * wv + dip), C[1] + dy * (k * wv + dip), C[2] + dz * (k * wv + dip), dx, dy, dz]); }
    const L = row[rings]; if (down && ang > open) for (let j = 1; j <= down; j++) { const u = j / down, w = 1 - (1 - taper) * u, back = Math.max(0, -c); row.push([C[0] + (L[0] - C[0]) * (w + 0.06 * Math.sin(u * 3)), L[1] - len * u * (0.86 + 0.14 * back), L[2] - 0.012 * u * back - 0.02 * u, s, 0.05, c]); } else for (let j = 1; j <= down; j++) row.push(L);
    grid.push(row);
  }
  const base = g.count; grid.forEach((row, i) => row.forEach((p, j) => { const sh = 0.62 + 0.76 * (((i * 5 + (j > 2 ? j : 0)) % 7) / 7); g.rgb(sh, sh, sh, 1); g.v(...p); })); const m = rings + 1 + down;
  for (let i = 0; i < seg; i++) for (let j = 0; j < m - 1; j++) { const a = base + i * m + j, b = a + m; if (j > 0) g.idx.push(a, a + 1, b); g.idx.push(a + 1, b + 1, b); }
}
const bun = (g, x, y, z, r, q = 0.8) => g.rgb(0.9, 0.9, 0.9, 1).ball(x, y, z, r, 7, 5, q, 0.05, 3);

// ----- kho đồ: tên: [xương, hàm dựng, bỏ khi xa hơn (m)] -----
const ITEMS = {
  // tóc (nhuộm theo màu tóc của người)
  bob: ['Head', (g, S) => hair(g, S, { len: 0.1, taper: 1.02 })], tocdai: ['Head', (g, S) => hair(g, S, { len: 0.3, taper: 0.8 })], xoan: ['Head', (g, S) => hair(g, S, { vol: 0.03, len: 0.03, wave: 0.12, seg: 16 })],
  duoi: ['Head', (g, S) => { hair(g, S, { vol: 0.007 }); g.rgb(0.45, 0.45, 0.45, 1).ball(0, 1.69, -0.125, 0.026, 6, 4); }], // đuôi ngựa có sẵn trong mô hình, món này chỉ phủ mượt phần đỉnh đầu
  bui: ['Head', (g, S) => { hair(g, S, { vol: 0.006 }); bun(g, 0, 1.655, -0.135, 0.042); }], buicao: ['Head', (g, S) => { hair(g, S, { vol: 0.006 }); bun(g, 0, 1.83, -0.045, 0.045, 0.9); }], hainhanh: ['Head', (g, S) => { hair(g, S, { vol: 0.007 }); for (const s of [1, -1]) g.rgb(0.9, 0.9, 0.9, 1).tube([s * 0.09, 1.67, -0.05], [s * 0.125, 1.6, -0.05], 0.02, 5, 0.026).tube([s * 0.125, 1.6, -0.05], [s * 0.12, 1.47, -0.025], 0.026, 5, 0.006); }],
  dinhdau: ['Head', (g, S) => hair(g, S, { vol: 0.02, front: 1.775, side: 1.7, seg: 14 })], // tóc nam dày
  // mũ nón
  nonla: ['Head', (g) => g.rgb(0.6, 0.5, 0.27).lathe(0, 1.717, 0.005, [[0.245, 0], [0.16, 0.06], [0.08, 0.115], [0, 0.155]], 14).rgb(0.5, 0.06, 0.16).tube([-0.1, 1.717, 0.035], [-0.06, 1.575, 0.075], 0.006, 3).tube([0.1, 1.717, 0.035], [0.06, 1.575, 0.075], 0.006, 3)],
  luoitrai: ['Head', (g) => { g.rgb(1, 1, 1, 1).lathe(0, 1.73, 0, [[0.118, 0], [0.118, 0.035], [0.098, 0.083], [0.055, 0.11], [0, 0.118]], 12); const a = [], b = []; for (let i = 0; i <= 6; i++) { const t = (i / 6 - 0.5) * 2.0; a.push([-Math.sin(t) * 0.115, 1.745, Math.cos(t) * 0.115]); b.push([-Math.sin(t) * 0.105, 1.732 - 0.032 * Math.cos(t), Math.cos(t) * 0.112 + 0.09 * Math.cos(t * 0.8)]); } g.rgb(0.8, 0.8, 0.8, 1).ribbon(b, a); }],
  taibeo: ['Head', (g) => g.rgb(1, 1, 1, 1).lathe(0, 1.708, 0.002, [[0.17, 0], [0.114, 0.035], [0.108, 0.09], [0.09, 0.112], [0, 0.118]], 12)], rongvanh: ['Head', (g) => { g.rgb(0.62, 0.5, 0.3).lathe(0, 1.725, 0, [[0.215, -0.012], [0.11, 0.012], [0.105, 0.075], [0.07, 0.102], [0, 0.105]], 14).rgb(1, 1, 1, 1).lathe(0, 1.738, 0, [[0.114, 0], [0.111, 0.024]], 12); }],
  mucoi: ['Head', (g) => g.rgb(0.1, 0.13, 0.05).lathe(0, 1.722, 0.004, [[0.165, -0.012], [0.12, 0.018], [0.117, 0.05], [0.1, 0.095], [0.05, 0.125], [0, 0.13]], 14)],
  mulen: ['Head', (g) => { g.rgb(1, 1, 1, 1).lathe(0, 1.712, 0, [[0.114, 0], [0.12, 0.018], [0.117, 0.036], [0.112, 0.07], [0.08, 0.115], [0, 0.135]], 12).ball(0, 1.855, 0, 0.028, 6, 4); }],
  baohiem: ['Head', (g) => g.rgb(1, 1, 1, 1).gloss(0.6).lathe(0, 1.7, -0.002, [[0.124, 0], [0.132, 0.03], [0.124, 0.085], [0.09, 0.13], [0.04, 0.152], [0, 0.155]], 12).gloss(0).rgb(0.04, 0.04, 0.04).tube([0.115, 1.7, 0.01], [0.03, 1.55, 0.06], 0.006, 3).tube([-0.115, 1.7, 0.01], [-0.03, 1.55, 0.06], 0.006, 3)],
  // mặt
  khautrang: ['Head', (g) => { const a = [], b = [], c = []; for (let i = 0; i <= 8; i++) { const t = (i / 8 - 0.5) * 2, x = t * 0.083, z = 0.137 - 0.078 * t * t; a.push([x, 1.662 - 0.018 * Math.abs(t), z + 0.004 - 0.02 * t * t]); b.push([x * 0.96, 1.622, z + 0.004]); c.push([x * 0.72, 1.576 + 0.03 * t * t, z - 0.018]); } g.rgb(1, 1, 1, 1).ribbon(b, a).ribbon(c, b).rgb(0.8, 0.8, 0.8, 1); for (const s of [1, -1]) g.tube([s * 0.08, 1.64, 0.04], [s * 0.092, 1.662, 0.0], 0.0025, 3); }, 26],
  kinhram: ['Head', (g) => { g.rgb(0.012, 0.012, 0.014).gloss(0.8); for (const s of [1, -1]) { g.push().move(s * 0.034, 1.686, 0.118).rotY(s * -0.24).box(-0.027, -0.019, 0, 0.027, 0.018, 0.005); g.pop(); g.tube([s * 0.06, 1.69, 0.108], [s * 0.093, 1.69, 0.0], 0.003, 3); } g.tube([-0.01, 1.69, 0.122], [0.01, 1.69, 0.122], 0.003, 3); }, 22],
  kinh: ['Head', (g) => { g.rgb(0.03, 0.025, 0.02); for (const s of [1, -1]) { for (let i = 0; i < 6; i++) { const a = i * 1.047, b = a + 1.047; g.tube([s * 0.034 + Math.cos(a) * 0.024, 1.686 + Math.sin(a) * 0.019, 0.121 - Math.abs(Math.cos(a)) * 0.004], [s * 0.034 + Math.cos(b) * 0.024, 1.686 + Math.sin(b) * 0.019, 0.121 - Math.abs(Math.cos(b)) * 0.004], 0.0022, 3); } g.tube([s * 0.058, 1.69, 0.114], [s * 0.093, 1.69, 0.0], 0.0022, 3); } }, 12],
  // thân
  balo: ['Spine2', (g) => { g.push().move(0, 1.1, -0.235); g.rgb(1, 1, 1, 1).lathe(0, 0, 0, [[0.115, 0], [0.145, 0.05], [0.145, 0.25], [0.1, 0.33], [0, 0.345]], 8).rgb(0.75, 0.75, 0.75, 1).box(-0.09, 0.03, -0.17, 0.09, 0.17, -0.12).pop(); g.rgb(0.6, 0.6, 0.6, 1); for (const s of [1, -1]) g.tube([s * 0.1, 1.42, -0.17], [s * 0.115, 1.5, -0.035], 0.018, 4).tube([s * 0.115, 1.5, -0.035], [s * 0.115, 1.4, 0.103], 0.018, 4).tube([s * 0.115, 1.4, 0.103], [s * 0.13, 1.25, 0.112], 0.018, 4).tube([s * 0.13, 1.25, 0.112], [s * 0.185, 1.15, 0.0], 0.012, 4); }],
  balophuot: ['Spine2', (g) => { g.push().move(0, 1.0, -0.24); g.rgb(1, 1, 1, 1).lathe(0, 0, 0, [[0.13, 0], [0.17, 0.08], [0.175, 0.42], [0.12, 0.56], [0, 0.6]], 9).rgb(0.6, 0.6, 0.6, 1).box(-0.11, 0.06, -0.21, 0.11, 0.26, -0.15).rgb(0.32, 0.3, 0.22).push().move(-0.19, -0.03, 0).rotZ(-Math.PI / 2).cyl(0, 0, 0, 0.075, 0.075, 0.38, 8, true, true).pop().pop(); g.rgb(0.3, 0.3, 0.3); for (const s of [1, -1]) g.tube([s * 0.1, 1.44, -0.17], [s * 0.115, 1.505, -0.035], 0.022, 4).tube([s * 0.115, 1.505, -0.035], [s * 0.115, 1.4, 0.105], 0.022, 4).tube([s * 0.115, 1.4, 0.105], [s * 0.13, 1.22, 0.112], 0.022, 4).tube([s * 0.13, 1.22, 0.112], [s * 0.185, 1.1, 0.0], 0.014, 4); }],
  khanquang: ['Spine2', (g) => { g.rgb(0.62, 0.02, 0.03); const a = [], b = []; for (let i = 0; i <= 10; i++) { const t = (i / 10) * Math.PI * 2; a.push([Math.sin(t) * 0.085, 1.522 - 0.045 * Math.cos(t), -0.035 + Math.cos(t) * 0.092]); b.push([Math.sin(t) * 0.118, 1.487 - 0.055 * Math.cos(t), -0.032 + Math.cos(t) * 0.118]); } g.ribbon(b, a); g.ball(0, 1.425, 0.1, 0.021, 5, 4); for (const s of [1, -1]) g.quad([s * 0.002, 1.43, 0.11], [s * 0.026, 1.425, 0.106], [s * 0.075, 1.29, 0.138], [s * 0.022, 1.265, 0.143]); g.tri3([0.115, 1.5, -0.14], [-0.115, 1.5, -0.14], [0, 1.34, -0.162]); }, 45],
  khanlen: ['Neck', (g) => { g.rgb(1, 1, 1, 1).lathe(0, 1.468, -0.022, [[0.098, 0], [0.12, 0.02], [0.116, 0.055], [0.09, 0.085]], 11).box(0.02, 1.22, 0.115, 0.09, 1.49, 0.137); }, 45],
  tapde: ['Spine1', (g) => { const a = [], b = [], c = []; for (let i = 0; i <= 6; i++) { const t = (i / 6 - 0.5) * 2; a.push([t * 0.1, 1.38, 0.132 - 0.012 * t * t]); b.push([t * 0.185, 1.1, 0.158 - 0.075 * t * t]); c.push([t * 0.2, 0.78, 0.175 - 0.075 * t * t]); } g.rgb(1, 1, 1, 1).ribbon(b, a).ribbon(c, b).rgb(0.8, 0.8, 0.8, 1).tube([0.1, 1.38, 0.12], [0.075, 1.525, -0.03], 0.008, 3).tube([-0.1, 1.38, 0.12], [-0.075, 1.525, -0.03], 0.008, 3).box(-0.08, 0.93, 0.165, 0.08, 1.05, 0.176); }],
  tuicheo: ['Spine', (g) => { g.rgb(1, 1, 1, 1).push().move(0.215, 0.84, 0.05).rotZ(0.06).box(-0.035, 0, -0.12, 0.035, 0.19, 0.12).pop().rgb(0.6, 0.6, 0.6, 1).tube([0.2, 1.02, 0.12], [0.03, 1.28, 0.142], 0.011, 3).tube([0.03, 1.28, 0.142], [-0.08, 1.42, 0.107], 0.011, 3).tube([-0.08, 1.42, 0.107], [-0.12, 1.51, -0.035], 0.011, 3).tube([-0.12, 1.51, -0.035], [0.0, 1.35, -0.158], 0.011, 3).tube([0.0, 1.35, -0.158], [0.2, 1.02, -0.08], 0.011, 3); }],
  mayanh: ['Spine2', (g) => g.rgb(0.02, 0.02, 0.022).gloss(0.4).box(-0.058, 1.17, 0.135, 0.058, 1.245, 0.18).push().move(0, 1.207, 0.18).rotX(Math.PI / 2).cyl(0, 0, 0, 0.03, 0.032, 0.05, 8, true).pop().gloss(0).tube([0.055, 1.24, 0.155], [0.085, 1.4, 0.118], 0.007, 3).tube([-0.055, 1.24, 0.155], [-0.085, 1.4, 0.118], 0.007, 3).tube([0.085, 1.4, 0.118], [0.075, 1.52, -0.03], 0.007, 3).tube([-0.085, 1.4, 0.118], [-0.075, 1.52, -0.03], 0.007, 3), 45],
  dongho: ['L_Forearm', (g) => g, 1], // chỗ để dành
  ganh: ['Spine2', (g) => { const X = 0.165, Y = 1.475; g.rgb(0.36, 0.24, 0.1).tube([X, Y - 0.05, -0.78], [X, Y, 0], 0.018, 4).tube([X, Y, 0], [X, Y - 0.05, 0.78], 0.018, 4); for (const z of [-0.78, 0.78]) { g.rgb(0.3, 0.24, 0.14); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; g.tube([X, Y - 0.05, z], [X + Math.cos(a) * 0.2, 0.36, z + Math.sin(a) * 0.2], 0.006, 3); } g.rgb(0.42, 0.3, 0.14).lathe(X, 0.18, z, [[0.13, 0], [0.24, 0.1], [0.27, 0.19]], 9); for (let i = 0; i < 6; i++) { const a = i * 1.05 + z; g.rgb(...(z < 0 ? [[0.62, 0.3, 0.03], [0.5, 0.42, 0.04]] : [[0.12, 0.3, 0.05], [0.55, 0.08, 0.1]])[i & 1]).ball(X + Math.cos(a) * 0.13, 0.38, z + Math.sin(a) * 0.13, 0.075, 5, 3); } } }],
  // tay
  o: ['PropR', (g) => { const H = 0.78, R = 0.56, c = 0.05; g.rgb(0.25, 0.25, 0.26).tube([0, -0.1, 0], [c, H, 0], 0.009, 4).rgb(0.03, 0.03, 0.03).tube([0, -0.12, 0], [0, 0.02, 0], 0.014, 5); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, o = [c, H + 0.03, 0], p = [Math.cos(a) * R + c, H - 0.17, Math.sin(a) * R], q = [Math.cos(b) * R + c, H - 0.17, Math.sin(b) * R], m = [(p[0] + q[0] - 2 * c) * 0.31 + c, H - 0.02, (p[2] + q[2]) * 0.31]; const s = i & 1 ? 1 : 0.74; g.rgb(s, s, s, 1); const n = (v) => g.v(...v, (v[0] - c) * 1.1, 0.8, v[2] * 1.1), A = n(o), D = n(q), E = n(p), F = n(m); g.tri(A, D, F); g.tri(A, F, E); g.tri(F, D, E); } }],
  dienthoai: ['PropR', (g) => g.rgb(0.02, 0.02, 0.025).box(-0.037, -0.05, -0.006, 0.037, 0.1, 0.002).rgb(0.32, 0.42, 0.55).glow(0.35).box(-0.033, -0.045, -0.0068, 0.033, 0.095, -0.0061, 'z').glow(0), 20],
  mayanhtay: ['PropR', (g) => g.rgb(0.02, 0.02, 0.022).box(0.0, -0.03, -0.02, 0.13, 0.055, 0.025).push().move(0.066, 0.012, 0.025).rotX(Math.PI / 2).cyl(0, 0, 0, 0.032, 0.034, 0.06, 8, true).pop(), 40],
  coc: ['PropR', (g) => g.rgb(0.42, 0.27, 0.06).gloss(0.5).cyl(0, -0.03, 0, 0.026, 0.031, 0.075, 7).rgb(0.62, 0.66, 0.66).cyl(0, 0.045, 0, 0.0315, 0.033, 0.025, 7, false).gloss(0), 24],
  caphe: ['PropR', (g) => g.rgb(0.28, 0.16, 0.08).cyl(0, -0.05, 0, 0.03, 0.038, 0.11, 7).rgb(0.75, 0.76, 0.76).cyl(0, 0.06, 0, 0.04, 0.034, 0.022, 7).rgb(0.1, 0.4, 0.2).tube([0.008, 0.07, 0], [0.018, 0.16, 0.01], 0.004, 3), 24],
  am: ['PropR', (g) => g.rgb(0.5, 0.51, 0.52).gloss(0.6).lathe(0.03, -0.2, 0, [[0.07, 0], [0.085, 0.03], [0.08, 0.1], [0.04, 0.14], [0, 0.15]], 9).tube([0.09, -0.15, 0], [0.18, -0.06, 0], 0.016, 5, 0.01).gloss(0).rgb(0.04, 0.04, 0.04).tube([-0.03, -0.08, 0], [0.0, 0.01, 0], 0.008, 4).tube([0.0, 0.01, 0], [0.08, 0.0, 0], 0.008, 4), 40],
  quatnan: ['PropR', (g) => { g.rgb(0.5, 0.38, 0.16).tube([0, -0.06, 0], [0, 0.08, 0], 0.008, 4); const c = [0, 0.08, 0], P = []; for (let i = 0; i <= 8; i++) { const a = (i / 8 - 0.5) * 2.5; P.push([Math.sin(a) * 0.15, 0.08 + Math.cos(a) * 0.17, 0]); } for (let i = 0; i < 8; i++) { const s = i & 1 ? 1 : 0.8; g.rgb(0.62 * s, 0.5 * s, 0.25 * s).tri3(c, P[i + 1], P[i]); } }, 40],
  choi: ['PropR', (g) => { g.rgb(0.45, 0.33, 0.15).tube([0, 0.42, 0], [0, -0.78, 0], 0.013, 4); g.rgb(0.4, 0.3, 0.12); for (let i = 0; i < 9; i++) { const t = (i / 8 - 0.5) * 2; g.shade(i & 1 ? 0.75 : 1.33).tube([t * 0.02, -0.72, 0], [t * 0.19, -1.1, 0.03 * (i % 3)], 0.011, 3, 0.02); } g.rgb(0.5, 0.05, 0.04).cyl(0, -0.78, 0, 0.03, 0.024, 0.05, 6); }],
  gay: ['PropR', (g) => g.rgb(0.2, 0.1, 0.045).tube([0, 0.02, 0], [0.01, -0.84, 0.03], 0.012, 5, 0.009).tube([0, 0.02, 0.05], [0, 0.02, -0.06], 0.014, 5), 45],
  bao: ['PropR', (g) => { const s = [[0.0, 0.0], [0.15, 0.045], [0.3, 0.0]]; for (let i = 0; i < 2; i++) { const [x0, z0] = s[i], [x1, z1] = s[i + 1]; g.rgb(0.55, 0.54, 0.49).quad([x0, -0.06, z0], [x1, -0.06, z1], [x1, 0.3, z1], [x0, 0.3, z0]).quad([x1, -0.06, z1 - 0.002], [x0, -0.06, z0 - 0.002], [x0, 0.3, z0 - 0.002], [x1, 0.3, z1 - 0.002]).rgb(0.2, 0.2, 0.19); for (let k = 0; k < 4; k++) g.quad([x0 + 0.02, 0.02 + k * 0.06, z0 + 0.006 + 0.0], [x1 - 0.02, 0.02 + k * 0.06, z1 + 0.001], [x1 - 0.02, 0.045 + k * 0.06, z1 + 0.001], [x0 + 0.02, 0.045 + k * 0.06, z0 + 0.006]); } }, 35],
  thung: ['PropR', (g) => g.rgb(0.42, 0.29, 0.15).box(-0.04, -0.1, -0.13, 0.38, 0.2, 0.18).rgb(0.55, 0.48, 0.33).box(0.13, 0.2, -0.131, 0.19, 0.203, 0.181).box(0.13, -0.02, 0.18, 0.19, 0.2, 0.183)],
  lan: ['PropL', (g) => { g.rgb(1, 1, 1, 1); const y0 = -0.4; g.lathe(0, y0, 0, [[0.1, 0], [0.13, 0.02], [0.155, 0.19]], 8); for (const z of [-0.05, 0.05]) g.tube([0.0, 0.0, z * 0.4], [0.13, -0.2, z], 0.006, 3).tube([0.0, 0.0, z * 0.4], [-0.13, -0.2, z], 0.006, 3); g.rgb(0.08, 0.25, 0.05).ball(0.04, -0.2, 0.05, 0.07, 5, 4).ball(-0.06, -0.21, -0.03, 0.065, 5, 4).rgb(0.55, 0.07, 0.04).ball(0.02, -0.21, -0.07, 0.045, 5, 3).rgb(0.12, 0.34, 0.07).tube([-0.02, -0.25, 0.02], [-0.11, -0.05, 0.05], 0.016, 4, 0.03); }],
  tui: ['PropL', (g) => { g.rgb(1, 1, 1, 1).gloss(0.25).lathe(0, -0.33, 0, [[0.03, 0], [0.085, 0.03], [0.09, 0.13], [0.05, 0.22], [0.012, 0.3], [0.012, 0.34]], 7).gloss(0); }, 40],
  cap: ['PropL', (g) => g.rgb(1, 1, 1, 1).box(-0.045, -0.33, -0.19, 0.045, -0.06, 0.19).rgb(0.5, 0.5, 0.5, 1).tube([0, -0.06, -0.06], [0, 0.0, -0.045], 0.009, 3).tube([0, 0, -0.045], [0, 0, 0.045], 0.009, 3).tube([0, 0, 0.045], [0, -0.06, 0.06], 0.009, 3)],
  bong: ['PropL', (g) => { g.rgb(0.25, 0.25, 0.25).tube([0, -0.05, 0], [0.02, 0.62, -0.05], 0.002, 3).rgb(1, 1, 1, 1).gloss(0.6).ball(0.02, 0.76, -0.05, 0.135, 9, 6, 1.15).gloss(0); }], // bóng bay của trẻ con
};
delete ITEMS.dongho;
export const GEAR = Object.keys(ITEMS);

const VERT = /* glsl */`
  attribute vec4 aPiece; attribute vec4 aHue; uniform highp sampler2D uKit; uniform highp sampler2D uWho; varying vec4 vC; varying float vGlow;
  ${RIG_GLSL}
  vec3 oct(vec2 e) { vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x < 0.0 ? -1.0 : 1.0, v.y < 0.0 ? -1.0 : 1.0); return normalize(v); }
  void hnGear(out vec3 P, out vec3 N) { int i = (int(aPiece.x + 0.5) * ${CH * 3} + int(position.x + 0.5)) * 2, w = int(aPiece.y + 0.5); ivec2 u = ivec2(i % ${W}, i / ${W}); vec4 a = texelFetch(uKit, u, 0), c = texelFetch(uKit, u + ivec2(1, 0), 0);
    vec4 r0 = texelFetch(uWho, ivec2(0, w), 0), an = texelFetch(uWho, ivec2(1, w), 0), bd = texelFetch(uWho, ivec2(2, w), 0); float k = bd.w, e = a.w; int b = int(aPiece.z + 0.5);
    vec4 q; vec3 j; hnBone(b, an, bd, hnWaist(an, bd), q, j); vec3 d = a.xyz - uRest[b]; if (b == 5) d *= bd.y; P = (j + hnRot(q, d)) * k; float nx = floor(e / 256.0), ny = e - nx * 256.0; N = hnRot(q, oct(vec2(nx, ny) / 127.5 - 1.0));
    float cy = cos(r0.w), sy = sin(r0.w); P = vec3(P.x * cy + P.z * sy, P.y, -P.x * sy + P.z * cy) + r0.xyz; N = vec3(N.x * cy + N.z * sy, N.y, -N.x * sy + N.z * cy); float m = floor(c.w * 0.5); vC = vec4(mix(c.rgb, c.rgb * aHue.rgb, step(0.5, m)), 0.0); vGlow = c.w - m * 2.0; }`;

export class Gear {
  constructor(scene, bodies, cap, shadow) {
    this.bodies = bodies; const geo = bodies.geos.filter((g) => g.name !== 'body').map((g) => g.geo.attributes.position), pts = []; for (const a of geo) for (let i = 0; i < a.count; i++) if (a.getY(i) > 1.6) pts.push(a.getX(i) - C[0], a.getY(i) - C[1], a.getZ(i) - C[2]);
    const skull = (x, y, z) => { let k = 0; for (let i = 0; i < pts.length; i += 3) k = Math.max(k, pts[i] * x + pts[i + 1] * y + pts[i + 2] * z); return Math.min(k, 0.14); };
    this.skull = skull; const V = []; let piece = 0; this.kit = {}; this.tris = {};
    for (const [name, [bone, build, far = 95]] of Object.entries(ITEMS)) {
      const g = new G(); build(g, skull); const T = g.idx.length / 3, n = Math.ceil(T / CH); this.tris[name] = T; this.kit[name] = { at: piece, n, bone: B[bone], far: far * far };
      for (let t = 0; t < n * CH; t++) for (let c = 0; c < 3; c++) { if (t >= T) { V.push(0, 0, 0, 0, 0, 0, 0, 0); continue; } const i = g.idx[t * 3 + c], N = [g.nrm[i * 3], g.nrm[i * 3 + 1], g.nrm[i * 3 + 2]], l = Math.abs(N[0]) + Math.abs(N[1]) + Math.abs(N[2]) || 1; let x = N[0] / l, y = N[1] / l; if (N[2] < 0) { const s = x; x = (1 - Math.abs(y)) * (s < 0 ? -1 : 1); y = (1 - Math.abs(s)) * (y < 0 ? -1 : 1); }
        V.push(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2], Math.round((x * 0.5 + 0.5) * 255) * 256 + Math.round((y * 0.5 + 0.5) * 255), g.col[i * 4], g.col[i * 4 + 1], g.col[i * 4 + 2], (g.col[i * 4 + 3] > 0.5 ? 2 : 0) + Math.min(0.99, g.fx[i * 4])); }
      piece += n;
    }
    const h = Math.ceil(V.length / 4 / W), kd = new Float32Array(W * h * 4); kd.set(V); const kt = new THREE.DataTexture(kd, W, h, THREE.RGBAFormat, THREE.FloatType); kt.needsUpdate = true; this.bytes = kd.byteLength;
    this.who = new Float32Array(cap * 12); this.whoT = new THREE.DataTexture(this.who, 3, cap, THREE.RGBAFormat, THREE.FloatType); this.whoT.needsUpdate = true;
    const max = this.max = cap * 14, bg = new THREE.InstancedBufferGeometry(), idx = new Float32Array(CH * 9); for (let i = 0; i < CH * 3; i++) idx[i * 3] = i; bg.setAttribute('position', new THREE.BufferAttribute(idx, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(CH * 9), 3));
    this.piece = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.hue = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); for (const a of [this.piece, this.hue]) a.setUsage(THREE.DynamicDrawUsage); bg.setAttribute('aPiece', this.piece); bg.setAttribute('aHue', this.hue); bg.instanceCount = 0; bg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const uni = { ...bodies.uni, uKit: { value: kt }, uWho: { value: this.whoT } };
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }); litMaterial(mat, (sh) => { Object.assign(sh.uniforms, uni); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`).replace('#include <beginnormal_vertex>', 'vec3 hnP, objectNormal; hnGear(hnP, objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed = hnP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC; varying float vGlow;').replace('#include <map_fragment>', 'diffuseColor.rgb = vC.rgb;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vC.rgb * vGlow;'); });
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, uni); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`).replace('#include <begin_vertex>', 'vec3 transformed, hnN; hnGear(transformed, hnN);'); };
    this.mesh = new THREE.Mesh(bg, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.customDepthMaterial = depth; scene.add(this.mesh); this.n = 0;
  }
  // tam giác của một món dưới dạng số thô (để vẽ thử trong Node): 10 số mỗi đỉnh: chỗ, pháp tuyến, màu, nhuộm
  soft(name) { const [bone, build] = ITEMS[name], g = new G(), V = []; build(g, this.skull); for (const i of g.idx) V.push(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2], g.nrm[i * 3], g.nrm[i * 3 + 1], g.nrm[i * 3 + 2], g.col[i * 4], g.col[i * 4 + 1], g.col[i * 4 + 2], g.col[i * 4 + 3]); return { bone: B[bone], V }; }
  begin() { this.n = 0; }
  // người thứ n (thứ tự Bodies.put trả về) đứng ở đâu, đang ở khung hình nào
  person(n, x, y, z, yaw, s, rowA, rowB, k, hy, hp, w) { const W = this.who, o = n * 12; W[o] = x; W[o + 1] = y; W[o + 2] = z; W[o + 3] = yaw; W[o + 4] = rowA; W[o + 5] = rowB; W[o + 6] = k; W[o + 7] = hy; W[o + 8] = hp; W[o + 9] = w.head || 1; W[o + 10] = w.hunch || 0; W[o + 11] = s; }
  add(n, name, hue, d2 = 0) { const I = this.kit[name]; if (!I || d2 > I.far) return; const P = this.piece.array, H = this.hue.array; for (let k = 0; k < I.n && this.n < this.max; k++) { const o = this.n++ * 4; P[o] = I.at + k; P[o + 1] = n; P[o + 2] = I.bone; H[o] = hue ? hue[0] : 1; H[o + 1] = hue ? hue[1] : 1; H[o + 2] = hue ? hue[2] : 1; } }
  end() { const n = this.n; this.mesh.geometry.instanceCount = n; this.mesh.visible = n > 0; if (!n) return; this.whoT.needsUpdate = true; for (const a of [this.piece, this.hue]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
}
