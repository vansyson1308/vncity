// Người ngồi sau có cảm đúng cái vừa xảy ra không.   node tools/ride_check.mjs            chỉ phần số, dưới một giây
//   node tools/ride_check.mjs --web=kho | --web=mua   thêm một cuốc trọn vẹn trong trình duyệt, trời khô hay đang đi thì mưa, bằng đúng vòng lặp của game (không vẽ)
import { Khach, CAU, VIEC, XUNG, lyDo, noi } from '../src/actors/bike-khach.js';
let bad = 0; const ok = (name, v, note = '') => { console.log(`${v ? '✓' : '✗'} ${name}${note !== '' ? `: ${note}` : ''}`); if (!v) bad++; };
const CALM = { ax: 0, al: 0, v: 7, rain: 0, roof: false, side: false, ahead: null, jam: 0 }, dt = 1 / 30;
const ride = (secs, fn, k = 0) => { const q = new Khach(k, () => 0.3), said = []; let lose = 0; for (let t = 0; t < secs; t += dt) { const o = q.feel(dt, { ...CALM, ...(fn(t, q) || {}) }); lose += o.lose; if (o.line) said.push(o.kind); } return { q, said, lose }; };

{ // mỗi nguyên nhân cho ra đúng câu của nguyên nhân ấy, và không ra câu nào khác
  const at = (a, b, x) => (t) => (t > a && t < b ? x : null), once = (t0, f) => { let d = false; return (t, q) => { if (!d && t > t0) { d = true; f(q); } }; };
  const TH = [['phanh gấp đường trống', at(5, 6, { ax: -6 }), 'phanh'], ['phanh vì có người sang đường', at(5, 6, { ax: -6, ahead: 'nguoi' }), 'phanh_nguoi'], ['phanh vì xe trước', at(5, 6, { ax: -6, ahead: 'xe' }), 'phanh_xe'], ['vặn hết ga', at(5, 7, { ax: 2.3 }), 'vot'], ['cua gắt', at(5, 6.5, { al: 5.6 }), 'cua'],
    ['trời đổ mưa', (t) => ({ rain: t > 6 ? 0.6 : 0 }), 'mua'], ['kẹt xe', (t) => (t > 5 ? { v: 0.2, jam: 4 } : null), 'ket'], ['phóng nhanh', (t) => (t > 5 && t < 10 ? { v: 14 } : null), 'nhanh'], ['đi trên vỉa hè', (t) => (t > 5 && t < 10 ? { v: 3, side: true } : null), 'via'],
    ['sập ổ gà', once(5, (q) => q.hit('oga', 1.6)), 'oga'], ['qua nắp cống lún', once(5, (q) => q.hit('cong', 1.2)), 'cong'], ['trượt trên vạch sơn ướt', once(5, (q) => q.hit('truot_son', 1)), 'truot_son'], ['va tường', once(5, (q) => q.hit('va', 1.5)), 'va'], ['bấm còi liên hồi', (t, q) => { if (t > 5 && t < 9 && Math.floor(t * 1.4) !== Math.floor((t - dt) * 1.4)) q.horn.push(q.t); }, 'coi_minh']];
  for (const [ten, fn, want] of TH) { const { said } = ride(16, fn); ok(`${ten} → nói đúng chuyện ấy`, said.length === 1 && said[0] === want, said.join(', ') || 'im lặng'); }
  ok('đi êm 25 giây thì ngồi yên', ride(25, () => ({ ax: -1.8, al: 2.4 })).said.length === 0); { const { said } = ride(60, () => null); ok('đi êm một phút thì khen một câu', said.join() === 'em', said.join()); }
  { const { said } = ride(40, (t) => ({ ax: Math.floor(t) % 3 === 0 && t > 3 ? -6 : 0 })); ok('lái ẩu cả cuốc cũng không nói liên hồi (40 giây)', said.length >= 1 && said.length <= 4, `${said.length} câu`); }
}
{ // tiền thưởng và câu lúc xuống xe đi theo cách lái
  const smooth = ride(60, () => null), rough = ride(60, (t) => ({ ax: Math.floor(t) % 6 === 0 && t > 3 ? -6 : 0 })), wet = ride(60, () => ({ rain: 0.6 }));
  ok('đi êm được thưởng hơn đi xóc', smooth.q.tip(5) > rough.q.tip(5) + 0.1, `${(smooth.q.tip(5) * 100).toFixed(0)}% so với ${(rough.q.tip(5) * 100).toFixed(0)}%`); ok('đội mưa mà êm thì thưởng thêm', wet.q.tip(5) > smooth.q.tip(5), `${(wet.q.tip(5) * 100).toFixed(0)}%`); ok('độ êm mất vì lái ẩu', rough.lose > 0.3 && smooth.lose === 0, rough.lose.toFixed(2));
  ok('câu chào nhắc đúng cái đáng nhớ', /phanh/.test(rough.q.bye(4)[0]) && !/phanh/.test(smooth.q.bye(5)[0]), rough.q.bye(4)[0]); ok('gặp lại thì nhớ cuốc trước', /phanh/.test(Khach.again({ n: 1, s: 3, w: 'phanh' }, 2)[0]), Khach.again({ n: 1, s: 3, w: 'phanh' }, 2)[0]);
}
{ // chữ nghĩa: đủ hai thứ tiếng, xưng hô khớp, không còn chỗ trống, không gạch dài
  const all = [...Object.values(CAU).flat(), ...Object.values(VIEC).flat().map((o) => o.l)]; let sai = []; for (const l of all) for (let k = 0; k < XUNG.length; k++) { const [vi, en] = noi(l, k); if (!vi || !en || /[{}\u2014\u2013]|undefined/.test(vi + en) || vi[0] !== vi[0].toUpperCase()) sai.push(vi); } ok(`${all.length} câu, mười người ngồi sau, câu nào cũng đủ vi và en`, !sai.length, sai.slice(0, 3).join(' | '));
  const h = lyDo({ id: 'cho_long_bien', kind: 'landmark' }, 0, 23.5)[0], g = lyDo({ id: 'cho_long_bien', kind: 'landmark' }, 0, 9)[0]; ok('lý do đi theo nơi và giờ', h !== g && /khuya/.test(h), h);
}
for (const a of process.argv) if (a.startsWith('--web')) await web(a.split('=')[1] || 'kho');
if (bad) { console.error(`\n${bad} chỗ chưa đạt`); process.exit(1); } console.log('Người ngồi sau cảm đúng.'); process.exit(0);

// Một cuốc từ lúc khách vẫy tới lúc xuống xe. Người lái máy cố ý phanh gấp một lần, vặn hết ga một lần; mọi điều khách kêu phải khớp với cái máy ghi được ngay trước đó.
async function web(kind) {
  const { openGame, pilot } = await import('./ride_lib.mjs'), { page, errs, close } = await openGame(`h=9.5&street=Phố Tràng Tiền&along=0.3&bike&wx=${kind === 'mua' ? 'cloudy' : 'clear'}`), t0 = Date.now(); await page.evaluate(pilot);
  const r = await page.evaluate((kind) => {
    const g = window.__game, F = g.fares, P = g.player, B = g.sim.by.bike, DT = 1 / 30, step = () => window.__step(1, DT), R = { bus: {}, said: [], trace: 0, sai: [] }; g.G.started = true; g.sim.bus.on('*', (e) => { if (e.mine) R.bus[e.type] = (R.bus[e.type] || 0) + 1; });
    const toast = g.hud.toast.bind(g.hud); g.hud.toast = (t, s, who, ...q) => { if (who && who === (B.who && B.who[0])) R.said.push(t); return toast(t, s, who, ...q); };
    F.hold = false; F.wait = 0; let n = 0; while (F.state !== 'offer' && n++ < 200) step(); if (F.state !== 'offer') return { loi: 'không có khách' }; P.teleport(F.cust.x, F.cust.z, F.cust.yaw + Math.PI / 2, false); P.toggleBike(); if (P.mode !== 'bike') P.toggleBike(); for (n = 0; n < 60 && !F.prompt; n++) step(); F.pickup(P);
    R.den = F.dest.place.name.vi; R.vi = B.why[0]; const kh = F.khach; let path = window.__route(P.pos.x, P.pos.z, F.dest.x, F.dest.z); if (!path) return { loi: 'không có đường' }; path.push([F.dest.x, F.dest.z]); window.__setPath(path);
    const T = [], jobs = kind === 'mua' ? ['mua', 'phanh'] : ['phanh', 'vot']; let act = null, actT = 0, gap = 9, dist = 0, res = null, ms = 0, k = 0, cost = 0; const old = F.onEvent; F.onEvent = (a, b, c) => { old(a, b, c); if (a === 'drop') res = c; };
    for (n = 0; n < 30 * 260 && !res; n++) { window.__drive(DT, { act: act === 'mua' ? null : act }); step(); const s = P.ride.s; dist += Math.abs(P.speed) * DT; T.push([kh.t, s.ax / 9.81, Math.abs(s.aLat) / 9.81, P.speed, g.sim.clock.rain, P.pos.x, P.pos.z, act, Math.max(P.ride.f.pud, P.ride.r.pud), P.ride.f.road, s.slip]); ms += P.ms; cost += g.sim.cost.bike || 0; k++;
      if (act) { actT += DT; if ((act === 'phanh' && P.speed < 0.6) || actT > 2.6) { act = null; gap = 9; } } else if ((gap -= DT) < 0 && jobs.length) { if (jobs[0] === 'mua') { jobs.shift(); g.weather.pinned = false; g.weather.go('pour', 3, 300); gap = 24; } else if (jobs[0] === 'phanh' ? P.speed > 6 : P.speed < 3 && P.speed > 1 && Math.abs(P.steer) < 0.3) { act = jobs.shift(); actT = 0; } } }
    R.xong = !!res; R.sec = n * DT; R.dist = dist; R.ms = ms / k; R.cost = cost / k; R.touch = kh.log.filter((e) => e.k === 'va_xe').length; R.jobs = jobs; R.res = res && { stars: res.stars, tip: res.tip, base: res.base, comment: res.comment }; R.log = kh.log; R.quen = B.quen[kh.k]; R.off = P.passenger;
    const win = (t, a, b, c) => { let v = c > 0 ? -9 : 9; for (const q of T) if (q[0] > t - a && q[0] <= t + 0.05) v = c > 0 ? Math.max(v, q[b]) : Math.min(v, q[b]); return v; };
    const DO = { phanh: (e) => win(e.t, 0.6, 1, -1) < -0.4, vot: (e) => win(e.t, 0.6, 1, 1) > 0.18, cua: (e) => win(e.t, 0.6, 2, 1) > 0.42, mua: (e) => win(e.t, 0.2, 4, 1) > 0.12, tanh: (e) => win(e.t, 0.2, 4, 1) < 0.2, vung: (e) => win(e.t, 0.6, 8, 1) > 0.3, nhanh: (e) => win(e.t, 0.2, 3, 1) > 12.5, ket: (e) => win(e.t, 0.2, 3, 1) < 1.5, via: (e) => T.some((q) => Math.abs(q[0] - e.t) < 0.3 && !q[9]), truot: (e) => win(e.t, 0.6, 10, 1) > 0.4, oga: hole, cong: hole, em_oga: () => true, em: () => true, va: () => R.bus.va > 0, va_xe: () => R.bus.va > 0, bo: () => true, coi_pho: () => true, coi_minh: () => false };
    function hole(e) { return T.some((q) => Math.abs(q[0] - e.t) < 0.9 && Math.hypot(q[5] - e.info.x, q[6] - e.info.z) < 1.5); }
    for (const e of kh.log) { const f = DO[e.k] || DO[e.k.split('_')[0]]; if (!f || !f(e)) R.sai.push(`${e.k} lúc ${e.t}s`); } R.lowest = Math.min(...T.map((q) => q[1])); return R;
  }, kind);
  await close(); if (r.loi) { ok(`cuốc trời ${kind}`, false, r.loi + ' ' + errs.join('|')); return; }
  console.log(`\n— Cuốc trời ${kind === 'mua' ? 'đang đi thì mưa' : 'khô'}: ${r.den}, ${r.dist.toFixed(0)} m, ${r.sec.toFixed(0)} giây (chạy thử mất ${((Date.now() - t0) / 1000).toFixed(0)} giây)`); console.log(`  lý do đi: ${r.vi}`); for (const s of r.said) console.log(`  “${s}”`); console.log(`  cảm thấy: ${r.log.map((e) => `${e.k}@${e.t}${e.said ? '*' : ''}`).join(' ')}`); console.log(`  ${JSON.stringify(r.res)} ${JSON.stringify(r.quen)} bus ${JSON.stringify(r.bus)}`);
  ok('đi trọn cuốc, khách trả tiền và xuống xe', r.xong && !r.off && r.res.base > 0); ok('điều nào khách kêu cũng khớp với cái máy ghi được', !r.sai.length, r.sai.join(', ')); ok('cú phanh gấp bày sẵn được cảm thấy', r.log.some((e) => e.k.startsWith('phanh'))); if (kind === 'mua') ok('mưa đổ giữa đường thì khách nói', r.log.some((e) => e.k === 'mua' && e.said)); else ok('cú vọt ga bày sẵn được cảm thấy', r.log.some((e) => e.k === 'vot') || r.jobs.includes('vot'), r.jobs.length ? 'chưa có dịp vọt' : '');
  ok('khách nhớ cuốc này', !!r.quen && r.quen.n >= 1); ok('tốn ít máy (người chơi + hệ xe)', r.ms + r.cost < 1.2, `${r.ms.toFixed(3)} + ${r.cost.toFixed(3)} ms mỗi khung (trình duyệt không GPU, máy đang chia cho nhiều việc)`); ok('không lỗi trong trang', !errs.length, errs.join(' | ').slice(0, 300));
}
