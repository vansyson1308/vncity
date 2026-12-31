// Hai trường nhìn từ trên xuống, bám theo người chơi, cho mọi vật liệu cùng đọc:
//   - trường ĐÈN (uLight): đèn đường, ánh cửa hàng, đèn lồng, đèn pha xe... cộng dồn thành một ảnh màu. Điểm ảnh nào cũng
//     chỉ đọc một lần là biết mình được chiếu sáng ra sao, nên trăm ngọn đèn rẻ như một ngọn, và chỗ không đèn thì tối thật.
//   - trường CHE PHỦ (uHgt: độ cao vật cao nhất; uOcc: bản làm nhoè): cho bóng tiếp xúc ở chân tường, dưới gầm mái hiên, dưới tán cây,
//     cho mưa biết chỗ nào có mái che, và cho mặt nước biết bờ bên kia có nhà hay có cây để soi bóng.
import * as THREE from 'three';
import { skyU, SKY_GLSL } from './sky.js';
import { DONG_XUAN as DX } from '../world/landmarks/mat_bang.js';

const LIGHT_SPAN = 200, OCC_SPAN = 340; // mét
export const HMAX = 51; // độ cao lớn nhất ghi được vào trường che phủ
// màu đèn (tuyến tính): 0 cao áp natri, 1 LED đường lớn, 2 đèn vườn, 3 cửa hàng ấm, 4 huỳnh quang trắng, 5 đèn lồng đỏ, 6 pha xe, 7 đèn hậu, 8 biển xanh lá, 9 biển hồng tím
const KIND = [[1, 0.56, 0.2], [0.86, 0.88, 0.92], [1, 0.72, 0.4], [1, 0.66, 0.34], [0.78, 0.92, 1], [1, 0.2, 0.09], [1, 0.9, 0.72], [1, 0.05, 0.02], [0.35, 1, 0.55], [1, 0.3, 0.75]];
const STR = [1.5, 1.35, 1.1, 1.25, 1.1, 0.9, 1.0, 0.5, 0.7, 0.7];
export const LAMP_STRIDE = 6; // x, y, z, bán kính, loại, giờ tắt (0: sáng suốt đêm)

const QUAD_VS = /* glsl */`
  attribute vec4 aPos; attribute vec4 aCol; uniform vec4 uC; varying vec2 vP; varying vec4 vC;
  void main(){ vP = position.xy; vC = aCol; float beam = step(0.5, aCol.a);
    vec2 q = position.xy; if (beam > 0.5) q = vec2(q.x * (0.35 + 0.3 * (q.y + 1.0)), q.y + 0.86);
    float c = cos(aPos.w), s = sin(aPos.w); vec2 w = vec2(q.x * c + q.y * s, -q.x * s + q.y * c) * aPos.z + aPos.xy;
    gl_Position = vec4((w - uC.xy) * uC.z * 2.0, 0.0, 1.0); }`;
const QUAD_FS = /* glsl */`
  varying vec2 vP; varying vec4 vC;
  void main(){ float r = length(vP), a = max(0.0, 1.0 - r * r);
    if (vC.a > 0.5) { float y = vP.y * 0.5 + 0.5; a = max(0.0, 1.0 - vP.x * vP.x) * smoothstep(0.0, 0.12, y) * pow(1.0 - y, 1.3) * 1.6; } else a = a * a / (1.0 + 5.0 * r * r) ;
    gl_FragColor = vec4(vC.rgb * a * 0.25, 1.0); }`;
const FULL_VS = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export class Fields {
  constructor(renderer, scene, quality) {
    this.r = renderer; this.scene = scene; this.q = quality; const hi = quality.name !== 'low'; BOUNCE = hi;
    const N = quality.name === 'high' ? 512 : 256, L = quality.name === 'high' ? 640 : hi ? 448 : 320;
    const rt = (n, type, filter = THREE.LinearFilter, depth = false) => { const t = new THREE.WebGLRenderTarget(n, n, { type, minFilter: filter, magFilter: filter, depthBuffer: depth, generateMipmaps: false }); t.texture.colorSpace = THREE.NoColorSpace; return t; };
    this.light = rt(L, hi ? THREE.HalfFloatType : THREE.UnsignedByteType); this.hgt = rt(N, THREE.UnsignedByteType, THREE.LinearFilter, true);
    this.occA = rt(N, THREE.UnsignedByteType); this.occ = rt(N, THREE.UnsignedByteType);
    this.texel = LIGHT_SPAN / L; this.oTexel = OCC_SPAN / N;
    skyU.uLight.value = this.light.texture; skyU.uOcc.value = this.occ.texture; skyU.uHgt.value = this.hgt.texture;
    // ----- đèn: một lưới instance vẽ thẳng vào trường đèn -----
    this.max = 2600; const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4);
    this.aPos.setUsage(THREE.DynamicDrawUsage); this.aCol.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aPos', this.aPos); g.setAttribute('aCol', this.aCol); g.instanceCount = 0;
    this.lc = { value: new THREE.Vector4() };
    const lm = new THREE.ShaderMaterial({ uniforms: { uC: this.lc }, vertexShader: QUAD_VS, fragmentShader: QUAD_FS, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide });
    this.lq = new THREE.Mesh(g, lm); this.lq.frustumCulled = false; this.ls = new THREE.Scene(); this.ls.add(this.lq); this.cam0 = new THREE.Camera();
    // ----- che phủ: chụp thành phố từ trên xuống, ghi độ cao và loại vật -----
    this.oc = new THREE.OrthographicCamera(-OCC_SPAN / 2, OCC_SPAN / 2, OCC_SPAN / 2, -OCC_SPAN / 2, 1, 400); this.oc.up.set(0, 0, -1); this.oc.layers.set(1);
    const om = (kind) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying float vY; void main(){ if (vY < 1.7) discard; gl_FragColor = vec4(clamp(vY / ${HMAX}.0, 0.0, 1.0), ${kind === 1 ? '1.0' : '0.0'}, ${kind === 0 ? '1.0' : '0.0'}, 1.0); }` });
    this.oMat = [om(0), om(1), om(2)];
    // ----- làm nhoè hai chiều -----
    const blur = (dir) => new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: FULL_VS, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D t; varying vec2 vUv; void main(){ vec4 s = vec4(0.0); float w = 0.0; for (int i = -4; i <= 4; i++) { float k = exp(-float(i * i) * 0.12); vec4 v = texture2D(t, vUv + ${dir} * float(i) * ${(0.55 / OCC_SPAN).toFixed(7)}); ${dir.startsWith('vec2(1') ? 'v.a = step(0.04, v.r) * (1.0 - v.g) * (1.0 - v.b);' : ''} s += v * k; w += k; } gl_FragColor = s / w; }` });
    this.bx = blur('vec2(1.0, 0.0)'); this.by = blur('vec2(0.0, 1.0)'); this.fq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bx); this.fs = new THREE.Scene(); this.fs.add(this.fq); this.fq.frustumCulled = false;
    this.lamps = new Float32Array(0); this.ox = 1e9; this.oz = 1e9; this.stale = 0; this.dirty = true; this.group = null; this.them = []; this.n = 0; // them: lưới ngoài nhóm ô phố mà mái của nó cũng che mưa nắng (sảnh chợ Đồng Xuân đi vào được)
    // Trình duyệt lấy rồi trả WebGL: ảnh vẽ sẵn mất sạch (lá rụng, bóng dưới tán, chỗ có mái). Coi như chưa chụp lần nào để khung sau chụp lại.
    renderer.domElement.addEventListener('webglcontextrestored', () => { this.ox = this.oz = 1e9; this.dark = false; });
  }
  // gom đèn của các ô đang nạp
  setLamps(lists) { let n = 0; for (const l of lists) n += l.length; const a = new Float32Array(n); n = 0; for (const l of lists) { a.set(l, n); n += l.length; } this.lamps = a; }

  put(x, z, r, yaw, c, s, beam) { const i = this.n; if (i >= this.max) return; const p = this.aPos.array, q = this.aCol.array, o = i * 4; p[o] = x; p[o + 1] = z; p[o + 2] = r; p[o + 3] = yaw; q[o] = c[0] * s; q[o + 1] = c[1] * s; q[o + 2] = c[2] * s; q[o + 3] = beam ? 1 : 0; this.n++; }

  // Mỗi khung: dựng lại trường đèn khi trời tối; trường che phủ chỉ chụp lại khi đã đi xa hoặc có ô phố mới nạp.
  update(dt, px, pz, hours, agents, player) {
    const cx = Math.round(px / this.texel) * this.texel, cz = Math.round(pz / this.texel) * this.texel, lit = skyU.uLit.value, r = this.r, H = LIGHT_SPAN / 2;
    skyU.uFld.value.set(cx, cz, 1 / LIGHT_SPAN, 1 / OCC_SPAN);
    const old = r.getRenderTarget(), ac = r.autoClear, cc = this._cc || (this._cc = new THREE.Color()), ca = r.getClearAlpha(), sh = r.shadowMap.needsUpdate; r.getClearColor(cc); r.autoClear = true; r.setClearColor(0x000000, 0); r.shadowMap.needsUpdate = false;
    if (lit > 0.01) {
      this.n = 0; let sang = 0; const A = this.lamps, hh = hours < 6 ? hours + 24 : hours, t = skyU.uTime.value;
      for (let i = 0; i < A.length; i += LAMP_STRIDE) {
        const x = A[i], z = A[i + 2]; if (Math.abs(x - cx) > H + 14 || Math.abs(z - cz) > H + 14) continue;
        const k = A[i + 4] | 0, off = A[i + 5]; if (off && hh > off) continue;
        let s = STR[k]; if ((k === 0 || k === 4) && ((x * 7.3 + z * 3.1) % 1 + 1) % 1 < 0.03) s *= 0.4 + 0.6 * Math.abs(Math.sin(t * 17 + x) * Math.sin(t * 3.1)); // vài bóng đèn già chập chờn
        this.put(x, z, A[i + 3], 0, KIND[k], s, false); { const r = Math.hypot(x - px, z - pz) / (A[i + 3] * 1.6); if (r < 1) sang += s * (1 - r) * (1 - r); }
      }
      for (const a of agents) { if (Math.abs(a.x - cx) > H || Math.abs(a.z - cz) > H || (a.y || 0) > 2) continue; const big = a.type >= 3; this.put(a.x + Math.sin(a.yaw) * (big ? 2 : 0.8), a.z + Math.cos(a.yaw) * (big ? 2 : 0.8), big ? 8 : 5.5, a.yaw, KIND[6], big ? 0.9 : 0.6, true); this.put(a.x - Math.sin(a.yaw) * (big ? 2.4 : 1.1), a.z - Math.cos(a.yaw) * (big ? 2.4 : 1.1), 1.5, 0, KIND[7], 0.7, false); }
      if (player && player.mode === 'bike') { this.put(player.pos.x + Math.sin(player.yaw) * 0.8, player.pos.z + Math.cos(player.yaw) * 0.8, 8.5, player.yaw, KIND[6], 0.8, true); this.put(player.pos.x - Math.sin(player.yaw) * 1.1, player.pos.z - Math.cos(player.yaw) * 1.1, 1.6, 0, KIND[7], player.braking > 0.1 ? 2 : 0.8, false); }
      if (player && player.mode !== 'bike') this.put(player.pos.x, player.pos.z, 6.5, 0, KIND[1], 0.16, false); // đi bộ khuya: một quầng rất nhẹ quanh chân, mắt người quen tối thấy được, màn hình thì không
      this.sang = sang; this.lq.geometry.instanceCount = this.n; this.aPos.needsUpdate = this.aCol.needsUpdate = true; this.aPos.clearUpdateRanges(); this.aPos.addUpdateRange(0, this.n * 4); this.aCol.clearUpdateRanges(); this.aCol.addUpdateRange(0, this.n * 4);
      this.lc.value.set(cx, cz, 1 / LIGHT_SPAN, 0); r.setRenderTarget(this.light); r.render(this.ls, this.cam0); this.dark = false;
    } else if (!this.dark) { this.dark = true; r.setRenderTarget(this.light); r.clear(); }

    this.stale += dt;
    if (this.group && ((this.dirty && this.stale > 0.4) || Math.hypot(px - this.ox, pz - this.oz) > 14)) {
      this.dirty = false; this.stale = 0; const s = this.oTexel; this.ox = Math.round(px / s) * s; this.oz = Math.round(pz / s) * s;
      const c = this.oc; c.position.set(this.ox, 300, this.oz); c.lookAt(this.ox, 0, this.oz); c.updateMatrixWorld();
      // vẽ bằng vật liệu ghi độ cao: tạm thay vật liệu của các lưới thành phố
      const swap = []; for (const m of [...this.group.children, ...this.them]) { const k = m.userData.occ; if (k === undefined) continue; swap.push(m, m.material); m.material = this.oMat[k]; m.layers.enable(1); }
      r.setRenderTarget(this.hgt); r.render(this.group, c); r.autoClear = false; for (const m of this.them) if (m.visible) r.render(m, c); r.autoClear = true;
      for (let i = 0; i < swap.length; i += 2) swap[i].material = swap[i + 1];
      this.fq.material = this.bx; this.bx.uniforms.t.value = this.hgt.texture; r.setRenderTarget(this.occA); r.render(this.fs, this.cam0);
      this.fq.material = this.by; this.by.uniforms.t.value = this.occA.texture; r.setRenderTarget(this.occ); r.render(this.fs, this.cam0);
      skyU.uOcC.value.set(this.ox, this.oz); this.readBack();
    }
    r.setRenderTarget(old); r.autoClear = ac; r.setClearColor(cc, ca); r.shadowMap.needsUpdate = sh;
  }
  // Có mái che trên đầu điểm (x,z) không? 0 trống, 0,55 tán cây, 1 mái nhà hay mái hiên. Đọc bản sao trên CPU (chép về không đồng bộ, không chặn GPU).
  shelter(x, z) {
    const C = this.cpu; if (!C) return 0; const N = C.n, u = Math.floor(((x - C.x) / OCC_SPAN + 0.5) * N), v = Math.floor((-(z - C.z) / OCC_SPAN + 0.5) * N); if (u < 0 || v < 0 || u >= N || v >= N) return 0;
    const o = (v * N + u) * 4; return (C.d[o] / 255) * HMAX > 2 ? (C.d[o + 1] > 128 ? 0.55 : 1) : 0;
  }
  // Nắng có rọi tới điểm (x, z) ở độ cao 1 m không (0..1): lần ngược về phía mặt trời trên bản đồ độ cao.
  sunAt(x, z, L) {
    const C = this.cpu; if (!C || L.y < 0.04) return 0; const N = C.n, l = Math.hypot(L.x, L.z) || 1e-3, k = L.y / l;
    for (let s = 1.5; s < 46; s *= 1.28) { const h = 1 + s * k; if (h > HMAX) break; const u = Math.floor(((x + (L.x / l) * s - C.x) / OCC_SPAN + 0.5) * N), v = Math.floor((-(z + (L.z / l) * s - C.z) / OCC_SPAN + 0.5) * N); if (u < 0 || v < 0 || u >= N || v >= N) break; if ((C.d[(v * N + u) * 4] / 255) * HMAX > h) return 0; } return 1;
  }
  // Tỉ lệ bầu trời bị che quanh một điểm (0 quảng trường, 1 ngõ hẹp dưới tán cây): cho mắt quen sáng tối và âm thanh vọng trong ngõ.
  enclosure(x, z) { let s = 0; for (let i = 0; i < 12; i++) { const a = i * 0.5236, r = i & 1 ? 3 : 7; s += this.shelter(x + Math.cos(a) * r, z + Math.sin(a) * r); } return s / 12; }
  readBack() {
    if (this.reading) return; this.reading = true; const N = this.hgt.width, x = this.ox, z = this.oz, buf = this.spare || new Uint8Array(N * N * 4); this.spare = null;
    this.r.readRenderTargetPixelsAsync(this.hgt, 0, 0, N, N, buf).then(() => { if (this.cpu) this.spare = this.cpu.d; this.cpu = { d: buf, n: N, x, z }; }).catch(() => { /* mất ngữ cảnh GPU: dùng bản cũ */ }).finally(() => { this.reading = false; });
  }
}

// ----- đoạn GLSL dùng chung (cần varying vWPos, vWN và SKY_GLSL) -----
export const FIELD_GLSL = /* glsl */`
uniform vec4 uFld; uniform vec2 uOcC; uniform sampler2D uLight; uniform sampler2D uOcc; 
vec3 fieldAt(vec2 p) { vec2 q = (p - uFld.xy) * uFld.z; vec2 e = smoothstep(vec2(0.5), vec2(0.42), abs(q)); return texture2D(uLight, q + 0.5).rgb * (4.0 * e.x * e.y); }
vec2 occUV(vec2 p) { vec2 q = (p - uOcC) * uFld.w; return vec2(q.x, -q.y) + 0.5; }
vec4 occAt(vec2 p) { vec2 uv = occUV(p), q = abs(uv - 0.5); return texture2D(uOcc, uv) * step(max(q.x, q.y), 0.49); }
// ánh đèn phố hắt lên bề mặt: xa đèn thì tắt, càng lên cao càng yếu, mặt quay lưng ra phố thì chỉ còn ánh tán xạ
vec3 fieldLight(vec3 p, vec3 n) {
  if (uLit < 0.01) return vec3(0.0);
  vec3 l = fieldAt(p.xz + n.xz * 1.3); float h = max(p.y, 0.0);
  return l * uLit * mix(1.0, 0.16, smoothstep(1.6, 8.0, h)) * exp(-max(h - 8.0, 0.0) * 0.16) * (0.72 + 0.28 * n.y);
}
// che khuất ánh trời: chân tường, ngõ hẹp, gầm mái hiên, dưới tán cây
float fieldAO(vec3 p, vec3 n) {
  vec4 o = occAt(p.xz + n.xz * 0.8); float h = max(p.y, 0.0);
  float a = 1.0 - 0.72 * o.b * exp(-h * 0.16); a *= 1.0 - (0.42 * o.g + 0.5 * o.a) * smoothstep(4.6, 1.5, h);
  return 0.26 + 0.74 * a; // chỗ kín nhất vẫn còn ánh sáng dội qua lại giữa các bức tường; thiếu phần này thì gầm mái hiên đen như mực
}`;

// Lòng sảnh chợ Đồng Xuân: nắng chỉ vào qua ba cửa vòm (dày 1,2 m), ánh trời yếu dần khi xa cửa. Mức Nhẹ không có bản đồ bóng nên phải tính thẳng từ hình cửa;
// các mức khác nhân thêm với bóng đổ thật. Trả về (phần nắng, phần ánh trời); ngoài sảnh là (1, 1).
const n1 = (v) => v.toFixed(3);
const CHO_GLSL = `
uniform vec4 uCho; uniform float uChoDen; uniform float uChoHat;
float choCua(vec2 q) { float a = abs(q.x), g = step(6.9, a), w = mix(3.0, 2.5, g); vec2 e = vec2(mix(a, abs(a - 13.75), g), max(q.y - mix(3.6, 3.4, g), 0.0)); return w - length(e); }
float choHien(vec3 p) { vec2 q = p.xz - uCho.xy; float u = q.x * uCho.z - q.y * uCho.w - ${n1(DX.tam)}, d = ${n1(DX.zf)} - q.x * uCho.w - q.y * uCho.z; return abs(u) > ${n1(DX.hong + 0.05)} || d > ${n1(DX.sau + 0.06)} || p.y > 10.5 ? 1.0 : 1.0 - 0.88 * smoothstep(0.1, 1.0, d); } // đèn rọi mặt tiền không lọt vào lòng sảnh
vec2 choSanh(vec3 p, vec3 n) {
  vec2 q = p.xz - uCho.xy; if (max(abs(q.x), abs(q.y)) > 60.0) return vec2(1.0);
  float u = q.x * uCho.z - q.y * uCho.w - ${n1(DX.tam)}, d = ${n1(DX.zf)} - q.x * uCho.w - q.y * uCho.z, y = p.y - 0.15;
  if (abs(u) > ${n1(DX.hong + 0.05)} || d < 0.01 || d > ${n1(DX.sau + 0.06)} || y > 10.4) return vec2(1.0);
  vec3 L = uSunDir.y > -0.02 ? uSunDir : uMoonDir; float lu = L.x * uCho.z - L.z * uCho.w, ld = L.x * uCho.w + L.z * uCho.z, nang = 0.0;
  if (ld > 0.02) { float t1 = d / ld, t0 = max(d - ${n1(DX.day - 0.04)}, 0.0) / ld; float m = min(choCua(vec2(u + lu * t1, y + L.y * t1)), t0 > 0.0 ? choCua(vec2(u + lu * t0, y + L.y * t0)) : 9.0); nang = smoothstep(-0.02 - 0.012 * t0, 0.03 + 0.012 * t0, m); }
  vec3 N = vec3(n.x * uCho.z - n.z * uCho.w, n.y, n.x * uCho.w + n.z * uCho.z); float f = 0.0;
  for (int i = -1; i < 2; i++) { float k = float(i); vec3 v = vec3(k * 13.75 - u, 2.6 - y, d - 0.4); float r2 = dot(v, v), A = i == 0 ? 30.0 : 24.0; f += A / (1.5 * r2 + A) * (0.55 + 0.45 * dot(N, v) / sqrt(r2 + 0.01)); }
  if (uChoDen > 0.0) { vec3 v = vec3(${n1(DX.den[0])} - u, ${n1(DX.den[1])} - y, d - ${n1(DX.den[2])}); float r2 = dot(v, v); f += uChoDen * 2.6 / (2.0 + r2) * (0.45 + 0.55 * max(dot(N, v) / sqrt(r2 + 0.01), 0.0)); } // đèn treo trên quầy vải: ban ngày, trời mưa cũng thấy
  return vec2(nang, mix(1.0, (0.46 + 1.62 * min(f, 1.3)) * uChoHat, smoothstep(0.0, 1.4, d)));
}
`;
// Gắn hai trường và sương vào một shader Lambert đã có varying vWPos, vWN và đã chèn SKY_GLSL + FIELD_GLSL.
// Nắng rọi mặt phố rồi hắt ngược lên bức tường râm đối diện: đọc trường độ cao về phía mặt trời để biết khoảng đất trước tường có nắng không. Mức Nhẹ bỏ hẳn.
let BOUNCE = true;
const BOUNCE_GLSL = `
uniform sampler2D uHgt;
vec3 groundBounce(vec3 p, vec3 n) {
  if (uSunDir.y < 0.05 || n.y > 0.7) return vec3(0.0);
  float h = max(p.y, 0.0); vec2 q = p.xz + n.xz * (2.0 + 0.3 * min(h, 10.0)), s = uSunDir.xz / max(uSunDir.y, 0.14);
  vec2 a = occUV(q + s * 3.5), b = occUV(q + s * 8.5), e = abs(b - 0.5); if (max(e.x, e.y) > 0.48) return vec3(0.0);
  float lit = smoothstep(5.0, 2.2, texture2D(uHgt, a).r * ${HMAX}.0) * smoothstep(11.0, 7.0, texture2D(uHgt, b).r * ${HMAX}.0);
  return uSunCol * vec3(0.62, 0.56, 0.46) * (uSunDir.y * lit * exp(-h * 0.17) * (0.75 - 0.25 * n.y));
}
`;
export function litFragment(fs) {
  fs = fs.replace('void main() {', `${CHO_GLSL}void main() {`);
  if (BOUNCE) fs = fs.replace('void main() {', `${BOUNCE_GLSL}void main() {`);
  return fs
    .replace('#include <aomap_fragment>', `{ vec3 fN = normalize(vWN); float fao = fieldAO(vWPos, fN); vec2 cho = choSanh(vWPos, fN); reflectedLight.directDiffuse *= cho.x; reflectedLight.indirectDiffuse *= fao * cho.y; reflectedLight.indirectDiffuse += fieldLight(vWPos, fN) * BRDF_Lambert(diffuseColor.rgb) * 3.0 * mix(1.0, fao, 0.35);${BOUNCE ? ' reflectedLight.indirectDiffuse += groundBounce(vWPos, fN) * BRDF_Lambert(diffuseColor.rgb);' : ''}
      reflectedLight.indirectDiffuse += uFlash * vec3(0.7, 0.8, 1.0) * diffuseColor.rgb * (0.4 + 0.6 * max(fN.y, 0.0)); }`)
    .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = applyHaze(gl_FragColor.rgb, vWPos);\n#include <tonemapping_fragment>')
    .replace('#include <fog_fragment>', '');
}

// Vá một vật liệu Lambert/Standard dựng sẵn (người, nón, vật lẻ) để cùng nhận đèn phố, bóng tiếp xúc và sương. then(sh): vá thêm sau đó.
export function litMaterial(mat, then) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, skyU); if (then) then(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wq = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wq = instanceMatrix * wq;
        #endif
        vWPos = (modelMatrix * wq).xyz; vWN = inverseTransformDirection(transformedNormal, viewMatrix); }`);
    sh.fragmentShader = litFragment(sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWPos; varying vec3 vWN;\n${SKY_GLSL}${FIELD_GLSL}`));
  };
  return mat;
}
