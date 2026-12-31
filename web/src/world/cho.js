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
export { D as MAT_BANG };
