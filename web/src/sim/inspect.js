// Bộ soi thế giới cho người phát triển (?debug=life). Chạm vào ai để hỏi: người này là ai, đang định làm gì, vì sao, nhớ gì; bảng bên phải là sự kiện vừa xảy ra
// kèm chuỗi nguyên nhân; hàng dưới là số đo. Không có tham số thì không tạo gì, không tốn gì.
import { JOB, ACT } from './kinds.js';
import { kin } from './bio.js';
import { plan } from './plan.js';

const HEAT = { 0: 'lạ', 1: 'biết mặt', 2: 'quen', 3: 'thân' }, hm = (h) => `${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`, f1 = (v) => (typeof v === 'number' ? +v.toFixed(2) : v);
export class Inspect {
  constructor() { this.name = 'inspect'; this.sel = null; this.t = 0; }
  start(sim) {
    this.sim = sim; if (sim.g.params.get('debug') !== 'life') { this.update = undefined; return; }
    const el = (css) => Object.assign(document.body.appendChild(document.createElement('div')), { style: `position:fixed;z-index:60;font:11px/1.45 ui-monospace,monospace;color:#e9f3ea;background:rgba(8,16,14,.78);padding:8px 10px;border-radius:8px;white-space:pre-wrap;pointer-events:none;${css}` });
    this.who = el('left:8px;top:96px;width:330px;max-height:62vh;overflow:hidden'); this.log = el('right:8px;top:96px;width:330px;max-height:52vh;overflow:hidden'); this.num = el('left:8px;right:8px;bottom:8px'); this.dot = el('padding:2px 6px;transform:translate(-50%,-100%);background:#ffd23a;color:#222;display:none');
    this.v = sim.g.camera.position.clone(); addEventListener('pointerdown', (e) => { if (e.target === sim.g.R.r.domElement || e.target.id === 'game') this.pick(e.clientX, e.clientY); }, true);
  }
  screen(x, y, z) { const v = this.v.set(x, y, z).project(this.sim.g.camera); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]; }
  pick(cx, cy) { let best = null, bd = 60; const g = this.sim.g, test = (o, y) => { const p = this.screen(o.x, y, o.z); if (!p) return; const d = Math.hypot(p[0] - cx, p[1] - cy) + Math.hypot(o.x - g.camera.position.x, o.z - g.camera.position.z) * 0.3; if (d < bd) { bd = d; best = o; } }; for (const a of g.crowd.all) test(a, (a.y || 0) + 1); for (const a of g.traffic.agents) test(a, (a.y || 0) + 1); for (const p of this.sim.by.props.near(g.player.pos.x, g.player.pos.z, 30)) test(p, p.y + 0.3); this.sel = best; }
  person(a) {
    const S = this.sim, b = a.b, m = S.memory.get(a.pid), T = a.trip, L = []; if (!b) return 'nhân vật truyện hoặc khách xe';
    L.push(`${b.name}, ${b.age} tuổi, ${b.fem ? 'nữ' : 'nam'}, ${JOB[b.job].vi}   [${a.pid}]`, `tính: ${Object.entries(b.tinh).map(([k, v]) => `${k} ${v.toFixed(2)}`).join('  ')}`);
    L.push(`mức: ${T ? 'nhập thân, có chuyến' : a.seat ? 'nhập thân, giữ chỗ' : 'đi cùng'}   việc: ${a.act ? ACT[a.act].vi : a.seat ? 'ngồi, trông hàng' : '?'}`);
    if (T) L.push(`đường: ${T.s.toFixed(0)}/${T.len.toFixed(0)} m, ${T.legs.length} chặng, ${T.dir > 0 ? 'lượt đi' : 'lượt về'}${T.wait > 0 ? `, còn đợi ${T.wait.toFixed(0)} s` : ''}  đích ${T.to.venue ? T.to.venue.kind : T.to.cua ? 'cửa nhà' : T.to.xa ? 'khỏi khu' : 'chỗ thoáng'}`);
    if (a.mood) L.push(`lòng: ${typeof a.mood === 'object' ? Object.entries(a.mood).filter(([, v]) => typeof v !== 'object').map(([k, v]) => `${k} ${f1(v)}`).join('  ') : a.mood}`); if (a.re) L.push(`đang phản ứng: ${a.re.clip || ''} ${a.re.look ? 'nhìn' : ''} còn ${a.re.t.toFixed(1)} s${a.re.from ? `  vì ${S.bus.why(a.re.from)}` : ''}`);
    if (b.id[0] === 'd') { L.push(`hôm nay: ${plan(b, S.clock.day, S.clock.dow).map((p) => `${hm(p.h0)} ${ACT[p.act].vi}`).join(' · ')}`); L.push(`nhà: ${kin(b.id).map((k) => k.la).join(', ')}`); }
    L.push(m ? `với mình: ${HEAT[S.memory.level(a.pid)]} (${m.quen.toFixed(2)}), thiện cảm ${m.thien.toFixed(2)}, gặp ${m.gap} ngày\n${m.facts.map((f) => `  · ${f.k} ngày ${f.d} (${S.memory.tone(f) || 'quên'}) ${f.src === 'thay' ? 'tự thấy' : `nghe ${f.src}`}`).join('\n')}` : 'với mình: chưa gặp'); return L.join('\n');
  }
  update(dt) {
    const S = this.sim, g = S.g, s = this.sel; if (s) { const gone = s.b && !g.crowd.all.includes(s), p = gone ? null : this.screen(s.x, (s.y || 0) + 1.95, s.z); this.dot.style.display = p ? 'block' : 'none'; if (p) { this.dot.style.left = `${p[0]}px`; this.dot.style.top = `${p[1]}px`; this.dot.textContent = s.b ? s.b.name : s.kind || 'xe'; } }
    if ((this.t -= dt) > 0) return; this.t = 0.25; const B = S.bus, W = S.life;
    this.who.textContent = !s ? 'chạm vào người, xe hoặc đồ vật để soi' : s.pid ? this.person(s) : Object.entries(s).filter(([, v]) => ['number', 'string', 'boolean'].includes(typeof v)).slice(0, 24).map(([k, v]) => `${k}: ${f1(v)}`).join('\n');
    this.log.textContent = `${S.clock.label}  ·  ${B.n} sự kiện\n${B.log.slice(-13).reverse().map((e) => `${(S.clock.play - e.play).toFixed(0).padStart(3)}s ${e.show ? '' : '(im) '}${B.why(e)}`).join('\n')}\nbỏ: sâu ${B.dropped.deep}, đông ${B.dropped.family}, gộp ${B.dropped.merged}, trễ ${B.dropped.late}, im ${B.dropped.mute}`;
    this.num.textContent = `người ${g.crowd.people.length}+${g.crowd.folk.length} · trong sổ ${W.ledger.size} · xe ${g.traffic.agents.length} · nhớ ${S.memory.m.size} · ${Object.entries(S.cost).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' ')} ms · ${window.__info ? `${window.__info.fps} fps, ${window.__info.calls} lệnh vẽ, ${(window.__info.tris / 1e3).toFixed(0)}k tam giác` : ''}`;
  }
}

