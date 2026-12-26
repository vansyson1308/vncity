// Đo máy thật cho vòng 9: chỉ được nạp khi mở game bằng ?qc=r9 (main.js gọi import() đúng một lần). Không bật thì không tải tệp này, không có gì chạy thêm mỗi khung.
// Không đổi luật chơi, chất lượng, giờ giấc hay hội thoại. Không gửi mạng: kết quả chỉ ra khỏi máy khi người chơi tự lưu tệp hoặc tự chép.
// Không ghi tên, vị trí GPS, lời thoại, bản lưu, chuỗi nhận dạng trình duyệt hay mã máy. Không chép đường dẫn: chỉ đọc bốn tham số biết trước (thamSo), mỗi cái là số hoặc một chữ trong danh sách; tham số lạ rơi hết.
import { TUYEN } from '../world/gen/pho_co.js';
import { lang } from '../ui/i18n.js';

export const GIAO_THUC = 'vncity-r9/2';
const N = 36000, NGAY_DAU = 8000, CUA_SO = 60000; // vòng đệm: 10 phút ở 60 hình một giây; 8 giây đầu sau khi vào game tính riêng là lúc nạp; cửa sổ đầu, cuối dài một phút
const DOAN = ['bo_ho', 'hang_dao', 'hang_ngang', 'hang_duong', 'dong_xuan', 'noi_khac'], MUC = ['low', 'medium', 'high'];
const CHU = {
  vi: { nut: 'Đo', dang: 'Đang đo', luu: 'Lưu tệp', chep: 'Chép', dong: 'Đóng', lai: 'Đo lại từ đầu', xong: 'Đã chép. Dán vào tin nhắn là gửi được.', hong: 'Máy không cho chép tự động. Bôi đen ô dưới rồi chép tay.', kin: 'Số đo chỉ nằm trên máy này. Không gửi đi đâu.', chua: 'Chưa đủ khung hình. Vào chơi một lúc rồi mở lại.', di: 'Lúc đang đi', thieu: 'chưa đủ mẫu, đi thêm ít nhất 30 giây', de: 'Đo quá lâu, phần đầu đã bị ghi đè.' },
  en: { nut: 'Test', dang: 'Measuring', luu: 'Save file', chep: 'Copy', dong: 'Close', lai: 'Start over', xong: 'Copied. Paste it into a message to send it.', hong: 'This device blocked copying. Select the box below and copy it by hand.', kin: 'The numbers stay on this device. Nothing is sent.', chua: 'Not enough frames yet. Play for a while, then open this again.', di: 'While moving', thieu: 'not enough samples, keep moving for 30 seconds or more', de: 'Long session: the earliest part was overwritten.' },
};
const DU_KHUNG = 600, DU_GIAY = 30, NHAY = 1.5, CHAM = 0.3; // di chuyển: đủ mẫu khi có 600 khung và 30 giây; một khung game không đi quá 1,5 m, quá là bị dời chỗ; dưới 0,3 m/s coi như đứng
const tron = (v) => Math.round(v * 10) / 10;
export function thongKe(a) {
  if (!a.length) return null; const s = Float32Array.from(a).sort(), p = (q) => tron(s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)]); let tong = 0, t50 = 0, n100 = 0; for (const v of s) { tong += v; if (v > 50) t50++; if (v > 100) n100++; }
  return { khung: s.length, giay: tron(tong / 1000), p50: p(0.5), p95: p(0.95), p99: p(0.99), tren_50ms_phan_tram: tron((100 * t50) / s.length), tren_100ms_lan: n100, dai_nhat: tron(s[s.length - 1]) };
}
// nhãn một khung: bit 0-2 đoạn phố, 4-5 loại (0 chơi, 1 nạp, 2 gián đoạn), 6 đang di chuyển, 7 đang đi xe
export const nhanKhung = (doan, loai, di, xe) => doan | (loai << 4) | (di ? 64 : 0) | (xe ? 128 : 0);
// buoc: mét Minh đi được từ khung vẽ trước; ms: khung ấy dài bao lâu. Game không bao giờ tiến quá 50 ms một khung nên máy chậm vẫn so theo 50 ms
export const dangDi = (buoc, ms, ban) => !ban && buoc <= NHAY && buoc >= (CHAM * Math.min(Math.max(ms, 1), 50)) / 1000;
// gộp vòng đệm thành số. n: tổng khung đã ghi, có thể hơn dung lượng đệm
export function tongHop(dt, t, nhan, n) {
  const N = dt.length, m = Math.min(n, N), choi = [], theo = DOAN.map(() => []), nap = [], gian = [], dau = [], cuoi = [], di = [], bo = [], xe = [], o = (q) => (n - m + q) % N, loai = (i) => (nhan[i] >> 4) & 3; let t1 = 0, t2 = 0; for (let q = 0; q < m; q++) { const i = o(q); if (!loai(i)) { if (!t1) t1 = t[i]; t2 = t[i]; } }
  for (let q = 0; q < m; q++) { const i = o(q), k = loai(i), v = dt[i]; if (k === 2) gian.push(tron(v)); else if (k === 1) nap.push(v); else { choi.push(v); theo[nhan[i] & 7].push(v); if (t[i] - t1 < CUA_SO) dau.push(v); if (t2 - t[i] < CUA_SO) cuoi.push(v); if (nhan[i] & 64) { di.push(v); (nhan[i] & 128 ? xe : bo).push(v); } } }
  const mau = (a) => { const k = thongKe(a); return k && { du_mau: k.khung >= DU_KHUNG && k.giay >= DU_GIAY, ...k }; }, de = Math.max(0, n - N);
  return { bi_ghi_de: de, phut_dau_tinh_tu: de ? 'dau_phan_con_giu' : 'dau_phien', choi: thongKe(choi), di_chuyen: { can: { khung: DU_KHUNG, giay: DU_GIAY }, du_mau: false, ...mau(di), di_bo: mau(bo), di_xe: mau(xe) }, phut_dau: thongKe(dau), phut_cuoi: thongKe(cuoi), theo_doan: Object.fromEntries(DOAN.map((d, i) => [d, thongKe(theo[i])]).filter((e) => e[1])), nap_ban_dau: thongKe(nap), khoang: gian.slice(0, 50) };
}
// chỉ những tham số đổi được số đo, và chỉ giá trị hợp lệ
export function thamSo(chuoi) { const p = new URLSearchParams(chuoi), trong = (k, ds) => (ds.includes(p.get(k)) ? p.get(k) : null), so = (k, a, b) => { const v = p.get(k), n = Number(v); return v && Number.isFinite(n) && n >= a && n <= b ? n : null; }; return { qc: trong('qc', ['r9']), q: trong('q', MUC), dpr: so('dpr', 0.1, 4), lang: trong('lang', ['vi', 'en']) }; }
const doanO = (x, z) => { let b = 5, bd = 14 * 14; for (let k = 0; k < TUYEN.length; k++) { const p = TUYEN[k].p; for (let i = 0; i < p.length - 2; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], u = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz))), d = (p[i] + dx * u - x) ** 2 + (p[i + 1] + dz * u - z) ** 2; if (d < bd) { bd = d; b = k + 1; } } } return b === 5 && x > -160 && x < 190 && z > -400 && z < 420 ? 0 : b; };

export class DoMay {
  constructor(g) {
    this.g = g; this.dt = new Float32Array(N); this.t = new Float64Array(N); this.nhan = new Uint8Array(N); this.n = 0; this.moc = []; this.t0 = performance.now(); this.truoc = 0; this.vao = 0; this.ngat = ''; this.doan = 5; this.loai = { an_tab: 0, mat_webgl: 0 }; this.thieu = false; this.mo = false; this.px = this.pz = 0; this.cho = null; this.tien = g.passport.money;
    // khung nào game thật sự vẽ thì mới tính, theo đồng hồ thật; một khung vẽ nhiều lượt vẫn là một
    const R = g.R, ve = R.render.bind(R); let raf = -1; const nhip = () => { raf = -1; }; R.render = (...a) => { ve(...a); if (raf === -1) { raf = requestAnimationFrame(nhip); this.khung(performance.now()); } };
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.ngat = 'an_tab'; this.loai.an_tab++; } this.ghi(document.hidden ? 'an_tab' : 'hien_lai'); }); // tắt màn hình, chuyển ứng dụng cũng vào đây
    const cv = R.r.domElement; cv.addEventListener('webglcontextlost', () => { this.ngat = 'mat_webgl'; this.loai.mat_webgl++; this.ghi('mat_webgl'); }); cv.addEventListener('webglcontextrestored', () => { this.ngat = 'mat_webgl'; this.ghi('co_lai_webgl'); });
    setInterval(() => this.xem(), 1000); this.giaoDien();
  }
  ghi(viec, them) { if (this.moc.length < 400) this.moc.push({ giay: tron((performance.now() - this.t0) / 1000), viec, doan: DOAN[this.doan], ...them }); }
  khung(t) {
    const d = t - this.truoc; this.truoc = t; if (!this.vao) { if (this.g.G.started) { this.vao = t; this.ghi('vao_game'); } return; }
    const i = this.n++ % N, k = this.ngat ? 2 : t - this.vao < NGAY_DAU ? 1 : 0; this.ngat = ''; this.dt[i] = d; this.t[i] = t;
    // đang đi thật: Minh có dời chỗ từ khung trước, không mở bản đồ hay bảng nào, không đang nghe chuyện, trò chuyện, chuyển cảnh, không mở ô Đo
    const g = this.g, P = g.player, buoc = Math.hypot(P.pos.x - this.px, P.pos.z - this.pz); this.px = P.pos.x; this.pz = P.pos.z; this.nhan[i] = nhanKhung(this.doan, k, dangDi(buoc, d, this.mo || !!g.hud.modal || !!g.story.busy || document.body.classList.contains('chatting')), P.mode === 'bike');
  }
  // mỗi giây một lần, ngoài vòng vẽ
  xem() {
    const g = this.g, P = g.player.pos, d = doanO(P.x, P.z); if (!this.vao) return; if (d !== this.doan) { this.doan = d; this.ghi('sang_doan'); }
    const C = g.chunks, S = 128, b = g.world.bounds, i = Math.floor((P.x - b.x0) / S), j = Math.floor((P.z - b.z0) / S); let thieu = false; if (C.loaded && i >= 0 && j >= 0 && i < g.world.nx && j < g.world.nz) thieu = !C.loaded.has(i * 1000 + j); if (thieu !== this.thieu) { this.thieu = thieu; this.ghi(thieu ? 'thieu_o_pho' : 'du_o_pho'); }
    const cho = !!(g.hours.on && g.hours.on.cho_dem); if (cho !== this.cho) { this.cho = cho; this.ghi(cho ? 'cho_dem_mo' : 'cho_dem_dong'); } const m = g.passport.money; if (m !== this.tien) { this.ghi('giao_dich', { doi: m - this.tien }); this.tien = m; }
    if (this.nut) this.nut.setAttribute('aria-label', `${CHU[lang()].dang}, ${Math.round((performance.now() - this.vao) / 1000)} s`);
  }
  ketQua() {
    const g = this.g, q = g.R.q, tep = document.querySelector('script[type=module][src]'), sm = Math.min(screen.width, screen.height), ten = tep ? tep.src.split(/[?#]/)[0].split('/').pop() : '', ql = q.name || String(g.G.quality || ''), { khoang, ...so } = tongHop(this.dt, this.t, this.nhan, this.n);
    return { giao_thuc: GIAO_THUC, ban: /^index-[\w-]+\.js$/.test(ten) ? ten : 'dev', tham_so: thamSo(location.search), may: { loai: matchMedia('(pointer: coarse)').matches ? (sm < 600 ? 'dien_thoai' : 'may_tinh_bang') : 'may_tinh', man_hinh: [innerWidth, innerHeight], ti_le_diem: tron(devicePixelRatio) }, cai_dat: { chat_luong: MUC.includes(ql) ? ql : null, dpr_dang_ve: tron(g.R.r.getPixelRatio()), fov: g.camera.fov, ngon_ngu: lang() }, giay_do: tron((performance.now() - (this.vao || this.t0)) / 1000),
      ...so, gian_doan: { ...this.loai, khoang_ms: khoang }, moc: this.moc };
  }
  giaoDien() {
    const el = (t, css, chu) => { const e = document.createElement(t); e.style.cssText = css; if (chu) e.textContent = chu; return e; }, C = () => CHU[lang()], KIEU = 'min-width:44px;min-height:44px;border:0;border-radius:22px;padding:0 16px;font:600 14px/1.2 inherit;background:#e9dfc8;color:#1b1f2a;', nut = (this.nut = el('button', 'position:fixed;z-index:60;width:44px;height:44px;border:0;padding:0;background:none;display:grid;place-items:center;touch-action:manipulation;')); nut.id = 'qc-nut'; nut.append(el('span', 'font:600 11px/1 system-ui;color:#fff;background:rgba(27,31,42,.72);border-radius:11px;padding:6px 8px;', C().nut)); document.body.append(nut);
    // đứng vào khoảng trống giữa hai cụm nút trên cùng, không đè nút nào
    const dat = () => { const a = document.getElementById('topleft'), b = document.getElementById('topright'), A = a && a.getBoundingClientRect(), B = b && b.getBoundingClientRect(); let p = innerWidth / 2; if (A && B && A.width && B.width) { const l = Math.max(A.right, ...[...a.children].map((e) => e.getBoundingClientRect().right)), r = B.left; if (r - l >= 44) p = Math.max(l + 22, Math.min(r - 22, (l + r) / 2)); } nut.style.left = `${p - 22}px`; nut.style.top = `calc(env(safe-area-inset-top, 0px) + ${A && A.width ? Math.max(0, A.top - 2) : 8}px)`; }; dat(); addEventListener('resize', dat); setInterval(dat, 2000);
    const bang = el('div', 'position:fixed;inset:0;z-index:61;display:none;place-items:center;background:rgba(10,12,18,.6);padding:12px;'), hop = el('div', 'background:#fbf5e6;color:#1b1f2a;border-radius:18px;padding:16px;width:min(420px,100%);max-height:calc(100% - 8px);overflow:auto;font:14px/1.45 system-ui;box-sizing:border-box;'), dong = el('p', 'margin:0 0 10px;white-space:pre-line;'), o = el('textarea', 'width:100%;height:88px;box-sizing:border-box;font:11px/1.3 monospace;user-select:text;-webkit-user-select:text;'), hang = el('div', 'display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0;'), bao = el('p', 'margin:8px 0 0;min-height:1.4em;'); bang.id = 'qc-bang'; o.readOnly = true; o.id = 'qc-json'; hop.append(dong, o, hang, bao); bang.append(hop); document.body.append(bang);
    const N1 = (id, f) => { const b = el('button', KIEU, C()[id]); b.id = `qc-${id}`; b.addEventListener('click', f); hang.append(b); return b; }, dongLai = () => { bang.style.display = 'none'; this.mo = false; }; let chu = '';
    N1('luu', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([chu], { type: 'application/json' })); a.download = `vncity-r9-${Date.now().toString(36)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }); N1('chep', async () => { try { await navigator.clipboard.writeText(chu); bao.textContent = C().xong; } catch { o.focus(); o.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* máy chặn */ } bao.textContent = ok ? C().xong : C().hong; } }); N1('lai', () => { this.n = 0; this.moc.length = 0; this.t0 = performance.now(); this.vao = 0; this.loai = { an_tab: 0, mat_webgl: 0 }; dongLai(); }); N1('dong', dongLai);
    nut.addEventListener('click', () => { const k = this.ketQua(), c = k.choi, d = k.di_chuyen, dong1 = (v) => `p50 ${v.p50} · p95 ${v.p95} · p99 ${v.p99} ms · ${v.khung} · >50 ms ${v.tren_50ms_phan_tram}% · >100 ms ${v.tren_100ms_lan}`; this.mo = true; chu = JSON.stringify(k); o.value = chu; bao.textContent = C().kin; dong.textContent = c ? `${dong1(c)}\n${C().di}: ${d.khung ? dong1(d) : ''}${d.du_mau ? '' : ` ${C().thieu}`}${k.bi_ghi_de ? `\n${C().de}` : ''}` : C().chua; bang.style.display = 'grid'; }); for (const e of ['keydown', 'keyup']) bang.addEventListener(e, (v) => v.stopPropagation());
  }
}
