// Nhạc trưởng của phần sống: giữ đồng hồ, bus, trí nhớ, dân phố, rồi gọi từng hệ theo một thứ tự cố định mỗi khung.
// Một hệ là một đối tượng { name, start?(sim), update?(dt, sim), save?(), load?(v), offers?(sim) → [{ d, text, act, pri }], who?(a) } đăng ký bằng sim.add().
//   offers: những việc làm được ngay lúc này (phím E): d là khoảng cách, pri càng lớn càng được ưu tiên, text là chữ hiện lên, act(sim) khi bấm.
// g: các tay nắm của game mà hệ nào cũng dùng được (player, nav, crowd, traffic, chunks, weather, season, hud, audio, passport, story, fares, camera, scene, mats...).
import { Clock } from './clock.js';
import { Bus } from './bus.js';
import { Memory, LifeSave } from './memory.js';
import { Life } from './life.js';
import { Picker } from './offer.js';

export class Sim {
  constructor(g, { storage, fresh = false } = {}) {
    this.g = g; this.clock = new Clock(); this.bus = new Bus(this.clock); this.memory = new Memory(this.clock); this.save = new LifeSave(storage); if (fresh) this.save.old = null; this.readonly = fresh;
    this.life = new Life({ world: g.world, clock: this.clock, bus: this.bus, memory: this.memory }); this.life.chunks = g.chunks.loaded; g.crowd.life = this.life; this.systems = []; this.by = {}; this.cost = {}; this.saveT = 0; this.offer = null;
    this.save.add('nho', { save: () => this.memory.pack(), load: (v) => this.memory.unpack(v) });
  }
  add(sys) { this.systems.push(sys); this.by[sys.name] = sys; if (sys.start) sys.start(this); if (sys.save) this.save.add(sys.name, sys); return sys; }
  // gọi đầu khung, trước khi người và xe nhúc nhích
  tick(dt) { const { sky, season, weather } = this.g, c = this.clock; c.tick(dt, { h: sky.hours, day: season.day, dow: season.dow, month: season.month, speed: sky.speed }); c.rain = weather.v.rain; c.wind = weather.v.wind; c.night = sky.night; c.cold = season.cold; c.nom = season.nom; c.heat = season.month > 3.8 && season.month < 9 ? 1 : season.cold > 0.4 ? 0 : 0.4;
    const v = weather.v, M = this.by && this.by.troi, tao = v.rain < 0.05; c.over = v.over || 0; c.mist = v.mist || 0; c.puddle = weather.puddle || 0; c.nang = c.over < 0.4 && tao && c.h > 6 && c.h < 17.8; c.sap = !!(M && M.sap); // có nắng, sắp mưa, vừa tạnh: người phố nói chuyện trời theo mấy nhãn này (chat.js troi)
    c.tanh = tao && (weather.to === 'after' || !!(M && !M.wet && c.play - M.at.tanh < 400)); }
  update(dt) {
    this.bus.pump(); const on = performance.now(); let t0 = on;
    for (const s of this.systems) { if (!s.update) continue; s.update(dt, this); const t = performance.now(); this.cost[s.name] = (this.cost[s.name] || 0) * 0.95 + (t - t0) * 0.05; t0 = t; }
    this.cost.all = (this.cost.all || 0) * 0.95 + (t0 - on) * 0.05;
    if ((this.saveT += dt) > 15) this.store();
  }
  // việc nên mời lúc này: chọn theo hướng nhìn và khoảng cách, giữ ổn định (sim/offer.js). more: lời mời của vỏ game (truyện, cuốc xe, món ăn...). at: chỗ neo nhãn, hold: số giây phải giữ nút.
  // Lời mời không có chữ (text rỗng) là hệ ấy đang giữ nút chính cho riêng nó (đang nói chuyện, đang xem thực đơn): không vẽ nhãn, không ai chen vào, bấm nút là làm việc của nó
  prompt(view = null, more = null) {
    this.grab = null; const L = this._L || (this._L = []); L.length = 0; if (more) for (const o of more) L.push(o); for (const s of this.systems) { const l = s.offers && s.offers(this); if (l) for (const o of l) { if (!o.text) { this.grab = o; return (this.offer = null); } L.push(o); } }
    const { player: p, cam } = this.g, v = view || this._v || (this._v = {}); if (!view) { v.x = p.pos.x; v.z = p.pos.z; v.yaw = cam.yaw + Math.PI; v.face = p.yaw; } this.picker = this.picker || new Picker(); return (this.offer = this.picker.choose(L, v));
  }
  // ----- dùng chung giữa các hệ -----
  people(x, z, r, fn = null) { const out = []; for (const a of this.g.crowd.all) { if (!a.b || a.gone) continue; const d = Math.hypot(a.x - x, a.z - z); if (d <= r && (!fn || fn(a, d))) out.push([a, d]); } return out.sort((p, q) => p[1] - q[1]); }
  find(pid) { return this.g.crowd.all.find((a) => a.pid === pid) || null; }
  surface(x, z) { return this.by.surface.at(x, z); }
  say(a, line, sec) { return this.by.talk.say(a, line, sec); }
  react(a, re, cause = null) { return this.by.mind.react(a, re, cause); }
  // tiền: số dương là nhận, số âm là trả; không đủ thì trả về false và không trừ
  pay(n) { const P = this.g.passport; if (P.money + n < 0) return false; P.money += n; P.save(); this.g.counts(); return true; }
  store() { this.saveT = 0; if (!this.readonly && !this.save.save()) this.khongLuu = true; }
  reset() { this.save.clear(); this.memory.m.clear(); for (const s of this.systems) if (s.reset) s.reset(this); }
}
