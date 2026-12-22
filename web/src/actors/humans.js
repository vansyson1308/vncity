// Tiện ích cho mô hình người: nướng một tư thế thành lưới tĩnh (người lái xe trong dòng xe)
// và đọc bộ xương, lưới của đám đông (cử chỉ dựng ở pose.js, vẽ ở bodies.js).
import * as THREE from 'three';
import { BONES, B, Pose, evenSteps } from './pose.js';

const _v = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), _q = new THREE.Quaternion();
const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

function texPixels(map) {
  if (!map || !map.image) return null;
  const img = map.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  return { d: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
}
function prepare(gltf) {
  const root = gltf.scene, bones = {}, meshes = [];
  root.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) meshes.push(o); });
  const mixer = new THREE.AnimationMixer(root);
  return { root, bones, meshes, mixer };
}
function applyPose(H, gltf, clip, time, extra) {
  H.mixer.stopAllAction();
  const c = gltf.animations.find((a) => a.name === clip);
  if (c) { for (const t of c.tracks) if (t.name === 'Bip01.position') { const v = t.values; for (let i = 3; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; } } const a = H.mixer.clipAction(c); a.play(); H.mixer.setTime(time); }
  if (extra) for (const [name, ang] of extra) { const b = H.bones[name]; if (b) b.quaternion.multiply(_q.setFromAxisAngle(_z, ang)); }
  H.root.updateMatrixWorld(true);
  for (const m of H.meshes) m.skeleton.update();
}

// Nướng mô hình ở một tư thế thành mảng đỉnh có màu (lấy từ ảnh da/quần áo). Áo tối màu được đánh dấu mặt nạ 0,5
// và tô xám sáng để mỗi người lái nhuộm một màu áo riêng.
export function bakePose(gltf, clip, time, extraPose) {
  const H = prepare(gltf); applyPose(H, gltf, clip, time, extraPose);
  const pos = [], col = [], idx = []; let head = [0, 1.65, 0];
  if (H.bones.Bip01_Head) { H.bones.Bip01_Head.getWorldPosition(_v); head = [_v.x, _v.y, _v.z]; }
  for (const m of H.meshes) {
    const geo = m.geometry, P = geo.attributes.position, UV = geo.attributes.uv, tex = texPixels(m.material.map), base = pos.length / 3, body = m.material.name === 'body';
    for (let i = 0; i < P.count; i++) {
      const restY = P.getY(i);
      m.getVertexPosition(i, _v); _v.applyMatrix4(m.matrixWorld); pos.push(_v.x, _v.y, _v.z);
      let r = 0.6, g = 0.5, b = 0.45;
      if (tex && UV) { const x = Math.min(tex.w - 1, Math.max(0, Math.floor(UV.getX(i) * tex.w))), y = Math.min(tex.h - 1, Math.max(0, Math.floor(UV.getY(i) * tex.h))), o = (y * tex.w + x) * 4; r = s2l(tex.d[o] / 255); g = s2l(tex.d[o + 1] / 255); b = s2l(tex.d[o + 2] / 255); }
      const lum = 0.3 * r + 0.59 * g + 0.11 * b, sat = Math.max(r, g, b) - Math.min(r, g, b);
      void restY;
      if (body && lum < 0.06 && sat < 0.03 && _v.y > head[1] - 0.72) col.push(0.75, 0.75, 0.75, 0.5); else col.push(r, g, b, 0);
    }
    // người lái đội mũ bảo hiểm: bỏ túm tóc buộc sau gáy (thẻ tóc vốn cắt theo alpha, nướng vào màu đỉnh thì thành mảnh đen rách). Toạ độ gốc của mô hình: z lên, y ra sau gáy
    const I = geo.index.array, duoi = (k) => !body && P.getY(k) > 0.128 && P.getZ(k) < 0.76; for (let i = 0; i < I.length; i += 3) if (!(duoi(I[i]) || duoi(I[i + 1]) || duoi(I[i + 2]))) idx.push(I[i] + base, I[i + 1] + base, I[i + 2] + base);
  }
  // pháp tuyến mượt tính lại từ lưới đã uốn
  const nrm = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { nrm[k] += nx; nrm[k + 1] += ny; nrm[k + 2] += nz; }
  }
  return { pos, nrm, col, idx, head };
}
// Ghép lưới đã nướng vào một G theo phép biến đổi hiện tại của G.
export function appendBaked(g, b) {
  const base = g.count, c0 = g.c;
  for (let i = 0; i < b.pos.length; i += 3) { g.c = [b.col[(i / 3) * 4], b.col[(i / 3) * 4 + 1], b.col[(i / 3) * 4 + 2], b.col[(i / 3) * 4 + 3]]; g.v(b.pos[i], b.pos[i + 1], b.pos[i + 2], b.nrm[i], b.nrm[i + 1], b.nrm[i + 2]); }
  for (let i = 0; i < b.idx.length; i++) g.idx.push(b.idx[i] + base);
  g.c = c0;
}

// ----- đám đông: bộ xương gọn và lưới gộp -----
// Mô hình gốc có hơn 80 xương (từng đốt ngón tay, từng cơ mặt). Đám đông chỉ giữ 22: ngón tay đông cứng ở dáng nắm hờ rồi đi theo bàn tay, cơ mặt đi theo đầu.
const boneOf = (name) => { const n = name.replace(/^Bip01_?/, ''); if (n in B) return B[n]; if (/^[LR]_Finger/.test(n)) return B[`${n[0]}_Hand`]; return n === '' || n === 'Footsteps' ? 0 : B.Head; };
const _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _r = new THREE.Quaternion();
// Đọc dáng từ hoạt hình gốc, quy về hệ người (mét, y lên, mặt nhìn theo z). Dáng gốc (chưa uốn) cũng được dựng thẳng trong hệ ấy: gót ở y = 0.
// Trả về { stand, walk, jog, rest: chỗ khớp của dáng gốc, sitDrop, toRest(v), grip: ma trận ngón tay → bàn tay }
export function rigOf(gltf, jogGltf = null) {
  const H = prepare(gltf), m0 = H.meshes[0], sk = m0.skeleton, at = {}; sk.bones.forEach((b, i) => { at[b.name] = i; });
  // hệ gốc của lưới: x sang trái, z lên, y ra sau; cỡ lấy từ ma trận khung chậu
  H.root.updateMatrixWorld(true); const k = Math.cbrt(_m.multiplyMatrices(sk.bones[at.Bip01_Pelvis].matrixWorld, sk.boneInverses[at.Bip01_Pelvis]).determinant()); let lo = 0; for (const m of H.meshes) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) lo = Math.min(lo, a.getZ(i)); }
  const lift = -lo * k, S = new THREE.Matrix4().set(k, 0, 0, 0, 0, 0, k, lift, 0, -k, 0, 0, 0, 0, 0, 1), Si = S.clone().invert(), names = BONES.slice(0, 22).map((n) => `Bip01_${n}`);
  const rest = names.map((n) => new THREE.Vector3().setFromMatrixPosition(_m.multiplyMatrices(S, _m.copy(sk.boneInverses[at[n]]).invert()))), hip = rest[0].y; rest.push(new THREE.Vector3(), new THREE.Vector3()); // hai điểm cầm đồ: đồ dựng quanh gốc toạ độ
  const grab = (K, into = new Pose()) => { const s2 = K.meshes[0].skeleton, a2 = K.at || (K.at = Object.fromEntries(s2.bones.map((b, i) => [b.name, i]))); names.forEach((n, i) => { const x = _m.multiplyMatrices(s2.bones[a2[n]].matrixWorld, s2.boneInverses[a2[n]]).multiply(K.Si); x.decompose(_p, _r, _s); into.Q.set([_r.x, _r.y, _r.z, _r.w], i * 4); _p.copy(rest[i]).applyMatrix4(x); into.J.set([_p.x, _p.y, _p.z], i * 3); }); return into; };
  H.Si = Si; const take = (K, clip, n) => { const c = K.gltf.animations.find((a) => a.name === clip), L = []; for (let i = 0; i < n; i++) { applyPose(K, K.gltf, clip, (i / n) * c.duration); L.push(grab(K)); } return L; }; H.gltf = gltf;
  const [idle] = take(H, 'idle', 1), grip = {}; // ngón tay ở dáng đứng, tính theo bàn tay
  sk.bones.forEach((b, i) => { if (/_Finger/.test(b.name)) { const h = at[`Bip01_${b.name[6]}_Hand`], X = new THREE.Matrix4().multiplyMatrices(sk.bones[h].matrixWorld, sk.boneInverses[h]).multiply(Si).invert(); grip[i] = X.multiply(new THREE.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[i])).multiply(Si); } });
  const foot = () => { let y = 1e9; for (const n of ['L_Foot', 'R_Foot', 'L_Toe0', 'R_Toe0']) { H.bones[`Bip01_${n}`].getWorldPosition(_v); y = Math.min(y, _v.y); } return y; }, f0 = foot(); // Minh ngồi ghế (player.js) hạ người bao nhiêu
  applyPose(H, gltf, 'idle', 0, [['Bip01_L_Thigh', 1.62], ['Bip01_R_Thigh', 1.539], ['Bip01_L_Calf', -1.72], ['Bip01_R_Calf', -1.7888]]); const sitDrop = f0 - foot(), walk = take(H, 'walk', 24); let jog = null;
  if (jogGltf) { const K = prepare(jogGltf); K.gltf = jogGltf; K.Si = Si; const nm = jogGltf.animations.some((a) => a.name === 'jog') ? 'jog' : 'run'; jog = take(K, nm, 20); K.mixer.stopAllAction(); K.mixer.uncacheRoot(K.root); }
  H.mixer.stopAllAction(); H.mixer.uncacheRoot(H.root);
  // chân chạm đất: nâng hạ cả người cho bàn chân thấp nhất trùng với lúc đứng, và bỏ phần trôi ngang của hoạt hình gốc
  const ground = Math.min(idle.J[B.L_Foot * 3 + 1], idle.J[B.R_Foot * 3 + 1]), low = Math.min(...walk.map((p) => Math.min(p.J[B.L_Foot * 3 + 1], p.J[B.R_Foot * 3 + 1]))); for (const p of walk) p.move(0, ground - low, 0);
  return { stand: idle, walk: evenSteps(walk), jog: jog && evenSteps(jog), seat: idle.J[1] + sitDrop, sitDrop, rest, hip, S, grip, at, H };
}

// Gộp các mảnh lưới theo vật liệu (thân, đầu, tóc), mỗi vật liệu một lệnh vẽ. Đỉnh ở dáng gốc, hệ người, kèm vùng cơ thể (aReg) để shader mặc quần áo:
//   x: độ cao (-1 gót, 0 hông, 0,69 cổ) · y: dọc cánh tay (0 thân, 0,5 khuỷu, 1 cổ tay, trên 1 bàn tay) · z: dọc chân (0 háng, 1 cổ chân, trên 1 bàn chân)
export function bodyGeometry(gltf, R) {
  const H = R.H.gltf === gltf ? R.H : prepare(gltf), byMat = new Map(), J = R.rest, seg = (v, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; return ((v.x - a.x) * dx + (v.y - a.y) * dy + (v.z - a.z) * dz) / (dx * dx + dy * dy + dz * dz); };
  for (const m of H.meshes) { const k = m.material.name || m.material.uuid; let e = byMat.get(k); if (!e) byMat.set(k, (e = { material: m.material, parts: [] })); e.parts.push(m); }
  const out = [], v = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3(), nm = new THREE.Matrix3().setFromMatrix4(R.S), g3 = new THREE.Matrix3(), t = new THREE.Vector3();
  for (const e of byMat.values()) {
    let nv = 0, ni = 0; for (const m of e.parts) { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; }
    const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Float32Array(nv * 4), reg = new Float32Array(nv * 3), idx = new Uint16Array(ni); let vo = 0, io = 0;
    for (const m of e.parts) {
      const a = m.geometry.attributes, bones = m.skeleton.bones;
      for (let i = 0; i < a.position.count; i++, vo++) {
        v.fromBufferAttribute(a.position, i).applyMatrix4(R.S); n.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); const W = new Map(); let gw = 0; const g = new THREE.Vector3(), gn = new THREE.Vector3();
        for (let c = 0; c < 4; c++) { const w = a.skinWeight.getComponent(i, c); if (w <= 0) continue; const bi = a.skinIndex.getComponent(i, c), nb = boneOf(bones[bi].name); W.set(nb, (W.get(nb) || 0) + w); gw += w; const f = R.grip[bi]; if (f) { g.addScaledVector(q.copy(v).applyMatrix4(f), w); gn.addScaledVector(t.copy(n).applyMatrix3(g3.setFromMatrix4(f)), w); } else { g.addScaledVector(v, w); gn.addScaledVector(n, w); } }
        g.multiplyScalar(1 / gw); gn.normalize(); if (e.material.name === 'head' && g.z > 0.08 && g.y > 1.595 && g.y < 1.632 && Math.abs(g.x) < 0.05) gn.set(g.x * 15, -0.08, 1).normalize(); /* quanh miệng: lưới giản lược để pháp tuyến quặt vào trong khoang, mép môi tối thành ria */ const L = [...W].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = L.reduce((s, x) => s + x[1], 0); // xương nặng ký đứng trước: shader dừng sớm khi hết trọng số
        pos.set([g.x, g.y, g.z], vo * 3); nrm.set([gn.x, gn.y, gn.z], vo * 3); uv[vo * 2] = a.uv.getX(i); uv[vo * 2 + 1] = a.uv.getY(i); L.forEach(([b, w], c) => { si[vo * 4 + c] = b; sw[vo * 4 + c] = w / sum; });
        const b0 = L[0][0], s = v.x > 0 ? 'L_' : 'R_'; reg[vo * 3] = (v.y - R.hip) / R.hip;
        if (b0 >= B.L_UpperArm && b0 < B.L_Thigh && b0 !== B.R_Clavicle) { const u = J[B[s + 'UpperArm']], f = J[B[s + 'Forearm']], h = J[B[s + 'Hand']]; const k1 = seg(v, u, f), k2 = seg(v, f, h); reg[vo * 3 + 1] = k1 < 1 ? Math.max(0.01, k1 * 0.5) : Math.min(1.5, 0.5 + k2 * 0.5); }
        if (b0 >= B.L_Thigh) { const u = J[B[s + 'Thigh']], f = J[B[s + 'Foot']]; reg[vo * 3 + 2] = b0 % 4 === 0 || b0 % 4 === 1 ? 1.2 : Math.max(0.01, Math.min(1.1, seg(v, u, f))); }
      }
      const I = m.geometry.index, base = vo - a.position.count; const mieng = (k) => a.uv.getX(k) < 0.22 && a.uv.getY(k) < 0.42; // trong khoang miệng: bản lưới giản lược để lòi ra khoé môi thành vệt đen, bỏ hẳn
      for (let i = 0; i < I.count; i += 3) { const t = [I.array[i], I.array[i + 1], I.array[i + 2]]; if (e.material.name === 'head' && t.every(mieng)) continue; for (const k of t) idx[io++] = k + base; }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('aSkinI', new THREE.BufferAttribute(si, 4)); geo.setAttribute('aSkinW', new THREE.BufferAttribute(sw, 4)); geo.setAttribute('aReg', new THREE.BufferAttribute(reg, 3)); geo.setIndex(new THREE.BufferAttribute(idx.slice(0, io), 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1e5); out.push({ geo, map: e.material.map, name: e.material.name });
  }
  return out;
}
