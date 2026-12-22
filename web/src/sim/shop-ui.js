// Tờ thực đơn nhỏ ở mép dưới màn hình: câu của chủ quán, hai tới bốn món nút to dễ chạm, một hàng lời dặn, nút thôi. Không khoá game: phố vẫn chạy, bước đi là tờ giấy tự cất.
const CSS = `
#quan { position: fixed; z-index: 12; left: 50%; bottom: max(18px, env(safe-area-inset-bottom)); transform: translateX(-50%); width: min(560px, calc(100vw - 24px)); padding: 12px 14px 12px; color: var(--dark); animation: quan-len .18s ease-out; }
@keyframes quan-len { from { opacity: 0; transform: translate(-50%, 14px); } }
#quan.hidden { display: none; }
#quan .loi { margin: 0 0 9px; font-size: 15.5px; line-height: 1.35; } #quan .loi b { color: var(--ink); margin-right: 5px; }
#quan .mon { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; } #quan .mon.mot { grid-template-columns: 1fr; }
#quan .mon button { display: flex; align-items: center; gap: 9px; min-height: 52px; padding: 7px 12px 7px 9px; border-radius: 11px; background: #fffaf0; border: 1px solid rgba(120,90,40,.28); text-align: left; font-size: 15px; font-weight: 600; color: var(--dark); }
#quan .mon button:hover, #quan .mon button:focus-visible { border-color: var(--ink); background: #fff; } #quan .mon button:active { transform: translateY(1px); }
#quan .mon kbd { flex: none; width: 22px; height: 22px; line-height: 21px; text-align: center; border-radius: 6px; background: rgba(120,90,40,.14); font: 700 12.5px/21px inherit; color: var(--muted); }
#quan .mon .t { flex: 1; min-width: 0; } #quan .mon small { display: block; font-weight: 500; font-size: 12.5px; color: var(--muted); line-height: 1.25; margin-top: 1px; } #quan .mon .g { flex: none; color: var(--ink); font-weight: 800; }
#quan .mon .nhat { background: #fff3d2; border-color: var(--gold); } #quan .mon .het { opacity: .55; } #quan .mon .het .g { color: var(--muted); font-weight: 600; }
#quan .dan { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 9px; align-items: center; } #quan .dan button { min-height: 40px; padding: 6px 13px; border-radius: 999px; font-size: 13.5px; font-weight: 600; color: var(--dark); background: transparent; border: 1px solid rgba(120,90,40,.4); } #quan .dan button.on { background: var(--gold); border-color: var(--gold); }
#quan .dan .thoi { margin-left: auto; border-color: transparent; color: var(--muted); text-decoration: underline; text-underline-offset: 3px; }
body.quan #wait, body.quan #prompt, body.quan #touchbtns, body.quan #card, body.quan #toast { display: none !important; }
@media (max-height: 520px) { body.quan #compass, body.quan #street { display: none !important; } #quan { left: auto; right: calc(10px + env(safe-area-inset-right)); transform: none; width: min(400px, 50vw); bottom: 8px; padding: 9px 11px; animation: none; } #quan .mon button { min-height: 44px; } }
@media (max-width: 640px) { #quan .mon button { min-height: 56px; padding: 7px 10px 7px 11px; font-size: 14.5px; } #quan .mon kbd { display: none; } }
@media (max-height: 520px) { #quan { padding: 8px 12px; bottom: 8px; width: min(680px, calc(100vw - 24px)); } #quan .loi { margin-bottom: 6px; font-size: 14.5px; } #quan .mon button { min-height: 44px; } #quan .dan { margin-top: 6px; } #quan .dan button { min-height: 34px; padding: 3px 12px; } }`;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export class Menu {
  constructor(ranh = () => true) { // ranh: lúc này phím số có thuộc về thực đơn không
    this.box = null; this.on = false; this.items = []; this.t = 0; this.onClose = null;
    addEventListener('keydown', (e) => { if (!this.on || e.repeat || !ranh()) return; const n = +e.key; if (n >= 1 && n <= this.items.length) this.pick(n - 1); });
  }
  dom() { if (this.box) return this.box; const st = el('style'); st.textContent = CSS; document.head.append(st); const b = (this.box = el('div', 'paper hidden')); b.id = 'quan'; b.setAttribute('role', 'dialog'); document.body.append(b); return b; }
  // o: { who, line, items: [{ ten, phu, gia, het, nhat, fn }], dan: [{ ten, on, fn }], thoi: chữ trên nút thôi, onClose }
  open(o) {
    const b = this.dom(); this.items = o.items; this.onClose = o.onClose || null; if (!this.on) this.t = performance.now(); this.on = true; b.replaceChildren();
    if (o.line) { const p = el('p', 'loi'); p.append(el('b', '', `${o.who}:`), o.line); p.setAttribute('aria-live', 'polite'); b.append(p); }
    const m = el('div', `mon${o.items.length < 2 ? ' mot' : ''}`); o.items.forEach((it, i) => { const q = el('button', `${it.nhat ? 'nhat' : ''}${it.het ? ' het' : ''}`), t = el('span', 't', it.ten); if (it.phu) t.append(el('small', '', it.phu)); q.append(el('kbd', '', String(i + 1)), t); if (it.gia) q.append(el('span', 'g', it.gia)); q.addEventListener('click', () => this.pick(i)); m.append(q); }); b.append(m);
    const d = el('div', 'dan'); for (const c of o.dan || []) { const q = el('button', c.on ? 'on' : '', c.ten); q.setAttribute('aria-pressed', String(!!c.on)); q.addEventListener('click', c.fn); d.append(q); } const x = el('button', 'thoi', o.thoi); x.addEventListener('click', () => this.close(true)); d.append(x); b.append(d);
    b.classList.remove('hidden'); document.body.classList.add('quan'); if (document.pointerLockElement) document.exitPointerLock();
  }
  pick(i) { const it = this.items[i]; if (it && it.fn) it.fn(); }
  // phím E khi tờ thực đơn đang mở: chọn món đầu, nhưng không nhận cú bấm dính ngay lúc vừa mở
  first() { if (performance.now() - this.t > 500) this.pick(0); }
  close(user = false) { if (!this.on) return; this.on = false; this.items = []; this.box.classList.add('hidden'); document.body.classList.remove('quan'); if (document.activeElement && this.box.contains(document.activeElement)) document.activeElement.blur(); const f = this.onClose; this.onClose = null; if (f) f(user); }
}
