// Vẽ thân người trên GPU: một lưới người dùng chung, mỗi vật liệu một lệnh vẽ instancing. Mỗi người có:
//   aAnim (hàng khung A, hàng khung B, trọng số B, góc quay đầu)      hai đoạn hoạt hình trộn ngay trong shader, xoay theo khớp nên giữa chừng tay chân không bị teo
//   aLook (quần, dáng nữ, bạc tóc, bụng)   aWear (màu áo, kiểu áo)    aBuild (ngẩng cúi đầu, cỡ đầu, gù lưng, màu da)
// Quần áo tô theo vùng cơ thể (humans.js ghi sẵn cao độ, dọc tay, dọc chân cho từng đỉnh) nên một lưới mặc được đủ kiểu. Đồ đội, đồ mang: gear.js.
import * as THREE from 'three';
import { bakeClips, NB, BEND } from './pose.js';
import { rigOf, bodyGeometry } from './humans.js';
import { litMaterial } from '../engine/fields.js';

// ----- uốn xương, gù lưng, quay đầu: dùng chung cho thân người và đồ mang trên người -----
export const RIG_GLSL = /* glsl */`
  uniform highp sampler2D uAnimTex; uniform vec3 uRest[${NB}]; uniform vec4 uBend[${NB}];
  vec3 hnRot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
  vec4 hnMul(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
  void hnRow(int b, float r, out vec4 q, out vec3 j) { float f = floor(r), k = r - f; int y = int(f + 0.5); q = texelFetch(uAnimTex, ivec2(b * 2, y), 0); j = texelFetch(uAnimTex, ivec2(b * 2 + 1, y), 0).xyz;
    if (k > 0.01) { vec4 p = texelFetch(uAnimTex, ivec2(b * 2, y + 1), 0); q = mix(q, dot(p, q) < 0.0 ? -p : p, k); j = mix(j, texelFetch(uAnimTex, ivec2(b * 2 + 1, y + 1), 0).xyz, k); } }
  void hnPose(int b, vec4 an, out vec4 q, out vec3 j) { hnRow(b, an.x, q, j); if (an.z > 0.002) { vec4 p; vec3 i; hnRow(b, an.y, p, i); q = mix(normalize(q), normalize(p) * (dot(p, q) < 0.0 ? -1.0 : 1.0), an.z); j = mix(j, i, an.z); } q = normalize(q); }
  // khúc xương b lúc này: xoay q, khớp ở j. an: aAnim, bd: aBuild, wa: khớp thắt lưng (trục gù)
  void hnBone(int b, vec4 an, vec4 bd, vec3 wa, out vec4 q, out vec3 j) { hnPose(b, an, q, j); vec4 B = uBend[b];
    if (bd.z != 0.0 && B.x > 0.0) { float a = bd.z * B.y, c = cos(a), s = sin(a); vec3 d = j - wa; j = wa + vec3(d.x, d.y * c - d.z * s, d.y * s + d.z * c); a = bd.z * B.x * 0.5; q = hnMul(vec4(sin(a), 0.0, 0.0, cos(a)), q); }
    if (B.z > 0.0) { float a = an.w * B.z * 0.5, p = bd.x * B.w * 0.5; q = hnMul(hnMul(vec4(0.0, sin(a), 0.0, cos(a)), vec4(sin(p), 0.0, 0.0, cos(p))), q); } }
  vec3 hnWaist(vec4 an, vec4 bd) { if (bd.z == 0.0) return vec3(0.0); vec4 q; vec3 j; hnPose(1, an, q, j); return j; }`;
const BODY_PARS = /* glsl */`
  attribute vec4 aSkinI; attribute vec4 aSkinW; attribute vec3 aReg; attribute vec4 aAnim; attribute vec4 aLook; attribute vec4 aWear; attribute vec4 aBuild;
  ${RIG_GLSL}
  // vóc dáng: nặn trên dáng gốc trước khi uốn. f: dáng nữ (vai hẹp, eo nhỏ, hông nở, hàm thon, ống quần gọn; âm là vai rộng), b: bụng; quần lửng thì bắp chân thon lại cho đúng chân trần
  vec3 hnBody(vec3 p, vec3 reg) { float h = reg.x, L = reg.z, f = aLook.y, b = aLook.w, fp = max(f, 0.0); float sh = exp(-pow((h - 0.36) / 0.16, 2.0)), wa = exp(-pow((h - 0.12) / 0.11, 2.0)), hi = exp(-pow((h + 0.04) / 0.12, 2.0));
    if (L > 0.0005) { int s = p.x > 0.0 ? 15 : 19; vec3 K = uRest[s], T = uRest[s + 1], U = uRest[s - 1]; vec2 ax = p.y > K.y ? mix(K.xz, U.xz, clamp((p.y - K.y) / (U.y - K.y), 0.0, 1.0)) : mix(T.xz, K.xz, clamp((p.y - T.y) / (K.y - T.y), 0.0, 1.0)); float plen = 1.0 - floor((aLook.x + 0.5) / 16.0) / 15.0, bare = plen < 0.97 ? smoothstep(plen - 0.02, plen + 0.04, L) : 0.0, sl = smoothstep(0.12, 0.4, L) * smoothstep(0.03, 0.08, p.y);
      p.xz = ax + (p.xz - ax) * (1.0 - sl * (bare * mix(0.26, 0.4, smoothstep(0.62, 0.95, L)) + (1.0 - bare) * 0.15 * min(fp, 1.0))); }
    p.x *= 1.0 + f * (-0.13 * sh - 0.1 * wa + 0.07 * hi) + b * 0.12 * wa; p.z *= 1.0 + f * (-0.08 * wa + 0.08 * hi) + b * (0.42 * wa + 0.15 * hi);
    if (f > 0.3 && p.z > 0.0 && reg.y < 0.02) { float x = abs(p.x); p.z += 0.022 * (f - 0.3) * exp(-pow((h - 0.37) / 0.075, 2.0)) * smoothstep(0.01, 0.07, x) * (1.0 - smoothstep(0.1, 0.16, x)); }
    { float j = exp(-pow((p.y - 1.585) / 0.04, 2.0)) * fp; p.x *= 1.0 - 0.1 * j; p.z -= 0.007 * j * step(0.03, p.z); } return p; }
  void hnSkin(vec3 p0, vec3 n0, out vec3 p, out vec3 n) { p = vec3(0.0); n = vec3(0.0); vec3 wa = hnWaist(aAnim, aBuild);
    for (int i = 0; i < 4; i++) { float w = aSkinW[i]; if (w < 0.004) break; int b = int(aSkinI[i] + 0.5); vec4 q; vec3 j; hnBone(b, aAnim, aBuild, wa, q, j); vec3 d = p0 - uRest[b]; if (b == 5) d *= aBuild.y; p += w * (j + hnRot(q, d)); n += w * hnRot(q, n0); } n = normalize(n); }`;

// ----- quần áo -----
const WEAR_GLSL = /* glsl */`
  flat varying vec4 vTint; flat varying vec4 vLook; flat varying vec4 vBuild; varying vec3 vReg; varying vec3 vRest;
  const vec3 PANT[8] = vec3[8](vec3(0.09, 0.13, 0.22), vec3(0.03, 0.03, 0.035), vec3(0.2, 0.16, 0.11), vec3(0.22, 0.23, 0.24), vec3(0.05, 0.07, 0.12), vec3(0.42, 0.4, 0.36), vec3(0.24, 0.07, 0.12), vec3(0.08, 0.14, 0.1));
  float hnH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec3 hnTone() { float t = vBuild.w; return t < 0.0 ? vec3(1.0) : t > 1.5 ? vec3(1.16, 1.14, 1.16) : mix(vec3(1.12, 1.08, 1.05), vec3(0.74, 0.63, 0.54), t); }
  // hoa văn vải: 1 kẻ ngang, 2 kẻ dọc (pyjama), 3 hoa (đồ bộ), 4 ca rô
  vec3 hnCloth(vec3 c, float pat, vec3 p) {
    if (pat == 1.0) return mix(c, vec3(0.62), step(0.52, fract(p.y * 13.0)) * 0.8);
    if (pat == 2.0) return mix(c, vec3(0.5), smoothstep(0.62, 0.7, fract(p.x * 34.0)) * 0.55);
    if (pat == 3.0) { vec2 q = vec2(p.x + p.z * 0.7, p.y) * 17.0, i = floor(q); vec2 f = fract(q) - 0.5 - (vec2(hnH(i), hnH(i + 7.3)) - 0.5) * 0.5; float r = length(f), a = atan(f.y, f.x); float pet = step(r, 0.2 + 0.07 * cos(a * 5.0)); vec3 fl = hnH(i + 2.1) < 0.5 ? vec3(0.62, 0.55, 0.42) : c * 0.35 + vec3(0.3, 0.1, 0.12); return mix(mix(c, fl, pet * 0.8), vec3(0.5, 0.38, 0.06), step(r, 0.06) * pet); }
    if (pat == 4.0) { vec2 s = step(0.6, fract(vec2(p.x + p.z, p.y) * 15.0)); return c * (1.0 - 0.38 * s.x) * (1.0 - 0.38 * s.y); }
    return c; }`;
const WEAR_BODY = /* glsl */`{
  vec3 c0 = diffuseColor.rgb; float lum = dot(c0, vec3(0.3, 0.59, 0.11)), mx = max(c0.r, max(c0.g, c0.b)), mn = min(c0.r, min(c0.g, c0.b)), h = vReg.x, arm = vReg.y, leg = vReg.z;
  float code = floor(vTint.a + 0.5), pat = mod(code, 16.0), slv = mod(floor(code / 16.0), 16.0) / 10.0, shoe = mod(floor(code / 256.0), 8.0), pk = floor(vLook.x + 0.5), pi = mod(pk, 16.0), plen = 1.0 - floor(pk / 16.0) / 15.0;
  vec3 tone = hnTone(), skin = vec3(0.6, 0.39, 0.28) * tone; float bare = smoothstep(0.03, 0.07, c0.r - c0.b);
  float dark = (1.0 - smoothstep(0.035, 0.075, lum)) * (1.0 - smoothstep(0.02, 0.05, mx - mn)); vec3 rp = vRest; float ong = smoothstep(0.004, 0.018, c0.b - c0.r); // ong: vải bò của ống quần trong ảnh gốc
  if (code > 0.5 && arm < 0.02 && rp.z > 0.0 && h > 0.2) { float k = smoothstep(0.2, 0.25, h) * (1.0 - smoothstep(0.58, 0.62, h)) * (1.0 - smoothstep(0.13, 0.16, abs(rp.x))); lum = mix(lum, 0.024, k); dark = max(dark, step(0.5, k)); } // hình in trên ngực áo gốc: là phẳng
if ((leg > 0.0005 || (h < -0.02 && arm < 0.02)) && !(h > -0.15 && leg < 0.13 && dark > 0.5)) { // quần, ống chân, giày
    vec3 pc = pi > 7.5 ? hnCloth(vTint.rgb * 0.8, pat == 2.0 || pat == 3.0 ? pat : 0.0, vRest) : PANT[int(pi)]; float k = leg;
    if (k > 1.12 || h < -0.9) { // bàn chân
      float y = vRest.y, z = vRest.z; if (shoe == 1.0) { float st = step(abs(z - 0.075 - y * 0.35), 0.014) + step(y, 0.016); diffuseColor.rgb = st > 0.5 ? vec3(0.05, 0.035, 0.03) : skin * (0.75 + lum); } else if (shoe == 2.0) diffuseColor.rgb = y < 0.022 ? vec3(0.6) : vec3(0.5, 0.5, 0.49) * (0.7 + lum); else if (shoe == 3.0) diffuseColor.rgb = vec3(0.016, 0.013, 0.012) + lum * 0.05; else if (shoe == 4.0) diffuseColor.rgb = step(abs(z - 0.09), 0.035) + step(y, 0.022) > 0.5 ? vec3(0.62, 0.58, 0.42) : skin * (0.75 + lum); else if (shoe == 5.0) diffuseColor.rgb = vec3(0.02, 0.05, 0.035) + lum * 0.1; if (plen > 0.97 && y > 0.02) diffuseColor.rgb = mix(diffuseColor.rgb, pc * (0.35 + lum * 7.0), ong); }
    else if (k > plen && plen < 0.97) diffuseColor.rgb = skin * (0.86 + 0.14 * smoothstep(plen, plen + 0.05, k)); // quần lửng, quần đùi
    else diffuseColor.rgb = mix(c0, pc * (0.35 + lum * 7.0), 0.92); }
  else { // áo và tay
    float sleeve = dark; vec3 s = vTint.rgb; float sh = 0.3 + min(lum, 0.11) * 9.0; vec3 p = vRest;
    if (pat == 5.0) { bool v = arm < 0.12; s = v ? vec3(0.95, 0.27, 0.02) : s; if (v && (abs(h - 0.2) < 0.022 || abs(h - 0.32) < 0.022 || (h > 0.32 && abs(abs(p.x) - 0.11) < 0.018))) { s = vec3(0.72, 0.74, 0.72); sh = max(sh, 0.8); } }
    else if (pat == 6.0) { if (p.z > 0.0 && abs(p.x) < 0.012) s *= 0.72; if (p.z > 0.0 && p.x > 0.05 && p.x < 0.13 && abs(h - 0.4) < 0.004) s *= 0.7; if (h > 0.63 && abs(p.x) < 0.082 && arm < 0.02) s = mix(s, vec3(0.72), 0.35); }
    else if (pat == 7.0) { float w = 0.03 + 0.1 * smoothstep(0.1, 0.62, h); if (p.z > 0.0 && abs(p.x) < w && arm < 0.02) s = 0.08 + 0.55 * vec3(hnH(vTint.rg), hnH(vTint.gb + 1.7), hnH(vTint.br + 3.1)) * hnH(vTint.rb) + 0.3 * step(0.45, hnH(vTint.gr)); else if (p.z > 0.0 && abs(p.x) < w + 0.014 && arm < 0.02) s *= 0.55; }
    else if (pat == 8.0) { s = arm > 0.03 || h > 0.5 ? vTint.rgb : vec3(0.74, 0.75, 0.76); if (arm > 0.03 && abs(p.z + 0.03) < 0.02) s = vec3(0.74); }
    else s = hnCloth(s, pat, p);
    if (pat == 6.0 || pat == 8.0) sh *= 1.4; vec3 fab = s * sh; bool tank = pat == 9.0 && arm > 0.03; vec3 sk = mix(c0, max(c0, vec3(0.42, 0.27, 0.19)), step(0.3, arm)) * tone; // hình xăm ở cẳng tay của mô hình gốc: xoá
    vec3 w0 = tank ? skin * 0.92 : fab; float cov = tank ? 0.0 : step(arm, slv) * step(0.02, arm) * step(arm, 1.02);
    diffuseColor.rgb = mix(sk, w0, max(sleeve * step(-0.16, h), 0.0)); if (cov > 0.5 && sleeve < 0.99) diffuseColor.rgb = mix(diffuseColor.rgb, s * (0.38 + 0.4 * lum) * (pat == 6.0 || pat == 8.0 ? 1.4 : 1.0), bare); if (cov > 0.5 && arm > slv - 0.04 && slv > 0.6) diffuseColor.rgb *= 0.8; } }`;
const WEAR_HEAD = /* glsl */`{ vec3 c0 = diffuseColor.rgb; float l0 = dot(c0, vec3(0.33)), dark = (1.0 - smoothstep(0.03, 0.09, l0)) * step(0.72, vReg.x); vec3 p = vRest; float fem = clamp(vLook.y, 0.0, 1.0);
  if (vTint.a > 2047.0 && vMapUv.x > 0.52 && vMapUv.y < 0.36 && l0 < 0.05) discard; // cắt đuôi tóc buộc
  dark *= 1.0 - step(0.075, p.z) * step(p.y, 1.735); float front = step(0.05, p.z); diffuseColor.rgb = mix(c0, vLook.z >= 0.0 ? vec3(0.3, 0.29, 0.27) : vec3(0.42, 0.26, 0.1) * (0.7 + 6.0 * l0), abs(vLook.z) * dark);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(1.05, 1.0, 1.0), fem) * mix(hnTone(), vec3(1.0), dark);
  float lip = front * (1.0 - smoothstep(0.007, 0.011, abs(p.y - LIPY))) * (1.0 - smoothstep(0.018, 0.024, abs(p.x))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.13, 0.13), lip * fem * 0.45); }`;
const WEAR_HAIR = '{ if (vTint.a > 2047.0 && vRest.z < -0.098 && vRest.y < 1.604) discard; float l1 = dot(diffuseColor.rgb, vec3(0.33)); diffuseColor.rgb = mix(diffuseColor.rgb, vLook.z >= 0.0 ? vec3(0.36, 0.35, 0.33) * (0.5 + 3.0 * l1) : vec3(0.42, 0.26, 0.1) * (0.7 + 6.0 * l1), abs(vLook.z) * (1.0 - smoothstep(0.05, 0.12, l1))); }';

export class Bodies {
  // near: lớp thân gần; có nó thì đây là lớp người ở xa, lưới thưa, dùng chung hoạt hình và ảnh của lớp gần
  constructor(scene, lodGltf, jogGltf, cap, shadow, near = null) {
    this.cap = cap; const rig = this.rig = near ? near.rig : rigOf(lodGltf, jogGltf), bk = this.bake = near ? near.bake : bakeClips(rig); this.n = 0; this.uni = near && near.uni;
    if (!near) { const tex = new THREE.DataTexture(bk.data, NB * 2, bk.rows, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    this.uni = { uAnimTex: { value: tex }, uRest: { value: rig.rest }, uBend: { value: BEND.map((v) => new THREE.Vector4(...v)) } }; }
    const attr = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.anim = attr(); this.look = attr(); this.wear = attr(); this.build = attr(); this.meshes = []; this.geos = bodyGeometry(lodGltf, rig); if (near) for (const g of this.geos) g.map = near.geos.find((o) => o.name === g.name).map; let first = null;
    for (const g of this.geos) {
      const mat = new THREE.MeshLambertMaterial({ map: g.map, alphaTest: g.name === 'hair' ? 0.4 : 0 }), code = g.name === 'body' ? WEAR_BODY : g.name === 'head' ? WEAR_HEAD : WEAR_HAIR;
      mat.customProgramCacheKey = () => `nguoi-${g.name}`; // three nhận mặt shader bằng chữ của hàm sửa, mà ba vật liệu ở đây chung một hàm: không đặt khoá riêng thì mặt và tóc bị tô bằng shader của áo
      litMaterial(mat, (sh) => {
        Object.assign(sh.uniforms, this.uni);
        sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${BODY_PARS}\nflat varying vec4 vTint; flat varying vec4 vLook; flat varying vec4 vBuild; varying vec3 vReg; varying vec3 vRest;`)
          .replace('#include <beginnormal_vertex>', 'vec3 hnP, objectNormal; hnSkin(hnBody(position, aReg), normal, hnP, objectNormal);')
          .replace('#include <begin_vertex>', 'vec3 transformed = hnP; vTint = aWear; vLook = aLook; vBuild = aBuild; vReg = aReg; vRest = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${WEAR_GLSL}`).replace('#include <map_fragment>', `#include <map_fragment>\n${code.replace('LIPY', '1.612')}`);
      });
      const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.customProgramCacheKey = () => 'nguoi-bong';
      depth.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, this.uni); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${BODY_PARS}`).replace('#include <begin_vertex>', 'vec3 transformed, hnN; hnSkin(hnBody(position, aReg), normal, transformed, hnN);'); };
      for (const [k, a] of [['aAnim', this.anim], ['aLook', this.look], ['aWear', this.wear], ['aBuild', this.build]]) g.geo.setAttribute(k, a);
      const m = new THREE.InstancedMesh(g.geo, mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = shadow && !(near && g.name === 'hair'); m.customDepthMaterial = depth;
      if (first) m.instanceMatrix = first.instanceMatrix; else { first = m; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } scene.add(m); this.meshes.push(m);
    }
    this.M = first.instanceMatrix.array;
  }
  begin() { this.n = 0; }
  // thêm một người vào khung này: chỗ đứng, hai hàng khung hình, góc đầu; w: bộ dáng và quần áo { pants, fem, grey, belly, tint, code, head, hunch, tone }
  put(x, y, z, yaw, s, rowA, rowB, k, hy, hp, w) {
    const n = this.n++, M = this.M, o = n * 16, i = n * 4, c = Math.cos(yaw) * s, d = Math.sin(yaw) * s, A = this.anim.array, L = this.look.array, W = this.wear.array, D = this.build.array;
    M[o] = c; M[o + 1] = 0; M[o + 2] = -d; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = s; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = d; M[o + 9] = 0; M[o + 10] = c; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1;
    A[i] = rowA; A[i + 1] = rowB; A[i + 2] = k; A[i + 3] = hy; L[i] = w.pants; L[i + 1] = w.fem; L[i + 2] = w.grey; L[i + 3] = w.belly; W[i] = w.tint[0]; W[i + 1] = w.tint[1]; W[i + 2] = w.tint[2]; W[i + 3] = w.code || 0; D[i] = hp; D[i + 1] = w.head || 1; D[i + 2] = w.hunch || 0; D[i + 3] = w.tone ?? -1; return n;
  }
  end() { const n = this.n; for (const m of this.meshes) m.count = n; for (const a of [this.meshes[0].instanceMatrix, this.anim, this.look, this.wear, this.build]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = n > 0; } }
  // hàng khung hình của đoạn name ở pha t (0..1)
  row(name, t) { const r = this.bake.ranges[name] || this.bake.ranges.stand; return r[0] + Math.min(0.9999, Math.max(0, t)) * r[1]; }
}
