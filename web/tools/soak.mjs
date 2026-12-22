// Bài ngâm: chơi một mạch dài (mặc định hai giờ chơi, hai mươi giờ phố) trong trang thật, đúng vòng lặp của main.js, rồi soi xem có gì phình, có gì kẹt.
// Dùng: npx vite build rồi node tools/soak.mjs [--phut=120] [--hat=1] [--q=medium] [--ghi=tệp.json] [--noi (kể từng chặng)] [--dist=dist] [--them=tệp.js (nhét thêm mã vào trang, để thử bản vá)]. Máy bốn nhân rảnh chừng mười lăm phút, nên chạy nền. Đỏ thì mã thoát là 1.
// Mỗi chặng là vài phút chơi: nhảy sang phố khác, đi bộ hay lên xe, mưa hay nắng, ngồi quán gọi món, bắt chuyện, nhận chuyện phố rồi bỏ dở, mở bảng, đổi tiếng, tua giờ, và cứ vài chặng lại về đúng một chỗ mốc.
// Đo ở chỗ mốc (cùng chỗ, cùng giờ, trời quang) nên các lần so được với nhau:
//   (trang treo cứng thì bài tự bấm dừng, nói nó quay ở hàm nào)
//   bộ nhớ JS sau khi dọn rác · số geometry, texture trên GPU (vẽ một khung mỗi chặng để máy vẽ kịp nạp, kịp bỏ) · nút DOM, người nghe sự kiện · ms mỗi khung, chia cho tốc độ máy lúc ấy (máy bận thì cả hai cùng chậm)
// Đo suốt đường: mọi Map, Set, mảng với tới được từ các hệ (tự lần theo, không kê tay, nên hệ mới thêm sau này cũng bị soi), và những thứ không được phép kéo dài: người ngồi mãi, trí óc giữ xác người đã đi, giờ về đã qua mà chưa về.
/* global SOAK, Node, AudioNode, BaseAudioContext */ // SOAK: hộp đồ nghề nằm trong trang, dựng ở TRANG()
import fs from 'node:fs';
import { launch } from './postcards.mjs';

// ----- chạy trước mã của game: ngẫu nhiên có hạt, vòng lặp bước tay -----
export const TRUOC = (hat) => {
  { let a = hat * 7919 + 13; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  window.__norender = true; window.__ton = [0, 0]; window.__vo = new Map(); const raf = window.requestAnimationFrame.bind(window); let held = null, T = 0; window.requestAnimationFrame = (f) => (window.__pause ? ((held = f), 0) : raf(f));
  // khung nào ném lỗi thì trình duyệt thật ghi lỗi rồi gọi khung sau; ở đây cũng vậy, đếm vào __vo (khung vỡ là khung không vẽ, camera đứng yên)
  window.__freeze = () => new Promise((ok) => { window.__pause = true; const t = setInterval(() => { if (held) { clearInterval(t); T = performance.now(); ok(); } }, 10); });
  window.__step = (n, dt) => { const t = performance.now(); for (let i = 0; i < n; i++) { const f = held; held = null; T += dt * 1000; try { f(T); } catch (e) { const k = String(e.stack || e).split('\n').slice(0, 3).join(' '); window.__vo.set(k, (window.__vo.get(k) || 0) + 1); } } window.__ton[0] += performance.now() - t; window.__ton[1] += n; };
};

// ----- hộp đồ nghề trong trang -----
export const TRANG = () => {
  const g = window.__game, S = g.sim, C = g.crowd, B = S.by.shop, T = S.by.talk, U = S.by.tales, M = S.by.mind, P = g.player, st = g.story, I = g.input, DT = 0.05, nghi = (ms = 0) => new Promise((r) => setTimeout(r, ms)), r = () => Math.random();
  const K = (window.SOAK = { g, S, dem: {}, ket: {}, khung: 0 }), nho = (k, n = 1) => { K.dem[k] = (K.dem[k] || 0) + n; };
  // mọi phím đều đi đường thật: đặt vào sổ phím của engine/input.js rồi để vòng lặp tự đọc
  K.phim = (s = '') => { I.keys.clear(); for (const c of s) I.keys.add(c === '^' ? 'shift' : c); }; K.bam = (a) => { I.pressed.add(a); window.__step(1, DT); K.khung++; };
  // bước giay giây; cứ 40 khung lại nhả cho luồng dựng phố và các hẹn giờ của trang chạy, cứ 20 khung soi kẹt một lần
  K.buoc = async (giay) => { for (let n = Math.round(giay / DT); n > 0; n -= 20) { window.__step(Math.min(20, n), DT); K.khung += Math.min(20, n); K.soi(Math.min(20, n) * DT); if (n % 40 < 20) await nghi(); } };
  K.toi = async (x, z, yaw = 0) => { g.warp(x, z, yaw); for (let i = 0; i < 400; i++) { window.__step(1, DT); K.khung++; if (Math.hypot(P.pos.x - x, P.pos.z - z) < 12 && g.chunks.missingNear(x, z, 100)[0] === 0) break; await nghi(15); } await K.buoc(1.5); };

  // ----- soi kẹt: thứ gì không được kéo dài thì đếm giây, quá hạn thì ghi sổ (một lần cho mỗi vật) -----
  const HAN = { ngoi_cho: 60, xac_trong_tri_oc: 30, qua_gio_ve: 120, ngoi_sau_gio: 120, trung_nguoi: 5, chung_ghe: 20, phim_bi_giu: 90, ghe_lac: 10 }; let dang = new Map(); K.HAN = HAN;
  K.soi = (dt) => {
    const moi = new Map(), h = g.sky.hours, all = new Set(C.all), them = (loai, vat, ta) => { const k = `${loai}|${vat}`, q = dang.get(k) || { t: 0, bao: false }; q.t += dt; moi.set(k, q); if (q.t > HAN[loai] && !q.bao) { q.bao = true; const L = K.ket[loai] || (K.ket[loai] = { n: 0, lau: 0, vd: [] }); L.n++; if (L.vd.length < 4) L.vd.push(ta()); } if (q.bao) K.ket[loai].lau = Math.max(K.ket[loai].lau, Math.round(q.t)); };
    for (const a of C.people) { const t = a.trip; if (a.sat) them('ngoi_cho', a.pid, () => `${a.pid} đi tới ghế rồi đứng khựng ở đó, ${h.toFixed(1)}h, mưa ${g.weather.v.rain.toFixed(1)}`); if (t && t.wait > 0 && t.h1 < 90 && h > t.h1 + 0.5) them('qua_gio_ve', a.pid, () => `${a.pid} (${a.act}) phải về lúc ${t.h1.toFixed(1)}h mà ${h.toFixed(1)}h còn đợi ${t.wait.toFixed(0)} giây nữa`); }
    for (const f of C.folk) if (f.h1 && f.h1 <= 24 && h > f.h1 + 0.5 && h > 5) them('ngoi_sau_gio', f.pid, () => `${f.pid} hết giờ ngồi ${f.h1.toFixed(1)}h, bây giờ ${h.toFixed(1)}h`);
    for (const m of M.live) if (m.a.gone || !all.has(m.a)) them('xac_trong_tri_oc', m.pid, () => `${m.pid} đã khuất, mind.live còn giữ ${m.q.length} việc đợi, ${m.seq.length} động tác`);
    const thay = new Map(), ta = (a) => `${C.folk.includes(a) ? 'ghế' : 'đường'} ${a.trip ? a.trip.act + (a.trip.to.sit ? '>ghế' : '') : a.mate ? `theo ${a.mate.pid}` : a.vai || a.clip} (${a.x.toFixed(1)}, ${a.z.toFixed(1)})${a.gone ? ' đã khuất' : ''}`; for (const a of C.all) if (a.pid) { const b = thay.get(a.pid); if (b) them('trung_nguoi', a.pid, () => `${a.pid} có hai thân: ${ta(b)} và ${ta(a)}, ${h.toFixed(1)}h`); thay.set(a.pid, a); }
    const N = [...C.people.filter((a) => a.spot && a.den), ...C.folk.filter((a) => a.seat)]; for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) if (Math.abs(N[i].x - N[j].x) + Math.abs(N[i].z - N[j].z) < 0.15) them('chung_ghe', `${N[i].pid},${N[j].pid}`, () => `${N[i].pid} [${ta(N[i])}] và ${N[j].pid} [${ta(N[j])}] ngồi chồng lên nhau, ${h.toFixed(1)}h`); if (P.mode === 'sit') for (const a of N) if (Math.hypot(a.x - P.pos.x, a.z - P.pos.z) < 0.2) them('chung_ghe', `minh,${a.pid}`, () => `${a.pid} ngồi chồng lên mình`);
    for (const [k, c] of g.chunks.loaded) { const q = S.life.cells.get(k); if (q && c.venues && q.venues !== c.venues) { them('ghe_lac', 'o', () => `ô phố ${k} đã dựng lại mà life.cells còn giữ ghế của lần trước: đánh dấu ghế bận ở bên này thì bên kia không thấy`); break; } }
    if (st.busy) them('phim_bi_giu', st.busy, () => `story.busy = ${st.busy} mãi không nhả`); dang = moi;
  };

  // ----- kích thước: lần theo mọi thuộc tính từ gốc, ghi từng Map, Set, mảng. Không chui vào phần tử của kho lớn, không chui vào three.js, DOM, dữ liệu bản đồ -----
  const BO = new Set(['w', 'old', 'world', 'nav', 'net', 'walk', 'paths', 'spots', 'nodes', 'grid', 'edges', 'byEdge', 'bake', 'bank', 'H', 'g', 'sim', 'data', 'mats', 'scene', 'camera', 'R', 'fields', 'sky', 'hud']);
  K.co = () => {
    const ra = {}, thay = new Set(), goc = { crowd: C, traffic: g.traffic, train: g.train, chunks: g.chunks, player: P, story: st, fares: g.fares, passport: g.passport, moments: g.moments, weather: g.weather, season: g.season, gio: g.hours, shell: g.shell, input: I, audio: g.audio, sim: S, bus: S.bus, nho: S.memory, dan: S.life, luu: S.save, nav: { segGrid: g.nav.grid, chunks: g.nav.chunks } }; for (const s of S.systems) goc[s.name] = s; for (const k in goc) if (k !== 'nav') thay.add(goc[k]);
    const di = (o, ten, sau) => {
      if (!o || typeof o !== 'object' || thay.has(o) || ArrayBuffer.isView(o) || o.isObject3D || o.isMaterial || o.isBufferGeometry || o.isTexture || o.isVector3 || o instanceof Node || o instanceof Worker || (window.AudioNode && o instanceof AudioNode) || (window.BaseAudioContext && o instanceof BaseAudioContext) || (o.b && o.b.tinh)) return; thay.add(o); // (có b.tinh là một thân người: soi danh sách chứa họ, không soi từng người)
      if (Array.isArray(o)) { ra[ten] = o.length; if (o.length <= 12) o.forEach((q, i) => di(q, `${ten}[${i}]`, sau + 1)); return; } if (o instanceof Map || o instanceof Set) { ra[ten] = o.size; return; } if (sau > 5) return;
      const k = Object.keys(o); if (k.length > 60) ra[`${ten}{}`] = k.length; else for (const q of k) if (sau === 0 ? !['g', 'sim', 'systems', 'by', 'world', 'R'].includes(q) : !BO.has(q)) { const v = o[q]; if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype && Object.keys(v).length > 12) ra[`${ten}.${q}{}`] = Object.keys(v).length; di(v, `${ten}.${q}`, sau + 1); }
    };
    for (const k in goc) { thay.delete(goc[k]); di(goc[k], k, 0); } return ra;
  };
  // geometry, texture còn treo trong cảnh, và số máy vẽ đang giữ
  K.ve = () => { const s = g.R.r.info.memory, q = new Set(); let n = 0; g.scene.traverse((o) => { n++; if (o.geometry) q.add(o.geometry); }); return { geometry: s.geometries, texture: s.textures, trong_canh: q.size, vat_the: n }; };
  K.veMot = () => { window.__norender = false; g.R.render(16, g.sky.exposure * (g.G.eye || 1), g.sky.night); window.__norender = true; };
  // tốc độ máy ngay lúc này: một việc tính cố định, lấy lần nhanh nhất
  const chuan = () => { let b = 1e9; for (let k = 0; k < 5; k++) { const t = performance.now(); let s = 0; const m = new Map(); for (let i = 0; i < 40000; i++) { s += Math.sin(i) * Math.hypot(i, s); m.set(i & 1023, s); } b = Math.min(b, performance.now() - t + (s === 0.5 ? 1 : 0)); } return b; };
  // sáu đoạn, đoạn nào cũng chia cho tốc độ máy đo ngay hai đầu nó, rồi lấy đoạn trung vị: máy đang có việc khác chen vào một hai đoạn thì không làm sai số
  K.doKhung = async (doan = 6, n = 150) => { const ds = []; for (let k = 0; k < doan; k++) { const L = [], c0 = chuan(); for (let i = 0; i < n; i++) { const t = performance.now(); window.__step(1, DT); L.push(performance.now() - t); if (i % 50 === 49) await nghi(); } K.khung += n; const may = (c0 + chuan()) / 2; L.sort((a, b) => a - b); ds.push({ ms: L[n >> 1], p95: L[Math.floor(n * 0.95)], may, ti: L[n >> 1] / may }); } ds.sort((a, b) => a.ti - b.ti); return ds[doan >> 1]; };

  // ----- việc của một chặng -----
  const chu = () => document.querySelectorAll('#quan .mon button');
  K.viec = {
    async dao(s = 60) { for (let t = 0; t < s; t += 6) { g.cam.yaw += (r() - 0.5) * 2; K.phim(r() < 0.3 ? 'w^' : 'w'); await K.buoc(6); } K.phim(); nho('dao'); },
    async xe(s = 60) { if (P.mode === 'sit') P.stand(); if (P.mode !== 'bike') K.bam('mount'); if (P.mode === 'bike') nho('xe'); for (let t = 0; t < s; t += 2) { K.phim(`w${r() < 0.3 ? 'a' : r() < 0.4 ? 'd' : ''}`); if (r() < 0.1) I.pressed.add('horn'); await K.buoc(2); } K.phim(); await K.buoc(3); if (P.mode === 'bike') K.bam('mount'); },
    async quan(s = 45) { if (P.mode === 'bike') { P.speed = 0; K.bam('mount'); } const L = B.near(P.pos.x, P.pos.z, 150).filter((e) => e.q.K.ngoi && B.mo(e.q).mo && B.gheTrong(e.q).length); if (!L.length) return nho('quan_khong_co'); const q = L[Math.floor(r() * Math.min(4, L.length))].q, [x, z] = q.out(0.4, 3); await K.toi(x, z, q.yaw + Math.PI); K.bam('interact'); await K.buoc(0.5); if (!B.ses) { B.vao(q); await K.buoc(0.5); } if (P.mode !== 'sit') return nho('quan_khong_ngoi'); nho('quan_ngoi'); if (chu().length) { chu()[Math.floor(r() * Math.min(2, chu().length))].click(); nho('quan_goi'); } await K.buoc(s); },
    async noi(cach) { if (P.mode === 'bike') { P.speed = 0; K.bam('mount'); } if (P.mode === 'sit') P.stand(); const L = [...C.people, ...C.folk].filter((a) => a.b && !a.gone && a.b.age > 12 && a.role !== 1).map((a) => [Math.hypot(a.x - P.pos.x, a.z - P.pos.z), a]).sort((p, q) => p[0] - q[0]); if (!L.length) return nho('noi_khong_ai'); const a = L[Math.floor(r() * Math.min(5, L.length))][1], f = a.yaw + 0.35; P.teleport(a.x + Math.sin(f) * 1.45, a.z + Math.cos(f) * 1.45, f + Math.PI); g.cam.snap(P); T.off.t = 0; await K.buoc(0.4); K.bam('interact'); await K.buoc(0.6); if (!T.cur) return nho('noi_khong_duoc'); nho('noi'); for (let i = 0; i < 3 && T.cur && !T.cur.c.end; i++) { await K.buoc(1.2); const p = T.cur && T.cur.c.picks.filter((q) => !q.bye); if (p && p.length) T.pick(p[Math.floor(r() * p.length)].id); } if (cach === 'xe') { K.bam('mount'); K.phim('w'); await K.buoc(4); K.phim(); if (P.mode === 'bike') { P.speed = 0; K.bam('mount'); } } else if (cach === 'tieng') { K.bam('lang'); await K.buoc(1); K.bam('lang'); } else if (cach === 'bo') { K.phim('w^'); g.cam.yaw += 2; await K.buoc(4); K.phim(); } else if (T.cur) T.pick('m_bye'); await K.buoc(5); },
    async chuyen(i, bo) { const ds = Object.values(U.run.by).filter((t) => t.cho_dien && t.cho_dien.a && !U.xong(t.id)); if (!ds.length || U.run.T) return nho('chuyen_het'); if (P.mode === 'bike') { P.speed = 0; K.bam('mount'); } if (P.mode === 'sit') P.stand(); let o = []; for (let j = 0; j < 4 && !o.length; j++) { const t = ds[(i + j) % ds.length], A = t.cho_dien.a; await K.toi(A[1], A[2]); U.thu(t.id); await K.buoc(2); const a = U.moi && U.leadA(); if (a) { P.teleport(a.x + (P.pos.x - a.x) * 0.5, a.z + (P.pos.z - a.z) * 0.5); await K.buoc(0.4); } o = [...U.offers()]; } if (!o.length) return nho('chuyen_khong_moi'); o[0].act(); nho('chuyen_nhan'); let k = 0; for (let n = 0; n < 260 && (st.busy || U.run.T); n++) { if (st.busy === 'pho') { const v = [...document.querySelectorAll('#talk button')].filter((b) => b.offsetParent); if (v.length > 1) v[Math.floor(r() * v.length)].click(); else st.talk.next(); window.__step(2, DT); K.khung += 2; await nghi(20); continue; } if (bo || k++ > 12) break; const v = U.v; if (v && v.den) { const Q = U.run.T.cho_dien[v.den]; await K.toi(Q[1], Q[2]); } else { await K.buoc(1); o = U.offers(); if (o.length) o[0].act(); } await nghi(10); } nho(U.run.T ? 'chuyen_bo_do' : 'chuyen_xong'); },
    async bang(s = 20) { for (const k of ['map', 'book', 'settings']) { K.bam(k); await K.buoc(s / 3); g.hud.close(); await K.buoc(0.5); } nho('bang'); },
    async tua(h) { st.g.jumpTo(h); nho('tua'); await K.buoc(3); },
  };
};

// ----- những kho có mức trần đã định trong mã: được phép đầy dần tới trần, không được vượt -----
const TRAN = { 'bus.log': 160, 'bus.fam': 400, 'nho.m': 230, 'dan.cells': 160, 'dan.ledger': 260, 'dan.done': 900, 'mind.M': 200, 'mind.moods': 200, 'mind.sight': 240, 'mind.hist': 60, 'mind.hubs': 4, 'mind.ties.cache': 260, 'mind.tin.list': 24, 'mind.social.met': 500, 'mind.social.rest': 200, 'shop.ghi': 70, 'talk.ring': 40, 'talk.muted': 120, 'talk.chat.so': 60, 'props.va': 40, 'props.D.lech': 400, 'nhip.fail': 300, 'nhip.turn': 400, 'surface.ground.cells': 901, 'duongdi.p': 4803, 'duongdi.haunt': 61, 'traffic.walkers': 400, 'traffic.pool': 400,
  // mấy sổ dài theo số phố, số quán đã ghé hay số câu có trong kho thoại, chứ không theo giờ chơi
  'surface.ground.byRoad': 8154, 'shop.khach.luc': 401, 'talk.chat.noi': 261, 'talk.chat.lan': 900, 'shop.dan{}': 400, 'luu.old.shop.r{}': 71, 'luu.old.duongdi.n': 61,
  // giấy nháp, mỗi lần dùng lại xoá: xe quanh mình, mốc đang thấy trên bản đồ; và số trường của một người đang được gọi vào quán
  'traffic.L': 80, 'chunks.loaded': 130, 'sound.ek': 61, 'shell.map.hits': 80, 'shop.khach.re[0].a{}': 160, 'shop.khach.re[1].a{}': 160, 'shop.khach.re[2].a{}': 160 };
export { TRAN };

const PHO = [[60, -650], [163, -412], [241, -546], [-90, -580], [-108, -468], [109, 366], [-143, 616], [40, -800], [-199, 800], [118, -735], [-1200, -240], [-30, -600], [60, -300], [150, -640], [-600, -500], [-40, 60]];

async function ngam(o) {
  const { browser, url, close } = await launch(o.dist || 'dist', ['--enable-precise-memory-info']), cx = await browser.newContext({ viewport: { width: 480, height: 270 } }), page = await cx.newPage(), er = []; let bad = 0; const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) bad++; return c; };
  page.on('pageerror', (e) => er.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') er.push(m.text().slice(0, 400)); }); await page.addInitScript(TRUOC, +(o.hat || 1));
  const cdp = await cx.newCDPSession(page); await cdp.send('Performance.enable'); await cdp.send('Debugger.enable');
  // canh trang treo cứng: việc đang chạy mà trang không đáp nổi một phép tính trong một phút thì bấm dừng, đọc xem nó quay ở hàm nào, báo đỏ rồi thôi
  const ngu = (ms) => new Promise((r) => setTimeout(r, ms)); let treo = null;
  const canh = async (p) => { let xong = false; p.then(() => (xong = true), () => (xong = true)); while (!xong) { await Promise.race([p.catch(() => 0), ngu(5000)]); if (xong) break; if (await Promise.race([cdp.send('Runtime.evaluate', { expression: '1' }), ngu(60000).then(() => 'im')]) !== 'im') continue; const q = new Promise((r) => cdp.once('Debugger.paused', r)); cdp.send('Debugger.pause').catch(() => 0); const e = await Promise.race([q, ngu(30000)]); treo = e ? e.callFrames.slice(0, 5).map((f) => f.functionName || '?').join(' ← ') : 'không dừng được để xem'; throw new Error('TREO'); } return p; };
  try {
    await page.goto(`${url}?shot&lang=vi&dpr=1&q=${o.q || 'medium'}&at=${PHO[0]}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 100000 }); await page.evaluate(TRANG); await page.evaluate(() => window.__freeze()); if (o.them) await page.evaluate(fs.readFileSync(o.them, 'utf8'));
    const phut = +(o.phut || 120), t0 = Date.now(), moc = [], dinh = [], choi = () => page.evaluate(() => (window.SOAK.khung * 0.05) / 60);
    // chỗ mốc: phố Hàng Buồm, chín giờ sáng, trời quang, đứng yên. Đo xong mới chơi tiếp
    const doMoc = async () => {
      await canh(page.evaluate(async ([x, z]) => { const { g } = SOAK, P = g.player; g.hud.close(); SOAK.phim(); if (P.mode === 'sit') P.stand(); if (P.mode === 'bike') { P.speed = 0; SOAK.bam('mount'); } await SOAK.toi(x, z); g.story.g.jumpTo(9); g.weather.pinned = false; g.weather.jump('clear'); g.weather.left = 600; g.weather.wet = g.weather.puddle = 0; for (let i = 0; i < 300 && g.chunks.missingNear(x, z, g.chunks.q.view)[0]; i++) { await SOAK.buoc(0.2); await new Promise((r) => setTimeout(r, 30)); } await SOAK.buoc(20); SOAK.veMot(); }, PHO[0]));
      const kh = await page.evaluate(() => SOAK.doKhung()); for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage'); const { metrics } = await cdp.send('Performance.getMetrics'), m = Object.fromEntries(metrics.map((q) => [q.name, q.value])), d = await page.evaluate(() => ({ ve: SOAK.ve(), co: SOAK.co(), nguoi: SOAK.g.crowd.all.length, xe: SOAK.g.traffic.agents.length, o: SOAK.g.chunks.loaded.size, luu: (localStorage.getItem('hn-life-v1') || '').length }));
      const q = { phut: await choi(), heap: m.JSHeapUsedSize / 1048576, dom: m.Nodes, nghe: m.JSEventListeners, ...kh, ...d }; moc.push(q); console.log(`   mốc ${q.phut.toFixed(0)} phút: heap ${q.heap.toFixed(1)} MB · geometry ${q.ve.geometry} · texture ${q.ve.texture} · DOM ${q.dom} · nghe ${q.nghe} · khung ${q.ms.toFixed(2)} ms (p95 ${q.p95.toFixed(1)}, máy ${q.may.toFixed(1)}) · ${q.nguoi} người ${q.xe} xe ${q.o} ô · sổ lưu ${(q.luu / 1024).toFixed(1)} KB · ${((Date.now() - t0) / 1000).toFixed(0)}s thật`); };
    await doMoc(); let c = 0; const MOI = 8; // cứ tám chặng về mốc một lần
    while (await choi() < phut) {
      const [x, z] = PHO[(c * 5 + 3) % PHO.length]; const viec = await canh(page.evaluate(async ([c, x, z]) => { const moc = [], ghi = (k) => { moc.push(`${k} ${(window.__ton[0] / Math.max(1, window.__ton[1])).toFixed(1)}×${window.__ton[1]}`); window.__ton = [0, 0]; }; window.__ton = [0, 0];
        const { g, viec: V } = SOAK, W = g.weather; await SOAK.toi(x, z, c); if (c % 3 === 1) { W.pinned = false; W.jump('pour'); W.left = 200; } else if (c % 3 === 2) { W.pinned = false; W.jump('after'); W.left = 120; } ghi('nhảy');
        if (c % 2) await V.xe(); else await V.dao(); ghi('đi'); await V.quan(c % 4 === 0 ? 70 : 25); ghi('quán'); if (c % 5 === 2) await V.bang(); if (c % 4 !== 3) g.player.stand(); await V.noi([null, 'xe', 'tieng', 'bo'][c % 4]); ghi('nói'); if (c % 3 === 0) await V.chuyen(c / 3, c % 2 === 1); ghi('chuyện'); if (c % 4 === 1) await V.tua((g.sky.hours + 3.5) % 24); return moc.join(' · '); }, [c, x, z])); if ('noi' in o) console.log(`   chặng ${c} (${x}, ${z}) ${((Date.now() - t0) / 1000).toFixed(0)}s, ms mỗi khung × số khung: ${viec}`);
      // vẽ một khung ở chỗ mới cho máy vẽ nạp, để lúc gỡ ô phố thì thấy nó có bỏ không
      dinh.push(await page.evaluate(() => { SOAK.veMot(); return { co: SOAK.co(), ve: SOAK.ve(), phut: (SOAK.khung * 0.05) / 60 }; })); c++; if (er.length > 40) break; if (c % MOI === 0) await doMoc();
    }
    await doMoc(); const kq = await page.evaluate(() => ({ dem: SOAK.dem, vo: [...window.__vo], khung: SOAK.khung, ket: SOAK.ket, han: SOAK.HAN, bus: SOAK.S.bus.dropped, gio: SOAK.S.clock.t / 60 })), A = moc[1] || moc[0], Z = moc[moc.length - 1], pt = (a, b) => `${a.toFixed(1)} → ${b.toFixed(1)}`;
    console.log(`\nchơi ${Z.phut.toFixed(0)} phút, ${c} chặng: ${Object.entries(kq.dem).map(([k, v]) => `${k} ${v}`).join(' · ')}`); if (o.ghi) fs.writeFileSync(o.ghi, JSON.stringify({ moc, dinh, kq, er }));
    // ----- chấm: so mốc thứ nhì (đã nóng máy) với mốc cuối -----
    for (const k of ['quan_ngoi', 'noi', 'xe', 'chuyen_nhan', 'bang', 'tua']) ok(kq.dem[k] > 0, `bài có làm thật việc "${k}" (${kq.dem[k] || 0} lần)`);
    ok(!er.length, `không lỗi trong trang${er.length ? `: ${[...new Set(er)].slice(0, 5).join(' | ')}` : ''}`); ok(!kq.vo.length, `không khung nào vỡ giữa chừng${kq.vo.length ? `: ${kq.vo.map(([k, n]) => `${n}/${kq.khung} khung ${k.slice(0, 260)}`).join(' | ')}` : ''}`); const gio = Math.max(0.2, (Z.phut - A.phut) / 60);
    ok((Z.heap - A.heap) / gio < 8, `bộ nhớ JS không phình quá 8 MB mỗi giờ chơi (${pt(A.heap, Z.heap)} MB, ${((Z.heap - A.heap) / gio).toFixed(1)} MB/giờ)`);
    { /* số geometry nhấp nhô theo số ô phố đang nạp (190 lúc 81 ô, 250 lúc 86 ô), nên so đáy với đáy: rò thật thì đáy cứ dâng */ const day = (L) => Math.min(...L.map((d) => d.ve.geometry)), G = moc.slice(1), h = Math.max(1, Math.floor(G.length / 2)), d0 = day(G.slice(0, h)), d1 = day(G.slice(-h)); ok(d1 <= d0 * 1.1 + 10, `số geometry không dâng (đáy nửa đầu ${d0}, đáy nửa sau ${d1}; cao nhất ${Math.max(...G.map((d) => d.ve.geometry))})`); } ok(Z.ve.texture <= A.ve.texture + 6, `số texture về lại như cũ (${pt(A.ve.texture, Z.ve.texture)})`); ok(Z.ve.vat_the <= A.ve.vat_the * 1.1 + 10, `số vật trong cảnh về lại như cũ (${pt(A.ve.vat_the, Z.ve.vat_the)})`);
    ok(Z.dom <= A.dom * 1.15 + 150, `nút DOM không phình (${pt(A.dom, Z.dom)})`); ok(Z.nghe <= A.nghe * 1.15 + 20, `người nghe sự kiện không phình (${pt(A.nghe, Z.nghe)})`); ok(Z.ti <= A.ti * 1.3, `khung cuối không chậm hơn khung đầu quá 30% (${pt(A.ms, Z.ms)} ms, đã chia tốc độ máy: ${pt(A.ti, Z.ti)})`);
    // kho: có trần thì không vượt trần; không có trần thì so các lần về mốc (cùng chỗ, cùng giờ), đỉnh từng phần tư phiên không được cứ thế leo. Chỉ báo khi thêm quá 40 mục trong cả phiên: dưới mức ấy là nhãn bản đồ, là sự kiện cuối cùng, không phải rò
    const n = moc.length, dinhCua = (k, a, b) => Math.max(0, ...moc.slice(Math.floor(n * a), Math.ceil(n * b)).map((d) => d.co[k] || 0)), ten = new Set([...dinh, ...moc].flatMap((d) => Object.keys(d.co))), leo = [], vuot = []; for (const k of ten) { const m = Math.max(...[...dinh, ...moc].map((d) => d.co[k] || 0)); if (TRAN[k]) { if (m > TRAN[k]) vuot.push(`${k} ${m} > ${TRAN[k]}`); continue; } const [q1, q2, q3, q4] = [0, 0.25, 0.5, 0.75].map((a) => dinhCua(k, a, a + 0.25)); if (q4 > q3 && q3 > q2 && q4 > q1 + 40) leo.push(`${k} ${q1}→${q2}→${q3}→${q4}`); }
    ok(!vuot.length, `kho có trần thì không vượt trần (${Object.keys(TRAN).filter((k) => ten.has(k)).length}/${Object.keys(TRAN).length} kho có trần gặp trong ${ten.size} kho)${vuot.length ? `: ${vuot.join(', ')}` : ''}`); ok(!leo.length, `không kho nào cứ leo mãi${leo.length ? `: ${leo.join(', ')}` : ''}`); ok(Z.luu < 250 * 1024, `sổ lưu dưới 250 KB (${(Z.luu / 1024).toFixed(1)} KB)`);
    for (const k in kq.han) { const L = kq.ket[k]; ok(!L, `không có "${k}" quá ${kq.han[k]} giây${L ? `: ${L.n} lần, lâu nhất ${L.lau} giây. Ví dụ: ${L.vd.join(' · ')}` : ''}`); }
  } catch (e) { if (!treo) throw e; ok(false, `trang treo cứng, vòng lặp không thoát ở: ${treo}`); } finally { await Promise.race([close(), ngu(8000)]); }
  console.log(bad ? `\n${bad} điều chưa đạt` : '\nĐạt cả'); return bad;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit((await ngam(Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split(/=(.*)/s))))) ? 1 : 0);
