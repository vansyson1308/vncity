// Hàng hoá của các quán: món gì, giá bao nhiêu, bán giờ nào, mỗi ngày bán được chừng nào. Tệp này chỉ là số liệu, không phụ thuộc gì ngoài phép băm.
// chac: giá lấy từ đâu. 'bao': báo chí 2025, 2026 ghi giá vỉa hè Hà Nội gần đúng thế · 'cu': có nguồn nhưng cũ hoặc yếu · 'doan': nhóm tự đoán theo mặt bằng chung, chưa có nguồn.
//   Trà đá 4 đến 5 nghìn (Vietnamnet, đầu 2026) · phở bình dân 40 đến 50 nghìn (VTC News, 3/2026) · bia hơi 10 đến 20 nghìn một cốc (diễn đàn, không rõ ngày)
//   cắt tóc vỉa hè 50 đến 60 nghìn (Znews, chừng 2021) · rửa xe máy 20 đến 30 nghìn (không rõ ngày) · áo mưa tiện lợi 14 nghìn (giá niêm yết một chuỗi nhà thuốc). Lượng bán mỗi ngày đều là đoán.
import { hash } from '../core/util.js';

// kho: rút từ ngăn nào của STOCK (không có thì không bao giờ hết) · an: ăn uống bao lâu (giây thật) · hinh: khối hình ở shop-view.js · tay: cầm tay, không thì đặt trên bàn · tuy: nhận những lời dặn nào của OPT
export const GOODS = {
  tra_da: { n: ['trà đá', 'iced tea'], p: 5000, chac: 'bao', kho: 'da', an: 46, hinh: 'tra_da', tay: 1, tuy: ['nhat', 'da'] },
  tra_nong: { n: ['trà nóng', 'hot tea'], p: 5000, chac: 'doan', an: 40, hinh: 'tra_nong', tay: 1, tuy: ['nhat'] },
  nhan_tran: { n: ['nhân trần', 'nhân trần herb tea'], p: 5000, chac: 'doan', kho: 'da', an: 46, hinh: 'nhan_tran', tay: 1, tuy: ['duong', 'da'] },
  keo_lac: { n: ['kẹo lạc', 'peanut brittle'], p: 5000, chac: 'doan', kho: 'keo', an: 22, hinh: 'keo', tay: 1 },
  huong_duong: { n: ['hướng dương', 'sunflower seeds'], p: 10000, chac: 'doan', kho: 'huong', an: 60, hinh: 'huong' },
  pho: { n: ['phở bò', 'beef phở'], p: 45000, chac: 'bao', kho: 'pho', an: 44, hinh: 'to_pho', tuy: ['hanh', 'ot'] },
  bun_rieu: { n: ['bún riêu', 'crab noodle soup'], p: 40000, chac: 'doan', kho: 'bun_rieu', an: 42, hinh: 'to_rieu', tuy: ['hanh', 'ot'] },
  xoi: { n: ['xôi ruốc', 'sticky rice with pork floss'], p: 20000, chac: 'doan', kho: 'xoi', an: 32, hinh: 'xoi', tuy: ['hanh'] },
  banh_mi: { n: ['bánh mì trứng', 'egg bánh mì'], p: 25000, chac: 'doan', kho: 'banh_mi', an: 34, hinh: 'banh_mi', tay: 1, tuy: ['ot'] },
  bun_cha: { n: ['bún chả', 'bún chả'], p: 50000, chac: 'doan', kho: 'bun_cha', an: 46, hinh: 'bun_cha', tuy: ['ot'] },
  den_da: { n: ['đen đá', 'iced black coffee'], p: 25000, chac: 'doan', kho: 'da', an: 52, hinh: 'den_da', tay: 1, tuy: ['duong', 'da'] },
  nau_da: { n: ['nâu đá', 'iced milk coffee'], p: 29000, chac: 'doan', kho: 'da', an: 52, hinh: 'nau_da', tay: 1, tuy: ['ngot', 'da'] },
  bac_xiu: { n: ['bạc xỉu', 'bạc xỉu white coffee'], p: 32000, chac: 'doan', kho: 'da', an: 52, hinh: 'bac_xiu', tay: 1, tuy: ['ngot', 'da'] },
  nau_nong: { n: ['nâu nóng', 'hot milk coffee'], p: 29000, chac: 'doan', an: 46, hinh: 'nau_nong', tay: 1, tuy: ['ngot'] },
  bia_hoi: { n: ['bia hơi', 'bia hơi'], p: 15000, chac: 'cu', kho: 'bom', an: 40, hinh: 'bia', tay: 1, con: 1 },
  lac_luoc: { n: ['lạc luộc', 'boiled peanuts'], p: 20000, chac: 'doan', kho: 'lac', an: 50, hinh: 'lac' },
  nem_chua: { n: ['nem chua rán', 'fried nem chua'], p: 50000, chac: 'cu', kho: 'nem', an: 50, hinh: 'nem' },
  nuoc_suoi: { n: ['chai nước', 'bottled water'], p: 8000, chac: 'doan', kho: 'nuoc', an: 30, hinh: 'chai', tay: 1 },
  bim_bim: { n: ['bim bim', 'crisps'], p: 7000, chac: 'doan', kho: 'bim', an: 28, hinh: 'bim', tay: 1 },
  o: { n: ['cái ô', 'umbrella'], p: 90000, chac: 'doan', kho: 'o', giu: 'o' },
  ao_mua: { n: ['áo mưa', 'rain poncho'], p: 15000, chac: 'cu', kho: 'ao_mua', giu: 'ao_mua' },
  khan: { n: ['khăn lụa nhỏ', 'small silk scarf'], p: 90000, chac: 'doan', kho: 'qua', giu: 'qua' },
  tui_vai: { n: ['túi vải', 'cloth bag'], p: 60000, chac: 'doan', kho: 'qua2', giu: 'qua' },
  den_giay: { n: ['đèn lồng giấy', 'paper lantern'], p: 50000, chac: 'doan', kho: 'qua', giu: 'qua' },
  den_sao: { n: ['đèn ông sao', 'star lantern'], p: 40000, chac: 'doan', kho: 'qua2', giu: 'qua' },
  moc_khoa: { n: ['móc khoá xích lô', 'cyclo key ring'], p: 25000, chac: 'doan', kho: 'qua', giu: 'qua' },
  buu_thiep: { n: ['tập bưu thiếp', 'set of postcards'], p: 30000, chac: 'doan', kho: 'qua2', giu: 'qua' },
  bom: { n: ['bơm hai bánh', 'pump both tyres'], p: 5000, chac: 'doan', viec: 5 },
  va: { n: ['vá săm', 'patch a tube'], p: 25000, chac: 'doan', viec: 9 },
  rua: { n: ['rửa xe', 'bike wash'], p: 30000, chac: 'cu', viec: 9 },
  cat_toc: { n: ['cắt tóc', 'haircut'], p: 50000, chac: 'cu', viec: 10 },
};
// Lời dặn. Quán nhớ lời dặn cùng với món quen: "trà đá pha nhạt". Trà đá, trà nóng vỉa hè vốn không đường nên chỉ dặn được đậm nhạt; nhân trần thì có người cho đường
export const OPT = { nhat: ['pha nhạt', 'weak'], duong: ['không đường', 'no sugar'], ngot: ['ít ngọt', 'less sweet'], da: ['ít đá', 'light ice'], hanh: ['không hành', 'no spring onion'], ot: ['không ớt', 'no chilli'] };
export const KIND = {
  trada: { ngoi: 1, trua: 0, opt: ['nhat', 'duong', 'da'], h: [6, 21.8], ngoai: 1 }, an: { ngoi: 1, opt: ['hanh', 'ot'], h: [6, 21.5] }, caphe: { ngoi: 1, opt: ['duong', 'ngot', 'da'], h: [7, 22.4] }, bia: { ngoi: 1, opt: [], h: [17, 24.5] },
  taphoa: { opt: [], h: [7, 21.5] }, vai: { opt: [], h: [8, 20.5] }, long: { opt: [], h: [8, 21] }, hang: { opt: [], h: [8, 21] }, suaxe: { opt: [], h: [7.5, 18], ngoai: 1 }, cattoc: { ngoi: 1, opt: [], h: [7.5, 18], ngoai: 1 },
};
// Kho: cap là đầy, ngay là một ngày thường bán được bao nhiêu, nhip là giờ nào đông (PROF), tiet là trời đất kéo lệch ra sao (WX), ve là những giờ có hàng về (đầy lại).
// Thùng đá quán nước cố ý nhỏ: ngày hè nóng thì tới khoảng ba giờ chiều là cạn, xe đá gần năm giờ mới tới; ngày mát thì thường đủ.
export const STOCK = {
  trada: { da: { cap: 96, ngay: 158, nhip: 'nuoc', tiet: 'da', ve: [5.8, 16.8] }, keo: { cap: 36, ngay: 24, nhip: 'nuoc', tiet: 'kho', ve: [5.8] }, huong: { cap: 26, ngay: 17, nhip: 'nuoc', tiet: 'kho', ve: [5.8] } },
  an: { pho: { cap: 70, ngay: 118, nhip: 'bua', tiet: 'nong', ve: [5.8, 10.4, 16.8] }, bun_rieu: { cap: 48, ngay: 92, nhip: 'bua', tiet: 'nong', ve: [5.8, 10.4, 16.8] }, xoi: { cap: 52, ngay: 96, nhip: 'bua', tiet: 'kho', ve: [5.8, 16.8] }, banh_mi: { cap: 50, ngay: 84, nhip: 'bua', tiet: 'kho', ve: [5.8, 10.4, 16.8] }, bun_cha: { cap: 50, ngay: 104, nhip: 'bua', tiet: 'kho', ve: [5.8, 10.4, 16.8] }, da: { cap: 90, ngay: 60, nhip: 'bua', tiet: 'da', ve: [5.8, 16.8] } },
  caphe: { da: { cap: 210, ngay: 120, nhip: 'nuoc', tiet: 'da', ve: [6.8] }, huong: { cap: 30, ngay: 14, nhip: 'nuoc', tiet: 'kho', ve: [6.8] } },
  bia: { da: { cap: 80, ngay: 60, nhip: 'dem', tiet: 'da', ve: [16.6] }, bom: { cap: 170, ngay: 176, nhip: 'dem', tiet: 'da', ve: [16.6] }, lac: { cap: 40, ngay: 32, nhip: 'dem', tiet: 'kho', ve: [16.6] }, nem: { cap: 26, ngay: 25, nhip: 'dem', tiet: 'kho', ve: [16.6] } },
  taphoa: { nuoc: { cap: 60, ngay: 42, nhip: 'nuoc', tiet: 'da', ve: [8.3] }, bim: { cap: 40, ngay: 20, nhip: 'nuoc', tiet: 'kho', ve: [8.3] }, o: { cap: 6, ngay: 1.3, nhip: 'nuoc', tiet: 'mua', ve: [8.3] }, ao_mua: { cap: 16, ngay: 3, nhip: 'nuoc', tiet: 'mua', ve: [8.3] } },
  vai: { qua: { cap: 14, ngay: 5, nhip: 'nuoc', tiet: 'kho', ve: [8] }, qua2: { cap: 14, ngay: 6, nhip: 'nuoc', tiet: 'kho', ve: [8] } },
};
STOCK.long = STOCK.hang = STOCK.vai; STOCK.suaxe = STOCK.cattoc = {};
// phần khách của mỗi giờ trong ngày (tự cộng lại rồi chia đều cho 1)
const norm = (a) => { const s = a.reduce((n, v) => n + v, 0); return a.map((v) => v / s); };
export const PROF = {
  nuoc: norm([0, 0, 0, 0, 0, 1, 4, 6, 6, 7, 7, 6, 5, 7, 8, 8, 7, 7, 6, 7, 7, 4, 1, 0]),
  bua: norm([0, 0, 0, 0, 0, 1, 8, 13, 8, 3, 3, 12, 14, 5, 1, 1, 2, 6, 10, 8, 4, 1, 0, 0]),
  dem: norm([2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 7, 12, 14, 13, 11, 8, 4]),
};
// trời đất: hệ số theo mức nóng (0 rét, 1 dịu, 2 oi) rồi theo mức mưa (0 tạnh, 1 lất phất, 2 mưa to)
export const WX = { da: [[0.28, 0.62, 1], [1, 0.7, 0.3]], nong: [[1.2, 1, 0.85], [1, 0.95, 0.7]], kho: [[1, 1, 1], [1, 0.8, 0.5]], mua: [[1, 1, 1], [0.5, 3, 16]] };
const BUA = { sang: ['pho', 'xoi', 'banh_mi', 'bun_rieu'], trua: ['bun_cha', 'bun_rieu', 'pho'], chieu: ['bun_rieu', 'banh_mi'], toi: ['pho', 'bun_cha', 'xoi', 'bun_rieu'] };
export const buoi = (h) => (h < 10.4 ? 'sang' : h < 14.4 ? 'trua' : h < 16.8 ? 'chieu' : 'toi');
// thực đơn lúc h giờ: hai tới bốn món. Quán ăn mỗi buổi hai món ruột, chọn theo hạt giống của nhà nên hôm nào cũng thế.
export function menu(kind, seed, h, cold = false, out = {}) {
  if (kind === 'trada') return cold ? ['tra_nong', 'nhan_tran', 'keo_lac', 'huong_duong'] : out.da ? ['tra_nong', 'tra_da', 'keo_lac', 'huong_duong'] : ['tra_da', 'nhan_tran', 'keo_lac', 'huong_duong'];
  if (kind === 'an') { const l = BUA[buoi(h)], i = (hash(seed, 301) * l.length) | 0, j = (i + 1 + ((hash(seed, 302) * (l.length - 1)) | 0)) % l.length; return [l[i], l[j], cold ? 'tra_nong' : 'tra_da']; }
  if (kind === 'caphe') return cold ? ['nau_nong', 'den_da', 'bac_xiu', 'huong_duong'] : ['den_da', 'nau_da', 'bac_xiu', 'huong_duong'];
  return { bia: ['bia_hoi', 'tra_da', 'lac_luoc', 'nem_chua'], taphoa: ['nuoc_suoi', 'bim_bim', 'ao_mua', 'o'], vai: ['khan', 'tui_vai'], long: ['den_giay', 'den_sao'], hang: ['moc_khoa', 'buu_thiep'], suaxe: ['bom', 'va', 'rua'], cattoc: ['cat_toc'] }[kind] || [];
}
