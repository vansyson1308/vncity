// Những thứ mắt thấy được của quán xá: cốc trên tay, bát trên bàn, thùng đá vơi dần, xe chở đá ghé qua, cái ô trên đầu. Tất cả bốn lưới, tối đa bốn lệnh vẽ.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G } from '../core/geo.js';
import { HINH } from './shop-hinh.js';
import { propGeometry } from '../world/materials.js';
import { hash } from '../core/util.js';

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
    if (sit && nhap > 0) { bend('Bip01_R_UpperArm', -0.42 * nhap); bend('Bip01_R_Forearm', -0.52 * nhap); bend('Bip01_Head', -0.1 * nhap); } P.camCoc = !!c; this.tay.visible = !!c && P.root.visible; if (!c) return; if (this.tay.geometry !== this.geo(c.k, c.m)) this.tay.geometry = this.geo(c.k, c.m);
    if (c.k === 'ao_mua') { this.tay.position.copy(P.root.position); this.tay.rotation.set(0, P.yaw, 0); this.tay.rotateZ(P.lean); return; }
    if (this.g.cam.first && !c.treo && c.k !== 'o') { // nhìn bằng mắt mình: cầm ngang ngực, ló lên ở góc phải khung hình, uống thì đưa lại gần
      const C = this.g.cam.cam; _v.set(0.17 - 0.13 * nhap, -0.2 + 0.09 * nhap, -0.42 + 0.14 * nhap).applyQuaternion(C.quaternion).add(C.position); this.tay.position.copy(_v); this.tay.rotation.set(-0.75 * nhap, this.g.cam.yaw + Math.PI, 0, 'YXZ'); return; }
    if (sit) { bend('Bip01_R_Hand', 0.35); for (let i = 1; i < 5; i++) { bend(`Bip01_R_Finger${i}`, -0.75); bend(`Bip01_R_Finger${i}1`, -0.8); } /* tay đã giơ sẵn, chỉ khum ngón quanh cốc */ } else if (c.k === 'o') { bend('Bip01_R_UpperArm', -0.55); bend('Bip01_R_Forearm', -1.45); } else if (!c.treo) { bend('Bip01_R_UpperArm', -0.35 - 0.5 * nhap); bend('Bip01_R_Forearm', -1.25 - 0.55 * nhap); }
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
