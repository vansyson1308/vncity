// Vỏ giao diện: nối lời mời hành động, bản đồ lớn, phụ đề, rung, tay cầm, đường đi, tự lùi vào một chỗ, để main.js chỉ thêm vài cái móc.
// main.js gọi: keys() lúc xử lý phím khi đang chơi, act() khi bấm nút chính, pins() khi dựng la bàn, frame(dt) ở phần giao diện mỗi khung, hear() khi có tiếng còi.
import { T, lang } from './i18n.js';
import { Deeds } from './deeds.js';
import { BigMap } from './bigmap.js';
import { Captions } from './captions.js';
import { Focus } from './focus.js';
import { Trail } from './trail.js';
import { Dan } from './dan.js';
import { Loi } from '../game/loi.js';
const $ = (id) => document.getElementById(id);

export class Shell {
  // g: các tay nắm của sim.g, thêm sim, minimap, teaSpot, drinkTea, eat, settings
  constructor(g) {
    this.g = g; const { sim, hud, input, player, train, weather, G, story } = g; g.trail = this.trail = new Trail(); sim.add(this.trail); this.cost = 0; this.still = 0;
    this.deeds = new Deeds(g, hud.prefs); this.map = new BigMap(g); this.caps = new Captions($('caps')).listen(sim.bus); this.focus = new Focus(hud); this.dan = new Dan(g); this.loi = new Loi(g.world, g.nav);
    input.mode = () => (this.focus.scope() ? 'menu' : G.photo ? 'photo' : player.mode); input.onNav = (a) => this.nav(a);
    const wrap = (o, k, f) => { const was = o[k]; o[k] = (...a) => { f(...a); return was && was.apply(o, a); }; };
    // rung: vấp vỉa hè thì khẽ, đâm vào đâu thì mạnh theo tốc độ
    wrap(player, 'onCurb', () => input.buzz(0.22, 45, 0.35)); wrap(player, 'onCrash', (v) => input.buzz(Math.min(0.9, 0.35 + v * 0.06), 170, 0.5));
    wrap(train, 'onHorn', () => this.caps.hear('tau', train.nx, train.nz)); wrap(weather, 'onThunder', (delay) => setTimeout(() => this.caps.hear('sam'), (delay || 0) * 1000));
    addEventListener('gamepadconnected', () => { if (G.started && input.device !== 'pad') hud.toast(T('pad_hi'), 3, '', '🎮'); }); addEventListener('gamepaddisconnected', () => { if (input.device !== 'pad') return; input.release(); input.use('key'); if (G.started) hud.toast(T('pad_bye'), 4, '', '🎮'); });
    // gập máy, chuyển ứng dụng: nghỉ tiếng cho đỡ tốn pin; quay lại thì tiếng về theo, trình duyệt không cho thì nhắc chạm một cái
    const back = () => { const c = g.audio.ctx; if (!c || c.state === 'running' || c.state === 'closed') return; c.resume().catch(() => {}); setTimeout(() => { if (!document.hidden && c.state !== 'running' && G.started && g.audio.enabled) hud.toast(T('snd_back'), 5, '', '🔈', true); }, 700); };
    document.addEventListener('visibilitychange', () => { const c = g.audio.ctx; if (document.hidden) { if (c && c.state === 'running') c.suspend().catch(() => {}); } else back(); }); document.addEventListener('fullscreenchange', back); addEventListener('pageshow', back); void story;
  }
  nav(a) { if (this.map.open_ && this.map.nav(a)) return; if (this.map.open_ && a === 'back' && $('map-info').contains(document.activeElement)) { this.map.sel = null; this.map.info(); this.map.dirty = true; this.map.c.focus({ preventScroll: true }); return; } if (this.focus.scope() && $('start') === this.focus.scope() && a === 'back') return; this.focus.nav(a); }

  // phím riêng của giao diện, khi đang chơi và không mở bảng
  keys() {
    const { input: I, hud, G } = this.g; if (I.take('peek')) hud.peek(); const a = I.take('alt'), b = I.take('altBack');
    if (a || b) { const s = b ? -1 : 1; if (!(I.device === 'pad' && this.focus.side(s)) && !this.deeds.swap(s) && a && this.g.player.mode === 'bike' && I.device === 'pad') I.press('horn'); }
    if (I.device === 'pad' && I.pressed.has('interact') && this.focus.press()) I.take('interact');
    if (I.tap && !G.photo) this.deeds.tap(I.tap.x, I.tap.y);
  }
  act() { return this.deeds.act(); }
  // Esc hay B khi không còn gì để đóng: cất thẻ địa danh, không thì mở Cài đặt (nơi có mọi thứ còn lại)
  back() { const { hud, input: I, G, settings } = this.g; if (hud.cardOpen) hud.hideCard(); else if (G.started && I.device !== 'touch') settings(); }
  // la bàn: chỗ mình ghim đứng đầu, chỉ theo phố (game/loi.js). Còn 15 m thì nói nó ở phía nào so với hướng đang nhìn, mũi tên vẫn giữ tới tận nơi rồi mới gỡ
  pins(sugs) {
    const t = this.trail, p = t.pin, P = this.g.player.pos; if (!p && this.loi.P) this.loi.quen(); if (!p || this.g.story.ride) return sugs; const d = Math.hypot(p.x - P.x, p.z - P.z); const go = () => { t.pin = null; this.daToi = null; return sugs; };
    if (d < 15 && this.daToi !== p) { this.daToi = p; const a = Math.atan2(p.x - P.x, p.z - P.z) - (this.g.cam.yaw + Math.PI), g = Math.atan2(Math.sin(a), Math.cos(a)), h = Math.abs(g) < 0.6 ? 'h_truoc' : Math.abs(g) > 2.4 ? 'h_sau' : g > 0 ? 'h_trai' : 'h_phai'; this.g.hud.toast(T('m_toi', { p: p.name[lang()] || p.name.vi, h: T(h) }), 5, '', '📌'); }
    if (this.daToi === p && (d < 3.5 || d > 26 || (p.id && this.g.passport.visited.has(p.id)))) return go();
    const q = this.loi.hoi(P.x, P.z, p, this.g.player.mode === 'bike', this.g.G.t, this.g.traffic.epoch); return [{ x: p.x, z: p.z, d, icon: '📌', name: p.name, kind: 'pin', color: '#ff5fa2', big: true, ...(q ? { con: q.con, toi: q.toi, re: q.re } : {}) }, ...sugs].slice(0, 3);
  }
  hear(type, x, z) { this.caps.hear(type, x, z); }

  frame(dt, sugs) {
    const t0 = performance.now(), { hud, input: I, player, cam, fares, passport, G, crowd, audio } = this.g, menu = this.focus.scope(); I.speed = Math.abs(player.speed); this.deeds.update(dt); this.dan.update(dt);
    // bắt đầu bằng tay cầm: trình duyệt không coi đó là một lần chạm nên chưa cho phát tiếng, nhắc một lần
    if (!this.heard && I.device === 'pad' && audio.enabled && (this.quietT = (this.quietT || 0) + dt) > 3) { this.heard = true; if (audio.ctx && audio.ctx.state !== 'running') hud.toast(T('snd_back'), 5, '', '🔈'); }
    // tay cầm trong bảng: cần phải cuộn trang, kéo bản đồ
    const o = I.pad.out; if (menu && o.on) { if (this.map.open_) this.map.drive(dt, o.sx, o.scroll, o.zoom); else if (o.scroll) { const s = menu.classList.contains('modal') ? menu.firstElementChild : menu; s.scrollTop += o.scroll * dt * 900; } } this.map.tick();
    // phụ đề: tự bật khi tắt tiếng
    const c = hud.prefs.get('caps'); this.caps.on = c === '1' || (c === 'auto' && !audio.enabled); this.caps.update(menu ? 0 : dt, player.pos.x, player.pos.z, cam.yaw + Math.PI);
    if (this.caps.on && (this.bellT = (this.bellT || 0) - dt) <= 0) { this.bellT = 6; if (G.vendor && G.vendor.d < 26) for (const q of crowd.people) if (q.vendor && Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 26) { this.caps.hear('rong', q.x, q.z); break; } }
    // chuyện gì đang liên quan thì ô ấy ở lại: đứng lại một lúc là muốn biết đi đâu, cạnh hàng ăn hay đang ngồi quán là cần xem ví
    this.still = player.speed < 0.3 && player.speed > -0.3 ? this.still + dt : 0; const first = sugs[0] ? sugs[0].name.vi : ''; if (first !== this.first) { this.first = first; hud.wake('compass', 6); } if (fares.state === 'ride' || this.trail.pin || (this.still > 2.5 && this.still < 14)) hud.wake('compass', 2);
    if (passport.pending || player.mode === 'sit') { hud.wake('wallet', 2); hud.wake('clock', 2); } if (player.mode === 'bike') hud.wake('map', 2);
    this.cost = this.cost * 0.95 + (performance.now() - t0) * 0.05; this.g.sim.cost.giaodien = this.cost;
  }
}
