// Tai và mắt. Một việc xảy ra ở đâu đó: người này có nghe, có thấy không, rõ tới đâu, và bao lâu sau mới kịp phản ứng.
// Hàm thuần; bức tường do người gọi hỏi nav.raycast (tốn, nên có hạn mức mỗi khung).
import { hash } from '../core/util.js';

export const SIGHT = 18, NEAR = 2.5, EYE = 1.5, CONE = 0.5; // nhìn xa nhất (m) · gần thế này thì sau lưng cũng biết · tầm mắt · cos nửa nón nhìn 120°
export const MUFFLE = 0.3; // tiếng vòng qua tường chỉ còn chừng này tầm
export const FAR = 90;     // việc to hơn mức này (sấm, mưa, tàu) thì tường không giấu được
// e: { mag }, K: EV[loại], d: khoảng cách, dot: cos góc giữa hướng mặt và hướng tới việc, wall: có tường chắn không
// Trả về null (không hay biết) hoặc { l: rõ 0..1, ear: biết nhờ tai, saw: có thấy tận mắt không }. Nghe mà không thấy thì biết có việc nhưng không biết ai làm.
export function reach(e, K, d, dot, wall) {
  const far = K.r >= FAR; if (d > K.r) return null; if (far) wall = false;
  const saw = !wall && d < Math.min(K.r, SIGHT) && (d < NEAR || dot > CONE); let l = 0;
  if (K.tai) l = 1 - d / (wall ? K.r * MUFFLE : K.r);
  if (saw) l = Math.max(l, 1 - d / Math.min(K.r, SIGHT * 1.2)); if (l <= 0.02) return null;
  return { l: Math.min(1, l * (0.4 + 0.6 * e.mag)), ear: !!K.tai, saw };
}
// Độ trễ, giây. Hai phần ba là nết của riêng người ấy (chậm thì lần nào cũng chậm), một phần ba tuỳ lúc. Người già chậm thêm.
export function delay(b, seed, ear) { const k = hash(b.s, 131) * 0.65 + hash(b.s ^ Math.imul(seed, 2654435761), 132) * 0.35; return (ear ? 0.25 + 0.2 * k : 0.4 + 0.5 * k) + (b.old ? 0.12 + 0.12 * hash(b.s, 133) : 0); }
// có tường nào giữa mắt người ở (x, z) và chỗ (ex, ez) không
export function blocked(nav, x, z, ex, ez) { const dx = ex - x, dz = ez - z, d = Math.hypot(dx, dz); if (d < 1) return false; const m = d - 0.45; return nav.raycast(x, z, dx / d, dz / d, m, EYE, 0) < m - 0.01; }
export const facing = (a, x, z) => { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz) || 1; return (Math.sin(a.yaw) * dx + Math.cos(a.yaw) * dz) / d; };
