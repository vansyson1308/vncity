// Đồ của quán khi đã ra khỏi quán: cốc trên tay vơi theo từng ngụm, bát trên bàn, ô và áo mưa trong túi, xô đá xách hộ, thùng đá và xe chở đá. Phần hình ở shop-view.js.
import { clamp } from '../core/util.js';
import { GOODS } from './shop-goods.js';
import { View } from './shop-view.js';
const NGUM = 5.4;

export class Do {
  constructor(shop) { this.s = shop; this.v = null; this.tay = null; this.x = null; this.n = 0; this.bat = 0; this.mai = 0; this.mt = 0; this.che = null; this.xeda = null; this.at = null; this.boc = false; }
  get sim() { return this.s.sim; }
  start(sim) {
    const g = sim.g, s = this.s; if (g.scene) this.v = new View(g);
    const len = g.player.toggleBike.bind(g.player); g.player.toggleBike = () => { if (g.player.mode !== 'bike' && s.say > sim.clock.t && !g.story.busy) { s.ke(['Vừa uống bia xong. Để xe đấy, đi bộ một lúc cho tỉnh đã.', 'You’ve just had a beer. Leave the bike and walk it off.'], 5); return 'say'; } return len(); }; // uống rồi thì không lái
    if (g.fares && g.fares.bump) { const b = g.fares.bump.bind(g.fares); g.fares.bump = (a) => b(a * this.em()); }
  }
  // xe vừa bơm, vá thì đi êm hơn; trời mưa có áo mưa thì khách đỡ co ro. Chỉ có lợi, không ai bị phạt vì thiếu
  em() { const x = this.s.xe, t = this.sim.clock.t, moi = Math.max(x.bom || -1e9, x.va || -1e9); return (t - moi < 2880 ? 0.8 : 1) * (this.che === 'ao_mua' ? 0.85 : 1); }
  lop() { const P = this.sim.g.player; if (P.wobble) P.wobble = 0; }
  nhan(giu, k) { const t = this.s.tui; if (giu === 'o') t.o = 1; else if (giu === 'ao_mua') t.ao_mua++; else { t.qua.push(k); if (t.qua.length > 6) t.qua.shift(); } }
  // đứng mua: vừa đi vừa uống
  cam(k, G) { if (!G.hinh) return; this.tay = { k: G.hinh, t: G.an, an: G.an }; if (this.v) this.v.cam1(G.hinh, 1); }
  // ngồi: món tới, đặt lên bàn hoặc cầm tay
  dat(k, m, at) { const G = GOODS[k]; this.at = at; if (!this.v) return; if (G.tay) { this.v.dat1(null); this.v.cam1(G.hinh, m); } else { this.v.cam1(null); this.v.dat1(G.hinh, m, at); } }
  nhap(dt, s) { // ăn uống từng ngụm, từng miếng: đồ vơi đúng lúc hạ tay xuống
    const o = s.mon, G = GOODS[o.k]; o.t -= dt; const p = (o.an - o.t) % NGUM; this.n = o.t <= 0 ? 0 : p > NGUM - 1.6 ? Math.sin(((p - NGUM + 1.6) / 1.6) * Math.PI) : 0; const m = clamp(1 - Math.floor((o.an - o.t) / NGUM + 0.02) * (NGUM / o.an), 0, 1); if (m !== o.m) { o.m = m; if (this.v) { if (G.tay) this.v.cam1(G.hinh, m); else this.v.dat1(G.hinh, m); } }
    if (o.t <= 0) { s.mon = null; this.n = 0; if (this.v && G.tay) { this.v.cam1(null); this.v.dat1(/^(keo|banh_mi|bim)$/.test(G.hinh) ? null : G.hinh, 0, this.at); } }
  }
  cat() { this.n = 0; if (this.v) { this.v.cam1(null); this.v.dat1(null); } }
  xach(k, m = 1) { this.x = k ? { k, m } : null; if (this.v && !this.s.ses) this.v.cam1(k, m, true); }
  update(dt, x, z) {
    const g = this.sim.g, P = g.player, C = this.sim.clock, s = this.s; if ((this.mt -= dt) <= 0) { this.mt = 0.25; this.mai = g.fields ? g.fields.shelter(x, z) : 0; }
    if (this.tay) { const o = this.tay; o.t -= dt; if (P.mode !== 'walk' || o.t <= 0 || Math.abs(C.jump) > 4) { this.tay = null; this.n = 0; if (this.v) this.v.cam1(null); } else { const p = (o.an - o.t) % NGUM; this.n = P.speed < 1.8 && p > NGUM - 1.6 ? Math.sin(((p - NGUM + 1.6) / 1.6) * Math.PI) : 0; const m = clamp(o.t / o.an, 0, 1); if (this.v) this.v.cam1(o.k, m); } }
    const mua = C.rain > 0.06, ho = this.mai < 0.9, ban = !!(this.v && this.v.cam); this.che = mua && P.mode === 'bike' && s.tui.ao_mua > 0 ? 'ao_mua' : mua && ho && P.mode === 'walk' && s.tui.o > 0 && !ban ? 'o' : null; P.cover = this.che; // hệ khác đọc player.cover: 'o', 'ao_mua' hoặc null
    if (this.che === 'ao_mua') this.boc = true; else if (this.boc && !mua) { this.boc = false; s.tui.ao_mua--; s.ke(['Áo mưa tiện lợi rách tà rồi. Có mười mấy nghìn, được một trận là tốt rồi.', 'The cheap poncho has torn. One storm is about all you get from it.'], 6); }
    s.uot = clamp(s.uot + (mua && ho && !this.che ? C.rain * dt / 22 : -dt / 70), 0, 1); P.uot = s.uot;
    this.xe1(dt); if (this.v) this.v.sync(this.n, this.che);
  }
  // ----- thùng đá, xe đá (gọi hai lần một giây) -----
  quet(gan) {
    if (!this.v) return; const C = this.sim.clock, nav = this.sim.g.nav, ds = this._ds || (this._ds = []); ds.length = 0;
    for (const e of gan) { if (e.q.kind !== 'trada' || e.d > 45 || !e.S.mo || ds.length >= 4) continue; const q = e.q, V = this.s.ve1(q, 'da'), [x, z] = q.out(-0.62, 0.54), P = 96; ds.push({ x, z, y: nav.groundY(x, z, 1), yaw: q.yaw, day: clamp(e.da / P, 0, 1), bao: C.h > 12 && C.t - V.t < 14 && C.t - V.t >= 0 ? 3 : 0 });
      const nhanh = this.sim.g.G.tea ? 6 : 1, som = (9 / C.rate) * 60 * nhanh; if (!this.xeda && C.h > 12 && V.sau - C.t < som && V.sau - C.t > 0 && Math.abs(C.jump) < 4) this.goiXe(q); }
    this.v.bayHang(ds);
  }
  goiXe(q) { const L = this.sim.life, a = L.walk.snap(q.x, q.z, 30, (p) => !p.foot && !p.r.closed); if (!a) return; const d = a.side > 0 ? 1 : -1, s1 = a.s, s0 = clamp(s1 - d * 58, 0, a.path.len); this.xeda = { q, p: a.path, d, s: s0, s1, lat: a.side * Math.max(0.8, a.path.r.w / 2 - 0.75), v: 6.5, cho: 13, o: [0, 0, 0, 0] }; }
  xe1(dt) {
    const e = this.xeda, g = this.sim.g; if (!e || !this.v) return; const L = this.sim.life, P = g.player.pos, rem = (e.s1 - e.s) * e.d, tan = e.cho <= 0; let v = tan ? Math.min(7, e.v + dt * 3) : Math.min(6.5, Math.sqrt(Math.max(0, 2 * 2.2 * Math.max(0, rem))) + 0.15); if (!tan && rem < 0.15) { v = 0; if (e.cho === 13) { const S = this.s.mo(e.q), a = this.s.chuQuan(e.q, S); if (a) this.sim.react(a, { t: 5, clip: this.s.tayLam(a), look: { x: e.x, z: e.z } }, null); g.audio.thud(0.25); } e.cho -= dt; }
    if (v > 0 && e.x !== undefined) { const fx = e.o[2] * e.d, fz = e.o[3] * e.d, dx = P.x - e.x, dz = P.z - e.z, f = dx * fx + dz * fz; if (f > 0 && f < 3 && Math.abs(dx * fz - dz * fx) < 1.1) v = 0; } e.v = v; e.s += v * dt * e.d;
    if (e.s < 0 || e.s > e.p.len || (tan && Math.abs(e.s - e.s1) > 60) || Math.hypot(e.q.x - P.x, e.q.z - P.z) > 110) { this.xeda = null; this.v.xeDa(null); return; }
    L.walk.at(e.p, e.s, e.o); e.x = e.o[0] - e.o[3] * e.lat; e.z = e.o[1] + e.o[2] * e.lat; this.v.xeDa({ x: e.x, z: e.z, y: g.nav.groundY(e.x, e.z, 1), yaw: Math.atan2(e.o[2] * e.d, e.o[3] * e.d) });
  }
}
