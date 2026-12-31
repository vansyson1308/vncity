// "Có đang ở trong nhà không" phải trả lời theo từng vòng tường kín: node tools/trong_nha_test.mjs
// Vòng 7 cắt chuỗi cạnh va chạm thành từng nhóm bốn cạnh; nhà 23, 15, 11 cạnh thành ra thủng ruột, cạnh cuối của đa giác còn ghép với cạnh cột.
// Phần xét đúng sai không gọi lại pointInRing hay siteRings: hình mẫu là chữ L ghép từ hai hình chữ nhật, tự xoay bằng số phức.
import { sites, standable, roomy, connected, khoi, trongKhoi, nav } from './reach_check.mjs';
import { siteRings, siteSolids } from '../src/world/landmarks/sites.js';
import { duong } from './duong.mjs';
import { mongDau, xetDau } from './dau.mjs';
let sai = 0; const dung = (ok, m) => { console.log(ok ? '✓' : '✗', m); if (!ok) sai++; return ok; };
// cách của vòng 7, giữ lại làm đối chứng
const theoBon = (a) => { const out = []; for (let i = 0; i + 20 <= a.length; i += 20) out.push([a[i], a[i + 1], a[i + 5], a[i + 6], a[i + 10], a[i + 11], a[i + 15], a[i + 16]]); return out; };

// ----- 1. hình mẫu: chữ L có bậc (10 đỉnh, không chia hết cho 4), tiếp ngay sau là hai cột rời, xoay nhiều góc -----
const L = [[-10, -8], [10, -8], [10, 0], [2, 0], [2, 4], [0, 4], [0, 9], [-6, 9], [-6, 10], [-10, 10]], COT = [[4, 3, 5, 4], [8, 3, 9, 4]];
const TRONG = [[0, -4], [9.5, -0.5], [-9.5, 9.5], [-8, 5], [1.5, 3.5], [-3, 8.5], [4.5, 3.5], [8.5, 3.5]]; // ghi tay: sáu điểm trong chữ L, hai điểm trong cột
const NGOAI = [[5, 6], [3, 2], [6.5, 3.5], [1, 6], [-3, 9.6], [10.5, -4], [0, -8.6], [6, 1.5], [9.6, 3.5], [-10.6, 0]]; // góc lõm, khe giữa hai cột, trước cột, sát ngoài tường
{ let loi = [], cu = 0; const GOC = [0, 0.37, -1.1544, Math.PI / 2, 2.2, Math.PI, 4.013];
  for (const yaw of GOC) {
    const s = { id: 'mau', x: 137.5, z: -41.25, yaw, poly: [L], solid: COT, open: true }, R = siteRings(s), ds = R.map((r) => khoi(r)), re = Math.cos(yaw), im = Math.sin(yaw), at = ([x, z]) => [s.x + x * re + z * im, s.z - x * im + z * re], bon = theoBon(siteSolids(s)).map((r) => khoi(r));
    if (R.length !== 3 || R[0].length !== 20 || siteSolids(s).length !== (10 + 4 + 4) * 5) loi.push([yaw, 'số vòng, số cạnh']);
    for (const p of TRONG) { if (!trongKhoi(...at(p), ds)) loi.push([yaw, 'trong mà bảo ngoài', p]); if (!trongKhoi(...at(p), bon)) cu++; }
    for (const p of NGOAI) { if (trongKhoi(...at(p), ds)) loi.push([yaw, 'ngoài mà bảo trong', p]); if (trongKhoi(...at(p), bon)) cu++; } }
  dung(!loi.length, `chữ L lõm rồi tới hai cột, ${GOC.length} góc quay, ${TRONG.length + NGOAI.length} điểm ghi tay: ${loi.length ? 'sai ' + JSON.stringify(loi.slice(0, 3)) : 'đúng cả'}`); dung(cu > 0, `đối chứng: cắt bốn cạnh một như vòng 7 thì sai ${cu} lần`); }

// ----- 2. ca âm trong nhà thật (toạ độ ghi tay từ đề bài và từ bản đồ), ca dương ngay ngoài -----
for (const [ten, D] of Object.entries({ 'Bưu điện': [[150, 265]], 'Nhà hát Múa rối': [[127, -323]], 'Tràng Tiền Plaza': [[119, 445]], 'chợ Đồng Xuân': [[-300.9, -1025.4], [-321, -1012], [-281, -1041], [-315, -1050], [-290, -1000]] })) dung(D.every(([x, z]) => !standable(x, z) && !connected(x, z)), `${ten}: ${D.length} điểm trong lòng nhà không đứng được`);
const quay = (id) => { const s = sites.find((q) => q.id === id); return (x, z) => [s.x + x * Math.cos(s.yaw) + z * Math.sin(s.yaw), s.z - x * Math.sin(s.yaw) + z * Math.cos(s.yaw)]; };
{ const D = [['hè trước Bưu điện', 135, 276.4], ['trước Tràng Tiền, phía Hàng Bài', 109, 372], ['trên cầu Thê Húc', 60.5, -217.7], ['sân đền Ngọc Sơn', 32.7, -220.5], ['trong lòng đình Trấn Ba', 23.7, -186.9], ['trước cửa chợ Đồng Xuân', -331, -1008.5], ['giữa vòm Ô Quan Chưởng', 0, -943.4]], hong = D.filter(([, x, z]) => !standable(x, z)); dung(!hong.length, `${D.length} chỗ ngoài trời, trên cầu, dưới vòm vẫn đứng được${hong.length ? ' · hỏng ' + hong.map((q) => q[0]) : ''}`); }
{ const c = quay('thap_hoa_phong'); let di = 0; for (const [a, b] of [[c(0, -6), c(0, 6)], [c(-6, 0), c(6, 0)]]) { let ok = true; for (let i = 0; i <= 60; i++) if (!standable(a[0] + ((b[0] - a[0]) * i) / 60, a[1] + ((b[1] - a[1]) * i) / 60)) ok = false; if (ok) di++; } dung(di === 2, `Tháp Hòa Phong: đi thẳng xuyên vòm được ${di}/2 trục`); }
{ const c = quay('cho_dong_xuan'), D = []; for (let x = -26; x <= 32; x += 0.5) D.push(c(x, 33.2)); const thu = D.filter((p) => standable(...p)).length; dung(thu === D.length, `đi sát mặt chợ Đồng Xuân, trước sáu chân trụ: ${thu}/${D.length} bước đứng được`); const kin = []; for (const [x0, z0, x1, z1] of [[-37, 0, -30, 0], [44.5, 0, 38, 0], [0, -56, 0, -49], [3.3, 27, 3.3, 20]]) { let lot = false; for (let i = 0; i <= 80; i++) { const q = c(x0 + ((x1 - x0) * i) / 80, z0 + ((z1 - z0) * i) / 80); if (i > 45 && standable(...q)) lot = true; } if (lot) kin.push([x0, z0]); } dung(!kin.length, `ba mặt chợ và lưng sảnh trước kín, không lọt vào thân nhà${kin.length ? ' · thủng ' + JSON.stringify(kin) : ''}`); const tru = [], vom = []; for (const u of [-9.5, -7.5, -5, 5, 7.5, 9.5]) for (const d of [0.2, 0.6, 1]) if (standable(...c(3.3 + u, 32 - d))) tru.push([u, d]); for (const u of [-13.75, 0, 13.75]) for (const d of [-1, 0.6, 1.2, 3.5]) if (!standable(...c(3.3 + u, 32 - d))) vom.push([u, d]); dung(!tru.length && !vom.length, `mặt tiền chợ: tường và trụ giữa ba vòm đều đặc (18 điểm), ba lòng vòm đều đứng được (12 điểm)${tru.length ? ' · hở ' + JSON.stringify(tru) : ''}${vom.length ? ' · bịt ' + JSON.stringify(vom) : ''}`); }
// vòng quanh chợ: từ trước cửa ra sau lưng chợ phải có đường, và đường ấy không xuyên nhà
{ const c = quay('cho_dong_xuan'), P = duong(c(3.3, 34.3), c(0, -56), 0.5, 160); dung(!!P && P.length * 0.5 > 90, `từ cửa chợ vòng ra sau lưng: ${P ? Math.round(P.length * 0.55) + ' m, đi vòng chứ không xuyên' : 'không có đường'}`); }

// ----- 3. chỗ khởi hành, lối dùng trong game: va chạm thật (Nav) cũng giữ người ở ngoài, không chỉ phép hỏi trong nhà -----
{ const loi = []; let thu = 0; for (const [id, xa] of [['buu_dien', 60], ['nha_hat_mua_roi', 40], ['trang_tien_plaza', 90], ['cho_dong_xuan', 90]]) { const s = sites.find((q) => q.id === id); for (let k = 0; k < 48; k++) { const a = (k / 48) * 6.283, p = { x: s.x + Math.cos(a) * xa, z: s.z + Math.sin(a) * xa }; if (!standable(p.x, p.z)) continue; thu++; let vao = false; for (let i = 0; i < xa * 9; i++) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < 0.2) break; p.x += ((s.x - p.x) / d) * 0.12; p.z += ((s.z - p.z) / d) * 0.12; if (!(i % 20)) standable(p.x, p.z); nav.collide(p, 0.3, false, 0); if (trongKhoi(p.x, p.z)) vao = true; } if (vao) loi.push([id, k]); } } dung(thu > 48 && !loi.length, `ép người đi thẳng vào tâm bốn toà nhà, ${thu} lượt từ mọi hướng: ${loi.length} lần lọt tường${loi.length ? ' ' + JSON.stringify(loi.slice(0, 5)) : ''}`); }
dung(roomy(-340.8, -1004.1, 0.8), 'chỗ đi nhanh tới chợ thoáng');
// ----- 4. phép xét dấu trên tuyến: bỏ bớt một dấu, đảo thứ tự, nhận ngoài tầm thì phải báo lỗi -----
{ const P = [{ id: 'a', kind: 'landmark', x: 0, z: 0 }, { id: 'b', kind: 'landmark', x: 60, z: 0 }, { id: 'c', kind: 'culture', x: 60, z: 90 }, { id: 'kem', kind: 'food', price: 1000, x: 30, z: 0 }], D = [[-30, 0], [60, 0], [60, 40]], M = mongDau(D, P), du = [['a', -15.8, 0], ['b', 44.2, 0]];
  dung(M.map((m) => m.id).join() === 'a,b' && xetDau(du, M, P).ok, 'xét dấu: đủ hai dấu thì đạt'); dung(!xetDau([du[1]], M, P).ok && !xetDau([], M, P).ok, 'xét dấu: cố tình thiếu một dấu thì báo lỗi'); dung(!xetDau([['b', 44.2, 0], ['a', -15.8, 0]], M, P).ok && !xetDau([...du, ['c', 60, 80]], M, P).ok && !xetDau([['a', -40, 0], du[1]], M, P).ok && !xetDau([], mongDau([[500, 500], [510, 500]], P), P).ok, 'xét dấu: sai thứ tự, dấu lạ, nhận ngoài tầm, tuyến rỗng đều báo lỗi'); dung(mongDau(D, P, ['a']).map((m) => m.id).join() === 'b', 'xét dấu: dấu có sẵn thì không đòi nhận lại'); }
console.log(sai ? `${sai} mục KHÔNG đạt` : 'đạt cả'); process.exit(sai ? 1 : 0);
