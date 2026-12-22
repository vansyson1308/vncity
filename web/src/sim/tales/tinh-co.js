// Tình cờ: những việc vài chục giây, lấy người đang có sẵn ngoài phố làm vai, có nguyên nhân có sẵn (vừa tạnh mưa, mây vừa che, vừa trả tiền...). Bỏ qua thì tự xong.
// Mỗi việc: tim(e) tìm nguyên nhân và vai, trả về ứng viên cho đạo diễn (nhip.js) hoặc null · mo(e, u) bắt đầu, false là thôi · buoc(dt, e, u) trả về tên kết khi xong ·
//   moi(e, u) việc làm được ngay (phím E): [{ d, chu: [vi, en], act }] · dong(e, u) dọn dẹp. e là tay nắm do tales.js đưa (tools/tales_tinhco.mjs có bản giả để thử bằng Node).
const NOI = { hang: ['🍵', 'Hàng nước', 'Stall keeper'], khach: ['🙂', 'Khách', 'Customer'], may: ['📷', 'Người cầm máy ảnh', 'Photographer'], gia: ['🧳', 'Người khách', 'Visitor'], xe: ['🏍️', 'Người dắt xe', 'Rider'], dn: ['♻️', 'Đồng nát', 'Scrap collector'], bm: ['🥖', 'Bánh mì', 'Bread seller'], qua: ['🚶', 'Người sang đường', 'Pedestrian'] };
const xa = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const di = (a) => a.trip && !a.mate && !a.vendor && !a.kid && !a.tc && !a.gone && !a.re && !(a.pause > 0) && !(a.trip.wait > 0) && !a.sat;
const nguoiBan = (e, x, z, r) => { let b = null, d = r; for (const f of e.folk()) if ((f.role === 1 || f.role === 3) && !f.tc) { const q = Math.hypot(f.x - x, f.z - z); if (q < d) { d = q; b = f; } } return b; };
const ung = (e, a, moi, them) => ({ x: a.x, z: a.z, d: e.d(a), moi, thay: e.thay(a.x, a.z), quen: e.quen(a.pid), a, ...them });
const dung = (a, clip, look, turn = 1) => { a.re = { t: 999, v: 0, clip, look, turn }; }, tha = (a) => { if (a) { a.re = null; a.tc = null; } };

// ba việc cùng một động tác: bê hộ một chồng ghế từ chỗ này sang chỗ kia trước khi hết giờ
const beGhe = (o) => ({
  mo(e, u) { u.t = 0; u.pha = 0; u.ban.tc = o.id; e.vat('ghe', { mon: 'chong_ghe', x: u.x, z: u.z, yaw: 0.4, them: { n: 5, mau: u.mau } }); e.noi(u.ban, NOI.hang, o.goi); return true; },
  buoc(dt, e, u) {
    u.t += dt; const p = e.p(); if (u.pha === 2) { if ((u.t2 += dt) < 5) return null; return 'giup'; }
    if (u.pha === 1 && Math.hypot(p.x - u.x, p.z - u.z) > 45) { e.mang(null); return 'bo'; } // đi luôn với chồng ghế thì người ta chạy theo lấy lại
    if (u.pha === 0 && (u.t > o.lau || Math.hypot(p.x - u.x, p.z - u.z) > 50)) { e.vat('ghe', { mon: 'chong_ghe', x: u.dx, z: u.dz, yaw: 0.2, them: { n: 5, mau: u.mau } }); return 'tu_xong'; } return u.pha === 1 && u.t > 120 ? (e.mang(null), 'bo') : null; },
  moi(e, u) { if (u.pha === 0) return [{ d: e.d(u), r: 2.3, chu: ['Bê hộ chồng ghế', 'Carry the stools'], act: () => { u.pha = 1; e.vat('ghe', null); e.mang('ghe', { n: 5, mau: u.mau }); e.tieng('thud'); } }]; if (u.pha === 1) return [{ d: Math.hypot(e.p().x - u.dx, e.p().z - u.dz), r: 2.6, chu: ['Đặt chồng ghế xuống', 'Put the stools down'], act: () => { u.pha = 2; u.t2 = 0; e.mang(null); e.vat('ghe', { mon: 'chong_ghe', x: u.dx, z: u.dz, yaw: 0.2, them: { n: 5, mau: u.mau } }); e.tieng('thud'); e.noi(u.ban, NOI.hang, o.xong); e.giup(u.ban, o.id); } }]; return []; },
  pin: (e, u) => (u.pha === 1 ? { x: u.dx, z: u.dz, icon: '⬇️', name: ['Đặt ghế ở đây', 'Put them here'] } : null),
  dong(e, u, kq) { if (u.ban) u.ban.tc = null; if (u.pha === 1) e.mang(null); e.vat('ghe', null); if (kq === 'giup' && o.lai) e.deLai('chong_ghe', u.dx, u.dz, 0.2, { n: 2, mau: u.mau }, o.lai); },
});
const quanh = (e, b, f, s) => { const c = Math.cos(b.yaw0), n = Math.sin(b.yaw0); return e.cho(b.x + s * c + f * n, b.z - s * n + f * c); }; // chỗ cách người bán f mét về phía trước, s mét sang bên

export const TINH_CO = [
{ id: 'o_bo_quen', nhan: ['Mưa vừa tạnh, khách đứng dậy quên cái ô', 'The rain stopped and a customer left an umbrella'],
  tim(e) { if (e.tanh() > 260 || e.mode() === 'bike' || e.rain() > 0.12) return null; for (const f of e.folk()) { if (f.role || f.kid || !f.b || f.tc || f.id === undefined) continue; const d = e.d(f); if (d < 5 || d > 32) continue; const ban = nguoiBan(e, f.x, f.z, 6); if (ban && e.r(f.pid, 1) < 0.4) return ung(e, f, e.tanh(), { ban }); } return null; },
  mo(e, u) { u.gx = u.a.x; u.gz = u.a.z; if (!e.dungDay(u.a)) return false; u.a.tc = 'o_bo_quen'; u.a.v *= 0.85; u.t = 0; u.pha = 0; const [x, z] = e.cho(u.gx + 0.3, u.gz + 0.1); u.ox = x; u.oz = z; e.vat('o', { mon: 'o_gap', x, z, yaw: 1 }); return true; },
  buoc(dt, e, u) {
    u.t += dt; if (u.pha === 3) return (u.t2 += dt) > 5 ? 'giup' : null; if (!u.goi && u.t > 5 && u.pha === 0 && e.d(u.ban) < 16) { u.goi = 1; e.noi(u.ban, NOI.hang, ['Ơ, ô của ai đây? Vừa tạnh là quên ngay.', 'Whose umbrella is this? One dry minute and it’s forgotten.']); }
    u.mat = u.a.gone || u.t > 100 || Math.hypot(u.a.x - u.gx, u.a.z - u.gz) > 90; if (u.pha === 0 && (u.mat || Math.hypot(e.p().x - u.gx, e.p().z - u.gz) > 60)) return 'bo'; if (u.pha === 1 && (u.t > 200 || (Math.hypot(e.p().x - u.gx, e.p().z - u.gz) > 75 && e.d(u.a) > 40))) return 'bo'; return null; },
  moi(e, u) {
    if (u.pha === 0) return [{ d: Math.hypot(e.p().x - u.ox, e.p().z - u.oz), r: 2.6, chu: ['Cầm ô chạy theo khách', 'Take the umbrella after its owner'], act: () => { u.pha = 1; e.vat('o', null); e.mang('o'); e.tieng('click'); } }];
    if (u.pha !== 1) return []; const o = []; if (!u.a.gone) o.push({ d: e.d(u.a), r: 3, chu: ['Trả cái ô', 'Return the umbrella'], act: () => { u.pha = 3; u.t2 = 0; e.mang(null); u.a.umbAt = 0; u.a.pause = 3; e.noi(u.a, NOI.khach, ['Ô của tôi à? Thế tôi đang cầm cái gì? À, cái báo.', 'My umbrella? Then what am I holding? Ah. A newspaper.']); e.traDo(u.a, 'cái ô'); } });
    o.push({ d: Math.hypot(e.p().x - u.ox, e.p().z - u.oz), r: 2.4, chu: ['Gửi ô lại hàng nước', 'Leave it at the stall'], act: () => { u.pha = 3; u.t2 = 0; u.gui = 1; e.mang(null); e.noi(u.ban, NOI.hang, ['Để đấy. Mưa sau ai cần thì cầm, kiểu gì nó cũng về đây.', 'Leave it there. Whoever needs it next rain can take it. It’ll be back.']); } }); return o; },
  pin: (e, u) => (u.pha === 1 ? (u.mat ? { x: u.ox, z: u.oz, icon: '🍵', name: ['Gửi ô lại hàng nước', 'Leave it at the stall'] } : { x: u.a.x, z: u.a.z, icon: '☂️', name: ['Khách quên ô', 'The umbrella’s owner'] }) : null),
  dong(e, u, kq) { if (u.a) u.a.tc = null; if (u.pha === 1) e.mang(null); e.vat('o', null); if (kq === 'bo' || u.gui) e.deLai('o_gap', u.ox, u.oz, 1, {}, 2); } },

{ id: 'cho_nang', nhan: ['Mây vừa che mặt trời, có người giơ sẵn máy', 'A cloud covered the sun and someone has a camera up'],
  tim(e) { const h = e.h(); if (h < 15 || h > 18.2 || e.rain() > 0.02 || e.may() > 300 || e.over() > 0.9) return null; for (const a of e.people()) { if (!di(a) || a.b.age < 16) continue; const d = e.d(a); if (d > 9 && d < 34 && (a.act === 'thamquan' || e.r(a.pid, 2) < 0.12)) return ung(e, a, e.may()); } return null; },
  mo(e, u) { u.t = 0; u.a.tc = 'cho_nang'; u.T = 28 + e.r(u.a.pid, 3) * 22; const s = e.nang(); u.nhin = { x: u.a.x + s.x * 30, z: u.a.z + s.z * 30 }; dung(u.a, 'phone', u.nhin); return true; },
  buoc(dt, e, u) {
    u.t += dt; if (u.a.gone) return 'bo'; if (u.xong) return (u.t2 += dt) > 6 ? u.xong : null; if (!u.goi && e.d(u.a) < 8) { u.goi = 1; e.noi(u.a, NOI.may, ['Hai phút nữa. Tôi nói câu này từ bốn giờ.', "Two more minutes. I've been saying that since four."]); }
    const nang = e.over() < 0.34; if (!nang && u.t < u.T) return null; u.t2 = 0; u.xong = u.cung ? 'giup' : 'tu_xong'; if (e.d(u.a) < 20) { if (nang) { e.tieng('shutter'); e.noi(u.a, NOI.may, u.cung ? ['Được rồi! Ba kiểu, kiểu nào cũng có vai anh.', 'Got it! Three shots. Your shoulder’s in all of them.'] : ['Được rồi!', 'Got it!']); } else e.noi(u.a, NOI.may, ['Thôi, mai. Cũng giờ này, cũng chỗ này.', 'Tomorrow, then. Same time, same spot.']); } u.hut = !nang; u.a.re = null; return null; },
  moi: (e, u) => (u.cung || u.xong ? [] : [{ d: e.d(u.a), r: 3, chu: ['Đứng chờ nắng cùng', 'Wait for the sun together'], act: () => { u.cung = 1; e.quenThem(u.a, 'cho_nang'); e.noi(u.a, NOI.may, ['Anh đứng lùi vào một tí. Bóng anh dài quá.', 'Step back a little. Your shadow’s very long.']); } }]),
  dong(e, u) { if (u.hut) e.hen(u.a, { x: u.a.x, z: u.a.z, yaw: Math.atan2(u.nhin.x - u.a.x, u.nhin.z - u.a.z), clip: 'phone', h0: 15.5, h1: 18, sau: 1, den: 3 }); tha(u.a); } },

{ id: 'nhan_ra_pho', nhan: ['Khách đứng tuổi đi ngang chỗ mình từng ở', 'An older visitor walks past where they once lived'],
  tim(e) { const h = e.h(); if (h < 8 || h > 20 || e.rain() > 0.1) return null; for (const a of e.people()) { if (!di(a) || a.b.age < 45 || (a.act !== 'thamquan' && (a.act !== 'dao' || a.b.age < 58))) continue; const d = e.d(a); if (d > 7 && d < 34 && e.r(a.pid, 4) < 0.6) return ung(e, a, 0); } return null; },
  mo(e, u) { u.t = 0; const a = u.a; a.tc = 'nhan_ra_pho'; const s = Math.sin(a.yaw), c = Math.cos(a.yaw); dung(a, 'talk', { x: a.x - s * 8 + c * 3, z: a.z - c * 8 - s * 3 }); if (a.friend) dung(a.friend, 'stand', a); u.nha = e.r(a.pid, 5) < 0.5; return true; },
  buoc(dt, e, u) { u.t += dt; if (u.a.gone) return 'bo'; if (!u.goi && u.t > 1.5 && e.d(u.a) < 13) { u.goi = 1; e.noi(u.a, NOI.gia, u.nha ? ['Đúng số này mà. Sao lại thành hàng cà phê?', 'This was the number. How is it a coffee shop now?'] : ['Đúng góc này. Hồi ấy cái cây nó bé bằng tôi.', 'This is the corner. The tree was my size back then.']); } if (u.hoi) return (u.t2 += dt) > 9 ? 'giup' : null; return u.t > 40 ? 'tu_xong' : null; },
  moi: (e, u) => (u.hoi ? [] : [{ d: e.d(u.a), r: 3, chu: ['Hỏi thăm', 'Ask about it'], act: () => { u.hoi = 1; u.t2 = 0; e.quenThem(u.a, 'nhan_ra_pho'); e.noi(u.a, NOI.gia, u.nha ? ['Tầng hai kia là chỗ tôi ngủ. Giờ người ta ngồi đấy uống cà phê trứng.', 'I used to sleep on that second floor. Now people drink egg coffee there.'] : ['Ông nhà tôi bảo không phải cây này. Hai người, hai cái cây.', 'My husband says it’s another tree. Two people, two trees.'].map((s) => (u.a.b.fem ? s : s.replace('Ông nhà tôi', 'Bà nhà tôi').replace('My husband', 'My wife')))); } }]),
  dong(e, u, kq) { if (u.a.friend) u.a.friend.re = null; if (kq === 'giup') e.hen(u.a, { x: u.a.x, z: u.a.z, yaw: u.a.yaw, clip: 'stand', h0: 17, h1: 20.5, sau: 0.05, den: 1 }); tha(u.a); } },

{ id: 'sang_duong', nhan: ['Có người đứng mãi ở mép đường chưa dám sang', 'Someone has been stuck at the kerb, afraid to cross'],
  tim(e) { const h = e.h(); if (h < 7 || h > 21.5 || e.mode() !== 'walk') return null; for (const a of e.people()) { if (!di(a) || a.path.foot || a.path.r.closed || a.path.r.w < 6) continue; const d = e.d(a); if (d > 4 && d < 26 && (a.b.foreign || a.b.old || e.r(a.pid, 6) < 0.1)) return ung(e, a, 0); } return null; },
  mo(e, u) { u.t = 0; u.a.tc = 'sang_duong'; const q = e.duong(u.a); u.ben = Math.sign(q.lat) || 1; u.w = q.w; u.pha = 0; dung(u.a, 'stand', e.benKia(u.a)); return true; },
  buoc(dt, e, u) {
    const a = u.a; u.t += dt; if (a.gone) return 'bo'; const p = e.p(), q = e.duong(a, p), v = e.v(); if (!u.goi && u.t > 2 && e.d(a) < 10) { u.goi = 1; e.noi(a, NOI.qua, a.b.foreign ? ['Anh sang à? Anh sang thì tôi sang.', 'Are you crossing? I’ll cross if you cross.'] : ['Xe nó đông thế này. Hay đợi thêm tí nữa.', 'So many bikes. Maybe I’ll wait a bit longer.']); }
    if (u.pha === 0) { if (a.re) a.re.look = Math.floor(u.t / 1.6) % 2 ? e.benKia(a) : e.docDuong(a, Math.floor(u.t / 3.2) % 2); if (Math.abs(q.lat) < u.w / 2 && e.d(a) < 7.5 && v > 0.3 && v < 3.4) { u.pha = 1; a.re = null; u.g = e.theo(a); return null; } if (u.t > 45 || e.d(a) > 45) { e.sangBen(a); return 'tu_xong'; } return null; }
    if (u.pha === 1) { if (v > 3.8) u.nhanh = (u.nhanh || 0) + dt; else u.nhanh = 0; if (u.nhanh > 0.8 || e.d(a) > 11) { e.thoiTheo(a); u.pha = 0; u.t = 20; dung(a, 'stand', e.benKia(a)); return null; } if (q.lat * u.ben < 0 && Math.abs(q.lat) > u.w / 2 + 0.2 && e.d(a) < 2.6) { e.thoiTheo(a); u.pha = 2; u.t2 = 0; a.pause = 2.5; e.noi(a, NOI.qua, ['Tôi chỉ đi theo anh thôi. Hoá ra đi chậm là xong.', 'I was just following you. Turns out slow is the trick.']); e.giup(a, 'sang_duong'); } return u.t > 120 ? 'bo' : null; }
    return (u.t2 += dt) > 5 ? 'giup' : null; },
  moi: () => [], goiY: (e, u) => (u.pha === 0 && e.d(u.a) < 5 ? ['Cứ sang đường thật chậm, họ sẽ đi theo', 'Just cross slowly. They’ll follow'] : null),
  dong(e, u) { if (u.a.mate) e.thoiTheo(u.a); tha(u.a); } },

{ id: 'tra_thua', nhan: ['Quán đông, người bán thối nhầm', 'A busy stall, and the change was wrong'],
  tim(e) { const m = e.mua(); if (!m || m.xong || e.now() - m.t > 25 || e.now() - m.t < 3 || !m.ban) return null; let n = 0; for (const f of e.folk()) if (xa(f, m.ban) < 7) n++; if (n < 4 || e.r(m.ban.pid, 7) > 0.6) return null; m.xong = 1; return ung(e, m.ban, e.now() - m.t, { ban: m.ban, d: 1, thay: true }); },
  mo(e, u) { u.t = 0; e.tien(10000); e.bao(['Ví dư ra mười nghìn. Cô hàng nước thối nhầm.', 'Ten thousand extra in the wallet. She gave too much change.']); return true; },
  buoc(dt, e, u) { u.t += dt; if (u.tra) return (u.t2 += dt) > 5 ? 'giup' : null; return u.t > 90 || e.d(u.ban) > 30 ? 'giu_tien' : null; },
  moi: (e, u) => (u.tra ? [] : [{ d: e.d(u.ban), r: 3.4, chu: ['Trả lại mười nghìn', 'Give back the ten thousand'], act: () => { if (!e.tien(-10000)) return; u.tra = 1; u.t2 = 0; e.noi(u.ban, NOI.hang, ['Đấy, tôi bảo mà. Sáng nay tính cứ thấy thiếu.', 'See? I knew the numbers were off this morning.']); e.traDo(u.ban, 'mười nghìn'); } }]),
  dong(e, u, kq) { if (kq === 'giu_tien') e.no('thoi_thieu', 1); } },

{ id: 'xe_khong_no', nhan: ['Đường còn ướt, bugi ướt theo', 'The road is wet, and so is the spark plug'],
  tim(e) { if (e.tanh() > 500 || e.rain() > 0.15 || e.uot() < 0.35) return null; for (const a of e.people()) { if (!di(a) || a.friend || a.path.foot || a.path.r.closed || a.b.age < 18 || a.b.age > 60) continue; const d = e.d(a); if (d > 20 && d < 70 && (d > 40 || !e.thay(a.x, a.z))) return ung(e, a, e.tanh()); } return null; },
  mo(e, u) { u.t = 0; u.a.tc = 'xe_khong_no'; u.a.v = Math.min(u.a.v, 0.85); u.day = 0; e.mang('xe', {}, u.a); return true; },
  buoc(dt, e, u) {
    const a = u.a; u.t += dt; const d = e.d(a); if (a.gone || d > 95) return u.xong ? 'giup' : 'bo'; e.datXe(a);
    if (!u.dap && d < 18) { u.dap = 4.5; dung(a, 'work', { x: a.x + Math.sin(a.yaw), z: a.z + Math.cos(a.yaw) }, 0); u.k = 0; } if (u.dap > 0) { u.dap -= dt; u.k += dt; if (u.k > 1.3) { u.k = 0; e.tieng('thud'); } if (u.dap <= 0) { u.dap = -1; a.re = null; e.noi(a, NOI.xe, ['Đạp mười cái rồi. Đi bộ còn đỡ mệt hơn.', "Ten kicks. Walking's less tiring."]); } }
    if (u.cung && !u.xong) { if (d < 3.6 && e.v() > 0.35) u.day += dt; u.loi = d > 8 ? (u.loi || 0) + dt : 0; if (u.loi > 4) u.cung = 0; if (u.day > 8) { u.xong = 1; u.t2 = 0; e.tieng('no_may'); a.pause = 3; e.noi(a, NOI.xe, ['Nổ rồi! Thôi để tôi dắt nốt cho nó khô.', 'It’s running! I’ll walk it a bit longer, let it dry.']); e.giup(a, 'xe_khong_no'); } }
    if (u.xong) u.t2 += dt; return (u.xong ? u.t2 > 12 : u.t > 240) && (!e.thay(a.x, a.z) || d > 45) ? (u.xong ? 'giup' : 'bo') : null; },
  moi: (e, u) => (u.cung || u.xong || !(u.dap < 0) ? [] : [{ d: e.d(u.a), r: 3.2, chu: ['Đẩy hộ một đoạn', 'Help push'], act: () => { u.cung = 1; u.a.v = 1.05; e.tieng('click'); } }]), goiY: (e, u) => (u.cung && !u.xong ? [`Đi sát đuôi xe mà đẩy ${'▰'.repeat(Math.min(5, Math.floor(u.day / 1.6)))}${'▱'.repeat(5 - Math.min(5, Math.floor(u.day / 1.6)))}`, `Stay close and push ${'▰'.repeat(Math.min(5, Math.floor(u.day / 1.6)))}${'▱'.repeat(5 - Math.min(5, Math.floor(u.day / 1.6)))}`] : null),
  dong(e, u) { e.mang(null); tha(u.a); } },

{ id: 'hai_loa', nhan: ['Hai gánh hàng rao gặp nhau một phố', 'Two street criers meet on one street'],
  tim(e) { const h = e.h(); if (h < 7.5 || h > 21) return null; const V = e.people().filter((a) => a.vendor && !a.tc && !a.gone && e.d(a) < 42); for (const a of V) if (e.d(a) > 4 && e.d(a) < 30) { const b = V.find((q) => q !== a && xa(a, q) < 26); if (b) return ung(e, a, 0, { b2: b }); } return null; },
  mo(e, u) { u.t = 0; u.k = 0; u.a.tc = u.b2.tc = 'hai_loa'; u.nham = e.r(u.a.pid, 8) < 0.34; return true; },
  buoc(dt, e, u) {
    const a = u.a, b = u.b2, L = [[1, a, NOI.dn, ['Đồng nát, sắt vụn, tủ lạnh hỏng bán đi!', 'Scrap iron, dead fridges, sell them here!']], [3.4, b, NOI.bm, ['Bánh mì nóng giòn đây! Năm nghìn một ổ!', 'Hot crispy bread! Five thousand a loaf!']], [6, a, NOI.dn, ['Đồng nát nóng giòn đây!', 'Hot crispy scrap here!']], [8.5, b, NOI.bm, ['Bán cái gì cơ? Nghe lại xem nào.', 'Selling what? Say that again.']], [11.5, a, NOI.dn, u.nham ? ['Rao cả sáng rồi, líu lưỡi. Bán tôi một ổ.', 'Been at it all morning, my tongue’s in knots. Sell me a loaf.'] : ['Thôi, đằng ấy đi đầu kia, đây đi đầu này.', 'All right. You take that end, I’ll take this one.']]];
    if (a.gone || b.gone) return 'bo'; u.t += dt; if (u.t > 0.6 && !u.dung) { u.dung = 1; dung(a, 'talk', b); dung(b, 'talk', a); } if (u.k < L.length && u.t > L[u.k][0]) { const [, n, w, l] = L[u.k++]; if (e.d(n) < 34) { e.noi(n, w, l); if (u.k < 3) e.tieng('vendorBell'); } } return u.t > 14.5 ? 'tu_xong' : null; },
  moi: (e, u) => (u.mua || u.t < 3 ? [] : [{ d: e.d(u.b2), r: 3, chu: ['Mua một ổ bánh mì, năm nghìn', 'Buy a loaf for five thousand'], act: () => { if (!e.tien(-5000)) return; u.mua = 1; e.quenThem(u.b2, 'mua'); } }]),
  dong(e, u) { tha(u.a); tha(u.b2); } },

{ id: 'chay_mua', nhan: ['Mưa vừa lộp độp, ghế còn ngoài hè', 'First raindrops, and the stools are still out'], ...beGhe({ id: 'chay_mua', lau: 26, goi: ['Mưa rồi! Ai rảnh tay bê hộ chồng ghế vào với!', 'Rain! Anyone got a free hand for these stools?'], xong: ['Vào đây cháu! Ướt thì ai ngồi, ghế cũng thế mà người cũng thế.', 'Get in here! Nobody wants a wet stool, or a wet you.'] }),
  tim(e) { if (e.mua_toi() > 45) return null; const p = e.p(), ban = nguoiBan(e, p.x, p.z, 26); if (!ban) return null; const A = quanh(e, ban, 2.1, 1.1), B = quanh(e, ban, -0.35, 1.0); return { ...ung(e, ban, e.mua_toi(), { ban, mau: 'do' }), x: A[0], z: A[1], dx: B[0], dz: B[1] }; } },
{ id: 'tau_qua', nhan: ['Tàu sắp tới, ghế còn cạnh đường ray', 'A train is coming and the stools are by the track'], ...beGhe({ id: 'tau_qua', lau: 24, goi: ['Tàu đấy! Bê hộ chồng ghế vào, nhanh tay lên!', 'Train! Help me with these stools, quick!'], xong: ['Cà phê cầm tay, dép cầm tay. Nép vào!', 'Coffee in one hand, sandals in the other. Tuck in!'] }),
  tim(e) { const T = e.tau(); if (!T || T.d > 450 || T.d < 90) return null; const p = e.p(), ban = nguoiBan(e, p.x, p.z, 24); if (!ban || e.xaRay(ban.x, ban.z) > 11) return null; const A = quanh(e, ban, 1.9, 1.1), B = quanh(e, ban, -0.35, 1.0); return { ...ung(e, ban, 0, { ban, mau: 'xanh' }), x: A[0], z: A[1], dx: B[0], dz: B[1] }; } },
{ id: 'muon_ghe', nhan: ['Quán này kín chỗ, quán bên còn ghế', 'One stall is full, the one next door has stools'], ...beGhe({ id: 'muon_ghe', lau: 30, lai: 1.2, goi: ['Cho mượn mấy cái ghế! Mượn thật, lần này trả!', 'Lend me some stools! Really lend. I’ll return these!'], xong: ['Đấy, thêm một mâm. Mai tôi trả. Mai mà quên thì ngày kia.', 'There, room for more. I’ll return them tomorrow. Or the day after.'] }),
  tim(e) { const h = e.h(); if (h < 16.5 || h > 22 || e.rain() > 0.1) return null; const p = e.p(), F = e.folk(), ban = nguoiBan(e, p.x, p.z, 28); if (!ban) return null; let n = 0, ben = null, bd = 34; for (const f of F) { const d = xa(f, ban); if (d < 5) n++; else if (f.role && f.role !== 2 && d > 7 && d < bd) { bd = d; ben = f; } } if (n < 4 || !ben) return null; const A = quanh(e, ben, 1.5, 1.2), B = quanh(e, ban, 1.6, 1.3); return { ...ung(e, ban, 0, { ban, mau: 'xanh' }), x: A[0], z: A[1], dx: B[0], dz: B[1] }; } },
];
