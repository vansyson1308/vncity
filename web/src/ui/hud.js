// Giao diện trong game (DOM): hộ chiếu, la bàn ba gợi ý, thẻ địa danh không chặn màn hình, lời ông Thắng,
// đồng hồ cuốc xe, hộp thoại bản đồ, cài đặt. Mọi thông tin phụ nằm sau một nút bấm; thế giới là chính.
import { T, lang, setLang, money, dist, count, retranslate, relabel, setKeyNames } from './i18n.js';
import { Keys } from './keys.js';
import { Prefs } from './prefs.js';
import { moc } from '../game/moc.js';

const $ = (id) => document.getElementById(id);
const DIRS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
export const compassWord = (dx, dz) => T('dir_' + DIRS[((Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) % 8) + 8) % 8]);

export class Hud {
  constructor(input) {
    this.input = input; this.modal = null; this.toastT = 0; this.cardT = 0; this.cardItem = null; this.queue = []; this.onClose = null; this.prefs = new Prefs(new URLSearchParams(location.search).has('fresh')); this.keys = new Keys(input); setKeyNames((a) => this.keys.name(a));
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => this.close()));
    document.querySelectorAll('.modal').forEach((m) => m.addEventListener('pointerdown', (e) => { if (e.target === m) this.close(); }));
    $('c-close').addEventListener('click', () => this.hideCard());
    $('card').addEventListener('click', (e) => { if (e.target.id !== 'c-close') this.toggleCard(); });
    // bấm xuống là ăn ngay (không đợi nhấc tay); chuột không để lại tiêu điểm trên nút, còn Enter và trình đọc màn hình thì đi đường click
    const tb = (id, name, hold = false) => { const b = $(id), up = () => { b.classList.remove('dang'); input.held.delete(name); }; b.addEventListener('mousedown', (e) => e.preventDefault()); b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('dang'); input.buzz(0.1, 10); if (hold) { input.held.add(name); try { b.setPointerCapture(e.pointerId); } catch { /* */ } } input.press(name); }); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) b.addEventListener(ev, up); b.addEventListener('click', (e) => { if (e.detail === 0) input.press(name); }); };
    tb('t-horn', 'horn'); tb('t-use', 'interact', true); tb('t-bike', 'mount'); tb('t-brake', 'brake', true); tb('minimap', 'map');
    $('t-run').addEventListener('pointerdown', (e) => { e.preventDefault(); input.buzz(0.15, 14); input.toggleRun(); }); input.onRun = (on) => { $('t-run').classList.toggle('on', on); $('t-run').setAttribute('aria-pressed', on); };
    tb('b-map', 'map'); tb('b-photo', 'photo'); tb('b-time', 'time'); tb('b-book', 'book'); tb('ph-shoot', 'interact'); tb('ph-close', 'back'); $('ph-in').addEventListener('click', () => { input.zoom -= 2; }); $('ph-out').addEventListener('click', () => { input.zoom += 2; }); $('b-set').addEventListener('click', () => input.press('settings'));
    this.up = { wallet: 14, clock: 14, compass: 60, street: 8, bar: 20, map: 20 }; this.dim = {}; this.setupSettings(); const again = () => this.arrange(); addEventListener('resize', again); input.onDevice = () => this.setDevice(); this.prefs.on(() => { this.applyPrefs(); this.arrange(); }); this.applyPrefs(); this.setDevice();
  }
  get touch() { return this.input.touch; }
  get dangDoc() { return this.cardOpen && $('card').classList.contains('open'); }
  get cardOpen() { return !!this.cardItem && !$('card').classList.contains('hidden'); }
  applyPrefs() { const I = this.input, P = this.prefs; I.lefty = !!P.get('lefty'); I.sens = P.get('sens'); I.vibe = !!P.get('vibe'); I.press1 = !P.get('hold'); I.padIn.invert = !!P.get('invert'); if (!I.press1 && I.runToggle) I.toggleRun(false); relabel(); this.help(); this._prompt = null; }
  // đổi thiết bị: chữ trên nút, nút cảm ứng, bảng phím đều theo. Đang chơi dở thì không báo gì ồn ào
  setDevice() { const d = this.input.device, H = document.documentElement.classList; H.toggle('may-phim', d === 'key'); H.toggle('may-cham', d === 'touch'); H.toggle('may-tay', d === 'pad'); $('touchbtns').classList.toggle('hidden', d !== 'touch'); this._prompt = null; relabel(); this.help(); this.arrange(); this.wake('bar', 6); if (this.cardItem) $('c-hint').textContent = T(d === 'touch' ? 'readTouch' : 'read'); }
  help() { const d = this.input.device; $('keys-desktop').classList.toggle('hidden', d === 'touch'); $('keys-touch').classList.toggle('hidden', d !== 'touch'); this.keys.fill($(d === 'touch' ? 'keys-touch' : 'keys-desktop'), d); this.keys.fill($('phim-bang'), d); $('phim-ten').textContent = T(d === 'pad' ? 'pad_on' : d === 'touch' ? 'pad_touch' : 'pad_none'); $('map-q').placeholder = T('m_find'); $('map-q').setAttribute('aria-label', T('m_find')); }
  // màn hẹp hoặc màn chạm: những ô thoáng qua (ví, đồng hồ, cuốc xe, tên phố) dọn vào cột giữa để không đè nhau
  arrange() { const W = innerWidth, t = this.touch, A = $('lane-a'), L = $('topleft'), H = $('hud'), put = (id, box, before = null) => { const e = $(id); if (e.parentNode !== box) box.insertBefore(e, before); }; if (W <= 640) { put('clock', A, A.firstChild); put('wallet', A, A.firstChild); } else { put('wallet', L); put('clock', L); } put('fare', W <= 1000 || t ? A : H, W <= 1000 || t ? null : $('card')); put('street', t ? A : H, t ? $('compass').nextSibling : $('speedo')); }
  // ----- càng quen càng lùi: mỗi ô có số giây còn được hiện; hết giờ thì mờ đi, có chuyện liên quan thì hiện lại -----
  wake(id, s = 5) { if (!((this.up[id] || 0) > s)) this.up[id] = s; }
  peek() { for (const k in this.up) this.wake(k, 7); }
  rest(dt) {
    const all = !this.prefs.get('rest'), free = this.input.device === 'key' && !this.input.locked, set = (k, id, cls) => { const off = !all && this.up[k] <= 0; if (this.dim[id] !== off) { this.dim[id] = off; $(id).classList.toggle(cls, off); } }; for (const k in this.up) if (this.up[k] > 0) this.up[k] -= dt; if (free) this.wake('bar', 2);
    set('wallet', 'wallet', 'nghi'); set('clock', 'clock', 'nghi'); set('compass', 'compass', 'nghi'); set('street', 'street', 'nghi'); set('bar', 'topright', 'mo'); set('bar', 'b-book', 'mo'); set('bar', 'b-env', 'mo'); set('map', 'minimap', 'mo');
  }
  small() { return innerWidth <= 640 || innerHeight <= 520 || innerHeight > innerWidth; } // màn dọc: Minh đứng ở phần ba dưới, thẻ phải lên trên, nên cũng mỗi lúc một chuyện
  show() { $('hud').classList.remove('hidden'); this.arrange(); }
  open(id) { const re = this.modal === id; if (!re) this.close(); $(id).classList.remove('hidden'); this.modal = id; this.input.enabled = false; this.input.release(); if (!re) { const x = $(id).querySelector('[data-close]'); if (x && !this.touch) x.focus({ preventScroll: true }); } if (document.pointerLockElement) document.exitPointerLock(); }
  close() { if (!this.modal) return false; $(this.modal).classList.add('hidden'); const m = this.modal; this.modal = null; this.input.enabled = true; if (document.activeElement) document.activeElement.blur(); $('game').focus({ preventScroll: true }); this.onClose && this.onClose(m); return true; }

  // ----- Cài đặt: năm ngăn; phần của riêng giao diện tự lo ở đây, phần còn lại main.js nghe -----
  setupSettings() {
    const tabs = [...document.querySelectorAll('#s-tabs [role="tab"]')], show = (t) => { for (const b of tabs) { const on = b === t; b.setAttribute('aria-selected', on); $(b.getAttribute('aria-controls')).classList.toggle('hidden', !on); } $('settings').firstElementChild.scrollTop = 0; }; for (const t of tabs) t.addEventListener('click', () => show(t));
    const P = this.prefs, seg = (id, f) => document.querySelectorAll(`#${id} button`).forEach((b) => b.addEventListener('click', () => { f(b.dataset.v); this.markPrefs(); }));
    seg('s-size', (v) => P.set('size', +v)); seg('s-contrast', (v) => P.set('contrast', +v)); seg('s-caps', (v) => P.set('caps', v === 'auto' ? 'auto' : v)); seg('s-hold', (v) => P.set('hold', +v)); seg('s-lefty', (v) => P.set('lefty', +v)); seg('s-vibe', (v) => { P.set('vibe', +v); this.input.buzz(0.4, 60); }); seg('s-sens', (v) => P.set('sens', +v)); seg('s-invert', (v) => P.set('invert', +v)); seg('s-hud', (v) => P.set('rest', v === '2' ? 1 : v === '0' ? 0 : P.get('rest')));
    seg('s-full', (v) => { const d = document; try { const p = v === '1' ? d.documentElement.requestFullscreen({ navigationUI: 'hide' }) : d.fullscreenElement && d.exitFullscreen(); if (p && p.catch) p.catch(() => {}); } catch { /* */ } }); if (!document.fullscreenEnabled) $('row-full').classList.add('hidden'); // điện thoại không cho trang web chiếm màn hình thì giấu hẳn hàng này
    document.addEventListener('fullscreenchange', () => { this.input.release(); this.arrange(); this.markPrefs(); }); $('s-time').addEventListener('click', () => { this.close(); this.input.press('time'); });
  }
  mark(id, attr, val) { document.querySelectorAll(`#${id} button`).forEach((b) => { const on = b.dataset[attr] === String(val); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  markPrefs() { const P = this.prefs; for (const [id, k] of [['s-size', 'size'], ['s-contrast', 'contrast'], ['s-caps', 'caps'], ['s-hold', 'hold'], ['s-lefty', 'lefty'], ['s-vibe', 'vibe'], ['s-sens', 'sens'], ['s-invert', 'invert']]) this.mark(id, 'v', P.get(k)); this.mark('s-full', 'v', document.fullscreenElement ? 1 : 0); this.mark('s-hud', 'v', this.pure ? 1 : P.get('rest') ? 2 : 0); }

  setCounts(v, t, m) { const key = `${v}/${t} ${money(m)}`; if (key === this._counts) return; if (this._v !== undefined) { if (v !== this._v) this.wake('bar', 6); if (m !== this._m) this.wake('wallet', 7); } this._counts = key; this._v = v; this._m = m; $('count').textContent = `${v}/${t}`; $('money').textContent = money(m); }
  setClock(h, d) { const hh = Math.floor(h), mm = Math.floor((h - hh) * 60), was = this._h; this._h = h; if (was !== undefined && Math.min(Math.abs(h - was), 24 - Math.abs(h - was)) > 0.3) this.wake('clock', 8); else if (was !== undefined && Math.floor(was) !== hh) this.wake('clock', 4); // vừa nhảy giờ, hoặc vừa sang giờ mới
    $('clock-time').textContent = `${T('dow')[d]} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; $('clock-icon').textContent = h < 5.5 || h >= 19 ? '🌙' : h < 8 ? '🌅' : h < 16.5 ? '☀️' : '🌇'; }
  setStreet(name) { if (name !== this._street) { this._street = name; $('street').textContent = name || ''; if (name) this.wake('street', 7); } }
  setSpeed(kmh) { $('speedo').classList.toggle('hidden', kmh === null); if (kmh !== null) $('kmh').textContent = Math.round(kmh); }

  // la bàn: tối đa ba gợi ý, mũi tên chỉ hướng so với hướng nhìn
  setCompass(sugs, px, pz, camYaw) {
    const el = $('compass'), L = lang();
    while (el.children.length < sugs.length) { const d = document.createElement('div'); d.className = 'pick'; d.innerHTML = '<span class="ic"></span><span class="nm"></span><b></b><span class="arr">➤</span>'; el.appendChild(d); }
    for (let i = 0; i < el.children.length; i++) {
      const c = el.children[i], sg = sugs[i]; if (c._co !== !!sg) { c._co = !!sg; c.style.display = sg ? '' : 'none'; } if (!sg) continue;
      if (c._dau !== (i === 0)) { c._dau = i === 0; c.classList.toggle('first', c._dau); }
      const re = sg.re || null, hinh = re ? { trai: '↰', phai: '↱', thang: '↑' }[re.goc] : sg.icon, ic = c.children[0], nm = c.children[1]; if (ic.textContent !== hinh) ic.textContent = hinh; if (c._re !== !!re) { c._re = !!re; c.classList.toggle('re', c._re); } /* sắp tới ngã rẽ hay sang phố khác thì ô ghim nói chỗ ấy: ↰ Hàng Bạc 40 m; ngã rẽ không tên thì ↰ Rẽ trái 40 m */ const name = re ? re.ten || T(re.goc === 'trai' ? 're_trai' : 're_phai') : sg.name[L] || sg.name.vi; if (nm.textContent !== name) nm.textContent = name;
      const xa = dist(re ? re.d : sg.con ?? sg.d); if (c._xa !== xa) { c._xa = xa; c.children[2].textContent = xa; }
      // góc so với hướng nhìn: 0 là thẳng phía trước
      const [tx, tz] = sg.toi || [sg.x, sg.z], a = Math.atan2(tx - px, tz - pz) - (camYaw + Math.PI);
      if (!(Math.abs(a - c._goc) < 0.02)) { c._goc = a; c.children[3].style.transform = `rotate(${-a - Math.PI / 2}rad)`; } // chỉ đụng tới trang khi có gì đổi
    }
  }

  showCard(it, next, tu = it) { // tu: chỗ đang đứng, để câu “Gần đây” chỉ đúng hướng từ mình
    const L = lang(); this.cardItem = it;
    $('c-kind').textContent = `${it.icon} ${T('kind_' + it.kind)} · ${T('page_' + it.page)}`; $('c-name').textContent = it.name[L] || it.name.vi; $('c-desc').textContent = it.desc?.[L] || it.desc?.vi || '';
    $('c-extra').textContent = [it.year ? `${T('built')} ${it.year}` : '', it.street || ''].filter(Boolean).join(' · ');
    $('c-next').textContent = next ? `${T('nearby')} ${next.it.icon} ${next.it.name[L] || next.it.name.vi}, ${dist(next.d)} ${T('toward')} ${compassWord(moc(next.it)[0] - tu.x, moc(next.it)[1] - tu.z)}` : '';
    $('stampmark').textContent = T('stamped'); $('c-hint').textContent = this.touch ? T('readTouch') : T('read');
$('c-name').dataset.icon = it.icon;
    const c = $('card'); c.classList.remove('open', 'hidden'); c.classList.add('gon'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; $('stampmark').style.animation = 'none'; void $('stampmark').offsetWidth; $('stampmark').style.animation = '';
    this.cardT = 9;
  }
  // Vừa nhận dấu thì thẻ chỉ là một dải mỏng: tên và con dấu, không che Minh, không che công trình vừa tới. Bấm (hoặc chạm) mới mở ra đọc; đang đọc mà đi tiếp thì thu lại.
  toggleCard() { if (!this.cardOpen) return false; this.mo(!$('card').classList.contains('open')); return true; }
  mo(on) { const c = $('card').classList; c.toggle('open', on); c.toggle('gon', !on); this.cardT = on ? 30 : 6; this.diT = 0; }
  hideCard() { $('card').classList.add('hidden'); this.cardT = 0; }

  // lời nhắn ngắn, không chặn màn hình; who: tên người nói (mặc định ông Thắng)
  // now: thông báo thay ngay cho cái đang hiện và xoá hàng chờ (đổi buổi trong ngày: chỉ thông báo mới nhất còn đúng)
  toast(text, secs = 5, who = T('guide'), face = '🧓', now = false) {
    if (now) this.queue.length = 0;
    else if (this.toastT > 0.4 && this._toastText !== text) { if (this.queue.length < 3) this.queue.push([text, secs, who, face]); return; }
    this._toastWho = who;
    this._toastText = text; $('toast-who').textContent = who ? who + ':' : ''; $('toast-text').textContent = text; $('toast-face').textContent = face;
    $('toast-face').style.display = face ? '' : 'none'; const t = $('toast'); t.classList.remove('hidden'); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; this.toastT = secs;
  }
  bubble(text) { const b = $('bubble'); b.textContent = text; b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; clearTimeout(this._bt); this._bt = setTimeout(() => b.classList.add('hidden'), 900); }
  // lời nhắc trơn, không gắn với việc nào ("bước đi để đứng dậy"); key là tên việc để tra tên nút
  prompt(key, text) { this.label(key && text ? { key, text } : null); }
  // nhãn một việc: full là hiện chữ (quen tay rồi thì chỉ còn nút), other là việc kế bên, k là vòng giữ nút 0..1
  deed(o, text, full, other, k) { this.label({ key: 'interact', text, full, other, ring: !!o.hold }); if (o.hold) { const r = this._ring; if (r && Math.abs((this._k || 0) - k) > 0.004) { this._k = k; r.style.setProperty('--k', k.toFixed(3)); } } }
  // tay đang giữ một thứ (đầu tấm vải): không có nhãn che cảnh, nhưng nút ✋ phải còn đó để chạm mà buông
  giuTay(on) { if (this.dangGiu === on) return; this.dangGiu = on; if (!this._prompt) $('t-use').classList.toggle('an', !on); }
  label(v) {
    const P = $('prompt'); if (!v) { if (this._prompt) { P.classList.add('hidden'); this._prompt = null; $('t-use').classList.toggle('an', !this.dangGiu); } return; }
    const full = v.full !== false, sig = `${v.key}|${v.text}|${full}|${v.other || ''}`; if (this._prompt === sig) return; const was = this._prompt; this._prompt = sig;
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, a = el('div', 'viec'), key = this.keys.put(el('span', `phim${v.ring ? ' vong' : ''}`), this.keys.name(v.key)); key.setAttribute('aria-hidden', 'true'); a.append(key, el('span', 'chu', v.text)); this._ring = v.ring ? key : null; this._k = 0; P.replaceChildren(a);
    if (v.other) { const b = el('div', 'kia'), q = this.keys.put(el('span', 'phim'), this.keys.name('alt')); q.setAttribute('aria-hidden', 'true'); b.append(q, el('span', '', v.other)); P.append(b); }
    P.setAttribute('aria-label', v.text); P.classList.toggle('gon', !full); P.classList.remove('hidden'); if (!was) { P.style.animation = 'none'; void P.offsetWidth; P.style.animation = ''; } $('t-use').classList.toggle('an', v.key !== 'interact');
  }
  fare(f, name) {
    const el = $('fare'); if (!f || f.state !== 'ride') { el.classList.add('hidden'); return; }
    el.classList.remove('hidden'); const L = lang();
    $('fare-face').textContent = f.cust ? f.cust.face : '🙋'; $('fare-name').textContent = name; $('fare-dest').textContent = `${T('fare_to')} ${f.dest.place.name[L] || f.dest.place.name.vi}`;
    $('fare-dist').textContent = dist(f.left || 0); $('fare-money').textContent = money(f.fareNow()); $('fare-comfort').style.width = `${Math.round(f.comfort * 100)}%`; $('fare-comfort').parentNode.setAttribute('aria-valuenow', Math.round(f.comfort * 100));
  }
  // Đổi ngôn ngữ: dịch lại ngay mọi chữ đang hiển thị (lời nhắn, hàng chờ, lời nhắc phím, thẻ địa danh).
  relang(from) {
    if (this.toastT > 0) { this._toastText = retranslate(this._toastText, from); this._toastWho = retranslate(this._toastWho, from); $('toast-text').textContent = this._toastText; $('toast-who').textContent = this._toastWho ? this._toastWho + ':' : ''; }
    for (const q of this.queue) { q[0] = retranslate(q[0], from); q[2] = retranslate(q[2], from); }
    this._prompt = null; this._street = null; this._counts = null; this.help();
    if (this.cardItem && !$('card').classList.contains('hidden')) { const it = this.cardItem, L = lang(); $('c-kind').textContent = `${it.icon} ${T('kind_' + it.kind)} · ${T('page_' + it.page)}`; $('c-name').textContent = it.name[L] || it.name.vi; $('c-desc').textContent = it.desc?.[L] || it.desc?.vi || ''; $('c-extra').textContent = [it.year ? `${T('built')} ${it.year}` : '', it.street || ''].filter(Boolean).join(' · '); $('c-next').textContent = ''; $('stampmark').textContent = T('stamped'); $('c-hint').textContent = this.touch ? T('readTouch') : T('read'); }
    const b = $('bubble'); if (!b.classList.contains('hidden')) b.textContent = retranslate(b.textContent, from);
  }
  flash() { const f = $('flash'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); }
  update(dt) {
    this.rest(dt); const m = this.input.mode(); if (m !== this._mode) { this._mode = m; $('touchbtns').classList.toggle('xe', m === 'bike'); this.arrange(); this.wake('map', 12); this.wake('compass', 12); }
    // màn nhỏ chỉ đủ chỗ cho một chuyện: thẻ địa danh đang mở thì lời nhắn đợi, có lời nhắn hoặc có khách thì ví, giờ, tên phố nhường chỗ
    const card = this.cardOpen, doc = card && this.dangDoc, st = `${card}${doc}${this.toastT > 0}${!$('fare').classList.contains('hidden')}`; if (st !== this._st) { this._st = st; const c = $('hud').classList; c.toggle('co-the', card); c.toggle('co-doc', doc); c.toggle('co-loi', this.toastT > 0); c.toggle('co-khach', !$('fare').classList.contains('hidden')); }
    // đang nói chuyện, đang gọi món thì đồng hồ của lời nhắn đứng lại
    if (this.toastT > 0 && !doc && !(card && this.small()) && !$('hud').classList.contains('chatting') && !document.body.classList.contains('quan')) { this.toastT -= dt; if (this.toastT <= 0) { $('toast').classList.add('hidden'); const n = this.queue.shift(); if (n) this.toast(...n); } }
    if (this.cardT > 0) { this.cardT -= dt; if (this.cardT <= 0) this.hideCard(); }
    if (card) { const c = $('card').classList; this.diT = this.di ? (this.diT || 0) + dt : 0; if (this.diT > 1 && c.contains('open')) this.mo(false); const nhuong = !!this._prompt; if (c.contains('nhuong') !== nhuong) c.toggle('nhuong', nhuong); } // nhuong: đang có việc mời bấm nút (nói chuyện, đón khách) thì nút là của việc ấy, thẻ thôi nhắc
  }

  openBook(passport) {
    const L = lang(), el = $('pages'); el.innerHTML = '';
    const r = passport.rides, rk = r >= 25 ? 3 : r >= 10 ? 2 : r >= 3 ? 1 : 0;
    $('rank').innerHTML = ''; $('rank').append(`${T('rank')}: `); const b = document.createElement('b'); b.textContent = T('rank' + rk); $('rank').append(b, ` · ${count(r, 'rides')} · ${money(passport.money)}`);
    for (const pg of passport.pages) {
      const items = passport.pageOf(pg), done = items.filter((i) => passport.visited.has(i.id)).length;
      const d = document.createElement('div'); d.className = 'page'; const h = document.createElement('h3'); h.textContent = T('page_' + pg); const sp = document.createElement('span'); sp.textContent = `${done}/${items.length}`; h.appendChild(sp); d.appendChild(h);
      const grid = document.createElement('div'); grid.className = 'stamps';
      for (const it of items) { const ok = passport.visited.has(it.id), s = document.createElement('div'); s.className = 'st' + (ok ? ' ok' : ''); const i = document.createElement('i'); i.textContent = it.icon; const sp2 = document.createElement('span'); sp2.textContent = ok ? (it.name[L] || it.name.vi) : '? ? ?'; s.append(i, sp2); grid.appendChild(s); }
      d.appendChild(grid); el.appendChild(d);
    }
    $('k-albumn').textContent = Object.keys(passport.flags.moments || {}).length; this.open('book');
  }
  // cuốn sổ khoảnh khắc: ảnh người chơi tự chụp; trang trống ghi lời mách
  openAlbum(moments, list, card = null) {
    const k = lang() === 'en' ? 1 : 0, el = $('photos'); el.innerHTML = '';
    for (const m of [...list].sort((a, b) => (moments.found[b.id] !== undefined) - (moments.found[a.id] !== undefined))) {
      const ok = moments.found[m.id] !== undefined, src = ok && moments.thumb(m.id), d = document.createElement('div'); d.className = 'pol' + (ok ? '' : ' no');
      if (src) { const i = document.createElement('img'); i.src = src; i.alt = m.name[k]; d.appendChild(i); } else { const i = document.createElement('div'); i.className = 'blank'; i.textContent = ok ? m.icon : '?'; d.appendChild(i); }
      const b = document.createElement('b'); b.textContent = ok ? m.name[k] : '···'; const s = document.createElement('span'); s.textContent = ok ? m.note[k] : m.hint[k]; d.append(b, s); if (ok && card) { d.classList.add('can'); d.title = T('pc_make'); d.addEventListener('click', () => card(m)); } el.appendChild(d);
    }
    this.open('album');
  }
  openSettings(quality, audio, weather, perf, view = {}) {
    const mark = (id, attr, val) => this.mark(id, attr, val); this.pure = !!view.pure;
    mark('s-quality', 'q', quality); mark('s-sound', 'v', audio.enabled ? 1 : 0); mark('s-music', 'v', audio.music ? 1 : 0); mark('s-lang', 'l', lang()); mark('s-weather', 'w', weather); mark('s-season', 's', view.season || 'auto'); mark('s-view', 'v', view.first ? 1 : 0); mark('s-motion', 'v', view.calm ? 0 : 1); this.markPrefs();
    $('s-perf').textContent = perf; this.open('settings');
  }
}
export { setLang, $ };
