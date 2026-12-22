// Đi trong bảng bằng tay cầm, phím mũi tên và Tab: nhảy tới nút gần nhất theo hướng bấm, vòng sáng luôn thấy, Tab không lọt ra ngoài bảng đang mở.
// Ba loại chỗ: bảng (màn hình bắt đầu, .modal), câu trả lời trong thoại (#talk-cho), và dải nút phụ khi đang chơi (#wait, #soi-say) chỉ nhận trái phải.
const $ = (id) => document.getElementById(id), SEL = 'button, input, canvas[tabindex], a[href], [role="option"]', SOFT = ['chat-cho', 'quan', 'wait', 'soi-say'];
const shown = (e) => e.getClientRects().length > 0 && !e.disabled && getComputedStyle(e).visibility !== 'hidden';
export class Focus {
  constructor(hud) {
    this.hud = hud; this.back = null;
    addEventListener('keydown', (e) => { // Tab vòng trong bảng; mũi tên cũng đi được (trừ khi đang gõ chữ hoặc đang ở trên bản đồ)
      const s = this.scope(); if (!s) return; const typing = /^(INPUT|TEXTAREA)$/.test(e.target.tagName), d = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
      if (e.key === 'Tab') { const L = this.items(s); if (!L.length) return; const i = L.indexOf(document.activeElement); if (i < 0 || (e.shiftKey ? i === 0 : i === L.length - 1)) { e.preventDefault(); this.to(L[i < 0 ? 0 : e.shiftKey ? L.length - 1 : 0]); } document.documentElement.classList.add('di-phim'); } else if (d && !(typing && (d === 'left' || d === 'right')) && e.target.tagName !== 'CANVAS') { e.preventDefault(); this.go(d); }
    });
    addEventListener('pointerdown', () => document.documentElement.classList.remove('di-phim'), true);
  }
  // bảng nào đang giữ người chơi lại; null là đang chơi
  scope() { if (!$('start').classList.contains('hidden')) return $('start'); if (this.hud.modal) return $(this.hud.modal); const c = $('talk-cho'); if (!$('talk').classList.contains('hidden') && c.firstChild) return c; return null; }
  soft() { for (const id of SOFT) { const e = $(id); if (e && !e.classList.contains('hidden') && [...e.querySelectorAll('button')].some(shown)) return e; } return null; }
  items(s) { return [...s.querySelectorAll(SEL)].filter(shown); }
  to(e) { if (!e) return; document.documentElement.classList.add('di-phim'); e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  go(d, s = this.scope()) {
    if (!s) return; const L = this.items(s), cur = document.activeElement; if (!L.length) return; if (!L.includes(cur)) return this.to(s.querySelector('.primary, .on, [data-first]') && L.find((e) => e.matches('.primary, .on, [data-first]')) || L[0]);
    const a = cur.getBoundingClientRect(), ax = (a.left + a.right) / 2, ay = (a.top + a.bottom) / 2, V = d === 'up' || d === 'down', S = d === 'up' || d === 'left' ? -1 : 1; let best = null, bs = 1e9;
    for (const e of L) { if (e === cur) continue; const b = e.getBoundingClientRect(), bx = (b.left + b.right) / 2, by = (b.top + b.bottom) / 2, main = (V ? by - ay : bx - ax) * S; if (main < (V ? Math.min(a.height, b.height) : 4) * (V ? 0.45 : 1)) continue; const gap = V ? Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)) : Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)), k = main + gap * (V ? 0.6 : 6) + (V ? Math.abs(bx - ax) * 0.05 : 0); if (k < bs) { bs = k; best = e; } }
    if (best) this.to(best);
  }
  // lệnh từ tay cầm: up, down, left, right, ok, back, tabL, tabR. Trả về true nếu đã dùng
  nav(a) {
    const s = this.scope(); if (!s) return false; if (a === 'ok') { const e = document.activeElement, L = this.items(s); if (e && L.includes(e)) e.tagName === 'INPUT' ? e.blur() : e.click(); else this.go('down'); return true; }
    if (a === 'back') { if (this.hud.modal) this.hud.close(); return true; } if (a === 'tabL' || a === 'tabR') { const t = [...s.querySelectorAll('[role="tab"]')].filter(shown); if (t.length) { const i = t.findIndex((e) => e.getAttribute('aria-selected') === 'true'), n = t[(i + (a === 'tabR' ? 1 : -1) + t.length) % t.length]; n.click(); this.to(n); } return true; } this.go(a, s); return true;
  }
  // dải nút phụ khi đang chơi: trái phải để chọn, nút chính để bấm. Trả về true nếu đã nhận
  side(step) { const s = this.soft(); if (!s) return false; const L = this.items(s), i = L.indexOf(document.activeElement); this.to(L[i < 0 ? (step > 0 ? 0 : L.length - 1) : (i + step + L.length) % L.length]); return true; }
  press() { const s = this.soft(), e = document.activeElement; if (!s || !s.contains(e) || e.tagName !== 'BUTTON') return false; e.click(); e.blur(); return true; }
}
