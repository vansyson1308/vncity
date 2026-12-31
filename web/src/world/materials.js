// Vật liệu dùng chung: mặt đất (texture mảng), đồ vật (màu đỉnh + bảng chữ biển hiệu), mặt nước.
import * as THREE from 'three';
import { SKY_GLSL, skyU } from '../engine/sky.js';
import { FIELD_GLSL, HMAX, litFragment } from '../engine/fields.js';
import { arrayTexture, groundTextures, GROUND_SCALE, noiseTexture, waterNormals, leafTexture } from './textures.js';
import { facadeTexture, facadeMaterial } from './facades.js';
import { DETAIL_GLSL } from './detail.js';
import { GUONG_GLSL, N_BONG } from './landmarks/guong.js';
import { pavingGLSL, PAVE_VS } from './paving.js';
import { WETNESS_GLSL } from '../engine/puddles.js';
import { LEAF_PARS, LITTER_GLSL, leafColor, leafShrink } from '../engine/season.js';

// Nước trên mặt đường. wetness trả về (độ ướt, vũng nước); wetSheen là lớp phản chiếu; rainRings là vòng nước do giọt mưa.
const WET_GLSL = /* glsl */`${LITTER_GLSL}
vec2 rainRings(vec2 p, float t) { vec2 s = vec2(0.0);
  for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 4.6 : 7.3) + float(k) * 7.7, id = floor(q), f = fract(q) - 0.5; float h = hash12(id + float(k) * 31.0), ph = fract(t * (1.1 + h * 0.6) + h * 9.0);
    vec2 c = (vec2(h, fract(h * 17.3)) - 0.5) * 0.5; vec2 d = f - c; float r = length(d), w = r - ph * 0.42; s += d / max(r, 0.02) * sin(w * 46.0) * exp(-w * w * 320.0) * (1.0 - ph) * 0.3; }
  return s; }
${WETNESS_GLSL}
vec3 wetSheen(vec3 col, vec3 p, float wet, float pud, sampler2D nz) {
  vec3 dv = p - cameraPosition; float d = length(dv); vec3 V = dv / d;
  vec2 sl = (texture2D(nz, p.xz * 1.9).rg - 0.5) * 0.16 * (1.0 - pud) ; sl += (texture2D(nz, p.xz * 0.35 + uTime * uWind.xy * 0.05).rg - 0.5) * 0.02 * pud;
  if (d < 45.0) sl += gutterFlow(p, nz) * smoothstep(45.0, 20.0, d);
  if (uRain > 0.02 && d < 34.0) sl += rainRings(p.xz, uTime) * uRain * (0.25 + 0.75 * pud) * smoothstep(26.0, 5.0, d);
  vec3 N = normalize(vec3(sl.x, 1.0, sl.y)), R = reflect(V, N); R.y = max(R.y, 0.01);
  float fr = 0.03 + 0.97 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 5.0); float k = wet * mix(0.5, 0.95, pud);
  // nhà hai bên che bớt trời: soi vào trường che phủ một bước ngắn dọc tia phản chiếu
  vec2 dir = normalize(R.xz + 1e-4); vec4 o = occAt(p.xz + dir * 7.0); float block = clamp(o.b * 1.1 + o.g * 0.7, 0.0, 1.0) * smoothstep(0.75, 0.15, R.y);
  vec3 rc = mix(skyColor(normalize(R)), uGroundCol * 0.32 + uSunCol * 0.012 + (uLit > 0.01 ? fieldAt(p.xz + dir * 6.5 + sl * 8.0) * uLit * 0.22 : vec3(0.0)), block); // mặt tiền sáng đèn soi xuống vũng nước
  col = mix(col, rc, clamp(fr * k, 0.0, 1.0));
  if (uLit > 0.01) { vec3 g = vec3(0.0); float tw = 0.0; // đèn phố, đèn biển kéo thành vệt dài về phía mắt
    for (int i = 0; i < 7; i++) { float t = 1.6 + float(i) * (1.5 + float(i) * 0.75), w = 1.0 / (1.0 + t * 0.06); vec3 l = fieldAt(p.xz + dir * t + sl * t * 1.6); g += l * l * w; tw += w; }
    col += g / tw * uLit * k * (0.1 + 1.0 * fr) * 1.1; }
  return col; }`;

// Hàng bày trước cửa: alpha của màu đỉnh mang giờ đóng cửa của tiệm (gen/wares.js seal), đúng công thức giờ của shader mặt đứng. Ngoài giờ thì dọn vào.
const SHOP_HOURS = `\n{ float sl = floor(color.a * 17.0 + 0.5) - 1.0; if (sl > -0.5 && aFx.y == 0.0 && (uHour > 17.5 + sl * 0.5 || uHour < (sl > 11.5 ? 9.5 : 6.2 + mod(sl, 4.0) * 0.7))) transformed = vec3(0.0, -30.0, 0.0); }`;

export function buildMaterials(renderer, quality, atlas) {
  const lo = quality.name === 'low'; // mức Nhẹ: bỏ hẳn khỏi shader những chi tiết nhỏ nhất, không chỉ rẽ nhánh
  const aniso = Math.min(quality.aniso, renderer.capabilities.getMaxAnisotropy());
  const noise = noiseTexture(256);
  const M = { noise };

  // ----- mặt đất -----
  const gtex = arrayTexture(groundTextures(quality.texSize), null, { aniso });
  M.ground = new THREE.MeshLambertMaterial({ color: 0xffffff });
  M.ground.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, skyU, { uGround: { value: gtex }, uNoise: { value: noise } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aLayer; varying float vLayer; varying vec3 vLay; varying vec2 vPv; varying vec3 vWPos; varying vec3 vWN;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n${PAVE_VS} vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = objectNormal;`);
    sh.fragmentShader = litFragment(sh.fragmentShader
      .replace('#include <common>', `#include <common>
        precision highp sampler2DArray; uniform sampler2DArray uGround; uniform sampler2D uNoise; varying float vLayer; varying vec3 vLay; varying vec2 vPv; varying vec3 vWPos; varying vec3 vWN;
        ${SKY_GLSL}${FIELD_GLSL}${lo ? WET_GLSL.replace('i < 7', 'i < 4').replace('float(i) * 0.75', 'float(i) * 2.2') : WET_GLSL}${pavingGLSL(!lo)}
        const float GS[${GROUND_SCALE.length}] = float[${GROUND_SCALE.length}](${GROUND_SCALE.map((v) => v.toFixed(5)).join(',')});`)
      .replace('#include <map_fragment>', `
        float gl = floor(vLayer + 0.5), gb = gl < 11.5 ? gl : gl < 14.5 ? 0.0 : 1.0;
        vec2 guv = abs(vWN.y) > 0.5 ? vWPos.xz : vec2(vWPos.x + vWPos.z, vWPos.y);
        vec4 gtx = texture(uGround, vec3(guv * GS[int(gb)], gb));
        vec3 gn = texture(uNoise, vWPos.xz * 0.011).rgb, gn2 = texture(uNoise, vWPos.xz * 0.083).rgb, gn3 = ${lo ? 'gn.gbr' : 'texture(uNoise, vWPos.xz * 0.031 + 0.37).rgb'};
        float isAsph = 1.0 - step(0.5, gb), hard = step(gb, 2.5) + step(5.5, gb) * step(gb, 7.5) + step(10.5, gb) + step(3.5, gb) * step(gb, 4.5);
        float gvar = 0.8 + 0.4 * (gn.r * 0.6 + gn2.g * 0.4);
        gtx.rgb *= mix(gvar, 1.0, step(5.5, gb) * step(gb, 7.5) * 0.6);
        vec4 gocc = occAt(vWPos.xz);
        // lòng đường, vỉa hè: hoa văn ở paving.js
        if (isAsph > 0.5) { gtx.rgb = roadway(gtx.rgb, vWPos.xz, gl > 11.5 ? 0.0 : vLay.x, gn, gn2, gn3); if (gl > 11.5) gtx.rgb = roadDecal(gl, gtx.rgb, vLay.yz, vLay.x, gn2); }
        else if (gl == 1.0) gtx.rgb = pavement(gtx.rgb, vPv, floor(vLay.x * 255.0 + 0.5), vLay.z, gocc, gn, gn2);
        else if (gl > 14.5) { vec2 cm = abs(vLay.yz - 0.5) * 2.0; gtx.rgb *= mix(vec3(0.6, 0.585, 0.55), vec3(0.8, 0.78, 0.73), vLay.x) * (0.8 + 0.4 * gn2.r) * (1.0 - 0.35 * smoothstep(0.88, 1.0, max(cm.x, cm.y) + (gn2.g - 0.5) * 0.1)); }
        else if (gl > 5.5 && gl < 7.5) { // sơn kẻ đường mòn dần, lộ nhựa bên dưới
          vec3 rd_ = roadway(texture(uGround, vec3(guv * GS[0], 0.0)).rgb * gvar, vWPos.xz, 0.0, gn, gn2, gn3); gtx.rgb = mix(gtx.rgb * 0.82, rd_, clamp(0.12 + smoothstep(0.42, 0.72, ${lo ? 'gn2.g' : 'texture(uNoise, vWPos.xz * 0.61).g * 0.6 + gn2.r * 0.4'}) * 0.95, 0.0, 1.0)); }
        else if (gl == 2.0) gtx.rgb *= vWN.y > 0.5 ? vec3(0.96, 0.95, 0.93) : vec3(0.78, 0.775, 0.76) * mix(0.42, 1.0, smoothstep(0.0, 0.11, vWPos.y));
        // cỏ công viên: chỗ xanh chỗ úa, gốc cây trơ đất
        if (gl > 2.5 && gl < 3.5) { gtx.rgb = mix(vec3(dot(gtx.rgb, vec3(0.35, 0.5, 0.15))), gtx.rgb, 0.62) * mix(vec3(1.0, 1.02, 0.9), vec3(1.5, 1.22, 0.86), smoothstep(0.35, 0.8, gn3.g * 0.6 + gn2.r * 0.4)); gtx.rgb = mix(gtx.rgb, gtx.rgb * vec3(1.0, 0.72, 0.5), gocc.g * smoothstep(0.4, 0.75, gn2.b) * 0.8); }
        gtx.rgb = mix(gtx.rgb, gtx.rgb * vec3(0.62, 0.6, 0.56), smoothstep(0.62, 0.9, gn.b) * step(gb, 2.5) * 0.4);
        if (vWN.y > 0.5) gtx.rgb = litter(gtx.rgb, vWPos, gocc.g + (gl < 0.5 ? smoothstep(0.55, 0.95, vLay.x) * 0.5 : 0.0), gn2.g * 0.6 + gn3.r * 0.4, isAsph > 0.5 ? 0.55 : 1.0, length(vWPos - cameraPosition));
        diffuseColor.rgb *= gtx.rgb;
        // ----- ướt: chỗ có mái che thì khô, chỗ trũng thì đọng vũng, nước rút dần từ chỗ cao -----
        vec2 wt = wetness(vWPos, gocc, hard, isAsph, uNoise); float gwet = wt.x, gpud = wt.y;
        diffuseColor.rgb *= 1.0 - gwet * (0.3 + 0.28 * hard) * (1.0 - gpud * 0.25);`)
      .replace('#include <opaque_fragment>', `
        if (gwet > 0.01 && vWN.y > 0.5) outgoingLight = wetSheen(outgoingLight, vWPos, gwet * (0.35 + 0.65 * hard), gpud, uNoise);
        #include <opaque_fragment>`));
  };

  // ----- nhà -----
  M.facadeTex = facadeTexture(quality.texSize, aniso);
  M.facade = facadeMaterial(M.facadeTex, noise, quality);

  // ----- đồ vật (cây, đèn, biển, xe đỗ, công trình dựng tay) -----
  M.makeProp = (opts = {}) => {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, map: opts.map || null, side: opts.side || THREE.FrontSide, alphaTest: opts.alphaTest || 0 });
    if (opts.alphaTest && quality.msaa) mat.alphaToCoverage = true;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, skyU, { uNoise: { value: noise } });
      const det = !!opts.detail && !opts.instanced; // chất liệu chi tiết (detail.js): chỉ cho lưới đứng yên
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec4 aFx; varying vec4 vFx; varying vec3 vWPos; varying vec3 vWN; uniform float uTime; uniform vec3 uWind, uBlow;${opts.instanced ? '' : LEAF_PARS}${opts.hours ? ' uniform float uHour;' : ''}${det ? ' varying vec3 vOPos; varying vec3 vON;' : ''}${opts.instanced ? '\nattribute vec3 aTint; attribute vec3 aTint2;' : ''}`)
        .replace('#include <color_vertex>', `#include <color_vertex>\nvColor.rgb *= vColor.rgb;${opts.instanced ? '\nvColor.rgb = mix(vColor.rgb, vColor.rgb * aTint, step(0.75, color.a)); vColor.rgb = mix(vColor.rgb, vColor.rgb * aTint2, step(0.25, color.a) * (1.0 - step(0.75, color.a)));' : leafColor(!!opts.leaf)}\nvColor.a = 1.0;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>${det ? '\nvOPos = position; vON = normal;' : ''}
          { float sw = aFx.y; if (sw > 0.0) { vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz; float wz = uWind.z;
            // ba lớp gió: cả cây ngả theo đợt gió, cành đung đưa, lá run; gió giông thì cả tán nghiêng hẳn đi
            float gust = 0.5 + 0.5 * sin(uTime * 0.55 + uBlow.z * 0.35 - dot(wp.xz, uWind.xy) * 0.045) * sin(uTime * 0.31 + wp.x * 0.013);
            float lean = wz * wz * 0.16 * gust, br = sin(uTime * 1.1 + uBlow.z * 0.7 + wp.x * 0.31 + wp.z * 0.27) * (0.04 + 0.07 * wz), fl = sin(uTime * 3.2 + uBlow.z * 3.0 + wp.x * 2.3 + wp.y * 1.7 + wp.z * 1.9) * (0.012 + 0.026 * wz * (0.4 + gust));
            transformed.xz += sw * (uWind.xy * (lean + br) + vec2(-uWind.y, uWind.x) * br * 0.5 + vec2(fl, -fl)); transformed.y += sw * fl * 0.6; } }${opts.instanced ? '' : leafShrink(!!opts.leaf)}${opts.hours ? SHOP_HOURS : ''}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\nvFx = aFx; vWPos = (modelMatrix * ${opts.instanced ? 'instanceMatrix * ' : ''}vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * ${opts.instanced ? 'mat3(instanceMatrix) * ' : ''}objectNormal);`);
      sh.fragmentShader = litFragment(sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec4 vFx; varying vec3 vWPos; varying vec3 vWN;\n${SKY_GLSL}${FIELD_GLSL}${det ? '\nvarying vec3 vOPos; varying vec3 vON; uniform sampler2D uNoise;\n' + DETAIL_GLSL : ''}${opts.lake ? '\nuniform float uLake;' : ''}`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${opts.cut ? `
          if (uCut.w > 0.0) { vec3 ab = uCut.xyz - cameraPosition; float ct = dot(vWPos - cameraPosition, ab) / dot(ab, ab);
            if (ct > 0.04 && ct < 0.88) { float cd = length(vWPos - (cameraPosition + ab * ct));
              float over = smoothstep(3.6, 2.9, length(vWPos - cameraPosition)) * smoothstep(-0.35, -0.05, vWPos.y - cameraPosition.y) * step(0.3, abs(vWN.y)); // mái hiên ngay trên máy quay: bỏ hẳn, kẻo thành mảng đen lỗ chỗ che nửa khung
              if (max(over * 1.05, 1.0 - smoothstep(uCut.w * 0.8, uCut.w, cd)) > bay4(gl_FragCoord.xy)) discard; }
            else if (smoothstep(3.6, 2.9, length(vWPos - cameraPosition)) * smoothstep(-0.35, -0.05, vWPos.y - cameraPosition.y) * step(0.3, abs(vWN.y)) * 1.05 > bay4(gl_FragCoord.xy)) discard; }` : ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>${det ? '\n{ float mid = floor(vFx.w * 15.9375 + 0.5); if (mid > 0.5) diffuseColor.rgb = detailColor(mid, diffuseColor.rgb, vOPos, normalize(vON), uNoise); }' : ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${opts.leaf ? '' : `totalEmissiveRadiance += diffuseColor.rgb * vFx.x * (${opts.alwaysGlow ? '1.0' : opts.lake ? 'uLit * (0.1 + 0.9 * uLake)' : 'uLit'}) * 3.2;`}${opts.flood ? `\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.56) * uLit * ${opts.lake ? 'uLake * ' : ''}${opts.flood.toFixed(2)} * (1.0 - 0.45 * smoothstep(2.0, 30.0, vWPos.y)) * (0.75 + 0.25 * abs(normalize(vWN).y)) * (choSanh(vWPos, vec3(0.0, 1.0, 0.0)).x > 0.999 ? 1.0 : 0.12);` : ''}${opts.leaf ? `
          { // nắng xuyên lá: ngược nắng thì lá sáng vàng xanh, trong lòng tán thì tối
            vec3 lv = normalize(vWPos - cameraPosition); float back = pow(max(dot(lv, uSunDir), 0.0), 3.0), wrapd = max(dot(normalize(vWN), -uSunDir) * 0.5 + 0.5, 0.0);
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.25, 1.35, 0.45) * uSunCol * (0.035 * wrapd + 0.16 * back) * vFx.z; }` : ''}`)
        .replace('#include <opaque_fragment>', `
          if (vFx.z > 0.02 && ${opts.leaf ? 'false' : 'true'}) { vec3 V = normalize(vWPos - cameraPosition); vec3 N = normalize(vWN); vec3 Rf = reflect(V, N);
            float fr = 0.05 + 0.95 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 4.0);
            outgoingLight += skyColor(Rf) * fr * vFx.z * 0.55 + uSunCol * pow(max(dot(Rf, uSunDir), 0.0), 40.0) * vFx.z * 0.25; }
          ${opts.leaf ? '' : `if (uWet > 0.02) { vec3 N = normalize(vWN); float tw = uWet * smoothstep(0.25, 0.9, N.y) * (1.0 - 0.8 * occAt(vWPos.xz).b); vec3 V = normalize(vWPos - cameraPosition); float fr = 0.04 + 0.96 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 5.0);
            outgoingLight = mix(outgoingLight * (1.0 - 0.3 * tw), skyColor(reflect(V, N)), fr * tw * 0.8); }`}
          #include <opaque_fragment>`));
    };
    { const key = ['prop', !!opts.instanced, !!opts.detail, !!opts.cut, !!opts.leaf, !!opts.lake, opts.flood || 0, !!opts.alwaysGlow].join(); mat.customProgramCacheKey = () => key; } // không có khoá thì three coi mọi vật liệu cùng hàm này là một shader: khách ngồi sau lây lỗ đục và đèn pha của đền đài
    return mat;
  };
  // cut: vật che giữa camera và nhân vật (cột cổng, thân cây, mái hiên) bị đục lỗ lấm tấm để vẫn thấy nhân vật
  M.prop = M.makeProp({ map: atlas, detail: true, cut: true, hours: true });
  M.propSolid = M.makeProp({ map: atlas }); // cho xe của người chơi: không bao giờ bị đục lỗ
  // công trình biểu tượng: có chất liệu chi tiết, ban đêm được đèn pha hắt sáng như ngoài đời
  M.landmark = M.makeProp({ side: THREE.DoubleSide, detail: true, flood: 0.34, cut: true });
  M.landmarkLake = M.makeProp({ side: THREE.DoubleSide, detail: true, flood: 0.34, cut: true, lake: true }); // quanh Hồ Gươm: khuya thì tắt đèn trang trí (world/hours.js)
  // tán lá: thẻ lá trong suốt cắt theo alpha, hai mặt, đung đưa theo gió
  M.leaf = M.makeProp({ map: leafTexture(quality.name === 'low' ? 512 : 1024), alphaTest: 0.4, side: THREE.DoubleSide, cut: true, leaf: true });
  // bóng đổ của lá: lá đã rụng thì bóng cũng thưa
  const leafDepth = (leaf) => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, skyU); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 color; attribute vec4 aFx; ${LEAF_PARS}${leaf ? '' : ' uniform float uHour;'}`).replace('#include <begin_vertex>', `#include <begin_vertex>${leafShrink(leaf)}${leaf ? '' : SHOP_HOURS}`); }; return m; };
  M.leafShadow = leafDepth(true); M.coreShadow = leafDepth(false);

  // ----- mặt nước -----
  const wn = waterNormals(256);
  M.water = new THREE.ShaderMaterial({
    uniforms: { ...skyU, uNormal: { value: wn }, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.001 }, uHemi: { value: new THREE.Color(1, 1, 1) }, uCau: { value: new THREE.Vector4(1e6, 1e6, 0, 1) }, uGuong: { value: 0 },
      ...(lo ? {} : { uBongA: { value: Array.from({ length: N_BONG }, () => new THREE.Vector4()) }, uBongB: { value: Array.from({ length: N_BONG }, () => new THREE.Vector2(1e6, 1e6)) }, uBongC: { value: Array.from({ length: N_BONG }, () => new THREE.Vector3()) } }) },
    fog: true,
    vertexShader: /* glsl */`
      attribute vec4 aCol; varying vec4 vCol; varying vec3 vWPos; varying float vFogDepth;
      void main(){ vCol = aCol; vec4 wp = modelMatrix * vec4(position, 1.0); vWPos = wp.xyz; vec4 mv = viewMatrix * wp; vFogDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uNormal, uHgt; uniform vec3 fogColor; uniform float fogDensity; uniform vec3 uHemi;
      varying vec4 vCol; varying vec3 vWPos; varying float vFogDepth;
      ${SKY_GLSL}${FIELD_GLSL}${WET_GLSL}${GUONG_GLSL(!lo)}
      // soi bóng bờ bên kia: đi dọc tia phản chiếu trên trường độ cao, đụng nhà hay tán cây thì dừng
      vec4 shore(vec3 p, vec3 rd, out float tHit) {
        float t = 1.5, st = 2.2; vec4 hit = vec4(0.0); tHit = 1e5;
        for (int i = 0; i < ${quality.name === 'high' ? 26 : quality.name === 'medium' ? 16 : 9}; i++) {
          vec3 q = p + rd * t; vec2 uv = occUV(q.xz), e = abs(uv - 0.5); if (max(e.x, e.y) > 0.49) break;
          vec4 h = texture2D(uHgt, uv); float top = h.r * ${HMAX}.0, low = h.g > 0.5 ? 1.6 : 0.0;
          if (top > 1.6 && q.y < top && q.y > low) { float up = clamp(q.y / top, 0.0, 1.0), nz = hash12(floor(q.xz * 0.12) + 3.0);
            vec3 cb = mix(vec3(0.42, 0.34, 0.2), vec3(0.36, 0.36, 0.33), nz) * (0.45 + 0.4 * up), ct = vec3(0.075, 0.125, 0.04) * (0.4 + 0.9 * up);
            vec3 c = mix(h.b > 0.5 ? cb : vec3(0.2, 0.17, 0.13), ct, step(0.5, h.g)) * (uHemi * 1.15 + uSunCol * 0.1);
            c += uLit * fieldAt(q.xz - normalize(rd.xz) * 1.5) * 0.2; hit = vec4(c, smoothstep(0.49, 0.36, max(e.x, e.y)) ); tHit = t; break; }
          t += st; st *= ${quality.name === 'high' ? '1.13' : quality.name === 'medium' ? '1.24' : '1.5'}; }
        return hit; }
      void main(){
        vec2 uv = vWPos.xz; vec2 wd = uWind.xy; float ws = uWind.z;
        vec3 dv = vWPos - cameraPosition; float dist = length(dv);
        // hồ trong phố lặng: gợn nhỏ, từng vệt gió lướt qua làm mặt nước lúc gương lúc nhám
        float cat = texture2D(uNormal, uv * 0.006 - uTime * wd * 0.0015).x; cat = smoothstep(0.35, 0.72, cat);
        vec2 n1 = texture2D(uNormal, uv * 0.16 - uTime * wd * 0.013).xy * 2.0 - 1.0;
        vec2 n2 = texture2D(uNormal, uv.yx * 0.47 + uTime * vec2(0.014, -0.019)).xy * 2.0 - 1.0;
        vec2 n3 = texture2D(uNormal, uv * 0.05 - uTime * wd * 0.008).xy * 2.0 - 1.0;
        float amp = (0.018 + 0.05 * ws) * (0.35 + 0.9 * cat) / (1.0 + dist * 0.006); vec2 sl = (n1 + n2 * 0.7 + n3 * 0.5) * amp;
        if (uRain > 0.02 && dist < 60.0) sl += rainRings(uv, uTime) * uRain * smoothstep(60.0, 12.0, dist);
        vec3 N = normalize(vec3(sl.x, 1.0, sl.y)), V = -dv / dist;
        float fr = 0.025 + 0.975 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0); fr = mix(fr, 0.55, uRain * 0.25);
        vec3 Rf = reflect(-V, N); Rf.y = abs(Rf.y) + 0.004; Rf = normalize(Rf);
        vec3 refl = skyColor(Rf); float tHit; vec4 sh = shore(vWPos, Rf, tHit); { float far = smoothstep(0.075, 0.02, Rf.y) * (0.55 + 0.45 * hash12(floor(vWPos.xz * vec2(0.05, 0.05)) + 1.0)); refl = mix(refl, refl * vec3(0.5, 0.52, 0.46), far * 0.75); } refl = mix(refl, sh.rgb, sh.a); // xa ngoài trường độ cao: rặng cây bờ bên kia in thành dải sẫm
        if (uGuong > 0.5) { // công trình dựng tay quanh hồ (landmarks/guong.js): sáng theo trời, đêm theo đèn trang trí
          vec3 as = uHemi * mix(1.15, 0.42, uLit) + uSunCol * 0.1 + vec3(1.0, 0.8, 0.56) * uLit * uLake * 0.42;${lo ? '' : '\n          vec4 bn = bongNha(vWPos, Rf, tHit); refl = refl * (1.0 - bn.a) + bn.rgb * as; sh.a = max(sh.a, bn.a);'}
          if (abs(vWPos.x - uCau.x) < 110.0 && abs(vWPos.z - uCau.y) < 110.0) { vec4 bc = bongCau(vWPos, Rf, tHit, dist); refl = refl * (1.0 - bc.a) + bc.rgb * as; sh.a = max(sh.a, bc.a); } }
        vec4 oc = occAt(vWPos.xz); float shade = 1.0 - 0.45 * oc.g - 0.5 * oc.b;
        vec3 base = vCol.rgb * vCol.rgb * (uHemi * 0.75 + uSunCol * max(uSunDir.y, 0.0) * 0.16) * shade;
        vec3 c = mix(base, refl, clamp(fr * 1.1, 0.0, 1.0));
        c += uSunCol * pow(max(dot(Rf, uSunDir), 0.0), 380.0) * 2.2 * (1.0 - sh.a);
        // đèn phố đổ dài xuống mặt hồ: lấy trường đèn dọc theo tia phản chiếu
        if (uLit > 0.01) { vec2 dir = normalize(Rf.xz + 1e-4); vec3 g = vec3(0.0); float tw = 0.0;
          for (int i = 0; i < ${lo ? 5 : 9}; i++) { float t = 5.0 + float(i) * (${lo ? '7.0 + float(i) * 3.4' : '4.0 + float(i) * 1.1'}), w = 1.0 / (1.0 + t * 0.03); vec3 l = fieldAt(vWPos.xz + dir * t + sl * t * 2.0); g += l * l * w; tw += w; }
          c += g / tw * uLit * (0.35 + 1.6 * fr) * (0.7 + 0.6 * n2.x); }
        gl_FragColor = vec4(applyHaze(c, vWPos), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return M;
}

// Lưới từ gói dữ liệu của worker (G.pack()).
export function propGeometry(p) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(p.nrm, 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(p.col, 4, true));
  g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2));
  g.setAttribute('aFx', new THREE.BufferAttribute(p.fx, 4, true));
  g.setIndex(new THREE.BufferAttribute(p.idx, 1));
  const b = p.box; g.boundingBox = new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5]));
  g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
  return g;
}
