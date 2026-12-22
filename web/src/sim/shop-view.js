// Những thứ mắt thấy được của quán xá: cốc trên tay, bát trên bàn, thùng đá vơi dần, xe chở đá ghé qua, cái ô trên đầu. Tất cả bốn lưới, tối đa bốn lệnh vẽ.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G } from '../core/geo.js';
import { propGeometry } from '../world/materials.js';
import { hash } from '../core/util.js';

// ----- khối hình của từng món. m: còn mấy phần (1 đầy .. 0 cạn), chia bốn nấc để khỏi dựng lại lưới -----
const ly = (g, c, m, { r = 0.034, r1 = 0.041, h = 0.115, da = 0, bot = 0 } = {}) => { // cốc thuỷ tinh: thành cốc nhạt, nước màu bên trong, đá, bọt
  g.rgb(0.62, 0.7, 0.68).gloss(1).cyl(0, 0, 0, r, r1, 0.008, 10, true, true); for (let i = 0; i < 10; i++) { if (i % 2) continue; const a = (i / 10) * 6.283; g.tube([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r1, h, Math.sin(a) * r1], 0.0016, 3); }
  g.rgb(0.7, 0.78, 0.76); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, b = ((i + 1) / 10) * 6.283; g.tube([Math.cos(a) * r1, h, Math.sin(a) * r1], [Math.cos(b) * r1, h, Math.sin(b) * r1], 0.0018, 3); }
  const y = 0.008 + (h - 0.02) * m; if (m > 0.02) { g.rgb(...c).gloss(0.8).cyl(0, 0.008, 0, r * 0.95, r * 0.95 + (r1 - r) * m * 0.95, y - 0.008, 10, true); if (bot) g.rgb(0.86, 0.82, 0.7).gloss(0.1).cyl(0, y, 0, r1 * 0.95, r1 * 0.97, Math.min(0.018, h - y + 0.006), 10, true); }
  if (da) for (let i = 0; i < 3; i++) { const a = i * 2.2 + 0.4; g.rgb(0.75, 0.84, 0.86).gloss(1).cube(Math.cos(a) * 0.013, Math.max(0.01, y - 0.012), Math.sin(a) * 0.013, 0.017, 0.017, 0.017); } g.gloss(0); };
const bat = (g, mau, m, { r = 0.095, h = 0.075, rau = 1, thit = null, soi = [0.8, 0.77, 0.66] } = {}) => { // bát: men trắng viền xanh, nước dùng, bánh, thịt, hành
  g.rgb(0.8, 0.8, 0.77).gloss(0.7).cyl(0, 0, 0, r * 0.45, r * 0.5, 0.012, 14, false).cyl(0, 0.012, 0, r * 0.5, r, h - 0.012, 14, false); g.rgb(0.05, 0.1, 0.35).cyl(0, h - 0.012, 0, r * 0.985, r * 1.01, 0.012, 14, false); g.rgb(0.7, 0.7, 0.67); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, b = ((i + 1) / 14) * 6.283; g.tri3([Math.cos(b) * r, h, Math.sin(b) * r], [Math.cos(a) * r * 0.5, 0.014, Math.sin(a) * r * 0.5], [Math.cos(a) * r, h, Math.sin(a) * r]); g.tri3([Math.cos(b) * r, h, Math.sin(b) * r], [Math.cos(b) * r * 0.5, 0.014, Math.sin(b) * r * 0.5], [Math.cos(a) * r * 0.5, 0.014, Math.sin(a) * r * 0.5]); }
  const y = 0.018 + (h - 0.032) * m, R = r * (0.5 + 0.46 * m); if (m <= 0.02) return g.gloss(0); g.rgb(...mau).gloss(0.9).disc(0, y, 0, R, 14, 1);
  for (let i = 0; i < 9 * m; i++) { const a = i * 2.4, q = R * (0.15 + 0.6 * hash(i, 7)); g.rgb(...soi).gloss(0.3).tube([Math.cos(a) * q, y + 0.002, Math.sin(a) * q], [Math.cos(a + 1.3) * q, y + 0.004, Math.sin(a + 1.3) * q], 0.004, 3); }
  if (thit) for (let i = 0; i < 5 * m; i++) { const a = i * 1.7 + 0.6; g.rgb(...thit).gloss(0.2).cube(Math.cos(a) * R * 0.45, y + 0.002, Math.sin(a) * R * 0.45, 0.035, 0.008, 0.024); }
  if (rau) for (let i = 0; i < 12 * m; i++) { const a = i * 2.1, q = R * (0.2 + 0.7 * hash(i, 3)); g.rgb(0.1, 0.32, 0.05).cube(Math.cos(a) * q, y + 0.006, Math.sin(a) * q, 0.013, 0.003, 0.006); } g.gloss(0); };
const dia = (g, r = 0.09) => g.rgb(0.78, 0.78, 0.75).gloss(0.6).cyl(0, 0, 0, r * 0.6, r, 0.016, 12, true).gloss(0);
const dong = (g, n, R, y0, fn) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = R * Math.sqrt((i + 0.5) / n); fn(Math.cos(a) * q, y0 + (1 - q / R) * 0.022, Math.sin(a) * q, i); } };
const HINH = {
  tra_da: (g, m) => ly(g, [0.42, 0.24, 0.04], m, { da: 1 }), tra_nong: (g, m) => ly(g, [0.36, 0.22, 0.03], m, { h: 0.075, r: 0.028, r1: 0.034 }), nhan_tran: (g, m) => ly(g, [0.2, 0.07, 0.015], m, { da: 1 }),
  den_da: (g, m) => ly(g, [0.025, 0.012, 0.006], m, { da: 1 }), nau_da: (g, m) => ly(g, [0.26, 0.12, 0.045], m, { da: 1 }), bac_xiu: (g, m) => ly(g, [0.56, 0.38, 0.22], m, { da: 1 }), nau_nong: (g, m) => ly(g, [0.24, 0.11, 0.04], m, { h: 0.08, bot: 1 }),
  bia: (g, m) => ly(g, [0.72, 0.42, 0.04], m, { r: 0.036, r1: 0.044, h: 0.13, bot: 1 }),
  to_pho: (g, m) => bat(g, [0.5, 0.33, 0.12], m, { thit: [0.3, 0.13, 0.09] }), to_rieu: (g, m) => bat(g, [0.55, 0.14, 0.03], m, { thit: [0.5, 0.3, 0.12] }),
  bun_cha: (g, m) => { bat(g, [0.42, 0.24, 0.06], m, { r: 0.07, h: 0.05, thit: [0.2, 0.07, 0.03], soi: [0.4, 0.2, 0.08], rau: 0 }); g.push().move(0.17, 0, 0); dia(g, 0.085); dong(g, Math.round(14 * m), 0.06, 0.018, (x, y, z, i) => g.rgb(0.82, 0.81, 0.76).tube([x, y, z], [x + Math.cos(i) * 0.04, y + 0.004, z + Math.sin(i) * 0.04], 0.005, 3)); for (let i = 0; i < 7 * m; i++) g.rgb(0.09, 0.3, 0.05).ball(0.05 + hash(i, 1) * 0.03, 0.022 + i * 0.003, -0.05 + hash(i, 2) * 0.05, 0.022, 5, 3, 0.35, 0.3, i); g.pop(); },
  xoi: (g, m) => { g.rgb(0.06, 0.22, 0.05).gloss(0.5).box(-0.1, 0, -0.07, 0.1, 0.006, 0.07).gloss(0); if (m > 0.02) { g.rgb(0.66, 0.42, 0.08).ball(0, 0.012 + 0.02 * m, 0, 0.066 * (0.5 + 0.5 * m), 9, 5, 0.6, 0.18, 4); dong(g, Math.round(18 * m), 0.045, 0.045 * (0.4 + 0.6 * m), (x, y, z, i) => g.rgb(0.5, 0.24, 0.07).cube(x, y, z, 0.014, 0.004, 0.005 + (i % 3) * 0.003)); } },
  banh_mi: (g, m) => { const l = 0.045 + 0.075 * m; if (m > 0.02) { g.push().move(0, 0.03, 0); g.rgb(0.52, 0.25, 0.06).gloss(0.2); g.tube([-l, 0, 0], [l, 0, 0], 0.03, 9).ball(-l, 0, 0, 0.03, 8, 5).ball(l, 0, 0, 0.026, 8, 5); g.rgb(0.75, 0.55, 0.12).box(-l, 0.008, 0.015, l, 0.018, 0.033).rgb(0.08, 0.3, 0.05).box(-l * 0.8, 0.016, 0.018, l * 0.8, 0.02, 0.036); g.pop(); } g.rgb(0.74, 0.7, 0.6).gloss(0).tube([0.045, 0.028, 0], [-l * 0.2 + 0.05, 0.028, 0], 0.034, 8); },
  keo: (g, m) => { g.rgb(0.5, 0.26, 0.05).gloss(0.6); const n = Math.round(1 + 4 * m); for (let i = 0; i < n; i++) g.box(-0.04, i * 0.009, -0.016, 0.04, i * 0.009 + 0.007, 0.016); for (let i = 0; i < 12; i++) g.rgb(0.68, 0.5, 0.26).ball(-0.034 + hash(i, 1) * 0.068, n * 0.009 - 0.002, -0.012 + hash(i, 2) * 0.024, 0.005, 4, 3); g.gloss(0); },
  huong: (g, m) => { dia(g); dong(g, Math.round(34 * m), 0.075, 0.014, (x, y, z, i) => g.rgb(0.05, 0.045, 0.04).cube(x, y, z, 0.012, 0.004, 0.006 + (i % 2) * 0.002)); dong(g, Math.round(18 * (1 - m)), 0.05, 0.002, (x, y, z) => g.rgb(0.5, 0.48, 0.42).cube(x + 0.14, y * 0.3, z, 0.011, 0.002, 0.006)); },
  lac: (g, m) => { dia(g, 0.1); dong(g, Math.round(26 * m), 0.08, 0.016, (x, y, z, i) => g.rgb(0.5, 0.34, 0.15).ball(x, y + 0.006, z, 0.011, 5, 3, 0.8, 0.2, i)); },
  nem: (g, m) => { dia(g, 0.1); dong(g, Math.round(12 * m), 0.075, 0.018, (x, y, z, i) => g.rgb(0.58, 0.27, 0.07).tube([x - 0.02, y + 0.006, z], [x + 0.02, y + 0.006, z + (i % 3) * 0.008], 0.0095, 6)); g.rgb(0.6, 0.07, 0.02).gloss(0.7).cyl(0.135, 0, 0, 0.022, 0.03, 0.02, 8, true).gloss(0); },
  chai: (g, m) => { g.rgb(0.5, 0.66, 0.74).gloss(1).cyl(0, 0, 0, 0.031, 0.031, 0.02 + 0.12 * m, 9, true, true); g.rgb(0.66, 0.74, 0.77).cyl(0, 0.02 + 0.12 * m, 0, 0.0315, 0.0315, 0.13 - 0.12 * m, 9, false).cyl(0, 0.15, 0, 0.031, 0.013, 0.035, 9, false); g.rgb(0.06, 0.2, 0.5).cyl(0, 0.06, 0, 0.032, 0.032, 0.045, 9, false).cyl(0, 0.183, 0, 0.015, 0.015, 0.018, 8, true).gloss(0); },
  bim: (g) => { g.rgb(0.62, 0.12, 0.04).gloss(0.8); const w = 0.062, h = 0.17; g.quad([-w, 0, 0], [w, 0, 0], [w, h * 0.5, 0.03], [-w, h * 0.5, 0.03]).quad([-w, h * 0.5, 0.03], [w, h * 0.5, 0.03], [w, h, 0], [-w, h, 0]).quad([w, 0, 0], [-w, 0, 0], [-w, h * 0.5, -0.03], [w, h * 0.5, -0.03]).quad([w, h * 0.5, -0.03], [-w, h * 0.5, -0.03], [-w, h, 0], [w, h, 0]); g.rgb(0.75, 0.6, 0.08).box(-0.035, 0.065, 0.026, 0.035, 0.105, 0.032).gloss(0); },
  // xách tay: gốc toạ độ ở quai, đồ treo xuống dưới
  xo_da: (g, m) => { g.rgb(0.06, 0.24, 0.5).gloss(0.4).cyl(0, -0.42, 0, 0.1, 0.13, 0.22, 12, false, true); g.rgb(0.03, 0.12, 0.26); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, b = ((i + 1) / 12) * 6.283; g.quad([Math.cos(b) * 0.1, -0.415, Math.sin(b) * 0.1], [Math.cos(a) * 0.1, -0.415, Math.sin(a) * 0.1], [Math.cos(a) * 0.13, -0.2, Math.sin(a) * 0.13], [Math.cos(b) * 0.13, -0.2, Math.sin(b) * 0.13]); } g.rgb(0.6, 0.62, 0.62).tube([-0.13, -0.21, 0], [-0.05, -0.02, 0], 0.005, 4).tube([-0.05, -0.02, 0], [0.05, -0.02, 0], 0.007, 5).tube([0.05, -0.02, 0], [0.13, -0.21, 0], 0.005, 4); for (let i = 0; i < 24; i++) { const a = i * 2.4, q = 0.1 * Math.sqrt((i + 0.5) / 24); g.rgb(0.72, 0.84, 0.88).gloss(1).push().move(Math.cos(a) * q, -0.4 + 0.18 * m, Math.sin(a) * q).rotY(i).cube(0, 0, 0, 0.034, 0.026 + 0.02 * hash(i, 3), 0.034).pop(); } g.gloss(0); },
  tui_com: (g) => { g.rgb(0.74, 0.74, 0.7).gloss(0.5).cyl(0, -0.33, 0, 0.075, 0.085, 0.11, 11, true, true); g.rgb(0.62, 0.07, 0.05).gloss(0.6); for (const s of [-1, 1]) g.quad([-0.1, -0.36, 0.09 * s], [0.1, -0.36, 0.09 * s], [0.085, -0.18, 0.05 * s], [-0.085, -0.18, 0.05 * s]).quad([0.1, -0.36, 0.09 * s], [-0.1, -0.36, 0.09 * s], [-0.085, -0.18, 0.05 * s], [0.085, -0.18, 0.05 * s]); for (const s of [-1, 1]) g.tube([s * 0.07, -0.18, 0], [0, 0, 0], 0.006, 4); g.gloss(0); },
  // ô: gốc ở chỗ tay nắm; tám múi, xanh than. Áo mưa cánh dơi trùm cả tay lái, gốc ở mặt đường dưới xe, mũi xe hướng +z
  o: (g) => { g.rgb(0.05, 0.05, 0.06).tube([0, -0.16, 0], [0, 0.86, 0], 0.009, 5).rgb(0.2, 0.1, 0.05).tube([0, -0.2, 0], [0, -0.06, 0], 0.014, 6); const n = 8, R = 0.62, S = [[0, 0.88], [0.45, 0.8], [1, 0.62]]; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283, P = (q, t) => [Math.cos(t) * R * q[0], q[1], Math.sin(t) * R * q[0]], k = i % 2 ? 1 : 0.82; g.rgb(0.03 * k, 0.09 * k, 0.22 * k).gloss(0.45); g.quad(P(S[j + 1], b), P(S[j + 1], a), P(S[j], a), P(S[j], b)); g.rgb(0.02, 0.05, 0.12).gloss(0).quad(P(S[j + 1], a), P(S[j + 1], b), P(S[j], b), P(S[j], a)); } g.gloss(0); },
  ao_mua: (g) => { const ring = [[0.1, 1.42, -0.3, 0.11], [0.25, 1.28, -0.28, 0.27], [0.37, 1.0, -0.18, 0.36], [0.53, 0.72, -0.12, 0.43], [0.6, 0.52, -0.1, 0.46]], n = 12, P = (q, i) => { const a = (i / n) * 6.283, f = 1 + 0.07 * Math.sin(i * 2.5 + q[1] * 9), nx = Math.cos(a), nz = Math.sin(a); return [nz * q[3] * f, q[1] + (nx > 0.5 && q[1] < 0.9 ? 0.16 : 0), q[2] + nx * q[0] * f]; }; for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const a = P(ring[j], i), b = P(ring[j], i + 1), c = P(ring[j + 1], i + 1), d = P(ring[j + 1], i); g.rgb(0.62, 0.5, 0.03).gloss(0.5).sway(j > 1 ? 0.25 : 0.05).quad(d, c, b, a).rgb(0.4, 0.32, 0.02).quad(a, b, c, d); } g.sway(0).gloss(0); },
};
export const hinhCo = (k) => !!HINH[k];
const NAC = (m) => Math.ceil(Math.max(0, Math.min(1, m)) * 4) / 4;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1);

export class View {
  constructor(g) {
    this.g = g; this.kho = new Map(); const mk = () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), g.mats.propSolid); m.visible = false; m.frustumCulled = false; g.scene.add(m); return m; };
    this.tay = mk(); this.ban = mk(); this.bay = mk(); this.xe = null; this.cam = null; this.dat = null; this.uong = 0; this.bayKey = '';
  }
  geo(k, m = 1) { const n = NAC(m), key = `${k}:${n}`; let q = this.kho.get(key); if (!q) { const g = new G(); HINH[k](g, n); this.kho.set(key, (q = propGeometry(g.pack()))); } return q; }
  // cầm món k trên tay, còn m phần; treo: xách bằng quai · dat: đặt món lên mặt bàn ở (x, y, z)
  cam1(k, m = 1, treo = false) { this.cam = k ? { k, m, treo } : null; if (k) this.tay.geometry = this.geo(k, m); else this.tay.visible = false; }
  dat1(k, m = 1, at = null) { if (at) this.at = at; this.dat = k ? { k, m } : null; this.ban.visible = !!k; if (k) { this.ban.geometry = this.geo(k, m); this.ban.position.set(this.at.x, this.at.y, this.at.z); this.ban.rotation.set(0, this.at.yaw || 0, 0); } }
  // sau khi hình người chơi đã xếp xong tư thế: tay cầm cốc, thỉnh thoảng đưa lên miệng (nhap 0..1)
  sync(nhap, che) {
    const P = this.g.player, c = this.cam || (che ? { k: che, m: 1 } : null), sit = P.mode === 'sit', B = P.bones, bend = (n, a) => { const b = B[n]; if (b) b.quaternion.multiply(_q.setFromAxisAngle(_z, a)); };
    if (sit && nhap > 0) { bend('Bip01_R_UpperArm', -0.42 * nhap); bend('Bip01_R_Forearm', -0.52 * nhap); bend('Bip01_Head', -0.1 * nhap); } this.tay.visible = !!c && P.root.visible; if (!c) return; if (this.tay.geometry !== this.geo(c.k, c.m)) this.tay.geometry = this.geo(c.k, c.m);
    if (c.k === 'ao_mua') { this.tay.position.copy(P.root.position); this.tay.rotation.set(0, P.yaw, 0); this.tay.rotateZ(P.lean); return; }
    if (sit) { /* tay đã giơ sẵn */ } else if (c.k === 'o') { bend('Bip01_R_UpperArm', -0.55); bend('Bip01_R_Forearm', -1.45); } else if (!c.treo) { bend('Bip01_R_UpperArm', -0.35 - 0.5 * nhap); bend('Bip01_R_Forearm', -1.25 - 0.55 * nhap); }
    const h = B.Bip01_R_Hand; if (!h) { this.tay.visible = false; return; } P.root.updateMatrixWorld(true); _v.set(c.treo ? 0.07 : 0.085, 0, 0); h.localToWorld(_v); const s = Math.sin(P.yaw), k = Math.cos(P.yaw), up = c.treo ? 0 : c.k === 'o' ? 0 : -0.05;
    this.tay.position.set(_v.x + s * 0.02, _v.y + up, _v.z + k * 0.02); this.tay.rotation.set(nhap > 0.05 && !c.treo ? -0.75 * nhap : 0, P.yaw, 0, 'YXZ'); if (c.k === 'o') this.tay.rotation.set(0.06, P.yaw, 0.05, 'YXZ');
  }
  // bày biện của mấy quán nước quanh đây: thùng xốp đựng đá (mở nắp, đá vơi theo kho thật), bao đá xe vừa thả xuống. Dựng lại khi có gì đổi.
  // ds: [{ x, y, z, yaw, day: 0..1, bao: số bao }]
  bayHang(ds) {
    let key = ''; for (const q of ds) key += `${q.x.toFixed(1)},${q.z.toFixed(1)},${Math.ceil(q.day * 6)},${q.bao};`; if (key === this.bayKey) return; this.bayKey = key; this.bay.geometry.dispose(); this.bay.visible = ds.length > 0; if (!ds.length) { this.bay.geometry = new THREE.BufferGeometry(); return; }
    const g = new G(), O = ds[0]; this.bay.position.set(O.x, O.y, O.z);
    for (const q of ds) { const n = Math.ceil(q.day * 6); g.push().move(q.x - O.x, q.y - O.y, q.z - O.z).rotY(q.yaw);
      const w = 0.5, d = 0.36, h = 0.34, t = 0.035; g.rgb(0.74, 0.75, 0.73).box(-w / 2, 0, -d / 2, w / 2, 0.03, d / 2, 'xXzZ').box(-w / 2, 0.03, -d / 2, -w / 2 + t, h, d / 2).box(w / 2 - t, 0.03, -d / 2, w / 2, h, d / 2).box(-w / 2 + t, 0.03, -d / 2, w / 2 - t, h, -d / 2 + t).box(-w / 2 + t, 0.03, d / 2 - t, w / 2 - t, h, d / 2).rgb(0.5, 0.52, 0.52).box(-w / 2 + t, 0.028, -d / 2 + t, w / 2 - t, 0.032, d / 2 - t, 'Y').rgb(0.7, 0.55, 0.1).box(-w / 2 - 0.002, 0.13, -d / 2 - 0.002, w / 2 + 0.002, 0.155, d / 2 + 0.002, 'xXzZ');
      g.rgb(0.76, 0.77, 0.75).push().move(-w / 2 - 0.06, 0, 0).rotZ(0.24).box(-0.02, 0, -d / 2, 0.02, 0.5, d / 2).pop(); // nắp dựa bên hông
      if (n) { const y = 0.03 + (h - 0.05) * (n / 6); g.rgb(0.62, 0.74, 0.78).gloss(1).box(-w / 2 + t, 0.03, -d / 2 + t, w / 2 - t, y - 0.012, d / 2 - t, 'Y'); for (let i = 0; i < 26; i++) g.rgb(0.76, 0.86, 0.9).push().move((hash(i, 1) - 0.5) * (w - 0.12), y - 0.03, (hash(i, 2) - 0.5) * (d - 0.11)).rotY(i).cube(0, 0, 0, 0.042, 0.03 + hash(i, 3) * 0.025, 0.042).pop(); g.gloss(0); } else g.rgb(0.36, 0.42, 0.44).gloss(1).box(-w / 2 + t, 0.03, -d / 2 + t, w / 2 - t, 0.04, d / 2 - t, 'Y').gloss(0);
      for (let i = 0; i < q.bao; i++) g.rgb(0.6, 0.72, 0.76).gloss(0.9).push().move(0.5 + (i % 2) * 0.3, i > 1 ? 0.22 : 0, 0.02).cyl(0, 0, 0, 0.13, 0.15, 0.16, 8, false).ball(0, 0.16, 0, 0.15, 8, 5, 0.5, 0.25, i).rgb(0.5, 0.07, 0.05).cyl(0, 0.22, 0, 0.03, 0.045, 0.05, 6, true).gloss(0).pop();
      g.pop(); }
    this.bay.geometry = propGeometry(g.pack());
  }
  // xe chở đá: mượn lưới xe có người lái của dòng xe ngoài đường, sơn lại, buộc thêm bao đá sau yên
  xeDa(p) {
    if (!p) { if (this.xe) this.xe.visible = false; return; } if (!this.xe) { const q = this.dungXe(); if (!q) return; this.xe = new THREE.Mesh(q, this.g.mats.propSolid); this.xe.castShadow = true; this.g.scene.add(this.xe); }
    this.xe.visible = true; this.xe.position.set(p.x, p.y, p.z); this.xe.rotation.set(0, p.yaw - Math.PI / 2, 0);
  }
  dungXe() {
    const T = this.g.traffic.meshes && this.g.traffic.meshes[0]; if (!T) return null; const g = new G(); g.rgb(0.6, 0.72, 0.76).gloss(0.9); for (const [x, y, z] of [[-0.66, 0.78, -0.2], [-0.66, 0.78, 0.2], [-0.66, 1.02, 0]]) g.ball(x, y + 0.12, z, 0.18, 8, 5, 0.8, 0.2, 3); g.gloss(0).rgb(0.1, 0.1, 0.1).cube(-0.66, 0.72, 0, 0.42, 0.03, 0.62).tube([-0.66, 0.74, -0.36], [-0.66, 1.27, 0], 0.012, 4).tube([-0.66, 1.27, 0], [-0.66, 0.74, 0.36], 0.012, 4);
    const a = new THREE.BufferGeometry(), b = propGeometry(g.pack()); for (const k of ['position', 'normal', 'color', 'uv', 'aFx']) a.setAttribute(k, T.geometry.attributes[k].clone()); a.setIndex(T.geometry.index.clone()); const c = a.attributes.color, son = [[0.12, 0.2, 0.42], [0.35, 0.36, 0.33]];
    for (let i = 0; i < c.count; i++) { const w = c.getW(i), t = w > 0.75 ? son[0] : w > 0.25 ? son[1] : null; if (t) c.setXYZ(i, c.getX(i) * Math.sqrt(t[0]), c.getY(i) * Math.sqrt(t[1]), c.getZ(i) * Math.sqrt(t[2])); }
    return mergeGeometries([a, b]);
  }
}
