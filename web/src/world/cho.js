// Khung toạ độ của sảnh trước chợ Đồng Xuân ở luồng chính: đổi qua lại giữa thế giới và (u, d) của mat_bang.js (u dọc mặt tiền, d sâu vào trong).
// Cả người bán, khách, tấm vải, ánh sáng trong sảnh và luật dắt xe đều hỏi ở đây, không ai tự tính lại góc.
import { DONG_XUAN as D } from './landmarks/mat_bang.js';

export const CHO = { co: false, x: 0, z: 0, c: 1, s: 0, yaw: 0 };
export function datCho(site) { CHO.co = !!site && !site.why; if (!CHO.co) return; CHO.x = site.x; CHO.z = site.z; CHO.yaw = site.yaw; CHO.c = Math.cos(site.yaw); CHO.s = Math.sin(site.yaw); }
export const choRa = (u, d) => { const x = D.tam + u, z = D.zf - d; return [CHO.x + x * CHO.c + z * CHO.s, CHO.z - x * CHO.s + z * CHO.c]; };
export const choTrong = (x, z) => { const a = x - CHO.x, b = z - CHO.z; return [a * CHO.c - b * CHO.s - D.tam, D.zf - (a * CHO.s + b * CHO.c)]; };
// hướng nhìn: 0 là quay lưng vào trong nhìn ra phố, π là nhìn vào tường lưng
export const choHuong = (a) => CHO.yaw + a;
// đang ở dưới mái sảnh (kể cả trong lòng cửa vòm). le: nới ra ngoài mấy mét
export const trongSanh = (x, z, le = 0) => { if (!CHO.co) return false; const [u, d] = choTrong(x, z); return d > -le && d < D.sau && Math.abs(u) < D.hong; };
// đang trong sảnh mà muốn tới (tx, tz) ở ngoài: chỗ phải nhắm tới bây giờ để ra bằng cửa gần nhất tính cả quãng ngoài. Ở ngoài sảnh thì null
export const raCua = (x, z, [tx, tz]) => { if (!trongSanh(x, z, 0.3)) return null; const [u, d] = choTrong(x, z), [a, b] = choTrong(tx, tz); let m = null, q = 1e9; for (const [c, w] of D.cua) { const l = Math.hypot(c - u, d) + Math.hypot(a - c, b); if (l < q) { q = l; m = [c, w]; } } return Math.abs(u - m[0]) < m[1] / 2 - 0.6 || d < 2.4 ? choRa(m[0], -3) : choRa(m[0], 2.2); };
// bản lưu cũ hay cú đi nhanh rơi đúng vào lòng một vật đặc (quầy, kệ, cột, mảng tường): va chạm chỉ có mép nên không tự đẩy ra được. Trả về chỗ trống gần nhất, hoặc null nếu đang đứng chỗ trống
const LE = 0.34, trongVat = (u, d, l = LE - 0.004) => D.dac.some(([a, b, c, e]) => u > a - l && u < c + l && d > b - l && d < e + l);
export const raKhoi = (x, z) => {
  if (!CHO.co) return null; const [u0, d0] = choTrong(x, z); if (Math.abs(u0) > 40 || d0 < -1 || d0 > 86 || !trongVat(u0, d0, 0.2)) return null; const U = [u0], V = [d0]; for (const [a, b, c, e] of D.dac) { U.push(a - LE, c + LE); V.push(b - LE, e + LE); }
  let m = null, q = 1e9; for (const u of U) for (const d of V) { const l = Math.hypot(u - u0, d - d0); if (l < q && !trongVat(u, d)) { q = l; m = [u, d]; } } return m && choRa(...m);
};
export { D as MAT_BANG };
