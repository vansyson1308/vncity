// Gom mọi cách điều khiển về một trạng thái chung: bàn phím + chuột (khoá con trỏ), cảm ứng (cần ảo nổi theo ngón + vuốt để nhìn, chạm thẳng vào vật),
// tay cầm (engine/gamepad.js). Mỗi khung hình game đọc move/look/run và các nút bấm một lần (pressed). device: thiết bị vừa dùng, để lời nhắc nói đúng tên nút.
import { clamp } from '../core/util.js';
import { Pad } from './gamepad.js';

const KEYMAP = { e: 'interact', enter: 'interact', f: 'mount', ' ': 'horn', h: 'horn', m: 'map', n: 'time', b: 'book', p: 'photo', l: 'lang', escape: 'back', tab: 'book', c: 'camera', r: 'reset', v: 'camera', g: 'job', x: 'pure', q: 'alt', t: 'peek', o: 'settings' };
const LEFTY = { u: 'interact', o: 'mount', l: null, j: null, i: null, k: null }; // thuận tay trái: IJKL để đi, U là nút chính, O lên xuống xe; tay phải rảnh cầm chuột bên kia
const R = 56, RUN = 1.32, DRAG = 1.62; // bán kính cần ảo; đẩy quá vòng ngoài là chạy; xa nữa thì cả cần trôi theo ngón

export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.keys = new Set(); this.pressed = new Set(); this.held = new Set();
    this.move = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; this.run = false; this.zoom = 0;
    this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'key'; this.locked = false; this.enabled = false; this.lastLook = 0; this.brake = false;
    this.stick = { id: null, cx: 0, cy: 0, x: 0, y: 0, m: 0 }; this.lookTouch = null; this.pinch = null; this.runToggle = false; this.dragging = false; this.tap = null;
    this.onFirstGesture = null; this.onDevice = null; this.onNav = null; this.onRun = null;
    this.pad = new Pad(); this.padIn = { mode: 'walk', speed: 0, lefty: false, sens: 1, invert: false }; this.lefty = false; this.sens = 1; this.vibe = true; this.press1 = false; // press1: bấm một lần thay cho giữ
    this.mode = () => 'walk'; // vỏ giao diện (ui/shell.js) gán: 'walk' | 'bike' | 'sit' | 'photo' | 'menu'
    this.speed = 0; this.t0 = 0;

    addEventListener('keydown', (e) => {
      if (e.repeat) return; const k = e.key.toLowerCase(), typing = /^(INPUT|TEXTAREA)$/.test(e.target && e.target.tagName); if (typing && k !== 'escape') return; if (e.ctrlKey || e.metaKey || e.altKey) return;
      this.use('key'); this.keys.add(k); if (k === 'shift' && this.press1 && this.enabled) this.toggleRun();
      if (!this.enabled && !['escape', 'm', 'b', 'g', 'o'].includes(k)) return; // đang mở bảng: chỉ nhận phím đóng, còn Tab, Enter, Space, mũi tên để chọn nút trên bảng
      if ((k === 'tab' || k === 'enter' || k === ' ') && document.querySelector('#talk:not(.hidden) #talk-cho button')) return; // đang phải chọn câu trả lời
      if ((k === 'enter' || k === ' ') && document.activeElement && document.activeElement.tagName === 'BUTTON' && document.activeElement.closest('#wait, #soi-say, #hud')) return; // đang đứng ở một nút trên màn hình: Enter là bấm nút ấy
      const a = this.lefty && LEFTY[k] !== undefined ? LEFTY[k] : KEYMAP[k]; if (a) { this.pressed.add(a); if (k === 'tab' || k === ' ') e.preventDefault(); }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.release());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.release(); });
    // chuột: bấm vào khung hình để khoá con trỏ (nhìn tự do như game góc ba); không khoá được thì kéo để nhìn
    canvas.addEventListener('pointerdown', (e) => {
      this.gesture();
      if (e.pointerType === 'touch') return;
      this.use('key'); if (this.enabled && !this.locked && canvas.requestPointerLock) { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); }
      this.dragging = true;
    });
    addEventListener('pointerup', () => { this.dragging = false; });
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 3) this.use('key'); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    addEventListener('mousemove', (e) => { if (this.enabled && (this.locked || this.dragging)) { this.look.x += e.movementX * this.sens; this.look.y += e.movementY * this.sens; this.lastLook = performance.now(); } });
    canvas.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // cảm ứng: một bên là cần điều khiển nổi (chạm ở đâu, cần hiện ở đó), bên kia vuốt để nhìn, chụm hai ngón để kéo gần; chạm nhanh một cái là chạm thẳng vào vật
    const side = (x) => (this.lefty ? x > innerWidth * 0.55 : x < innerWidth * 0.45);
    canvas.addEventListener('touchstart', (e) => {
      this.gesture(); this.use('touch');
      for (const t of e.changedTouches) {
        if (side(t.clientX) && this.stick.id === null) { Object.assign(this.stick, { id: t.identifier, cx: t.clientX, cy: t.clientY, x0: t.clientX, y0: t.clientY, at: performance.now(), x: 0, y: 0, m: 0 }); this.showStick(true); }
        else if (!this.lookTouch) this.lookTouch = { id: t.identifier, x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, at: performance.now() };
        else if (!this.pinch) this.pinch = { id: t.identifier, x: t.clientX, y: t.clientY, d: Math.hypot(t.clientX - this.lookTouch.x, t.clientY - this.lookTouch.y) };
      }
      e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      const S = this.stick, L = this.lookTouch, P = this.pinch;
      for (const t of e.changedTouches) {
        if (t.identifier === S.id) {
          let dx = (t.clientX - S.cx) / R, dy = (t.clientY - S.cy) / R; const m = Math.hypot(dx, dy); if (m > DRAG) { const k = (m - DRAG) * R / m; S.cx += dx * k; S.cy += dy * k; }
          if (m > 1) { dx /= m; dy /= m; } else if (m < 0.12) dx = dy = 0; const ran = S.m > RUN; S.x = dx; S.y = dy; S.m = m; if (m > RUN && !ran) this.buzz(0.15, 12); this.showStick(true);
        } else if (L && t.identifier === L.id) { if (!P) { const dx = t.clientX - L.x, dy = t.clientY - L.y, k = 1.55 * this.sens * Math.min(1.5, 0.85 + Math.hypot(dx, dy) * 0.03); this.look.x += dx * k; this.look.y += dy * k; } L.x = t.clientX; L.y = t.clientY; this.lastLook = performance.now(); }
        else if (P && t.identifier === P.id) { P.x = t.clientX; P.y = t.clientY; }
      }
      if (P && L) { const d = Math.hypot(P.x - L.x, P.y - L.y); this.zoom -= (d - P.d) / 26; P.d = d; }
      e.preventDefault();
    }, { passive: false });
    const quick = (o, t) => performance.now() - o.at < 260 && Math.hypot(t.clientX - o.x0, t.clientY - o.y0) < 12;
    const end = (e) => { for (const t of e.changedTouches) { const S = this.stick, L = this.lookTouch;
      if (t.identifier === S.id) { if (e.type === 'touchend' && quick(S, t)) this.tap = { x: t.clientX, y: t.clientY }; S.id = null; S.x = S.y = S.m = 0; this.showStick(false); }
      if (L && t.identifier === L.id) { if (e.type === 'touchend' && !this.pinch && quick(L, t)) this.tap = { x: t.clientX, y: t.clientY }; this.lookTouch = null; this.pinch = null; } else if (this.pinch && t.identifier === this.pinch.id) this.pinch = null; } };
    canvas.addEventListener('touchend', end); canvas.addEventListener('touchcancel', end);
    this.stickEl = document.getElementById('stick'); this.knobEl = document.getElementById('knob');
  }
  get touch() { return this.device === 'touch'; }
  set touch(v) { this.use(v ? 'touch' : 'key'); }
  use(d) { if (d === this.device) return; this.device = d; if (d !== 'touch') { this.held.clear(); this.showStick(false); } if (this.onDevice) this.onDevice(d); }
  gesture() { if (this.onFirstGesture) { const f = this.onFirstGesture; this.onFirstGesture = null; f(); } }
  // buông hết: rời cửa sổ, tắt màn hình, vào ra toàn màn hình; không để nhân vật tự đi tiếp
  release() { this.keys.clear(); this.held.clear(); this.stick.id = null; this.stick.x = this.stick.y = this.stick.m = 0; this.lookTouch = this.pinch = null; this.dragging = false; this.showStick(false); }
  showStick(on) {
    const S = this.stick, E = this.stickEl; if (!E) return;
    E.style.display = on ? 'block' : 'none';
    if (on) { E.style.left = `${S.cx - 60}px`; E.style.top = `${S.cy - 60}px`; this.knobEl.style.transform = `translate(${S.x * 40}px, ${S.y * 40}px)`; E.classList.toggle('chay', S.m > RUN || this.runToggle); }
  }
  toggleRun(v = !this.runToggle) { this.runToggle = v; if (this.onRun) this.onRun(v); }
  press(name) { this.pressed.add(name); }
  take(name) { if (this.pressed.has(name)) { this.pressed.delete(name); return true; } return false; }
  // nút chính còn đang giữ không (việc cần giữ một lúc mới xong)
  get holding() { return this.keys.has('e') || this.keys.has('enter') || (this.lefty && this.keys.has('u')) || this.held.has('interact') || !!this.pad.out.hold; }
  // rung: strong 0..1, ms. Tay cầm thì rung tay cầm, điện thoại thì rung máy, bàn phím thì thôi
  buzz(strong = 0.3, ms = 40, weak = strong) { if (!this.vibe) return; if (this.device === 'pad') this.pad.buzz(Math.min(1, strong), Math.min(1, weak), ms); else if (this.device === 'touch' && navigator.vibrate) { try { navigator.vibrate(Math.round(Math.min(60, ms * (0.5 + strong)))); } catch { /* */ } } }

  // gọi đầu mỗi khung hình
  poll() {
    const k = this.keys, now = performance.now(), dt = Math.min(0.1, (now - (this.t0 || now)) / 1000); this.t0 = now; let x = 0, y = 0; const J = this.lefty;
    if (k.has('w') || k.has('arrowup') || (J && k.has('i'))) y += 1; if (k.has('s') || k.has('arrowdown') || (J && k.has('k'))) y -= 1;
    if (k.has('d') || k.has('arrowright') || (J && k.has('l'))) x += 1; if (k.has('a') || k.has('arrowleft') || (J && k.has('j'))) x -= 1;
    x += this.stick.x; y -= this.stick.y;
    let run = (k.has('shift') && !this.press1) || this.runToggle || this.stick.m > RUN, brake = k.has(' ') || this.held.has('brake');
    const pads = navigator.getGamepads ? navigator.getGamepads() : null, C = this.padIn; C.mode = this.mode(); C.speed = this.speed; C.lefty = this.lefty; C.sens = this.sens;
    const g = this.pad.poll(pads, dt, C);
    if (g.on) {
      if (g.used) { this.use('pad'); this.gesture(); }
      for (const a of g.press) { if (a === 'runToggle') this.toggleRun(); else this.pressed.add(a); } if (g.nav.length && this.onNav) for (const a of g.nav) this.onNav(a);
      x += g.x; y += g.y; run = run || g.run; brake = brake || g.brake; if (C.mode !== 'menu') { if (g.lx || g.ly) { this.look.x += g.lx; this.look.y += g.ly; this.lastLook = now; } this.zoom += g.zoom * dt * 9; }
    }
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    if (this.runToggle && this.enabled && m < 0.05) { if ((this.idle = (this.idle || 0) + dt) > 1.2) this.toggleRun(false); } else this.idle = 0; // đứng lại thì thôi chạy
    this.move.x = this.enabled ? clamp(x, -1, 1) : 0; this.move.y = this.enabled ? clamp(y, -1, 1) : 0; this.run = run; this.brake = brake;
  }
  // gọi cuối khung hình
  endFrame() { this.look.x = 0; this.look.y = 0; this.zoom = 0; this.tap = null; this.pressed.clear(); }
}
