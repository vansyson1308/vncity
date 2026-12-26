// Bản đồ lớn: kéo, phóng, tìm phố và địa danh (gõ không dấu cũng ra), chỗ hay gặp người quen, đường mình đã đi, ghim một chỗ lên la bàn, gọi xe ôm tới chỗ đã có dấu.
// Nền là ảnh worker vẽ sẵn; phóng gần thì đường được vẽ lại bằng nét, kèm tên phố. Chỉ vẽ khi có gì đổi (dirty), nên mở bản đồ để đó không tốn máy.
// Ba loại địa danh khác cả HÌNH lẫn màu (tròn, vuông, thoi), nên không phân biệt được màu vẫn đọc được bản đồ.
import { moc } from '../game/moc.js';
import { K } from '../world/data.js';
import { MAP_COLORS } from '../world/gen/mapdraw.js';
import { T, lang, dist } from './i18n.js';
import { bio } from '../sim/bio.js';
import { compassWord } from './hud.js';

const $ = (id) => document.getElementById(id), COL = { landmark: '#35a7ff', food: '#ff8a2a', culture: '#ff5fa2' }, FONT = '"Be Vietnam Pro", system-ui, sans-serif', MAX = 3.2;
// bỏ dấu, chữ thường: "Hàng Đào" và "hang dao" là một
export const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
// điểm khớp: đầu tên, đầu một chữ trong tên, giữa chữ; 0 là không khớp
export function match(q, key) { const i = key.indexOf(q); if (i < 0) return 0; return i === 0 ? (key.length === q.length ? 5 : 3) : key[i - 1] === ' ' ? 2.6 : q.length > 2 ? 1 : 0; }
export function shape(g, kind, x, y, r) { g.beginPath(); if (kind === 'food') g.roundRect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, r * 0.35); else if (kind === 'culture') { const k = r * 1.22; g.moveTo(x, y - k); g.lineTo(x + k, y); g.lineTo(x, y + k); g.lineTo(x - k, y); g.closePath(); } else g.arc(x, y, r, 0, 7); }

export class BigMap {
  constructor(g) {
    this.g = g; this.c = $('bigmap'); this.q = this.c.getContext('2d'); this.x = this.z = 0; this.s = 0.5; this.sel = null; this.dirty = false; this.ptr = new Map(); this.idx = null; this.hits = []; this.boxes = []; this.cross = false; this.last = null;
    const c = this.c, at = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('pointerdown', (e) => { const [x, y] = at(e); this.ptr.set(e.pointerId, [x, y]); this.moved = this.ptr.size > 1 ? 99 : 0; this.cross = false; try { c.setPointerCapture(e.pointerId); } catch { /* */ } c.classList.add('keo'); });
    c.addEventListener('pointermove', (e) => { const p = this.ptr.get(e.pointerId); if (!p) return; const [x, y] = at(e), P = [...this.ptr.values()]; if (P.length === 1) { this.moved += Math.hypot(x - p[0], y - p[1]); if (this.moved > 6) this.pan(p[0] - x, p[1] - y); } else { const o = P[0] === p ? P[1] : P[0], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(x - o[0], y - o[1]); this.pan((p[0] - x) / 2, (p[1] - y) / 2); if (d0 > 8) this.zoom(d1 / d0, (x + o[0]) / 2, (y + o[1]) / 2); } p[0] = x; p[1] = y; });
    const up = (e) => { const p = this.ptr.get(e.pointerId); if (!p) return; this.ptr.delete(e.pointerId); if (!this.ptr.size) c.classList.remove('keo'); if (e.type === 'pointerup' && this.moved <= 6 && !this.ptr.size) this.pick(p[0], p[1], e.pointerType === 'touch' ? 30 : 20); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = at(e); this.zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0024), x, y); }, { passive: false });
    c.addEventListener('dblclick', (e) => { const [x, y] = at(e); this.zoom(1.8, x, y); });
    c.addEventListener('keydown', (e) => { const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (d) this.pan(d[0] * 70, d[1] * 70); else if (e.key === '+' || e.key === '=') this.zoom(1.35); else if (e.key === '-' || e.key === '_') this.zoom(1 / 1.35); else if (e.key === 'Enter' || e.key === ' ') this.pick(this.W / 2, this.H / 2, 34); else return; this.cross = true; this.dirty = true; e.preventDefault(); });
    $('map-in').addEventListener('click', () => this.zoom(1.6)); $('map-out').addEventListener('click', () => this.zoom(1 / 1.6)); $('map-me').addEventListener('click', () => this.home());
    const I = $('map-q'); I.addEventListener('input', () => this.list(I.value)); I.addEventListener('focus', () => { if (I.value) this.list(I.value); });
    I.addEventListener('keydown', (e) => { const L = $('map-list'); if (e.key === 'Escape' && (I.value || !L.classList.contains('hidden'))) { I.value = ''; this.list(''); e.stopPropagation(); } else if (e.key === 'Enter') { const b = L.querySelector('button'); if (b) b.click(); } else if (e.key === 'ArrowDown' && L.firstChild) { L.firstChild.focus(); e.preventDefault(); e.stopPropagation(); } });
    addEventListener('resize', () => { if (this.open_) this.fit(); });
  }
  get open_() { return this.g.hud.modal === 'map'; }
  open() {
    const { hud, player } = this.g; hud.open('map'); this.legend(); this.fit(); if (!this.last) { this.x = player.pos.x; this.z = player.pos.z; this.s = Math.max(this.min * 1.02, 0.56); } else if (Math.hypot(this.x - player.pos.x, this.z - player.pos.z) > 500) { this.x = player.pos.x; this.z = player.pos.z; }
    this.last = 1; this.sel = null; this.info(); $('map-q').value = ''; this.list(''); this.clamp(); this.cross = this.g.input.device === 'pad'; if (this.g.input.device !== 'touch') this.c.focus({ preventScroll: true }); this.dirty = true; this.draw();
  }
  fit() { const r = this.c.parentNode.getBoundingClientRect(), b = this.g.world.bounds, k = Math.min(2, devicePixelRatio || 1); this.W = Math.max(50, r.width); this.H = Math.max(50, r.height); this.k = k; this.c.width = Math.round(this.W * k); this.c.height = Math.round(this.H * k); this.min = Math.min(this.W / (b.x1 - b.x0), this.H / (b.z1 - b.z0)); this.clamp(); this.dirty = true; }
  clamp() { const b = this.g.world.bounds, hx = this.W / 2 / this.s, hz = this.H / 2 / this.s, cl = (v, a, c) => (a > c ? (a + c) / 2 : Math.max(a, Math.min(c, v))), m = 60 / this.s; this.s = Math.max(this.min, Math.min(MAX, this.s)); this.x = cl(this.x, b.x0 + hx - m, b.x1 - hx + m); this.z = cl(this.z, b.z0 + hz - m, b.z1 - hz + m); }
  pan(px, py) { this.x += px / this.s; this.z += py / this.s; this.clamp(); this.dirty = true; }
  zoom(f, px = this.W / 2, py = this.H / 2) { const s0 = this.s, s = Math.max(this.min, Math.min(MAX, s0 * f)); this.x += (px - this.W / 2) * (1 / s0 - 1 / s); this.z += (py - this.H / 2) * (1 / s0 - 1 / s); this.s = s; this.clamp(); this.dirty = true; }
  // Ghim ở đâu: mốc của địa danh nếu đứng được ở đó; mốc nằm trong tường, dưới nước thì lấy chỗ đứng khi đi nhanh. Không lấy thẳng chỗ đi nhanh: ở chợ Đồng Xuân nó nằm bên kia đường để nhìn trọn mặt tiền.
  cua(it) { const m = moc(it), nav = this.g.nav, q = { x: m[0], z: m[1] }; if (!it.s) return m; nav.collide(q, 0.35, false, 0); return Math.hypot(q.x - m[0], q.z - m[1]) < 0.05 && !(nav.isWater(m[0], m[1]) && !nav.deckAt(m[0], m[1], 0)) ? m : it.s; }
  home() { const p = this.g.player.pos; this.x = p.x; this.z = p.z; this.s = Math.max(this.s, 0.7); this.clamp(); this.dirty = true; }
  px(x, z) { return [(x - this.x) * this.s + this.W / 2, (z - this.z) * this.s + this.H / 2]; }

  // người quen và chỗ hay gặp: hệ thoại có sổ (sim.by.talk.book) thì theo sổ, chưa có thì theo chỗ chính mình từng gặp họ (ui/trail.js)
  people() {
    const { sim, trail } = this.g, B = sim.by.talk && sim.by.talk.book, out = []; if (B) { try { for (const r of B.call(sim.by.talk) || []) if (Number.isFinite(r.x + r.z) && (r.level ?? 1) >= 1) out.push({ pid: r.pid, x: r.x, z: r.z, h: r.h, name: r.name, note: r.note }); } catch (e) { console.warn('sổ người quen', e); } }
    if (!out.length) for (const [pid, q] of trail.haunt) if (sim.memory.level(pid) >= 1) out.push({ pid, x: q[0], z: q[1], h: q[3], name: bio(pid).name }); return out.slice(0, 40);
  }

  // ----- tìm -----
  build() {
    const { world: w, passport } = this.g, by = new Map(); for (const r of w.roads) { if (r.name < 0) continue; const q = by.get(r.name); if (!q || r.len > q.len) by.set(r.name, r); } this.idx = [];
    for (const it of passport.items) this.idx.push({ t: 'cho', it, x: it.x, z: it.z, keys: [plain(it.name.vi), plain(it.name.en || '')], w: 0.4 });
    for (const [i, r] of by) { const p = r.p, m = (p.length >> 2) << 1, name = w.names[i], k = plain(name); this.idx.push({ t: 'pho', n: i, name, x: p[m], z: p[m + 1], keys: [k, k.replace(/^(pho|duong|ngo|ngach) /, '')], w: r.kind <= K.tertiary ? 0.2 : /^(Phố|Đường)/.test(name) ? 0.1 : 0 }); }
  }
  find(text, n = 8) {
    const q = plain(text); if (!q) return []; if (!this.idx) this.build(); const p = this.g.player.pos, out = [], ppl = this.people().map((a) => ({ t: 'nguoi', a, x: a.x, z: a.z, keys: [plain(a.name)], w: 0.6 }));
    for (const L of [ppl, this.idx]) for (const e of L) { let s = 0; for (const k of e.keys) if (k) s = Math.max(s, match(q, k)); if (s) out.push([s + e.w - Math.hypot(e.x - p.x, e.z - p.z) * 0.0001, e]); } return out.sort((a, b) => b[0] - a[0]).slice(0, n).map((e) => e[1]);
  }
  list(text) {
    const L = $('map-list'), R = this.find(text), I = $('map-q'), has = !!plain(text); L.classList.toggle('hidden', !has); I.setAttribute('aria-expanded', has); L.replaceChildren(); if (!has) return; const p = this.g.player.pos;
    for (const e of R) { const b = document.createElement('button'), i = document.createElement('span'), t = document.createElement('span'), d = document.createElement('small'); b.setAttribute('role', 'option'); i.textContent = this.icon(e); i.setAttribute('aria-hidden', 'true'); t.textContent = this.title(e); d.textContent = dist(Math.hypot(e.x - p.x, e.z - p.z)); b.append(i, t, d); b.addEventListener('click', () => { I.value = ''; this.list(''); this.show(e); }); L.append(b); }
    if (!R.length) { const s = document.createElement('p'); s.className = 'muted small'; s.style.padding = '4px 10px'; s.textContent = T('m_none'); L.append(s); }
  }
  icon(e) { return e.t === 'cho' ? e.it.icon : e.t === 'nguoi' ? '🙂' : e.t === 'ghim' ? '📌' : '🛣️'; }
  title(e) { return e.t === 'cho' ? e.it.name[lang()] || e.it.name.vi : e.t === 'nguoi' ? e.a.name : e.t === 'ghim' ? T('m_pinned') : e.t === 'pho' ? e.name : e.name || T('m_here'); }
  // bay tới một kết quả và mở thẻ
  show(e) { this.x = e.x; this.z = e.z; this.s = Math.max(this.s, e.t === 'pho' ? 0.9 : 1.1); this.clamp(); this.sel = e; this.info(true); this.dirty = true; if (document.activeElement === document.body || $('map-list').contains(document.activeElement)) this.c.focus({ preventScroll: true }); }
  // chạm vào bản đồ: trúng dấu nào gần nhất thì chọn dấu ấy, không thì là một chỗ trên mặt đường
  pick(px, py, r) {
    let best = null, bd = r; for (const h of this.hits) { const d = Math.hypot(h[0] - px, h[1] - py); if (d < bd) { bd = d; best = h[2]; } } if (!best) { if (this.sel) { this.sel = null; this.info(); this.dirty = true; return; } const x = this.x + (px - this.W / 2) / this.s, z = this.z + (py - this.H / 2) / this.s, q = this.g.nav.nearestRoad(x, z, 60); best = { t: 'diem', x, z, name: q && q.r.name >= 0 ? this.g.world.names[q.r.name] : '' }; }
    this.sel = best; this.info(true); this.dirty = true;
  }
  info(focus = false) {
    const B = $('map-info'), e = this.sel; B.classList.toggle('hidden', !e); B.replaceChildren(); if (!e) return; const { player, passport, fares, story, trail } = this.g, p = player.pos, d = Math.hypot(e.x - p.x, e.z - p.z), el = (t, x) => { const q = document.createElement(t); q.textContent = x; return q; }, text = document.createElement('div'), row = document.createElement('div'), ok = e.t === 'cho' && passport.visited.has(e.it.id);
    const kind = e.t === 'cho' ? `${T('kind_' + e.it.kind)}${ok ? '' : ` · ${T('m_new')}`}` : e.t === 'nguoi' ? `${T('m_face')}, ${e.a.note || (e.a.h === undefined ? '' : T('m_haunt', { h: Math.round(e.a.h) }))}` : e.t === 'pho' ? T('m_street') : ''; text.append(el('b', `${this.icon(e)} ${this.title(e)}`), el('span', [kind, d > 15 ? `${dist(d)} ${T('toward')} ${compassWord(e.x - p.x, e.z - p.z)}` : ''].filter(Boolean).join(' · '))); row.className = 'row';
    if (ok) { const b = el('button', T('m_go')); b.className = 'primary small'; b.addEventListener('click', () => this.go(e.it)); if (fares.state === 'ride' || story.ride) { b.disabled = true; b.style.opacity = 0.45; text.append(el('span', ` · ${T('m_busy')}`)); } row.append(b); }
    const [gx, gz] = e.t === 'cho' ? this.cua(e.it) : [e.x, e.z], same = trail.pin && Math.hypot(trail.pin.x - gx, trail.pin.z - gz) < 1, b = el('button', T(same ? 'm_unpin' : 'm_pin')); b.className = 'ghost small'; b.addEventListener('click', () => { trail.pin = same ? null : { x: Math.round(gx), z: Math.round(gz), name: e.t === 'cho' ? { ...e.it.name } : { vi: this.title(e), en: this.title(e) }, ...(e.t === 'cho' && !ok ? { id: e.it.id } : {}) }; if (!same && e.t !== 'cho') { e.x = trail.pin.x; e.z = trail.pin.z; } this.info(true); this.dirty = true; }); row.append(b); B.append(text, row);
    if (focus && this.g.input.device !== 'touch') { const f = row.querySelector('button:not([disabled])'); if (f) f.focus({ preventScroll: true }); }
  }
  // xe ôm chở tới: đứng ở chỗ thoáng cạnh địa danh đã tính sẵn và kiểm tra bằng va chạm thật (tools/build_places.mjs, reach_check.mjs), quay mặt về phía nó
  go(it) { const { fares, story, hud, warp } = this.g; if (fares.state === 'ride' || story.ride) return; const [tx, tz] = it.s || [it.x, it.z], far = Math.hypot(it.x - tx, it.z - tz) > 1.5; hud.close(); warp(tx, tz, far ? Math.atan2(it.x - tx, it.z - tz) : undefined); hud.toast(`${T('xeom')} ${it.name[lang()] || it.name.vi}`, 3, '', '🛵'); }
  // tay cầm: cần phải kéo, hai cò phóng
  drive(dt, sx, sy, z) { if (sx || sy) { this.pan(sx * dt * 900, sy * dt * 900); this.cross = true; } if (z) { this.zoom(Math.exp(z * dt * 2.2)); this.cross = true; } }
  nav(a) { // up, down, left, right, ok khi vòng sáng đang ở trên bản đồ
    if (document.activeElement !== this.c) return false; const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a]; if (d) this.pan(d[0] * 60, d[1] * 60); else if (a === 'ok') this.pick(this.W / 2, this.H / 2, 34); else return false; this.cross = true; this.dirty = true; return true;
  }
  legend() { const L = $('map-legend'); if (this.lg === lang()) return; this.lg = lang(); const S = { landmark: '<circle cx="10" cy="10" r="7"/>', food: '<rect x="3.5" y="3.5" width="13" height="13" rx="3"/>', culture: '<path d="M10 1.5 18.5 10 10 18.5 1.5 10z"/>' }; L.replaceChildren(...[['landmark', T('kind_landmark')], ['food', T('kind_food')], ['culture', T('kind_culture')], ['nguoi', T('m_face')], ['duong', T('m_trail')]].map(([k, t]) => { const d = document.createElement('div'); d.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke-width="3" stroke="${COL[k] || (k === 'nguoi' ? '#8ee08a' : '#ffd23a')}">${S[k] || (k === 'nguoi' ? '<circle cx="10" cy="6.5" r="3.5"/><path d="M3 18c0-9 14-9 14 0"/>' : '<path stroke-dasharray="4 3" d="M2 16C7 4 12 17 18 4"/>')}</svg>`; d.append(t); return d; })); }

  // ----- vẽ -----
  tick() { if (this.open_ && this.dirty) this.draw(); }
  draw() {
    this.dirty = false; const { world: w, minimap: M, passport, fares, player, trail } = this.g, g = this.q, { W, H, s } = this, b = w.bounds, X0 = this.x - W / 2 / s, X1 = this.x + W / 2 / s, Z0 = this.z - H / 2 / s, Z1 = this.z + H / 2 / s, big = Math.min(1, W / 700) * 0.25 + 0.75; this.hits.length = 0; this.boxes.length = 0;
    g.setTransform(this.k, 0, 0, this.k, 0, 0); g.fillStyle = MAP_COLORS.bg; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-this.x, -this.z); g.lineCap = g.lineJoin = 'round';
    if (M.bitmap) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(M.bitmap, b.x0, b.z0, M.bitmap.width / M.ppm, M.bitmap.height / M.ppm); }
    const line = (p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }, seen = [], hot = this.sel && this.sel.t === 'pho' ? this.sel.n : -1;
    for (const r of w.roads) { const q = r.bb; if (q[0] > X1 || q[2] < X0 || q[1] > Z1 || q[3] < Z0) continue; seen.push(r); }
    if (s > 0.62) for (let pass = 0; pass < 2; pass++) for (const r of seen) { const major = r.kind <= K.secondary; if (r.kind > K.pedestrian || (pass === 1) !== major) continue; g.strokeStyle = major ? '#a2acba' : r.kind === K.pedestrian ? '#5d6a72' : '#69727f'; g.lineWidth = Math.max(r.w, major ? 7 : 3); line(r.p); }
    if (hot >= 0) { g.strokeStyle = 'rgba(255,210,58,.85)'; for (const r of w.roads) if (r.name === hot) { g.lineWidth = Math.max(r.w, 5 / s); line(r.p); } }
    this.path(g, trail.p, s); g.restore(); const R = 12 * big; for (const it of passport.items) { const [x, y] = this.px(it.x, it.z); if (x > -30 && y > -30 && x < W + 30 && y < H + 30) this.boxes.push([x - R - 2, y - R - 2, x + R + 2, y + R + 2]); } // dấu địa danh giữ chỗ trước, tên phố né ra
    this.names(g, seen, w, s, X0, X1, Z0, Z1);
    // người quen
    g.textAlign = 'center'; g.textBaseline = 'middle'; const lab = (text, x, y, col = '#fff', bold = 600) => { g.font = `${bold} ${12.5 * this.fs()}px ${FONT}`; const tw = g.measureText(text).width; if (!this.free(x - tw / 2 - 3, y - 8, x + tw / 2 + 3, y + 8)) return; g.lineWidth = 3.5; g.strokeStyle = 'rgba(14,17,24,.9)'; g.lineJoin = 'round'; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); };
    if (s > 0.12) for (const a of this.people()) { const [x, y] = this.px(a.x, a.z); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue; g.beginPath(); g.arc(x, y - 5, 4.6, 0, 7); g.moveTo(x - 8, y + 9); g.bezierCurveTo(x - 8, y - 3, x + 8, y - 3, x + 8, y + 9); g.closePath(); g.lineWidth = 3; g.strokeStyle = '#16301a'; g.stroke(); g.fillStyle = '#8ee08a'; g.fill(); this.hits.push([x, y, { t: 'nguoi', a, x: a.x, z: a.z }]); if (s > 0.5) lab(a.name, x, y + 19, '#c9f2c6'); }
    // địa danh
    for (const it of passport.items) {
      const [x, y] = this.px(it.x, it.z); if (x < -30 || y < -30 || x > W + 30 || y > H + 30) continue; const ok = passport.visited.has(it.id), on = this.sel && this.sel.it === it; shape(g, it.kind, x, y, R + (on ? 3 : 0)); g.fillStyle = ok ? '#f7f1e3' : 'rgba(24,29,40,.92)'; g.fill(); g.lineWidth = on ? 5 : 3; g.strokeStyle = COL[it.kind]; g.stroke();
      if (on) { shape(g, it.kind, x, y, R + 7); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); } g.font = ok ? `${Math.round(15 * big)}px sans-serif` : `800 ${Math.round(14 * big)}px ${FONT}`; g.fillStyle = ok ? '#1d2330' : '#fff'; g.fillText(ok ? it.icon : '?', x, y + 1); this.hits.push([x, y, { t: 'cho', it, x: it.x, z: it.z }]); }
    if (s > 0.36) for (const it of passport.items) if (passport.visited.has(it.id) || (this.sel && this.sel.it === it)) { const [x, y] = this.px(it.x, it.z); if (x > 0 && y > 0 && x < W && y < H) lab(it.name[lang()] || it.name.vi, x, y + R + 11); }
    const dot = (x, z, col, r, txt) => { const [a, c] = this.px(x, z); g.beginPath(); g.arc(a, c, r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); if (txt) { g.font = `${r * 1.25}px sans-serif`; g.fillText(txt, a, c + 1); } };
    if (fares.state === 'offer') dot(fares.cust.x, fares.cust.z, '#ffd23a', 11, '🙋'); if (fares.state === 'ride') dot(fares.dest.x, fares.dest.z, '#3ae07a', 12, '🏁'); for (const q of this.g.story.pins()) dot(q.x, q.z, '#fff', 12, q.icon);
    const P = trail.pin; if (P) { const [x, y] = this.px(P.x, P.z); g.font = '26px sans-serif'; g.fillText('📌', x + 5, y - 11); this.hits.push([x, y - 9, { t: 'ghim', x: P.x, z: P.z }]); } if (this.sel && this.sel.t !== 'cho') { const [x, y] = this.px(this.sel.x, this.sel.z); g.beginPath(); g.arc(x, y, 9, 0, 7); g.lineWidth = 5; g.strokeStyle = '#1d2330'; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); }
    { const [x, y] = this.px(player.pos.x, player.pos.z); g.beginPath(); g.arc(x, y, 19, 0, 7); g.fillStyle = 'rgba(255,210,58,.25)'; g.fill(); g.save(); g.translate(x, y); g.rotate(Math.PI - player.yaw); g.fillStyle = '#ffd23a'; g.strokeStyle = '#1d2330'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -14); g.lineTo(9.5, 10); g.lineTo(0, 5); g.lineTo(-9.5, 10); g.closePath(); g.stroke(); g.fill(); g.restore(); }
    if (this.cross) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(W / 2 + a * 7, H / 2 + c * 7); g.lineTo(W / 2 + a * 17, H / 2 + c * 17); } g.stroke(); }
    // thước: đoạn tròn số dài chừng 90 điểm ảnh; bắc luôn ở trên. Đặt góc trái dưới, nhường thẻ thông tin
    if (!this.sel) { const m = [2000, 1000, 500, 200, 100, 50, 20].find((v) => v * s < 120) || 20; g.lineWidth = 2; g.strokeStyle = g.fillStyle = '#fff'; g.beginPath(); g.moveTo(14, H - 20); g.lineTo(14, H - 14); g.lineTo(14 + m * s, H - 14); g.lineTo(14 + m * s, H - 20); g.stroke(); g.textAlign = 'left'; g.font = `600 ${12 * this.fs()}px ${FONT}`; g.lineWidth = 3; g.strokeStyle = 'rgba(14,17,24,.8)'; const t = dist(m); g.strokeText(t, 18, H - 27); g.fillText(t, 18, H - 27); }
  }
  fs() { return [1, 1.17, 1.36][this.g.hud.prefs.get('size')] || 1; }
  free(a, b, c, d) { for (const q of this.boxes) if (a < q[2] && c > q[0] && b < q[3] && d > q[1]) return false; this.boxes.push([a, b, c, d]); return true; }
  // đường đã đi: đoạn mới sáng, đoạn cũ nhạt dần
  path(g, p, s) { const n = p.length / 3; if (n < 2) return; g.setLineDash([7 / s, 5 / s]); g.lineWidth = Math.max(2.2 / s, 1.2); const B = 5; for (let b = 0; b < B; b++) { const i0 = Math.floor((n * b) / B), i1 = Math.floor((n * (b + 1)) / B); g.strokeStyle = `rgba(255,210,58,${0.3 + 0.6 * ((b + 1) / B)})`; g.beginPath(); for (let i = Math.max(0, i0 - 1); i < i1; i++) { const k = i * 3; if (p[k + 2] || i === Math.max(0, i0 - 1)) g.moveTo(p[k], p[k + 1]); else g.lineTo(p[k], p[k + 1]); } g.stroke(); } g.setLineDash([]); }
  // tên phố: mỗi tên một lần, đặt ở khúc gần giữa màn hình nhất, nằm dọc theo đường, không đè nhau
  names(g, seen, w, s, X0, X1, Z0, Z1) {
    if (s < 0.3) return; const top = s > 1.5 ? K.path : s > 0.8 ? K.service : s > 0.5 ? K.residential : K.secondary, by = new Map(), m = 26 / s; for (const r of seen) { if (r.name < 0 || r.kind > top) continue; let q = by.get(r.name); if (!q) by.set(r.name, (q = { len: 0, d: 1e9, kind: 9, x: 0, z: 0, a: 0 })); q.len += r.len; q.kind = Math.min(q.kind, r.kind); const p = r.p; for (let i = 0; i + 3 < p.length; i += 2) { const x = (p[i] + p[i + 2]) / 2, z = (p[i + 1] + p[i + 3]) / 2; if (x < X0 + m || x > X1 - m || z < Z0 + m || z > Z1 - m) continue; const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), d = Math.hypot(x - this.x, z - this.z) - Math.min(60, l) * 2; if (d < q.d) { q.d = d; q.x = x; q.z = z; q.a = Math.atan2(p[i + 3] - p[i + 1], p[i + 2] - p[i]); } } }
    g.textAlign = 'center'; g.textBaseline = 'middle'; let n = 0; for (const [i, q] of [...by].sort((a, b) => a[1].kind - b[1].kind || b[1].len - a[1].len)) { if (q.d > 1e8 || n > 70) continue; const t = w.names[i].replace(/^(Phố|Đường) /, ''), fz = (q.kind <= K.secondary ? 13.5 : 12) * this.fs(); g.font = `600 ${fz}px ${FONT}`; const tw = g.measureText(t).width; if (q.len * s < tw * 0.7) continue; let a = q.a; if (a > Math.PI / 2) a -= Math.PI; else if (a < -Math.PI / 2) a += Math.PI; const [x, y] = this.px(q.x, q.z), hx = (Math.abs(Math.cos(a)) * tw + Math.abs(Math.sin(a)) * fz) / 2 + 2, hy = (Math.abs(Math.sin(a)) * tw + Math.abs(Math.cos(a)) * fz) / 2 + 2; if (!this.free(x - hx, y - hy, x + hx, y + hy)) continue; n++; g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,24,32,.85)'; g.strokeText(t, 0, 0); g.fillStyle = q.kind <= K.secondary ? '#fff' : '#d5dbe4'; g.fillText(t, 0, 0); g.restore(); }
  }
}
