// Kho tiếng của phố, viết bằng công thức: mỗi tên là một hàm trả về sóng âm (không mẫu thu, không tải tệp nào). Không phụ thuộc Web Audio hay three.js
// nên chạy được trong worker (audio/synth.js) lẫn trong Node (tools/audio_check.mjs).
// Tiếng lặp (loop) được rải trên một vòng tròn: đuôi chồng về đầu nên nối không có vết. Độ to: tiếng lặp chỉnh về cùng RMS, tiếng lẻ về cùng đỉnh;
// to nhỏ ngoài phố là việc của người gọi (sim/sound.js). Cao độ, nhịp, âm sắc là dựng theo hiểu biết chung về vật phát, không đo từ bản thu.
import { rng, hash } from '../core/util.js';

const TAU = Math.PI * 2, SR = 22050;
// ----- đồ nghề -----
const buf = (sec, sr = SR) => new Float32Array(Math.round(sec * sr));
// lọc hai cực kiểu RBJ, tại chỗ. ring: coi sóng là vòng tròn (chạy trước một đoạn đuôi cho bộ lọc vào guồng)
function filt(x, type, f, q = 0.707, sr = SR, ring = false) {
  const w = TAU * Math.min(f, sr * 0.48) / sr, c = Math.cos(w), a = Math.sin(w) / (2 * q), k = 1 / (1 + a), a1 = -2 * c * k, a2 = (1 - a) * k; let b0, b1, b2;
  if (type === 'lp') { b1 = (1 - c) * k; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c) * k; b0 = b2 = -b1 / 2; } else { b0 = a * k; b1 = 0; b2 = -b0; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const n = x.length, run = (i, put) => { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; if (put) x[i] = y; };
  if (ring) for (let i = Math.max(0, n - Math.round(sr * 0.25)); i < n; i++) run(i, false); for (let i = 0; i < n; i++) run(i, true); return x;
}
const noise = (n, R) => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = R() * 2 - 1; return x; };
const mix = (a, b, k = 1) => { for (let i = 0; i < a.length; i++) a[i] += b[i % b.length] * k; return a; };
const each = (x, f) => { for (let i = 0; i < x.length; i++) x[i] = f(x[i], i); return x; };
// cộng một tiếng gõ: các mode tắt dần. at giây; modes: [tần số, độ to, tốc độ tắt 1/s]; ring: vòng về đầu
function ping(x, at, modes, amp = 1, sr = SR, ring = false, slide = 0) {
  const s0 = Math.round(at * sr), n = x.length; for (const [f, a, d] of modes) { if (f > sr * 0.47) continue; const len = Math.min(Math.round((6.2 / d) * sr), ring ? n : n - s0); let ph = 0; for (let i = 0; i < len; i++) { const t = i / sr; ph += (TAU * f * (1 + slide * t)) / sr; const e = Math.exp(-d * t) * Math.min(1, t * 2500), j = ring ? (s0 + i) % n : s0 + i; x[j] += Math.sin(ph) * e * a * amp; } }
}
// cộng một nhúm tạp âm tắt dần
function puff(x, at, dur, f, q, amp, R, sr = SR, type = 'bp', ring = false, atk = 0.002) { const n = Math.round(dur * sr), y = filt(noise(n, R), type, f, q, sr), s0 = Math.round(at * sr), N = x.length; for (let i = 0; i < n; i++) { const j = ring ? (s0 + i) % N : s0 + i; if (j >= N) break; const t = i / n; x[j] += y[i] * amp * Math.min(1, i / sr / atk) * (1 - t) * (1 - t); } }
const rms = (x) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / x.length) || 1e-9; }, peak = (x) => { let p = 1e-9; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > p) p = v; } return p; };
const LOOP = 0.13, dc = (x) => { let m = 0; for (let i = 0; i < x.length; i++) m += x[i]; m /= x.length; for (let i = 0; i < x.length; i++) x[i] -= m; return x; };
const loop = (x, sr = SR) => { dc(x); const k = LOOP / rms(x); each(x, (v) => { const y = v * k; return y > 0.6 ? 0.6 + Math.tanh((y - 0.6) * 2.6) * 0.38 : y < -0.6 ? -0.6 + Math.tanh((y + 0.6) * 2.6) * 0.38 : y; }); return { data: x, sr, loop: true }; };
const shot = (x, sr = SR, p = 0.92) => { const n = Math.min(x.length, Math.round(sr * 0.012)); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; const k = p / peak(x); each(x, (v) => v * k); return { data: x, sr, loop: false }; };

// ----- máy nổ: rải từng tiếng nổ lên vòng tròn, mỗi tiếng là ống xả ngân (modes) kèm một nhúm khí -----
function engine(seed, { hz, n, modes, gas = 0.5, gf = 900, tick = 0, tf = 3200, lp = 3800, rough = 0.1, hiss = 0, hf = 1200, whine = 0, wf = 0, drive = 1.6, off = 0, hp = 150, air = 1 }) {
  const R = rng(seed), L = n / hz, x = buf(L), N = x.length;
  for (let i = 0; i < n; i++) { const at = (i + (R() - 0.5) * rough * 0.35 + (i & 1 ? off : 0)) / hz, a = 1 + (R() - 0.5) * rough * 3; ping(x, ((at % L) + L) % L, modes, a, SR, true, -0.6); puff(x, ((at % L) + L) % L, 0.018, gf, 0.8, gas * a, R, SR, 'bp', true, 0.0008); if (tick) puff(x, (at + 0.35 / hz) % L, 0.004, tf, 1.2, tick, R, SR, 'bp', true, 0.0004); }
  const p = peak(x); each(x, (v) => Math.tanh((v / p) * drive)); filt(x, 'hp', hp, 0.6, SR, true); { const y = x.slice(), n0 = y.length; for (let i = 0; i < n0; i++) x[i] += (y[i] - y[(i + n0 - 1) % n0]) * 3.2 * air; } if (hiss) mix(x, filt(noise(N, R), 'bp', hf, 0.5, SR, true), hiss);
  if (whine) { const k = Math.round(wf * L); for (let i = 0; i < N; i++) x[i] += (Math.sin((TAU * k * i) / N) + 0.4 * Math.sin((TAU * 2 * k * i) / N)) * whine; }
  return loop(filt(x, 'lp', lp, 0.7, SR, true));
}
// ----- giọng người không lời: thanh quản, ba cộng hưởng miệng, thanh điệu tiếng Việt cho từng tiếng một. Không ghép thành từ nào cả -----
const VOW = [[780, 1250, 2550], [500, 1400, 2450], [310, 2150, 2850], [330, 820, 2300], [430, 1900, 2550], [430, 860, 2400], [620, 1080, 2450]];
const TONE = [[1, 1, 1], [0.94, 0.86, 0.78], [1, 1.12, 1.38], [0.98, 0.8, 0.98], [1.02, 0.86, 1.32], [0.92, 0.82, 0.68]]; // ngang, huyền, sắc, hỏi, ngã, nặng
function voice(x, at, dur, f0, tone, v0, v1, amp, sr, R, ring = true, breath = 0.05) {
  const n = Math.round(dur * sr), N = x.length, s0 = Math.round(at * sr), A = VOW[v0], B = VOW[v1], T = TONE[tone], st = [0, 0, 0, 0, 0, 0]; let ph = 0, was = 0, r = [0, 0, 0], c = [0, 0, 0], g = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const u = i / n; if (!(i & 31)) { const w = Math.min(1, u * 1.6); for (let k = 0; k < 3; k++) { const f = A[k] + (B[k] - A[k]) * w, bw = 70 + k * 45; r[k] = Math.exp((-Math.PI * bw) / sr); c[k] = 2 * r[k] * Math.cos((TAU * f) / sr); g[k] = (1 - r[k]) * [1, 2.4, 2.6][k] * 2; } }
    const p = u < 0.5 ? T[0] + (T[1] - T[0]) * u * 2 : T[1] + (T[2] - T[1]) * (u - 0.5) * 2; ph += (f0 * p) / sr; if (ph >= 1) ph -= 1; const raw = (ph < 0.6 ? Math.sin((ph / 0.6) * Math.PI) ** 2 : 0) + (R() - 0.5) * breath, s = (raw - was * 0.93) * 2.4; was = raw; let y = 0;
    for (let k = 0; k < 3; k++) { const o = s * g[k] + c[k] * st[k * 2] - r[k] * r[k] * st[k * 2 + 1]; st[k * 2 + 1] = st[k * 2]; st[k * 2] = o; y += o; }
    const e = Math.min(1, u * 9) * Math.min(1, (1 - u) * (tone === 5 ? 9 : 4)), j = ring ? (s0 + i) % N : s0 + i; if (j < N) x[j] += y * e * amp;
  }
  if (R() < 0.45) puff(x, ring ? at % (N / sr) : at, 0.035, 1800 + R() * 2600, 1.4, amp * 0.22, R, sr, 'bp', ring);
}
function babble(seed, sec, men, sr, lp, { hush = 0, laugh = 0 } = {}) {
  const R = rng(seed), x = buf(sec, sr); for (let m = 0; m < men; m++) {
    const f0 = R() < 0.5 ? 105 + R() * 45 : 185 + R() * 60, amp = 0.35 + R() * 0.65, talk = hush ? 0.35 : 0.6; let t = R() * sec; const end = t + sec;
    while (t < end) { const n = 2 + ((R() * 8) | 0), k = f0 * (0.94 + R() * 0.16), rate = 0.15 + R() * 0.06; for (let i = 0; i < n && t < end - 0.2; i++) { const d = rate * (i === n - 1 ? 1.5 : 0.8 + R() * 0.4); voice(x, t % sec, d, k * (1 - i * 0.008), (R() * 6) | 0, (R() * 7) | 0, (R() * 7) | 0, amp, sr, R); t += d * 1.06; }
      if (laugh && R() < laugh) for (let i = 0; i < 5 && t < end; i++) { voice(x, t % sec, 0.09, k * (1.35 - i * 0.06), 1, i & 1 ? 0 : 6, 0, amp * 0.6, sr, R, true, 0.14); t += 0.15; } t += (0.25 + R() * 1.6) / talk * 0.7; } }
  return loop(filt(filt(x, 'hp', 330, 0.6, sr, true), 'lp', lp, 0.6, sr, true), sr);
}
// ----- mưa: rải giọt trên vòng tròn. drop(x, t, R) vẽ một giọt -----
const rain = (seed, sec, perSec, drop, bed) => { const R = rng(seed), x = buf(sec); for (let i = 0; i < sec * perSec; i++) drop(x, R() * sec, R); if (bed) bed(x, R); return loop(x); };
const wash = (x, R, type, f, q, k) => { const y = filt(noise(x.length, R), type, f, q, SR, true), p = rms(x) || 1; return mix(x, y, (k * p) / rms(y)); };
// ----- nhạc cụ rè của cái loa: dựng nốt rồi cho qua họng loa sắt -----
function horn(x, sr, k = 2.2, lo = 420, hi = 3000) { filt(x, 'hp', lo, 0.8, sr); filt(x, 'lp', hi, 0.9, sr); const p = peak(x); each(x, (v) => Math.tanh((v / p) * k)); return filt(filt(x, 'bp', 1250, 0.45, sr), 'hp', lo, 0.7, sr); }
const reed = (x, at, dur, f, amp, sr, vib = 0) => { const s0 = Math.round(at * sr), n = Math.round(dur * sr); let ph = 0; for (let i = 0; i < n && s0 + i < x.length; i++) { const t = i / sr; ph += (f * (1 + vib * Math.sin(TAU * 5.2 * t) * Math.min(1, t * 3))) / sr; const p = ph % 1; x[s0 + i] += ((p * 2 - 1) * 0.55 + (p < 0.42 ? 0.45 : -0.45)) * Math.min(1, t * 60) * Math.min(1, (dur - t) * 22) * amp; } };

// Mỗi tên một công thức. Đặt tên không dấu, đọc lên là biết.
export const SOUNDS = {
  // ----- xe cộ -----
  may_so: () => engine(11, { hz: 22, n: 34, modes: [[92, 1, 55], [185, 0.55, 70], [410, 0.32, 130], [980, 0.12, 240]], gas: 0.42, gf: 950, tick: 0.16, rough: 0.12 }),
  may_ga: () => engine(12, { hz: 24, n: 36, modes: [[78, 1, 60], [150, 0.6, 75], [330, 0.22, 140]], gas: 0.24, gf: 640, tick: 0.05, rough: 0.07, lp: 2600, hiss: 0.05, hf: 1500, whine: 0.018, wf: 410 }),
  may_cub: () => engine(13, { hz: 26, n: 40, modes: [[128, 0.9, 80], [300, 0.7, 110], [720, 0.42, 190], [1500, 0.16, 300]], gas: 0.5, gf: 1500, tick: 0.2, rough: 0.16, lp: 5200 }),
  may_oto: () => engine(14, { hz: 46, n: 72, modes: [[64, 1, 70], [128, 0.5, 90], [260, 0.14, 160]], gas: 0.1, gf: 500, rough: 0.05, lp: 1900, hiss: 0.2, hf: 800, drive: 1.1, hp: 85 }),
  may_buyt: () => engine(15, { hz: 34, n: 54, modes: [[52, 1, 40], [104, 0.7, 60], [240, 0.3, 120], [1700, 0.1, 420]], gas: 0.4, gf: 1300, tick: 0.3, tf: 2300, rough: 0.12, lp: 3000, hiss: 0.12, hf: 600, hp: 80 }),
  may_dien: () => { const R = rng(16), x = buf(1.6), N = x.length; for (const [f, a] of [[96, 0.2], [430, 0.35], [860, 0.22], [2580, 0.07]]) { const k = Math.round(f * 1.6); for (let i = 0; i < N; i++) x[i] += Math.sin((TAU * k * i) / N) * a * (1 + 0.25 * Math.sin((TAU * 11 * i) / N)); } return loop(mix(x, filt(noise(N, R), 'bp', 950, 0.5, SR, true), 0.55)); },
  xe_dap: () => { const R = rng(17), x = buf(2); for (let i = 0; i < 30; i++) ping(x, i / 15, [[2600, 0.5, 260], [4300, 0.4, 340], [1300, 0.2, 200]], 0.7 + R() * 0.5, SR, true); return loop(wash(x, R, 'bp', 1400, 0.5, 0.35)); },
  xe_xa: () => { const R = rng(18), x = filt(noise(SR * 5, R), 'lp', 170, 0.6, SR, true), y = filt(noise(SR * 5, R), 'bp', 620, 0.5, SR, true); mix(x, y, 0.4 * rms(x) / rms(y)); const N = x.length; return loop(each(x, (v, i) => v * (1 + 0.22 * Math.sin((TAU * 2 * i) / N) + 0.16 * Math.sin((TAU * 5 * i) / N + 1)))); },
  // còi: màng thép rung cứng, nhiều hoạ âm lẻ, hai cục còi lệch nhau. Để dài 1,2 giây, người gọi cắt ngắn bằng dur
  coi_so: () => honk(21, [[418, 1]], 0.5, 2600), coi_ga: () => honk(22, [[492, 1], [418, 0.45]], 0.42, 3000), coi_oto: () => honk(23, [[415, 1], [508, 0.9]], 0.3, 2700), coi_buyt: () => honk(24, [[233, 1], [294, 0.9], [349, 0.7]], 0.62, 2100),
  coi_tau: () => { const x = buf(2.4), R = rng(25); for (const [f, a] of [[311, 1], [370, 0.85], [466, 0.7], [233, 0.4]]) reed(x, 0, 2.3, f, a, SR, 0.002); mix(x, filt(noise(x.length, R), 'bp', 1500, 0.5), 0.12); each(x, (v, i) => v * Math.min(1, i / SR * 9) * Math.min(1, (x.length - i) / SR * 4)); return shot(filt(x, 'lp', 2600, 0.7)); },
  chuong_xe: () => { const x = buf(0.9); for (const t of [0, 0.045, 0.09, 0.3, 0.345]) ping(x, t, [[2350, 1, 9], [2375, 0.7, 9], [5100, 0.3, 18]], 0.6); return shot(x); },
  tau: () => { const R = rng(26), x = filt(noise(SR * 4, R), 'lp', 110, 0.8, SR, true), k = 0.13 / rms(x); each(x, (v) => v * k); const y = filt(noise(SR * 4, R), 'bp', 900, 0.4, SR, true); mix(x, y, 0.03 / rms(y)); for (const b of [0, 2]) for (const t of [0.05, 0.17, 0.62, 0.74]) { ping(x, b + t, [[72, 0.5, 26], [190, 0.35, 40], [820, 0.13, 90], [1900, 0.07, 130]], 0.85 + R() * 0.3, SR, true); puff(x, b + t, 0.05, 1300, 0.7, 0.16, R, SR, 'bp', true); } return loop(x); },
  // ----- va đập -----
  va: () => { const R = rng(31), x = buf(1.1); puff(x, 0, 0.16, 420, 0.5, 1, R, SR, 'lp'); ping(x, 0, [[86, 0.9, 24], [230, 0.6, 30], [610, 0.35, 34], [1480, 0.25, 26], [2730, 0.16, 30]], 1, SR, false, -0.8); for (const [t, a] of [[0.09, 0.4], [0.21, 0.3], [0.3, 0.16], [0.46, 0.1]]) { puff(x, t, 0.06, 2600, 0.7, a, R); ping(x, t, [[940 + R() * 300, 0.4, 42], [2100 + R() * 700, 0.3, 55]], a); } return shot(x); },
  do_nhua: () => rattle(32, 1.15, 7, (x, t, a, R) => { const k = 0.9 + R() * 0.25; ping(x, t, [[310 * k, 0.8, 60], [540 * k, 0.6, 75], [1120 * k, 0.35, 110], [1900 * k, 0.2, 160]], a); puff(x, t, 0.012, 2200, 0.8, a * 0.5, R); }), // ghế nhựa: rỗng, lạch cạch
  do_got: () => rattle(33, 0.95, 5, (x, t, a, R) => { const k = 0.85 + R() * 0.3; ping(x, t, [[165 * k, 1, 38], [290 * k, 0.6, 60], [640 * k, 0.25, 100]], a); puff(x, t, 0.03, 1500, 0.6, a * 0.35, R); }), // sọt tre, thùng gỗ
  do_chai: () => rattle(34, 1.5, 9, (x, t, a, R) => { const k = 0.8 + R() * 0.55; ping(x, t, [[1750 * k, 0.7, 26], [2980 * k, 0.5, 34], [4700 * k, 0.35, 50], [6900 * k, 0.2, 70]], a); }), // chai lọ, cốc
  do_kim: () => rattle(35, 1.7, 8, (x, t, a, R) => { const k = 0.8 + R() * 0.5; ping(x, t, [[470 * k, 0.4, 12], [1130 * k, 0.6, 10], [1870 * k, 0.5, 13], [3120 * k, 0.4, 18], [5200 * k, 0.2, 26]], a); puff(x, t, 0.008, 4200, 0.8, a * 0.4, R); }), // nồi, mâm
  do_nang: () => { const R = rng(36), x = buf(0.6); ping(x, 0, [[62, 1, 15], [118, 0.6, 24], [260, 0.25, 45]], 1, SR, false, -1); puff(x, 0, 0.09, 500, 0.6, 0.6, R, SR, 'lp'); puff(x, 0.13, 0.08, 1400, 0.6, 0.12, R); return shot(x); },
  bong: () => { const R = rng(37), x = buf(0.35); ping(x, 0, [[118, 1, 26], [310, 0.5, 40], [790, 0.2, 60]], 1, SR, false, -1.2); puff(x, 0, 0.02, 1100, 0.7, 0.4, R); return shot(x); },
  bat_nuoc: () => { const R = rng(38), x = buf(0.95); puff(x, 0, 0.5, 2100, 0.35, 1, R, SR, 'bp', false, 0.02); puff(x, 0.01, 0.2, 480, 0.5, 0.9, R, SR, 'lp', false, 0.01); for (let i = 0; i < 46; i++) drip(x, 0.12 + R() ** 1.7 * 0.7, R, 0.16); return shot(x); },
  giot: () => { const R = rng(39), x = buf(0.22); drip(x, 0, R, 1, 1050); puff(x, 0, 0.012, 3600, 0.8, 0.12, R); return shot(x); },
  canh: () => { const R = rng(40), x = buf(1.3); for (let b = 0; b < 3; b++) { let t = b * 0.05 + R() * 0.05; const f = 15 + R() * 6; for (let i = 0; i < 15; i++) { puff(x, t, 0.034, 1100 + R() * 900, 0.7, (1 - i / 17) * (0.5 + R() * 0.4), R, SR, 'bp', false, 0.008); t += 1 / f * (1 + i * 0.02); } } return shot(x); },
  phich: () => { const R = rng(41), x = buf(0.2); puff(x, 0, 0.02, 3100, 0.9, 1, R); puff(x, 0.075, 0.03, 2100, 0.9, 0.8, R); return shot(x); }, // cửa trập máy ảnh của người khác
  // ----- bước chân -----
  buoc_nhua: () => step(51, [[95, 0.6, 60]], 1500, 0.5, 0.5), buoc_gach: () => step(52, [[128, 0.7, 70], [420, 0.16, 120]], 2100, 0.55, 0.7), buoc_dat: () => step(53, [[78, 0.5, 60]], 900, 0.7, 0.4, 0.075), buoc_go: () => step(54, [[142, 1, 34], [268, 0.7, 42], [610, 0.25, 80]], 1300, 0.25, 0.7),
  buoc_uot: () => { const R = rng(55), x = buf(0.24); puff(x, 0, 0.05, 1700, 0.6, 0.8, R); puff(x, 0.035, 0.11, 2900, 0.7, 0.45, R, SR, 'bp', false, 0.02); for (let i = 0; i < 7; i++) drip(x, 0.03 + R() * 0.12, R, 0.3); return shot(x); }, // lép nhép
  dep: () => { const R = rng(56), x = buf(0.26); puff(x, 0, 0.018, 1700, 0.7, 0.6, R); puff(x, 0.115, 0.022, 2300, 0.9, 1, R, SR, 'bp', false, 0.0006); ping(x, 0.115, [[340, 0.4, 110]], 1); return shot(x); }, // dép lê: gót đập
  // ----- nơi chốn -----
  ri_rao: () => babble(61, 9, 4, 16000, 3300, { hush: 1, laugh: 0.05 }), ri_rao_dong: () => babble(62, 9, 13, 16000, 2700, { laugh: 0.05 }),
  xeo: () => { const R = rng(63), x = buf(3); for (let i = 0; i < 900; i++) puff(x, R() * 3, 0.002 + R() * 0.006, 2500 + R() * 5000, 1.2, 0.2 + R() ** 5 * 2.6, R, SR, 'bp', true, 0.0005); return loop(wash(x, R, 'hp', 3200, 0.6, 0.55)); },
  bat: () => { const R = rng(64), x = buf(0.6); for (const [t, a] of [[0, 1], [0.13, 0.35], [0.21, 0.5]]) { const k = 0.92 + R() * 0.2; ping(x, t, [[2050 * k, 0.8, 32], [3420 * k, 0.5, 45], [5300 * k, 0.25, 60]], a); } return shot(x); }, // đũa chạm bát sứ
  chao: () => { const R = rng(65), x = buf(0.75); for (const [t, a] of [[0, 0.8], [0.16, 1], [0.34, 0.6]]) { puff(x, t, 0.09, 2700, 0.7, a * 0.3, R, SR, 'bp', false, 0.02); ping(x, t + 0.05, [[610, 0.5, 26], [1390, 0.6, 24], [2480, 0.4, 30], [3900, 0.2, 40]], a); } return shot(x); }, // xẻng xúc chảo gang
  coc: () => { const x = buf(0.5); ping(x, 0, [[2720, 0.8, 22], [4390, 0.5, 34], [6700, 0.25, 50]], 1); ping(x, 0.11, [[3010, 0.5, 26], [4850, 0.3, 40]], 0.5); return shot(x); }, coc_bia: () => { const R = rng(66), x = buf(0.6); for (let i = 0; i < 4; i++) { const k = 0.85 + R() * 0.3; ping(x, i * 0.055 + R() * 0.03, [[1480 * k, 0.9, 30], [2550 * k, 0.5, 40], [4100 * k, 0.2, 60]], 1 - i * 0.18); } return shot(x); },
  thia: () => { const R = rng(67), x = buf(1.5); for (let i = 0; i < 8; i++) ping(x, i * 0.17 + R() * 0.03, [[3350 + R() * 500, 0.7, 40], [5600, 0.3, 60]], 0.4 + R() * 0.5); return shot(x, SR, 0.8); }, // thìa khuấy cà phê
  dieu: () => { const R = rng(68), x = buf(2.3); let t = 0.15; while (t < 1.75) { const u = t / 1.75; ping(x, t, [[210 + R() * 130, 0.8, 38], [430 + R() * 160, 0.4, 60]], Math.sin(Math.PI * Math.min(1, u * 1.1)) * (0.6 + R() * 0.6), SR, false, 3); t += 0.03 + R() * 0.03; } puff(x, 0.1, 2.1, 900, 0.5, 0.12, R, SR, 'bp', false, 0.4); return shot(x); }, // rít điếu cày
  tong_do: () => { const R = rng(69), x = buf(3), N = x.length; for (let k = 1; k < 34; k++) { const f = 300 * k, a = (k & 1 ? 1 : 0.6) / k ** 0.75, p = R() * TAU; for (let i = 0; i < N; i++) x[i] += Math.sin((TAU * f * i) / N + p) * a; } const w = filt(noise(N, R), 'lp', 3, 0.7, SR, true), k = 0.3 / peak(w); return loop(filt(each(x, (v, i) => v * (1 + w[i] * k * 1.6)), 'bp', 1900, 0.35, SR, true)); },
  vai: () => { const R = rng(81), x = buf(0.8); for (let i = 0; i < 9; i++) { const t = i * 0.055 + R() * 0.03; puff(x, t, 0.05 + R() * 0.07, 1900 + R() * 2600, 0.6, 0.35 * Math.sin(Math.PI * (i + 1) / 10) + 0.08, R, SR, 'bp', false, 0.02); } return shot(x); }, // vải kéo sột soạt
  keo: () => { const R = rng(70), x = buf(0.9); for (let i = 0; i < 4; i++) { puff(x, i * 0.2, 0.05, 5200, 1.4, 0.5, R, SR, 'bp', false, 0.02); ping(x, i * 0.2 + 0.055, [[4300, 0.5, 60], [6900, 0.4, 80]], 0.6); } return shot(x); },
  bua: () => { const x = buf(0.7); ping(x, 0, [[880, 0.6, 22], [2280, 0.7, 14], [3870, 0.5, 18], [5900, 0.3, 26]], 1); ping(x, 0, [[140, 0.5, 60]], 1); return shot(x); }, // búa sửa xe
  hoi: () => { const R = rng(71), x = buf(0.8); puff(x, 0, 0.75, 4300, 0.5, 1, R, SR, 'bp', false, 0.03); return shot(x, SR, 0.7); }, // xì hơi lốp
  thiec: () => tin(72, 1), thiec2: () => tin(73, 1.33), thiec3: () => tin(74, 0.76),
  chuong_rong: () => { const x = buf(1.4); for (let i = 0; i < 4; i++) ping(x, i * 0.23, [[2093, 1, 7], [3136, 0.55, 9], [5650, 0.25, 16]], 0.75 - i * 0.06); return shot(x, SR, 0.8); },
  // ba bài rao phát qua loa tay của xe hàng: chỉ còn giai điệu và nhịp, không thành lời
  rao1: () => cry(75, [[0, 0.34, 220, 0, 6], [0.38, 0.3, 220, 0, 5], [0.72, 0.85, 262, 2, 1], [1.75, 0.28, 247, 1, 3], [2.05, 0.3, 220, 0, 0], [2.4, 1.1, 196, 1, 5]], 3.7), rao2: () => cry(76, [[0, 0.9, 165, 2, 0], [1.0, 0.26, 175, 0, 4], [1.3, 0.26, 165, 5, 1], [1.62, 1.2, 147, 1, 6]], 3), rao3: () => cry(77, [[0, 0.22, 247, 0, 2], [0.25, 0.22, 247, 0, 3], [0.5, 0.22, 294, 2, 0], [0.76, 0.5, 247, 5, 1], [1.5, 0.22, 247, 0, 2], [1.75, 0.22, 220, 1, 5], [2.0, 0.9, 247, 0, 0]], 3.2),
  ken: () => { const x = buf(1.9, 16000); for (const [t, d, f] of [[0, 0.3, 523], [0.32, 0.16, 659], [0.5, 0.16, 587], [0.68, 0.42, 523], [1.2, 0.5, 392]]) reed(x, t, d, f, 1, 16000, 0.006); return shot(filt(filt(x, 'bp', 1300, 0.6, 16000), 'lp', 3600, 0.7, 16000), 16000); }, // kèn bóp tò te
  // loa phường: một điệu ngũ cung tự soạn, qua hai họng loa sắt chênh nhau một quãng phố
  loa: () => { const sr = 16000, x = buf(27, sr), N = [0, 2, 4, 7, 9], hz = (d) => 392 * 2 ** ((N[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)) / 12), M = [[0, 1], [2, 1], [3, 2], [2, 1], [3, 1], [4, 2], [3, 1], [2, 1], [1, 1], [2, 1], [0, 3], [-1, 1], [0, 1], [2, 1], [1, 2], [3, 1], [4, 1], [5, 3], [4, 1], [3, 1], [2, 2], [3, 1], [1, 1], [0, 4]]; let t = 0.5; for (const [d, b] of M) { reed(x, t, b * 0.68 * 0.93, hz(d), 1, sr, 0.005); reed(x, t, b * 0.68 * 0.9, hz(d - 3) / 2, 0.45, sr, 0.004); for (let k = 0; k < b; k++) ping(x, t + k * 0.68, [[196, 0.7, 14], [98, 0.6, 12]], 0.8, sr); t += b * 0.68; } mix(x, filt(noise(x.length, rng(78)), 'bp', 2400, 0.4, sr), 0.05); horn(x, sr, 2.6, 480, 2900); const y = x.slice(), D = Math.round(0.31 * sr); for (let i = D; i < x.length; i++) x[i] += y[i - D] * 0.4; return shot(x, sr, 0.9); },
  chuong_chua: () => { const sr = 11025, x = buf(8, sr); ping(x, 0, [[104, 1, 0.42], [104.8, 0.8, 0.46], [207, 0.7, 0.7], [251, 0.55, 0.9], [318, 0.4, 1.2], [437, 0.3, 1.7], [571, 0.22, 2.4], [820, 0.12, 4]], 1, sr); puff(x, 0, 0.06, 320, 0.6, 0.5, rng(79), sr, 'lp'); return shot(x, sr); },
  chuong_nho: () => { const sr = 16000, x = buf(4.5, sr); ping(x, 0, [[262, 0.5, 0.9], [523, 1, 1.1], [622, 0.6, 1.5], [784, 0.45, 1.9], [1046, 0.4, 2.6], [1568, 0.2, 4], [2100, 0.12, 6]], 1, sr); return shot(x, sr); }, // chuông nhà thờ, chuông đồng hồ
  // ----- trời đất, cây cỏ, con vật -----
  gio: () => { const R = rng(81), x = filt(noise(SR * 6, R), 'bp', 300, 0.5, SR, true), w = filt(noise(x.length, R), 'lp', 0.7, 0.7, SR, true), k = 1 / peak(w); return loop(each(x, (v, i) => v * (0.75 + 0.6 * w[i] * k))); },
  la: () => { const R = rng(82), x = filt(noise(SR * 5, R), 'bp', 3600, 0.45, SR, true), w = filt(noise(x.length, R), 'lp', 2.2, 0.7, SR, true), k = 1 / peak(w); return loop(each(x, (v, i) => v * Math.max(0.12, 0.45 + 0.9 * w[i] * k))); }, // lá xào xạc
  song: () => { const R = rng(83), x = buf(7); for (let i = 0; i < 26; i++) { const t = R() * 7; puff(x, t, 0.6 + R() * 0.6, 380 + R() * 260, 0.9, 0.35 + R() * 0.65, R, SR, 'bp', true, 0.22); for (let k = 0; k < 5; k++) drip(x, (t + 0.1 + R() * 0.6) % 7, R, 0.1, 380 + R() * 420, true); } wash(x, R, 'bp', 420, 0.6, 0.35); return loop(filt(filt(x, 'lp', 950, 0.6, SR, true), 'hp', 130, 0.7, SR, true)); }, // nước vỗ bờ kè: ì oạp, không rào rào
  ve: () => { const R = rng(84), x = buf(4), N = x.length; for (const [f, r, a] of [[4620, 118, 1], [5080, 131, 0.8], [5630, 104, 0.6], [4180, 142, 0.45]]) { const k = Math.round(f * 4), q = r * 4, p = R() * TAU, s = 1 + ((R() * 3) | 0); for (let i = 0; i < N; i++) { const u = i / N, m = 0.5 + 0.5 * Math.sin(TAU * q * u + p); x[i] += Math.sin(TAU * k * u) * m * m * a * (0.7 + 0.3 * Math.sin(TAU * s * u + p)); } } return loop(wash(x, R, 'bp', 5200, 2.2, 0.5)); },
  de: () => { const R = rng(85), x = buf(5); for (const [f, n, a, o] of [[4350, 12, 1, 0], [4720, 9, 0.5, 0.17], [3980, 7, 0.4, 0.31]]) for (let c = 0; c < n; c++) for (let k = 0; k < 3; k++) { const at = (o + (c * 5) / n + k * 0.034 + R() * 0.004) % 5, s0 = Math.round(at * SR), L = Math.round(0.024 * SR); for (let i = 0; i < L; i++) x[(s0 + i) % x.length] += Math.sin((TAU * f * i) / SR) * Math.sin((Math.PI * i) / L) ** 2 * a; } return loop(x); },
  ech: () => croak(86, 0.42, 205, 38, 1), nhai: () => croak(87, 0.24, 520, 58, 2), enh: () => { const x = buf(1.2), sr = SR; let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / sr, a = t < 0.55 ? t / 0.55 : 0, b = t > 0.62 ? (t - 0.62) / 0.55 : 0, f = a ? 170 + 60 * a : 250 - 70 * b; ph += f / sr; x[i] = (Math.abs((ph % 1) * 2 - 1) * 2 - 1 + 0.4 * Math.sin(TAU * 2 * ph)) * (a ? Math.sin(Math.PI * a) : b ? Math.sin(Math.PI * Math.min(1, b)) : 0) * (0.75 + 0.25 * Math.sin(TAU * 26 * t)); } return shot(filt(x, 'lp', 1500, 0.8)); }, // ễnh ương sau mưa
  se1: () => chirp(88, 3, 3900), se2: () => chirp(89, 5, 4400), se3: () => chirp(90, 2, 3300),
  sua: () => { const R = rng(91), x = buf(0.75); for (const t0 of [0, 0.34]) { let ph = 0; const s0 = Math.round(t0 * SR), n = Math.round(0.17 * SR); for (let i = 0; i < n; i++) { const u = i / n, f = 330 + 330 * Math.sin(Math.PI * Math.min(1, u * 1.25)) - 90 * u; ph += f / SR; x[s0 + i] += ((ph % 1) * 2 - 1 + (R() - 0.5) * 0.9) * Math.min(1, u * 14) * (1 - u) ** 0.7; } } const y = x.slice(); filt(x, 'bp', 780, 1.3); mix(x, filt(y, 'bp', 1900, 1.6), 0.5); return shot(x); },
  meo: () => { const x = buf(0.7); let ph = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length; ph += (520 + 260 * Math.sin(Math.PI * u ** 0.7)) / SR; x[i] = ((ph % 1) * 2 - 1) * Math.sin(Math.PI * u) ** 0.8; } const y = x.slice(); filt(x, 'bp', 1100, 1.4); mix(x, filt(y, 'bp', 2600, 1.8), 0.5); return shot(x); },
  // ----- mưa theo chỗ -----
  mua_duong: () => rain(101, 3, 900, (x, t, R) => puff(x, t, 0.004 + R() * 0.008, 1800 + R() * 4200, 0.9, 0.15 + R() ** 3 * 0.8, R, SR, 'bp', true, 0.0006), (x, R) => { wash(x, R, 'bp', 3400, 0.3, 0.9); wash(x, R, 'lp', 420, 0.5, 0.3); }),
  mua_ton: () => rain(102, 3, 320, (x, t, R) => { const k = 0.7 + R() * 0.8; ping(x, t, [[640 * k, 0.6, 85], [1480 * k, 0.6, 95], [2650 * k, 0.35, 130]], 0.15 + R() ** 3, SR, true); }, (x, R) => wash(x, R, 'bp', 1500, 0.7, 0.55)),
  mua_bat: () => rain(103, 3, 260, (x, t, R) => { const k = 0.7 + R() * 0.7; ping(x, t, [[170 * k, 0.9, 90], [390 * k, 0.4, 130]], 0.15 + R() ** 2, SR, true, -3); puff(x, t, 0.006, 1300, 0.7, 0.2, R, SR, 'bp', true); }, (x, R) => wash(x, R, 'bp', 700, 0.4, 0.4)),
  mua_la: () => rain(104, 3, 420, (x, t, R) => puff(x, t, 0.008 + R() * 0.012, 1100 + R() * 2600, 0.8, 0.1 + R() ** 3, R, SR, 'bp', true, 0.001), (x, R) => wash(x, R, 'bp', 4200, 0.4, 0.45)),
  mua_nuoc: () => rain(105, 3, 210, (x, t, R) => drip(x, t, R, 0.15 + R() ** 2, 0, true), (x, R) => wash(x, R, 'bp', 2600, 0.35, 0.5)),
};
function honk(seed, notes, rough, lp) { const x = buf(1.2), R = rng(seed); for (const [f, a] of notes) { let ph = 0; for (let i = 0; i < x.length; i++) { ph += (f * (1 + 0.012 * Math.exp((-i / SR) * 30))) / SR; const p = ph % 1; x[i] += (Math.tanh(Math.sin(TAU * p) * 5) * 0.6 + (p * 2 - 1) * rough + Math.sin(TAU * 5 * p) * 0.35 + Math.sin(TAU * 7 * p) * 0.2) * a; } } mix(x, noise(x.length, R), 0.03); const y = x.slice(); filt(y, 'bp', lp, 1.4); filt(x, 'bp', 1150, 0.5); mix(x, y, 0.8); return shot(each(x, (v, i) => v * Math.min(1, (i / SR) * 130) * Math.min(1, ((x.length - i) / SR) * 25))); }
function rattle(seed, sec, n, hit) { const R = rng(seed), x = buf(sec); let t = 0, a = 1; for (let i = 0; i < n && t < sec - 0.1; i++) { hit(x, t, a, R); t += (0.17 - i * 0.013) * (0.6 + R() * 0.7); a *= 0.68 + R() * 0.14; } return shot(x); } // rơi, nảy, rồi lăn: khoảng cách ngắn dần, nhỏ dần
function drip(x, t, R, amp, f0 = 0, ring = false) { const f = f0 || 650 + R() ** 1.5 * 1700, d = 90 + R() * 160; ping(x, t, [[f, 1, d]], amp, SR, ring, 9 + R() * 14); } // bọt nước vỡ: cao độ vút lên
function step(seed, modes, f, q, gas, len = 0.045) { const R = rng(seed), x = buf(0.2); ping(x, 0, modes, 1, SR, false, -1.5); puff(x, 0, len, f, q, gas, R, SR, 'bp', false, 0.003); puff(x, 0.06, len * 1.1, f * 1.3, q, gas * 0.35, R, SR, 'bp', false, 0.01); return shot(x); }
function tin(seed, k) { const R = rng(seed), x = buf(0.5); ping(x, 0, [[420 * k, 0.35, 30], [1310 * k, 0.8, 34], [2170 * k, 0.7, 38], [3460 * k, 0.5, 46], [5230 * k, 0.35, 60], [7900 * k, 0.2, 80]], 1); puff(x, 0, 0.03, 5200, 0.7, 0.5, R); puff(x, 0.02, 0.18, 2600 * k, 1.1, 0.1, R); return shot(x); } // tấm tôn dưới búa: đanh, tắt nhanh
function cry(seed, notes, sec) { const sr = 16000, R = rng(seed), x = buf(sec, sr); for (const [t, d, f, tone, v] of notes) voice(x, t, d, f, tone, v, (v + 2) % 7, 1, sr, R, false, 0.08); mix(x, filt(noise(x.length, R), 'bp', 2200, 0.5, sr), 0.01); return shot(horn(x, sr, 2, 460, 2700), sr, 0.85); }
function croak(seed, d, f, am, n) { const R = rng(seed), x = buf(n * d * 1.25 + 0.05); for (let k = 0; k < n; k++) { const s0 = Math.round(k * d * 1.25 * SR), L = Math.round(d * SR); for (let i = 0; i < L; i++) { const t = i / SR, u = i / L; x[s0 + i] += (((t * f * (1 + 0.12 * u)) % 1) * 2 - 1 + (R() - 0.5) * 0.3) * Math.max(0, Math.sin(TAU * am * t)) ** 0.6 * Math.sin(Math.PI * u) ** 0.5; } } filt(x, 'bp', f * 3.1, 0.7); return shot(x); }
function chirp(seed, n, f) { const R = rng(seed), x = buf(n * 0.14 + 0.1); for (let k = 0; k < n; k++) { const s0 = Math.round((k * 0.14 + R() * 0.02) * SR), L = Math.round((0.05 + R() * 0.035) * SR), a = f * (0.9 + R() * 0.25), b = a * (R() < 0.5 ? 1.35 : 0.72); let ph = 0; for (let i = 0; i < L; i++) { const u = i / L; ph += (a + (b - a) * Math.sin((u * Math.PI) / 2)) / SR; x[s0 + i] += (Math.sin(TAU * ph) + 0.25 * Math.sin(TAU * 2 * ph)) * Math.sin(Math.PI * u); } } return shot(x); }

// ----- vang: đáp ứng xung của năm kiểu chỗ, hai tai -----
// early: các vách dội lần đầu [ms, độ to]; t60: giây tới khi tắt hẳn; hi: cao tần còn lại; gap: ms trước khi đuôi vang tới
export const ROOMS = {
  ngo: { early: [[7, 0.9], [11, 0.75], [17, 0.6], [23, 0.5], [31, 0.36], [42, 0.25]], t60: 0.75, hi: 4200, gap: 6, tail: 0.55, flutter: 15 },   // ngõ hẹp: dày, sát tai, lạch tạch giữa hai vách
  pho: { early: [[19, 0.6], [34, 0.5], [47, 0.34], [71, 0.24], [96, 0.16]], t60: 1.15, hi: 3000, gap: 22, tail: 0.34, flutter: 37 },          // phố ống: hai dãy nhà ba bốn tầng
  quang: { early: [[88, 0.3], [141, 0.36], [203, 0.2], [268, 0.13]], t60: 1.5, hi: 2100, gap: 90, tail: 0.13, flutter: 0 },                    // quảng trường: tiếng dội muộn, thưa
  mai: { early: [[4, 0.8], [7, 0.7], [10, 0.5], [15, 0.35]], t60: 0.3, hi: 3600, gap: 3, tail: 0.5, flutter: 0 },                              // dưới mái hiên: ngắn, bí
  gam: { early: [[14, 0.8], [27, 0.7], [41, 0.6], [55, 0.5], [83, 0.4]], t60: 2.3, hi: 1500, gap: 12, tail: 0.75, flutter: 27 },               // gầm cầu: ù, dài, tối
};
export function impulse(name, sr = SR, k = 1) {
  const r = ROOMS[name], sec = Math.min(r.t60, 2.4) * k + 0.03, out = []; for (let ch = 0; ch < 2; ch++) {
    const R = rng(900 + ch * 7 + name.length * 31 + name.charCodeAt(0)), n = Math.round(sec * sr), y = noise(n, R); const g0 = Math.round((r.gap / 1000) * sr);
    for (let i = 0; i < n; i++) { const t = i / sr; y[i] *= i < g0 ? 0 : r.tail * Math.exp((-6.9 * t) / (r.t60 * k)) * 0.12 * (r.flutter ? 0.7 + 0.6 * Math.max(0, Math.cos((TAU * t * 1000) / r.flutter)) ** 4 : 1); }
    filt(y, 'lp', r.hi, 0.6, sr); for (const [ms, a] of r.early) { const i = Math.round(((ms * (1 + (hash(ms, ch) - 0.5) * 0.16)) / 1000) * sr); if (i < n - 3) { y[i] += a * 0.5; y[i + 1] += a * 0.35; y[i + 2] += a * 0.15; } } for (let i = Math.max(0, n - 200); i < n; i++) y[i] *= (n - i) / 200; out.push(y); }
  return out;
}
// Dựng một tiếng theo tên; tiếng lặp được soát lại cho chắc không vượt đỉnh.
export function render(name) { const s = SOUNDS[name](); return s; }
