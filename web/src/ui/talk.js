// Bảng thoại của truyện: một câu một lượt, chạm hay bấm E để nghe tiếp; phố phía sau vẫn sống. Ảnh cũ, ảnh mới và mặt sau ảnh hiện ngay trên bảng.
// Kèm màn chuyển cảnh (mờ tối, đề thời gian) dùng cho đổi mùa và “ngồi tới…”.
import { T, lang } from './i18n.js';
import { WHO, at } from '../story/script.js';
import { byK, backOf } from '../story/frames.js';
import { photos } from '../story/photos.js';

const $ = (id) => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const oldSrc = (k) => new URL(`story/k${k}.jpg`, document.baseURI).href;
// một tấm ảnh: 'old' ảnh cũ (tấm đen, tấm trắng thì tự vẽ), 'mine' ảnh Minh chụp, 'back' mặt sau có chữ; k = 0 là cái phong bì
export function print(k, side = 'old', cls = '') {
  const d = el('div', `print ${cls}`); d.dataset.k = k; if (k === 0) { d.classList.add('env'); d.append(el('i', '', at(['Giao cho người trong ảnh', 'Deliver to the person in the photo'], lang()))); return d; }
  const f = byK[k]; if (side === 'back') { d.classList.add('back'); d.append(el('b', '', k), el('i', '', at(f.back, lang()))); return d; }
  if (side === 'old' && (f.dark || f.blank)) { d.classList.add(f.dark ? 'dark' : 'white'); return d; }
  const i = el('img'); i.alt = side === 'old' ? at(backOf(f), lang()) : ''; d.append(i); if (side === 'old' || side === 'dot') { i.src = oldSrc(k); if (side === 'dot') d.classList.add('dot'); } else { d.classList.add('mine'); photos.url(`story-k${k}`).then((u) => { if (u) i.src = u; else i.remove(); }); } return d;
}
export class Talk {
  constructor(input, audio) {
    this.input = input; this.audio = audio; this.open = false; this.go = null; this.skipping = false;
    $('talk').addEventListener('click', (e) => { if (e.target.closest('#talk-skip')) { this.skipping = true; this.next(); } else if (!e.target.closest('button')) this.next(); });
    addEventListener('keydown', (e) => { if (!this.open || !this.picks || !/^[1-4]$/.test(e.key)) return; const b = this.picks[+e.key - 1]; if (b) b.click(); });
  }
  // Câu vừa hiện thì 220 ms đầu chưa nhận bấm (chống bấm đúp nuốt mất câu). Dòng chỉ dẫn ở góc hộp đậm lên đúng lúc ấy (ui.css, #talk-more), nên nhìn là biết bấm được chưa
  next() { if (!this.open || this.picks || !this.go || performance.now() - this.at < 220) return; const g = this.go; this.go = null; g(); }
  name(who, L) { return at([WHO[who][1], WHO[who][2]], L); }
  // hiện một lượt; trả về giá trị nút đã chọn nếu có lựa chọn
  async say([who, vi, en, x = {}], last = false) {
    if (this.skipping && !x.cho) return null; this.open = true; const L = lang(), box = $('talk'), W = WHO[who], pic = $('talk-pic'), ch = $('talk-cho'); box.classList.remove('hidden');
    box.className = `paper who-${who}${x.big ? ' big' : ''}${x.think ? ' think' : ''}`; $('talk-face').textContent = W[0]; $('talk-who').textContent = this.name(who, L); $('talk-text').textContent = L === 'en' ? en : vi; for (const k of ['talk-text', 'talk-more']) $(k).style.animation = 'none'; void box.offsetWidth; for (const k of ['talk-text', 'talk-more']) $(k).style.animation = '';
    pic.innerHTML = ''; if (x.k !== undefined) { if (x.side === 'pair') pic.append(print(x.k, 'old'), print(x.k, 'mine')); else pic.append(print(x.k, x.side || 'old')); } pic.classList.toggle('hidden', x.k === undefined);
    ch.innerHTML = ''; this.picks = null; $('talk-more').classList.toggle('hidden', !!x.cho); $('talk-more').textContent = T(this.input.device === 'touch' ? (last ? 't_endT' : 't_nextT') : last ? 't_end' : 't_next'); $('talk-skip').classList.toggle('hidden', !!x.cho); $('talk-skip').textContent = T('skip'); this.at = performance.now(); if (this.audio && who !== 'giay') this.audio.click();
    if (x.cho) { this.skipping = false; if (document.pointerLockElement) document.exitPointerLock(); return new Promise((res) => { this.picks = x.cho.map(([v, e2, , val], i) => { const b = el('button', 'ghost', `${this.input.touch ? '' : `${i + 1}. `}${L === 'en' ? e2 : v}`); b.addEventListener('click', () => { this.picks = null; res(val); }); ch.append(b); return b; }); ch.tabIndex = -1; ch.focus({ preventScroll: true }); }); }
    await new Promise((r) => { this.go = r; }); return null;
  }
  close() { this.open = false; this.go = null; this.picks = null; this.skipping = false; $('talk').classList.add('hidden'); }
  async fade(text = '', ms = 420) { const f = $('fade'); f.textContent = text; f.classList.add('on'); $('talk').classList.add('hidden'); await wait(ms); }
  async unfade(hold = 700) { await wait(hold); $('fade').classList.remove('on'); await wait(260); }
}
