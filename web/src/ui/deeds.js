// Một cử chỉ cho mọi việc: tới gần, nhìn về phía nó, một nhãn nhỏ hiện đúng chỗ vật ấy, bấm một nút. Ở đây gom mọi lời mời (truyện, cuốc xe, món ăn, các hệ của phần sống,
// quán trà cũ, xe của mình), nhờ sim.prompt chọn, rồi neo nhãn #prompt vào toạ độ ngoài đời, tránh các ô giao diện khác. Việc có hold thì phải giữ nút tới khi vòng đầy.
import { T, lang, money } from './i18n.js';
import { spot, offerKey } from '../sim/offer.js';

const $ = (id) => document.getElementById(id), GROW = 5, SLOW = 0.75; // làm mấy lần thì coi là quen tay; quen rồi thì đứng bao lâu chữ mới hiện
export function project(cam, x, y, z, W, H, out) { // toạ độ thế giới → điểm ảnh; trả về false nếu ở sau lưng ống kính
  const v = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements, cx = v[0] * x + v[4] * y + v[8] * z + v[12], cy = v[1] * x + v[5] * y + v[9] * z + v[13], cz = v[2] * x + v[6] * y + v[10] * z + v[14]; if (cz > -0.15) return false;
  out[0] = ((p[0] * cx + p[8] * cz) / -cz * 0.5 + 0.5) * W; out[1] = (0.5 - (p[5] * cy + p[9] * cz) / -cz * 0.5) * H; return true;
}
// đẩy nhãn (tâm x, đáy y, cỡ w × h) ra khỏi các ô đang chiếm chỗ, đi quãng ngắn nhất, không ra ngoài khung
export function dodge(x, y, w, h, boxes, F) {
  const cl = (v, a, b) => (b < a ? (a + b) / 2 : v < a ? a : v > b ? b : v); x = cl(x, F.l + w / 2, F.r - w / 2); y = cl(y, F.t + h, F.b);
  for (let k = 0; k < 4; k++) { let hit = false; for (const b of boxes) { const l = x - w / 2, r = x + w / 2, t = y - h; if (r <= b.l || l >= b.r || y <= b.t || t >= b.b) continue; hit = true; let best = 1e9, nx = x, ny = y; for (const [ax, ay] of [[x, b.t], [x, b.b + h], [b.l - w / 2, y], [b.r + w / 2, y]]) { if (ax - w / 2 < F.l - 0.5 || ax + w / 2 > F.r + 0.5 || ay - h < F.t - 0.5 || ay > F.b + 0.5) continue; const d = Math.abs(ax - x) + Math.abs(ay - y); if (d < best) { best = d; nx = ax; ny = ay; } } x = nx; y = ny; } if (!hit) break; }
  return [x, y];
}
const word = (t) => (Array.isArray(t) ? t[lang() === 'en' ? 1 : 0] : t), kindOf = (o) => o.kind || (o.id && o.tier ? o.id : word(o.text).split(' ').slice(0, 2).join(' '));

export class Deeds {
  constructor(g, prefs) {
    this.g = g; this.prefs = prefs; this.more = []; this.L = []; this.boxes = []; this.boxT = 0; this.x = this.y = 0; this.k = 0; this.key = null; this.t = 0; this.el = $('prompt'); this.o = [0, 0]; this.F = { l: 8, r: 0, t: 0, b: 0 }; this.w = this.h = 0; this.X = this.Y = 0; this.on = this.far = null;
    const P = this.el, I = g.input; let sx = null, id = null; // nhãn là nút thật: chạm là làm, giữ là giữ, vuốt ngang là đổi việc
    P.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.target.closest('.kia')) { this.swap(1); return; } sx = e.clientX; id = e.pointerId; try { P.setPointerCapture(id); } catch { /* */ } I.held.add('interact'); if (this.now && this.now.hold) I.press('interact'); });
    const up = (e) => { if (e.pointerId !== id) return; const dx = e.clientX - sx; id = null; I.held.delete('interact'); if (e.type === 'pointerup') { if (Math.abs(dx) > 26) this.swap(dx > 0 ? 1 : -1); else if (!(this.now && this.now.hold)) { I.press('interact'); I.buzz(0.15, 14); } } }; P.addEventListener('pointerup', up); P.addEventListener('pointercancel', up);
  }
  swap(step) { const S = this.g.sim; if (S.picker && S.picker.order.length > 1) { S.offer = S.picker.next(this.view(), step); this.t = 0; this.shown = null; this.g.input.buzz(0.12, 12); return true; } return false; }
  view() { const { player: p, cam } = this.g, v = this.v || (this.v = {}); v.x = p.pos.x; v.z = p.pos.z; v.yaw = cam.yaw + Math.PI; v.face = p.yaw; return v; }
  // lời mời của vỏ game, dùng lại đối tượng mỗi khung
  slot(i, id, tier, text, x, y, z, d, act) { const q = this.more[i] || (this.more[i] = { at: { x: 0, y: 0, z: 0 } }); q.id = id; q.tier = tier; q.text = text; q.act = act; q.d = d; q.at.x = x; q.at.y = y; q.at.z = z; this.L.push(q); return q; }
  gather() {
    const { story, fares, passport, player, G, teaSpot, drinkTea, eat } = this.g, p = player.pos, L = this.L, D = (x, z) => Math.hypot(x - p.x, z - p.z), gy = player.y; L.length = 0;
    const s = (G.story = story.prompt()); if (s) { const q = !story.S.seen.mo ? story.thangAt() : story.P.ba, a = s.at; this.slot(0, 'truyen', 4, s.text, a ? a.x : q[0], a ? a.y : gy + (story.S.seen.mo ? 1.45 : 1.95), a ? a.z : q[1], 0, () => (G.story || s).act()); }
    if (fares.prompt && fares.cust) this.slot(1, 'khach', 3, T('p_pick'), fares.cust.sx, gy + 2, fares.cust.sz, D(fares.cust.sx, fares.cust.sz), () => fares.pickup(player));
    const m = passport.pending; if (m) this.slot(2, 'an', 2, T('p_eat', { d: m.name[lang()] || m.name.vi, m: money(m.price) }), m.x, gy + 2.1, m.z, D(m.x, m.z), eat);
    if (!s) { const f = (G.teaAt = teaSpot()); if (f) this.slot(3, 'tra', -1, T('p_tea'), f.x, gy + 1.35, f.z, D(f.x, f.z), () => drinkTea(f)); } else G.teaAt = null;
    // xe của mình dựng ngay cạnh, đang nhìn vào nó: cùng một nút ấy là lên xe
    const b = player.bikePos, d = D(b.x, b.z); if (player.mode === 'walk' && d < 1.7 && !this.g.hud.cardOpen && !story.busy && this.calm > 1.5 && !(player.noRide && player.noRide(p.x, p.z))) { const a = Math.atan2(b.x - p.x, b.z - p.z), y = player.yaw; if (Math.cos(a - y) > 0.55 || d < 0.5) this.slot(4, 'xe', -2, T('p_mount'), b.x, gy + 1.25, b.z, d, () => this.g.input.press('mount')); }
    return L;
  }
  // mỗi khung: chọn, vẽ nhãn. Trả về việc đang mời (hoặc null)
  update(dt) {
    const { sim, story, hud, input, G, player } = this.g; this.calm = story.busy ? 0 : (this.calm || 0) + dt; let o = null; if (story.busy) { sim.offer = null; G.story = null; G.teaAt = null; } else o = sim.prompt(this.view(), this.gather()); this.now = o;
    if (!o) { this.k = 0; this.key = null; const tip = !story.busy && G.tea && G.t < (G.teaTip || (G.teaTip = G.t + 9)); hud.prompt(tip ? 'move' : null, tip ? T('tea_up') : ''); if (tip) this.moor(null, dt, 'tip'); else this.shown = null; return null; }
    const key = offerKey(o); if (key !== this.key) { this.key = key; this.t = 0; this.k = 0; this.shown = null; this.arm = !input.holding; } this.t += dt; if (!input.holding) this.arm = true;
    if (o.hold && input.device !== 'touch' && input.press1) { if (this.go1) this.k += dt / o.hold; } else if (o.hold) { if (input.holding && this.arm) this.k += dt / o.hold; else this.k = Math.max(0, this.k - dt * 2.5); }
    if (o.hold && this.k >= 1) { this.k = 0; this.arm = false; this.go1 = false; input.buzz(0.4, 60); this.done(o); }
    const n = this.prefs.deft(kindOf(o)), full = n < GROW || this.t > SLOW || player.mode === 'sit', other = full ? sim.picker.other() : null; hud.deed(o, word(o.text), full, other ? word(other.text) : null, this.k); this.moor(spot(o), dt, key); return o;
  }
  // nút chính vừa bấm: làm việc đang mời. Việc phải giữ thì chỉ bắt đầu đếm. Không có việc gì thì trả về false
  act() {
    const o = this.g.sim.offer; if (!o) return false;
    if (o.hold) { this.go1 = !this.go1; return true; } this.done(o); return true;
  }
  done(o) { this.prefs.learn(kindOf(o)); this.t = 0; o.act(this.g.sim); }
  // chạm thẳng vào người, vào vật trên màn hình
  tap(x, y) { const S = this.g.sim, P = S.picker; if (!P || this.g.story.busy) return false; const c = this.g.camera; let best = null, bd = 78; for (const o of P.order) { const p = spot(o); if (!p || !project(c, p.x, p.y ?? this.g.player.y + 1.2, p.z, innerWidth, innerHeight, this.o)) continue; const dx = this.o[0] - x, dy = this.o[1] - y, d = Math.hypot(dx, dy > 0 ? dy : dy * 0.45); if (d < bd) { bd = d; best = o; } } if (!best) return false; S.offer = P.take(best, this.view()); this.now = S.offer; if (best.hold) { this.t = 0; return true; } this.g.input.buzz(0.15, 14); this.done(best); return true; }
  measure() { // chỗ các ô khác đang đứng: đo thưa, mỗi nửa giây
    const B = this.boxes; B.length = 0; const cs = getComputedStyle(document.documentElement), px = (v) => parseFloat(cs.getPropertyValue(v)) || 0; Object.assign(this.F, { l: 10 + px('--sl'), r: innerWidth - 10 - px('--sr'), t: 10 + px('--st'), b: innerHeight - 10 - px('--sb') });
    for (const id of ['topleft', 'topright', 'minimap', 'touchbtns', 'compass', 'toast', 'caps', 'card', 'fare', 'speedo', 'wait', 'street']) { const e = $(id); if (!e || e.classList.contains('hidden') || !e.offsetWidth) continue; const r = e.getBoundingClientRect(); if (r.width) B.push({ l: r.left - 6, r: r.right + 6, t: r.top - 6, b: r.bottom + 6 }); }
    const r = this.el.getBoundingClientRect(); this.w = r.width; this.h = r.height;
  }
  // đặt nhãn: neo vào vật; vật ở sau lưng ống kính hoặc việc không có chỗ neo thì nhãn đứng giữa, gần đáy. Cả hai đều tránh các ô khác
  moor(at, dt, key) {
    const E = this.el, c = this.g.camera; if ((this.boxT -= dt) <= 0 || this.shown !== key) { if (this.shown !== key) this.fresh = true; this.shown = key; this.boxT = 0.4; this.measure(); }
    let on = false; if (at) { c.updateMatrixWorld(); on = project(c, at.x, at.y ?? this.g.player.y + 1.35, at.z, innerWidth, innerHeight, this.o) && this.o[0] > -60 && this.o[0] < innerWidth + 60; } if (on !== this.on) { this.on = on; this.fresh = true; E.classList.toggle('neo', on); } if (!on) { this.o[0] = innerWidth / 2; this.o[1] = innerHeight * 0.84; }
    const [tx, ty] = dodge(this.o[0], this.o[1] - 10, this.w, this.h, this.boxes, this.F), k = this.fresh ? 1 : 1 - Math.exp(-dt * 16); this.x += (tx - this.x) * k; this.y += (ty - this.y) * k; const X = Math.round(this.x), Y = Math.round(this.y);
    if (this.fresh || Math.abs(X - this.X) + Math.abs(Y - this.Y) > 1) { this.X = X; this.Y = Y; E.style.transform = `translate(${X}px, ${Y}px) translate(-50%, -100%)`; } this.fresh = false;
    const far = Math.hypot(tx - this.o[0], ty + 10 - this.o[1]) > 16; if (far !== this.far) { this.far = far; E.classList.toggle('lech', far); } // bị đẩy đi xa vật: bỏ cái đuôi chỉ xuống
  }
}
