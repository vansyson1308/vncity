// Phong bì: ảnh cũ bên trái, ảnh của mình bên phải, dưới là lời mặt sau và những lời mách đã nghe. Không đếm x/12, chỗ trống tự nói.
import { T, lang } from './i18n.js';
import { FRAMES, backOf } from '../story/frames.js';
import { at } from '../story/script.js';
import { print } from './talk.js';

const $ = (id) => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export function openEnvelope(story, hud, act) {
  const box = $('env-list'), S = story.S, open = story.open().map((f) => f.k); box.innerHTML = ''; const got = FRAMES.filter((f) => S.got[f.k] || (story.has(f.k) && (S.got[f.k] || !f.blank))), rank = (f) => (open.includes(f.k) ? 0 : S.got[f.k] ? 1 : 2);
  for (const f of got.sort((a, b) => rank(a) - rank(b) || a.k - b.k)) {
    const mine = S.got[f.k], can = open.includes(f.k), d = el('div', `pair${can ? ' can' : ''}`), pics = el('div', 'pics'); pics.append(print(f.k, 'old'), mine ? print(f.k, 'mine') : el('div', 'print gap', can ? '?' : '')); d.append(pics, el('i', 'back', at(backOf(f), lang())));
    if (can) { for (const h of story.hints(f.k)) d.append(el('p', 'hint', h)); const r = el('div', 'row'), a = el('button', 'primary small', T('st_raiseB')), b = el('button', 'ghost small', `📞 ${T('st_ask')}`); a.addEventListener('click', () => { hud.close(); act.raise(f.k); }); b.addEventListener('click', () => { story.hint(f.k); story.save(); openEnvelope(story, hud, act); }); r.append(a); if (story.hints(f.k).length >= 3) d.append(el('p', 'hint', `🧭 ${T('st_pinned')}`)); if (story.hints(f.k).length < 3 && f.k !== 7) r.append(b); d.append(r); }
    else if (mine) { const r = el('div', 'row'), b = el('button', 'ghost small', `💌 ${T('pc_make')}`); b.addEventListener('click', () => act.card(f.k)); r.append(b); d.append(r); } else d.append(el('p', 'hint', T('st_later')));
    box.append(d);
  }
  const n = $('env-notes'); n.innerHTML = ''; for (const t of story.notes().reverse()) n.append(el('li', '', t)); $('env-empty').classList.toggle('hidden', !!got.length); $('env-where').textContent = story.next() || story.wantRide ? T('st_goStall') : ''; hud.open('envelope');
}
