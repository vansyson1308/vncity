// Lớp vẽ đồ rời: mọi món của các ô phố ở gần nằm trong năm lưới instancing (năm lệnh vẽ, cộng bốn lệnh bóng đổ), kể cả món ngoài tầm có thân thể.
// Mỗi lưới gộp vài loại món vào một hình: đỉnh mang mã loại (aLoai), từng món chọn loại của mình (aChon), phần còn lại dồn về một điểm nên không tốn điểm ảnh nào.
import * as THREE from 'three';
import { G } from '../core/geo.js';
import { propGeometry } from '../world/materials.js';
import { HINH } from '../world/gen/life.js';

const NHOM = [[['ghe', 0]], [['ban', 0], ['ban', 1], ['ket', 0], ['hop', 0]], [['bat', 0], ['ong', 0], ['coc', 0], ['dia', 0]], [['chau', 0], ['chau', 1], ['chau', 2], ['xop', 0], ['xop', 1]], [['xo', 0], ['sot', 0], ['bong', 0], ['non', 0], ['tieu', 0]]];
const O = {}; NHOM.forEach((L, i) => L.forEach(([k, v], j) => { O[`${k}${v}`] = [i, j]; }));
const oCua = (o) => O[`${o.kind}${o.v || 0}`] || O[`${o.kind}0`];

export class VeDo {
  constructor(scene, mats, shadow) {
    this.scene = scene; const mat = mats.makeProp({ instanced: true, cut: true }), goc = mat.onBeforeCompile, CHON = '#include <project_vertex>', loc = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLoai; attribute float aChon;').replace(CHON, `if (abs(aLoai - aChon) > 0.5) transformed = vec3(0.0);\n${CHON}`); };
    mat.onBeforeCompile = (sh) => { goc(sh); loc(sh); }; mat.customProgramCacheKey = () => 'do-roi';
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = loc; depth.customProgramCacheKey = () => 'do-roi-bong';
    this.luoi = NHOM.map((L, i) => {
      const g = new G(), loai = []; L.forEach(([k, v], j) => { HINH[k](g, v, null); while (loai.length < g.count) loai.push(j); }); const geo = propGeometry(g.pack()); geo.setAttribute('aLoai', new THREE.BufferAttribute(new Float32Array(loai), 1));
      const m = new THREE.InstancedMesh(geo, mat, 1); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = shadow && i !== 2; /* bát đũa cốc đĩa: bóng nhỏ hơn một điểm của bản đồ bóng */ m.customDepthMaterial = depth; m.count = 0; m.visible = false; m.name = `do${i}`; scene.add(m); const lu = { m, cap: 0, n: 0, cho: new Set() }; m.onAfterRender = () => lu.cho.clear(); return lu;
    });
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(); this.ma = null; this.geoMa = {}; this.matMa = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false });
  }
  get tris() { let t = 0; for (const L of this.luoi) t += (L.m.geometry.index.count / 3) * L.n; return t; }
  // xếp lại từ đầu: khi một ô phố hiện ra hay mất đi
  xep(ds) {
    const dem = NHOM.map(() => 0); for (const o of ds.values()) dem[oCua(o)[0]]++;
    this.luoi.forEach((L, i) => { if (dem[i] > L.cap) { L.cap = Math.ceil(dem[i] * 1.4 / 64) * 64 + 64; const g = L.m.geometry, dyn = (n) => new THREE.InstancedBufferAttribute(new Float32Array(L.cap * n), n).setUsage(THREE.DynamicDrawUsage); g.dispose(); L.m.dispose(); L.m.instanceMatrix = dyn(16); g.setAttribute('aTint', dyn(3)); g.setAttribute('aChon', dyn(1)); } L.n = 0; L.cho.clear(); });
    for (const o of ds.values()) { const [i, j] = oCua(o), L = this.luoi[i], g = L.m.geometry, k = L.n++, t = g.attributes.aTint.array, c = o.mau || TRANG; o.khe = k; o.luoi = i; g.attributes.aChon.array[k] = j; t[k * 3] = c[0]; t[k * 3 + 1] = c[1]; t[k * 3 + 2] = c[2]; this.ghi(o, L); }
    for (const L of this.luoi) { L.m.count = L.n; L.m.visible = L.n > 0; const g = L.m.geometry; if (!L.n) continue; for (const a of [L.m.instanceMatrix, g.attributes.aTint, g.attributes.aChon]) { a.clearUpdateRanges(); a.needsUpdate = true; } }
  }
  ghi(o, L) { const s = o.an ? 0 : o.co || 1; this._q.set(o.q[0], o.q[1], o.q[2], o.q[3]); this._p.set(o.x, o.y, o.z); this._s.set(s, s, s); this._m.compose(this._p, this._q, this._s).toArray(L.m.instanceMatrix.array, o.khe * 16); }
  // những món vừa nhúc nhích: chỉ gửi đúng ô nhớ của chúng lên card. Khung nào không vẽ thì dồn lại chờ khung sau
  doi(moi) {
    for (const o of moi) if (o.khe >= 0) { const L = this.luoi[o.luoi]; this.ghi(o, L); L.cho.add(o.khe); } moi.clear();
    for (const L of this.luoi) { if (!L.cho.size) continue; const a = L.m.instanceMatrix; a.clearUpdateRanges(); if (L.cho.size < 160) for (const k of L.cho) a.addUpdateRange(k * 16, 16); a.needsUpdate = true; }
  }
  // bóng ma: chỗ sắp đặt xuống. ok: xanh là đặt được, đỏ là vướng
  bong(o, x, y, z, yaw, ok) {
    if (!o) { if (this.ma) this.ma.visible = false; return; } const k = `${o.kind}${o.v || 0}`; if (!this.geoMa[k]) { const g = new G(); HINH[o.kind](g, o.v || 0, null); this.geoMa[k] = propGeometry(g.pack()); }
    if (!this.ma) { this.ma = new THREE.Mesh(this.geoMa[k], this.matMa); this.ma.renderOrder = 6; this.scene.add(this.ma); } this.ma.geometry = this.geoMa[k]; this.ma.visible = true; this.ma.position.set(x, y + 0.01, z); this.ma.rotation.set(0, yaw, 0); this.matMa.color.setRGB(...(ok ? [0.35, 0.9, 0.5] : [0.95, 0.25, 0.15]));
  }
}
const TRANG = [1, 1, 1];
