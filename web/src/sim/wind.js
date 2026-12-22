// Gió giật. Gió không thổi đều: từng đợt chạy dọc theo hướng gió qua phố, tới đâu cờ, lá, bạt, vạt áo động tới đó. Hỏi ở đâu, lúc nào cũng ra cùng một số,
// nên lá bay, bạt phồng, chim nép đều do cùng một đợt gió. gust trả về hệ số nhân với sức gió: khoảng 0,5 lúc lặng, tới 1,7 khi đợt gió đi qua.
import { hash, smooth } from '../core/util.js';
export const RUN = 9, BEAT = 10; // đợt gió chạy 9 m/s, độ mười giây một đợt
export function gust(x, z, t, dx, dz) { const u = t - (x * dx + z * dz) / RUN, i = Math.floor(u / BEAT), f = u / BEAT - i; let g = 0.55 + 0.08 * Math.sin(u * 1.9) * Math.sin(u * 0.7 + 1); for (let k = 0; k < 2; k++) { const s = f + k - 0.55 * hash(i - k, 31); if (s > 0) g += 1.15 * hash(i - k, 32) ** 1.6 * smooth(0, 0.09, s) * Math.exp(-s * 4.2); } return g; }
