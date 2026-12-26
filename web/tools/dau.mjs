// Đi một tuyến thì phải nhận đúng những dấu nào, theo thứ tự nào: suy từ đường đã đi và dữ liệu điểm, không ghi tay danh sách.
// Vòng 7 hỏi "(có dấu hồ hoặc Bưu điện) và có dấu Bưu điện", tức là chỉ hỏi Bưu điện: thiếu mọi dấu khác vẫn xanh.
import { banKinh } from '../src/game/moc.js';
// đường: [[x, z], ...] những chỗ đã đi qua, theo thứ tự; co: dấu đã có từ trước. Món ăn không tự đóng dấu (phải mua) nên không tính ở đây.
// Trả về [{ id, chac }]: chac là đi sâu vào vùng nhận dấu (hơn 1,2 m), phải có; chạm mép thì có cũng được, không có cũng được.
export function mongDau(duong, places, co = []) {
  const cu = new Set(co), out = [], D = []; duong.forEach((b, i) => { if (!i) { D.push(b); return; } const a = duong[i - 1], n = Math.min(40, Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4))); for (let k = 1; k <= n; k++) D.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
  for (const it of places) { if (cu.has(it.id) || (it.kind === 'food' && it.price)) continue; const R = banKinh(it), i = D.findIndex(([x, z]) => Math.hypot(x - it.x, z - it.z) <= R); if (i < 0) continue; out.push({ id: it.id, i, chac: D.some(([x, z]) => Math.hypot(x - it.x, z - it.z) <= R - 1.2) }); }
  return out.sort((a, b) => a.i - b.i);
}
// nhan: [[id, x, z], ...] dấu thật sự nhận được và chỗ đứng lúc nhận
export function xetDau(nhan, mong, places) {
  const by = new Map(places.map((p) => [p.id, p])), co = nhan.map((d) => d[0]), thieu = mong.filter((m) => m.chac && !co.includes(m.id)).map((m) => m.id), la = nhan.filter(([id]) => !mong.some((m) => m.id === id) && !(by.get(id)?.kind === 'food')).map((d) => d[0]);
  const xa = nhan.filter(([id, x, z]) => by.has(id) && Math.hypot(x - by.get(id).x, z - by.get(id).z) > banKinh(by.get(id)) + 0.6).map((d) => d[0]), lap = co.filter((id, i) => co.indexOf(id) !== i), thuTu = mong.map((m) => m.id).filter((id) => co.includes(id)), that = co.filter((id) => thuTu.includes(id)), I = (id) => mong.find((m) => m.id === id).i;
  const dao = that.some((id, i) => i && I(id) + 6 < I(that[i - 1])); // hai vùng chạm mép gần như cùng lúc thì không kể thứ tự
  const loi = [thieu.length && `thiếu dấu ${thieu}`, la.length && `dấu không nằm trên tuyến ${la}`, xa.length && `nhận dấu ngoài tầm ${xa}`, lap.length && `nhận hai lần ${lap}`, dao && `sai thứ tự ${that}, đúng ra ${thuTu}`].filter(Boolean);
  return { ok: !loi.length && mong.some((m) => m.chac), loi: loi.join('; ') || (mong.some((m) => m.chac) ? `đủ ${that.length} dấu trên tuyến, đúng thứ tự, đúng tầm: ${that.join(' → ')}` : 'tuyến không qua dấu nào, bài thử vô nghĩa') };
}
