// Một cử chỉ cho mọi việc: tới gần, nhìn về phía nó, một nhãn nhỏ hiện đúng chỗ vật ấy, bấm một nút. Ở đây gom mọi lời mời (truyện, cuốc xe, món ăn, các hệ của phần sống,
// quán trà cũ, xe của mình), nhờ sim.prompt chọn, rồi neo nhãn #prompt vào toạ độ ngoài đời, tránh các ô giao diện khác. Việc có hold thì phải giữ nút tới khi vòng đầy.
import { T, lang, money } from './i18n.js';
import { spot, offerKey } from '../sim/offer.js';

const $ = (id) => document.getElementById(id), GROW = 5, SLOW = 0.75; // làm mấy lần thì coi là quen tay; quen rồi thì đứng bao lâu chữ mới hiện
export function project(cam, x, y, z, W, H, out) { // toạ độ thế giới → điểm ảnh; trả về false nếu ở sau lưng ống kính
  const v = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements, cx = v[0] * x + v[4] * y + v[8] * z + v[12], cy = v[1] * x + v[5] * y + v[9] * z + v[13], cz = v[2] * x + v[6] * y + v[10] * z + v[14]; if (cz > -0.15) return false;
  out[0] = ((p[0] * cx + p[8] * cz) / -cz * 0.5 + 0.5) * W; out[1] = (0.5 - (p[5] * cy + p[9] * cz) / -cz * 0.5) * H; return true;
}
// đẩy nhãn (tâm x, đáy y, cỡ w × h) tới chỗ trống gần nhất: thử mọi mép của các ô đang chiếm chỗ và mép khung. Chật quá không còn chỗ trống thì lấy chỗ bị đè ít nhất
const cl = (v, a, b) => (b < a ? (a + b) / 2 : v < a ? a : v > b ? b : v), XS = [], YS = [];
function over(x, y, w, h, B) { const l = x - w / 2, r = x + w / 2, t = y - h; let s = 0; for (const b of B) { const ox = Math.min(r, b.r) - Math.max(l, b.l), oy = Math.min(y, b.b) - Math.max(t, b.t); if (ox > 0 && oy > 0) s += ox * oy; } return s; }
export function dodge(x, y, w, h, B, F) {
  const xa = F.l + w / 2, xb = F.r - w / 2, ya = F.t + h, yb = F.b; x = cl(x, xa, xb); y = cl(y, ya, yb); let s0 = over(x, y, w, h, B); if (!s0) return [x, y]; XS.length = YS.length = 0; XS.push(x, xa, xb); YS.push(y, ya, yb); for (const b of B) { XS.push(cl(b.l - w / 2, xa, xb), cl(b.r + w / 2, xa, xb)); YS.push(cl(b.t, ya, yb), cl(b.b + h, ya, yb)); }
  let nx = x, ny = y, bd = 1e9; for (const ax of XS) for (const ay of YS) { const d = Math.abs(ax - x) + Math.abs(ay - y); if (s0 === 0 && d >= bd) continue; const s = over(ax, ay, w, h, B); if (s < s0 - 0.5 || (s <= s0 + 0.5 && d < bd)) { s0 = s < 0.5 ? 0 : s; bd = d; nx = ax; ny = ay; } } return [nx, ny, s0];
}
const word = (t) => (Array.isArray(t) ? t[lang() === 'en' ? 1 : 0] : t), kindOf = (o) => o.kind || (o.id && o.tier ? o.id : word(o.text).split(' ').slice(0, 2).join(' '));

export class Deeds {
  constructor(g, prefs) {
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { this.boxT = 0; }); for (const id of ['lane', 'toast', 'caps', 'card', 'touchbtns', 'prompt', 'fare']) ro.observe($(id)); } // có ô nào hiện, tắt, to ra là đo lại ngay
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
    const m = passport.pending, quay = this.g.sim.by.quay; if (m && m.id === quay?.mon?.id) { if (quay.moiMua) { const q = quay.loiMoi(); this.slot(2, 'an', 2, T('p_mua', { d: m.name[lang()] || m.name.vi, m: money(m.price) }), q.x, q.y, q.z, D(q.x, q.z), eat); } } // món có quầy thật: dừng trước quầy mới mời, sim/quay.js lo việc trao gói và gọi Passport.eat
    else if (m) this.slot(2, 'an', 2, T('p_eat', { d: m.name[lang()] || m.name.vi, m: money(m.price) }), m.x, gy + 2.1, m.z, D(m.x, m.z), eat);
    if (!s) { const f = (G.teaAt = teaSpot()); if (f) this.slot(3, 'tra', -1, T('p_tea'), f.x, gy + 1.35, f.z, D(f.x, f.z), () => drinkTea(f)); } else G.teaAt = null;
    // xe của mình dựng ngay cạnh, đang nhìn vào nó: cùng một nút ấy là lên xe
    const b = player.bikePos, d = D(b.x, b.z); if (player.mode === 'walk' && d < 1.7 && !this.g.hud.cardOpen && !story.busy && this.calm > 1.5 && !(player.noRide && player.noRide(p.x, p.z))) { const a = Math.atan2(b.x - p.x, b.z - p.z), y = player.yaw; if (Math.cos(a - y) > 0.55 || d < 0.5) this.slot(4, 'xe', -2, T('p_mount'), b.x, gy + 1.25, b.z, d, () => this.g.input.press('mount')); }
    return L;
  }
  // mỗi khung: chọn, vẽ nhãn. Trả về việc đang mời (hoặc null)
  update(dt) {
    const { sim, story, hud, input, G, player } = this.g; this.calm = story.busy ? 0 : (this.calm || 0) + dt; let o = null; if (story.busy) { sim.offer = sim.grab = null; G.story = null; G.teaAt = null; } else if (sim.by.quay?.gd) sim.offer = sim.grab = null; /* người bán đang gói hàng cho mình: chưa mời việc nào khác */ else o = sim.prompt(this.view(), this.gather()); this.now = o;
    if (!o) { this.k = 0; this.key = null; this.go1 = false; const tip = !story.busy && G.tea && G.t < (G.teaTip || (G.teaTip = G.t + 9)); hud.prompt(tip ? 'move' : null, tip ? T('tea_up') : ''); if (tip) this.moor(null, dt, 'tip'); else this.shown = null; return null; }
    const key = offerKey(o); if (key !== this.key) { this.key = key; this.t = 0; this.k = 0; this.shown = null; this.cram = false; this.go1 = false; this.arm = !input.holding; } this.t += dt; const held = input.holding && input.enabled && !G.photo; if (!held) this.arm = true; // vừa đổi việc mà tay còn đè nút: phải nhả ra đã
    if (o.hold && input.press1) { if (this.go1) this.k += dt / o.hold; } else if (o.hold) { if (held && this.arm) this.k += dt / o.hold; else this.k = Math.max(0, this.k - dt * 2.5); }
    if (o.hold && this.k >= 1) { this.k = 0; this.arm = false; this.go1 = false; input.buzz(0.4, 60); this.done(o); }
    const n = this.prefs.deft(kindOf(o)), tight = hud.small() && (hud.cardOpen || this.cram), full = !tight && (n < GROW || (this.t > SLOW && o.tier !== -2) || player.mode === 'sit'), other = full && !(hud.toastT > 0 && hud.small()) ? sim.picker.other() : null; // tight: màn nhỏ mà thẻ địa danh đang mở thì chỉ đủ chỗ cho cái nút
    hud.deed(o, word(o.text), full, other ? word(other.text) : null, this.k); this.moor(spot(o), dt, key); return o;
  }
  // nút chính vừa bấm: làm việc đang mời. Việc phải giữ thì chỉ bắt đầu đếm. Không có việc gì thì trả về false
  act() {
    const o = this.g.sim.offer, k = this.g.sim.grab; if (k) { k.act(this.g.sim); return true; } if (!o) return false;
    if (o.hold) { this.go1 = !this.go1; return true; } this.done(o); return true;
  }
  done(o) { this.prefs.learn(kindOf(o)); this.t = 0; o.act(this.g.sim); }
  // chạm thẳng vào người, vào vật trên màn hình
  tap(x, y) { const S = this.g.sim, P = S.picker; if (!P || this.g.story.busy) return false; const c = this.g.camera; let best = null, bd = 78; for (const o of P.order) { const p = spot(o); if (!p || !project(c, p.x, p.y ?? this.g.player.y + 1.2, p.z, innerWidth, innerHeight, this.o)) continue; const dx = this.o[0] - x, dy = this.o[1] - y, d = Math.hypot(dx, dy > 0 ? dy : dy * 0.45); if (d < bd) { bd = d; best = o; } } if (!best) return false; S.offer = P.take(best, this.view()); this.now = S.offer; if (best.hold) { this.t = 0; return true; } this.g.input.buzz(0.15, 14); this.done(best); return true; }
  measure() { // chỗ các ô khác đang đứng: đo thưa, mỗi nửa giây
    this.boxed = true; const B = this.boxes; B.length = 0; const cs = getComputedStyle(document.documentElement), px = (v) => parseFloat(cs.getPropertyValue(v)) || 0; Object.assign(this.F, { l: 10 + px('--sl'), r: innerWidth - 10 - px('--sr'), t: 10 + px('--st'), b: innerHeight - 10 - px('--sb') });
    for (const id of ['topleft', 'topright', 'minimap', 't-bike', 't-use', 't-run', 't-horn', 't-brake', 'wallet', 'clock', 'compass', 'toast', 'caps', 'card', 'fare', 'speedo', 'wait', 'street', 'quan', 'chat']) { const e = $(id); if (!e || e.classList.contains('hidden') || !e.offsetWidth || (id[1] === '-' && e.classList.contains('an'))) continue; const r = e.getBoundingClientRect(); if (r.width) B.push({ l: r.left - 6, r: r.right + 6, t: r.top - 6, b: r.bottom + 6 }); }
    const r = this.el.getBoundingClientRect(); this.w = r.width; this.h = r.height;
  }
  // đặt nhãn: neo vào vật; vật ở sau lưng ống kính hoặc việc không có chỗ neo thì nhãn đứng giữa, gần đáy. Cả hai đều tránh các ô khác
  moor(at, dt, key) {
    const E = this.el, c = this.g.camera; if ((this.boxT -= dt) <= 0 || this.shown !== key) { if (this.shown !== key) this.fresh = true; this.shown = key; this.boxT = 0.4; this.measure(); }
    let on = false; if (at) { c.updateMatrixWorld(); on = project(c, at.x, at.y ?? this.g.player.y + 1.35, at.z, innerWidth, innerHeight, this.o) && this.o[0] > -60 && this.o[0] < innerWidth + 60; } if (on !== this.on) { this.on = on; this.fresh = true; E.classList.toggle('neo', on); } if (!on) { this.o[0] = innerWidth / 2; this.o[1] = innerHeight * 0.84; }
    const C = this.at || (this.at = [1e9, 0, 0, 0]); if (Math.abs(C[0] - this.o[0]) + Math.abs(C[1] - this.o[1]) > 0.7 || this.boxed) { this.boxed = false; C[0] = this.o[0]; C[1] = this.o[1]; const q = dodge(this.o[0], this.o[1] - 10, this.w, this.h, this.boxes, this.F); C[2] = q[0]; C[3] = q[1]; if (q[2] > 40 && this.g.hud.small()) this.cram = true; } // màn bé, chữ to, ô khác chiếm hết chỗ: nhãn thu còn cái nút tới khi đổi việc
    const tx = C[2], ty = C[3], k = this.fresh ? 1 : 1 - Math.exp(-dt * 16); this.x += (tx - this.x) * k; this.y += (ty - this.y) * k; const X = Math.round(this.x), Y = Math.round(this.y);
    if (this.fresh || Math.abs(X - this.X) + Math.abs(Y - this.Y) > 1) { this.X = X; this.Y = Y; E.style.transform = `translate(${X}px, ${Y}px) translate(-50%, -100%)`; } this.fresh = false;
    const far = Math.hypot(tx - this.o[0], ty + 10 - this.o[1]) > 16; if (far !== this.far) { this.far = far; E.classList.toggle('lech', far); } // bị đẩy đi xa vật: bỏ cái đuôi chỉ xuống
  }
}
