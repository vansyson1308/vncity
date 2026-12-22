// Người của chuyện phố: chọn trong dân phố ai hợp tuổi, hợp giới thì cho giữ vai mãi (mã lưu trong trí nhớ), mời ra đúng chỗ, đi lại bằng chân, xong việc thì về.
// Thân thể nằm trong crowd.extra: actors/crowd.js vẽ và dắt đi như mọi người khác, chỉ là không bao giờ bị cất mất vì đông.
import { bio, seedOf } from '../bio.js';
import { hash } from '../../core/util.js';
import { CS } from '../../world/data.js';
import { NGUOI } from './canh.js';

const RIENG = { thao: 'd:9001:0:1', tuan: 'd:9002:0:1', khang: 'd:9003:0:1' }; // ba người có hồ sơ riêng (game/content/characters)
export class Nguoi {
  constructor(sim) { this.sim = sim; this.vai = {}; this.o = new Map(); this.path = { foot: true, r: { w: 4, closed: false } }; }
  // mã người giữ vai: tìm trong dân của ô phố ấy và tám ô quanh, đúng tuổi, đúng giới, gần nhất
  ma(vai, x, z) {
    if (this.vai[vai]) return this.vai[vai]; const N = NGUOI[vai], sim = this.sim, b0 = sim.g.world.bounds, cx = Math.floor((x - b0.x0) / CS), cz = Math.floor((z - b0.z0) / CS); if (N.rieng) return (this.vai[vai] = RIENG[vai]); let best = null, bs = 1e9; const co = new Set(Object.values(this.vai));
    if (!N.tay) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const q = sim.life.cell(cx + dx, cz + dz); if (!q) continue; for (let i = 0; i < q.n; i++) { const id = `d:${cx + dx}:${cz + dz}:${i}`; if (co.has(id)) continue; const b = bio(id); if (b.age < N.tuoi[0] || b.age > N.tuoi[1] || (N.fem !== undefined && b.fem !== N.fem) || b.job === 'hangrong') continue; const s = Math.abs(dx) + Math.abs(dz) + hash(b.s, 97) + (sim.memory.level(id) ? -1 : 0) + (sim.life.active.has(id) ? 0.5 : 0); if (s < bs) { bs = s; best = id; } } }
    return (this.vai[vai] = best || `d:${cx}:${cz}:${200 + (Math.abs(seedOf(vai)) % 90)}`);
  }
  lyLich(vai, id) { const N = NGUOI[vai], mid = (N.tuoi[0] + N.tuoi[1]) >> 1, b = bio(id, { age: mid, fem: N.fem }); if (N.ten) b.name = N.ten; if (b.age < N.tuoi[0] || b.age > N.tuoi[1]) { b.age = mid; b.kid = mid < 15; b.old = mid > 58; } if (N.fem !== undefined) b.fem = N.fem; if (N.tay) { b.foreign = true; b.que = 'tay'; b.job = 'khach'; } return b; }
  get(vai) { return this.o.get(vai) || null; }
  // đưa một vai ra chỗ (x, z). nha: bước từ trong cửa ra (điểm ấy) thay vì hiện ngay tại chỗ
  moi(vai, x, z, yaw, clip, { tu = null, ghe = null, id: ma = null, hint = null } = {}) {
    let a = this.o.get(vai); if (a && a.ve) { a.ve = 0; a.trip = null; a.toiCho = null; a.gone = false; } if (a && a.toiCho && a.toiCho.x === x && a.toiCho.z === z) return a; const S = this.sim, C = S.g.crowd;
    if (a && Math.hypot(a.x - x, a.z - z) > 40) { this.bo(vai); a = null; }
    if (!a) {
      const id = ma || this.ma(vai, x, z), N = ma ? {} : NGUOI[vai], cu = S.life.active.get(id); if (cu && cu !== a) { const i = C.people.indexOf(cu); if (i >= 0) { cu.trip.over = true; C.drop(i); } } C.folk = C.folk.filter((f) => f.pid !== id); S.life.ledger.delete(id);
      a = C.embody(ma ? bio(ma, hint) : this.lyLich(vai, id)); if (a.b.age >= 15) { a.kid = false; if (a.scale < 0.8) a.scale = 0.9; } if (!ma) a.hat = false; Object.assign(a, N.dang || {}); a.vai = vai; a.mua = 0; a.idle = true; a.seat = true; a.path = null; a.umbAt = 9; a.x = tu ? tu[0] : x; a.z = tu ? tu[1] : z; a.yaw = a.yaw0 = yaw; a.clip = clip; a.dist = 0; a.pause = 0; a.v = S.life.speed(a.b); a.vendor = false; S.life.active.set(id, a); C.extra.push(a); this.o.set(vai, a); if (S.memory.get(id)) S.memory.of(id).giu = 1;
    }
    a.ghe = ghe; const d = Math.hypot(a.x - x, a.z - z); a.toiCho = { x, z, yaw, clip }; if (d < 0.35) this.dung(a); else if (!a.bong) this.buoc(a); return a;
  }
  buoc(a) { a.idle = false; a.seat = false; a.trip = null; a.clip = 'stand'; a.mate = a.bong = { x: a.x, z: a.z, yaw: a.yaw, path: this.path, lat: 0 }; a.path = this.path; a.sideOf = 1; a.lat = 0; a.ket = 0; }
  // vướng mà chưa tới (ket) thì đứng luôn chỗ đang đứng, đừng nhảy cóc trước mắt người chơi
  dung(a, ket = false) { const D = a.toiCho, T = this.sim.by.tales; a.idle = true; a.seat = true; a.trip = null; a.mate = null; a.bong = null; a.path = null; if (!ket || !T.thay(a.x, a.z, 40) && !T.thay(D.x, D.z, 40)) { a.x = D.x; a.z = D.z; } a.yaw0 = D.yaw; a.clip = D.clip; }
  // đi một quãng dài theo vỉa hè như người đi đường; trả về false nếu không có đường
  xa(a, x, z, v = null) { const R = this.sim.life.legsOf({ x: a.x, z: a.z }, { x, z }, 420); if (!R) return false; a.mate = a.bong = null; const T = { b: a.b, id: a.pid, legs: R.legs, len: R.len, side0: R.side0, side1: R.side1, v: v || a.v, act: 'viec', i: 0, day: 0, h1: 99, one: true, from: { x: a.x, z: a.z }, to: { x, z }, s: 0, dir: 1, wait: 0 }; Object.assign(a, { idle: false, seat: false, trip: T, act: 'viec', hand: T.side0 * T.legs[0].dir || 1, off: 0.9, mid: 0.3, path: T.legs[0].path, s: T.legs[0].s0, dir: T.legs[0].dir, pause: 0, gone: false, gx: undefined, gz: undefined, toiCho: { x, z, yaw: a.yaw, clip: 'stand' } }); if (v) a.v = v; a.lat = this.sim.g.crowd.laneOf(a, a.path, a.dir); return true; }
  update(dt, px, pz) {
    for (const [vai, a] of this.o) {
      if (a.bong) { const D = a.toiCho, dx = D.x - a.x, dz = D.z - a.z, d = Math.hypot(dx, dz), y = d > 0.02 ? Math.atan2(dx, dz) : a.yaw, k = Math.min(d, 1.3) / (d || 1), s = Math.sin(y), c = Math.cos(y); a.bong.x = a.x + dx * k - c * 0.58 + s * 0.1; a.bong.z = a.z + dz * k + s * 0.58 + c * 0.1; a.bong.yaw = y; a.ket = (a.sp || 0) < 0.12 ? a.ket + dt : 0; if (d < 0.22) this.dung(a); else if (a.ket > 2.5) this.dung(a, true); }
      else if (a.trip && a.gone) { a.gone = false; if (a.ve) { this.bo(vai); continue; } a.toi = true; a.tc = null; this.dung(Object.assign(a, { toiCho: { ...a.toiCho, x: a.x, z: a.z, yaw: a.yaw } })); }
      if (a.ve) { const d = Math.hypot(a.x - px, a.z - pz); a.veT = (a.veT || 0) + dt; if (d > 70 || (a.veT > 4 && !this.sim.by.tales.thay(a.x, a.z, 60)) || a.veT > 90) this.bo(vai); }
    }
  }
  // xong việc: đi bộ về; đã khuất mắt thì thôi luôn
  ve(vai) { const a = this.o.get(vai); if (!a || a.ve) return; const T = this.sim.by.tales, p = this.sim.g.player.pos; if (Math.hypot(a.x - p.x, a.z - p.z) > 60 || !T.thay(a.x, a.z, 60)) { this.bo(vai); return; } const g = hash(seedOf(a.pid), 31) * 6.283; a.ve = 1; a.re = null; if (!this.xa(a, a.x + Math.cos(g) * 95, a.z + Math.sin(g) * 95) && !this.xa(a, a.x - Math.cos(g) * 95, a.z - Math.sin(g) * 95)) { a.toiCho = { x: a.x, z: a.z, yaw: a.yaw, clip: 'phone' }; this.dung(a); } }
  bo(vai) { const a = this.o.get(vai); if (!a) return; this.o.delete(vai); const E = this.sim.g.crowd.extra, i = E.indexOf(a); if (i >= 0) E.splice(i, 1); if (this.sim.life.active.get(a.pid) === a) this.sim.life.active.delete(a.pid); }
  don() { for (const v of [...this.o.keys()]) this.bo(v); }
}
