// Truyện “Giao cho người trong ảnh”: máy trạng thái, bàn ghế quán nước, chế độ soi ảnh cũ, cuốc xe có kịch bản và đoạn kết trên cầu Long Biên.
// Lời ở script.js, mười hai kiểu ảnh ở frames.js. Trạng thái nằm trong passport.flags.story nên theo cùng bản lưu cũ, không đụng tới dấu, tiền hay khoảnh khắc.
// Nhịp: nhận ảnh ở quán → tìm lại đúng chỗ, đúng giờ, giơ ảnh cũ lên cho khít rồi bấm → mang về quán. Không có hẹn giờ, không có thua.
import * as THREE from 'three';
import { clamp, wrapAngle } from '../core/util.js';
import { truyen } from '../game/noilai.js';
import { skyU } from '../engine/sky.js';
import { T, lang, both } from '../ui/i18n.js';
import { FRAMES, byK, backOf, peeled, STALL, GATE, MONTH, EYE } from './frames.js';
import { LINES, HINT, NOTES, ASK, CHAT, GREET, WHO, at } from './script.js';
import { Stall, PULLEY } from './stall.js';
import { Shade } from './shade.js';
import { photos, crop, toBlob } from './photos.js';
import { Talk, oldSrc } from '../ui/talk.js';

const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const GIVE = { 7: 'mo', 8: 'ba1', 9: 'ba1', 10: 'ba2', 11: 'ba2', 1: 'ba3', 2: 'ba3', 3: 'ba3', 4: 'ba4', 5: 'ba4', 6: 'ba4', 12: 'lat' }; // tấm nào được đưa ở cảnh nào
const BA = { fem: 1, grey: 1, belly: 0.35, tint: [0.3, 0.16, 0.2], pants: 1, hat: false, hair: false, scale: 0.885, umbAt: 9, kid: false }, THANG = { fem: 0, grey: 1, belly: 0.12, tint: [0.3, 0.33, 0.24], pants: 3, hat: false, hair: false, scale: 0.93, umbAt: 9, kid: false }, QUY = { fem: 0, grey: 0.45, belly: 0.6, tint: [0.09, 0.14, 0.26], pants: 4, hat: false, hair: false, scale: 0.97, umbAt: 9, kid: false };
const SOI = 0.78; // cạnh ô ảnh cũ so với cạnh ngắn của màn hình
const quayXe = { x: 165.0, z: -407.6, yaw: Math.PI / 2 }; // chỗ xích lô đậu cạnh quán

export class Story {
  constructor(g) {
    this.g = g; this.S = truyen(g.passport.flags.story, this.fresh()); this.talk = new Talk(g.input, g.audio); this.stall = new Stall(g.scene, g.mats, g.nav); this.shade = new Shade(g.scene, g.nav);
    this.busy = null; this.soi = 0; this.k = 0; this.t = 0; this.lookT = 0; this.vipT = 0; this.near = false; this.idleT = 0; this.hangPrints();
    const [bx, bz] = this.stall.toWorld(0, 0.58), [tx, tz] = this.stall.toWorld(-0.95, 1.3), [qx, qz] = this.stall.toWorld(-0.42, 1.92); this.P = { ba: [bx, bz], thang: [tx, tz], quy: [qx, qz] };
    g.crowd.clear = [STALL.x + 1, STALL.z, 4.6]; g.fares.lure = () => this.lure();
    $('soi-wait').addEventListener('click', () => this.waitHere()); $('soi-ask').addEventListener('click', () => this.ask(this.soi, true));
  }
  fresh() { return { v: 1, ch: 0, got: {}, seen: {}, hint: {}, miss: {}, tea: {} }; }
  save() { this.g.passport.flags.story = this.S; this.g.passport.save(); }
  async restart() {
    if (this.busy) return; const g = this.g; this.lower(); this.talk.close(); if (this.ride) { g.fares.hold = false; g.player.passenger = false; g.player.dress(null); }
    this.S = this.fresh(); this.save(); await photos.clear((id) => String(id).startsWith('story-')); this.hangPrints(); this.vipT = 0; this.ride = null; g.setSeason();
  }
  get done() { return this.S.ch >= 6; }
  get S() { return this._S; }
  set S(s) { this._S = s; peeled[11] = !!s.seen.lat; }
  get month() { return this.done && this.S.sea ? this.S.sea : MONTH[this.S.ch]; }
  get active() { return !!this.S.seen.mo; }
  has(k) { return !!this.S.seen[GIVE[k]]; }
  count(...k) { return k.filter((q) => this.S.got[q]).length; }
  open() { return FRAMES.filter((f) => !f.blank && this.has(f.k) && !this.S.got[f.k] && (this.done || f.ch === this.S.ch || (f.k === 11 && this.S.ch >= 2))); } // những tấm đang tìm được trong mùa này
  // cảnh kế tiếp đang đợi ở quán; opt: cảnh phụ, nghe lúc nào cũng được
  next(opt = false) {
    const s = this.S.seen, g = this.S.got; if (this.done || !s.s7) return null;
    if (!s.ba1) return 'ba1'; if (!s.ba2) return g[8] && g[9] ? 'ba2' : null; if (!s.ba3) return g[10] ? 'ba3' : opt && !s.thang2 ? 'thang2' : null;
    if (!s.ba4) return this.count(1, 2, 3) >= 2 ? 'ba4' : opt && !s.thang3 ? 'thang3' : null; if (!s.thang4) return this.count(4, 5, 6) >= 2 ? 'thang4' : null; if (!s.ba5) return 'ba5'; if (!s.lat) return g[11] ? 'lat' : null; return s.cau3 && !s.het ? 'het' : null; // tắt máy giữa cảnh cuối: về quán nghe nốt, không phải chở bà ra cầu lần nữa
  }
  get riding() { return !!this.ride; }
  get wantRide() { return !!this.S.seen.lat && !this.S.seen.cau3 && !this.S.seen.het; }
  get where() { return !this.S.seen.s7 || (!this.S.seen.ba1 && !this.S.moved) ? 'gate' : 'stall'; } // ông Thắng đang ở đâu
  thangAt() { return this.where === 'gate' ? [GATE.x - 1.5, GATE.z + 0.2] : this.P.thang; }

  // ----- mỗi khung hình -----
  update(dt) {
    const g = this.g, p = g.player.pos; this.t += dt; const dS = Math.hypot(p.x - STALL.x, p.z - STALL.z); this.dS = dS;
    if (!this.S.moved && this.S.seen.s7 && Math.hypot(p.x - GATE.x, p.z - GATE.z) > 75) { this.S.moved = 1; this.save(); this.vipT = 0; }
    if ((this.vipT -= dt) <= 0) { this.vipT = 0.7; this.people(dS); }
    $('hud').classList.toggle('dien', !!this.busy && !this.soi && this.busy !== 'pose');
    if (this.soi) this.aim(dt); if (this.ride) this.guide(dt); if (this.scene) this.scene(dt);
    if (!this.busy && !this.ride && g.G.started && !g.hud.modal) { this.owe(dt); if (!this.busy) this.script(dt); }
  }
  // ảnh đã chụp mà cảnh theo sau chưa diễn xong (đóng trang giữa chừng): diễn lại, không thì truyện kẹt
  owe(dt) { const k = FRAMES.map((f) => f.k).find((q) => this.S.got[q] && LINES['s' + q] && !this.S.seen['s' + q]); if (!k || this.soi || this.g.G.photo || (this.oweT = (this.oweT || 0) + dt) < 1.2) return; this.oweT = 0; this.play('s' + k).then(() => this.after(k)); }
  sunday() { const { season, sky } = this.g; return this.done && season.dow === 6 && sky.hours > 14 && sky.hours < 18; }
  people(dS) {
    const g = this.g, c = g.crowd, h = g.sky.hours, v = [], add = (id, x, z, yaw, clip, look, y) => { const o = c.actor({ id, x, z, yaw, clip, look }), old = c.vip.find((a) => a.id === id); if (old) o.yaw = old.yaw; o.gy = y; v.push(o); };
    if (this.cast) { c.vip = this.cast.map((a) => { const o = c.actor(a); o.gy = a.y; return o; }); return; }
    const off = this.ride || this.sunday(), late = h > 23.4 || h < 5.6, [tx, tz] = this.thangAt(), G = GATE; this.shut = off || late; const near = dS < 170;
    const alone = this.busy === 'thang4'; // ông Thắng chỉ kể lúc bà vào trong đun nước
    if (near && !off && !late && !alone) add('ba', ...this.P.ba, STALL.yaw, 'sitwork', BA);
    if (this.where === 'gate') { this.stall.park(G.x, G.z, G.yaw - Math.PI / 2); if (!this.done) add('thang', tx, tz, Math.atan2(g.player.pos.x - tx, g.player.pos.z - tz), 'talk', THANG); } else { this.stall.park(quayXe.x, quayXe.z, quayXe.yaw); if (near && !this.sunday() && !late) add('thang', ...(this.ride ? this.P.ba : this.P.thang), this.ride ? STALL.yaw : STALL.yaw + 1.55, 'tea', THANG); }
    if (near && !off && !late && !alone && this.S.ch >= 3 && (h < 15 || /^ba[35]/.test(this.busy))) add('quy', ...this.P.quy, STALL.yaw + 2.7, 'tea', QUY);
    if ((this.S.ch === 3 || this.done) && (h > 22.7 || h < 5.5) && Math.hypot(g.player.pos.x + 262, g.player.pos.z + 1500) < 150) add('cuuvan', -260.6, -1506.6, 0.25, 'stand', { ...THANG, fem: 1, grey: 0, belly: 0, tint: [0.36, 0.14, 0.12], vendor: true, hat: true, scale: 0.88 }); // người ngủ đứng, tay giữ đòn gánh (kiểu 3)
    if (this.sunday()) { const f = byK[[7, 8, 5, 10][g.season.day % 4]], [x, z, yaw] = f.at, fx = Math.sin(yaw), fz = Math.cos(yaw), q = (a, b) => [x + fx * a + fz * b, z + fz * a - fx * b]; if (Math.hypot(x - g.player.pos.x, z - g.player.pos.z) < 160) { add('ba', ...q(3.4, 0.35), yaw + 0.5, 'phone', BA); add('thang', ...q(3.5, -0.5), yaw - 0.6, 'talk', THANG); } }
    const on = near && !late; this.stall.root.visible = near; this.stall.sign.visible = this.stall.board.visible = this.sunday(); if (on !== this.lit) { this.lit = on; g.setLamps(this.stall.lamps(on)); }
    c.vip = v;
  }
  hangPrints() { const S = this.S, ids = [S.got[12] && S.b === 'quan' ? 12 : 0, ...(this.done ? [7, 8, 10, 1, 2, 5, 11] : [])].filter((k) => k && S.got[k]).map((k) => `story-k${k}`); this.stall.hang(ids); }

  // la bàn: chỉ ông Thắng, quán nước và (sau ba lần hỏi) vùng của tấm ảnh
  pins() {
    const S = this.S, out = [], pin = (x, z, icon, key) => out.push({ x, z, icon, name: both(key), kind: 'story', color: '#ff8a5c', big: true, d: 0 }); if (this.ride || this.busy) return out;
    if (!S.seen.mo) pin(...this.thangAt(), '✉️', 'st_thang'); else if (this.next() || this.wantRide) pin(...this.stall.toWorld(0, 1.4), '🍵', 'st_stall');
    else for (const f of this.open().sort((a, b) => (b.k === S.cur) - (a.k === S.cur))) if ((S.hint[f.k] || 0) >= 3) { const q = f.at || f.pin; pin(q[0], q[1], '🖼️', 'st_print'); break; }
    return out;
  }
  // việc có thể làm ngay chỗ đang đứng (phím E)
  prompt() {
    const g = this.g, p = g.player.pos, w = g.player.mode; if (this.busy || this.soi || this.ride) return null; const near = (q, r) => Math.hypot(q[0] - p.x, q[1] - p.z) < r;
    if (!this.S.seen.mo && w !== 'bike' && near(this.thangAt(), 4)) return { text: T('p_thang'), act: () => this.play('mo') };
    if (this.dS > 9) return null; const [sx, sz] = this.stall.toWorld(0, 1.9);
    if (this.wantRide && !this.shut && near([sx, sz], 7)) return { text: T('p_ride'), act: () => this.startRide() };
    if (w === 'walk' && g.player.speed < 1.6 && near([sx, sz], 3.2)) return this.shut ? { text: T(this.sunday() ? 'st_out' : 'st_shut'), act: () => { if (!this.sunday()) this.dawn(); } } : { text: T('p_ba'), act: () => this.sit() };
    return null;
  }
  // quán nghỉ đêm: đứng đợi tới lúc bà dọn hàng
  async dawn() { if (this.busy) return; this.busy = 'doi'; await this.talk.fade(T('st_waiting')); if (this.g.unpin()) this.g.setSeason(); this.g.jumpTo(6.1); this.vipT = 0; await this.talk.unfade(); this.busy = null; }
  // ngồi xuống quán: có chuyện thì vào chuyện luôn, không thì trà như mọi quán khác
  async sit() {
    const g = this.g, [x, z, yaw] = STALL.seat; g.sitAt(x, z, yaw, { ba: true }); g.player.back = this.stall.toWorld(1.1, 3.1); g.cam.yaw = yaw + Math.PI + 0.35; g.cam.pitch = 0.12; const n = this.next(); if (n) { this.busy = 'ngoi'; await wait(260); this.busy = null; await this.play(n); } else this.greet('ba');
  }
  greet(key) { // quen mặt dần: đếm số lần ngồi ở từng quán
    const tea = this.S.tea, L = lang(), day = this.g.season.day, o = tea[key] || [0, day]; o[0]++; const n = o[0], gap = day - o[1]; o[1] = day; tea[key] = o; const ks = Object.keys(tea); if (ks.length > 40) delete tea[ks.find((k) => k !== 'ba')]; this.save();
    const q = n > 3 && gap >= 3 ? GREET.away : GREET[n >= 5 ? 5 : n >= 3 ? 3 : n]; return this.g.hud.toast(at(q, L), 5, key === 'ba' ? this.baName() : T('tea_who'), '👵', true);
  }
  baName() { return at([WHO[this.S.seen.lat ? 'nu' : 'ba'][1], WHO[this.S.seen.lat ? 'nu' : 'ba'][2]], lang()); }
  // đang ngồi ở quán bà: lần lượt cảnh phụ, câu hỏi về tấm ảnh đang tìm, chuyện vặt
  async gossip(c, spare) {
    const n = this.next(true); if (n) { await this.play(n); return null; } const L = lang(), i = (this.S.gi = (this.S.gi || 0) + 1), open = this.open();
    if (i % 2 && open.length) { const f = open[(i >> 1) % open.length]; const h = this.hint(f.k); this.save(); return h; }
    const chat = CHAT.filter((q) => q[0](this.S, c)); if (!open.length && i % 2 && spare) { if (this.done) return null; if (ASK[spare]) return [this.baName(), at(ASK[spare], L), '👵']; }
    if (!chat.length) return null; const q = chat[i % chat.length]; return [this.baName(), L === 'en' ? q[2] : q[1], '👵'];
  }
  // lời mách cho tấm k, mỗi lần hỏi rõ thêm một bậc
  hint(k) { const H = HINT[k], n = Math.min((this.S.hint[k] || 0) + 1, 3), t = H[Math.min(n, H.length - 1)], who = H[0] === 'ba' && this.S.seen.lat ? 'nu' : H[0]; this.S.hint[k] = n; if (n === 3) this.S.cur = k; return [at([WHO[who][1], WHO[who][2]], lang()), at(t, lang()), WHO[who][0]]; }
  ask(k) { if (!k) return; const [who, text, face] = this.hint(k); this.save(); this.g.hud.toast(text, 9, `📞 ${who}`, face, true); if (this.S.hint[k] === 3 && !this.told3) { this.told3 = true; this.g.hud.toast(T('st_pinned'), 5, '', '🧭'); } this.onNote && this.onNote(); }
  hints(k) { const H = HINT[k]; return H ? H.slice(1, 1 + (this.S.hint[k] || 0)).map((t) => at(t, lang())) : []; }
  notes() { return NOTES.filter(([id]) => this.S.seen[id]).map((n) => (lang() === 'en' ? n[2] : n[1])); }

  // ----- diễn một cảnh -----
  async play(id) {
    if (this.busy) return; const g = this.g, S = this.S; this.busy = id; for (let i = 0; i < 3 && g.hud.modal; i++) g.hud.close(); g.hud.hideCard(); g.hud.toastT = 0; $('toast').classList.add('hidden'); g.hud.queue.length = 0; if (document.pointerLockElement && LINES[id].some((l) => l[3] && l[3].cho)) document.exitPointerLock();
    const atStall = /^(ba|thang|lat|het)/.test(id) && g.player.mode === 'sit'; if ((id === 'mo' || id === 's7') && Math.hypot(this.thangAt()[0] - g.player.pos.x, this.thangAt()[1] - g.player.pos.z) < 9) { this.people(0); this.frameShot(this.thangAt()); } else if (atStall) this.stallShot();
    if (id === 'thang4') { await this.talk.fade(); this.people(0); if (g.weather.v.rain < 0.45) { g.calm(); g.weather.jump('pour'); g.weather.left = 600; g.weather.wet = 0.9; } await this.talk.unfade(300); }
    const L = LINES[id]; for (let i = 0; i < L.length; i++) {
      let l = L[i]; if (!Array.isArray(l)) { this.S.seen[id + '~'] = 1; await this.turn(l); continue; } if (typeof l[0] === 'function') l = l[0](S); if (i === 0 && /^s\d/.test(id) && byK[+id.slice(1)].at) l = [l[0], l[1], l[2], { ...l[3], k: +id.slice(1), side: 'pair' }];
      const r = await this.talk.say(l, i === L.length - 1); if (l[3] && l[3].cho && r !== null) S[l[3].cho[0][2]] = r;
    }
    this.talk.close(); S.seen[id] = 1; if (id === 'lat') peeled[11] = true; if (id === 'ba1') S.ch = 1; if (id === 'ba5') S.ch = 5; if (id === 'het') { S.ch = 6; this.hangPrints(); } this.save(); this.busy = null; g.cam.hold = null; g.cam.fovHold = null; this.vipT = 0; if (GIVE[7] === id || Object.values(GIVE).includes(id)) g.onPrints();
    if (id === 'mo') { g.hud.toast(T(g.input.touch ? 'st_raiseT' : 'st_raise'), 10, '', '✉️', true); }
    if (id === 'ba5') g.weather.left = Math.min(g.weather.left, 25); if (id === 'thang4') { this.busy = 'doi'; await this.talk.fade(); this.people(0); this.stallShot(); await this.talk.unfade(500); this.busy = null; await this.play('ba5'); } else if (id === 'ba5' && S.got[11]) await this.play('lat'); else if (id === 'lat') { this.busy = 'chieu'; await this.talk.fade(T('st_noon')); g.calm(); g.jumpTo(16.5); g.weather.jump('after'); g.weather.left = 1200; await this.talk.unfade(); this.busy = null; g.hud.toast(T('st_ride'), 7, '', '🛵', true); } else if (id === 'het') g.onEnd();
  }
  // sang mùa: màn tối, đề tên mùa
  async turn(c) { const g = this.g; await this.talk.fade(at(c.label, lang())); this.S.ch = c.season; this.save(); this.claim(); g.jumpTo(c.season === 2 ? 9 : c.season === 3 ? 7.4 : 7.6); g.calm(); await this.talk.unfade(1100); }
  // truyện giữ lịch: đang ghim mùa hay chạy theo giờ thật thì trả về lịch truyện
  claim(month) { const g = this.g; if (this.done && month !== undefined) this.S.sea = month; if (g.unpin()) g.hud.toast(T('st_claim'), 5, '', '🗓️'); g.setSeason(); }
  // khung hình hai người nói chuyện: đứng chếch sau vai Minh
  frameShot([x, z]) { const g = this.g, p = g.player.pos, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; g.player.yaw = Math.atan2(-ux, -uz); g.player.speed = 0; const q = { x: p.x + ux * 1.7 + uz * 0.95, z: p.z + uz * 1.7 - ux * 0.95 }; g.nav.collide(q, 0.35); const tx = x + ux * 0.4 - q.x, tz = z + uz * 0.4 - q.z; this.hold(q.x, g.player.y + 1.62, q.z, Math.atan2(tx, tz), -0.07, 42); this.vipT = 0; }
  stallShot() { const [x, z] = this.stall.toWorld(0.3, 3.7), [a, b] = this.stall.toWorld(0.12, 0.9); this.hold(x, 1.5, z, Math.atan2(a - x, b - z), innerHeight > innerWidth ? -0.2 : -0.24, 46); } // từ ngoài đường nhìn vào: bà ở giữa, ông Thắng một bên, Minh một bên
  hold(x, y, z, yaw, pitch, fov) { const c = this.g.cam; c.hold = { x, y, z, yaw, pitch, k: 1 }; const port = innerHeight > innerWidth; c.fovHold = port ? Math.min(74, fov * 1.55) : fov; c.fov = c.fovHold; }

  // ----- soi ảnh cũ -----
  raise(k) {
    const g = this.g, f = byK[k]; if (this.busy || this.ride || !f || !this.has(k)) return false; if (g.player.mode === 'bike') { if (Math.abs(g.player.speed) > 3) { g.hud.toast(T('g_fast'), 3); return false; } if (g.player.toggleBike() === 'chat') { g.hud.toast(T('g_chat'), 4); return false; } } if (g.player.mode === 'sit') g.player.stand();
    if (!this.done && f.ch < this.S.ch && f.k !== 11) { g.hud.toast(T('st_past'), 5, 'Minh', '🧢', true); return false; } this.claim(this.done ? MONTH[f.ch] : undefined);
    g.hud.toastT = 0; g.hud.queue.length = 0; $('toast').classList.add('hidden'); this.soi = k; this.k = 0; this.lookT = 0; this.fit = null; this.S.cur = k; this.was = [g.cam.first, g.cam.yaw, g.cam.pitch]; g.cam.first = true; g.cam._first = true; g.cam.pyaw = g.player.yaw; g.cam.yaw = g.player.yaw + Math.PI; g.cam.pitch = 0; g.photoMode(true);
    const im = $('soi-img'); im.innerHTML = ''; if (f.dark) im.className = 'dark'; else { im.className = ''; const i = document.createElement('img'); i.src = oldSrc(k); i.alt = at(backOf(f), lang()); im.append(i); } $('soi').classList.remove('hidden', 'near'); $('hud').classList.add('soi'); $('soi-back').textContent = at(backOf(f), lang()); $('soi-ask').textContent = `📞 ${T('st_ask')}`; this.size(); return true;
  }
  lower() { if (!this.soi) return; const g = this.g; this.soi = 0; this.k = 0; $('soi').classList.add('hidden'); $('hud').classList.remove('soi'); this.shade.hide(); g.cam.hold = null; g.cam.fovHold = null; g.cam.first = this.was[0]; g.cam._first = true; if (g.G.photo) g.photoMode(false); }
  size() { const f = byK[this.soi], s = SOI * Math.min(innerWidth, innerHeight), pf = ((f.at ? f.at[4] : 46) * Math.PI) / 180; $('soi').style.setProperty('--s', `${s}px`); this.g.cam.fovHold = (2 * Math.atan((Math.tan(pf / 2) * innerHeight) / s) * 180) / Math.PI; this.box = s / innerHeight; }
  hourWord([a, b]) { return b <= 10.6 ? 'st_am' : a >= 14 ? 'st_pm' : 'st_day'; }
  inHours(f) { const h = this.g.sky.hours; return h >= f.h[0] && h <= f.h[1]; }
  // máy đang ở đâu so với chỗ người chụp năm xưa: trả về chữ mách đường và có khớp hay không
  read(f) {
    const g = this.g, p = g.player.pos, slack = (this.S.miss[f.k] || 0) >= 2 ? 1.5 : 1;
    if (f.dark) return this.readDark(f);
    const [x, z, yaw, pitch] = f.at, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), cy = g.cam.yaw + Math.PI, sn = Math.sin(cy), cs = Math.cos(cy), ahead = dx * sn + dz * cs, left = dx * cs - dz * sn, a = wrapAngle(cy - yaw), up = -g.cam.pitch - pitch, R = 6.5 * slack, A = 0.24 * slack;
    if (d > 150) return { text: T('so_far') }; if (d > 34) return { text: T('so_near') }; const st = (m) => Math.max(2, Math.round(m / 0.7));
    if (d > R) return { text: Math.abs(ahead) > Math.abs(left) ? T(ahead > 0 ? 'so_back' : 'so_fwd', { n: st(Math.abs(ahead)) }) : T(left > 0 ? 'so_right' : 'so_left', { n: st(Math.abs(left)) }) };
    if (!this.inHours(f)) return { text: T('so_hour', { h: T(this.hourWord(f.h)) }), wait: f.h[0] + Math.min(1, (f.h[1] - f.h[0]) / 3) }; if (Math.abs(a) > A) return { text: T(a > 0 ? 'so_tright' : 'so_tleft') }; if (Math.abs(up) > 0.26 * slack) return { text: T(up > 0 ? 'so_down' : 'so_up') };
    if (f.train && !g.look().inTrain) { this.summon(); return { text: T('so_train'), fit: 0.7 }; }
    return { text: T('so_fit'), fit: 1, ok: true };
  }
  readDark(f) {
    const g = this.g, c = { ...g.look(), lake: g.hours.glow, hoasua: g.season.hoasua, x: g.player.pos.x, z: g.player.pos.z }, ok = f.ok(c), h = c.h; if (ok) return { text: T('so_dark'), ok: true, fit: 0 };
    if (f.k === 9) { if (!/Quán Thánh|Nguyễn Du|Quang Trung|Thụy Khuê/.test(c.street)) return { text: T('so_9a') }; return h > 4 && h < 18.2 ? { text: T('so_9b'), wait: 20.6 } : { text: T('so_9a') }; }
    if (f.k === 3) { if (Math.hypot(c.x + 260, c.z + 1515) >= 135) return { text: T('so_3a') }; return h < 22.9 && h > 5.4 ? { text: T('so_3b'), wait: 2.9 } : { text: T('so_3c') }; }
    if (f.k === 4) { if (c.street !== 'Phố Hàng Thiếc') return { text: T('so_4a') }; g.calm(true); if (g.weather.to !== 'pour') { g.weather.go('pour', 9, 240); } return { text: T('so_4b') }; }
    if (!c.sees('thap_rua', 420)) return { text: T('so_6a') }; return { text: T('so_6b'), wait: g.season.dow >= 5 ? 23.4 : 22.4 };
  }
  aim(dt) {
    const g = this.g, f = byK[this.soi], c = g.cam; if (!g.G.photo) { this.lower(); return; } g.player.root.visible = false;
    if ((this.lookT -= dt) <= 0) { this.lookT = 0.3; const r = (this.fit = this.read(f)); $('soi-t').textContent = r.text; $('soi-wait').classList.toggle('hidden', r.wait === undefined); if (r.wait !== undefined) $('soi-wait').textContent = `⏳ ${T('st_wait')}`; this.waitH = r.wait; $('soi').classList.toggle('near', !!r.fit); $('soi').classList.toggle('ok', !!r.ok); if (r.ok && !this.wasOk) g.hud.bubble('✓'); this.wasOk = !!r.ok;
      if (f.at && r.fit && g.weather.v.over > 0.45 && g.weather.to !== 'clear') { g.calm(true); g.weather.go('clear', 5, 150); } this.size(); }
    const want = this.fit && this.fit.fit ? 1 : 0; this.k = clamp(this.k + (want ? dt / 0.7 : -dt / 0.4), 0, 1); if (f.at) { const [x, z, yaw, pitch] = f.at; c.hold = this.k > 0 ? { x, y: g.nav.groundY(x, z) + EYE, z, yaw, pitch, k: this.k } : null; }
    const on = f.at && this.k > 0.5, x = on ? f.at[0] : g.player.pos.x, z = on ? f.at[1] : g.player.pos.z; this.shade.show('minh', x, z, g.player.y, 1 - g.weather.v.over * 0.85); // bóng của chính Minh: đầu trần
  }
  summon() { const t = this.g.train; if ((t.near < 260 && t.active) || (this.trainT = (this.trainT || 0) + 0.3) < 2.5) return; this.trainT = -20; const f = byK[2].at; t.pass(f[0] - 40, f[1], 95); } // tới đúng chỗ rồi thì tàu cũng sắp qua
  async waitHere() { const h = this.waitH; if (h === undefined || this.busy) return; this.busy = 'doi'; await this.talk.fade(T('st_waiting')); this.g.jumpTo(h); this.lookT = 0; await this.talk.unfade(); this.busy = null; }
  // bấm máy khi đang soi
  async shoot(canvas) {
    const g = this.g, k = this.soi, f = byK[k]; if (this.busy) return; const r = this.read(f); g.hud.flash(); g.audio.shutter(); if (!r.ok) { this.S.miss[k] = (this.S.miss[k] || 0) + 1; g.hud.toast(r.text, 4, 'Minh', '🧢', true); if (this.S.miss[k] === 3) setTimeout(() => this.soi === k && this.ask(k), 1600); this.save(); return; }
    this.busy = 'chup'; if (f.at) canvas = this.exact(f.at); await photos.put(`story-k${k}`, await toBlob(crop(canvas, 1, 900, Math.round(this.box * canvas.height)))); this.S.got[k] = 1; this.save(); g.audio.bell(); $('soi').classList.add('done'); await wait(750); $('soi').classList.remove('done'); this.lower(); this.busy = null; g.onPrints(); this.hangPrints(); await this.play('s' + k); this.after(k);
  }
  // bấm lúc máy còn đang trôi về chỗ thì ảnh vẫn khít: đặt máy đúng tư thế người chụp năm xưa rồi vẽ lại một khung
  exact([x, z, yaw, pitch]) { const g = this.g, c = g.camera, y = g.nav.groundY(x, z) + EYE; c.position.set(x, y, z); c.up.set(0, 1, 0); c.lookAt(x + Math.sin(yaw) * Math.cos(pitch), y + Math.sin(pitch), z + Math.cos(yaw) * Math.cos(pitch)); c.fov = g.cam.fov = g.cam.fovHold; c.updateProjectionMatrix(); c.updateMatrixWorld(); g.player.root.visible = false; return g.snap(); }
  after(k) { const n = this.next(), left = this.open().length; if (n && k !== 7) this.g.hud.toast(T(left ? 'st_back2' : 'st_back'), 6, '', '🍵'); else if (!n && left && !this.done) this.g.hud.toast(T('st_more', { n: left }), 5, '', '✉️'); }

  // ----- cuốc xe có kịch bản -----
  script(dt) {
    const g = this.g, S = this.S, h = g.sky.hours, F = g.fares; if ((this.idleT += dt) < 8 || F.state !== 'idle' || g.G.photo || g.player.mode === 'sit') return; this.idleT = 0;
    const s = S.ch === 1 && !S.seen.quy && !S.got[9] && (h > 18.3 || h < 1) ? { id: 'quy', face: '🧔', name: { vi: 'Bác Quý', en: 'Bác Quý' }, tint: QUY.tint, to: { x: -630, z: -1282, icon: '🌼', name: { vi: 'Phố Quán Thánh', en: 'Quán Thánh street' } } } : S.ch === 3 && !S.seen.chi && !S.got[3] && (h > 22.4 || h < 4.2) ? { id: 'chi', face: '👩', name: { vi: 'Chị cửu vạn', en: 'The porter' }, tint: [0.36, 0.14, 0.12], to: { x: -262, z: -1500, icon: '🧺', name: { vi: 'Chợ đầu mối Long Biên', en: 'Long Biên wholesale market' } } } : null;
    if (s && Math.hypot(g.player.pos.x - s.to.x, g.player.pos.z - s.to.z) > 380) F.offer(g.player, s);
  }
  line(id, secs = 6) { const l = LINES[id][0], w = WHO[l[0]]; this.g.hud.toast(lang() === 'en' ? l[2] : l[1], secs, at([w[1], w[2]], lang()), w[0], true); }
  onFare(ev, sc) { if (ev === 'pickup') { this.line(sc.id + '0', 6); this.mid = 0; } else if (ev === 'drop') { this.line(sc.id + '2', 8); this.S.seen[sc.id] = 1; this.save(); } }
  fareTick(left, total, sc) { if (!this.mid && left < total * 0.55) { this.mid = 1; this.line(sc.id + '1', 7); } }
  // cứ khoảng ba cuốc thường thì một cuốc trả khách gần tấm ảnh đang tìm
  lure() { if (!this.active || Math.random() > 0.34) return null; const o = this.open().filter((f) => f.k !== 7); if (!o.length) return null; const f = o[Math.floor(Math.random() * o.length)], q = f.at || f.pin; return { x: q[0], z: q[1] }; }

  // ----- cuốc cuối: chở bà ra cầu -----
  startRide() {
    const g = this.g, P = g.player; if (P.mode === 'sit') P.stand(); g.fares.cancel(P); g.fares.hold = true; if (P.mode !== 'bike') { const q = { x: 167.3, z: STALL.z }; P.bikePos.x = q.x; P.bikePos.z = q.z; P.bikePos.yaw = Math.PI; P.pos.x = q.x; P.pos.z = q.z; P.toggleBike(); } P.yaw = Math.PI; P.dress(BA.tint, true); P.passenger = true; this.ride = { t: 0, best: 1e9, stall: 0, step: 0, stop: 0 }; g.cam.snap(P); this.vipT = 0; if (g.unpin()) g.setSeason(); this.line('nu0', 8); this.S.seen.nu0 = 1; this.save(); if (g.sky.hours < 14 || g.sky.hours > 17.4) g.jumpTo(16.5); if (g.weather.v.rain > 0.1 || g.weather.v.over > 0.5) g.weather.go('clear', 8, 900); g.weather.left = Math.max(g.weather.left, 900);
  }
  guide(dt) {
    const g = this.g, R = this.ride, P = g.player, p = P.pos; if (this.busy || R.over) return; R.t += dt; const up = P.y > 6 && p.z < -1240 && p.x > -170, gate = Math.hypot(p.x, p.z + 943);
    if (!(R.step & 1) && gate < 34) { R.step |= 1; this.line('nu1'); R.stall = 0; } if (!(R.step & 2) && p.z < -1180 && p.x > -420) { R.step |= 2; this.line('nu2'); R.stall = 0; } const d = Math.hypot(p.x + 158, p.z + 1266); if (d < R.best - 25) { R.best = d; R.stall = 0; } else R.stall += dt;
    if (!up && R.stall > (R.lost ? 45 : 25)) { R.stall = 0; R.lost = (R.lost || 0) + 1; this.line(R.lost > 1 ? 'nu4' : 'nu3', 8); if (R.lost > 1) R.pin = true; }
    if (up && !(R.step & 4) && p.x > 230) { R.step |= 4; this.line('nu6'); }
    // ra tới giữa sông, chỗ có vì kèo: dừng lại thì vào cảnh, cứ chạy thì bà cũng cho dừng
    if (up && P.y > 8.4 && p.x > 655) { if (!R.stop) { R.stop = 1; R.sx = p.x; this.line('nu5', 6); } if (Math.abs(P.speed) < 2.2 || p.x > R.sx + 260) { R.over = true; this.bridge(); } } else if (up && P.y > 8.4 && Math.abs(P.speed) < 1) { if ((R.idle = (R.idle || 0) + dt) > 5) { R.idle = -20; this.line('nu7'); } }
    if (P.mode !== 'bike' && Math.hypot(P.bikePos.x - p.x, P.bikePos.z - p.z) > 25) P.toggleBike(); // đi bộ xa quá thì xe (với bà) vẫn theo
  }
  ridePin() { const R = this.ride; return R && R.pin && !R.over ? [{ x: -158, z: -1266, icon: '🌉', name: both('st_up'), kind: 'story', color: '#ff8a5c', big: true, d: 0 }] : []; }
  // chỗ dừng trên cầu: mép ngoài lòng cầu (xa đường ray), hướng dọc cầu
  spot() {
    const g = this.g, p = g.player.pos, h = g.nav.nearestRoad(p.x, p.z, 12, (r) => r.bridge && r.elev), r = h.r, i = h.seg, dx0 = r.p[i + 2] - r.p[i], dz0 = r.p[i + 3] - r.p[i + 1], L = Math.hypot(dx0, dz0) || 1; let dx = dx0 / L, dz = dz0 / L; if (dx < 0) { dx = -dx; dz = -dz; } // dọc cầu, về phía đông
    const T0 = g.train, o = {}; let best = 1e9, bx = 0, bz = 0; for (let s = 0; s < T0.len; s += 6) { T0.at(s, o); const d = (o.x - h.px) ** 2 + (o.z - h.pz) ** 2; if (d < best) { best = d; bx = o.x; bz = o.z; } } const side = Math.sign((bx - h.px) * -dz + (bz - h.pz) * dx) || 1; // phía có đường ray so với pháp tuyến (-dz, dx)
    return { x: h.px, z: h.pz, dx, dz, nx: -dz * side, nz: dx * side, r, w: r.w / 2, y: g.nav.groundY(h.px, h.pz, 12) };
  }
  async bridge() {
    const g = this.g, P = g.player, S = this.S; this.busy = 'cau'; await this.talk.fade('', 600); const q = this.spot(), Y = q.y, at2 = (a, n) => [q.x + q.dx * a + q.nx * n, q.z + q.dz * a + q.nz * n]; this.q = q; q.r.closed = true; const keep = g.traffic.agents.filter((a) => a.y < 5); g.traffic.agents.length = 0; g.traffic.agents.push(...keep);
    P.speed = 0; if (P.mode === 'bike') P.xuong(); P.passenger = false; const [mx, mz] = at2(-1.2, 0.35), [bx, bz] = at2(0, -q.w + 0.55), [kx, kz] = at2(-5.5, -q.w + 0.5); P.bikePos.x = kx; P.bikePos.z = kz; P.bikePos.y = Y; P.bikePos.yaw = Math.atan2(q.dx, q.dz); P.pos.x = mx; P.pos.z = mz; P.y = Y; P.yaw = Math.atan2(bx - mx, bz - mz); P.speed = 0; const face = Math.atan2(q.nx, q.nz);
    this.stool = g.stool(bx, Y, bz); this.cast = [{ id: 'ba', x: bx, z: bz, yaw: face, clip: 'sit', look: BA, y: Y }]; this.people(999); if (g.sky.hours < 17.2 || g.sky.hours > 18.1) g.jumpTo(17.55); g.weather.jump('clear'); g.weather.left = 1200; g.train.quiet(400);
    { const [cx, cz] = at2(-3.9, 1.0), [ax, az] = at2(0.1, -0.55); this.hold(cx, Y + 1.5, cz, Math.atan2(ax - cx, az - cz), -0.06, 46); } await this.talk.unfade(300); await wait(700); this.busy = null; await this.play2('cau1');
    // tàu qua: tự nó tới, không ai phải đợi lâu
    this.busy = 'cau'; g.train.pass(q.x, q.z, 130); { const [cx, cz] = at2(-4.2, -0.9), [ax, az] = at2(4, 2.2); this.hold(cx, Y + 1.75, cz, Math.atan2(ax - cx, az - cz), 0.02, 52); } for (let i = 0; i < 150 && !(g.train.active && g.train.near < 14); i++) await wait(100); await wait(2600); this.busy = null; await this.play2('cau2'); await this.pose(q, at2);
  }
  // cảnh trên cầu giữ nguyên máy quay giữa các đoạn thoại
  async play2(id) { const g = this.g, H = g.cam.hold, F = g.cam.fovHold; await this.play(id); g.cam.hold = H; g.cam.fovHold = F; }
  // bà cầm máy: người chơi thấy qua mắt bà, và phải tự bước vào khung hình
  async pose(q, at2) {
    const g = this.g, P = g.player, c = g.cam, Y = q.y; this.busy = 'pose'; await this.talk.fade(); g.train.quiet(300); const [cx, cz] = at2(0, -q.w + 0.75), [ax, az] = at2(4.2, 0.1), yaw = Math.atan2(ax - cx, az - cz); this.hold(cx, Y + 1.08, cz, yaw, 0.07, 46); c.hold.k = 1; c.first = false; c.yaw = yaw + Math.PI; c.pitch = 0; this.cast = []; this.people(999); this.stool.visible = false;
    { const [x, z] = at2(1.3, 0.55); P.pos.x = x; P.pos.z = z; P.yaw = yaw; P.speed = 0; } const box = SOI * Math.min(innerWidth, innerHeight); c.fovHold = (2 * Math.atan((Math.tan(0.4) * innerHeight) / box) * 180) / Math.PI; $('hud').classList.add('pose'); $('soi').classList.remove('hidden'); $('soi').classList.add('ba', 'near'); $('soi').style.setProperty('--s', `${box}px`); $('soi-img').innerHTML = ''; $('soi-img').className = 'frame'; $('soi-back').textContent = ''; $('soi-t').textContent = T(g.input.touch ? 'st_poseT' : 'st_pose'); $('soi-wait').classList.add('hidden');
    this.free = true; await this.talk.unfade(200); const v = new THREE.Vector3(), inside = () => { v.set(P.pos.x, Y + 1.45, P.pos.z).project(g.camera); const w = box / innerWidth, d = Math.hypot(P.pos.x - cx, P.pos.z - cz); return v.z < 1 && Math.abs(v.x) < w * 0.62 && d > 1.7 && d < 9; }; let n = 0, told = false;
    for (;;) { for (let i = 0; i < 45 && !(inside() && P.speed < 0.3 && i > 22); i++) await wait(100); const okay = inside(); if (okay && !told) { told = true; this.line('nudung', 4); await wait(3400); if (!inside()) continue; } if (!okay && ++n > 5) { P.pos.x = ax; P.pos.z = az; P.yaw = yaw + Math.PI; P.speed = 0; await wait(400); } else if (!okay) { g.hud.flash(); g.audio.shutter(); this.line('nuthieu', 4); await wait(2600); continue; } break; }
    P.yaw = Math.atan2(cx - P.pos.x, cz - P.pos.z); this.free = false; await wait(700); const cv = g.snap(); await photos.put('story-k12', await toBlob(crop(cv, 1, 900, Math.round((box / innerHeight) * cv.height)))); g.hud.flash(); g.audio.shutter(); this.S.got[12] = 1; this.save(); await wait(900);
    $('soi').classList.add('hidden'); $('soi').classList.remove('ba', 'near'); $('hud').classList.remove('pose'); this.busy = null; await this.play2('cau3'); this.busy = 'cau'; await this.talk.fade(T('st_home'), 700); q.r.closed = false; if (this.stool) { g.scene.remove(this.stool); this.stool = null; } this.cast = null; this.ride = null; g.fares.hold = false; g.fares.wait = 30; P.dress(null); await g.goto(...this.stall.toWorld(1.1, 3.1), STALL.yaw + Math.PI); g.jumpTo(18.35); this.vipT = 0; this.people(3); g.cam.hold = null; this.hangPrints(); const [x, z, y2] = STALL.seat; g.sitAt(x, z, y2, { ba: true }); P.back = this.stall.toWorld(1.1, 3.1); P.bikePos.x = 166.9; P.bikePos.z = -418.6; P.bikePos.yaw = 0.05; P.bikePos.y = undefined; await this.talk.unfade(1000); this.busy = null; await this.play('het');
  }
}
export { PULLEY };
