// Bốn mùa Hà Nội. Cả thành phố dùng chung một con số: tháng (0 = đầu tháng Một, 9.5 = giữa tháng Mười), cộng thứ trong tuần.
// Lớp này chỉ đổi con số đó thành: màu lá, độ dày tán và hoa của từng loài cây, lá rụng trên không và trên đường, giờ mặt trời mọc lặn,
// độ nồm. Cây, mặt đất, trời, thời tiết, người mặc áo tự đọc. Hình cây không phải dựng lại khi sang mùa: shader tự thu thẻ lá, đổi màu.
import * as THREE from 'three';
import { clamp, lerp } from '../core/util.js';
import { skyU, SKY_GLSL } from './sky.js';
import { FIELD_GLSL, HMAX } from './fields.js';
import { SPECIES as SP } from '../models/species.js';

// Mã loài ghi vào kênh alpha của màu đỉnh (models/species.js). Cộng 16: phần lõi tối trong tán.

const N = 11;
// Bảng mùa của từng loài, mỗi hàng 12 tháng. leaf: tán dày bao nhiêu (0 trụi, 1 đầy); turn: bao nhiêu lá đổi màu; to: màu lá lúc đổi;
// young: độ lá non (xanh nõn); bloom: hoa. Nguồn và độ chắc của từng dòng: docs/19, mục Bốn mùa.
//        T1   T2   T3   T4   T5   T6   T7   T8   T9   T10  T11  T12
const T = {
  sau:      { leaf: [1, 1, 0.8, 0.65, 0.95, 1, 1, 1, 1, 1, 1, 1], turn: [0, 0.05, 0.5, 0.8, 0.1, 0, 0, 0.05, 0.08, 0.08, 0.05, 0], to: [0.42, 0.27, 0.03], young: [0, 0, 0.1, 0.45, 0.45, 0.1, 0, 0, 0, 0, 0, 0] },
  bang:     { leaf: [0.75, 0.45, 0.45, 0.95, 1, 1, 1, 1, 1, 1, 0.95, 0.9], turn: [1, 1, 0.3, 0, 0, 0, 0, 0, 0, 0.1, 0.35, 0.8], to: [0.36, 0.06, 0.02], young: [0, 0, 0.7, 0.8, 0.2, 0, 0, 0, 0, 0, 0, 0] },
  banglang: { leaf: [0.35, 0.3, 0.65, 1, 1, 1, 1, 1, 1, 0.95, 0.85, 0.6], turn: [0.9, 0.7, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.4, 0.8], to: [0.3, 0.09, 0.03], young: [0, 0.2, 0.8, 0.5, 0.1, 0, 0, 0, 0, 0, 0, 0], bloom: [0, 0, 0, 0, 0.8, 1, 0.3, 0, 0, 0, 0, 0], bc: [0.33, 0.13, 0.42] },
  phuong:   { leaf: [0.5, 0.35, 0.4, 0.75, 1, 1, 1, 1, 1, 1, 0.9, 0.7], turn: [0.5, 0.6, 0.1, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.35], to: [0.34, 0.27, 0.05], young: [0, 0, 0.4, 0.8, 0.3, 0, 0, 0, 0, 0, 0, 0], bloom: [0, 0, 0, 0, 0.55, 1, 0.35, 0, 0, 0, 0, 0], bc: [0.6, 0.05, 0.015] },
  xacu:     { leaf: [1, 0.9, 0.7, 0.9, 1, 1, 1, 1, 1, 1, 1, 1], turn: [0, 0.25, 0.6, 0.1, 0, 0, 0, 0, 0, 0, 0, 0], to: [0.36, 0.26, 0.05], young: [0, 0, 0.3, 0.6, 0.2, 0, 0, 0, 0, 0, 0, 0] },
  lieu:     { leaf: [0.6, 0.75, 1, 1, 1, 1, 1, 1, 1, 1, 0.9, 0.7], turn: [0.6, 0.1, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.25, 0.5], to: [0.36, 0.3, 0.06], young: [0, 0.8, 0.9, 0.3, 0, 0, 0, 0, 0, 0, 0, 0] },
  hoasua:   { leaf: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], turn: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], to: [0.3, 0.3, 0.05], young: [0, 0, 0.3, 0.3, 0, 0, 0, 0, 0, 0, 0, 0], bloom: [0, 0, 0, 0, 0, 0, 0, 0, 0.3, 1, 0.65, 0.1], bc: [0.5, 0.54, 0.33] },
  sua:      { leaf: [0.7, 0.35, 0.5, 0.95, 1, 1, 1, 1, 1, 1, 1, 0.9], turn: [0.3, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1], to: [0.34, 0.3, 0.06], young: [0, 0.3, 0.9, 0.7, 0.1, 0, 0, 0, 0, 0, 0, 0], bloom: [0, 0.1, 1, 0.05, 0, 0, 0, 0, 0, 0, 0, 0], bc: [0.72, 0.72, 0.64], cover: 0.95 }, // cover: lúc rộ, hoa phủ kín cả tán
  ban:      { leaf: [0.7, 0.3, 0.45, 0.9, 1, 1, 1, 1, 1, 1, 0.95, 0.85], turn: [0.3, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.2], to: [0.32, 0.26, 0.05], young: [0, 0, 0.5, 0.7, 0.1, 0, 0, 0, 0, 0, 0, 0], bloom: [0, 0.35, 1, 0.15, 0, 0, 0, 0, 0, 0, 0, 0], bc: [0.62, 0.36, 0.6], cover: 0.5 },
  locvung:  { leaf: [1, 0.95, 0.6, 0.85, 1, 1, 1, 1, 1, 1, 1, 1], turn: [0, 0.25, 0.95, 0.2, 0, 0, 0, 0, 0, 0, 0, 0], to: [0.48, 0.24, 0.03], young: [0, 0, 0.1, 0.8, 0.2, 0, 0, 0, 0, 0, 0, 0], bloom: [0, 0, 0, 0, 0, 0.4, 0.4, 0, 0, 0.5, 0.5, 0.2], bc: [0.55, 0.05, 0.05] },
};
// lá rụng, cánh hoa rụng cả thành phố: [lượng], màu chính, màu phụ theo tháng
const LITTER = [0.32, 0.36, 0.7, 0.95, 0.26, 0.24, 0.14, 0.05, 0.1, 0.4, 0.34, 0.34];
const LCOL = [[0.3, 0.09, 0.03], [0.34, 0.16, 0.03], [0.46, 0.3, 0.05], [0.5, 0.33, 0.05], [0.32, 0.25, 0.06], [0.3, 0.24, 0.06], [0.28, 0.23, 0.06], [0.2, 0.2, 0.05], [0.24, 0.2, 0.05], [0.33, 0.27, 0.07], [0.33, 0.24, 0.06], [0.32, 0.12, 0.03]];
const LCOL2 = [[0.24, 0.15, 0.05], [0.42, 0.26, 0.04], [0.36, 0.18, 0.04], [0.5, 0.36, 0.07], [0.27, 0.14, 0.33], [0.42, 0.08, 0.05], [0.3, 0.12, 0.08], [0.24, 0.2, 0.05], [0.3, 0.2, 0.05], [0.46, 0.46, 0.3], [0.42, 0.4, 0.25], [0.26, 0.17, 0.05]];
// ngày mùng 1 Tết (dương lịch) theo lịch Việt Nam, để chế độ ngày thật biết còn mấy hôm nữa là Tết
const TET = { 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-02', 2031: '01-23', 2032: '02-11', 2033: '01-31', 2034: '02-19', 2035: '02-08', 2036: '01-28', 2037: '02-15', 2038: '02-04', 2039: '01-24', 2040: '02-12' };
const NOM = [0, 0.6, 1, 0.35, 0, 0, 0, 0, 0, 0, 0, 0];   // nồm: hơi ẩm đọng trên nền, tường
const COLD = [1, 0.85, 0.45, 0.1, 0, 0, 0, 0, 0, 0.05, 0.4, 0.85]; // áo ấm ngoài phố
export const SEASONS = { xuan: 2.85, ha: 5.5, thu: 9.6, dong: 0.85 }; // tháng tiêu biểu khi chọn thẳng một mùa
export const seasonOf = (m) => (m >= 1.05 && m < 4 ? 'xuan' : m >= 4 && m < 8 ? 'ha' : m >= 8 && m < 11 ? 'thu' : 'dong');

// lấy giá trị giữa hai tháng: số đặt ở giữa mỗi tháng, nối vòng tháng Mười hai với tháng Một
export const at = (row, m) => { const t = (((m - 0.5) % 12) + 12) % 12, i = Math.floor(t), f = t - i, a = row[i], b = row[(i + 1) % 12]; return Array.isArray(a) ? a.map((v, k) => lerp(v, b[k], f)) : lerp(a, b, f); };

Object.assign(skyU, {
  uSpC: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, // màu lá khi đổi, độ đổi
  uSpD: { value: Array.from({ length: N }, () => new THREE.Vector4(1, 0, 0, 0)) }, // độ dày tán, hoa, lá non
  uSpB: { value: Array.from({ length: N }, () => new THREE.Vector3()) }, // màu hoa (cho bản xa)
  uLitA: { value: new THREE.Vector4() }, uLitB: { value: new THREE.Vector3() }, uNom: { value: 0 }, uPetal: { value: new THREE.Vector4(-816, -1264, 62, 0) }, // đoạn Phan Đình Phùng có hàng sưa: tháng Ba cánh trắng phủ mặt đường
});

// Đoạn vertex shader cho mọi lưới có lá: đọc mã loài, đổi màu, thu thẻ lá đã rụng về một điểm (không còn vẽ gì).
export const LEAF_PARS = `uniform vec4 uSpC[${N}]; uniform vec4 uSpD[${N}]; uniform vec3 uSpB[${N}];`;
// leaf: lưới thẻ lá (aFx.x: số ngẫu nhiên của thẻ, aFx.w: thẻ hoa); nếu không là lõi tán, tán bản xa trong lưới đồ vật
export const leafColor = (leaf) => `
  { int sp = int(color.a * 31.0 + 0.5); if (sp > 0 && aFx.y > 0.0) { bool core = sp > 15; if (core) sp -= 16; if (sp < ${N}) {
    vec4 C = uSpC[sp], D = uSpD[sp]; float l0 = dot(vColor.rgb, vec3(0.3, 0.6, 0.1));
    ${leaf ? 'float rnd = fract(aFx.x * 13.7); if (aFx.w < 0.5) {' : 'float rnd = fract(sin(dot(floor(position * 1.7), vec3(12.9, 78.2, 37.7))) * 43758.5);'}
      D.z *= 1.0 - D.w * 0.8; float k = clamp(C.a * 1.7 - rnd * 0.7, 0.0, 1.0); vColor.rgb = mix(vColor.rgb, C.rgb * (l0 / 0.13), k * 0.92);
      vColor.rgb = mix(vColor.rgb, vec3(0.25, 0.37, 0.06) * (l0 / 0.13), D.z * (0.35 + 0.45 * rnd));
    ${leaf ? 'vColor.rgb = mix(vColor.rgb, uSpB[sp] * (0.5 + l0 * 3.0), step(fract(aFx.x * 29.3), D.w) * 0.94); }' : 'if (!core) { vColor.rgb = mix(vColor.rgb, uSpB[sp] * (0.35 + l0 * 5.0), step(rnd, D.y * 0.62) * 0.85); vColor.rgb = mix(vec3(0.075, 0.062, 0.045), vColor.rgb, smoothstep(0.12, 0.6, D.x)); }'}
  } } }`;
export const leafShrink = (leaf) => `
  { int sp = int(color.a * 31.0 + 0.5); if (sp > 0 && aFx.y > 0.0) { bool core = sp > 15; if (core) sp -= 16; if (sp < ${N}) { ${leaf ? 'if ((aFx.w < 0.5 ? uSpD[sp].x : uSpD[sp].y) < aFx.x * 0.98 + 0.01) transformed = vec3(0.0, -30.0, 0.0);' : 'if (core && uSpD[sp].x < 0.72) transformed = vec3(0.0, -30.0, 0.0);'} } } }`;

// Lá và cánh hoa vương trên mặt đất dưới tán cây (dùng trong shader mặt đất, sau khi có gocc = occAt)
export const LITTER_GLSL = /* glsl */`
uniform vec4 uLitA; uniform vec3 uLitB; uniform float uNom; uniform vec4 uPetal;
vec3 litter(vec3 col, vec3 p, float tree, float n, float wear, float d) {
  float amt = uLitA.a * smoothstep(0.12, 0.62, tree) * (0.35 + 1.1 * smoothstep(0.3, 0.75, n)) * wear, pet = uPetal.w * smoothstep(1.0, 0.7, length(p.xz - uPetal.xy) / uPetal.z); amt = max(amt, pet * (0.45 + 0.75 * smoothstep(0.02, 0.4, tree)) * (0.6 + 0.6 * n)); if (amt < 0.01) return col;
  float near = smoothstep(34.0, 14.0, d); vec3 avg = mix(mix(uLitA.rgb, uLitB, 0.4) * 0.85, vec3(0.66, 0.66, 0.6), pet); col = mix(col, avg, clamp(amt * 0.42, 0.0, 0.6) * (1.0 - near));
  if (near > 0.0) for (int k = 0; k < 2; k++) { vec2 q = p.xz * (k == 0 ? 6.1 : 8.3) * (pet > 0.02 ? 1.9 : 1.0) + float(k) * 3.7, id = floor(q); float h = hash12(id + float(k) * 19.0); if (h > amt * 0.8) continue;
    float a = h * 91.0, s = sin(a), c = cos(a), h2 = fract(h * 57.3); vec2 f = fract(q) - 0.5 - (vec2(h2, fract(h * 23.1)) - 0.5) * 0.4; f = mat2(c, -s, s, c) * f; f.y += f.x * f.x * 0.8;
    float e = length(f * vec2(2.5, 5.2 - 2.0 * h2)); vec3 lc = mix(uLitA.rgb, uLitB, step(0.55, fract(h * 131.0))) * (0.65 + 0.7 * h2); lc = mix(lc, vec3(0.74, 0.74, 0.67), step(h2, pet * 1.4)); col = mix(col, lc, smoothstep(1.0, 0.8, e) * near); }
  return col; }
`;

export class Season {
  constructor(scene, sky, quality) {
    this.sky = sky; this.month = 9.55; this.dow = 4; this.day = 0; // sáng thứ Sáu: tối nay phố đi bộ mở
    this.build(scene, quality); this.lastH = sky.hours; this.onDay = null; this.set(this.month);
  }
  get name() { return seasonOf(this.month); }
  set(m) {
    m = ((m % 12) + 12) % 12; this.month = m; this.tet = null; const U = skyU;
    for (const k in SP) { const i = SP[k], t = T[k]; const c = t.to; U.uSpC.value[i].set(c[0], c[1], c[2], at(t.turn, m)); U.uSpD.value[i].set(at(t.leaf, m), t.bloom ? at(t.bloom, m) : 0, at(t.young, m), t.cover ? at(t.bloom, m) * t.cover : 0); if (t.bc) U.uSpB.value[i].set(...t.bc); }
    const a = at(LCOL, m), b = at(LCOL2, m); U.uLitA.value.set(a[0], a[1], a[2], at(LITTER, m)); U.uLitB.value.set(...b); U.uPetal.value.w = at(T.sua.bloom, m);
    this.nom = U.uNom.value = at(NOM, m); this.cold = at(COLD, m); this.hoasua = at(T.hoasua.bloom, m);
    // giờ mọc, giờ lặn và độ cao mặt trời ở vĩ độ 21,03 (tính theo xích vĩ, không phải số đoán)
    const doy = (m / 12) * 365, dec = 23.44 * Math.sin((2 * Math.PI * (doy - 80)) / 365), R = Math.PI / 180, half = Math.acos(-Math.tan(21.03 * R) * Math.tan(dec * R)) / R / 15;
    const B = (2 * Math.PI * (doy - 81)) / 364, eot = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60, noon = 12 - (105.8522 - 105) / 15 - eot;
    this.sky.rise = noon - half - 0.06; this.sky.setAt = noon + half + 0.06; this.sky.top = Math.min(82, 90 - Math.abs(21.03 - dec)); this.sky.apply();
  }
  // bốn mốc "đổi giờ" theo mặt trời của mùa: sớm mai, trưa, chiều vàng, phố đêm
  times() { return [this.sky.rise + 0.45, 12, this.sky.setAt - 1.05, Math.max(20.2, this.sky.setAt + 1.9)]; }

  nextDay() { this.dow = (this.dow + 1) % 7; this.day++; if (this.tet !== null) this.tet--; if (this.onDay) this.onDay(); }
  // tua tới giờ h sắp tới (đã qua thì là ngày mai)
  advanceTo(h) { if (h <= this.sky.hours) this.nextDay(); this.sky.setHours(h); this.lastH = this.sky.hours; }
  // đặt đúng ngày thật ở Hà Nội (chế độ “Hà Nội lúc này”)
  setDate(d) { this.dow = (d.getUTCDay() + 6) % 7; this.set(d.getUTCMonth() + (d.getUTCDate() - 1) / 30.5); const y = d.getUTCFullYear(), t = TET[y]; this.tet = t ? Math.round((Date.parse(`${y}-${t}T00:00:00Z`) - Date.UTC(y, d.getUTCMonth(), d.getUTCDate())) / 864e5) : null; this.lastH = this.sky.hours; } // tet: còn mấy ngày tới mùng 1 (âm là đã qua)

  update(dt) {
    const h = this.sky.hours; if (h < this.lastH - 20) this.nextDay(); this.lastH = h;
    const g = skyU.uWind.value.z; this.fall.visible = skyU.uLitA.value.w > 0.06; this.fall.geometry.instanceCount = Math.ceil(this.max * clamp(skyU.uLitA.value.w * (0.35 + g * 0.9), 0.05, 1)); void dt;
  }
  // lá đang rơi: mỗi chiếc là một thẻ nhỏ chao nghiêng trong khối hộp quanh mắt nhìn, chỉ hiện ở nơi trên đầu có tán cây
  build(scene, q) {
    const n = this.max = q.name === 'high' ? 420 : q.name === 'medium' ? 240 : 90, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 0, 0, 0.42, 1, 0, 0, 0, 0, -0.42]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random(); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(s, 4));
    this.fall = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aSeed; varying vec3 vC; uniform sampler2D uHgt; uniform vec4 uLitA; uniform vec3 uLitB; ${SKY_GLSL}${FIELD_GLSL}
        void main(){ vec3 box = vec3(34.0, 13.0, 34.0); float w = uWind.z, sp = 0.55 + aSeed.w * 0.5; vec3 p = aSeed.xyz * box + vec3(uWind.x * w * 1.4, -sp, uWind.y * w * 1.4) * uTime; p = cameraPosition + mod(p - cameraPosition, box) - vec3(17.0, 3.0, 17.0);
          float t = uTime * (1.2 + aSeed.x) + aSeed.y * 40.0; p.xz += vec2(sin(t), cos(t * 0.8)) * 0.35;
          vec2 uv = occUV(p.xz), e = abs(uv - 0.5); vec4 h = texture2D(uHgt, uv); float top = h.r * ${HMAX}.0; float vis = step(max(e.x, e.y), 0.49) * step(0.5, h.g) * step(p.y, top - 0.6) * step(0.12, p.y) * step(1.0, length(p - cameraPosition));
          float a = t * 1.3, b = sin(t * 1.7) * 1.1, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b); vec3 q = position * (0.045 + 0.035 * aSeed.z); q = vec3(q.x * cb - q.y * sb, q.x * sb + q.y * cb, q.z); q = vec3(q.x * ca - q.z * sa, q.y, q.x * sa + q.z * ca);
          vec3 c = aSeed.w < 0.6 ? uLitA.rgb : uLitB; vC = c * (uGroundCol * 1.5 + uSunCol * 0.10 + fieldAt(p.xz) * uLit * exp(-max(p.y - 2.0, 0.0) * 0.28)) * (0.8 + 0.4 * aSeed.z);
          gl_Position = vis > 0.5 ? projectionMatrix * viewMatrix * vec4(p + q, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.fall.frustumCulled = false; scene.add(this.fall);
  }
}
