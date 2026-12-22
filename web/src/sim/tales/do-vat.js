// Đồ của chuyện phố bày trên phố: tất cả gộp vào một lưới (dựng lại khi có gì đổi), mọi chữ viết trên biển, bảng, giấy, bìa gộp vào một tấm ảnh.
// Cộng món đang mang trên tay và con mèo là bốn lệnh vẽ, không có gì để vẽ thì ẩn hết.
import * as THREE from 'three';
import { G } from '../../core/geo.js';
import { propGeometry } from '../../world/materials.js';
import { litMaterial } from '../../engine/fields.js';
import { MON, CHOAN } from './mon.js';

const COT = 4, HANG = 8, W = 256, H = 128; // tấm chữ 1024 x 1024: 32 ô
const KIEU = { // nền, màu chữ, phông
  ton: ['#d9d3bd', '#a3161b', '800', 1], phan: [null, 'rgba(244,240,226,.92)', 'italic 600', 0], phan_bang: [null, 'rgba(236,236,224,.95)', '600', 0], bia: ['#b08a56', '#1d1a1a', 'italic 800', 0], giay: ['#eee9da', '#223a7a', 'italic 600', 0], hy: ['#b3121f', '#f1c84c', '800', 0],
};
// chữ song hỷ vẽ bằng nét, không trông vào phông chữ của máy
function songHy(x, w, h) { x.lineWidth = h * 0.055; x.lineCap = 'round'; const L = (a, b, c, d) => { x.beginPath(); x.moveTo(a * w, b * h); x.lineTo(c * w, d * h); x.stroke(); }; for (const o of [0.27, 0.73]) { const s = 0.2; L(o - s, 0.2, o + s, 0.2); L(o, 0.09, o, 0.32); L(o - s * 0.7, 0.32, o + s * 0.7, 0.32); x.strokeRect((o - s * 0.6) * w, 0.4 * h, s * 1.2 * w, 0.13 * h); L(o - s * 0.45, 0.6, o - s * 0.25, 0.67); L(o + s * 0.45, 0.6, o + s * 0.25, 0.67); x.strokeRect((o - s * 0.6) * w, 0.77 * h, s * 1.2 * w, 0.14 * h); } L(0.05, 0.69, 0.95, 0.69); }
export class DoVat {
  constructor(g) {
    this.g = g; const M = g.mats.makeProp({ side: THREE.DoubleSide }), mk = (m, bong = true) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), m); o.visible = false; o.castShadow = bong && g.quality.shadow > 0; o.frustumCulled = true; g.scene.add(o); return o; };
    this.bayM = mk(M); this.tay = mk(M); this.meo = mk(M); this.key = ''; this.monTay = null; this.dangMeo = ''; this.cache = {}; this.so = { lan: 0, ms: 0, tam: 0 };
    this.cv = document.createElement('canvas'); this.cv.width = COT * W; this.cv.height = HANG * H; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const cm = new THREE.MeshLambertMaterial({ map: this.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); litMaterial(cm); this.chuM = mk(cm, false); this.chuM.renderOrder = 2;
    if (document.fonts && document.fonts.load) document.fonts.load('800 60px "Be Vietnam Pro"').then(() => { this.phong = true; this.key = ''; }).catch(() => {});
  }
  ghi(i, kieu, chu) { // vẽ một ô chữ vào tấm ảnh
    const x = this.cv.getContext('2d'), [nen, mau, net, dinh] = KIEU[kieu] || KIEU.bia, x0 = (i % COT) * W, y0 = Math.floor(i / COT) * H; x.save(); x.beginPath(); x.rect(x0, y0, W, H); x.clip(); x.clearRect(x0, y0, W, H); x.translate(x0, y0);
    if (nen) { x.fillStyle = nen; x.fillRect(0, 0, W, H); } const lom = chu.endsWith('~'), t = (lom ? chu.slice(0, -1) : chu).split('|'); if (dinh) { x.strokeStyle = '#1c3f8f'; x.lineWidth = 5; x.strokeRect(6, 6, W - 12, H - 12); x.fillStyle = 'rgba(70,50,30,.16)'; for (let k = 0; k < 9; k++) x.fillRect((k * 67) % W, (k * 41) % H, 3, 18 + (k * 13) % 30); }
    x.fillStyle = x.strokeStyle = mau; x.textAlign = 'center'; x.textBaseline = 'middle'; if (kieu === 'hy') { songHy(x, W, H); x.restore(); return; }
    const n = t.length, hang = (H - 14) / n; t.forEach((d, k) => { let s = Math.min(hang * 0.86, 66); x.font = `${net} ${s}px "Be Vietnam Pro", sans-serif`; const w = x.measureText(d).width; if (w > W - 26) { s *= (W - 26) / w; x.font = `${net} ${s}px "Be Vietnam Pro", sans-serif`; } x.save(); x.translate(W / 2 + (dinh ? 0 : Math.sin(k * 2.3 + d.length) * 3), 9 + hang * (k + 0.5)); if (!dinh) x.rotate(Math.sin(k * 1.7 + d.length) * 0.02); x.fillText(d, 0, 0); x.restore(); });
    if (lom) { const g = x.createRadialGradient(W * 0.68, H * 0.4, 2, W * 0.68, H * 0.4, 34); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.6, 'rgba(40,40,40,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    x.restore();
  }
  // ds: [{ mon, x, y, z, yaw, them }] toạ độ thế giới. Chỉ dựng lại khi danh sách đổi.
  bay(ds) {
    const key = ds.map((d) => `${d.mon},${d.x.toFixed(2)},${d.z.toFixed(2)},${d.yaw.toFixed(2)},${d.them ? `${d.them.nhan || ''}${d.them.mau || ''}${d.them.y || ''}${d.them.lom || ''}${d.them.hy || ''}${d.them.n || ''}${d.them.dang || ''}` : ''}`).join(';'); if (key === this.key) return false; this.key = key;
    const t0 = performance.now(), nav = this.g.nav; nav.removeChunk('tales'); this.bayM.visible = this.chuM.visible = false; if (!ds.length) return true;
    const ox = ds[0].x, oz = ds[0].z, g = new G(), P = [], N = [], U = [], I = [], tuong = []; let o = 0; const oChu = new Map();
    for (const d of ds) {
      g.reset().move(d.x - ox, d.y, d.z - oz).rotY(d.yaw); g.gloss(0).glow(0).sway(0);
      MON[d.mon](g, d.them || {}, (kieu, chu, [x, y, z], w, h, ngh = 0) => { const k = `${kieu}/${chu}`; let i = oChu.get(k); if (i === undefined) { if (o >= COT * HANG) return; i = o++; oChu.set(k, i); this.ghi(i, kieu, chu); }
        const m = g.m, c = Math.cos(ngh), s = Math.sin(ngh), u0 = (i % COT) / COT, v1 = 1 - Math.floor(i / COT) / HANG, u1 = u0 + 1 / COT, v0 = v1 - 1 / HANG, e = 0.004, b = P.length / 3, nx = m[3] * s + m[6] * c, ny = m[4] * s + m[7] * c, nz = m[5] * s + m[8] * c;
        for (const [a, q, u, v] of [[-w / 2, -h / 2, u0 + e, v0 + e], [w / 2, -h / 2, u1 - e, v0 + e], [w / 2, h / 2, u1 - e, v1 - e], [-w / 2, h / 2, u0 + e, v1 - e]]) { const lx = x + a, ly = y + q * c, lz = z - q * s; P.push(m[0] * lx + m[3] * ly + m[6] * lz + m[9], m[1] * lx + m[4] * ly + m[7] * lz + m[10], m[2] * lx + m[5] * ly + m[8] * lz + m[11]); N.push(nx, ny, nz); U.push(u, v); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
      const c = CHOAN[d.mon]; if (c) { const cs = Math.cos(d.yaw), sn = Math.sin(d.yaw), q = (a, b) => [d.x + a * cs + b * sn, d.z - a * sn + b * cs], K = [q(-c[0], -c[1]), q(c[0], -c[1]), q(c[0], c[1]), q(-c[0], c[1])]; for (let i = 0; i < 4; i++) tuong.push(...K[i], ...K[(i + 1) % 4], c[2]); }
    }
    this.bayM.geometry.dispose(); this.bayM.geometry = propGeometry(g.pack()); this.bayM.position.set(ox, 0, oz); this.bayM.visible = g.idx.length > 0;
    if (I.length) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); this.chuM.geometry.dispose(); this.chuM.geometry = q; this.chuM.position.set(ox, 0, oz); this.chuM.visible = true; this.tex.needsUpdate = true; }
    if (tuong.length) nav.addChunk('tales', new Float32Array(tuong), new Float32Array(0));
    this.so.lan++; this.so.ms = performance.now() - t0; this.so.tam = g.idx.length / 3 + I.length / 3; return true;
  }
  hinh(mon, them = {}) { const k = mon + JSON.stringify(them); if (!this.cache[k]) { const g = new G(); MON[mon](g, them, () => {}); this.cache[k] = propGeometry(g.pack()); } return this.cache[k]; }
  // món cầm trên tay (hay xe đang dắt): null là cất đi
  cam(mon, them) { this.monTay = mon; this.tay.visible = !!mon; if (mon) this.tay.geometry = this.hinh(mon, them); }
  datTay(x, y, z, yaw, nghieng = 0) { this.tay.position.set(x, y, z); this.tay.rotation.set(nghieng, yaw, 0, 'YXZ'); }
  // mèo: dang 'di' (buoc 0..3), 'ngoi', 'nam'; to: cỡ
  datMeo(m) { this.meo.visible = !!m; if (!m) return; const k = m.dang === 'di' ? { dang: 'di', buoc: m.buoc & 3 } : { dang: m.dang }; this.meo.geometry = this.hinh('meo', k); this.meo.position.set(m.x, m.y, m.z); this.meo.rotation.y = m.yaw; this.meo.scale.setScalar(m.to || 1); }
  don() { this.bay([]); this.cam(null); this.datMeo(null); }
}
