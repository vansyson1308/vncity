// Xe máy có sức nặng: bám đường theo từng bánh, chuyển tải khi phanh, trượt rồi cứu được (không bao giờ ngã), giảm xóc trước sau, ổ gà, người ngồi nhún theo trễ.
// Thuần số, đơn vị SI, không three.js: tools/physics_check.mjs chạy đúng tệp này. Số của máy, lốp, gió ở physics.js; ở đây là phần động.
// Nguồn và độ chắc của từng con số: hệ số bám nhựa đường khô, ướt là số có nguồn; đá, sơn, thép, lá là ước lượng (nguồn nào cũng nói trơn hơn, không nguồn nào cho con số xe máy);
// độ cứng lò xo, giảm chấn chọn sao cho xe nhún khoảng 2 lần mỗi giây như số đo của xe máy nhỏ.
import { BIKE, G0, bikeAccel, bikeCurvature, bikeMass } from './physics.js';

const abs = Math.abs, sign = Math.sign, sqrt = Math.sqrt, min = Math.min, max = Math.max, exp = Math.exp;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const CT = { h: 0.6, hPax: 0.68, front: 0.42, frontPax: 0.34, // cao trọng tâm (m), phần tải lên bánh trước khi đứng yên (một mình, có khách)
  share: 0.65, ask: 7.4, // bóp cả hai phanh hết tay: phần lực ở bánh trước, sức hãm người lái đòi (m/s²)
  msF: 59, msR: 81, muF: 12, muR: 14, kF: 9000, kR: 18000, cF: [350, 700], cR: [600, 1150], kT: 130000, travel: 0.08, stop: 160000, Jp: 14 }; // khối trên treo, dưới treo (kg), lò xo (N/m), giảm chấn nén/hồi (N·s/m), lốp, hành trình (m), cao su chặn, quán tính chúc ngửa (kg·m²)
export const WHEEL = { f: 0.63, r: -0.6, R: 0.29 }; // trục bánh trước, sau so với gốc xe (m), bán kính bánh

// ----- mặt đường: hệ số bám [khô, ướt] -----
export const GRIP = { nhua: [0.75, 0.5], da: [0.65, 0.4], son: [0.65, 0.33], thep: [0.55, 0.25], la: [0.6, 0.35] }; // nhựa đường · đá, gạch lát · vạch sơn · nắp cống, song chắn rác · lá rụng
export const gripOf = (mat, wet = 0, pud = 0) => { const [d, w] = GRIP[mat] || GRIP.nhua; return (d + (w - d) * min(1, wet * 1.25)) * (1 - 0.12 * pud); };

// tải hai bánh (N) khi gia tốc dọc a (m/s², dương là tăng tốc)
export function wheelLoads(m, a, pax, out = [0, 0]) { const f = pax ? CT.frontPax : CT.front, h = pax ? CT.hPax : CT.h; out[0] = clamp(m * G0 * f - (m * a * h) / BIKE.wheelbase, 0, m * G0); out[1] = m * G0 - out[0]; return out; }
// Sức hãm lớn nhất (m/s²) khi chia phần p cho phanh trước: bánh nào hết bám trước thì khoá trước, và bánh sau không được nhấc khỏi đường.
export function brakeCap(muF, muR, p, pax) {
  const f = pax ? CT.frontPax : CT.front, k = (pax ? CT.hPax : CT.h) / BIKE.wheelbase, dF = p - muF * k;
  return min(dF > 1e-4 ? (muF * G0 * f) / dF : 1e9, (muR * G0 * (1 - f)) / (1 - p + muR * k), (G0 * (1 - f)) / k);
}

// ----- lái -----
// s: { v, phi góc ngả (dương: sang phải), st tay lái -1..1, yaw, beta góc văng đuôi, x, z, foot giây còn chống chân vì trượt }
// vào: { thr, full, brake 0..1, steer -1..1, share? } · đường: { muF, muR bám dưới bánh trước, sau; slope }
export const newRide = () => ({ v: 0, phi: 0, st: 0, yaw: 0, beta: 0, x: 0, z: 0, foot: 0, ax: 0, aLat: 0, curv: 0, slip: 0, lock: 0, spin: 0 });
const _N = [0, 0];
export function rideStep(s, u, dt, env, pax = false) {
  const m = bikeMass(pax), g = G0, v = s.v, av = abs(v); wheelLoads(m, s.ax, pax, _N);
  const mu = max(0.12, (env.muF * _N[0] + env.muR * _N[1]) / (m * g)), top = mu * g; // bám chung của cả xe theo tải đang đặt lên từng bánh
  // tay lái, ngả xe: người lái biết đường trơn nên chỉ ngả tới mức lốp vừa hết bám; có khách thì ngả chậm hơn
  s.st += (u.steer - s.st) * (1 - exp(-9 * dt)); const roll = BIKE.rollRate * (pax ? 0.8 : 1), lim = min(BIKE.leanMax, Math.atan(mu * 1.02));
  s.phi += clamp((u.steer * lim - s.phi) * 9, -roll, roll) * dt; const k0 = bikeCurvature(v, s.phi, s.st, 9), want = v * v * k0;
  // dọc
  let ax = bikeAccel(v, u.thr, u.full, m, env.slope || 0), lock = 0, spin = 0;
  if (u.brake > 0 && av > 0.01) {
    // đang ngả thì chỗ bám chia cho cả hai; bóp phanh là dựng xe dậy bớt, luôn giành được gần nửa sức bám để hãm (trước đây phanh giữa cua ướt mất sạch)
    const room = max(sqrt(max(0, top * top - min(want * want, top * top))), 0.45 * top * u.brake), cap = min(brakeCap(env.muF, env.muR, u.share ?? CT.share, pax), room), ask = u.brake * CT.ask;
    lock = u.brake > 0.75 && ask > cap ? 1 : 0; ax -= sign(v) * (lock ? cap * 0.92 : min(ask, cap * 0.96)); // bóp vừa tay thì tự nhả đúng lúc sắp khoá; bóp chết phanh thì bánh khoá, bám trượt kém bám đỉnh
  }
  wheelLoads(m, ax, pax, _N); if (ax > 0 && ax * m > env.muR * _N[1]) { spin = 1; ax = (env.muR * 0.9 * _N[1]) / m; }
  // ngang: vòng ma sát, dọc dùng bao nhiêu thì ngang còn bấy nhiêu; đòi quá thì quỹ đạo giãn ra, đuôi văng
  const used = min(0.98, abs(ax) / top), avail = top * sqrt(1 - used * used), over = abs(want) - avail, lat = over > 0 ? sign(want) * avail * 0.96 : want;
  const k = av > 0.5 ? lat / (v * v) : k0;
  const fix = 1 / (u.brake > 0.5 || (spin && u.thr > 0.5) ? 0.9 : 0.3), kick = av > 1.5 ? (over > 0.15 ? (over / av) * sign(want) * 1.2 : 0) + (lock || spin ? 0.9 * sign(s.phi || s.beta || 1) * min(1, abs(s.phi) * 4 + 0.05) : 0) : 0;
  s.beta += (kick - s.beta * fix) * dt; if (abs(s.beta) > 0.38) { s.beta = 0.38 * sign(s.beta); ax -= 2.5 * sign(v); s.foot = 0.45; } else if (abs(s.beta) > 0.2) s.foot = max(s.foot, 0.3); s.foot = max(0, s.foot - dt); // quá 11 độ: thò chân chống; tới 22 độ thì xe chậm hẳn lại, không ngã
  if (over > 0) s.phi *= exp(-dt * 2.2);
  let nv = v + ax * dt; if (u.thr <= 0 && v !== 0 && nv * v <= 0) nv = 0; if (u.thr <= 0 && v === 0 && abs(g * (env.slope || 0)) < g * BIKE.mu * 0.25) nv = 0; // dừng hẳn: chống chân, giữ phanh, dốc cầu cũng không trôi
  s.v = nv; s.yaw -= k * nv * dt; s.x += Math.sin(s.yaw) * nv * dt; s.z += Math.cos(s.yaw) * nv * dt;
  s.ax = (nv - v) / dt; s.aLat = nv * nv * k; s.curv = k; s.lock = lock; s.spin = spin; s.mu = mu;
  s.slip = max(lock, spin * 0.7, clamp(over / 2, 0, 1), min(1, abs(s.beta) * 4)); return s;
}

// ----- giảm xóc: bốn bậc tự do (thân nhún, thân chúc, hai bánh); y là cao độ lệch so với lúc đứng yên -----
export const newSusp = () => ({ y: 0, vy: 0, th: 0, w: 0, yf: 0, vf: 0, yr: 0, vr: 0, Nf: 0, Nr: 0, seat: 0, hit: 0 });
// hf, hr: mặt đường dưới bánh trước, sau (m); ax: gia tốc dọc. seat: gia tốc đứng ở yên sau (m/s²); hit: 1 phuộc trước, 2 phuộc sau chạm cữ
export function suspStep(t, hf, hr, ax, pax, dt) {
  const L = BIKE.wheelbase, msF = CT.msF + (pax ? 10 : 0), msR = CT.msR + (pax ? 48 : 0), M = msF + msR, b = (L * msR) / M, c = L - b, J = CT.Jp + (pax ? 5 : 0), n = max(1, Math.ceil(dt * 480)), h = dt / n, kR = CT.kR * (pax ? 1.2 : 1), hg = pax ? CT.hPax : CT.h, room = CT.travel * 0.6; let hit = 0, seat = 0;
  const dive = (M * ax * hg) / J, sF = (msF + CT.muF) * G0, sR = (msR + CT.muR) * G0;
  for (let i = 0; i < n; i++) {
    const zf = t.y + t.th * b, zr = t.y - t.th * c, df = t.yf - zf, dr = t.yr - zr, uf = t.vf - t.vy - t.w * b, ur = t.vr - t.vy + t.w * c; // df > 0: phuộc nén thêm
    let Ff = CT.kF * df + CT.cF[uf > 0 ? 0 : 1] * uf, Fr = kR * dr + CT.cR[ur > 0 ? 0 : 1] * ur; if (df > room) { Ff += CT.stop * (df - room); hit |= 1; } if (dr > room) { Fr += CT.stop * (dr - room); hit |= 2; }
    const Tf = max(-sF, CT.kT * (hf - t.yf) - 250 * t.vf), Tr = max(-sR, CT.kT * (hr - t.yr) - 250 * t.vr), wy = (Ff * b - Fr * c) / J + dive; // lốp chỉ đẩy, không kéo
    t.vy += ((Ff + Fr) / M) * h; t.w += wy * h; t.vf += ((Tf - Ff) / CT.muF) * h; t.vr += ((Tr - Fr) / CT.muR) * h; t.y += t.vy * h; t.th += t.w * h; t.yf += t.vf * h; t.yr += t.vr * h; t.Nf = Tf + sF; t.Nr = Tr + sR;
    const as = (Ff + Fr) / M - 0.45 * wy; if (abs(as) > abs(seat)) seat = as;
  }
  t.seat = seat; t.hit = hit; return t;
}

// ----- người trên yên: nhún theo trễ, chúi ra trước khi phanh, ngả ra sau khi vọt ga, người nghiêng chậm hơn xe một nhịp -----
export const newBody = () => ({ y: 0, vy: 0, a: 0, va: 0, r: 0, g: 0 });
const BODY = [{ k: 760, c: 26, ka: 60, ca: 9.5, arm: 0.62 }, { k: 600, c: 20, ka: 42, ca: 7, arm: 0.6 }]; // người lái có tay lái để ghì; khách chỉ có eo người trước
export function bodyStep(q, who, seat, ax, phi, dt) {
  const B = BODY[who], n = max(1, Math.ceil(dt * 120)), h = dt / n; let g = 0; for (let i = 0; i < n; i++) { g = max(g, abs(B.k * q.y + B.c * q.vy)); q.vy += (-B.k * q.y - B.c * q.vy - clamp(seat, -40, 40)) * h; q.y += q.vy * h; q.va += (-B.ka * q.a - B.ca * q.va - ax / B.arm) * h; q.a += q.va * h; }
  if (abs(q.y) > 0.05) { q.y = 0.05 * sign(q.y); q.vy *= 0.3; } if (abs(q.a) > 0.3) { q.a = 0.3 * sign(q.a); q.va *= 0.3; } // a > 0: chúi ra trước
  q.g = g / G0; // cú xóc người ngồi chịu (g), đã qua đệm yên
  q.r += (phi - q.r) * (1 - exp(-(who ? 5 : 8) * dt)); return q;
}

// Bánh bán kính R lăn qua một chỗ lún dài 2·half, sâu deep; u: quãng dọc tính từ giữa hố. Bánh tròn nên tụt dần theo cung chứ không rơi thẳng, hố hẹp hơn bánh thì không chạm đáy.
export function dipAt(u, half, deep, R = WHEEL.R) { const d = half - abs(u); return d <= 0 ? 0 : -min(deep, d >= R ? R : R - sqrt(R * R - d * d)); }

// ----- tay người: phím bấm là bật tắt, tay thật thì bóp dần; cần ảo thì rung nhẹ, đẩy lệch -----
export const newHand = () => ({ thr: 0, brake: 0, hold: 0 });
// inp: { thr, brake: 0 | 'vua' lượng 0..1 | gấp }, trả về lực tay sau khi đã bóp dần. S giữ lâu thì bóp sâu hơn.
export function handStep(h, thr, soft, hard, dt) {
  const to = (v, t, up, down) => (t > v ? min(t, v + up * dt) : max(t, v - down * dt)); h.hold = soft > 0 ? h.hold + dt : 0;
  h.thr = to(h.thr, thr, 3.5, 9); h.brake = to(h.brake, hard ? 1 : soft * clamp(0.3 + (h.hold - 0.5) * 0.35, 0.3, 0.62), hard ? 7 : 1.6, 8); return h;
}
// Cần ảo: bỏ vùng run tay quanh giữa, đẩy nhẹ thì rẽ nhẹ; chạy nhanh thì dịu bớt để ngón cái không quật xe. Tay cầm, bàn phím đi thẳng.
export function thumbSteer(x, v) { const a = abs(x), t = clamp((a - 0.12) / 0.82, 0, 1), k = 1 - 0.35 * clamp((abs(v) - 6) / 10, 0, 1); return sign(x) * (0.35 * t + 0.65 * t * t) * k; }
// Đẩy cần chéo thì ga không được tụt theo tay lái
export const thumbThrottle = (y, x) => (y <= 0.12 ? 0 : clamp(((y - 0.12) / 0.6) * (1 + 0.5 * abs(x)), 0, 1));
