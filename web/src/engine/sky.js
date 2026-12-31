// Bầu trời, mặt trời, trăng, sương mù và ánh sáng theo giờ trong ngày của Hà Nội.
// Không dùng bản đồ môi trường: kính, mặt hồ, nước sơn xe tự tính phản chiếu trời từ cùng bộ uniform (SKY_GLSL),
// nên đổi giờ không tốn một khung hình nào để dựng lại cubemap.
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../core/util.js';

// Uniform dùng chung cho mọi vật liệu.
export const skyU = {
  uLake: { value: 1 }, // đèn trang trí quanh Hồ Gươm (world/hours.js)
  uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGroundCol: { value: new THREE.Color() },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uMoonDir: { value: new THREE.Vector3(-0.4, 0.7, 0.5).normalize() },
  uNight: { value: 0 }, uTime: { value: 0 }, uClouds: { value: 0.45 }, uWet: { value: 0 }, uLit: { value: 0 },
  // lỗ nhìn xuyên vật che: (x, y, z) ngực nhân vật và bán kính; vật nằm chắn giữa camera và nhân vật bị đục lỗ lấm tấm
  uCut: { value: new THREE.Vector4(0, -1000, 0, 0) },
  uHour: { value: 12 }, // giờ trong ngày (sau nửa đêm thì cộng 24): cửa hàng đóng mở theo giờ này
  uHaze: { value: new THREE.Vector3(0.002, 0, 0.12) }, // (mật độ sương xa, sương là là mặt đất, độ tắt theo chiều cao)
  uPuddle: { value: 0 }, uRain: { value: 0 }, uFlash: { value: 0 }, uWind: { value: new THREE.Vector3(1, 0.3, 0.6) }, // gió: hướng x, z và sức gió
  // hai trường nhìn từ trên xuống (engine/fields.js)
  uFld: { value: new THREE.Vector4(0, 0, 0.005, 0.003) }, uOcC: { value: new THREE.Vector2(1e6, 0) }, uLight: { value: null }, uOcc: { value: null }, uHgt: { value: null },
  uChoHat: { value: 1 }, // nắng ngoài phố hắt qua ba cửa vòm vào sảnh: 1 trời râm, hơn 1 khi nắng to (sim/cho.js)
  uChoDen: { value: 0 }, // đèn quầy vải trong chợ: 0 tắt, 1 sáng (sim/cho.js)
  uCho: { value: new THREE.Vector4(1e6, 1e6, 1, 0) }, // sảnh chợ Đồng Xuân: tâm x, z, cos và sin của hướng (world/cho.js)
};

// Màu trời theo hướng nhìn, bản rút gọn (không mây, không sao) cho phản chiếu.
export const SKY_GLSL = /* glsl */`
uniform vec3 uZenith, uHorizon, uGroundCol, uSunDir, uSunCol, uMoonDir;
uniform float uNight, uTime, uClouds, uWet, uLit;
uniform vec4 uCut;
uniform vec3 uHaze; uniform float uHour, uPuddle, uRain, uFlash; uniform vec3 uWind;
vec3 skyColor(vec3 d) {
  float h = d.y;
  vec3 c = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.42));
  c = mix(c, uGroundCol, smoothstep(0.0, -0.12, h));
  float s = max(dot(d, uSunDir), 0.0), s2 = s * s, s4 = s2 * s2, s8 = s4 * s4;
  c += uSunCol * (s8 * s8 * s8 * 0.22 + s4 * s * 0.06); // s^24 và s^5, viết bằng phép nhân vì chạy cho mọi điểm ảnh
  return c;
}
float bay4(vec2 f) { ivec2 p = ivec2(f) & 3; int a = (p.x ^ p.y) & 1, b = p.y & 1, c = ((p.x ^ p.y) >> 1) & 1, d = (p.y >> 1) & 1; return (float(a * 8 + b * 4 + c * 2 + d) + 0.5) / 16.0; } // ma trận Bayer 4×4: chỗ khoét quanh máy quay thành lưới đều, không lấm tấm như nhiễu
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// Không khí ẩm: vật càng xa càng tan vào đúng màu trời ở hướng đó (ngược nắng thì ngả vàng), cộng lớp sương là là mặt đất.
vec3 applyHaze(vec3 c, vec3 wp) {
  vec3 dv = wp - cameraPosition; float d = length(dv); vec3 v = dv / max(d, 0.001);
  float od = d * uHaze.x; od *= od;
  if (uHaze.y > 0.0) { float ky = dv.y * uHaze.z, f = abs(ky) < 0.001 ? 1.0 : (1.0 - exp(-clamp(ky, -20.0, 20.0))) / ky; od += uHaze.y * d * exp(-max(cameraPosition.y, 0.0) * uHaze.z) * f; }
  if (od < 0.004) return c;
  float a = min(1.0 - exp(-od), 0.985);
  vec3 h = mix(skyColor(normalize(vec3(v.x, max(v.y, 0.02), v.z))), uGroundCol, 0.3);
  return mix(c, h + uFlash * 0.1, a);
}
`;

const KEYS = [ // theo góc cao mặt trời (độ)
  { el: -18, zen: 0x05070f, hor: 0x1a1d2a, sun: 0x000000, si: 0, hemi: 0x3e4c7c, hg: 0x3a322c, hi: 1.15, fog: 0x15171f, exp: 1.6 },
  { el: -8, zen: 0x0a1430, hor: 0x2b3048, sun: 0x000000, si: 0, hemi: 0x4a60a0, hg: 0x443a34, hi: 1.25, fog: 0x20253a, exp: 1.52 },
  { el: -3.5, zen: 0x16357a, hor: 0x75708e, sun: 0x000000, si: 0, hemi: 0x6480cc, hg: 0x524a58, hi: 1.25, fog: 0x4f587c, exp: 1.32 }, // giờ xanh
  { el: -0.5, zen: 0x33568c, hor: 0xe89a6a, sun: 0xff6a2c, si: 0.8, hemi: 0x8494c0, hg: 0x7c665a, hi: 1.55, fog: 0xa08a8c, exp: 1.26 },
  { el: 4, zen: 0x4a70a8, hor: 0xe99a58, sun: 0xff8a38, si: 4.4, hemi: 0xb4b4bc, hg: 0xbc936a, hi: 1.85, fog: 0xd8ae84, exp: 1.22 },
  { el: 14, zen: 0x4f7fbc, hor: 0xe0b078, sun: 0xffb668, si: 5.0, hemi: 0xc4c6c8, hg: 0xbea07a, hi: 1.7, fog: 0xdcc6a2, exp: 1.04 },
  { el: 30, zen: 0x6596cc, hor: 0xdcdfd8, sun: 0xffe8c6, si: 4.5, hemi: 0xc8d6e2, hg: 0xb6a88c, hi: 1.45, fog: 0xccd0cc, exp: 0.88 },
  { el: 65, zen: 0x5c94d0, hor: 0xd8e0de, sun: 0xfff4e0, si: 4.6, hemi: 0xd0deea, hg: 0xbaae94, hi: 1.5, fog: 0xccd4d4, exp: 0.84 },
];
const cA = new THREE.Color(), cB = new THREE.Color();
const mixHex = (out, a, b, t) => out.copy(cA.setHex(a)).lerp(cB.setHex(b), t);

export class Sky {
  constructor(scene, camera, quality) {
    this.scene = scene; this.camera = camera;
    this.hours = 17.2; this.speed = 1 / 60; // một phút game mỗi giây thật
    this.exposure = 1; this.night = 0; this.elevation = 0;
    this.rise = 5.75; this.setAt = 18.25; this.top = 62; // giờ mọc, giờ lặn, độ cao giữa trưa: đổi theo mùa (engine/season.js)
    this.wx = { over: 0, dark: 0, haze: 0.25, mist: 0 }; // do engine/weather.js điều khiển
    scene.fog = new THREE.FogExp2(0xc6d2da, 0.0016);
    this.fogDensity = quality.fog;

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    if (quality.shadow) {
      this.sun.castShadow = true; this.sun.shadow.mapSize.set(quality.shadow, quality.shadow);
      const R = quality.shadowRange; Object.assign(this.sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 10, far: 700 });
      this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.06; this.shadowRange = R;
    }
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    scene.add(this.sun, this.sun.target, this.hemi);

    const mat = new THREE.ShaderMaterial({
      uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      vertexShader: /* glsl */`varying vec3 vDir; void main(){ vDir = position; vec4 p = modelViewMatrix * vec4(position, 0.0); gl_Position = projectionMatrix * vec4(p.xyz, 1.0); gl_Position.z = gl_Position.w; }`,
      fragmentShader: /* glsl */`
        varying vec3 vDir;
        ${SKY_GLSL}
        float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x), mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<${quality.clouds ? 4 : 2};i++){ s+=a*vnoise(p); p=p*2.03+vec2(11.3,7.1); a*=.5; } return s; }
        void main(){
          vec3 d = normalize(vDir);
          vec3 c = skyColor(d);
          float s = max(dot(d, uSunDir), 0.0);
          float disc = smoothstep(0.99955, 0.9998, s);
          c += uSunCol * (disc * 5.0 + pow(s, 600.0) * 1.2) * step(-0.02, uSunDir.y);
          // trăng và sao
          float m = max(dot(d, uMoonDir), 0.0);
          c += vec3(0.85, 0.9, 1.0) * (smoothstep(0.99975, 0.99985, m) * 1.4 + pow(m, 300.0) * 0.12) * uNight;
          vec2 sp = d.xz / (abs(d.y) + 0.35) * 220.0;
          float st = step(0.9965, hash12(floor(sp))) * smoothstep(0.05, 0.3, d.y);
          c += vec3(st) * (0.5 + 0.5 * sin(uTime * 2.0 + hash12(floor(sp)) * 40.0)) * 0.55 * uNight;
          // mây trôi theo gió: rìa mây bắt nắng, bụng mây dày thì sẫm; trời giông thì mây phủ kín và tối
          if (d.y > 0.008) {
            vec2 cp = d.xz / (d.y + 0.14) * 1.3 + uTime * uWind.xy * 0.006;
            vec2 wq = ${quality.clouds ? 'vec2(fbm(cp * 0.7 + 3.1), fbm(cp * 0.7 + 8.7))' : 'vec2(0.35)'}; float n = fbm(cp + wq * 0.9);
            float cl = smoothstep(1.0 - uClouds, 1.0 - uClouds + 0.34, n);
            float thick = smoothstep(1.0 - uClouds + 0.1, 1.0 - uClouds + 0.62, n);
            float toSun = ${quality.clouds ? 'smoothstep(-0.12, 0.2, n - fbm(cp + wq * 0.9 + uSunDir.xz * 0.22))' : '1.0 - thick * 0.6'};
            vec3 lite = uHorizon * 0.72 + uZenith * 0.25 + uSunCol * (0.05 + 0.16 * toSun + pow(s, 8.0) * 0.3);
            vec3 base = mix(uHorizon, uZenith, 0.5) * 0.62 + uSunCol * 0.012;
            vec3 cc = mix(lite, base, thick * 0.75);
            cc = mix(cc, uHorizon * 0.85 + vec3(0.012, 0.011, 0.012), uNight) + uFlash * vec3(0.5, 0.55, 0.75) * (0.3 + n);
            c = mix(c, cc, cl * smoothstep(0.0, 0.2, d.y) * 0.92);
          }
          c = mix(c, mix(skyColor(vec3(d.x, 0.02, d.z)), uGroundCol, 0.3), clamp(uHaze.y * 60.0, 0.0, 0.92) * exp(-max(d.y, 0.0) * 3.5));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.dome.matrixAutoUpdate = false;
    scene.add(this.dome);
    this.apply();
  }

  // Góc cao và phương vị mặt trời: mọc ở hướng đông, lặn ở hướng tây, giờ giấc theo mùa.
  sunAngles(h) {
    const day = this.setAt - this.rise, f = (h - this.rise) / day;
    if (f >= 0 && f <= 1) return { el: Math.sin(Math.PI * f) * this.top, az: 82 + 196 * f };
    const g = (((h - this.setAt) % 24) + 24) % 24 / (24 - day); // phần đêm 0..1
    return { el: -Math.sin(Math.PI * clamp(g, 0, 1)) * 40, az: 278 + 164 * g };
  }

  apply() {
    const { el, az } = this.sunAngles(this.hours);
    this.elevation = el;
    let i = 0; while (i < KEYS.length - 2 && el > KEYS[i + 1].el) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = clamp((el - a.el) / (b.el - a.el), 0, 1);
    mixHex(skyU.uZenith.value, a.zen, b.zen, t); mixHex(skyU.uHorizon.value, a.hor, b.hor, t);
    mixHex(this.sun.color, a.sun, b.sun, t);
    const night = 1 - smooth(-7, 1, el); this.night = night; skyU.uNight.value = night;
    // đèn đường và cửa sổ bật lúc chạng vạng
    skyU.uLit.value = 1 - smooth(-3.5, 3.5, el);
    const er = THREE.MathUtils.degToRad(Math.max(el, 3)), ar = THREE.MathUtils.degToRad(az);
    const dir = skyU.uSunDir.value.set(Math.sin(ar) * Math.cos(er), Math.sin(er), -Math.cos(ar) * Math.cos(er));
    if (el < -1) { // đêm: ánh trăng thay mặt trời để vẫn có bóng đổ nhẹ
      dir.copy(skyU.uMoonDir.value); this.sun.color.setHex(0x8ea4d6); this.sun.intensity = 0.42 * smooth(1, 8, -el);
      skyU.uSunCol.value.setRGB(0, 0, 0);
    } else {
      this.sun.intensity = lerp(a.si, b.si, t);
      skyU.uSunCol.value.copy(this.sun.color).multiplyScalar(this.sun.intensity);
      skyU.uSunDir.value.set(Math.sin(ar) * Math.cos(THREE.MathUtils.degToRad(el)), Math.sin(THREE.MathUtils.degToRad(el)), -Math.cos(ar) * Math.cos(THREE.MathUtils.degToRad(el)));
    }
    this.lightDir = el < -1 ? skyU.uMoonDir.value : dir.clone().normalize();
    mixHex(this.hemi.color, a.hemi, b.hemi, t); mixHex(this.hemi.groundColor, a.hg, b.hg, t); this.hemi.intensity = lerp(a.hi, b.hi, t);
    const fog = this.scene.fog.color; mixHex(fog, a.fog, b.fog, t);
    // ----- thời tiết: mây che nắng, trời xám lại, bụng mây giông tối; đêm mây thấp hắt lại ánh đèn thành phố -----
    const w = this.wx, ov = w.over, dk = w.dark, Z = skyU.uZenith.value, Hz = skyU.uHorizon.value, lum = (c) => c.r * 0.25 + c.g * 0.6 + c.b * 0.15, day = 1 - night;
    const g = (c, k, lift) => { const l = lum(c) * lift * (1 - dk * 0.62); c.lerp(cA.setRGB(l * 0.96, l * 1.0, l * 1.06), k); };
    if (ov > 0.001) {
      const lz = lum(Hz) * 0.8; Z.lerp(cA.setRGB(lz * 0.9, lz * 0.97, lz * 1.06), ov * 0.85 * day); g(Z, ov * 0.7, 1); g(Hz, ov * 0.8, 0.98); g(fog, ov * 0.85, 0.96);
      Hz.lerp(cA.setRGB(0.05, 0.036, 0.026), ov * 0.5 * night); fog.lerp(cA.setRGB(0.03, 0.024, 0.02), ov * 0.5 * night);
      const k = Math.pow(1 - ov, 1.6) * (1 - dk); this.sun.intensity *= k; skyU.uSunCol.value.multiplyScalar(k * k);
      g(this.hemi.color, ov * 0.75, 1.05); this.hemi.intensity *= 1 + ov * 0.3 * day - dk * 0.45 * day;
    }
    skyU.uGroundCol.value.copy(fog);
    this.scene.fog.density = this.fogDensity * (0.6 + w.haze * 0.9) * (1 + night * 0.1);
    skyU.uHaze.value.set(this.scene.fog.density, w.mist, 0.16);
    skyU.uHour.value = this.hours < 5 ? this.hours + 24 : this.hours;
    skyU.uLit.value = Math.min(1, Math.max(skyU.uLit.value, smooth(0.45, 0.95, dk) * 0.8)); // giông tối sầm: phố bật đèn giữa ban ngày
    this.exposure = lerp(a.exp, b.exp, t) * (1 + dk * 0.25 * day);
  }

  setHours(h) { this.hours = ((h % 24) + 24) % 24; this.apply(); }

  update(dt, focus) {
    skyU.uTime.value += dt;
    this.hours = (this.hours + dt * this.speed) % 24;
    this.acc = (this.acc || 0) + dt;
    if (this.acc > (this.wxLive ? 0.1 : 0.5)) { this.acc = 0; this.apply(); }
    const cam = this.camera;
    this.dome.matrix.makeScale(cam.far * 0.9, cam.far * 0.9, cam.far * 0.9).setPosition(cam.position);
    // bóng đổ bám theo người chơi, bắt vào lưới điểm ảnh của bản đồ bóng để không rung
    const L = this.lightDir, sun = this.sun;
    let fx = focus.x, fz = focus.z;
    if (this.shadowRange) { const step = (this.shadowRange * 2) / sun.shadow.mapSize.x * 4; fx = Math.round(fx / step) * step; fz = Math.round(fz / step) * step; }
    sun.target.position.set(fx, 0, fz);
    sun.position.set(fx + L.x * 300, L.y * 300, fz + L.z * 300);
  }
}
