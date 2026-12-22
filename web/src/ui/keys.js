// Tên nút của từng việc trên thiết bị đang dùng, và bảng phím ở màn hình bắt đầu, trong Cài đặt. Lời nhắc nào cũng hỏi ở đây nên cắm tay cầm vào là chữ đổi theo.
import { T } from './i18n.js';
import { padName } from '../engine/gamepad.js';
const KB = { interact: 'E', mount: 'F', horn: 'Space', map: 'M', book: 'B', photo: 'P', job: 'G', time: 'N', camera: 'C', pure: 'X', alt: 'Q', back: 'Esc', run: 'Shift', peek: 'T', settings: 'O', move: 'WASD', shoot: 'Enter', brake: 'Space', zoom: '🖱' };
const LEFT = { interact: 'U', mount: 'O', move: 'IJKL', settings: 'Esc' };
const TOUCH = { interact: '👆', mount: '🛵', horn: '📣', map: '🗺️', book: '🛂', photo: '📷', job: '✉️', time: '🌗', camera: '⚙️', pure: '⚙️', alt: '⇄', back: '✕', run: '🏃', peek: '🗺️', settings: '⚙️', shoot: '📷', brake: '🛑', zoom: '🤏' };
const LIST = { // [việc, khoá chữ]
  key: [['move', 'k_move'], ['run', 'k_run'], ['interact', 'k_use'], ['alt', 'k_alt'], ['mount', 'k_bike'], ['horn', 'k_horn'], ['map', 'k_map'], ['book', 'k_book'], ['job', 'k_env'], ['photo', 'k_photo'], ['time', 'k_time'], ['camera', 'k_view'], ['pure', 'k_pure'], ['peek', 'k_peek'], ['settings', 'k_settings']],
  touch: [['n_stick', 't_move'], ['n_ring', 'k_ring'], ['n_lookT', 't_look'], ['n_pinch', 'k_pinch'], ['n_tap', 'k_tap'], ['mount', 'k_bike'], ['horn', 'k_horn1'], ['brake', 'k_brake']],
  pad: [['move', 'k_move'], ['look', 'k_look'], ['run', 'k_run'], ['interact', 'k_use'], ['alt', 'k_alt'], ['horn', 'k_horn1'], ['mount', 'k_bike'], ['brake', 'k_brake'], ['photo', 'k_photo'], ['map', 'k_map'], ['book', 'k_book'], ['job', 'k_env'], ['camera', 'k_view'], ['peek', 'k_peek'], ['settings', 'k_settings'], ['back', 'a_close']],
};
export class Keys {
  constructor(input) { this.input = input; }
  name(a) {
    const I = this.input, d = I.device, L = I.lefty; if (a.startsWith('n_')) return T(a); if (a === 'look') return T(d === 'pad' ? (L ? 'n_lookPL' : 'n_lookP') : d === 'touch' ? 'n_lookT' : 'n_look'); if (a === 'move' && d !== 'key') return T(d === 'pad' ? (L ? 'n_movePL' : 'n_moveP') : 'n_moveT');
    if (d === 'pad') return a === 'shoot' ? padName(I.pad.kind, 'interact') : a === 'brake' ? padName(I.pad.kind, 'brake') : a === 'pure' || a === 'time' ? padName(I.pad.kind, 'settings') : padName(I.pad.kind, a) || KB[a] || '';
    if (d === 'touch') return TOUCH[a] || ''; return (L && LEFT[a]) || KB[a] || a;
  }
  // viết tên nút vào một ô. Tay cầm lạ thì vẽ bốn nút mặt, tô đậm nút cần bấm: tay nào cũng nhận ra vị trí
  put(el, n) { if (n[0] !== '◆') { el.textContent = n; return el; } const on = '↓→←↑'.indexOf(n[1]), P = [[12, 19.5], [19.5, 12], [4.5, 12], [12, 4.5]]; el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${P.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === on ? 4.4 : 2.6}" fill="${i === on ? '#e0a81c' : 'currentColor'}" opacity="${i === on ? 1 : 0.45}"/>`).join('')}</svg>`; return el; }
  rows(d = this.input.device) { return LIST[d].map(([a, k]) => [this.name(a), T(k)]); }
  fill(box, d) { box.replaceChildren(...this.rows(d).map(([n, t]) => { const r = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); b.className = box.classList.contains('phimbang') ? 'phim' : ''; this.put(b, n); s.textContent = t; r.append(b, ' ', s); return r; })); }
}
