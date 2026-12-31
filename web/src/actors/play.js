// Diễn hoạt hình của một người: chọn đoạn, chuyển đoạn cho mượt, bước chân khớp mặt đất, đầu quay nhìn. Không three.js.
// Trạng thái nằm ngay trong người (a): c đoạn đang diễn, ph đã diễn tới đâu, p đoạn trước, pp chỗ dừng của nó, w trọng số đoạn mới 0..1, foot pha bước chân.
import { CLIPS, SITTING } from './pose.js';
import { clamp, wrapAngle } from '../core/util.js';

export const CLIP = Object.fromEntries(CLIPS.map((c) => [c.name, c])), MAXTURN = 1.22; // đầu quay tối đa 70 độ mỗi bên
const DOWN = 0.95; // giây để ngồi xuống
// đồ hiện ra trong tay phải theo việc đang diễn
const TAY = { phone: 'dienthoai', sitphone: 'dienthoai', di_phone: 'dienthoai', tea: 'coc', chupanh: 'dienthoai', quat: 'quatnan', rot: 'am', ngoi_rot: 'am', quet: 'choi', di_quet: 'choi', o: 'o', di_o: 'o', gay: 'gay', di_gay: 'gay', be: 'thung', di_be: 'thung', baba: 'bao', ngoi_baba: 'bao', dovai: 'thuoc', duavai: 'goivai', vac: 'cuondai', di_vac: 'cuondai', di_lui: 'cuondai' };
export const inHand = (a) => TAY[a.w < 0.5 && a.p ? a.p : a.c] || null;

// đoạn name cho người đang ngồi thì lấy bản ngồi (vay → ngoi_vay); không có bản ngồi thì thôi, khỏi bật dậy
export const seated = (name) => (SITTING.has(name) ? name : name === 'talk' ? 'ngoi_khoatay' : name === 'phone' ? 'sitphone' : name === 'work' ? 'sitwork' : CLIP[`ngoi_${name}`] ? `ngoi_${name}` : null);
export const walking = (name) => (CLIP[name] && CLIP[name].loco ? name : CLIP[`di_${name}`] ? `di_${name}` : null);

function swap(a, name, sec) { a.p = a.c; a.pp = CLIP[a.c].loco ? null : a.ph; a.c = name; a.ph = 0; a.w = 0; a.wd = sec; }
// muốn diễn đoạn want. hop: vừa bước được mấy mét, v: tốc độ, stride: bảng bước của từng dáng đi
export function play(a, want, dt, hop, v, stride) {
  if (!a.c) { a.c = want; a.ph = a.phase || 0; a.p = null; a.w = 1; a.wd = 0.3; a.foot = a.phase || 0; if (CLIP[want].once) a.ph = 0; }
  if (a.w < 1) a.w = Math.min(1, a.w + dt / a.wd);
  const sit = SITTING.has(want) && want !== 'xom', now = a.c === 'ngoixuong' ? a.sd > 0 : SITTING.has(a.c) && a.c !== 'xom';
  if (a.c === 'ngoixuong') { // đang ngồi xuống hay đứng lên dở thì cứ làm nốt; đổi ý giữa chừng thì quay lại từ đúng chỗ ấy
    if (sit !== now) a.sd = sit ? 1 : -1; a.ph += (a.sd * dt) / DOWN; if (a.ph > 1 || a.ph < 0) { a.ph = clamp(a.ph, 0, 1); if (a.w >= 1) { const at = a.ph; swap(a, want, 0.4); a.pp = at; } }
  } else if (want !== a.c && a.w >= 1) { if (sit !== now) { const d = sit ? 1 : -1; swap(a, 'ngoixuong', 0.28); a.sd = d; a.ph = d > 0 ? 0 : 1; } else swap(a, want, CLIP[want].loco !== CLIP[a.c].loco ? 0.26 : want === 'giatminh' || want === 'ngoi_giatminh' ? 0.12 : want === 'xom' || a.c === 'xom' ? 0.7 : 0.38); }
  const c = CLIP[a.c]; if (a.c !== 'ngoixuong' && !c.loco) { a.ph += dt / (c.dur * (0.88 + 0.24 * (a.phase || 0))); a.ph = c.once ? Math.min(1, a.ph) : a.ph % 1; }
  // dáng đi: chậm thì bước ngắn lại (trộn walk với cham cùng pha), nhanh thì chạy
  let g = 0; if (c.loco) { const slow = a.c === 'cham' || a.c === 'di_chaptay' || a.c === 'di_quet' || a.c === 'di_gay', run = a.c === 'chay' || a.c === 'chay_chedau'; if (a.c === 'walk') g = a.gait = clamp((a.gait ?? clamp((1.05 - v) / 0.45, 0, 1)) + clamp((1.05 - v) / 0.45 - (a.gait ?? 0), -dt * 2, dt * 2), 0, 1); const L = run ? stride.chay : slow ? stride.cham : stride.walk + (stride.cham - stride.walk) * g; a.foot = (a.foot + hop / (L * a.scale)) % 1; }
  a.g = g; return a;
}
// hai hàng khung hình và trọng số cho shader. rows: Bodies.bake.ranges · far: xa thì khỏi nội suy giữa hai khung cho nhẹ máy
export function frames(a, R, far, out) {
  const at = (name, ph) => { const r = R[name], c = CLIP[name], t = c.loco ? a.foot : ph; const f = r[0] + Math.min(t, 0.9999) * r[1]; return far ? Math.round(f) : f; };
  if (a.w < 1 && a.p) { out[0] = at(a.p, a.pp ?? 0); out[1] = at(a.c, a.ph); out[2] = a.w * a.w * (3 - 2 * a.w); } else { out[0] = at(a.c, a.ph); out[1] = a.g > 0.02 ? at('cham', 0) : 0; out[2] = a.g > 0.02 ? a.g : 0; } return out;
}
// Đầu quay về góc ty (tuyệt đối), ngẩng ey; null thì nhìn thẳng. Đầu đi trước: nhanh lúc đầu rồi hãm lại, không quá 5 rad mỗi giây.
export function gaze(a, ty, ey, dt) {
  const want = ty === null ? 0 : clamp(wrapAngle(ty - a.yaw), -MAXTURN, MAXTURN), back = ty !== null && Math.abs(wrapAngle(ty - a.yaw)) > 2.4; // ở hẳn sau lưng: không cố ngoái
  const goal = back ? 0 : want, k = 1 - Math.exp(-dt * 7); a.hy = (a.hy || 0) + clamp((goal - (a.hy || 0)) * k, -5 * dt, 5 * dt); a.hp = (a.hp || 0) + ((back ? 0 : ey || 0) - (a.hp || 0)) * k;
}
