// Tay cầm: đọc Gamepad API thành ý định của người chơi (đi, nhìn, chạy, phanh, các nút bấm một lần, đi trong bảng). Không đụng tới DOM nên thử được bằng Node.
// Cùng một nút đổi việc theo hoàn cảnh: đi bộ, chạy xe, đang giơ máy ảnh, đang mở bảng. Đổi hoàn cảnh giữa lúc nút còn đè thì không bắn thêm việc nào.
// Số nút theo bố trí "standard" của W3C: 0 dưới, 1 phải, 2 trái, 3 trên, 4-5 vai, 6-7 cò, 8-9 giữa, 10-11 bấm cần, 12-15 chữ thập.
const NAMES = {
  chu: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', '⧉', '☰', 'L3', 'R3', '✚↑', '✚↓', '✚←', '✚→'],
  hinh: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', '⧉', '☰', 'L3', 'R3', '✚↑', '✚↓', '✚←', '✚→'],
  nguoc: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'L3', 'R3', '✚↑', '✚↓', '✚←', '✚→'], // bốn nút mặt đặt tên ngược chỗ so với kiểu chữ
  chung: ['◆↓', '◆→', '◆←', '◆↑', 'L1', 'R1', 'L2', 'R2', '⧉', '☰', 'L3', 'R3', '✚↑', '✚↓', '✚←', '✚→'], // không biết tay nào: chỉ theo vị trí, ở tay nào cũng đúng
};
// việc → số nút, để viết lời nhắc
export const BUTTON = { interact: 0, back: 1, alt: 2, horn: 2, mount: 3, camera: 4, photo: 5, run: 7, brake: 6, map: 8, settings: 9, peek: 11, book: 12, job: 13 };
export const padKind = (id = '') => (/dualsense|dualshock|playstation|054c|^wireless controller/i.test(id) ? 'hinh' : /057e|pro controller|joy-?con/i.test(id) ? 'nguoc' : /xbox|x-?input|045e/i.test(id) ? 'chu' : 'chung');
export const padName = (kind, action) => NAMES[kind][BUTTON[action]] || '';

const WALK = { 0: 'interact', 1: 'back', 2: 'alt', 3: 'mount', 4: 'camera', 5: 'photo', 8: 'map', 9: 'settings', 10: 'runToggle', 11: 'peek', 12: 'book', 13: 'job', 14: 'altBack', 15: 'alt' };
const BIKE = { ...WALK, 2: 'horn' }, PHOTO = { 0: 'interact', 1: 'back', 5: 'interact', 7: 'interact', 13: 'job' }, MENU = { 0: 'ok', 1: 'back', 4: 'tabL', 5: 'tabR', 8: 'back', 9: 'back', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const IN = 0.17, OUT = 0.94, REP1 = 0.38, REP = 0.12, LOOK = 900; // vùng chết trong, ngoài; nhịp lặp khi giữ hướng trong bảng; tốc độ nhìn (đơn vị chuột mỗi giây)
// vùng chết tròn: đẩy chéo không bị hút về trục
const stick = (x, y, pow, out) => { const m = Math.hypot(x || 0, y || 0); if (!(m > IN)) { out[0] = out[1] = 0; return 0; } const k = Math.min(1, (m - IN) / (OUT - IN)), s = k ** pow / m; out[0] = x * s; out[1] = y * s; return k; };
const val = (b) => (b ? (typeof b === 'object' ? Math.max(b.value || 0, b.pressed ? 1 : 0) : b) : 0);

export class Pad {
  constructor() { this.was = []; this.sel = null; this.stamp = new Map(); this.kind = 'chung'; this.id = ''; this.dir = ''; this.dirT = 0; this.a = [0, 0]; this.b = [0, 0]; this.out = { on: false, used: false, x: 0, y: 0, lx: 0, ly: 0, run: false, brake: false, hold: false, zoom: 0, scroll: 0, sx: 0, press: [], nav: [] }; }
  // nhiều tay cùng cắm: theo tay vừa động gần nhất
  choose(pads) {
    let first = null, live = null; for (const p of pads || []) { if (!p || p.connected === false) continue; first = first || p; if (p.buttons.some((q) => val(q) > 0.3) || p.axes.some((v, i) => i < 4 && Math.abs(v) > 0.45)) live = live || p; }
    if (live && (!this.sel || this.sel.index !== live.index)) { const cur = [...(pads || [])].find((p) => p && this.sel && p.index === this.sel.index); if (!cur || !cur.buttons.some((q) => val(q) > 0.3)) { this.was = live.buttons.map(() => false); this.sel = live; } }
    const cur = this.sel && [...(pads || [])].find((p) => p && p.connected !== false && p.index === this.sel.index); this.sel = cur || first; if (this.sel && this.sel.id !== this.id) { this.id = this.sel.id; this.kind = padKind(this.id); } return this.sel;
  }
  // ctx: { mode: 'walk' | 'bike' | 'sit' | 'photo' | 'menu', speed, lefty (đổi hai cần), sens (0,6..1,6), invert }
  poll(pads, dt, ctx) {
    const o = this.out, p = this.choose(pads); o.press.length = 0; o.nav.length = 0; o.x = o.y = o.lx = o.ly = o.zoom = o.scroll = o.sx = 0; o.run = o.brake = o.hold = o.used = false; o.on = !!p; if (!p) { this.was.length = 0; this.dir = ''; return o; }
    const B = p.buttons, A = p.axes, menu = ctx.mode === 'menu', photo = ctx.mode === 'photo', bike = ctx.mode === 'bike', map = menu ? MENU : photo ? PHOTO : bike ? BIKE : WALK, L = ctx.lefty ? 2 : 0, R = 2 - L;
    const mv = stick(A[L], A[L + 1], 1, this.a), lk = stick(A[R], A[R + 1], 1.8, this.b), lt = val(B[6]), rt = val(B[7]);
    for (let i = 0; i < B.length; i++) { const d = i === 6 || i === 7 ? val(B[i]) > (this.was[i] ? 0.35 : 0.55) : val(B[i]) > 0.5; if (d) o.used = true; if (d && !this.was[i] && map[i]) (menu ? o.nav : o.press).push(map[i]); this.was[i] = d; }
    if (mv > 0.12 || lk > 0.12) o.used = true;
    if (menu) { // cần trái làm chữ thập, giữ thì lặp; cần phải cuộn hoặc kéo bản đồ, hai cò phóng to thu nhỏ
      const [x, y] = this.a, held = this.was[12] ? 'up' : this.was[13] ? 'down' : this.was[14] ? 'left' : this.was[15] ? 'right' : '', dir = held || (mv > 0.5 ? (Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up') : '');
      if (dir !== this.dir) { this.dir = dir; this.dirT = REP1; if (dir && !held) o.nav.push(dir); } else if (dir && (this.dirT -= dt) <= 0) { this.dirT = REP; o.nav.push(dir); }
      o.scroll = this.b[1]; o.sx = this.b[0]; o.zoom = (rt > 0.1 ? rt : 0) - (lt > 0.1 ? lt : 0); return o;
    }
    this.dir = ''; const s = LOOK * (ctx.sens || 1) * dt * (photo ? 0.55 : 1); o.x = this.a[0]; o.y = -this.a[1]; o.lx = this.b[0] * s; o.ly = this.b[1] * s * 0.72 * (ctx.invert ? -1 : 1); o.hold = !!this.was[0];
    if (bike) { if (rt > 0.08) o.y = Math.max(o.y, rt); if (lt > 0.08) { o.y = Math.min(o.y, 0) - lt; if (lt > 0.85 && ctx.speed > 0.6) { o.brake = true; o.y = 0; } } o.run = rt > 0.9; }
    else if (photo) o.zoom = (this.was[12] ? -1 : 0) + (this.was[4] || this.was[6] ? 1 : 0); else o.run = rt > 0.4;
    return o;
  }
  buzz(strong, weak, ms) { const v = this.sel && this.sel.vibrationActuator; if (!v || !v.playEffect) return false; try { const q = v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); if (q && q.catch) q.catch(() => {}); } catch { return false; } return true; }
}
