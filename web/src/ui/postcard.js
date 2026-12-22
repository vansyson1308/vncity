// Bưu thiếp: mặt trước là ảnh người chơi chụp, mặt sau có tem, dấu bưu cục và một câu họ tự viết. Vẽ bằng canvas ngay trên máy, không qua máy chủ nào.
// Điện thoại thì mở bảng chia sẻ của máy (navigator.share), không có thì tải hai tệp ảnh về.
import { T, lang } from './i18n.js';
import { photos } from '../story/photos.js';
import { byK, peeled } from '../story/frames.js';
import { at } from '../story/script.js';
import { oldSrc } from './talk.js';

const W = 1500, H = 1000, F = '"Be Vietnam Pro", system-ui, sans-serif', $ = (id) => document.getElementById(id);
const load = (src) => new Promise((r) => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const cover = (x, im, dx, dy, dw, dh) => { const k = Math.max(dw / im.width, dh / im.height), sw = dw / k, sh = dh / k; x.imageSmoothingQuality = 'high'; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, dx, dy, dw, dh); };
export function wrap(x, text, max) { const out = []; let l = ''; for (const w of text.split(/\s+/).filter(Boolean)) { const t = l ? `${l} ${w}` : w; if (x.measureText(t).width > max && l) { out.push(l); l = w; } else l = t; } if (l) out.push(l); return out; }
const hour = (h) => (h === undefined || h === true ? '' : `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`);

// card: { name, note, hour, src, thumb, old } ; old: ảnh cũ đi cặp (truyện)
export async function front(card) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H); const im = await load(card.src), sm = im ? null : await load(card.thumb);
  if (card.old !== undefined && !im && card.old) { const o = await load(card.old), s = 760; if (o) cover(x, o, (W - s) / 2, 70, s, s); } // máy không giữ được ảnh mình chụp: chỉ còn tấm cũ
  else if (card.old !== undefined) { const s = 660, y = 110; const o = card.old ? await load(card.old) : null; x.fillStyle = card.blank ? '#f3efe4' : '#0c0c0d'; x.fillRect(75, y, s, s); if (o) cover(x, o, 75, y, s, s); if (im) cover(x, im, W - 75 - s, y, s, s); else { x.fillStyle = '#d8d0bd'; x.fillRect(W - 75 - s, y, s, s); } }
  else if (im) cover(x, im, 45, 45, W - 90, H - 150); else if (sm) { const w = 780, h = 522; cover(x, sm, (W - w) / 2, 180, w, h); } // ảnh cũ trong bản lưu trước chỉ có cỡ nhỏ: viền rộng, không phóng vỡ
  x.fillStyle = '#1d2330'; x.textBaseline = 'middle'; x.font = `600 34px ${F}`; x.fillText(card.name, card.old !== undefined ? 75 : 50, H - 55, 1000); x.textAlign = 'right'; x.fillStyle = '#b3121f'; x.font = `800 28px ${F}`; x.fillText('Hà Nội Dạo Phố', W - (card.old !== undefined ? 75 : 50), H - 55); return c;
}
export function back(card, text, old) { // old: vẽ lại lên đúng canvas cũ, khỏi tốn bộ nhớ của Safari mỗi lần gõ phím
  const c = old || document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f8f2e2'); g.addColorStop(1, '#efe5cd'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(29,35,48,.35)'; x.lineWidth = 3; x.beginPath(); x.moveTo(880, 90); x.lineTo(880, H - 90); x.stroke(); for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(940, 560 + i * 90); x.lineTo(W - 80, 560 + i * 90); x.stroke(); }
  x.fillStyle = '#b3121f'; x.font = `800 26px ${F}`; x.textBaseline = 'alphabetic'; x.fillText(T('pc_card'), 80, 120); x.fillStyle = '#6b6455'; x.font = `italic 400 30px ${F}`; let y = 190; for (const l of wrap(x, card.note || '', 730).slice(0, 4)) { x.fillText(l, 80, y); y += 44; }
  x.fillStyle = '#1b2f63'; x.font = `italic 600 46px ${F}`; y = Math.max(y + 60, 430); for (const l of wrap(x, text || '', 730).slice(0, 6)) { x.fillText(l, 80, y); y += 72; }
  // tem: cầu trên sông, răng cưa bốn cạnh (tự vẽ)
  const sx = W - 300, sy = 80, sw = 220, sh = 270; x.fillStyle = '#fffdf6'; x.fillRect(sx, sy, sw, sh); x.fillStyle = '#f3ead4'; for (let i = 0; i <= 11; i++) for (const q of [sy, sy + sh]) { x.beginPath(); x.arc(sx + i * 20, q, 6, 0, 7); x.fill(); } for (let i = 1; i < 13; i++) for (const q of [sx, sx + sw]) { x.beginPath(); x.arc(q, sy + i * 20.7, 6, 0, 7); x.fill(); }
  x.fillStyle = '#e9b65a'; x.fillRect(sx + 18, sy + 18, sw - 36, 180); x.fillStyle = '#c8402f'; x.beginPath(); x.arc(sx + 150, sy + 88, 30, 0, 7); x.fill(); x.fillStyle = '#7d8fa3'; x.fillRect(sx + 18, sy + 160, sw - 36, 38); x.strokeStyle = '#4b2418'; x.lineWidth = 5; x.beginPath(); for (let i = 0; i < 3; i++) { const a = sx + 18 + i * 61; x.moveTo(a, sy + 150); x.lineTo(a + 30, sy + 104); x.lineTo(a + 61, sy + 150); } x.moveTo(sx + 18, sy + 150); x.lineTo(sx + sw - 18, sy + 150); x.stroke();
  x.fillStyle = '#1d2330'; x.textAlign = 'center'; x.font = `800 20px ${F}`; x.fillText('HÀ NỘI', sx + sw / 2, sy + 228); x.font = `600 15px ${F}`; x.fillText('DẠO PHỐ', sx + sw / 2, sy + 250);
  x.save(); x.translate(sx - 30, sy + 210); x.rotate(-0.22); x.strokeStyle = x.fillStyle = 'rgba(30,34,60,.72)'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 98, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 70, 0, 7); x.stroke(); x.font = `800 24px ${F}`; x.fillText(hour(card.hour) || 'HÀ NỘI', 0, 8); x.font = `600 15px ${F}`; x.fillText(T('pc_mark'), 0, 36); for (let i = 0; i < 4; i++) { x.beginPath(); for (let a = 0; a <= 130; a += 5) x.lineTo(104 + a, -30 + i * 20 + Math.sin(a / 11) * 5); x.stroke(); } x.restore(); return c;
}
export const momentCard = async (m, moments) => { const k = lang() === 'en' ? 1 : 0, h = moments.found[m.id]; return { id: `m-${m.id}`, name: m.name[k], note: m.note[k], hour: h, src: await photos.url(`m-${m.id}`), thumb: moments.thumb(m.id) }; };
export const storyCard = async (k, h) => { const f = byK[k]; return { id: `story-${k}`, name: T('pc_pair'), note: peeled[k] === false ? '' : `“${at(f.back, lang())}”`, hour: h, src: await photos.url(`story-k${k}`), old: f.dark || f.blank ? '' : oldSrc(k), blank: f.blank }; };

export class Postcards {
  constructor(hud) {
    this.hud = hud; const inp = $('pc-text'); inp.addEventListener('input', () => { if (inp.value.length > 90) inp.value = inp.value.slice(0, 90); if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); }); }); inp.addEventListener('keydown', (e) => e.stopPropagation()); inp.addEventListener('keyup', (e) => e.stopPropagation()); $('pc-save').addEventListener('click', () => this.send(false)); $('pc-share').addEventListener('click', () => this.send(true));
  }
  async show(card, from) { this.card = card; this.from = from; $('pc-text').value = ''; $('pc-text').placeholder = T('pc_ph'); const f = this.F; this.F = await front(card); if (f) f.width = f.height = 0; this.hud.open('post'); $('pc-front').replaceChildren(this.F); this.draw(); let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] })); } catch { /* */ } $('pc-share').classList.toggle('hidden', !can); }
  draw() { this.B = back(this.card, $('pc-text').value.trim(), this.B); if (this.B.parentNode !== $('pc-back')) $('pc-back').replaceChildren(this.B); }
  async files() { this.draw(); const out = []; for (const [n, c] of (lang() === 'en' ? [['front', this.F], ['back', this.B]] : [['truoc', this.F], ['sau', this.B]])) { const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)); out.push(new File([b], `${lang() === 'en' ? 'hanoi-postcard' : 'buu-thiep-ha-noi'}-${this.card.id}-${n}.jpg`, { type: 'image/jpeg' })); } return out; }
  async send(share) { const fs = await this.files(); if (share) { try { await navigator.share({ files: fs, title: document.title }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } for (const f of fs) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); await new Promise((r) => setTimeout(r, 350)); } this.hud.toast(T('pc_saved'), 4, '', '💌', true); }
}
