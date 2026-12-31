// Vị trí và hướng của các công trình dựng tay. Dùng chung cho worker (bỏ khối nhà OSM trùng chỗ) và luồng chính (đặt mô hình).
// yaw: mặt chính (+z của mô hình) quay về hướng (sin yaw, cos yaw): 0 = nam, π/2 = đông, π = bắc, -π/2 = tây.
// name: lấy tâm toà nhà OSM có tên đó; không có thì dùng at [x, z] (mét, gốc ở Hồ Gươm).
// open: người chơi đi xuyên qua được (cổng, cầu) nên không giữ va chạm của khối nhà OSM.
// near: chỉ nhận toà nhà trùng tên trong bán kính này quanh at (mặc định không giới hạn). area: khoảng diện tích hợp lệ (m²).
// fit: lấy hướng theo cạnh thật của toà nhà (góc gần yaw nhất); có fit mà bản đồ không cho đúng MỘT toà hợp lệ thì công trình bị bỏ qua, khối nhà cũ ở lại.
// dai: lấy hướng theo cạnh dài nhất thay vì trung bình các cạnh. trum: khối nhà khác trong bản đồ nằm TRỌN trong mặt bằng này là bản ghi chồng của cùng toà nhà, thay luôn.
// poly: va chạm theo đường khép kín [[x, z], ...] (nhà có sảnh lùi, mặt bằng gãy khúc), thêm vào các khối `solid`.
// solid [x0, z0, x1, z1, cao]: khối rời; cao (mặc định 8 m) chỉ để tia nhìn và máy quay biết quầy thấp thì nhìn qua được, người thì khối nào cũng chặn.
// nap [x0, z0, x1, z1, y]: tấm mái phủ khoảng đi vào được, chỉ khối tạm (mô hình không nạp được) dùng tới.
// lake: dùng chất liệu có đèn trang trí quanh Hồ Gươm (tắt theo giờ, world/hours.js).
// floor: mặt nền cao đi lên được [x0, z0, x1, z1, cao]; edge: mép nền không bước qua được [x0, z0, x1, z1, cao], tia nhìn vẫn đi qua phía trên.
import { DINH, DEN, HOA_PHONG, BUU_DIEN, MUA_ROI, TRANG_TIEN, DKNT, DONG_XUAN, nenFloors } from './mat_bang.js';
import { pointInRing, segDist2 } from '../../core/util.js';

const H = Math.PI / 2;
const vuong = (x, z, r) => [x - r, z - r, x + r, z + r];
const dinhBac = DINH.bac[0], hienBac = DEN.bac[0], T = DEN.tienTe;
export const SITES = [
  { id: 'thap_rua', name: 'Tháp Rùa', at: [10, 103], yaw: 0, clear: 14, lake: true },
  { id: 'dinh_tran_ba', name: 'Đình Trấn Ba', at: [23.7, -186.9], near: 40, area: [40, 160], yaw: 0, fit: true, open: true, lake: true,
    solid: [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [vuong(a * DINH.cotNgoai[0], b * DINH.cotNgoai[1], DINH.r[0]), vuong(a * DINH.cotTrong[0], b * DINH.cotTrong[1], DINH.r[1])])),
    floor: nenFloors(DINH.nen, DINH.cao, DINH.bac), edge: mepNen(DINH.nen, DINH.cao, dinhBac.w, 'zZ') },
  // cụm nhà đền; điểm hộ chiếu `den_ngoc_son` (vùng đóng dấu, chỗ đứng) là chuyện khác, nằm trong places.json
  { id: 'den_ngoc_son_dien', name: 'Đền Ngọc Sơn', at: [18.2, -213.2], near: 40, area: [300, 800], yaw: 0, fit: true, open: true, lake: true,
    solid: [DEN.taVu, DEN.huuVu, [T[0], T[1], T[2], DEN.cua + 0.2], DEN.trungDuong, DEN.hauCung, [DEN.huuVu[2], DEN.huuVu[1], DEN.taVu[0], DEN.trungDuong[1]],
      ...[-1, 1].flatMap((s) => [...DEN.cotHien, ...DEN.truHien].map(([x, z, r]) => vuong(s * x, z, r)))],
    floor: nenFloors([T[0], DEN.cua, T[2], T[3]], DEN.hien, DEN.bac), edge: mepNen([T[0], DEN.cua, T[2], T[3]], DEN.hien, hienBac.w, 'Z') },
  // paths: lối đi phải thông, toạ độ mô hình [x0, z0, x1, z1, nửa bề rộng]. Nhà trong dữ liệu bản đồ chắn ngang lối này thì bỏ
  // (OSM vẽ cổng Đắc Nguyệt Lâu ở đầu cầu thành một "ngôi nhà" mỏng nằm chắn giữa lối lên cầu).
  { id: 'cau_the_huc', lake: true, at: [83.5, -215.5], yaw: Math.atan2(37.5 - 83.5, -220.0 + 215.5), open: true, clear: 0, paths: [[0, -26, 0, 0.5, 2.4], [0, 45.7, 0, 52, 2.4]],
    // lầu Đắc Nguyệt ở đầu cầu phía đảo (mô hình gắn vào lưới cầu, tâm ở z = 47,9): hai khối tường hai bên cửa
    solid: [[1.2, 46.01, 2.83, 49.79], [2.83, 47.63, 4.9, 48.17], [-2.83, 46.01, -1.2, 49.79], [-4.9, 47.63, -2.83, 48.17]] },
  // cổng ngoài cách đầu cầu 24 m: Nghi môn, Tháp Bút (bên trái), Đài Nghiên rồi tới cầu
  // solid: các khối đặc hai bên lối đi (toạ độ mô hình, đối xứng qua trục x = 0): trụ và tường cổng ngoài, gò Tháp Bút,
  // cổng Đài Nghiên. Lối giữa rộng ít nhất 2,4 m luôn để trống.
  { id: 'ngoc_son_gate', lake: true, at: [83.5 + 0.9957 * 24, -215.5 + 0.0974 * 24], yaw: Math.atan2(0.9957, 0.0974), open: true, clear: 9,
    solid: [[1.58, -0.67, 2.92, 0.67], [2.75, -0.31, 6.35, 0.31], [6.18, -0.54, 7.26, 0.54], [-2.92, -0.67, -1.58, 0.67], [-6.35, -0.31, -2.75, 0.31], [-7.26, -0.54, -6.18, 0.54],
      [-8.9, -10.8, -3.0, -5.2],
      ...[-1, 1].flatMap((s) => [[1.59, 2.31, 0.36], [2.31, 4.65, 0.2], [4.65, 5.19, 0.27]].map(([a, b, d]) => [Math.min(s * a, s * b), -13.4 - d, Math.max(s * a, s * b), -13.4 + d])), // nghi môn nội, lối giữa rộng 3,18 m
      [1.25, -18.7, 2.7, -17.3], [2.51, -18.56, 3.63, -17.44], [3.46, -18.27, 5.6, -17.73], [-2.7, -18.7, -1.25, -17.3], [-3.63, -18.56, -2.51, -17.44], [-5.6, -18.27, -3.46, -17.73]] },
  // bờ đông: tháp cổ đi xuyên được bốn mặt, bên kia đường là Bưu điện
  { id: 'thap_hoa_phong', name: 'Tháp Hòa Phong', at: [115.65, 272.43], near: 20, area: [12, 40], yaw: -H, fit: true, open: true, lake: true, solid: HOA_PHONG.tru },
  { id: 'buu_dien', name: 'Tòa nhà trung tâm Bưu điện Hà Nội', at: [153.4, 269.8], near: 30, area: [1500, 2500], yaw: -H, fit: true, dai: true, trum: true, open: true, tam: 18,
    poly: [BUU_DIEN.vong], solid: BUU_DIEN.cot.map(([x, z, r]) => vuong(x, z, r)), floor: BUU_DIEN.nen },
  { id: 'nha_hat_mua_roi', name: 'Nhà hát Múa rối nước Thăng Long', at: [123.5, -321.6], near: 25, area: [400, 620], yaw: -H, fit: true, dai: true, open: true, tam: 13,
    poly: [MUA_ROI.vong], solid: MUA_ROI.cot.map(([x, z, r]) => vuong(x, z, r)) },
  // đài phun, chậu cây và ghế đá ở khoảng trống đầu Hàng Đào; toàn vật thấp nên chỉ khai mép, tia nhìn đi qua phía trên
  { id: 'dong_kinh_nghia_thuc', at: [-75.85, -347.6], yaw: 0, clear: 0, open: true, lake: true, edge: DKNT.mep },
  { id: 'trang_tien_plaza', name: 'Tràng Tiền Plaza', at: [122.9, 445.1], near: 30, area: [3000, 4300], yaw: Math.PI, fit: true, dai: true, open: true, tam: 17, poly: [TRANG_TIEN.vong] },
  { id: 'ly_thai_to', at: [218, 122], yaw: -H, clear: 0 },
  { id: 'nha_tho_lon', name: 'Nhà thờ Lớn', at: [-362, 25], yaw: H },
  { id: 'nha_hat_lon', name: 'Nhà hát Lớn', at: [591, 513], yaw: -H },
  { id: 'o_quan_chuong', name: 'Ô Quan Chưởng', at: [-2, -943], yaw: H, open: true, solid: [[-10, -3.5, -2.0, 3.5], [2.0, -3.5, 10, 3.5]] },
  // mặt chính nhìn ra phố Đồng Xuân; hướng lấy theo cạnh thật của toà nhà (phố chạy chéo, đặt cứng −90° là góc chợ thò ra lòng đường)
  { id: 'cho_dong_xuan', name: 'Chợ Đồng Xuân', at: [-300.9, -1025.4], near: 30, area: [5500, 7200], yaw: -H, fit: true, open: true, tam: 14, poly: [DONG_XUAN.vong], solid: [...DONG_XUAN.chan, ...DONG_XUAN.khoi],
    nap: [[DONG_XUAN.tam - DONG_XUAN.hong, DONG_XUAN.zh, DONG_XUAN.tam + DONG_XUAN.hong, DONG_XUAN.zf, 10.2]] },
  { id: 'ga_ha_noi', name: 'Ga Hà Nội', at: [-1210, 421], yaw: H },
  { id: 'lang_bac', name: 'Lăng Chủ tịch Hồ Chí Minh', at: [-1815, -881], yaw: H },
  // lift: nâng mô hình để mặt nước ao sen (y = -0,3 trong mô hình) nổi trên nền đất thành một bể xây
  { id: 'chua_mot_cot', name: 'Chùa Một Cột', at: [-1931, -780], yaw: 0, open: true, lift: 0.4, solid: [[-8.6, -8.6, 8.6, 8.6]] },
  { id: 'cot_co', name: 'Cột cờ Hà Nội', at: [-1286, -419], yaw: 0 },
  { id: 'khue_van_cac', name: 'Khuê Văn Các', at: [-1720, 39], yaw: 0, open: true, solid: [[-3.4, -3.4, -2.3, -2.3], [2.3, -3.4, 3.4, -2.3], [-3.4, 2.3, -2.3, 3.4], [2.3, 2.3, 3.4, 3.4]] },
  { id: 'thap_tran_quoc', name: 'Bảo tháp Lục độ đài sen', at: [-1567, -2121], yaw: 0 },
];

// Bốn mép nền trừ chỗ có bậc (rộng w, giữa cạnh) ở các mặt trong `mat` ('z' bắc, 'Z' nam); hai bên bậc cũng chặn để không bước ngang vào hông bậc.
function mepNen([x0, z0, x1, z1], y, w, mat) {
  const out = [[x0, z0, x0, z1, y], [x1, z0, x1, z1, y]], n = Math.round(y / 0.15) - 1;
  for (const [k, z, d] of [['z', z0, -1], ['Z', z1, 1]]) { if (!mat.includes(k)) { if (mat !== 'Z') out.push([x0, z, x1, z, y]); continue; } out.push([x0, z, -w / 2, z, y], [w / 2, z, x1, z, y]); for (const s of [-1, 1]) out.push([(s * w) / 2, z, (s * w) / 2, z + d * 0.3 * n, y]); }
  return out;
}

// Hướng của một mặt bằng: trung bình hướng các cạnh (nặng theo chiều dài, gộp bốn phía), lấy góc gần yaw0 nhất.
export function ringYaw(p, yaw0 = 0, dai = false) {
  let c = 0, s = 0, M = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], L = Math.hypot(dx, dz), a = 4 * Math.atan2(dx, dz); if (dai) { if (L > M) { M = L; c = Math.cos(a); s = Math.sin(a); } } else { c += L * Math.cos(a); s += L * Math.sin(a); } }
  const y = Math.atan2(s, c) / 4; return y + Math.round((yaw0 - y) / H) * H;
}
// Mọi đỉnh của p nằm trong q hoặc cách mép q dưới 0,3 m.
function namTron(p, q) {
  for (let i = 0; i < p.length; i += 2) { const x = p[i], z = p[i + 1]; if (pointInRing(x, z, q)) continue; let d = 1e9; for (let k = 0; k < q.length; k += 2) { const j = (k + 2) % q.length; d = Math.min(d, segDist2(x, z, q[k], q[k + 1], q[j], q[j + 1])); } if (d > 0.09) return false; }
  return true;
}
// Tìm vị trí thật trên bản đồ (cần danh sách toà nhà, tức là chạy trong worker hoặc Node). Kết quả là dữ liệu trơn, gửi được sang luồng chính.
// house: khoá [cx, cz] của ĐÚNG toà nhà được thay; gen/context.js chỉ bỏ toà ấy, nhà trùng tên ở nơi khác vẫn còn. why: lý do không khớp.
export function resolveSites(world, list = SITES) {
  return list.map((s) => {
    let x = s.at[0], z = s.at[1], yaw = s.yaw, house = null, ring = null, why = null, chong = null;
    if (s.name && world.buildings) {
      const same = world.buildings.filter((b) => world.names[b.name] === s.name), ok = same.filter((b) => (!s.near || Math.hypot(b.cx - x, b.cz - z) < s.near) && (!s.area || (b.area >= s.area[0] && b.area <= s.area[1])));
      if (s.fit && ok.length !== 1) why = `${same.length} nhà tên «${s.name}», ${ok.length} nhà đúng chỗ và đúng cỡ`;
      else { let best = null; for (const b of ok) if (!best || b.area > best.area) best = b; if (best) { x = best.cx; z = best.cz; house = [x, z]; ring = Array.from(best.p); if (s.fit) yaw = ringYaw(best.p, yaw, s.dai);
        if (s.trum) chong = world.buildings.filter((b) => b !== best && namTron(b.p, best.p)).map((b) => [b.cx, b.cz]); } }
      if (why) console.warn('sites:', s.id, why);
    }
    return { id: s.id, x, z, yaw, names: s.name ? [s.name] : null, house, chong, ring, clear: s.clear ?? 0, open: !!s.open, solid: s.solid || null, poly: s.poly || null, nap: s.nap || null, tam: s.tam || 0, paths: s.paths || null, floor: s.floor || null, edge: s.edge || null, lift: s.lift || 0, lake: !!s.lake, fit: !!s.fit, found: !!house, why };
  });
}
const cung = (b, h) => Math.abs(b.cx - h[0]) < 0.05 && Math.abs(b.cz - h[1]) < 0.05;
export const replaces = (s, b) => !!s.house && (cung(b, s.house) || !!(s.chong && s.chong.some((h) => cung(b, h))));

// Các khối đặc của một công trình, mỗi khối là MỘT vòng kín trong hệ thế giới [x0, z0, x1, z1, ...]: từng đường bao trong `poly`, rồi từng hình chữ nhật
// trong `solid`. Đây là nguồn duy nhất: tường va chạm (siteSolids) và câu hỏi "có đang ở trong lòng khối không" (tools/reach_check.mjs) đều lấy từ đây,
// đừng cắt lại dãy đoạn thẳng thành từng bốn cạnh, đường bao nhiều cạnh sẽ vỡ vụn (đúng lỗi của phép kiểm vòng 7).
export function siteRings(s) {
  const c = Math.cos(s.yaw), sn = Math.sin(s.yaw), W = ([lx, lz]) => [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c];
  return [...(s.poly || []), ...(s.solid || []).map(([x0, z0, x1, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]])].map((R) => R.flatMap(W));
}
// Tường quanh các khối ấy: đoạn va chạm thế giới [ax, az, bx, bz, cao] × n.
export function siteSolids(s) {
  const col = [], np = (s.poly || []).length; siteRings(s).forEach((R, k) => { const cao = k < np ? 8 : s.solid[k - np][4] || 8; for (let i = 0; i < R.length; i += 2) { const j = (i + 2) % R.length; col.push(R[i], R[i + 1], R[j], R[j + 1], cao); } });
  return new Float32Array(col);
}
// Mép nền cao (đoạn thấp, không che tia nhìn) và mặt nền đi lên được, đổi ra toạ độ thế giới cho Nav.
export function siteEdges(s) {
  const c = Math.cos(s.yaw), sn = Math.sin(s.yaw); return new Float32Array((s.edge || []).flatMap(([x0, z0, x1, z1, h]) => [s.x + x0 * c + z0 * sn, s.z - x0 * sn + z0 * c, s.x + x1 * c + z1 * sn, s.z - x1 * sn + z1 * c, h]));
}
export const siteFloors = (sites) => sites.filter((s) => s.floor && !s.why).map((s) => ({ x: s.x, z: s.z, yaw: s.yaw, rects: s.floor }));
// Mặt cầu đi bộ được (cầu Thê Húc): tim cầu từ đầu bờ tới đầu đảo, rộng 2,6 m, vồng 1,25 m ở giữa.
export const THE_HUC_LEN = 46.2;
export function siteDecks(sites) {
  const th = sites.find((s) => s.id === 'cau_the_huc'); if (!th) return [];
  return [{ ax: th.x, az: th.z, bx: th.x + Math.sin(th.yaw) * THE_HUC_LEN, bz: th.z + Math.cos(th.yaw) * THE_HUC_LEN, w: 2.6, y: (t) => 0.35 + 1.25 * Math.sin(Math.PI * t) }];
}
// Các lối đi phải thông của công trình, đổi ra toạ độ thế giới: [[ax, az, bx, bz, nửa bề rộng], ...].
export function sitePaths(s) {
  if (!s.paths) return [];
  const c = Math.cos(s.yaw), sn = Math.sin(s.yaw), W = (lx, lz) => [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c];
  return s.paths.map(([x0, z0, x1, z1, hw]) => [...W(x0, z0), ...W(x1, z1), hw]);
}
// Mặt bằng khối đặc của một mô hình: hộp bao (toạ độ mô hình) của mọi đỉnh ở tầm thân người (0,7 đến 3 m).
// Công trình kín (không `open`, không khai `solid`) dùng hộp này làm va chạm, để người và camera không chui vào lòng mô hình
// khi mô hình to hơn khối nhà trong dữ liệu bản đồ. pos: mảng toạ độ đỉnh [x, y, z, ...].
export function modelFootprint(pos) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1]; if (y < 0.7 || y > 3) continue; const x = pos[i], z = pos[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  return x1 > x0 ? [x0, z0, x1, z1] : null;
}
// Khai báo khối đặc thật sự dùng của công trình s có lưới đỉnh pos: theo `solid`, `poly` nếu có khai, không thì theo mặt bằng mô hình (công trình kín).
export function siteBlocks(s, pos) {
  if (s.solid || s.poly) return s;
  const f = s.open ? null : modelFootprint(pos); return { ...s, solid: f ? [f] : null };
}
export const siteCollision = (s, pos) => siteSolids(siteBlocks(s, pos));
