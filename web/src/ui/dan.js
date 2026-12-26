// Mấy bước đầu của người mới, mỗi lúc MỘT việc: đi được đã, rồi mới tới tấm ảnh, rồi mới tới xe và bản đồ. Vòng 8 bày cả ba cùng lúc ngay sau lời mở mà không chỗ nào nói cách đi.
// Bước nào tự làm được rồi thì lời ấy cất ngay. Không khoá gì, không đổi mục tiêu, không giữ biển nào trên màn hình.
import { T } from './i18n.js';
const $ = (id) => document.getElementById(id);
export class Dan {
  constructor(g) { this.g = g; this.b = 0; this.t = 0; this.xe = false; }
  get ban() { return this.b > 0; }
  batDau() { const p = this.g.player.pos; this.b = 1; this.t = 0; this.x = p.x; this.z = p.z; $('hud').classList.add('buoc1'); this.ve(); }
  // cảm ứng: vẽ mờ đúng cái cần sẽ hiện dưới ngón tay, ở bên đang dùng để đi; phím và tay cầm: một lời nhắn
  ve() { const { input: I, hud } = this.g, E = $('dan'); this.may = I.device; if (I.device === 'touch') { E.classList.toggle('phai', !!I.lefty); $('dan-chu').textContent = T('g_diT'); E.classList.remove('hidden'); if (hud._toastText === this.loi) hud.toastT = Math.min(hud.toastT, 0.01); } else { E.classList.add('hidden'); hud.toast((this.loi = T(I.device === 'pad' ? 'g_diP' : 'g_di')), 24, '', '👣', true); } }
  xong1() { const { hud } = this.g; $('dan').classList.add('hidden'); $('hud').classList.remove('buoc1'); if (this.loi && hud._toastText === this.loi) hud.toastT = Math.min(hud.toastT, 0.01); this.b = 2; this.t = 0; }
  update(dt) {
    if (!this.b) return; const { hud, player: P, input: I, story: S, G } = this.g, che = hud.modal || G.photo || S.busy; if (this.b === 1) $('dan').classList.toggle('an', !!che || (I.device === 'touch' && I.stick.id !== null)); if (che) return; this.t += dt;
    if (this.b === 1) { if (I.device !== this.may) this.ve(); if (Math.hypot(P.pos.x - this.x, P.pos.z - this.z) > 1 || P.mode !== 'walk' || this.t > 24) this.xong1(); return; }
    if (hud.toastT > 0 || hud.cardOpen || this.t < 2.5) return; // thẻ dấu và lời đang hiện được đọc xong đã
    if (this.b === 2) { this.b = 3; this.t = 0; if (S.active && S.open().length) hud.toast(T(I.device === 'touch' ? 'st_raiseT' : 'st_raise'), 9, '', '✉️'); return; }
    if (this.t < 14) return; this.b = 0; hud.toast(T((P.mode === 'bike' ? 'g_dau' : 'g_bike') + (I.device === 'touch' ? 'T' : '')), 10);
  }
}
