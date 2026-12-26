// Quản lý các ô phố 128 m: yêu cầu worker dựng ô gần người chơi (gần trước, xa sau), gỡ ô đã xa,
// đổi bản chi tiết/bản xa của đồ vật theo khoảng cách. Luồng chính chỉ việc nạp mảng vào GPU.
import * as THREE from 'three';
import { CS, CURB } from './data.js';
import { propGeometry } from './materials.js';
import { skyU } from '../engine/sky.js';
import { LAMP_STRIDE } from '../engine/fields.js';

export class Chunks {
  constructor(scene, world, mats, nav, quality) {
    this.scene = scene; this.world = world; this.mats = mats; this.nav = nav; this.q = quality;
    this.group = new THREE.Group(); this.group.name = 'city'; scene.add(this.group);
    this.loaded = new Map(); this.pending = new Map(); this.maxPending = 3;
    this.stats = { chunks: 0, genMs: 0, built: 0 };
    this.onLamps = null; this.onMap = null; this.onError = null; this.lampsDirty = false;
    this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e) => this.onMessage(e.data);
    this.worker.onerror = (e) => this.onError && this.onError(e.message || 'worker');
    this.last = { x: 1e9, z: 1e9 }; this.want = [];
  }
  init(url, landmarks, mapPpm) {
    return new Promise((res, rej) => { this._ready = res; this._fail = rej; this.worker.postMessage({ type: 'init', url, landmarks, mapPpm }); });
  }
  onMessage(m) {
    if (m.type === 'ready') this._ready(m);
    else if (m.type === 'map') this.onMap && this.onMap(m.bitmap, m.ppm);
    else if (m.type === 'chunk') this.build(m);
    else if (m.type === 'detail') this.attachDetail(m);
    else if (m.type === 'error') { console.error('worker:', m.message); if (m.cx !== undefined) this.pending.delete(m.cx * 1000 + m.cz); else this._fail && this._fail(new Error(m.message)); this.onError && this.onError(m.message); }
  }

  build(m) {
    const key = m.cx * 1000 + m.cz; this.pending.delete(key);
    if (this.loaded.has(key)) return;
    const b = this.world.bounds, X0 = b.x0 + m.cx * CS, Z0 = b.z0 + m.cz * CS, M = this.mats;
    const c = { key, cx: m.cx, cz: m.cz, x: X0 + CS / 2, z: Z0 + CS / 2, meshes: [], lamps: m.lamps, near: null, far: null, leaf: null, lod: -1, detail: false, detailPending: false };
    const place = (mesh, order = 0) => { mesh.position.set(X0, 0, Z0); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.renderOrder = order; this.group.add(mesh); c.meshes.push(mesh); return mesh; };
    const top = Math.max(m.bld.top || 0, 12);
    const sphere = (h, pad) => new THREE.Sphere(new THREE.Vector3(CS / 2, h / 2, CS / 2), Math.hypot(CS * 0.71 + pad, h / 2));

    { // mặt đất
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.ground.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.ground.nrm, 3, true));
      g.setAttribute('aLayer', new THREE.BufferAttribute(m.ground.lay, 4)); g.setIndex(new THREE.BufferAttribute(m.ground.idx, 1));
      g.boundingSphere = sphere(2, 2);
      const mesh = place(new THREE.Mesh(g, M.ground)); mesh.receiveShadow = true;
    }
    if (m.deck) { // mặt cầu nâng: lưới riêng, có đổ bóng xuống đất
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.deck.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.deck.nrm, 3, true));
      g.setAttribute('aLayer', new THREE.BufferAttribute(m.deck.lay, 4)); g.setIndex(new THREE.BufferAttribute(m.deck.idx, 1));
      g.boundingSphere = sphere(Math.max(4, m.deckTop || 12), 8);
      const mesh = place(new THREE.Mesh(g, M.ground)); mesh.castShadow = true; mesh.receiveShadow = true;
    }
    if (m.bld.idx.length) { // nhà
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.bld.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.bld.nrm, 3, true));
      g.setAttribute('aUv', new THREE.BufferAttribute(m.bld.uv, 2)); g.setAttribute('aFx', new THREE.BufferAttribute(m.bld.fx, 4)); g.setAttribute('aVar', new THREE.BufferAttribute(m.bld.va, 4));
      g.setIndex(new THREE.BufferAttribute(m.bld.idx, 1)); g.boundingSphere = sphere(top, 70);
      const mesh = place(new THREE.Mesh(g, M.facade)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.occ = 0;
    }
    if (m.water) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.water.pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(m.water.col, 4, true));
      g.setIndex(new THREE.BufferAttribute(m.water.idx, 1)); g.boundingSphere = sphere(2, 2);
      place(new THREE.Mesh(g, M.water));
    }
    c.X0 = X0; c.Z0 = Z0;
    if (m.near) this.addDetail(c, m);
    if (m.far.idx.length) { c.far = place(new THREE.Mesh(propGeometry(m.far), M.prop)); c.far.visible = false; }
    // tường chắn hai bên dốc cầu cũng là vật cản như tường rào
    c.folk = (m.extra && m.extra.folk) || null; c.shade = (m.extra && m.extra.shade) || null; c.venues = (m.extra && m.extra.venues) || []; c.doors = (m.extra && m.extra.doors) || new Float32Array(0); c.eaves = m.extra && m.extra.eaves; c.saddles = m.extra && m.extra.saddles; c.props = (m.extra && m.extra.props) || null; let walls = m.extra && m.extra.walls;
    if (m.ramp && m.ramp.length) { const w = new Float32Array((walls ? walls.length : 0) + m.ramp.length); if (walls) w.set(walls); w.set(m.ramp, walls ? walls.length : 0); walls = w; }
    this.nav.addChunk(key, m.col, m.shore, walls, m.extra && m.extra.goc);
    this.loaded.set(key, c); this.lampsDirty = true;
    this.stats.chunks = this.loaded.size; this.stats.genMs = m.ms; this.stats.built++;
    this.applyLod(c, this.last.x, this.last.z);
  }

  // lưới chi tiết bản gần (cây đủ tán, biển hiệu, ban công...) gắn vào ô đã có nền
  addDetail(c, m) {
    const mk = (pack, mat) => { const mesh = new THREE.Mesh(propGeometry(pack), mat); mesh.position.set(c.X0, 0, c.Z0); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.castShadow = true; this.group.add(mesh); c.meshes.push(mesh); return mesh; };
    if (m.near.idx.length) { c.near = mk(m.near, this.mats.prop); c.near.receiveShadow = true; c.near.userData.occ = 2; c.near.customDepthMaterial = this.mats.coreShadow; }
    if (m.leaf && m.leaf.idx.length) { c.leaf = mk(m.leaf, this.mats.leaf); c.leaf.userData.occ = 1; c.leaf.customDepthMaterial = this.mats.leafShadow; }
    c.detail = true; c.detailPending = false; c.lod = -1; this.occDirty = true;
  }
  attachDetail(m) { const c = this.loaded.get(m.cx * 1000 + m.cz); if (!c || c.detail) return; this.addDetail(c, m); this.applyLod(c, this.last.x, this.last.z); }
  dropDetail(c) {
    for (const k of ['near', 'leaf']) { const mesh = c[k]; if (!mesh) continue; this.group.remove(mesh); mesh.geometry.dispose(); c.meshes.splice(c.meshes.indexOf(mesh), 1); c[k] = null; }
    c.detail = false;
  }

  applyLod(c, px, pz) {
    const d = Math.hypot(c.x - px, c.z - pz), mep = Math.hypot(Math.max(0, Math.abs(c.x - px) - CS / 2), Math.max(0, Math.abs(c.z - pz) - CS / 2)), lod = d < this.q.near || mep < (c.lod === 0 ? 26 : 20) ? 0 : 1; // mep: tới mép ô. Đứng ở góc ô thì tâm ô xa 90 m, tính theo tâm thì ngay chỗ mình đứng thành bản xa: người ngồi mà không có ghế
    if (d < this.q.near + 70 && !c.detail && !c.detailPending) { c.detailPending = true; this.worker.postMessage({ type: 'chunk', cx: c.cx, cz: c.cz, only: 'detail' }); }
    else if (c.detail && d > this.q.near * 1.5 + 130) this.dropDetail(c);
    // chưa có chi tiết thì cứ để bản xa hiện, có rồi mới đổi (không bao giờ trống cây)
    const show = lod === 0 && c.detail ? 0 : 1;
    if (show === c.lod) return; c.lod = show;
    if (c.near) c.near.visible = show === 0; if (c.leaf) c.leaf.visible = show === 0; if (c.far) c.far.visible = show === 1;
  }

  unload(c) {
    for (const mesh of c.meshes) { this.group.remove(mesh); mesh.geometry.dispose(); }
    this.nav.removeChunk(c.key); this.loaded.delete(c.key); this.lampsDirty = true;
  }

  // Gọi mỗi khung hình; việc nặng chỉ làm khi người chơi đã đi được vài mét.
  update(px, pz, force = false) {
    const moved = Math.hypot(px - this.last.x, pz - this.last.z);
    if (moved > 6 || force) {
      this.last.x = px; this.last.z = pz;
      const b = this.world.bounds, R = this.q.view + CS * 0.5, want = [];
      const cx0 = Math.max(0, Math.floor((px - R - b.x0) / CS)), cx1 = Math.min(this.world.nx - 1, Math.floor((px + R - b.x0) / CS));
      const cz0 = Math.max(0, Math.floor((pz - R - b.z0) / CS)), cz1 = Math.min(this.world.nz - 1, Math.floor((pz + R - b.z0) / CS));
      for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
        const d = Math.hypot(b.x0 + (cx + 0.5) * CS - px, b.z0 + (cz + 0.5) * CS - pz);
        if (d < R && !this.loaded.has(cx * 1000 + cz)) want.push([d, cx, cz]);
      }
      want.sort((a, c) => a[0] - c[0]); this.want = want;
      for (const c of [...this.loaded.values()]) { if (Math.hypot(c.x - px, c.z - pz) > R + CS * 1.2) this.unload(c); else this.applyLod(c, px, pz); }
    }
    while (this.pending.size < this.maxPending && this.want.length) {
      const [, cx, cz] = this.want.shift(), key = cx * 1000 + cz;
      if (this.loaded.has(key) || this.pending.has(key)) continue;
      this.pending.set(key, 1); this.worker.postMessage({ type: 'chunk', cx, cz, detail: Math.hypot(this.world.bounds.x0 + (cx + 0.5) * CS - px, this.world.bounds.z0 + (cz + 0.5) * CS - pz) < this.q.near + 70 });
    }
    if (this.lampsDirty && this.onLamps && !this.pending.size) { this.lampsDirty = false; this.onLamps([...this.loaded.values()].map((c) => c.lamps)); }
    if (this.onDo) this.onDo(); // đồ rời của các ô vừa hiện, vừa khuất (sim/props.js): chạy cả lúc chưa vào game
  }

  // Số ô còn thiếu trong bán kính r quanh điểm (để màn hình tải biết khi nào vào game được).
  missingNear(px, pz, r) {
    const b = this.world.bounds; let n = 0, total = 0;
    for (let cx = Math.max(0, Math.floor((px - r - b.x0) / CS)); cx <= Math.min(this.world.nx - 1, Math.floor((px + r - b.x0) / CS)); cx++) for (let cz = Math.max(0, Math.floor((pz - r - b.z0) / CS)); cz <= Math.min(this.world.nz - 1, Math.floor((pz + r - b.z0) / CS)); cz++) { total++; if (!this.loaded.has(cx * 1000 + cz)) n++; }
    return [n, total];
  }
}

// Đèn nhìn từ xa và quầng sáng quanh đèn. Gần người chơi thì trường đèn (engine/fields.js) chiếu sáng thật lên mọi bề mặt;
// ngoài tầm của nó (100 m) dùng vệt sáng cộng màu đặt trên mặt đường. Quầng sáng là các điểm luôn quay về phía mắt, đậm lên khi trời mù hay mưa.
export class LightPools {
  constructor(scene, max = 5000) {
    const geo = new THREE.PlaneGeometry(2, 2); geo.rotateX(-Math.PI / 2);
    this.mat = new THREE.ShaderMaterial({ uniforms: skyU, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      vertexShader: 'varying vec2 vP; varying vec3 vW; void main(){ vP = position.xz; vec4 w = instanceMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 vP; varying vec3 vW; uniform vec4 uFld; uniform float uLit; uniform vec3 uHaze; void main(){ vec2 q = abs(vW.xz - uFld.xy) * uFld.z; float far = smoothstep(0.42, 0.5, max(q.x, q.y)); if (far <= 0.0) discard; float r = dot(vP, vP); float d = length(vW - cameraPosition) * uHaze.x; float a = max(0.0, 1.0 - r); gl_FragColor = vec4(vec3(1.0, 0.62, 0.28) * a * a * 0.12 * uLit * far * exp(-d * d), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, max); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.max = max; scene.add(this.mesh);
    const hg = new THREE.BufferGeometry(); this.hp = new THREE.BufferAttribute(new Float32Array(max * 3), 3); this.hc = new THREE.BufferAttribute(new Float32Array(max * 4), 4); hg.setAttribute('position', this.hp); hg.setAttribute('aC', this.hc); hg.setDrawRange(0, 0); hg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.halo = new THREE.Points(hg, new THREE.ShaderMaterial({ uniforms: { ...skyU, uPx: { value: 600 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: 'attribute vec4 aC; uniform float uPx, uLit, uRain, uHour; uniform vec3 uHaze; varying vec3 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float d = -mv.z, wet = clamp(uHaze.y * 40.0 + uRain * 0.7, 0.0, 1.0); float f = exp(-pow(d * uHaze.x * 0.8, 2.0)); vC = aC.rgb * uLit * f * (0.16 + 0.5 * wet) * step(uHour, aC.a); gl_PointSize = uLit * f < 0.01 ? 0.0 : clamp(uPx * (0.9 + 1.7 * wet) / d, 2.0, 260.0); }',
      fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - r); gl_FragColor = vec4(vC * (a * a * 0.5 + pow(a, 7.0) * 1.6), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.halo.renderOrder = 7; scene.add(this.halo);
    this._m = new THREE.Matrix4();
  }
  set(lists) {
    let n = 0, h = 0; const m = this._m, C = [[1, 0.6, 0.25], [0.85, 0.88, 0.95], [1, 0.75, 0.45]];
    for (const l of lists) for (let i = 0; i < l.length && n < this.max; i += LAMP_STRIDE) {
      const r = l[i + 3], k = l[i + 4]; if (k > 2) continue; m.makeScale(r, 1, r); m.setPosition(l[i], l[i + 1] < 0 ? 0.06 - l[i + 1] : l[i + 1] > 5 ? 0.03 : CURB + 0.03, l[i + 2]); this.mesh.setMatrixAt(n++, m);
      this.hp.setXYZ(h, l[i], l[i + 1] < 0 ? 9.4 - l[i + 1] : l[i + 1], l[i + 2]); this.hc.setXYZW(h++, C[k][0], C[k][1], C[k][2], 99);
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.halo.geometry.setDrawRange(0, h); this.hp.needsUpdate = this.hc.needsUpdate = true;
  }
  update(lit, px) { this.mesh.visible = this.halo.visible = lit > 0.02; this.halo.material.uniforms.uPx.value = px; }
}
