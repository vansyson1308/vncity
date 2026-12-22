// Khung trò chuyện nhẹ: một mẩu giấy ở cuối màn hình, phố vẫn chạy, đi ra xa là hết. Và bong bóng thoại trên đầu người phố, tối đa ba cái, dùng lại ba nút DOM.
import { lang } from './i18n.js';

const $ = (id) => document.getElementById(id), L = () => (lang() === 'en' ? 1 : 0);
export class ChatBox {
  constructor(talk) {
    this.talk = talk; this.el = $('chat'); this.nodes = []; this.q = null; if (!this.el) return;
    for (let i = 0; i < 3; i++) { const d = document.createElement('div'); d.className = 'say'; d.hidden = true; $('says').append(d); this.nodes.push({ el: d, s: null, w: 0, h: 0 }); }
    addEventListener('keydown', (e) => { if (!this.q || e.repeat || !/^[1-4]$/.test(e.key) || talk.sim.g.hud.modal) return; e.preventDefault(); this.key(+e.key - 1); });
    $('chat-cho').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) talk.pick(b.dataset.id); });
  }
  key(i) { const q = this.q; if (!q || q.t < 0.35) return; const p = q.c.picks[i]; if (p) this.talk.pick(p.id); } // vừa hiện câu mới thì chưa nhận phím, kẻo bấm lố
  show(q, tuDi = false) {
    if (!this.el) return; this.q = q; const i = L(), { c, a } = q, cho = $('chat-cho'), touch = this.talk.sim.g.input.touch; this.lang = i; this.el.classList.remove('hidden'); $('hud').classList.add('chatting');
    $('chat-who').textContent = this.talk.goi(a); $('chat-me').textContent = c.me && !tuDi ? c.me[i] : ''; $('chat-text').textContent = c.line ? c.line[i] : ''; for (const k of ['chat-text', 'chat-me']) { const t = $(k); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; }
    cho.textContent = ''; c.picks.forEach((p, k) => { const b = document.createElement('button'); b.className = p.bye ? 'ghost small' : 'primary small'; b.dataset.id = p.id; if (!touch) { const n = document.createElement('i'); n.textContent = k + 1; b.append(n); } b.append(p.line[i]); cho.append(b); });
  }
  hide() { this.q = null; if (this.el) { this.el.classList.add('hidden'); $('hud').classList.remove('chatting'); } }
  wipe() { for (const n of this.nodes) { n.s = null; n.el.hidden = true; } }
  update(dt, cam) {
    if (!this.el) return; if (this.q && this.lang !== L()) this.show(this.q); const S = this.talk.says; for (let i = S.length - 1; i >= 0; i--) if ((S[i].t -= dt) <= 0 || S[i].a.gone) S.splice(i, 1);
    for (const n of this.nodes) if (n.s && !S.includes(n.s)) { n.s = null; n.el.hidden = true; } if (!S.length) return;
    const V = cam.matrixWorldInverse.elements, P = cam.projectionMatrix.elements, W = innerWidth, H = innerHeight, i = L(), day = this.q ? 330 : H < 560 ? 90 : 170;
    for (const n of this.nodes) n.X = undefined;
    for (const s of S) {
      let n = this.nodes.find((k) => k.s === s); if (!n) { n = this.nodes.find((k) => !k.s); if (!n) continue; n.s = s; s.new = true; } if (s.new) { s.new = false; n.el.textContent = typeof s.line === 'string' ? s.line : s.line[i]; n.el.hidden = false; n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; }
      const a = s.a, y = (a.y ?? a.gy ?? 0) + (/^(sit|tea)/.test(a.clip || '') ? 1.38 : 1.86) * (a.scale || 1), z = V[2] * a.x + V[6] * y + V[10] * a.z + V[14]; let o = 0;
      if (z < -0.6) { const x = V[0] * a.x + V[4] * y + V[8] * a.z + V[12], v = V[1] * a.x + V[5] * y + V[9] * a.z + V[13], sx = (P[0] * x / -z * 0.5 + 0.5) * W, sy = (0.5 - P[5] * v / -z * 0.5) * H, hw = n.w / 2 + 8, d = -z; if (sx > -30 && sx < W + 30 && sy > 0 && sy < H + 60) { const X = Math.max(hw, Math.min(W - hw, sx)), tran = n.h + (W < 640 ? 190 : W < 1400 ? 112 : 64); let Y = Math.max(tran, Math.min(H - day, sy)); for (const k of this.nodes) if (k !== n && k.X !== undefined && Math.abs(k.X - X) < (k.w + n.w) / 2 + 4 && Math.abs(k.Y - Y) < Math.max(k.h, n.h) + 4) Y = k.Y - k.h - 8 > tran ? k.Y - k.h - 8 : k.Y + n.h + 8; n.X = X; n.Y = Y; o = Math.max(0, Math.min(1, (17 - d) / 6)) * Math.min(1, s.t * 3); n.el.style.transform = `translate(${(X - n.w / 2).toFixed(1)}px,${(Y - n.h).toFixed(1)}px)`; n.el.style.setProperty('--tip', `${Math.max(14, Math.min(n.w - 14, sx - X + n.w / 2)).toFixed(0)}px`); } }
      const p = o.toFixed(2); if (n.o !== p) { n.o = p; n.el.style.opacity = p; }
    }
  }
}
