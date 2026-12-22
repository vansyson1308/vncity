// Lý lịch sinh từ mã số: cùng một mã thì mọi lần chơi đều ra đúng người ấy (tên, tuổi, nghề, tính nết, gia đình), nên cả thành phố có danh tính mà không tốn byte lưu nào.
//   d:cx:cz:i    dân phố, nhà ở ô (cx, cz)      q:cx:cz:ca:i  người quen đường: nửa tiếng ấy ngày nào cũng qua ô ấy
//   v:cx:cz:ca:i khách vãng lai, đi hết là thôi  ...:m         người đi cùng của mã đứng trước
//   s:x:z        người của một chỗ ngồi, chỗ đứng (chủ quán, khách ruột), toạ độ ×10
import { hash, clamp } from '../core/util.js';
import { JOB } from './kinds.js';
import { datTen } from './names.js';

export const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h ^ (h >>> 15)) | 0; };
const JOBS = Object.keys(JOB).filter((k) => JOB[k].share), SUM = JOBS.reduce((n, k) => n + JOB[k].share, 0);
const pickJob = (u) => { let t = u * SUM; for (const k of JOBS) { t -= JOB[k].share; if (t < 0) return k; } return 'vanphong'; };
const cache = new Map();

export function bio(id, hint = null) {
  const old = cache.get(id); if (old) return old;
  const s = seedOf(id), r = (k) => hash(s, k), kind = id[0]; let job = (hint && hint.job) || pickJob(r(1)), foreign = false;
  if (kind === 'v' && hint && hint.khach && r(2) < hint.khach) { job = 'khach'; foreign = r(3) < 0.75; }
  const A = JOB[job].age, age = (hint && hint.age) || Math.round(A[0] + (A[1] - A[0]) * r(4)), fem = hint && hint.fem !== undefined ? hint.fem : job === 'noitro' ? r(5) < 0.93 : job === 'hangrong' ? r(5) < 0.85 : job === 'quetrac' ? r(5) < 0.7 : job === 'tho' || job === 'baove' || job === 'bocvac' ? r(5) < 0.08 : r(5) < 0.52;
  // năm nét tính, tản quanh 0.5: cởi mở, tò mò, nóng, nhát, tốt bụng, và vội (nghề và tuổi kéo lệch đi một chút)
  const n = (k, base = 0.5) => clamp(base + (r(k) + r(k + 50) - 1) * 0.5, 0.02, 0.98), tinh = { coi: n(10, age > 58 || job === 'buonban' ? 0.62 : 0.46), to: n(11, age < 14 ? 0.8 : age > 60 ? 0.6 : 0.42), nong: n(12, age > 18 && age < 50 ? 0.48 : 0.34), nhat: n(13, age < 12 ? 0.6 : 0.36), tot: n(14, 0.6), voi: n(15, job === 'vanphong' ? 0.66 : job === 'huutri' ? 0.18 : 0.42) };
  const que = foreign ? 'tay' : r(20) < 0.7 ? 'hn' : r(20) < 0.83 ? 'nd' : r(20) < 0.94 ? 'na' : 'sg'; // gốc gác: chỉ nhuộm nhẹ vào lời nói
  const T = datTen({ age, fem, que, foreign, nha: kind === 'd' ? hash(seedOf(nha(id)), 26) : null }, r); // tên theo năm sinh, giới, quê (names.js)
  const b = { id, s, name: T.ten, ho: T.ho, dem: T.dem, goi: T.goi || null, fem, age, job, que, foreign, tinh, kid: age < 15, old: age > 58, con: age > 32 && age < 75 ? (r(22) * 3.2) | 0 : 0, vo: age > 26 && r(23) < 0.8, thich: ['trada', 'caphe', 'bia', 'an'][(r(24) * 4) | 0], nui: r(25) }; // con: số con · thich: loại quán hay ngồi
  cache.set(id, b); if (cache.size > 3000) cache.delete(cache.keys().next().value); return b;
}

// Người nhà: ba mã dân phố liền nhau chung một cửa. Trả về [{ id, la }], la là vai của họ đối với mình suy từ tuổi: 'vochong', 'anhem', 'con', 'bome', 'chau', 'ongba'
export const nha = (id) => { const p = id.split(':'); return p[0] === 'd' && p.length === 4 ? `n:${p[1]}:${p[2]}:${Math.floor(+p[3] / 3)}` : `n:${id}`; };
export function kin(id) {
  const p = id.split(':'); if (p[0] !== 'd' || p.length !== 4) return []; const me = bio(id), g = +p[3] - (+p[3] % 3);
  return [g, g + 1, g + 2].filter((j) => j !== +p[3]).map((j) => { const q = bio(`d:${p[1]}:${p[2]}:${j}`), d = q.age - me.age; return { id: q.id, la: d > 40 ? 'ongba' : d > 17 ? 'bome' : d < -40 ? 'chau' : d < -17 ? 'con' : q.fem !== me.fem && Math.min(q.age, me.age) > 25 && Math.abs(d) < 12 ? 'vochong' : 'anhem' }; });
}
