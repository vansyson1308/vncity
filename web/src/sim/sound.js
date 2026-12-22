// Tiếng của phố: ai phát, ở đâu, vì sao, và ai nghe được. Không có three.js hay Web Audio ở đây (phần dựng tiếng: audio/space.js), nên phần tai chạy được trong Node.
// Luật: không có tiếng nào "từ trên trời rơi xuống". Xe nổ máy ở chỗ chiếc xe, rì rầm ở chỗ có người ngồi, ve kêu trên cây đang đứng đó, giọt nước rơi từ mái hiên cạnh mình.
// Tai của mọi người dùng chung một công thức: fall() suy giảm theo đường xa, veil() bị nhà che. Hệ khác hỏi:
//   sim.by.sound.loudness(x, z, e)  0..1: người đứng ở (x, z) nghe sự kiện e to cỡ nào (đã trừ đường xa, nhà che, và tiếng ồn quanh người ấy). 0 là không nghe thấy
//   sim.by.sound.occlusion(x0, z0, x1, z1)  0..1: bị nhà che bao nhiêu · sim.by.sound.ambient(x, z)  dB: quanh đó đang ồn cỡ nào
//   sim.by.sound.emit(tên, x, y, z, { vol, rate, ref, bus })  phát một tiếng trong audio/recipes.js tại một chỗ · sim.g.audio.duck(k, giây)  hạ nền khi có người nói với mình
import { clamp, hash, smooth } from '../core/util.js';
import { CS } from '../world/data.js';

export const fall = (d, ref = 2) => ref / Math.max(ref, d); // như PannerNode kiểu 'inverse', rolloff 1
export const veil = (o) => ({ gain: 1 - 0.55 * o, hz: 18000 * Math.exp(-3.4 * o), db: 17 * o }); // o 0..1: nhỏ đi, đục đi. db: tính gộp cho tai người đi đường (mất cao tần cũng là nhỏ đi)
// độ to của sự kiện cách một mét, dB (ước lượng theo loại vật, không đo). Mưa và sấm thì ở khắp nơi
const DB = { coi: 101, coi_xe: 99, suyt: 78, va: 93, do: 82, bat_nuoc: 72, chup: 56, chao: 64, giup: 60, tra_do: 60, sam: 0, mua: 0, tau: 110, cho_sua: 92, chim_bay: 60, bong: 76, tu_tap: 68, het_hang: 58, giao_hang: 72, chuyen: 0 };
const GEARS = [5.6, 11.2, 16.8, 24], MAY = ['may_so', 'may_ga', 'may_cub', 'may_oto', 'may_oto', 'may_buyt'], COI = ['coi_so', 'coi_ga', 'coi_so', 'coi_oto', 'coi_oto', 'coi_buyt'];
const frac = (v) => v - Math.floor(v), R = Math.random; // ngẫu nhiên ở đây chỉ chọn nhịp tiếng, không ảnh hưởng gì tới thế giới
// chùa có tên trong OpenStreetMap, chuông nhà thờ, đồng hồ bưu điện: [x, z]. Giờ đánh chuông là phỏng theo nếp chung, không phải lịch của từng nơi
const CHUA = [[-2022, 639], [-1620, 698], [-2015, 10], [-2045, -434], [-548, -969], [-555, -778], [-287, -1342], [-376, -973], [-1624, -2111], [-495, -1520]], NHA_THO = [[-330, 25], [-1214, -1398]], BUU_DIEN = [187, 276];
// tiếng đồ rơi theo chất liệu; không biết thì đoán theo cân nặng
const CHAT = [[/ghe|nhua|xo|ban/, 'do_nhua', 2.2], [/chai|coc|ly|bat|binh|lo/, 'do_chai', 1], [/noi|xoong|mam|ton|sat|xe|bien/, 'do_kim', 5], [/sot|thung|go|ro|ganh|quang|ket/, 'do_got', 6]];
// Tia nhìn trong lưới va chạm của nav (ô 16 m): đi từng ô mà tia xuyên qua, gặp tường là dừng. Cùng kết quả với nav.raycast nhưng nhẹ hơn nhiều lần (tools/audio_check.mjs so hai bên).
export function ray(nav, x, z, dx, dz, max, y = 0, ky = 0) {
  const C = 16; let cx = Math.floor(x / C), cz = Math.floor(z / C), best = max, t = 0; const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ax = Math.abs(dx) > 1e-9 ? C / Math.abs(dx) : 1e9, az = Math.abs(dz) > 1e-9 ? C / Math.abs(dz) : 1e9; let nx = Math.abs(dx) > 1e-9 ? ((cx + (sx > 0 ? 1 : 0)) * C - x) / dx : 1e9, nz = Math.abs(dz) > 1e-9 ? ((cz + (sz > 0 ? 1 : 0)) * C - z) / dz : 1e9;
  for (let n = 0; n < 40 && t < best; n++) {
    const k = cx * 65537 + cz; for (const c of nav.chunks.values()) { const l = c.cells.get(k); if (!l) continue; const g = c.segs; for (let j = 0; j < l.length; j++) { const i = l[j], h = g[i + 4]; if (h < 0) continue; const px = g[i] - x, pz = g[i + 1] - z, ex = g[i + 2] - g[i], ez = g[i + 3] - g[i + 1], den = dx * ez - dz * ex; if (den < 1e-9 && den > -1e-9) continue; const tt = (px * ez - pz * ex) / den; if (tt <= 0 || tt >= best) continue; const u = (px * dz - pz * dx) / den; if (u >= 0 && u <= 1 && h >= y + ky * tt) best = tt; } }
    if (nx < nz) { t = nx; nx += ax; cx += sx; } else { t = nz; nz += az; cz += sz; }
  } return best;
}
const HO = { an: 1, trada: 1, bia: 1, caphe: 1, cattoc: 1, suaxe: 1 };

export class Sound {
  constructor() {
    this.name = 'sound'; this.ray = ray; this.sim = null; this.time = 0; this.S = null; this.scan = new Float32Array(12).fill(45); this.si = 0; this.vi = 0; this.width = 14; this.open = 0; this.near = 8; this.w = { ngo: 0, pho: 1, quang: 0, mai: 0, gam: 0 }; this.roof = 0; this.under = 0;
    this.W = Array.from({ length: 90 }, () => ({})); this.wn = 0; this.seen = []; this.T = { want: 0, places: 0, air: 0, ground: 0, bed: 0, horn: 4, bird: 1, frog: 2, drip: 1, bark: 0 }; this.places = new Map(); this.lone = new Map(); this.trees = []; this.water = null; this.eaves = []; this.smiths = null; this.toll = []; this.h0 = null; this.vend = new WeakMap(); this.legs = new WeakMap();
    this.ground = 'buoc_gach'; this.wet = 0; this.cache = new Map(); this.amb = new Map(); this.bo = 0.3; this.k = { tau: {}, song: {}, loa: {} }; this._p = { x: 0, z: 0 };
  }
  start(sim) { this.sim = sim; const A = sim.g.audio; if (A) A.sound = this; sim.bus.on('*', (e) => this.hear(e)); }

  // ----- tai: dùng cho cả NPC -----
  occlusion(x0, z0, x1, z1, y0 = 1.5, y1 = 1.3) {
    const nav = this.sim.g.nav, dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz); if (d < 1.5 || !nav) return 0; let o = 0;
    for (let k = 0; k < 3; k++) { const s = k === 0 ? 0 : k === 1 ? 1.7 : -1.7; o += this.blocked(nav, x0, y0, z0, x1 - (dz / d) * s, y1, z1 + (dx / d) * s) ? (k ? 0.25 : 0.5) : 0; if (k === 0 && !o) break; } return o; // thẳng tới được thì thôi; bị chắn thì thử lách hai bên góc nhà: lách được thì chỉ hơi đục
  }
  blocked(nav, x0, y0, z0, x1, y1, z1) { const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz), m = d - 0.7; if (m < 0.5) return false; return ray(nav, x0, z0, dx / d, dz / d, m, y0, (y1 - y0) / d) < m - 0.01; }
  // quanh (x, z) đang ồn bao nhiêu dB: xe chạy, mưa, người. Ghi nhớ theo ô 10 m trong một giây
  ambient(x, z) {
    const k = Math.round(x / 10) * 65537 + Math.round(z / 10), c = this.amb.get(k), C = this.sim.clock, g = this.sim.g; if (c && Math.abs(C.play - c[0]) < 1) return c[1];
    let e = 10 ** ((40 + 8 * (1 - (C.night || 0)) + (C.rain > 0.02 ? 14 + 16 * C.rain : 0)) / 10); if (g.traffic) for (const a of g.traffic.agents) { const d2 = (a.x - x) ** 2 + (a.z - z) ** 2; if (d2 < 2500) e += 10 ** ((a.type >= 3 ? 7.2 : 6.9)) * (0.25 + Math.min(1, a.v / 8)) / Math.max(4, d2); }
    if (g.crowd) for (const a of g.crowd.folk) { const d2 = (a.x - x) ** 2 + (a.z - z) ** 2; if (d2 < 200) e += 10 ** 5.7 / Math.max(2, d2); }
    const v = 10 * Math.log10(e); if (this.amb.size > 80) this.amb.clear(); this.amb.set(k, [C.play, v]); return v;
  }
  loudness(x, z, e) {
    if (!e) return 0; if (e.type === 'sam') return clamp(0.35 + 0.6 * (e.mag ?? 1), 0, 1); if (e.type === 'mua') return clamp(e.mag ?? 1, 0, 1) * 0.5; const L = DB[e.type] ?? 70; if (!L) return 0;
    const d = Math.hypot(e.x - x, e.z - z), raw = L + 20 * Math.log10(clamp(e.mag ?? 1, 0.05, 2) * fall(d, 1)), floor = this.ambient(x, z) - 6; if (raw <= floor) return 0; // chưa cần xét nhà che đã chìm trong tiếng ồn
    const k = `${e.id ?? `${e.x | 0},${e.z | 0}`}|${Math.round(x / 2.5)}|${Math.round(z / 2.5)}`; let o = this.cache.get(k); if (o === undefined) { o = this.occlusion(x, z, e.x, e.z, 1.5, (e.y || 0) + 1.2); if (this.cache.size > 240) this.cache.delete(this.cache.keys().next().value); this.cache.set(k, o); }
    return clamp((raw - veil(o).db - floor) / 36, 0, 1);
  }

  // ----- phát một tiếng -----
  emit(name, x, y, z, o = {}) { const S = this.S; if (!S) return null; if (S.level(x, y, z, o.vol ?? 1, o.ref || 2) < 0.003) return null; const occ = o.occ ?? this.occlusion(S.lx, S.lz, x, z, S.ly, y); return S.play(name, x, y, z, { ...o, occ }); }
  // hai hệ cùng báo một việc thì chỉ kêu một lần
  dup(k, x, z, sec = 0.4, r = 6) { const L = this.seen, t = this.time; while (L.length && t - L[0][3] > 3) L.shift(); for (const q of L) if (q[0] === k && t - q[3] < sec && Math.abs(q[1] - x) + Math.abs(q[2] - z) < r) return true; L.push([k, x, z, t]); return false; }
  agentAt(x, z, r = 3.5) { let best = null, bd = r * r; for (const a of this.sim.g.traffic.agents) { const d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d < bd) { bd = d; best = a; } } return best; }
  honk(x, z, a, type, vol = 1) { const s = a ? a.pref || 0.5 : R(), t = a ? a.type : type, k = 0.93 + 0.14 * frac(s * 41), n = R() < 0.45 ? 2 : 1, c = { rate: k, ref: t >= 3 ? 4.5 : 3.2, pri: 1.6, vol: 0.62 * vol, y: 0.9, who: a }, name = a && a.dap ? 'chuong_xe' : (a && a.coi) || COI[t] || 'coi_so'; for (let i = 0; i < n; i++) this.emit(name, x, (a && a.y || 0) + 0.9, z, { ...c, at: i * 0.24, dur: name === 'chuong_xe' ? 0 : t === 5 ? 0.55 : 0.12 + R() * 0.12 + (n === 1 ? 0.1 : 0) }); }
  // Còi của mình: vang theo ngõ, và dội lại từ hai bức tường ở xa (nguồn ảnh: tiếng đi tới tường rồi quay về)
  mine(vol = 1) { const S = this.S; if (this.dup('coi:minh', 0, 0, 0.4)) return; for (const at of [0, 0.19]) S.own('coi_ga', { vol: 0.5 * vol, at, dur: at ? 0.2 : 0.13, wet: 2.1 }); const D = this.scan, hit = [...D.keys()].filter((i) => D[i] > 11 && D[i] < 44).sort((a, b) => D[a] - D[b]); let n = 0, last = -9; for (const i of hit) { if (Math.abs(i - last) < 3 || n > 1) continue; last = i; n++; const a = i * 0.5236, d = D[i] * 2; S.play('coi_ga', S.lx + Math.cos(a) * d, 4, S.lz + Math.sin(a) * d, { vol: 0.34 * vol, ref: 3.2, dur: 0.2, hz: 2600, wet: 0.5 }); } }

  // mọi sự kiện trên bus đi qua đây: việc nào có tiếng thì kêu đúng chỗ nó xảy ra
  hear(e) {
    if (!this.S || (e.show === false && !e.mine) || e.x === undefined) return; const { x, z } = e, y = (e.y || 0) + 0.4, m = clamp(e.mag ?? 1, 0.1, 1.2), me = e.who === 'minh';
    switch (e.type) {
      case 'coi': if (me) this.mine(m); else this.honk(x, z, null, 1, m); break;
      case 'coi_xe': if (!this.dup('coi_xe', x, z)) this.honk(x, z, this.agentAt(x, z), e.kind ?? 1, m); break;
      case 'va': if (me) { this.bump(0.2 + 0.4 * m); break; } this.emit('va', x, y, z, { vol: 0.75 * m, ref: 3, rate: 0.9 + R() * 0.2, pri: 2 }); break;
      case 'do': { const p = e.prop || e, kind = String(p.kind || ''), mass = p.mass || e.mass || 0; let hit = CHAT.find((q) => q[0].test(kind)); if (!hit) hit = mass > 25 ? [0, 'do_nang', 40] : mass > 6 ? CHAT[3] : CHAT[0]; this.emit(hit[1], x, y, z, { vol: clamp(0.35 + 0.5 * m, 0.2, 0.9), ref: 2.4, rate: clamp((hit[2] / (mass || hit[2])) ** 0.22, 0.7, 1.4) * (0.95 + R() * 0.1), pri: 2 }); break; }
      case 'bat_nuoc': this.emit('bat_nuoc', x, 0.2, z, { vol: 0.4 + 0.5 * m, ref: 2.5, rate: 0.9 + R() * 0.25, pri: 1.6 }); break;
      case 'chim_bay': this.emit('canh', x, y + 1.2, z, { vol: 0.35 + 0.35 * m, ref: 2.5, rate: 0.9 + R() * 0.3, pri: 1.4 }); break;
      case 'cho_sua': this.emit('sua', x, y, z, { vol: 0.6, ref: 3.5, rate: e.nho ? 1.25 : 0.85 + 0.35 * frac((x + z) * 0.13), pri: 1.6 }); break;
      case 'chup': if (!me) this.emit('phich', x, 1.5, z, { vol: 0.35, ref: 1.2 }); break;
      case 'bong': this.emit('bong', x, 0.2, z, { vol: 0.5 * m, ref: 2.4 }); break;
      case 'giao_hang': this.emit('do_got', x, y, z, { vol: 0.3, ref: 2, rate: 0.8 }); break;
      case 'sam': this.sim.g.audio.thunder(0.4 + R() * 2, m); break; // audio.thunder tự bỏ qua nếu vừa có người gọi
      case 'tau': this.whistle(x, z); break;
      default:
    }
  }
  // mình va vào đâu đó, vấp lề, và bước chân của mình theo mặt đường
  bump(v) { if (v < 0.15) { this.S.own('bong', { vol: v * 1.6, rate: 0.8 }); return; } if (!this.dup('va:minh', 0, 0, 0.5)) this.S.own('va', { vol: Math.min(0.75, v * 1.3), rate: 0.92 + R() * 0.16 }); }
  step(run, side) { const S = this.S, wet = this.wet > 0.4 && this.roof !== 1, o = { pan: side * 0.12, rate: (run ? 1.08 : 0.96) + R() * 0.1, vol: run ? 0.24 : 0.15 }; S.own(this.ground, o); if (wet) S.own('buoc_uot', { ...o, vol: o.vol * Math.min(1, this.wet * 1.2) }); }
  whistle(x = this.sim.g.train.nx, z = this.sim.g.train.nz) { const S = this.S; if (!S || this.dup('tau', x, z, 4, 400)) return !!S; for (const [at, dur] of [[0, 0.75], [1.05, 1.7]]) this.emit('coi_tau', x, 3, z, { at, dur, vol: 0.8, ref: 16, pri: 2.5, wet: 1.4, who: this.sim.g.train.cars[0] }); return true; }

  // ----- mỗi khung -----
  update(dt) {
    const g = this.sim.g, A = g.audio, c = this.sim.clock; this.time += dt; const S = A && A.open ? A.open(g.quality.name) : null;
    if (g.traffic.honks.length && S) { for (const h of g.traffic.honks) if (!this.dup('coi_xe', h[0], h[1])) this.honk(h[0], h[1], this.agentAt(h[0], h[1]), h[2]); g.traffic.honks.length = 0; }
    if (!S) { this.S = null; return; } this.S = S; const T = this.T, p = g.player.pos;
    { const q = g.camera.quaternion, C = g.camera.position, k = g.cam.first ? 0 : 0.5, fx = -2 * (q.x * q.z + q.w * q.y), fz = -(1 - 2 * (q.x * q.x + q.y * q.y)), l = Math.hypot(fx, fz) || 1; S.listen(C.x + (p.x - C.x) * k, C.y + (g.player.y + 1.6 - C.y) * k, C.z + (p.z - C.z) * k, fx / l, 0, fz / l); } // tai ở giữa máy quay và nhân vật, quay theo hướng nhìn
    this.rays(S, dt, g); this.probe(g, p, c);
    if ((T.air -= dt) <= 0) { T.air = 0.2; this.airs(S, g, p, c); } if ((T.places -= dt) <= 0) { T.places = 1; this.survey(g, p, c); } if ((T.want -= dt) <= 0) { T.want = 0.22; this.loops(S, g, p, c); }
    this.follow(S, dt, g); this.shots(S, dt, g, p, c); this.hours(S, c, p);
    const st = g.story; A.live = this.time; S.mix(st && ((st.talk && st.talk.open) || st.busy) ? 0.5 : 1);
  }
  // Vài tia mỗi khung: một tia dò bề rộng chỗ đứng (12 hướng, quay vòng), còn lại xem từng nguồn có bị nhà che không
  rays(S, dt, g) {
    const nav = g.nav; S.turn = (S.turn + 1) % 12; if (S.turn & 1) { const i = this.si, a = i * 0.5236; this.scan[i] = ray(nav, S.lx, S.lz, Math.cos(a), Math.sin(a), 45, Math.max(1.6, S.ly - 0.4), 0.02); this.si = (i + 1) % 12; }
    const V = S.voices, n = V.length, t = S.t; let left = S.q === 'high' ? 2 : 1; for (let k = 0; k < n && left > 0; k++) { this.vi = (this.vi + 1) % n; const v = V[this.vi]; if (!(v.key || v.end > t + 0.25) || v.free) continue; const dx = v.x - S.lx, dz = v.z - S.lz, d = Math.hypot(dx, dz) || 1, s = v.probe === 0 ? 0 : v.probe === 1 ? 1.7 : -1.7, b = this.blocked(nav, S.lx, S.ly, S.lz, v.x - (dz / d) * s, Math.max(1.2, v.y), v.z + (dx / d) * s); left--; const bit = 1 << v.probe; v.hit = b ? v.hit | bit : v.hit & ~bit; v.probe = (v.probe + 1) % 3; v.occT = (v.hit & 1 ? 0.5 : 0) + (v.hit & 2 ? 0.25 : 0) + (v.hit & 4 ? 0.25 : 0); }
    const k = 1 - Math.exp(-dt * 7); for (let j = 0; j < n; j++) { const v = V[j]; if (!(v.key || v.end > t)) continue; v.occ += (v.occT - v.occ) * k; if ((j & 3) === (S.turn & 3)) S.tune(v); }
  }
  // dò cây (tán lá trên đầu) và mép nước quanh mình, mỗi khung hai điểm
  probe(g, p, c) {
    const F = g.fields; for (let k = 0; k < 2; k++) { const a = R() * 6.283, r = 4 + R() * 26, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (F && F.cpu) { if (F.shelter(x, z) === 0.55 && !this.trees.some((q) => Math.hypot(q.x - x, q.z - z) < 7)) { if (this.trees.length < 6) this.trees.push({ x, z, la: {}, ve: {}, de: {}, s: R() }); } } }
    const w = this.water, r = w && R() < 0.6 ? w.d * (0.7 + R() * 0.32) : 3 + R() * 48, a = w && R() < 0.5 ? Math.atan2(w.z - p.z, w.x - p.x) + (R() - 0.5) * 0.7 : R() * 6.283, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (w) w.d = Math.hypot(w.x - p.x, w.z - p.z); if (w && w.d > 60) this.water = null; else if ((!w || r < w.d) && g.nav.isWater(x, z)) { if (w) { w.x = x; w.z = z; w.d = r; } else this.water = { x, z, d: r }; } void c;
  }
  // chỗ đứng: rộng hẹp, có mái không, dưới gầm cầu không → trọng số phòng vang, mặt đường dưới chân
  airs(S, g, p, c) {
    const D = this.scan; let w = 90, open = 0, m = 0; for (let i = 0; i < 6; i++) w = Math.min(w, D[i] + D[i + 6]); for (let i = 0; i < 12; i++) { if (D[i] > 44) open++; m += D[i]; } this.width += (w - this.width) * 0.35; this.open += (open / 12 - this.open) * 0.35; this.near = m / 12;
    const F = g.fields, nav = g.nav, y = g.player.y, roof = F ? F.shelter(p.x, p.z) : 0, er = nav.hasElev && nav.elevatedAt(p.x, p.z, Infinity), un = er && nav.eY > y + 2.5 ? 1 : 0; this.roof = roof; this.under += (un - this.under) * 0.4;
    const W = this.w, u = this.under, mai = roof === 1 && !un ? 0.55 : 0, k = (1 - u) * (1 - mai), ngo = 1 - smooth(5.5, 10, this.width), qu = smooth(20, 34, this.width) * smooth(1, 0.55, this.open), pho = Math.max(0, (1 - ngo) * (1 - smooth(20, 34, this.width))) * (1 - 0.6 * this.open), E = F ? F.enclosure(p.x, p.z) : 0; W.gam = u * 0.9; W.mai = mai; W.ngo = k * ngo * (0.75 + 0.35 * E); W.pho = k * pho * 0.72; W.quang = k * qu * 0.8; S.air(W);
    const s = this.sim.by.surface ? this.sim.surface(p.x, p.z) : null; this.wet = s ? Math.max(s.wet, s.puddle) : 0; const deck = nav.decks.length && nav.deckAt(p.x, p.z, 0.3); this.ground = deck ? 'buoc_go' : nav.onRoad(p.x, p.z) ? 'buoc_nhua' : roof === 0.55 && this.trees.length > 3 && !nav.nearestRoad(p.x, p.z, 7) ? 'buoc_dat' : 'buoc_gach';
    this.backs(S, g, p, c);
  }
  side(S, x, z) { const dx = x - S.lx, dz = z - S.lz, d = Math.hypot(dx, dz) || 1; return (dz * S.fx - dx * S.fz) / Math.max(d, 3); }
  // nền hai tai, 5 lần mỗi giây
  backs(S, g, p, c) {
    let l = 0, r = 0, n = 0, pick = null; for (const a of g.traffic.agents) { const d2 = (a.x - S.lx) ** 2 + (a.z - S.lz) ** 2; if (d2 > 48000) continue; n++; if (R() < 1 / n) pick = a; const e = (a.type >= 3 ? 1.7 : 1) * (0.25 + Math.min(1, a.v / 7)) * 16 / Math.max(120, d2), q = this.side(S, a.x, a.z); l += e * (1 - q); r += e * (1 + q); }
    if (pick) this.bo += (this.occlusion(S.lx, S.lz, pick.x, pick.z, S.ly, 1.2) - this.bo) * 0.06; const V = veil(this.bo), day = 1 - c.night, city = 0.012 + 0.022 * day, k = V.gain * 0.3, u = this.under; S.bed('xe_xa', city + k * Math.sqrt(l) * (1 + u), city + k * Math.sqrt(r) * (1 + u), u > 0.4 ? 420 : 900 + V.hz * 0.35);
    let f = 0, fl = 0, fr = 0; for (const a of g.crowd.all) { const d = Math.hypot(a.x - S.lx, a.z - S.lz); if (d < 9 || d > 75) continue; const q = this.side(S, a.x, a.z), e = 7 / d; f++; fl += e * (1 - q); fr += e * (1 + q); } const m = f > 7 ? smooth(7, 40, f) * 0.05 : 0; S.bed('ri_rao_dong', m * Math.sqrt(fl), m * Math.sqrt(fr), 2600);
    const rn = c.rain || 0, wd = c.wind || 0, roof = this.roof, gust = 0.75 + 0.25 * Math.sin(this.time * 0.31) * Math.sin(this.time * 0.17 + 1), wv = Math.max(0, wd - 0.12) * (0.25 + 0.75 * this.open) * 0.24 * gust; S.bed('gio', wv * (1 + 0.25 * Math.sin(this.time * 0.13)), wv * (1 - 0.25 * Math.sin(this.time * 0.13)), 700 + wd * 1500);
    const M = rn > 0.02 ? rn ** 0.8 : 0, dry = roof === 1; S.bed('mua_duong', M * (dry ? 0.17 : 0.34), M * (dry ? 0.17 : 0.34), dry ? 3800 : 18000); const ton = hash(Math.round(p.x / 9) * 31 + Math.round(p.z / 9), 5) < 0.55, bike = g.player.mode === 'bike' ? 0.07 : 0; S.bed('mua_ton', dry && ton ? M * 0.36 : 0, dry && ton ? M * 0.36 : 0); S.bed('mua_bat', dry ? (ton ? 0 : M * 0.4) : M * bike, dry ? (ton ? 0 : M * 0.4) : M * bike, dry ? 18000 : 2500);
    const tree = roof === 0.55 ? 0.3 : 0.04 * Math.min(4, this.trees.length); S.bed('mua_la', M * tree, M * tree); const w = this.water; if (w && M) { const q = this.side(S, w.x, w.z), e = M * 0.42 * fall(w.d, 7); S.bed('mua_nuoc', e * Math.sqrt(1 - q), e * Math.sqrt(1 + q)); } else S.bed('mua_nuoc', 0, 0);
  }

  // Mỗi giây: quán nào đang mở quanh đây, mấy người ngồi, mái hiên nào gần, thợ nào đang gõ
  openNow(v, h) { const s = this.sim.by.shop && this.sim.by.shop.at(v.x, v.z); if (s && s.open !== undefined && Math.hypot((s.x ?? v.x) - v.x, (s.z ?? v.z) - v.z) < 4) return !!s.open; const hh = h < 4 ? h + 24 : h; let any = false; for (const q of v.seats) { if (hh >= q.h0 && hh < q.h1) { if (q.role === 1 || q.role === 3) return true; any = true; } } return any; }
  survey(g, p, c) {
    const P = this.places, h = c.h; for (const q of P.values()) q.n = q.on = 0; this.eaves.length = 0; const smithy = this.smiths; let tin = null;
    for (const ch of g.chunks.loaded.values()) { if (Math.abs(ch.x - p.x) > 64 + 80 || Math.abs(ch.z - p.z) > 64 + 80) continue; if (ch.venues) for (const v of ch.venues) { if (!HO[v.kind]) continue; const d = Math.hypot(v.x - p.x, v.z - p.z); if (d > 75) continue; let q = P.get(v); if (!q) P.set(v, (q = { v, x: v.x + Math.sin(v.yaw) * 1.1, z: v.z + Math.cos(v.yaw) * 1.1, kind: v.kind, s: hash(v.seed, 81), t: this.time + R() * 5, t2: this.time + 10 + R() * 50, mur: {}, mach: {}, n: 0, on: 0, who: null })); q.d = d; q.on = this.openNow(v, h) ? 1 : 0; }
      const D = ch.doors; if (D && (c.rain > 0.05 || c.rain < 0.05 && this.wet > 0.2)) for (let i = 0; i < D.length; i += 5) { const d = Math.hypot(D[i] - p.x, D[i + 1] - p.z); if (d < 14 && this.eaves.length < 12) this.eaves.push({ x: D[i], z: D[i + 1], d, k: D[i] * 7 + D[i + 1] }); } }
    for (const [v, q] of P) if (Math.hypot(q.x - p.x, q.z - p.z) > 95) P.delete(v); this.eaves.sort((a, b) => a.d - b.d);
    for (const l of this.lone.values()) l.n = 0; const sit = (f) => { let best = null, bd = 20; for (const q of P.values()) { const d = (q.x - f.x) ** 2 + (q.z - f.z) ** 2; if (d < bd) { bd = d; best = q; } } if (best) { best.n++; if (R() < 1 / best.n) best.who = f; return; } if (this.lone.size > 40) this.lone.clear(); const k = Math.round(f.x / 5) * 65537 + Math.round(f.z / 5); let q = this.lone.get(k); if (!q) this.lone.set(k, (q = { x: f.x, z: f.z, n: 0 })); q.n++; }; for (const f of g.crowd.folk) if (Math.abs(f.x - p.x) < 60 && Math.abs(f.z - p.z) < 60) sit(f); for (const a of g.crowd.people) if ((a.sat || (a.spot && a.sp < 0.1)) && Math.abs(a.x - p.x) < 60 && Math.abs(a.z - p.z) < 60) sit(a);
    for (let i = this.trees.length - 1; i >= 0; i--) { const q = this.trees[i]; if (Math.hypot(q.x - p.x, q.z - p.z) > 42) this.trees.splice(i, 1); } { const W = g.world.trees; for (let i = 0; i < W.length && this.trees.length < 6; i += 2) if (Math.abs(W[i] - p.x) < 34 && Math.abs(W[i + 1] - p.z) < 34 && !this.trees.some((q) => q.x === W[i] || Math.hypot(q.x - W[i], q.z - W[i + 1]) < 7)) this.trees.push({ x: W[i], z: W[i + 1], la: {}, ve: {}, de: {}, s: R() }); }
    // phố Hàng Thiếc gõ tôn, phố Lò Rèn còn vài lò: thợ ngồi trước cửa thật của phố ấy
    if (!this.streets) { this.streets = []; const N = g.world.names, a = N.indexOf('Phố Hàng Thiếc'), b = N.indexOf('Phố Lò Rèn'); for (const r of g.world.roads) if ((r.name === a || r.name === b) && r.name >= 0) this.streets.push([r, r.name === a]); } if (this.streets.some(([r]) => Math.abs(r.p[0] - p.x) < 260 && Math.abs(r.p[1] - p.z) < 260)) tin = true;
    if (!tin) this.smiths = null; else if (!smithy || !smithy.length || this.smithN !== g.chunks.loaded.size) { this.smithN = g.chunks.loaded.size; const out = []; for (const ch of g.chunks.loaded.values()) { const D = ch.doors; if (!D || Math.abs(ch.x - p.x) > 330 || Math.abs(ch.z - p.z) > 330) continue; for (let i = 0; i < D.length; i += 5) { const s = Math.round(D[i] * 3) * 31 + Math.round(D[i + 1] * 3), near = this.streets.find(([r]) => { const q = r.p; for (let j = 0; j < q.length - 2; j += 2) { const ax = q[j], az = q[j + 1], bx = q[j + 2] - ax, bz = q[j + 3] - az, u = clamp(((D[i] - ax) * bx + (D[i + 1] - az) * bz) / (bx * bx + bz * bz || 1), 0, 1); if (Math.hypot(ax + bx * u - D[i], az + bz * u - D[i + 1]) < r.w / 2 + 6) return true; } return false; }); if (near && hash(s, 3) < (near[1] ? 0.3 : 0.13)) out.push({ x: D[i], z: D[i + 1], tin: near[1], s: hash(s, 4), t: this.time + hash(s, 5) * 6, left: 0 }); } } this.smiths = out; } if (this.smiths) { for (const q of this.smiths) q.d = Math.hypot(q.x - p.x, q.z - p.z); this.smiths.sort((a, b) => a.d - b.d); }
  }

  // ----- tiếng lặp: gom hết những thứ đang kêu, chọn những thứ nghe rõ nhất -----
  add(key, name, x, y, z, vol, ref, o) { if (this.wn >= this.W.length || vol < 0.004) return; const l = this.S.level(x, y, z, vol, ref); if (l < 0.004) return; const w = this.W[this.wn++]; w.key = key; w.name = name; w.x = x; w.y = y; w.z = z; w.vol = vol; w.ref = ref; w.o = o || null; w.pri = l * (this.S.find(key) ? 1.3 : 1); w.used = false; return w; }
  engine(a) { return a.snd || (a.dap ? 'xe_dap' : a.dien || (a.type === 1 && frac(a.pref * 53) < 0.16) ? 'may_dien' : MAY[a.type] || 'may_so'); } // chừng một phần sáu xe ga là xe điện (ước chừng)
  loops(S, g, p, c) {
    this.wn = 0; const lim = Math.floor(S.n * 0.65), nEng = Math.floor(S.n * 0.36), day = 1 - c.night;
    // xe: vài chiếc gần nhất
    const E = this._e || (this._e = []); E.length = 0; for (const a of g.traffic.agents) { const d = Math.hypot(a.x - S.lx, a.z - S.lz); if (d < 60) { a._sd = d * (a.type >= 3 ? 0.8 : 1); E.push(a); } } E.sort((a, b) => a._sd - b._sd); for (let i = 0; i < E.length && i < nEng; i++) { const a = E[i]; this.add(a, this.engine(a), a.x, (a.y || 0) + 0.5, a.z, 0.5, a.type >= 3 ? 3.4 : 2.4, 'xe'); }
    // quán: người ngồi rì rầm, chảo xèo, tông đơ
    for (const q of this.places.values()) { if (q.n > 1) { const dong = q.n > 5 || q.kind === 'bia'; const w = this.add(q.mur, dong ? 'ri_rao_dong' : 'ri_rao', q.x, 1.1, q.z, Math.min(0.5, 0.18 * Math.sqrt(q.n) * (c.night > 0.5 && q.kind === 'bia' ? 1.25 : 1)), 1.8, 'cho'); if (w) w.rate = 0.92 + q.s * 0.17; } /* mỗi bàn một giọng cao thấp khác nhau */ if (!q.on) continue; const beat = Math.sin(this.time * (0.11 + q.s * 0.09) + q.s * 40); if (q.kind === 'an' && q.s < 0.62 && beat > -0.25) this.add(q.mach, 'xeo', q.x, 0.8, q.z, 0.2 + 0.1 * beat, 1.6, 'cho'); else if (q.kind === 'cattoc' && q.n > 0 && beat > -0.1) this.add(q.mach, 'tong_do', q.x, 1.3, q.z, 0.09, 1.3, 'cho'); }
    for (const q of this.lone.values()) if (q.n > 1) this.add(q, q.n > 5 ? 'ri_rao_dong' : 'ri_rao', q.x, 1.1, q.z, 0.19 * Math.sqrt(q.n), 1.8, 'cho'); let two = 0; for (const a of g.crowd.people) if (a.mate && two < 2) { const d = Math.hypot(a.x - S.lx, a.z - S.lz); if (d < 9) { two++; const w = this.add(a, 'ri_rao', a.x, 1.5, a.z, 0.13, 1.2, 'cho'); if (w) w.who = a; } }
    // chợ có mái: tiếng người bên trong vọng ra theo giờ họp (Đồng Xuân ban ngày, Long Biên nửa đêm tới sáng)
    if (c.h > 6.5 && c.h < 18.2) this.add(this.k.dx || (this.k.dx = {}), 'ri_rao_dong', -339, 2.5, -1025, 0.5, 16, 'cho'); if (c.h > 23 || c.h < 7) this.add(this.k.lb || (this.k.lb = {}), 'ri_rao_dong', -162, 2, -1370, 0.45, 14, 'cho');
    // cây, nước, côn trùng
    const heat = c.month > 4.1 && c.month < 7.9 && c.h > 5.5 && c.h < 18.4 && c.rain < 0.05, warm = c.month > 2.6 && c.month < 11 ? 1 : 0.15; for (let i = 0; i < this.trees.length; i++) { const q = this.trees[i], wv = Math.max(0, c.wind - 0.15); if (i < 3 && wv > 0) this.add(q.la, 'la', q.x, 6, q.z, 0.2 * wv * (0.8 + 0.4 * Math.sin(this.time * 0.4 + q.s * 9)), 4, 'nen'); if (heat && q.s < 0.75) { const w = this.add(q.ve, 've', q.x, 6.5, q.z, 0.19 * clamp(0.55 + Math.sin(this.time * 0.13 + q.s * 20), 0, 1.2), 4.5, 'nen'); if (w) w.rate = 0.94 + q.s * 0.14; } if (c.night > 0.5 && c.rain < 0.2 && q.s > 0.35) { const w = this.add(q.de, 'de', q.x + 2 * (q.s - 0.5), 0.2, q.z, 0.05 * warm * c.night, 2.4, 'nen'); if (w) w.rate = 0.95 + q.s * 0.1; } }
    if (this.water) this.add(this.k.song, 'song', this.water.x, 0, this.water.z, 0.11 + 0.16 * c.wind, 4, 'nen');
    if (c.rain > 0.08 && this.roof !== 1) for (let i = 0; i < 2 && i < this.eaves.length; i++) { const e = this.eaves[i]; this.add(this.eaveKey(i, e), hash(e.k | 0, 5) < 0.55 ? 'mua_ton' : 'mua_bat', e.x, 2.7, e.z, 0.24 * c.rain, 1.5, 'nen'); }
    const tr = g.train; if (tr && tr.active && tr.near < 300) this.add(this.k.tau, 'tau', tr.nx, 1, tr.nz, 0.85, 11, 'tau'); void p; void day;

    const L = this._l || (this._l = []); L.length = 0; for (let i = 0; i < this.wn; i++) L.push(this.W[i]); L.sort((a, b) => b.pri - a.pri); if (L.length > lim) L.length = lim;
    for (const v of S.voices) { if (!v.key) continue; let w = null; for (const q of L) if (q.key === v.key && q.name === v.name) { w = q; break; } if (!w) { S.hush(v, 0.35); continue; } w.used = true; if (v.kind !== 'xe') { v.vol = w.vol; v.x = w.x; v.z = w.z; this.move(S, v, 0.12); } v.pri = w.pri; }
    for (const w of L) { if (w.used) continue; const k = w.o; S.play(w.name, w.x, w.y, w.z, { key: w.key, vol: k === 'xe' ? 0.02 : w.vol, ref: w.ref, rate: w.rate || 1, bus: k === 'xe' || k === 'tau' ? 'viec' : k, kind: k, pri: w.pri / Math.max(1e-4, S.level(w.x, w.y, w.z, w.vol, w.ref)), who: k === 'xe' ? w.key : w.who, occ: this.occlusion(S.lx, S.lz, w.x, w.z, S.ly, Math.max(1.2, w.y)), wet: k === 'nen' ? 0.4 : 1 }); w.rate = 0; w.who = null; }
  }
  eaveKey(i, e) { const m = this.ek || (this.ek = new Map()); let k = m.get(e.k); if (!k) { if (m.size > 60) m.clear(); m.set(e.k, (k = {})); } void i; return k; }
  move(S, v, tau) { const P = v.pan, t = S.t; if (P.positionX) { P.positionX.setTargetAtTime(v.x, t, tau); P.positionZ.setTargetAtTime(v.z, t, tau); } else P.setPosition(v.x, v.y, v.z); }
  // vật mang tiếng thì đi, tiếng đi theo; xe thì máy gầm theo ga, tới gần thì cao lên, đi qua thì trầm xuống
  follow(S, dt, g) {
    const V = S.voices, t = S.t; for (let j = 0; j < V.length; j++) { const v = V[j], a = v.o; if (!a || !(v.key || v.end > t) || a.x > 1e8) continue; v.x = a.x; v.z = a.z; if (v.kind !== 'xe') { if ((j & 3) === (S.turn & 3)) this.move(S, v, 0.05); continue; } if (j % 2 !== (S.turn & 1) && !v.fresh) { v.acc = (v.acc || 0) + dt; continue; }
      const el = dt + (v.acc || 0); v.acc = 0; this.move(S, v, 0.035); const d = Math.hypot(a.x - S.lx, a.z - S.lz), sp = Math.abs(a.v || 0); if (v.last !== a) { v.last = a; v.pd = d; v.pv = sp; v.dop = 0; v.ld = 0; } const vr = clamp((v.pd - d) / Math.max(el, 1e-3), -26, 26); v.pd = d; v.dop += (vr - v.dop) * Math.min(1, el * 9); v.ld += (clamp((sp - v.pv) / Math.max(el, 1e-3) / 2.2, 0, 1) - v.ld) * Math.min(1, el * 4); v.pv = sp;
      let r, vol; const n = v.name; if (n === 'may_dien') { r = 0.35 + sp / 9; vol = Math.min(0.3, sp * 0.045); } else if (n === 'xe_dap') { r = clamp(sp / 4, 0.2, 1.6); vol = Math.min(0.14, sp * 0.05); } else if (n === 'may_oto' || n === 'may_buyt') { r = 0.62 + sp / 15 + v.ld * 0.2; vol = 0.26 + sp * 0.035 + v.ld * 0.15; } else { let k = 0; while (k < 3 && sp > GEARS[k]) k++; const lo = k ? GEARS[k - 1] * 0.62 : 0; r = n === 'may_ga' ? 0.62 + Math.min(1, sp / 13) * 0.75 + v.ld * 0.25 : 0.56 + clamp((sp - lo) / (GEARS[k] - lo), 0, 1) * 0.95 + v.ld * 0.2; vol = 0.2 + Math.min(0.22, sp * 0.03) + v.ld * 0.22; }
      const s = a.pref || 0.5, f = (r * (0.9 + 0.2 * frac(s * 37)) * 343) / (343 - v.dop * 1.4); if (v.src && Math.abs(f - v.rate) > 0.006) { v.src.playbackRate.setTargetAtTime(f, t, 0.05); v.rate = f; } v.vol = vol; }
    // bước chân người đi gần: dép lê hay giày
    let n = 0; const st = this.legs; for (const a of g.crowd.people) { const dx = a.x - S.lx, dz = a.z - S.lz; if (dx * dx + dz * dz > 64 || !(a.sp > 0.3)) continue; const k = Math.floor((a.dist || 0) / 0.68), o = st.get(a); st.set(a, k); if (o === undefined || o === k || n > 2) continue; n++; const b = a.b, dep = b && (b.old || b.job === 'hangrong' || b.job === 'noitro' || b.kid), wet = this.wet > 0.45 && !this.roof; this.emit(wet && k & 1 ? 'buoc_uot' : dep ? 'dep' : 'buoc_gach', a.x, 0.1, a.z, { vol: dep ? 0.13 : 0.09, ref: 1.2, rate: (a.kid ? 1.25 : 1) * (0.92 + R() * 0.16), occ: 0, pri: 0.6 }); }
  }

  // ----- tiếng lẻ có nguyên nhân -----
  shots(S, dt, g, p, c) {
    const T = this.T, t = this.time, calm = !(g.story && g.story.busy), day = c.night < 0.5, any = (L) => L[(R() * L.length) | 0];
    for (const q of this.places.values()) { if (t < q.t || q.d > 45) continue; const n = Math.max(1, q.n), f = q.who; if (!q.n && !(q.on && q.kind !== 'caphe')) { q.t = t + 3; continue; } const at = f && Math.hypot(f.x - q.x, f.z - q.z) < 6 ? f : q, o = { ref: 1.5, rate: 0.9 + R() * 0.2, bus: 'cho', vol: 0.16 + R() * 0.12 };
      if (q.kind === 'an') { if (q.n && R() < 0.72) this.emit('bat', at.x, 0.7, at.z, o); else if (q.on && q.s < 0.62) this.emit('chao', q.x, 0.9, q.z, o); q.t = t + (1.2 + R() * 7) / Math.sqrt(n); } else if (q.kind === 'bia') { if (q.n) this.emit('coc_bia', at.x, 0.7, at.z, { ...o, vol: 0.26 }); q.t = t + (2 + R() * 9) / Math.sqrt(n); } else if (q.kind === 'cattoc') { if (q.n) this.emit('keo', q.x, 1.4, q.z, o); q.t = t + 5 + R() * 12; } else if (q.kind === 'suaxe') { if (q.on) { if (R() < 0.25) this.emit('hoi', q.x, 0.4, q.z, { ...o, vol: 0.2 }); else for (let i = 0, k = 2 + R() * 4; i < k; i++) this.emit('bua', q.x, 0.5, q.z, { ...o, at: i * 0.36 + R() * 0.05, vol: 0.2 + R() * 0.1 }); } q.t = t + 6 + R() * 16; }
      else { if (q.n) this.emit(q.kind === 'caphe' && R() < 0.5 ? 'thia' : 'coc', at.x, 0.6, at.z, { ...o, vol: 0.13 }); q.t = t + (3 + R() * 12) / Math.sqrt(n); if (q.kind === 'trada' && q.n > 1 && t > q.t2 && f && f.b && !f.b.fem && f.b.age > 19) { q.t2 = t + 50 + R() * 90; this.emit('dieu', f.x, 0.7, f.z, { ...o, vol: 0.3 }); } } }
    if (this.smiths) { const h = c.h, on = (h > 7.6 && h < 11.7) || (h > 13.4 && h < 17.9); if (on) for (let i = 0; i < this.smiths.length && i < 6; i++) { const s = this.smiths[i]; if (t < s.t || s.d > 110) continue; if (s.left <= 0) { s.left = 4 + ((R() * 9) | 0); s.t = t + 0.8 + R() * (c.dow === 6 ? 14 : 5); s.gap = 0.2 + s.s * 0.16; continue; } s.left--; s.t = t + s.gap * (0.93 + R() * 0.14); this.emit(s.tin ? ['thiec', 'thiec2', 'thiec3'][(s.s * 3) | 0] : 'bua', s.x, 0.7, s.z, { vol: (s.tin ? 0.34 : 0.3) * (0.7 + R() * 0.4), ref: 2.6, rate: (s.tin ? 0.94 : 0.7) + s.s * 0.12 + R() * 0.02, bus: 'cho', pri: 0.7 }); } }
    // hàng rong rao: mỗi người một điệu, cố định theo người
    if (calm && day && c.rain < 0.25) for (const a of g.crowd.people) { if (!a.vendor) continue; let q = this.vend.get(a); if (!q) this.vend.set(a, (q = { t: t + 2 + R() * 9, k: hash((a.b ? a.b.s : 7) | 0, 83) })); if (t < q.t) continue; const d = Math.hypot(a.x - S.lx, a.z - S.lz); q.t = t + 13 + R() * 17; if (d < 60) this.emit(['rao1', 'rao2', 'rao3', 'ken', 'chuong_rong'][(q.k * 5) | 0], a.x, 1.2, a.z, { vol: q.k > 0.8 ? 0.2 : 0.24, ref: 3, rate: 0.96 + q.k * 0.08, bus: 'cho', who: a, pri: 1.3 }); }
    // còi vọng lại từ một chiếc xe có thật ở phía xa; ban đêm thưa hẳn
    if ((T.horn -= dt) <= 0) { T.horn = (day ? 3 : 14) + R() * (day ? 8 : 20); const L = g.traffic.agents; if (L.length) for (let i = 0; i < 6; i++) { const a = any(L), d = Math.hypot(a.x - S.lx, a.z - S.lz); if (d > 45 && d < 170 && !a.dap) { this.honk(a.x, a.z, a, a.type, 1.5); break; } } }
    if ((T.bird -= dt) <= 0) { const dawn = c.h > 5 && c.h < 7.6; T.bird = (dawn ? 0.5 : 1.6) + R() * (dawn ? 1.6 : 6); if (day && c.rain < 0.08 && this.trees.length) { const q = any(this.trees); this.emit(any(['se1', 'se2', 'se3']), q.x + R() * 3, 5 + R() * 3, q.z + R() * 3, { vol: dawn ? 0.2 : 0.14, ref: 3.5, rate: 0.9 + R() * 0.3, bus: 'nen', pri: 0.8 }); } }
    if ((T.frog -= dt) <= 0) { T.frog = 0.5 + R() * 1.9; const w = this.water; if (w && c.night > 0.55 && c.month > 2.8 && c.month < 10.8 && c.rain < 0.6 && (g.weather.wet > 0.3 || c.rain > 0.02)) { const k = (R() * 4) | 0, a = Math.atan2(w.z - p.z, w.x - p.x) + (k - 1.5) * 0.45, r = w.d + 2 + k * 3; this.emit(['ech', 'nhai', 'enh', 'nhai'][k], p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r, { vol: 0.24, ref: 5, rate: 0.92 + k * 0.05 + R() * 0.05, bus: 'nen', occ: 0 }); } } // ếch, nhái, ễnh ương: mỗi con một góc hồ
    if ((T.drip -= dt) <= 0) { T.drip = 0.2 + R() * (1.7 - this.wet); if (this.wet > 0.3 && c.rain < 0.25 && this.eaves.length) { const e = this.eaves[(R() * Math.min(5, this.eaves.length)) | 0]; this.emit('giot', e.x + R() * 2 - 1, 0.1, e.z + R() * 2 - 1, { vol: 0.16 + R() * 0.12, ref: 1.6, rate: 0.7 + R() * 0.8, bus: 'nen' }); } }
    for (let i = this.toll.length - 1; i >= 0; i--) { const q = this.toll[i]; if (t < q.at) continue; this.toll.splice(i, 1); if (this.time - q.at < 1) S.play(q.name, q.x, q.y, q.z, { vol: q.vol, ref: q.ref, rate: q.rate, wet: 1.3, bus: 'cho', pri: 1.5, occ: Math.min(0.5, this.occlusion(S.lx, S.lz, q.x, q.z, S.ly, q.y)) }); }
  }
  // chuông chùa, chuông nhà thờ, đồng hồ bưu điện, loa phường: đúng giờ mới có, và phải ở trong tầm nghe
  hours(S, c, p) {
    const h = c.h, a = this.h0; this.h0 = h; if (a === null || c.jump || h < a || h - a > 0.2) return; const at = (T) => a < T && h >= T, ring = (L, x, z, y, o, n, gap, rate) => { const d = Math.hypot(x - p.x, z - p.z); if (d > L) return; for (let i = 0; i < n; i++) this.toll.push({ at: this.time + 0.1 + i * gap, x, y, z, ...o, rate: rate ? rate(i) : o.rate || 1 }); };
    for (const T of [4.75, 18]) if (at(T)) for (const [i, [x, z]] of CHUA.entries()) ring(520, x, z, 5, { name: 'chuong_chua', vol: 0.55, ref: 26, rate: 0.9 + hash(i, 6) * 0.25 }, 9, 8.5 + hash(i, 7) * 2);
    for (const T of [5.5, 12, 18.2]) if (at(T)) for (const [x, z] of NHA_THO) ring(650, x, z, 26, { name: 'chuong_nho', vol: 0.5, ref: 30 }, 14, 1.45, (i) => [0.62, 0.78, 0.93][i % 3]);
    if (Math.floor(h) !== Math.floor(a) && h >= 6 && h < 22.5) ring(520, BUU_DIEN[0], BUU_DIEN[1], 24, { name: 'chuong_nho', vol: 0.42, ref: 24, rate: 0.7 }, (Math.floor(h) + 11) % 12 + 1, 2.3);
    if (at(7) || at(7.1) || at(7.2)) { const s = 3 * CS, gx = Math.floor(p.x / s), gz = Math.floor(p.z / s), rd = this.sim.g.nav.nearestRoad((gx + 0.3 + hash(gx * 91 + gz, 8) * 0.4) * s, (gz + 0.3 + hash(gx * 91 + gz, 9) * 0.4) * s, 90, (r) => r.veh && !r.elev); if (rd) this.toll.push({ at: this.time + 0.5, name: 'loa', x: rd.px + rd.r.w / 2 + 1, y: 6.5, z: rd.pz, vol: 0.42, ref: 11 }); } // cái loa trên cột đầu phố của phường mình đang đứng
  }
  reset() { this.places.clear(); this.toll.length = 0; }
}
