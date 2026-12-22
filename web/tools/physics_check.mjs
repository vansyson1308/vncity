// Kiểm tra vật lý bằng số: mô phỏng xe máy và người bằng đúng mô-đun game dùng (src/actors/physics.js) rồi so với
// số đo ngoài đời của xe số 110 cc. Dùng: node tools/physics_check.mjs   (mã thoát 1 nếu lệch)
import { BIKE, WALK, G0, bikeCurvature, leanFor, bikeMass, wallHit, collide1D, stepUp } from '../src/actors/physics.js';
import { GRIP, gripOf, newRide, rideStep, brakeCap, newSusp, suspStep, dipAt, newBody, bodyStep, WHEEL, CT, newHand, handStep, thumbSteer } from '../src/actors/bike-dyn.js';
import { roadMarks } from '../src/world/holes.js';

const dt = 1 / 120; let bad = 0;
const check = (name, v, lo, hi, unit = '') => { const ok = v >= lo && v <= hi; console.log(`${ok ? '✓' : '✗'} ${name}: ${v.toFixed(2)}${unit} (ngoài đời ${lo} đến ${hi}${unit})`); if (!ok) bad++; };
// một bước chạy thẳng bằng đúng hàm lái của game
const bikeStep = (v, dt, thr, full, brake, m, slope = 0, _a = 0, mu = BIKE.mu) => { const s = Object.assign(newRide(), { v }); s.ax = bikeStep.ax || 0; rideStep(s, { thr, full, brake, steer: 0 }, dt, { muF: mu, muR: mu, slope }, m === m2); bikeStep.ax = s.ax; return s.v; };
const run = (v0, fn, stop, tMax = 120) => { let v = v0, t = 0, x = 0; bikeStep.ax = 0; while (t < tMax && !stop(v, t, x)) { v = fn(v, t); x += v * dt; t += dt; } return { v, t, x }; };
const kmh = (v) => v * 3.6, m1 = bikeMass(false), m2 = bikeMass(true);

check('Tăng tốc 0 → 40 km/h, mở hết ga, một người', run(0, (v) => bikeStep(v, dt, 1, true, 0, m1), (v) => kmh(v) >= 40).t, 3, 5, ' s');
check('Tăng tốc 0 → 60 km/h, mở hết ga, một người', run(0, (v) => bikeStep(v, dt, 1, true, 0, m1), (v) => kmh(v) >= 60).t, 6.5, 11, ' s');
check('Tăng tốc 0 → 40 km/h, chở khách', run(0, (v) => bikeStep(v, dt, 1, true, 0, m2), (v) => kmh(v) >= 40).t, 4, 7, ' s');
check('Tốc độ tối đa, mở hết ga', kmh(run(0, (v) => bikeStep(v, dt, 1, true, 0, m1), () => false, 90).v), 75, 92, ' km/h');
check('Tốc độ khi giữ ga vừa (đi phố)', kmh(run(0, (v) => bikeStep(v, dt, 1, false, 0, m1), () => false, 90).v), 48, 62, ' km/h');
check('Tốc độ tối đa khi leo dốc cầu 6,5%', kmh(run(0, (v) => bikeStep(v, dt, 1, true, 0, m1, 0.065), () => false, 90).v), 55, 78, ' km/h');
check('Quãng phanh gấp 40 → 0 km/h', run(40 / 3.6, (v) => bikeStep(v, dt, 0, false, 1, m1), (v) => v <= 0).x, 7, 10.5, ' m');
check('Quãng phanh gấp 60 → 0 km/h', run(60 / 3.6, (v) => bikeStep(v, dt, 0, false, 1, m1), (v) => v <= 0).x, 16, 23, ' m');
check('Quãng phanh gấp 40 → 0 km/h, đường ướt', run(40 / 3.6, (v) => bikeStep(v, dt, 0, false, 1, m1, 0, 0, BIKE.muWet), (v) => v <= 0).x, 10.5, 15, ' m');
check('Nhả ga ở 40 km/h, sau 3 giây còn', kmh(run(40 / 3.6, (v) => bikeStep(v, dt, 0, false, 0, m1), (v, t) => t >= 3).v), 22, 32, ' km/h');
check('Thả trôi xuống dốc 6,5% từ đứng yên có ga nhẹ rồi nhả, sau 10 giây', kmh(run(1, (v) => bikeStep(v, dt, 0, false, 0, m1, -0.065), (v, t) => t >= 10).v), 3, 25, ' km/h');
check('Đứng yên trên dốc 6,5% không tự trôi', Math.abs(run(0, (v) => bikeStep(v, dt, 0, false, 0, m1, 0.065), (v, t) => t >= 3).v), 0, 0.001, ' m/s');
check('Góc nghiêng khi ôm cua bán kính 15 m ở 30 km/h', (leanFor(30 / 3.6, 1 / 15) * 180) / Math.PI, 24, 27, '°');
{ // bán kính cua nhỏ nhất ở các tốc độ: nghiêng hết cỡ 35°
  const R = (k) => 1 / bikeCurvature(k / 3.6, BIKE.leanMax, 1);
  check('Bán kính cua nhỏ nhất ở 20 km/h', R(20), 3.5, 5.5, ' m'); check('Bán kính cua nhỏ nhất ở 40 km/h', R(40), 16, 20, ' m'); check('Bán kính cua nhỏ nhất ở 60 km/h', R(60), 37, 44, ' m');
  let worst = 0; for (let v = 0.5; v < 25; v += 0.25) worst = Math.max(worst, v * v * Math.abs(bikeCurvature(v, BIKE.leanMax, 1)));
  check('Gia tốc ngang lớn nhất ở mọi tốc độ (không vượt độ bám của lốp)', worst / G0, 0.3, BIKE.mu + 0.001, ' g');
}
check('Đâm thẳng vào tường ở 30 km/h: tốc độ còn lại', kmh(wallHit(30 / 3.6, 1)[0]), 0, 0.01, ' km/h');
check('Sượt tường góc 15° ở 30 km/h: tốc độ còn lại', kmh(wallHit(30 / 3.6, Math.sin(Math.PI / 12))[0]), 22, 28, ' km/h');
{ const [a, b] = collide1D(m1, 10, 1300, 0); check('Xe máy 36 km/h đâm đuôi ô tô đứng yên: xe máy còn', kmh(a), -5, 6, ' km/h'); check('... ô tô bị đẩy tới', kmh(b), 3, 6, ' km/h');
  check('Động lượng bảo toàn (sai số)', Math.abs(m1 * 10 - (m1 * a + 1300 * b)), 0, 1e-6, ' kg·m/s'); }
check('Leo bó vỉa 16 cm ở 18 km/h: tốc độ còn lại', kmh(stepUp(5, 0.16)), 16, 17.5, ' km/h');
check('Đi bộ', kmh(WALK.speed), 4.5, 5.8, ' km/h'); check('Chạy', kmh(WALK.run), 13, 18, ' km/h');
// ----- bám đường, trượt, hai phanh -----
{
  const go = (v0, u, env, tMax, h = 1 / 120, pax = false, each) => { const s = Object.assign(newRide(), { v: v0 }); let t = 0; while (t < tMax - 1e-9) { rideStep(s, typeof u === 'function' ? u(t, s) : u, h, env, pax); t += h; each && each(s, t); } return s; };
  let worst = 0, name = ''; // mọi mặt đường, khô và ướt, mọi tốc độ, có khách hay không: gia tốc ngang chia cho μ·g
  for (const k in GRIP) for (const w of [0, 0.5, 1]) for (const pud of [0, 1]) for (const pax of [false, true]) for (let v = 1; v < 22; v += 1.5) for (const brake of [0, 0.4, 1]) { const mu = gripOf(k, w, pud); go(v, { thr: brake ? 0 : 0.5, full: false, brake, steer: 1 }, { muF: mu, muR: mu }, 1.6, 1 / 60, pax, (s) => { const r = Math.abs(s.aLat) / (mu * G0); if (r > worst) { worst = r; name = k; } }); }
  check(`Gia tốc ngang so với μ·g, xấu nhất trên mọi mặt đường (${name})`, worst, 0.5, 1.02, ' lần');
  // đang ôm cua hết cỡ trên đường ướt rồi bóp phanh: sức hãm trung bình nửa giây đầu
  for (const [ten, k, w] of [['nhựa ướt', 'nhua', 1], ['đá lát ướt', 'da', 1], ['nhựa khô', 'nhua', 0]]) for (const brake of [0.5, 1]) { const mu = gripOf(k, w), env = { muF: mu, muR: mu }, s = go(9, { thr: 0.35, full: false, brake: 0, steer: 1 }, env, 1.2); const v0 = s.v; for (let i = 0; i < 60; i++) rideStep(s, { thr: 0, full: false, brake, steer: 1 }, dt, env); check(`Phanh ${brake < 1 ? 'vừa' : 'gấp'} giữa cua, ${ten}`, (v0 - s.v) / 0.5, 1.5, 7.5, ' m/s²'); }
  // bóp chết phanh trong cua ướt cho văng đuôi rồi nhả ra
  { const mu = gripOf('nhua', 1), env = { muF: mu, muR: mu }; let peak = 0, dead = 0; const s = go(11, (t) => ({ thr: 0, full: false, brake: t > 0.5 && t < 1.1 ? 1 : 0, steer: 1 }), env, 1.1, dt, false, (q) => { peak = Math.max(peak, Math.abs(q.beta)); }); let t = 0; while (t < 3 && Math.abs(s.beta) > 0.05) { rideStep(s, { thr: 0, full: false, brake: 0, steer: 0 }, dt, env); t += dt; if (s.v <= 0) dead = 1; }
    check('Đuôi xe văng lớn nhất khi khoá phanh trong cua ướt', (peak * 180) / Math.PI, 4, 22, '°'); check('Trượt tự hết sau khi nhả phanh', t, 0.05, 1, ' s'); check('... lúc hết trượt xe vẫn chạy (không ngã, không chết đứng)', dead ? 0 : kmh(s.v), 5, 40, ' km/h'); }
  // đi qua nắp cống sắt ướt giữa cua: hẫng một nhịp rồi bám lại
  { const a = gripOf('nhua', 1), b = gripOf('thep', 1), s = go(8, { thr: 0.3, full: false, brake: 0, steer: 0.8 }, { muF: a, muR: a }, 1.2); let peak = 0; for (let i = 0; i < 120; i++) { const on = i < 11; rideStep(s, { thr: 0.3, full: false, brake: 0, steer: 0.8 }, dt, { muF: on ? b : a, muR: on ? b : a }); peak = Math.max(peak, s.slip); } check('Bánh sượt khi ôm cua qua nắp cống ướt', peak, 0.05, 1, ''); check('... một giây sau đã bám lại (góc văng)', (Math.abs(s.beta) * 180) / Math.PI, 0, 2, '°'); }
  { const mu = gripOf('nhua', 1); check('Góc ngả lớn nhất người lái dám trên nhựa ướt', (Math.abs(go(10, { thr: 0.4, full: false, brake: 0, steer: 1 }, { muF: mu, muR: mu }, 2).phi) * 180) / Math.PI, 22, 28, '°'); }
  // hai phanh: chỉ phanh sau kém hẳn, chia 65/35 thì gần sức bám
  { const mu = BIKE.mu; check('Chỉ bóp phanh sau, khô', brakeCap(mu, mu, 0, false), 2.2, 4, ' m/s²'); check('Bóp cả hai, khô', brakeCap(mu, mu, CT.share, false), 5.5, 7.4, ' m/s²'); }
  { const a = go(9, (t) => ({ thr: t < 1 ? 0.6 : 0, full: false, brake: t > 2.6 ? 0.5 : 0, steer: t < 0.8 ? 0 : 0.6 }), { muF: 0.5, muR: 0.5 }, 4, 1 / 240), b = go(9, (t) => ({ thr: t < 1 ? 0.6 : 0, full: false, brake: t > 2.6 ? 0.5 : 0, steer: t < 0.8 ? 0 : 0.6 }), { muF: 0.5, muR: 0.5 }, 4, 1 / 20); check('Lệch vị trí sau 4 giây giữa 240 và 20 khung mỗi giây', Math.hypot(a.x - b.x, a.z - b.z), 0, 0.4, ' m'); }
}
// ----- giảm xóc, ổ gà, người ngồi -----
{
  const settle = (ax, pax, secs = 2) => { const t = newSusp(); for (let i = 0; i < secs * 120; i++) suspStep(t, 0, 0, ax, pax, dt); return t; };
  for (const pax of [false, true]) { const t = newSusp(); t.y = 0.03; let last = 0, cross = [], y0 = t.y; for (let i = 0; i < 360; i++) { suspStep(t, 0, 0, 0, pax, dt); if (y0 > 0 !== t.y > 0) cross.push(i * dt); y0 = t.y; last = Math.max(last * 0.999, i > 180 ? Math.abs(t.y) : 0); } check(`Nhịp nhún của xe${pax ? ', chở khách' : ''}`, 1 / (2 * (cross[1] - cross[0])), 1.7, 2.3, ' Hz'); check('... một giây rưỡi sau đã êm', last * 1000, 0, 4, ' mm'); }
  check('Chúi đầu khi phanh 6 m/s²', (-settle(-6, false).th * 180) / Math.PI, 2.5, 4.5, '°'); check('... chở khách chúi hơn', (-settle(-6, true).th * 180) / Math.PI, 3, 5.5, '°');
  { const t = settle(-5, false), Nf = bikeMass(false) * G0 * CT.front + (CT.msF + CT.msR) * 5 * CT.h / BIKE.wheelbase; check('Tải bánh trước khi phanh 5 m/s² so với lý thuyết', Math.abs((t.Nf + (bikeMass(false) - (CT.msF + CT.msR + CT.muF + CT.muR)) * G0 * CT.front) / Nf - 1) * 100, 0, 10, '%'); }
  // chạy 30 km/h qua ổ gà nửa dài 0,3 m sâu 4 cm và qua nắp cống lún 1,5 cm
  const roll = (half, deep, v) => { const t = newSusp(), b = newBody(); let up = 0, pk = 0, dn = 0; for (let i = 0; i < 300; i++) { const x = -1.5 + i * dt * v; suspStep(t, dipAt(x + WHEEL.f, half, deep), dipAt(x + WHEEL.r, half, deep), 0, true, dt); bodyStep(b, 1, t.seat, 0, 0, dt); pk = Math.max(pk, b.g); up = Math.max(up, t.y); dn = Math.max(dn, Math.abs(b.y)); } return { pk, up, dn }; };
  const hole = roll(0.3, 0.04, 30 / 3.6), lid = roll(0.36, 0.015, 30 / 3.6), slow = roll(0.3, 0.04, 6 / 3.6);
  check('Ổ gà 4 cm ở 30 km/h: cú xóc khách chịu, đã qua đệm yên', hole.pk, 0.4, 3, ' g'); check('Nắp cống lún 1,5 cm: xóc nhẹ hơn ổ gà', lid.pk / hole.pk, 0.1, 0.8, ' lần'); check('Bò qua ổ gà ở 6 km/h thì êm hơn', slow.pk / hole.pk, 0.2, 0.95, ' lần'); check('Khách nhún trên yên', hole.dn * 1000, 4, 50, ' mm');
}
// ----- tay người -----
{ const h = newHand(); let t = 0; while (h.brake < 0.99) { handStep(h, 0, 0, true, dt); t += dt; } check('Bóp phanh gấp từ không tới hết tay', t, 0.1, 0.25, ' s'); check('Cần ảo run nhẹ thì xe vẫn thẳng', Math.abs(thumbSteer(0.1, 6)), 0, 0.001); check('Cần ảo đẩy hết thì vẫn bẻ được gần hết lái', thumbSteer(0.95, 5), 0.9, 1); }
// ----- ổ gà, nắp cống đặt đúng chỗ cũ -----
{ const p = [0, 0, 300, 0], r = { i: 77, veh: true, kind: 4, w: 7, len: 300, p, cum: [0, 300], elev: null }, A = roadMarks(r, () => true), B = roadMarks(r, () => true); check('Hai lần tính ra cùng một mặt đường (số vết lệch)', A.filter((a, i) => JSON.stringify(a) !== JSON.stringify(B[i])).length + Math.abs(A.length - B.length), 0, 0); check('Vết trên 300 m phố', A.length, 15, 60); check('Mọi vết nằm trong lòng đường', Math.max(...A.map((a) => Math.abs(a.z) + (a.k === 'song' ? 0 : a.hw))), 0, 3.5, ' m'); }
if (bad) { console.error(`\n${bad} phép thử lệch số đo ngoài đời`); process.exit(1); }
console.log('Vật lý khớp số đo ngoài đời.');
