// Ba mức chất lượng. Game tự chọn theo máy, tự hạ khi khung hình tụt (engine/renderer.js) và người chơi đổi được trong menu.
export const QUALITY = {
  low: { name: 'low', dpr: 1, minDpr: 0.6, post: false, msaa: 0, shadow: 0, shadowRange: 0, shadowEvery: 0, view: 380, near: 80, fog: 0.0044, texSize: 256, aniso: 2, clouds: false, traffic: 50, cars: 5, crowd: 10, treeDetail: 0 },
  medium: { name: 'medium', dpr: 1.25, minDpr: 0.7, post: true, msaa: 2, shadow: 1536, shadowRange: 60, shadowEvery: 3, view: 560, near: 105, fog: 0.0031, texSize: 256, aniso: 4, clouds: true, traffic: 100, cars: 9, crowd: 20, treeDetail: 1 },
  high: { name: 'high', dpr: 1.75, minDpr: 0.8, post: true, msaa: 4, shadow: 2048, shadowRange: 75, shadowEvery: 2, view: 760, near: 135, fog: 0.0023, texSize: 512, aniso: 8, clouds: true, traffic: 160, cars: 14, crowd: 32, treeDetail: 1 },
};

export function pickQuality(params) {
  const q = params.get('q');
  if (q && QUALITY[q]) return QUALITY[q];
  try { const s = localStorage.getItem('hn-quality'); if (s && QUALITY[s]) return QUALITY[s]; } catch { /* chế độ riêng tư */ }
  // lần trước tự chọn mà máy không theo nổi thì lần này nhẹ xuống một bậc (engine/renderer.js ghi lại)
  let tru = 0; try { tru = +localStorage.getItem('hn-nang') || 0; } catch { /* */ } const bac = (n) => QUALITY[['low', 'medium', 'high'][Math.max(0, n - tru)]];
  // iPhone, iPad và Firefox không khai bộ nhớ, iPhone còn khai ít nhân đi: không biết thì nhìn màn hình. Màn từ 3 điểm ảnh một chấm là máy đời cao, cho mức Vừa rồi để phần tự hạ lo tiếp.
  const touch = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency || 4, dpr = window.devicePixelRatio || 1;
  if (touch) return bac((mem === undefined ? dpr >= 2.9 : mem >= 6 && cores >= 8) ? 1 : 0);
  return bac(cores >= 8 && (mem ?? 8) >= 8 ? 2 : 1);
}
