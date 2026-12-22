// Thời tiết Hà Nội như một chuỗi việc nối nhau, không phải công tắc bật tắt mưa:
//   mây kéo tới, trời sầm lại, gió nổi → vài hạt đầu → mưa trút, sấm chớp → ngớt dần → tạnh, đường loang loáng rồi khô (vũng nước khô sau cùng).
// Lớp này chỉ đưa ra các con số (mây, tối, sương, gió, mưa, ướt, vũng nước, áo mưa); trời, mặt đường, cây, xe, người, âm thanh tự phản ứng theo.
// Ba chế độ: 'natural' chu trình riêng của game (mặc định), 'real' giờ và thời tiết Hà Nội lúc này (hỏi open-meteo.com, mất mạng thì
// đoán theo khí hậu của tháng), 'fair' luôn tạnh ráo.
import * as THREE from 'three';
import { clamp, smooth } from '../core/util.js';
import { skyU, SKY_GLSL } from './sky.js';
import { FIELD_GLSL, HMAX } from './fields.js';

//            mây che, sầm tối, sương xa, sương là là, mưa, gió, độ dày mây
export const STATES = {
  clear:   { over: 0.06, dark: 0,    haze: 0.4, mist: 0,      rain: 0,    wind: 0.3,  clouds: 0.38 },
  haze:    { over: 0.26, dark: 0,    haze: 1.2, mist: 0.0012, rain: 0,    wind: 0.2,  clouds: 0.5 },
  mist:    { over: 0.5,  dark: 0,    haze: 1.5, mist: 0.012,  rain: 0,    wind: 0.08, clouds: 0.6 },
  cloudy:  { over: 0.72, dark: 0.04, haze: 0.7, mist: 0,      rain: 0,    wind: 0.42, clouds: 0.85 },
  gather:  { over: 0.9,  dark: 0.72, haze: 0.5, mist: 0,      rain: 0,    wind: 1,    clouds: 1 },
  drops:   { over: 0.95, dark: 0.78, haze: 0.6, mist: 0,      rain: 0.1,  wind: 0.9,  clouds: 1 },
  pour:    { over: 1,    dark: 0.64, haze: 1.5, mist: 0.004,  rain: 1,    wind: 0.75, clouds: 1 },
  ease:    { over: 0.88, dark: 0.3,  haze: 1.0, mist: 0.003,  rain: 0.28, wind: 0.35, clouds: 0.95 },
  drizzle: { over: 0.88, dark: 0.1,  haze: 1.5, mist: 0.005,  rain: 0.13, wind: 0.18, clouds: 0.95 },
  after:   { over: 0.32, dark: 0,    haze: 0.4, mist: 0.0016, rain: 0,    wind: 0.22, clouds: 0.62 },
};
const KEYS = Object.keys(STATES.clear);
// kịch bản: [trạng thái, thời gian ngắn nhất, dài nhất, số giây chuyển sang]
const STORM = [['gather', 45, 70, 26], ['drops', 11, 17, 5], ['pour', 80, 150, 9], ['ease', 35, 60, 22], ['after', 150, 240, 45]];
const DRIZZLE = [['cloudy', 30, 50, 30], ['drizzle', 90, 160, 14], ['after', 120, 180, 40]];
// khí hậu theo tháng: [số ngày mưa, mưa rào hay mưa phùn, xác suất mù buổi sớm] (trung bình nhiều năm, như live/weather.py)
const CLIMATE = [[9, 0, 0.3], [11, 0, 0.4], [15, 0, 0.45], [13, 0, 0.3], [14, 1, 0.1], [15, 1, 0], [16, 1, 0], [17, 1, 0], [13, 1, 0.05], [9, 1, 0.1], [6, 0, 0.2], [6, 0, 0.3]];

export class Weather {
  constructor(scene, sky, quality, { mode = 'natural', scene: pin = null, calm = false } = {}) {
    this.sky = sky; this.calm = calm; this.v = { ...STATES.clear }; this.from = { ...this.v }; this.to = 'clear'; this.t = 0; this.ease = 1; this.left = 200 + Math.random() * 160; this.queue = [];
    this.wet = 0; this.puddle = 0; this.coat = 0; this.flash = 0; this.strikeT = 6; this.onThunder = null; this.onState = null; this.source = ''; this.windA = 0.6; this.month = 9.55; // tháng của game (main.js đặt theo engine/season.js)
    sky.wxLive = true; this.build(scene, quality); this.setMode(mode, true);
    if (pin) this.pin(pin); else this.jump(this.fairState(true)); // buổi chiều đầu tiên luôn trong
  }
  // ghim một cảnh thời tiết (tham số wx, chụp ảnh, kiểm thử): after_rain = vừa tạnh, đường còn ướt
  pin(name) { const wetAfter = name === 'after_rain'; this.pinned = true; this.jump(wetAfter ? 'after' : name === 'rain' ? 'pour' : STATES[name] ? name : 'clear'); if (wetAfter) { this.wet = 0.92; this.puddle = 0.8; this.coat = 0.2; } else if (this.v.rain > 0.05) { this.wet = 1; this.puddle = clamp(0.35 + this.v.rain, 0, 1); this.coat = 1; } this.left = Infinity; this.apply(0); }
  jump(s) { this.to = s; this.v = { ...STATES[s] }; this.from = { ...this.v }; this.t = 1; this.ease = 1; this.apply(0); }
  go(s, ease, hold) { this.from = { ...this.v }; this.to = s; this.t = 0; this.ease = ease; this.left = ease + hold; if (this.onState) this.onState(s); }
  get climate() { return CLIMATE[Math.floor(this.month) % 12]; }
  fairState(first) {
    const h = this.sky.hours, r = Math.random(), m = this.month, [, shower, fog] = this.climate; if (first && h > 15 && h < 19) return 'clear'; if (h > 4.6 && h < 7.6) return r < 0.2 + fog * 1.3 ? 'mist' : r < 0.85 ? 'haze' : 'clear';
    const grey = shower ? (m > 8.5 ? 0.12 : 0.2) : m > 10 ? 0.35 : 0.62; return r < grey ? 'cloudy' : r < grey + (1 - grey) * 0.42 ? 'haze' : 'clear'; // đông và đầu xuân trời hay xám, thu trời cao
  }
  storm() { this.pinned = false; this.queue = STORM.slice(); this.left = 0; }

  setMode(mode, first) {
    this.mode = mode; this.source = ''; this.pinned = false; this.queue = [];
    if (mode === 'real') this.fetchReal(); else if (!first) { const s = mode === 'fair' ? 'clear' : this.fairState(); this.go(s, 12, 200 + Math.random() * 200); }
  }
  // Thời tiết Hà Nội lúc này. Chỉ gọi khi người chơi tự chọn; không gửi gì ngoài toạ độ Hà Nội.
  async fetchReal() {
    let s = null, wind = 0.3;
    try {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 6000);
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=21.03&longitude=105.85&current=weather_code,precipitation,cloud_cover,wind_speed_10m,relative_humidity_2m&timezone=Asia%2FBangkok', { signal: ctl.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }); clearTimeout(to);
      const c = (await r.json()).current, k = c.weather_code; wind = clamp(c.wind_speed_10m / 28, 0.08, 1);
      s = k >= 95 ? 'pour' : k >= 80 || k === 63 || k === 65 ? (c.precipitation > 2 ? 'pour' : 'ease') : k >= 51 ? 'drizzle' : k >= 45 ? 'mist' : c.cloud_cover > 70 ? 'cloudy' : c.relative_humidity_2m > 85 ? 'haze' : 'clear'; this.source = 'open-meteo';
    } catch { /* mất mạng: đoán theo khí hậu của tháng */ }
    if (this.mode !== 'real') return;
    if (!s) { const [days, shower, fog] = CLIMATE[new Date().getMonth()], h = this.sky.hours; this.source = 'climate'; s = Math.random() < days / 30 * (shower ? 0.22 : 0.45) ? (shower ? 'ease' : 'drizzle') : h > 4.5 && h < 8.5 && Math.random() < fog ? 'mist' : this.fairState(); }
    this.go(s, 10, 900); this.realWind = this.source === 'open-meteo' ? wind : null; if (this.onSource) this.onSource(this.source, s);
  }

  next() {
    if (this.queue.length) { const [s, a, b, e] = this.queue.shift(); this.go(s, e, a + Math.random() * (b - a)); return; }
    if (this.mode === 'real') { this.left = 900; this.fetchReal(); return; }
    if (this.mode === 'natural' && this.to !== 'after' && this.v.rain < 0.05) { // giông hay kéo tới từ trưa đến tối
      const h = this.sky.hours, r = Math.random(), [days, shower] = this.climate, p = shower ? (h > 13 && h < 21 ? 0.6 : 0.3) * Math.min(1.15, days / 12) : 0; if (r < p) { this.queue = STORM.slice(); return this.next(); } if (r < p + (shower ? 0.12 : days / 28)) { this.queue = DRIZZLE.slice(); return this.next(); } }
    this.go(this.mode === 'fair' ? 'clear' : this.fairState(), 40, 220 + Math.random() * 260);
  }

  update(dt, frozen) {
    if (!frozen) { this.left -= dt; if (this.left <= 0) this.next(); }
    if (this.t < 1) { this.t = Math.min(1, this.t + dt / Math.max(this.ease, 0.1)); const k = this.t * this.t * (3 - 2 * this.t), T = STATES[this.to]; for (const n of KEYS) this.v[n] = this.from[n] + (T[n] - this.from[n]) * k; }
    const v = this.v; if (this.realWind != null && this.mode === 'real') v.wind = this.realWind;
    if (this.pinned) { this.apply(dt); return; }
    // đường ướt rất nhanh, khô chậm; nắng và gió làm khô nhanh hơn. Nhựa đường khô trước, vũng nước còn lại lâu nhất
    const dry = (0.5 + (1 - this.sky.night) * (1 - v.over) + v.wind * 0.4) * dt;
    this.wet = clamp(this.wet + (v.rain > 0.02 ? v.rain * dt * 0.14 : -dry / 170), 0, v.rain > 0.02 ? Math.max(this.wet, 0.35 + v.rain) : 1); this.puddle = clamp(this.puddle + (v.rain > 0.2 ? v.rain * dt * 0.022 : -dry / 420), 0, 1);
    this.coat = clamp(this.coat + (v.rain > 0.08 ? dt / 34 : -dt / 60), 0, 1); // dần dần từng người dừng lại mặc áo mưa, tạnh rồi mới cởi
    this.apply(dt);
  }
  apply(dt) {
    const v = this.v, w = this.sky.wx, U = skyU, t = U.uTime.value; w.over = v.over; w.dark = v.dark; w.haze = v.haze; w.mist = v.mist; U.uClouds.value = v.clouds;
    this.windA += Math.sin(t * 0.05) * dt * 0.02; const gust = 0.75 + 0.25 * Math.sin(t * 0.37) * Math.sin(t * 0.19 + 1); U.uWind.value.set(Math.cos(this.windA), Math.sin(this.windA), v.wind * gust);
    U.uRain.value = v.rain; U.uWet.value = this.wet; U.uPuddle.value = this.puddle;
    // chớp: mỗi lần một hai nhịp mềm, cách nhau nhiều giây (không nháy dồn); ai bật "giảm chuyển động" thì không có chớp
    if (v.dark > 0.45 && v.rain > 0.3 && dt > 0) { this.strikeT -= dt; if (this.strikeT <= 0) { this.strikeT = 9 + Math.random() * 16; const near = Math.random(); this.flashPk = 0.25 + near * 0.55; this.flashT = 0; if (this.onThunder) this.onThunder(0.7 + (1 - near) * 4.5, near); } }
    if (this.flashT !== undefined && this.flashT < 1) { this.flashT += dt * 2.2; const x = this.flashT; this.flash = this.calm ? 0 : this.flashPk * Math.max(0, smooth(0, 0.07, x) * Math.exp(-x * 5) + 0.45 * smooth(0.3, 0.36, x) * Math.exp(-(x - 0.3) * 7)); } else this.flash = 0;
    U.uFlash.value = this.flash;
    const R = this.rain; R.visible = v.rain > 0.015; R.geometry.instanceCount = Math.ceil(this.maxDrops * clamp(v.rain * 1.1, 0.03, 1)); this.splash.visible = v.rain > 0.05; this.splash.geometry.setDrawRange(0, Math.ceil(this.maxSplash * clamp(v.rain * 1.2, 0, 1)));
  }

  // Hạt mưa: mỗi hạt là một vệt mảnh trong khối hộp bám theo mắt nhìn, rơi hoàn toàn trên GPU. Hạt tự biết mình nằm dưới mái nhà,
  // mái hiên hay tán cây nhờ trường che phủ, nên đứng trú dưới hiên là thấy màn mưa ở phía ngoài. Gần đèn thì hạt sáng lên.
  build(scene, q) {
    const N = this.maxDrops = q.name === 'high' ? 5200 : q.name === 'medium' ? 3000 : 1100, M = this.maxSplash = q.name === 'high' ? 1500 : q.name === 'medium' ? 800 : 260;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const seed = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) seed[i] = Math.random(); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
    const COVER = `float cover(vec3 p) { vec2 uv = occUV(p.xz), e = abs(uv - 0.5); if (max(e.x, e.y) > 0.49) return 0.0; vec4 h = texture2D(uHgt, uv); return h.r * ${HMAX}.0 > p.y + 0.3 ? (h.g > 0.5 ? 0.6 : 1.0) : 0.0; }`;
    const LIT = 'vec3 rainLight(vec3 p) { return uGroundCol * (0.55 + 0.25 * (1.0 - uNight)) + vec3(0.6, 0.7, 0.9) * uFlash + fieldAt(p.xz) * uLit * exp(-max(p.y - 2.0, 0.0) * 0.28) * 0.55; }';
    this.rain = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: skyU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aSeed; varying vec3 vC; varying vec2 vQ; uniform sampler2D uHgt; ${SKY_GLSL}${FIELD_GLSL}${COVER}${LIT}
        void main(){ vec3 box = vec3(26.0, 15.0, 26.0); float sp = 8.5 + aSeed.w * 2.5; vec3 vel = vec3(uWind.x * uWind.z * 3.2, -sp, uWind.y * uWind.z * 3.2);
          vec3 p = aSeed.xyz * box + vel * uTime; p = cameraPosition + mod(p - cameraPosition, box) - vec3(13.0, 6.0, 13.0); vec3 dir = normalize(vel), v = normalize(p - cameraPosition), sd = normalize(cross(dir, v)); float d = length(p - cameraPosition);
          float len = 0.3 + 0.22 * aSeed.w, wd = 0.0032 + d * 0.00055; vQ = vec2(position.x, position.y); float vis = (1.0 - cover(p)) * step(0.05, p.y) * smoothstep(0.7, 1.8, d);
          vC = rainLight(p) * (0.3 + 0.35 * smoothstep(12.0, 3.0, d)); p += dir * (position.y - 0.5) * len + sd * position.x * wd; gl_Position = vis > 0.3 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `varying vec3 vC; varying vec2 vQ; void main(){ float a = (1.0 - vQ.x * vQ.x) * smoothstep(0.0, 0.3, vQ.y) * smoothstep(1.0, 0.7, vQ.y); gl_FragColor = vec4(vC * 1.6, a * 0.42);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.rain.frustumCulled = false; this.rain.renderOrder = 9; scene.add(this.rain);
    // tia nước bắn lên chỗ hạt mưa chạm đất
    const sg = new THREE.BufferGeometry(), sp = new Float32Array(M * 3); for (let i = 0; i < M * 3; i++) sp[i] = Math.random(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.splash = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: { ...skyU, uPx: { value: 600 } }, transparent: true, depthWrite: false,
      vertexShader: `varying vec4 vC; uniform float uPx; uniform sampler2D uHgt; ${SKY_GLSL}${FIELD_GLSL}${COVER}${LIT}
        void main(){ float ph = uTime * (3.4 + position.z * 1.2) + position.y * 7.0, id = floor(ph), k = fract(ph); vec2 r = vec2(hash12(vec2(id, position.x * 91.7)), hash12(vec2(id + 7.0, position.y * 83.1)));
          vec2 c = cameraPosition.xz, w = c + mod(r * 30.0 + position.xz * 30.0 - c, 30.0) - 15.0; vec3 p = vec3(w.x, 0.1 + 0.14 * k * (1.0 - k) * 2.0, w.y); float vis = 1.0 - cover(vec3(w.x, 0.2, w.y)); vec4 mv = viewMatrix * vec4(p, 1.0);
          vC = vec4(rainLight(p) * 1.5, (1.0 - k) * 0.5 * vis); gl_Position = projectionMatrix * mv; gl_PointSize = vis > 0.3 ? clamp(uPx * (0.035 + 0.07 * k) / -mv.z, 1.0, 26.0) : 0.0; }`,
      fragmentShader: `varying vec4 vC; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q), a = smoothstep(1.0, 0.72, r) * smoothstep(0.3, 0.75, r) * step(q.y, 0.35) + 0.6 * smoothstep(0.35, 0.0, r); if (a < 0.03) discard; gl_FragColor = vec4(vC.rgb, a * vC.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.splash.frustumCulled = false; this.splash.renderOrder = 8; scene.add(this.splash);
  }
}
