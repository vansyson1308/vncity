// Mặt đứng nhà Hà Nội vẽ thủ tục: mỗi lớp là một gian × một tầng (nhà ống, cửa hàng, biệt thự Pháp, tập thể...).
// Shader chọn lớp theo từng gian, từng tầng và nhuộm màu vôi theo hạt giống của nhà, nên mỗi nhà một vẻ
// mà toàn bộ nhà của một ô phố vẫn chỉ là một lệnh vẽ.
import * as THREE from 'three';
import { rng } from '../core/util.js';
import { makeCanvas } from './textures.js';
import { SKY_GLSL, skyU } from '../engine/sky.js';
import { FIELD_GLSL, litFragment } from '../engine/fields.js';
import { L } from './layers.js';
import { PAL, SIGN_COLORS } from './signs.js';

// Kênh alpha là mặt nạ 'kính / trong nhà sáng đèn' (0..1, pha trộn mượt qua mipmap). Lớp cửa hàng thì alpha là
// phần trong nhà hắt sáng ban đêm; lớp khác thì là kính phản chiếu trời. Dải biển hiệu nằm ở vị trí cố định (SIGN_*).
const M_SIGN = 0, M_LIT = 255, M_GLASS = 255;
const PLASTER = '#e9e5dc';

class Pen {
  constructor(S, seed) {
    this.S = S; this.k = S / 512; this.R = rng(seed);
    this.c = makeCanvas(S); this.m = makeCanvas(S);
    this.g = this.c.getContext('2d'); this.mg = this.m.getContext('2d');
    this.mg.fillStyle = '#000'; this.mg.fillRect(0, 0, S, S);
  }
  // toạ độ thiết kế 512×512, gốc ở góc trên trái, y hướng xuống
  rect(x, y, w, h, col, mask) {
    const k = this.k; this.g.fillStyle = col; this.g.fillRect(x * k, y * k, w * k, h * k);
    if (mask !== undefined) { this.mg.fillStyle = `rgb(${mask},${mask},${mask})`; this.mg.fillRect(x * k, y * k, w * k, h * k); }
    return this;
  }
  grad(x, y, w, h, c0, c1, horiz = false) {
    const k = this.k, gr = horiz ? this.g.createLinearGradient(x * k, 0, (x + w) * k, 0) : this.g.createLinearGradient(0, y * k, 0, (y + h) * k);
    gr.addColorStop(0, c0); gr.addColorStop(1, c1); this.g.fillStyle = gr; this.g.fillRect(x * k, y * k, w * k, h * k); return this;
  }
  line(x0, y0, x1, y1, col, w = 2) { const k = this.k, g = this.g; g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); g.moveTo(x0 * k, y0 * k); g.lineTo(x1 * k, y1 * k); g.stroke(); return this; }
  noise(x, y, w, h, n, cols, r0 = 0.6, r1 = 2, alpha = 0.5) {
    const k = this.k, g = this.g, R = this.R;
    for (let i = 0; i < n; i++) { g.globalAlpha = alpha * (0.3 + R() * 0.7); g.fillStyle = cols[(R() * cols.length) | 0]; const r = (r0 + R() * (r1 - r0)) * k; g.beginPath(); g.arc((x + R() * w) * k, (y + R() * h) * k, r, 0, 7); g.fill(); }
    g.globalAlpha = 1; return this;
  }
  // vệt nước mưa chảy từ (x,y) xuống
  streak(x, y, len, w = 10, a = 0.22) {
    const k = this.k, g = this.g, gr = g.createLinearGradient(0, y * k, 0, (y + len) * k);
    gr.addColorStop(0, `rgba(60,58,48,${a})`); gr.addColorStop(1, 'rgba(60,58,48,0)'); g.fillStyle = gr; g.fillRect((x - w / 2) * k, y * k, w * k, len * k); return this;
  }
  text(s, x, y, size, col, font = 'bold', align = 'center') { const g = this.g; g.font = `${font} ${size * this.k}px "Be Vietnam Pro", Arial, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x * this.k, y * this.k); return this; }

  // ----- cấu kiện -----
  plaster(col = PLASTER) {
    this.rect(0, 0, 512, 512, col);
    this.noise(0, 0, 512, 512, 900, ['#d9d5cb', '#f2efe8', '#cfcbc0'], 0.6, 2.2, 0.35);
    this.noise(0, 0, 512, 512, 10, ['#c9c5b8'], 14, 46, 0.12);
    return this;
  }
  floorLine(col = '#cfcabd') { this.rect(0, 496, 512, 16, col).rect(0, 494, 512, 3, 'rgba(0,0,0,0.25)'); return this; }
  // cửa sổ kính có khung; shutters: màu cánh chớp mở sang hai bên (hoặc null)
  window(x, y, w, h, { frame = '#f4f1ea', glass = '#1f2a33', bars = 2, rows = 2, shutters = null, grille = false, sill = true } = {}) {
    const f = 7;
    this.rect(x - f, y - f, w + 2 * f, h + 2 * f, frame);
    this.rect(x, y, w, h, glass, M_GLASS);
    this.grad(x, y, w, h * 0.5, 'rgba(160,190,210,0.28)', 'rgba(160,190,210,0)');
    for (let i = 1; i < bars; i++) this.rect(x + (w * i) / bars - 2, y, 4, h, frame, 0);
    for (let j = 1; j < rows; j++) this.rect(x, y + (h * j) / rows - 2, w, 4, frame, 0);
    if (grille) { for (let i = 0; i <= 6; i++) this.rect(x + (w * i) / 6 - 1, y, 2, h, '#2d3136', 0); for (let j = 1; j < 4; j++) this.rect(x, y + (h * j) / 4 - 1, w, 2, '#2d3136', 0); }
    if (shutters) for (const sx of [x - f - w * 0.46, x + w + f]) this.louver(sx, y - f + 2, w * 0.46, h + 2 * f - 4, shutters);
    if (sill) { this.rect(x - f - 6, y + h + f, w + 2 * f + 12, 8, '#d8d4c8'); this.rect(x - f - 6, y + h + f + 8, w + 2 * f + 12, 3, 'rgba(0,0,0,0.22)'); this.streak(x + w * 0.2, y + h + f + 10, 70, 8, 0.16).streak(x + w * 0.8, y + h + f + 10, 54, 7, 0.14); }
    return this;
  }
  louver(x, y, w, h, col) {
    this.rect(x, y, w, h, col, 0);
    for (let j = y + 6; j < y + h - 4; j += 9) this.rect(x + 4, j, w - 8, 3, 'rgba(0,0,0,0.3)');
    this.rect(x, y, w, 3, 'rgba(255,255,255,0.15)').rect(x, y, 2, h, 'rgba(0,0,0,0.25)').rect(x + w - 2, y, 2, h, 'rgba(0,0,0,0.25)');
    return this;
  }
  // ban công: sàn đua ra và lan can
  balcony(y, h, kind = 'iron', col = '#2b2f33', x = 26, w = 460) {
    this.rect(x - 8, y + h, w + 16, 16, '#cdc8bb').rect(x - 8, y + h + 16, w + 16, 9, 'rgba(0,0,0,0.38)');
    this.streak(x + 30, y + h + 24, 60, 14, 0.18).streak(x + w - 60, y + h + 24, 46, 12, 0.16);
    if (kind === 'iron') { for (let i = 0; i <= 26; i++) this.rect(x + (w * i) / 26 - 1.5, y, 3, h, col); this.rect(x, y, w, 6, col).rect(x, y + h * 0.55, w, 3, col).rect(x, y + h - 5, w, 5, col); }
    else if (kind === 'inox') { for (let j = 0; j < 4; j++) this.rect(x, y + (h * j) / 4, w, 5, '#b9bfc4'); for (let i = 0; i <= 4; i++) this.rect(x + (w * i) / 4 - 3, y, 6, h, '#aeb4b9'); }
    else if (kind === 'glass') { this.rect(x, y + 6, w, h - 6, 'rgba(120,160,170,0.55)'); this.rect(x, y, w, 7, '#b9bfc4'); }
    else { this.rect(x, y, w, h, '#d9d4c6'); for (let i = 0; i < 14; i++) this.rect(x + 14 + (w - 28) * (i / 13) - 7, y + 14, 14, h - 28, 'rgba(0,0,0,0.3)'); this.rect(x, y, w, 9, '#e6e1d4'); }
    return this;
  }
  plant(x, y, s = 1) { const g = this.g, k = this.k, R = this.R; this.rect(x - 10 * s, y - 14 * s, 20 * s, 14 * s, '#9a5a3c'); for (let i = 0; i < 9; i++) { g.fillStyle = ['#3f7a34', '#2f5f2a', '#55903e'][(R() * 3) | 0]; g.beginPath(); g.arc((x + (R() - 0.5) * 30 * s) * k, (y - 20 * s - R() * 26 * s) * k, (7 + R() * 7) * s * k, 0, 7); g.fill(); } return this; }
  ac(x, y) { this.rect(x, y, 66, 44, '#e3e3df').rect(x, y + 44, 66, 4, 'rgba(0,0,0,0.3)'); const g = this.g, k = this.k; g.strokeStyle = '#8f9396'; g.lineWidth = 2 * k; g.beginPath(); g.arc((x + 24) * k, (y + 22) * k, 15 * k, 0, 7); g.stroke(); this.rect(x + 48, y + 8, 12, 28, '#c9c9c4'); this.streak(x + 30, y + 48, 80, 9, 0.2); return this; }
  // biển hiệu: nền xám (shader nhuộm màu theo gian), chữ giả bằng các nét sáng
  sign(x, y, w, h) {
    this.rect(x, y, w, h, '#b4b4b4', M_SIGN).rect(x, y, w, 4, '#e6e6e6', M_SIGN).rect(x, y + h - 4, w, 4, '#8a8a8a', M_SIGN);
    const R = this.R; let cx = x + 22; const big = h * 0.42;
    while (cx < x + w - 40) { const cw = 12 + R() * 22; this.rect(cx, y + h * 0.24, cw, big, '#ffffff', M_SIGN); cx += cw + 6 + (R() < 0.22 ? 16 : 0); }
    cx = x + 40; while (cx < x + w - 60) { const cw = 8 + R() * 30; this.rect(cx, y + h * 0.76, cw, h * 0.1, '#f0f0f0', M_SIGN); cx += cw + 7; }
    this.rect(x, y + h, w, 6, 'rgba(0,0,0,0.35)');
    return this;
  }
  rollBox(y) { this.rect(30, y, 452, 26, '#8d9499').rect(30, y + 26, 452, 4, 'rgba(0,0,0,0.4)'); return this; }
  step() { this.rect(0, 492, 512, 20, '#a9a79f').rect(0, 490, 512, 3, 'rgba(0,0,0,0.3)'); return this; }
  dirtBase() { this.grad(0, 400, 512, 112, 'rgba(70,64,50,0)', 'rgba(70,64,50,0.34)'); return this; }
}

export function facadeLayers(S = 512) {
  const out = [], masks = [];
  const add = (seed, fn) => { const p = new Pen(S, seed); fn(p); out.push(p.c); masks.push(p.m); };
  const GREEN = '#3f6a4c', BROWN = '#6b4a30', TEAL = '#2f6f78', BLUE = '#4a78a8';

  // ---- 0..5 tầng trên nhà ống ----
  add(1, (p) => { // ban công sắt, cửa gỗ chớp
    p.plaster().floorLine();
    p.rect(176, 110, 160, 300, '#f1ede4'); p.louver(184, 150, 70, 260, GREEN).louver(258, 150, 70, 260, GREEN);
    p.rect(184, 118, 144, 26, '#22303a', M_GLASS).rect(254, 118, 4, 26, '#f1ede4', 0);
    p.window(60, 190, 70, 120, { bars: 2, rows: 2, grille: true });
    p.balcony(330, 104, 'iron'); p.plant(80, 432, 0.9).plant(430, 432, 1.1); p.rect(0, 60, 512, 10, '#d9d5c9').rect(0, 70, 512, 3, 'rgba(0,0,0,0.18)');
  });
  add(2, (p) => { // hai cửa sổ cao, cánh chớp mở
    p.plaster().floorLine();
    p.window(98, 120, 96, 270, { shutters: GREEN, bars: 2, rows: 3 }); p.window(318, 120, 96, 270, { shutters: GREEN, bars: 2, rows: 3 });
    p.rect(0, 56, 512, 14, '#dcd8cc').rect(0, 70, 512, 4, 'rgba(0,0,0,0.2)'); p.streak(250, 74, 120, 16, 0.14);
  });
  add(3, (p) => { // nhà mới: cửa kính nhôm, lan can inox, cục nóng điều hoà
    p.plaster('#ece9e2').floorLine('#d4d0c6');
    p.rect(70, 96, 372, 320, '#dfe3e6'); p.rect(78, 104, 356, 304, '#27343d', M_GLASS); p.grad(78, 104, 356, 150, 'rgba(170,200,215,0.32)', 'rgba(170,200,215,0)');
    for (const x of [164, 254, 344]) p.rect(x, 104, 5, 304, '#dfe3e6', 0); p.rect(78, 160, 356, 5, '#dfe3e6', 0);
    p.balcony(330, 96, 'inox'); p.ac(440, 60);
  });
  add(4, (p) => { // chuồng cọp: lồng sắt đua ra, quần áo phơi
    p.plaster('#e4e0d4').floorLine();
    p.window(120, 150, 270, 190, { bars: 3, rows: 2, sill: false });
    p.rect(86, 108, 340, 16, '#7f8a92').rect(86, 124, 340, 5, 'rgba(0,0,0,0.3)');
    const cols = ['#c94a4a', '#e9e3d0', '#4a78a8', '#e0b23c', '#6aa07a', '#d98aa8', '#f2f2ee'];
    for (let i = 0; i < 7; i++) p.rect(104 + i * 44, 150 + p.R() * 14, 34, 70 + p.R() * 60, cols[(p.R() * cols.length) | 0]);
    for (let i = 0; i <= 17; i++) p.rect(86 + i * 20 - 1.5, 124, 3, 250, '#5d6a72'); for (let j = 0; j < 5; j++) p.rect(86, 124 + j * 62, 340, 3, '#5d6a72');
    p.rect(80, 374, 352, 12, '#77828a').rect(80, 386, 352, 6, 'rgba(0,0,0,0.3)'); p.streak(150, 392, 90, 16, 0.24).streak(360, 392, 70, 14, 0.2);
    p.ac(20, 250); p.plant(250, 372, 0.8);
  });
  add(5, (p) => { // ốp gạch men, ban công xây
    p.plaster('#e6e3da');
    for (let i = 0; i < 512; i += 32) p.rect(i, 0, 1.5, 512, 'rgba(120,118,108,0.35)'); for (let j = 0; j < 512; j += 16) p.rect(0, j, 512, 1.5, 'rgba(120,118,108,0.3)');
    p.floorLine();
    p.rect(90, 120, 150, 290, '#ece8de'); p.rect(98, 128, 134, 282, '#5b3f2a'); p.rect(104, 136, 58, 150, '#22303a', M_GLASS).rect(168, 136, 58, 150, '#22303a', M_GLASS);
    p.window(300, 160, 130, 150, { bars: 2, rows: 2 });
    p.balcony(330, 100, 'concrete'); p.plant(330, 330, 0.9);
  });
  add(6, (p) => { // tường ngõ: cửa sổ nhỏ có song, mái che tôn, ống nước
    p.plaster('#e2ded2').floorLine();
    p.window(180, 170, 150, 170, { bars: 2, rows: 2, grille: true });
    p.rect(150, 130, 210, 20, '#6f8296').rect(150, 150, 210, 5, 'rgba(0,0,0,0.3)');
    p.rect(440, 0, 12, 512, '#8f958f').rect(452, 0, 3, 512, 'rgba(0,0,0,0.2)');
    p.rect(60, 380, 50, 70, '#c8ccc8').rect(66, 388, 38, 30, '#3a4044'); p.streak(255, 362, 90, 18, 0.2);
    p.line(0, 100, 512, 86, '#22262a', 3).line(0, 112, 512, 104, '#22262a', 2);
  });

  // ---- 6..10 cửa hàng tầng trệt ----
  const shopBase = (p) => { p.plaster('#dedad0'); p.sign(22, 14, 468, 104); };
  add(11, (p) => { // cửa hàng mở, hàng bày ra
    shopBase(p); p.rollBox(122);
    p.grad(36, 152, 440, 340, '#3a3026', '#15110d'); p.rect(36, 152, 440, 340, 'rgba(0,0,0,0)', M_LIT);
    p.rect(60, 164, 392, 8, '#fff6d8', M_LIT);
    const cols = ['#c94a4a', '#e0b23c', '#4a78a8', '#6aa07a', '#e9e3d0', '#d98aa8', '#8a5ac0', '#f08a3a'];
    for (let r = 0; r < 4; r++) { p.rect(50, 200 + r * 62, 412, 5, '#7a6248', M_LIT); for (let i = 0; i < 14; i++) p.rect(54 + i * 29, 206 + r * 62 - 44 + p.R() * 8, 24, 40 - p.R() * 8, cols[(p.R() * cols.length) | 0], M_LIT); }
    for (let i = 0; i < 6; i++) p.rect(46 + i * 72, 440 + p.R() * 10, 62, 52, cols[(p.R() * cols.length) | 0], M_LIT);
    p.step();
  });
  add(12, (p) => { // cửa cuốn đóng
    shopBase(p); p.rollBox(122);
    p.rect(36, 152, 440, 340, '#8b98a3'); for (let j = 152; j < 492; j += 14) p.rect(36, j, 440, 3, 'rgba(0,0,0,0.22)').rect(36, j + 3, 440, 2, 'rgba(255,255,255,0.14)');
    p.rect(36, 470, 440, 22, '#6f7b85'); p.noise(36, 300, 440, 190, 220, ['#6f6a5a'], 1, 4, 0.25);
    p.rect(120, 250, 110, 64, '#f2f2ea').text('CHO THUÊ', 175, 274, 20, '#c0392b').text('CỬA HÀNG', 175, 298, 17, '#2c3e50');
    p.step();
  });
  add(13, (p) => { // quán cà phê cửa kính
    shopBase(p);
    p.rect(30, 128, 452, 364, '#5a3d28'); p.grad(44, 142, 250, 336, '#caa56a', '#6b4a2a'); p.rect(44, 142, 250, 336, 'rgba(0,0,0,0)', M_LIT);
    p.grad(316, 142, 152, 350, '#c79b5c', '#5f3f22'); p.rect(316, 142, 152, 350, 'rgba(0,0,0,0)', M_LIT);
    p.rect(166, 142, 6, 336, '#5a3d28', 0).rect(44, 250, 250, 6, '#5a3d28', 0).rect(390, 142, 5, 350, '#5a3d28', 0);
    p.rect(70, 330, 60, 8, '#3a2a1c', M_LIT).rect(96, 338, 8, 60, '#3a2a1c', M_LIT).rect(196, 320, 70, 8, '#3a2a1c', M_LIT).rect(226, 328, 8, 70, '#3a2a1c', M_LIT);
    p.rect(60, 160, 90, 60, '#2b2b2b', M_LIT).text('CÀ PHÊ', 105, 182, 17, '#f4e8c8').text('TRỨNG', 105, 204, 15, '#f4e8c8');
    p.grad(44, 142, 424, 120, 'rgba(180,205,220,0.25)', 'rgba(180,205,220,0)'); p.plant(26, 500, 1.3).plant(486, 500, 1.2); p.step();
  });
  add(14, (p) => { // quán ăn: quầy kính, nồi nước dùng, ghế nhựa
    shopBase(p); p.rollBox(122);
    p.grad(36, 152, 440, 340, '#4a4034', '#1c1712'); p.rect(36, 152, 440, 340, 'rgba(0,0,0,0)', M_LIT);
    p.rect(70, 162, 372, 8, '#f6f8ff', M_LIT);
    p.rect(250, 200, 180, 70, '#e8e2cf', M_LIT).text('PHỞ BÒ', 340, 224, 22, '#b3261e').text('BÚN CHẢ', 340, 252, 19, '#b3261e');
    p.rect(50, 330, 190, 162, '#c9ced2', M_LIT).rect(56, 300, 178, 36, 'rgba(190,220,230,0.75)', M_LIT).rect(50, 330, 190, 8, '#eef1f3', M_LIT);
    for (let i = 0; i < 3; i++) { p.rect(70 + i * 56, 306, 40, 26, ['#d9b46a', '#c94a3a', '#7aa05a'][i], M_LIT); }
    p.rect(150, 262, 60, 44, '#9aa0a5', M_LIT).rect(144, 256, 72, 8, '#b9bfc4', M_LIT);
    for (let i = 0; i < 4; i++) { const x = 270 + i * 52; p.rect(x, 448, 34, 8, i % 2 ? '#c8372d' : '#2f6fb0', M_LIT).rect(x + 4, 456, 5, 34, i % 2 ? '#a82c24' : '#265a90', M_LIT).rect(x + 25, 456, 5, 34, i % 2 ? '#a82c24' : '#265a90', M_LIT); }
    p.rect(300, 410, 90, 8, '#d9d9d2', M_LIT).rect(340, 418, 8, 70, '#b0b0aa', M_LIT);
    p.step();
  });
  add(15, (p) => { // cửa xếp sắt
    shopBase(p); p.rollBox(122);
    p.rect(36, 152, 440, 340, '#55626c');
    const g = p.g, k = p.k; g.strokeStyle = '#8a98a4'; g.lineWidth = 2.5 * k;
    for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo((36 + i * 34) * k, 152 * k); g.lineTo((36 + i * 34 + 170) * k, 492 * k); g.stroke(); g.beginPath(); g.moveTo((36 + i * 34 + 170) * k, 152 * k); g.lineTo((36 + i * 34) * k, 492 * k); g.stroke(); }
    p.rect(0, 152, 36, 340, '#dedad0').rect(476, 152, 36, 340, '#dedad0'); p.rect(36, 152, 440, 8, '#3f4a52').rect(36, 484, 440, 8, '#3f4a52').rect(252, 152, 8, 340, '#3f4a52');
    p.dirtBase().step();
  });
  // ---- 11 cửa nhà trong ngõ ----
  add(16, (p) => {
    p.plaster('#e2ded2');
    p.rect(60, 150, 170, 342, '#efebe1'); p.rect(70, 160, 72, 332, BROWN).rect(148, 160, 72, 332, BROWN);
    for (const x of [78, 156]) { p.rect(x, 172, 56, 130, 'rgba(0,0,0,0.22)').rect(x, 316, 56, 150, 'rgba(0,0,0,0.18)'); }
    p.rect(138, 320, 8, 30, '#c9a64a');
    p.window(300, 210, 140, 160, { bars: 2, rows: 2, grille: true });
    p.rect(250, 150, 30, 44, '#c8ccc8').rect(254, 154, 22, 20, '#30363a'); p.line(0, 120, 512, 132, '#22262a', 3);
    p.rect(40, 120, 210, 14, '#7c8c9a').rect(40, 134, 210, 5, 'rgba(0,0,0,0.3)');
    p.plant(270, 500, 1.2); p.dirtBase().step();
  });
  // ---- 12, 13 tường trơn (tường hồi, tường giáp ranh) ----
  add(21, (p) => {
    p.plaster('#dcd8cc'); p.noise(0, 0, 512, 512, 26, ['#b9b4a4', '#c9c4b4', '#a9a696'], 20, 70, 0.22);
    for (let i = 0; i < 9; i++) p.streak(p.R() * 512, 0, 180 + p.R() * 300, 10 + p.R() * 26, 0.12 + p.R() * 0.12);
    p.grad(0, 380, 512, 132, 'rgba(60,80,45,0)', 'rgba(60,80,45,0.28)');
    p.rect(0, 500, 512, 12, 'rgba(0,0,0,0.12)');
  });
  add(22, (p) => {
    p.rect(0, 0, 512, 512, '#a9a79e'); p.noise(0, 0, 512, 512, 2600, ['#98968d', '#b9b7ae', '#8a887f'], 0.8, 2.6, 0.5); p.noise(0, 0, 512, 512, 18, ['#8f8d84', '#7f7d74'], 20, 70, 0.25);
    for (let i = 0; i < 7; i++) p.streak(p.R() * 512, 0, 200 + p.R() * 300, 12 + p.R() * 22, 0.16);
    p.rect(380, 0, 10, 512, '#7d827d'); p.grad(0, 400, 512, 112, 'rgba(50,70,40,0)', 'rgba(50,70,40,0.3)');
  });
  // ---- 14, 15 biệt thự, nhà phố kiểu Pháp ----
  add(31, (p) => {
    p.plaster().floorLine('#f1eee6');
    p.rect(0, 0, 44, 512, '#f1eee6').rect(468, 0, 44, 512, '#f1eee6').rect(44, 0, 3, 512, 'rgba(0,0,0,0.14)').rect(465, 0, 3, 512, 'rgba(0,0,0,0.14)');
    p.rect(0, 30, 512, 22, '#f4f1ea').rect(0, 52, 512, 5, 'rgba(0,0,0,0.22)');
    p.window(196, 110, 120, 310, { shutters: GREEN, bars: 2, rows: 4, frame: '#f4f1ea' });
    const g = p.g, k = p.k; g.fillStyle = '#f4f1ea'; g.beginPath(); g.ellipse(256 * k, 104 * k, 74 * k, 22 * k, 0, Math.PI, 0); g.fill();
    for (let i = 0; i <= 10; i++) p.rect(176 + i * 16 - 1.5, 400, 3, 46, '#22262a'); p.rect(170, 398, 172, 5, '#22262a').rect(170, 444, 172, 5, '#22262a');
  });
  add(32, (p) => {
    p.plaster();
    for (let j = 300; j < 512; j += 34) p.rect(0, j, 512, 4, 'rgba(0,0,0,0.16)');
    p.rect(0, 0, 512, 24, '#f4f1ea').rect(0, 24, 512, 5, 'rgba(0,0,0,0.2)');
    const g = p.g, k = p.k, mg = p.mg;
    for (const [cx, w] of [[140, 150], [372, 150]]) {
      g.fillStyle = '#f4f1ea'; g.beginPath(); g.ellipse(cx * k, 190 * k, (w / 2 + 12) * k, 84 * k, 0, Math.PI, 0); g.fill(); p.rect(cx - w / 2 - 12, 190, w + 24, 302, '#f4f1ea');
      g.fillStyle = '#1f2a33'; g.beginPath(); g.ellipse(cx * k, 190 * k, (w / 2) * k, 72 * k, 0, Math.PI, 0); g.fill(); mg.fillStyle = '#fff'; mg.beginPath(); mg.ellipse(cx * k, 190 * k, (w / 2) * k, 72 * k, 0, Math.PI, 0); mg.fill();
      p.louver(cx - w / 2, 190, w / 2 - 2, 302, GREEN).louver(cx + 2, 190, w / 2 - 2, 302, GREEN);
    }
    p.dirtBase().step();
  });
  // ---- 16, 17, 18 cao ốc ----
  add(41, (p) => {
    p.rect(0, 0, 512, 512, '#2c4250', M_GLASS); p.grad(0, 0, 512, 512, 'rgba(150,190,210,0.4)', 'rgba(60,90,110,0.1)');
    p.rect(0, 420, 512, 92, '#33434c', 0); for (let i = 0; i <= 4; i++) p.rect(i * 128 - 4, 0, 8, 512, '#59646b', 0); p.rect(0, 0, 512, 7, '#59646b', 0).rect(0, 414, 512, 7, '#59646b', 0);
  });
  add(42, (p) => {
    p.plaster('#dcdcd6'); p.rect(0, 150, 512, 230, '#24323c', M_GLASS); p.grad(0, 150, 512, 120, 'rgba(160,195,215,0.35)', 'rgba(160,195,215,0)');
    for (let i = 0; i <= 4; i++) p.rect(i * 128 - 3, 150, 6, 230, '#c9c9c3', 0); p.rect(0, 144, 512, 8, '#c4c4be').rect(0, 380, 512, 10, '#c4c4be').rect(0, 390, 512, 4, 'rgba(0,0,0,0.22)');
    p.streak(120, 394, 80, 14, 0.14).streak(380, 394, 100, 16, 0.14);
  });
  add(43, (p) => {
    p.rect(0, 0, 512, 512, '#7f7f7a'); p.rect(0, 0, 512, 70, '#9a9a94').rect(0, 70, 512, 8, 'rgba(0,0,0,0.4)');
    p.grad(20, 90, 472, 402, '#c8b88a', '#5a5040'); p.rect(20, 90, 472, 402, 'rgba(0,0,0,0)', M_LIT); p.grad(20, 90, 472, 160, 'rgba(190,215,230,0.3)', 'rgba(190,215,230,0)');
    for (const x of [130, 250, 262, 382]) p.rect(x, 90, 6, 402, '#3a3f44', 0); p.rect(20, 200, 472, 6, '#3a3f44', 0); p.step();
  });
  // ---- 19 khu tập thể ----
  add(51, (p) => {
    p.plaster('#d9d4c2').floorLine('#bdb8a6'); p.noise(0, 0, 512, 512, 22, ['#a9a48f', '#b9b49f'], 18, 60, 0.25);
    p.rect(40, 110, 432, 290, '#3a4044'); p.rect(60, 130, 160, 200, '#243038', M_GLASS).rect(138, 130, 5, 200, '#cfcabb', 0);
    p.rect(250, 130, 110, 250, '#5d4630'); const cols = ['#c94a4a', '#e9e3d0', '#4a78a8', '#e0b23c', '#6aa07a'];
    for (let i = 0; i < 5; i++) p.rect(378 + (i % 3) * 30, 140 + p.R() * 20, 24, 80 + p.R() * 50, cols[(p.R() * 5) | 0]);
    for (let i = 0; i <= 22; i++) p.rect(40 + i * 19.6 - 1.5, 110, 3, 290, '#6f7d86'); for (let j = 0; j <= 4; j++) p.rect(40, 110 + j * 72, 432, 3, '#6f7d86');
    p.rect(30, 398, 452, 14, '#8e99a0').rect(30, 412, 452, 7, 'rgba(0,0,0,0.35)'); p.rect(30, 92, 452, 16, '#7f96a8').rect(30, 108, 452, 5, 'rgba(0,0,0,0.3)');
    for (let i = 0; i < 6; i++) p.streak(60 + i * 80, 418, 70 + p.R() * 30, 16, 0.26);
  });
  // ---- 20, 21 công sở, trường học kiểu thuộc địa ----
  add(61, (p) => {
    p.plaster().floorLine('#f1eee6'); p.rect(0, 40, 512, 16, '#f4f1ea').rect(0, 56, 512, 4, 'rgba(0,0,0,0.2)');
    p.window(70, 130, 110, 250, { shutters: null, bars: 2, rows: 3, frame: GREEN, glass: '#22303a' }); p.window(332, 130, 110, 250, { shutters: null, bars: 2, rows: 3, frame: GREEN, glass: '#22303a' });
    p.rect(250, 60, 12, 440, '#f1eee6').rect(262, 60, 3, 440, 'rgba(0,0,0,0.12)');
  });
  add(62, (p) => {
    p.plaster(); for (let j = 380; j < 512; j += 30) p.rect(0, j, 512, 4, 'rgba(0,0,0,0.14)');
    p.window(70, 130, 110, 230, { bars: 2, rows: 3, frame: GREEN, glass: '#22303a', grille: true }); p.window(332, 130, 110, 230, { bars: 2, rows: 3, frame: GREEN, glass: '#22303a', grille: true });
    p.rect(250, 0, 12, 512, '#f1eee6'); p.dirtBase().step();
  });
  // ---- 22 đình chùa: tường vôi, cửa bức bàn sơn son ----
  add(71, (p) => {
    p.plaster('#e8e2cf'); p.noise(0, 0, 512, 512, 14, ['#b9b29a', '#a8a890'], 20, 60, 0.25);
    p.rect(0, 0, 512, 44, '#5a2f22').rect(0, 44, 512, 6, 'rgba(0,0,0,0.4)');
    p.rect(70, 110, 372, 382, '#3a1f18');
    for (let i = 0; i < 4; i++) { const x = 80 + i * 90; p.rect(x, 120, 82, 372, '#8a2a1e'); p.rect(x + 8, 132, 66, 150, '#5e1c14'); for (let j = 0; j < 7; j++) p.rect(x + 8 + j * 10, 132, 3, 150, '#a8382a'); p.rect(x + 8, 300, 66, 170, '#7a241a').rect(x + 16, 312, 50, 146, '#8f2e22'); }
    p.rect(60, 96, 392, 16, '#6a3a22'); p.rect(20, 110, 40, 382, '#7a2a1e').rect(452, 110, 40, 382, '#7a2a1e');
    p.grad(0, 400, 512, 112, 'rgba(50,70,40,0)', 'rgba(50,70,40,0.25)'); p.step();
  });
  // ---- 23 nhà thờ đá ----
  add(72, (p) => {
    p.rect(0, 0, 512, 512, '#8f8c84'); p.noise(0, 0, 512, 512, 3000, ['#7d7a72', '#a09d95', '#6d6a62'], 0.8, 2.6, 0.5);
    for (let j = 0; j < 512; j += 42) { p.rect(0, j, 512, 3, 'rgba(40,40,36,0.5)'); for (let i = (j / 42) % 2 ? 0 : 48; i < 512; i += 96) p.rect(i, j, 3, 42, 'rgba(40,40,36,0.45)'); }
    const g = p.g, mg = p.mg, k = p.k;
    for (const gg of [g, mg]) { gg.fillStyle = gg === g ? '#1a2230' : '#fff'; gg.beginPath(); gg.moveTo(206 * k, 440 * k); gg.lineTo(206 * k, 200 * k); gg.quadraticCurveTo(206 * k, 110 * k, 256 * k, 80 * k); gg.quadraticCurveTo(306 * k, 110 * k, 306 * k, 200 * k); gg.lineTo(306 * k, 440 * k); gg.fill(); }
    p.rect(253, 100, 6, 340, '#6d6a62', 0).rect(206, 260, 100, 6, '#6d6a62', 0);
    for (let i = 0; i < 8; i++) p.streak(p.R() * 512, 0, 260 + p.R() * 240, 14 + p.R() * 20, 0.2);
  });
  // ---- 24 chợ, nhà ga, kho ----
  add(73, (p) => {
    p.plaster('#d6d1c0'); p.rect(40, 60, 432, 90, '#27333b', M_GLASS); for (let i = 0; i <= 8; i++) p.rect(40 + i * 54 - 2, 60, 4, 90, '#bdb8a8', 0); for (let j = 0; j < 90; j += 12) p.rect(40, 60 + j, 432, 3, 'rgba(200,200,190,0.6)');
    p.rect(110, 220, 292, 272, '#6f7d87'); for (let j = 220; j < 492; j += 16) p.rect(110, j, 292, 3, 'rgba(0,0,0,0.22)');
    p.rect(0, 180, 512, 14, '#bcb7a6').rect(0, 194, 512, 4, 'rgba(0,0,0,0.25)'); p.dirtBase().step();
  });
  // ---- 25 chòi, ki-ốt ----
  add(74, (p) => { p.plaster('#dad6ca'); p.window(280, 170, 150, 140, { bars: 2, rows: 1 }); p.rect(80, 150, 130, 342, '#eeeae0').rect(90, 160, 110, 332, '#4a6a82'); p.rect(0, 30, 512, 18, '#8a949a').rect(0, 48, 512, 5, 'rgba(0,0,0,0.3)'); p.dirtBase().step(); });

  // ---- 26, 27, 28 mái (lát liền) ----
  add(81, (p) => { // mái bằng bê tông chống nóng
    p.rect(0, 0, 512, 512, '#9c9a92'); p.noise(0, 0, 512, 512, 3400, ['#8b8981', '#adaba3', '#7b7971'], 0.8, 2.6, 0.5); p.noise(0, 0, 512, 512, 30, ['#6f6d62', '#5f6a52'], 16, 60, 0.22);
    for (let i = 0; i < 512; i += 64) { p.rect(i, 0, 2, 512, 'rgba(50,50,46,0.35)').rect(0, i, 512, 2, 'rgba(50,50,46,0.35)'); }
  });
  add(82, (p) => { // ngói ta: các hàng ngói vảy cá, rêu phong
    p.rect(0, 0, 512, 512, '#6f4634');
    const g = p.g, k = p.k, R = p.R;
    for (let j = -1; j < 16; j++) for (let i = -1; i < 16; i++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * 32, y = j * 32, v = R();
      g.fillStyle = `rgb(${98 + v * 44},${60 + v * 24},${46 + v * 18})`; g.beginPath(); g.moveTo(x * k, y * k); g.lineTo((x + 32) * k, y * k); g.lineTo((x + 32) * k, (y + 22) * k); g.quadraticCurveTo((x + 16) * k, (y + 42) * k, x * k, (y + 22) * k); g.fill();
      g.strokeStyle = 'rgba(40,18,12,0.55)'; g.lineWidth = 1.6 * k; g.stroke();
    }
    p.noise(0, 0, 512, 512, 70, ['#4a4a30', '#3a3a2a', '#5a4a36', '#2f2a24'], 14, 54, 0.34);
  });
  add(83, (p) => { // tôn sóng (shader nhuộm xanh, đỏ, ghi)
    p.rect(0, 0, 512, 512, '#d0d0d0');
    for (let i = 0; i < 512; i += 16) { p.grad(i, 0, 8, 512, '#e9e9e9', '#bcbcbc', true); p.grad(i + 8, 0, 8, 512, '#a8a8a8', '#d6d6d6', true); }
    p.noise(0, 0, 512, 512, 26, ['#8a6a4a', '#7a7a7a'], 12, 46, 0.2); for (let j = 0; j < 512; j += 128) p.rect(0, j, 512, 3, 'rgba(0,0,0,0.25)');
  });
  // ---- 29 tường chắn mái: mũ tường ở 27% từ dưới lên ----
  add(84, (p) => {
    p.plaster('#e4e0d6'); const y = 512 - 512 * 0.27;
    p.rect(0, y - 4, 512, 14, '#cfcabd').rect(0, y + 10, 512, 4, 'rgba(0,0,0,0.25)');
    for (let i = 0; i < 9; i++) p.streak(p.R() * 512, y + 12, 60 + p.R() * 70, 10 + p.R() * 16, 0.2);
    p.rect(0, 0, 512, y - 4, '#8a8a84');
  });
  // ---- 30 tường trơn có rao vặt phun sơn, mảng gạch lở vữa (thỉnh thoảng mới gặp) ----
  add(85, (p) => {
    p.plaster('#dcd8cc'); p.noise(0, 0, 512, 512, 26, ['#b9b4a4', '#c9c4b4', '#a9a696'], 20, 70, 0.22);
    const bx = 330, by = 330, g = p.g, k = p.k; g.save(); g.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * 6.283, r = 58 + p.R() * 34; g.lineTo((bx + Math.cos(a) * r * 1.3) * k, (by + Math.sin(a) * r) * k); } g.clip();
    p.rect(200, 220, 300, 260, '#94563f'); for (let j = 220; j < 480; j += 13) { p.rect(200, j, 300, 2, '#b9ad9a'); for (let i = (j / 13) % 2 ? 200 : 216; i < 500; i += 33) p.rect(i, j, 2, 13, '#b9ad9a'); } g.restore();
    for (let i = 0; i < 9; i++) p.streak(p.R() * 512, 0, 180 + p.R() * 300, 10 + p.R() * 26, 0.12 + p.R() * 0.12);
    p.grad(0, 380, 512, 132, 'rgba(60,80,45,0)', 'rgba(60,80,45,0.28)');
    p.text('KHOAN CẮT', 130, 292, 26, 'rgba(24,30,60,0.62)').text('BÊ TÔNG', 130, 322, 26, 'rgba(24,30,60,0.62)').text('CẤM ĐỔ RÁC', 330, 452, 19, 'rgba(140,30,26,0.62)');
  });
  // ---- 31..39 trong nhà nhìn từ cửa: tường cuối tiệm theo từng ngành hàng (shader chiếu thành căn phòng có chiều sâu) ----
  const GOODS = ['#c94a4a', '#e0b23c', '#4a78a8', '#5f9a70', '#e9e3d0', '#d98aa8', '#8a5ac0', '#f08a3a', '#f4f4ee', '#37506a', '#a3322a', '#d8d24a'];
  const shelf = (p, x, y, w, h, rows, wood, cols, unit = 22, fill = 0.94) => { p.rect(x, y, w, h, wood); const rh = h / rows;
    for (let r = 0; r < rows; r++) { p.rect(x + 4, y + r * rh + 4, w - 8, rh - 8, 'rgba(0,0,0,0.45)'); let cx = x + 7; while (cx < x + w - unit * 0.7) { const cw = unit * (0.5 + p.R() * 0.8), ch = (rh - 12) * (0.45 + p.R() * 0.5); if (p.R() < fill) { const c = cols[(p.R() * cols.length) | 0]; p.rect(cx, y + (r + 1) * rh - 5 - ch, cw - 2, ch, c); p.rect(cx, y + (r + 1) * rh - 5 - ch, (cw - 2) * 0.3, ch, 'rgba(255,255,255,0.16)'); if (cw > 14) p.rect(cx + 2, y + (r + 1) * rh - 5 - ch * 0.62, cw - 6, ch * 0.22, 'rgba(255,255,255,0.5)'); } cx += cw; } p.rect(x, y + (r + 1) * rh - 5, w, 4, 'rgba(255,240,210,0.28)'); } };
  const altar = (p, x, y) => { p.rect(x, y, 74, 52, '#6a1512').rect(x + 6, y + 6, 62, 40, '#c23a1e').rect(x + 16, y + 20, 10, 22, '#e8b83c').rect(x + 48, y + 20, 10, 22, '#e8b83c').rect(x + 30, y + 14, 14, 28, '#f6d878').rect(x + 2, y + 52, 70, 6, '#3a120c'); };
  const room = (p, wall, lower) => { p.rect(0, 0, 512, 512, wall); p.noise(0, 0, 512, 512, 60, ['#000000'], 14, 60, 0.05); if (lower) p.rect(0, 330, 512, 182, lower).rect(0, 326, 512, 5, 'rgba(0,0,0,0.25)'); };
  add(91, (p) => { room(p, '#d8d2bc'); shelf(p, 14, 40, 300, 440, 6, '#7a6248', GOODS); shelf(p, 326, 90, 176, 390, 6, '#8a949a', GOODS, 17); altar(p, 376, 26); });
  add(92, (p) => { room(p, '#cfd6c4', '#e8e6da'); for (let i = 0; i < 512; i += 32) p.rect(i, 330, 2, 182, 'rgba(110,120,110,0.4)'); for (let j = 330; j < 512; j += 32) p.rect(0, j, 512, 2, 'rgba(110,120,110,0.4)'); p.rect(60, 60, 220, 150, '#f2ecd6').text('THỰC ĐƠN', 170, 84, 22, '#b3261e'); for (let i = 0; i < 5; i++) p.rect(80, 106 + i * 20, 110 + p.R() * 20, 7, '#4a3a2c').rect(236, 106 + i * 20, 26, 7, '#b3261e'); p.rect(330, 60, 90, 110, '#3f6f9a').rect(338, 68, 74, 60, '#d8c690'); altar(p, 430, 40); p.rect(20, 380, 150, 132, '#aeb6ba').rect(20, 376, 150, 8, '#dfe6e8').rect(50, 330, 70, 48, '#8f979c').rect(330, 300, 160, 212, '#dfe3e0').rect(338, 310, 144, 120, '#7ea7b8'); p.noise(338, 320, 144, 104, 60, ['#5f9a4a', '#c23a2e', '#e8d8a8'], 4, 9, 0.9); });
  add(93, (p) => { room(p, '#8a5a38', '#5a3820'); for (let i = 0; i < 512; i += 40) p.rect(i, 0, 3, 512, 'rgba(0,0,0,0.25)'); for (const [x, y, w, h, c] of [[40, 70, 90, 70, '#e9dcc0'], [150, 50, 60, 84, '#3a4a5a'], [230, 80, 110, 70, '#d8b878'], [360, 56, 70, 90, '#8a2a22']]) p.rect(x - 5, y - 5, w + 10, h + 10, '#2c1a10').rect(x, y, w, h, c); shelf(p, 40, 190, 190, 120, 2, '#4a2d1a', ['#d8b878', '#7a3a1e', '#e9dcc0', '#3a5a3a', '#c98a4a'], 14); p.rect(260, 200, 220, 110, '#22201e').text('CÀ PHÊ TRỨNG', 370, 228, 20, '#f2e6c8').text('NÂU · ĐEN · BẠC XỈU', 370, 260, 14, '#d8c8a0').text('SỮA CHUA', 370, 284, 14, '#d8c8a0'); p.rect(20, 380, 300, 132, '#6a4226').rect(14, 370, 312, 12, '#c89a5e'); p.rect(60, 330, 60, 40, '#b9bfc4').rect(150, 340, 24, 30, '#8a2a22'); });
  add(94, (p) => { room(p, '#e6e0d2'); for (let r = 0; r < 2; r++) { p.rect(10, 60 + r * 220, 492, 6, '#8f979c'); for (let i = 0; i < 24; i++) { const c = [...GOODS, '#1f2a44', '#efe6d6', '#7a1f2c'][(p.R() * 15) | 0], x = 14 + i * 20.4, h = 120 + p.R() * 60; p.rect(x, 68 + r * 220, 18, h, c).rect(x, 68 + r * 220, 4, h, 'rgba(0,0,0,0.2)').rect(x + 13, 68 + r * 220, 4, h, 'rgba(255,255,255,0.13)'); } } });
  add(95, (p) => { room(p, '#7a1a1e', '#5a1014'); p.rect(20, 40, 472, 200, '#3a0c0e'); for (let r = 0; r < 3; r++) for (let i = 0; i < 22; i++) { const x = 32 + i * 21, y = 56 + r * 60; p.rect(x, y, 13, 36, '#f0c24a').rect(x + 3, y + 6, 7, 18, '#fff2b8'); } p.rect(10, 330, 492, 182, '#c9a24a').rect(20, 340, 472, 90, '#fff4d6'); for (let i = 0; i < 40; i++) p.rect(28 + (i % 20) * 23, 352 + ((i / 20) | 0) * 36, 12, 12, p.R() < 0.6 ? '#e0a82c' : '#b8c8d0'); });
  add(96, (p) => { room(p, '#8a2018', '#4a120e'); const g = p.g, k = p.k; for (let i = 0; i < 46; i++) { const x = p.R() * 500, y = 20 + p.R() * 250, r = 16 + p.R() * 18; g.fillStyle = ['#e0321e', '#f0b02c', '#e85a8a', '#f27a24'][(p.R() * 4) | 0]; g.beginPath(); g.ellipse(x * k, y * k, r * k, r * 1.15 * k, 0, 0, 7); g.fill(); p.rect(x - 5, y - r * 1.2, 10, 5, '#f8e08a').rect(x - 1, y + r, 2, 18, '#f0b02c'); } shelf(p, 10, 310, 492, 196, 4, '#5a1a12', ['#e0321e', '#f0b02c', '#f8e08a', '#c02a4a', '#3a8a5a', '#f4f0dc'], 20); });
  add(97, (p) => { room(p, '#e2dccb'); shelf(p, 8, 24, 496, 480, 7, '#8a6a48', ['#b33a2c', '#2f5f8f', '#e9e3d0', '#3f7a52', '#d9a832', '#6a4a7a', '#f4f0e4', '#24303c'], 9, 0.98); });
  add(98, (p) => { room(p, '#8f958f', '#5a5f5c'); p.rect(20, 60, 300, 200, '#6a5a44'); for (let i = 0; i < 34; i++) p.rect(30 + p.R() * 270, 70 + p.R() * 150, 5 + p.R() * 9, 22 + p.R() * 34, ['#9aa4aa', '#c23a2e', '#3a4248', '#d8a832'][(p.R() * 4) | 0]); shelf(p, 336, 50, 166, 440, 6, '#4a5056', ['#2f6f9a', '#c23a2e', '#8f979c', '#d8a832', '#2a2e32'], 20); const g = p.g, k = p.k; g.lineWidth = 9 * k; g.strokeStyle = '#17191b'; for (const [x, y] of [[70, 420], [130, 400], [220, 430]]) { g.beginPath(); g.arc(x * k, y * k, 40 * k, 0, 7); g.stroke(); } });
  add(99, (p) => { room(p, '#eef0ea', '#cfe0d8'); p.rect(40, 70, 190, 200, '#b8ccd2').rect(40, 70, 190, 6, '#8f979c').rect(46, 78, 178, 60, 'rgba(255,255,255,0.35)'); shelf(p, 270, 60, 220, 260, 5, '#dfe6e2', ['#ffffff', '#2f8f5a', '#4a90c0', '#e05a4a', '#f0e8d0'], 14); p.rect(20, 390, 300, 122, '#f4f6f2').rect(14, 380, 312, 12, '#7ab09a'); p.text('✚', 90, 450, 50, '#2f8f5a'); });
  // ---- 40..45 trong tiệm của phố nghề: thuốc bắc, đồ thiếc, bánh kẹo ô mai, chiếu cói tre nứa, gốm sứ, giày dép ----
  add(100, (p) => { room(p, '#7a4a22', '#5a3216'); for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) { p.rect(10 + i * 41, 120 + j * 40, 38, 37, `rgb(${116 + p.R() * 28},${68 + p.R() * 16},${32 + p.R() * 8})`).rect(17 + i * 41, 126 + j * 40, 24, 10, '#ecdcb4').rect(26 + i * 41, 146 + j * 40, 6, 5, '#d8a83a'); } p.rect(60, 24, 392, 74, '#8a1a14').rect(66, 30, 380, 62, '#a3221c').text('ĐÔNG Y GIA TRUYỀN', 256, 62, 34, '#f4cf5a'); });
  add(111, (p) => { room(p, '#6f7674', '#4a4e4e'); for (let r = 0; r < 4; r++) { let x = 6; while (x < 500) { const w = 26 + p.R() * 44, h = 50 + p.R() * 52, v = 150 + p.R() * 70, y = 122 + r * 118 - h; p.grad(x, y, w * 0.45, h, `rgb(${v * 0.5},${v * 0.52},${v * 0.54})`, `rgb(${v},${v},${v * 1.02})`, true).grad(x + w * 0.45, y, w * 0.55, h, `rgb(${v},${v},${v * 1.02})`, `rgb(${v * 0.45},${v * 0.47},${v * 0.5})`, true); p.rect(x, y + 6, w, 3, 'rgba(30,34,36,0.5)').rect(x, y + h - 9, w, 3, 'rgba(30,34,36,0.5)'); x += w + 3; } p.rect(0, 122 + r * 118, 512, 6, '#3a3e40'); } });
  add(112, (p) => { room(p, '#e8d8b8', '#a3221c'); shelf(p, 8, 20, 496, 300, 5, '#7a3a1e', ['#c8241e', '#e0a020', '#8a3a1e', '#d84a7a', '#f0d060', '#5a2a1a', '#c8862c', '#f4ecd0'], 27, 1); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const x = 14 + i * 55, y = 338 + j * 56; p.rect(x, y, 48, 46, ['#8a3a1e', '#c8862c', '#5a2018', '#a3221c', '#d8b45a', '#6a7a2c'][(p.R() * 6) | 0]).rect(x, y, 48, 7, '#e9dcc0').rect(x + 10, y + 16, 28, 14, '#fff8e0'); } });
  add(113, (p) => { room(p, '#d0c09a', '#8a7448'); for (let i = 0; i < 17; i++) { const x = 6 + i * 29.6, h = 250 + p.R() * 150, c = ['#d8bc78', '#c8a85c', '#e0c88c', '#b89048'][(p.R() * 4) | 0]; p.rect(x, 500 - h, 26, h, c).rect(x, 500 - h, 5, h, 'rgba(255,255,255,0.2)').rect(x + 20, 500 - h, 6, h, 'rgba(60,40,10,0.35)'); for (let k = 0; k < 4; k++) p.rect(x, 500 - h * (0.2 + k * 0.22), 26, 6, ['#a8301e', '#3a6a3a', '#6a3a6a'][i % 3]); } p.rect(20, 30, 200, 88, '#cdb06a').rect(26, 36, 188, 10, '#a8301e').rect(26, 102, 188, 10, '#a8301e'); });
  add(114, (p) => { room(p, '#c9bfa6'); for (let r = 0; r < 6; r++) { const y = 76 + r * 82; p.rect(6, y, 500, 7, '#7a6244'); const g = p.g, k = p.k; let x = 26; while (x < 490) { const w = 14 + p.R() * 18, h = 26 + p.R() * 38; g.fillStyle = ['#f2f2ec', '#e4ecee', '#8fb0a0', '#5a3420', '#efe6d0', '#3f5f8f'][(p.R() * 6) | 0]; g.beginPath(); g.ellipse(x * k, (y - h * 0.45) * k, w * 0.62 * k, h * 0.45 * k, 0, 0, 7); g.fill(); p.rect(x - w * 0.25, y - h, w * 0.5, h * 0.3, g.fillStyle).rect(x - w * 0.5, y - h * 0.5, w, 3, 'rgba(40,80,160,0.65)'); x += w * 1.35; } } });
  add(115, (p) => { room(p, '#ece4d6'); for (let r = 0; r < 9; r++) { const y = 62 + r * 52; p.rect(6, y, 500, 5, '#b9a88a'); for (let i = 0; i < 15; i++) { const x = 12 + i * 33, c = ['#1c1a1a', '#5a321c', '#8a5a34', '#c23a2a', '#f4f0e6', '#2f4a7a', '#d8a8b0'][(p.R() * 7) | 0]; p.rect(x, y - 13, 26, 12, c).rect(x, y - 24, 12, 12, c).rect(x, y - 3, 26, 3, '#f0ece2'); } } });
  // ---- 46..49 lớp giữa phòng (nền trong suốt): người, quầy hàng, bàn ghế, xe dựng trong nhà ----
  const addCut = (seed, fn) => { const p = new Pen(S, seed); fn(p); out.push(p.c); masks.push(null); };
  const person = (p, x, y, s, shirt, seated, hair = '#1c1512') => { const g = p.g, k = p.k; p.rect(x - 24 * s, y, 48 * s, 74 * s, shirt).rect(x - 24 * s, y, 10 * s, 74 * s, 'rgba(0,0,0,0.18)'); p.rect(x - 32 * s, y + 8 * s, 11 * s, 52 * s, shirt).rect(x + 21 * s, y + 8 * s, 11 * s, 52 * s, shirt); if (seated) p.rect(x - 26 * s, y + 70 * s, 58 * s, 24 * s, '#2a3040').rect(x + 16 * s, y + 90 * s, 16 * s, 50 * s, '#2a3040'); else p.rect(x - 20 * s, y + 72 * s, 17 * s, 100 * s, '#262b38').rect(x + 3 * s, y + 72 * s, 17 * s, 100 * s, '#262b38'); g.fillStyle = '#c99670'; g.beginPath(); g.ellipse(x * k, (y - 24 * s) * k, 17 * s * k, 22 * s * k, 0, 0, 7); g.fill(); g.fillStyle = hair; g.beginPath(); g.ellipse(x * k, (y - 33 * s) * k, 19 * s * k, 15 * s * k, 0, 0, 7); g.fill(); };
  addCut(101, (p) => { person(p, 330, 252, 1.05, '#d8c6a0', true); p.rect(40, 350, 220, 162, '#9fb8c0').rect(40, 342, 220, 12, '#e9eef0').rect(40, 430, 220, 82, '#6a5a48'); for (let i = 0; i < 16; i++) p.rect(48 + (i % 8) * 26, 362 + ((i / 8) | 0) * 32, 20, 24, GOODS[(p.R() * 12) | 0]); p.rect(292, 392, 80, 10, '#5a3a24').rect(298, 400, 9, 112, '#4a2e1c').rect(358, 400, 9, 112, '#4a2e1c'); });
  addCut(102, (p) => { for (const [x, sh] of [[120, '#c94a4a'], [372, '#4a78a8']]) { person(p, x - 66, 300, 0.95, sh, true); p.rect(x - 34, 398, 96, 9, '#cfd4d6').rect(x + 8, 406, 8, 106, '#8f979c'); p.rect(x - 16, 384, 26, 14, '#f4f4f0').rect(x + 20, 376, 10, 22, '#c23a2e'); for (const o of [-84, 78]) p.rect(x + o, 440, 38, 8, '#2f6fb0').rect(x + o + 3, 448, 6, 64, '#265a90').rect(x + o + 29, 448, 6, 64, '#265a90'); } person(p, 446, 296, 0.95, '#e9e3d0', true); });
  addCut(103, (p) => { for (const [x, c, d] of [[90, '#c23a4a', '#f0e6d6'], [200, '#2f5f8f', '#24303c'], [420, '#e0b23c', '#7a1f2c']]) { p.rect(x - 26, 196, 52, 92, c).rect(x - 30, 284, 60, 130, d).rect(x - 26, 196, 12, 218, 'rgba(0,0,0,0.16)').rect(x - 3, 412, 6, 80, '#8f979c').rect(x - 26, 490, 52, 8, '#5a6068'); const g = p.g, k = p.k; g.fillStyle = '#e6cdb4'; g.beginPath(); g.ellipse(x * k, 170 * k, 15 * k, 22 * k, 0, 0, 7); g.fill(); } person(p, 312, 236, 1.05, '#efe6d6', false); });
  addCut(104, (p) => { const g = p.g, k = p.k; g.fillStyle = '#17191b'; for (const x of [150, 336]) { g.beginPath(); g.arc(x * k, 452 * k, 48 * k, 0, 7); g.fill(); g.fillStyle = '#7d858a'; g.beginPath(); g.arc(x * k, 452 * k, 24 * k, 0, 7); g.fill(); g.fillStyle = '#17191b'; } p.rect(170, 372, 130, 52, '#a3221c').rect(140, 350, 120, 20, '#1c1c1e').rect(300, 330, 20, 100, '#8a1c18').rect(290, 318, 60, 9, '#26282a'); person(p, 420, 300, 1, '#5f7a94', true); });
  // ---- 50 cửa ván gỗ của nhà cũ phố cổ: cánh lùa dựng khít, sơn bạc, then ngang ----
  add(16, (p) => { shopBase(p); p.rect(30, 128, 452, 364, '#4a3422'); for (let i = 0; i < 10; i++) { const v = p.R(); p.rect(40 + i * 43.4, 140, 41, 352, `rgb(${58 + v * 34},${72 + v * 30},${58 + v * 20})`); p.rect(40 + i * 43.4, 140, 3, 352, 'rgba(255,255,255,0.12)').rect(78 + i * 43.4, 140, 4, 352, 'rgba(0,0,0,0.5)'); } p.rect(40, 300, 432, 12, '#3a2a1c').rect(40, 312, 432, 4, 'rgba(0,0,0,0.4)'); p.noise(40, 330, 432, 160, 260, ['#8a7a5a', '#3a3024'], 1, 5, 0.3); p.dirtBase().step(); });
  if (out.length !== L.COUNT) throw new Error(`facades: ${out.length} lớp, cần ${L.COUNT}`);
  return { canvases: out, masks };
}

// Gộp canvas màu + mặt nạ thành texture mảng; lật dọc để v = 0 là chân tầng.
export function facadeTexture(S, aniso) {
  const { canvases, masks } = facadeLayers(S), n = canvases.length, data = new Uint8Array(S * S * 4 * n);
  for (let i = 0; i < n; i++) {
    const px = canvases[i].getContext('2d').getImageData(0, 0, S, S).data, mk = masks[i] ? masks[i].getContext('2d').getImageData(0, 0, S, S).data : null, o = i * S * S * 4;
    for (let y = 0; y < S; y++) { const src = (S - 1 - y) * S * 4, dst = o + y * S * 4; for (let x = 0; x < S * 4; x += 4) { data[dst + x] = px[src + x]; data[dst + x + 1] = px[src + x + 1]; data[dst + x + 2] = px[src + x + 2]; data[dst + x + 3] = mk ? mk[src + x] : px[src + x + 3]; } }
  }
  const t = new THREE.DataArrayTexture(data, S, S, n);
  t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

const col = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`; };
const palette = (name, list) => `const vec3 ${name}[${list.length}] = vec3[${list.length}](${list.map(col).join(',')});`;

// Trong nhà nhìn qua cửa: mỗi gian là một căn phòng ảo có tường cuối, hai tường bên, sàn, trần và một lớp người/quầy ở giữa.
// Tia nhìn đi tiếp qua cửa rồi cắt căn phòng, nên bước ngang qua tiệm thì đồ trong nhà trôi đúng phối cảnh. Không thêm một tam giác nào.
const ROOM_GLSL = /* glsl */`
float nz(float v) { return abs(v) < 1e-4 ? (v > 0.0 ? 1e-4 : -1e-4) : v; } // giữ dấu: tia nằm ngang mà đổi dấu thì cắt ngược ra sau lưng, exp() tràn thành NaN
vec3 shopRoom(vec2 p, vec3 d, float kind, float seed, float lod, float wet) {
  const float D = 1.15, TOP = 0.735, BOT = 0.03; d.z = max(d.z, 0.04);
  p = clamp(p, vec2(0.02, BOT + 0.002), vec2(0.98, TOP - 0.002)); // điểm vào phải nằm trong phòng, nếu không tia cắt ngược ra sau và độ sâu âm
  float tx = ((d.x > 0.0 ? 0.985 : 0.015) - p.x) / nz(d.x), ty = ((d.y > 0.0 ? TOP : BOT) - p.y) / nz(d.y), tz = D / d.z;
  float t = min(tz, min(tx, ty)); vec3 q = vec3(p, 0.0) + d * t; vec3 c; float flip = step(0.5, fract(seed * 0.37)) * step(3.5, kind); // hàng ăn, cà phê có chữ trên tường: không lật gương
  float lay = ${L.INT - 1}.0 + kind, hv = (q.y - BOT) / (TOP - BOT);
  if (t == tz) { c = textureLod(uFacade, vec3(mix(q.x, 1.0 - q.x, flip), hv, lay), lod).rgb; }
  else if (t == tx) { c = kind > 1.5 && kind < 3.5 ? textureLod(uFacade, vec3(0.04 + 0.1 * fract(q.z * 1.7), hv, lay), lod + 1.0).rgb * 0.7 : textureLod(uFacade, vec3(q.z / D * 0.9 + 0.05, hv, lay), lod).rgb * 0.78; }
  else if (d.y < 0.0) { vec2 f = floor(q.xz * 9.0); c = mix(vec3(0.34, 0.31, 0.26), vec3(0.24, 0.17, 0.13), mod(f.x + f.y, 2.0) * step(0.5, fract(seed * 0.71))) * (0.8 + 0.3 * smoothstep(0.6, 0.0, q.z)); }
  else { c = vec3(0.6, 0.6, 0.56); float tb = smoothstep(0.03, 0.012, abs(q.z - 0.42)) * smoothstep(0.34, 0.3, abs(q.x - 0.5)); c += tb * 7.0; }
  float ml = kind < 1.5 ? ${L.MID}.0 : kind < 3.5 ? ${L.MID + 1}.0 : kind < 4.5 ? ${L.MID + 2}.0 : kind > 7.5 && kind < 8.5 ? ${L.MID + 3}.0 : ${L.MID}.0;
  float zm = 0.42 + 0.2 * fract(seed * 0.53), tm = zm / d.z; float zc = q.z;
  if (tm < t && hash12(vec2(seed, 5.0)) < 0.86) { vec2 m = p + d.xy * tm; float mv = (m.y - BOT) / 0.66; if (mv < 1.0) { float mu = mix(m.x, 1.0 - m.x, step(0.5, fract(seed * 0.91))); vec4 s = textureLod(uFacade, vec3(mu, mv, ml), min(lod, 4.0)); float a = smoothstep(0.35, 0.65, s.a); c = mix(c, s.rgb / max(s.a, 0.3), a); zc = mix(zc, zm, a); } }
  // ánh ngày lọt vào tới đâu, đèn trong nhà sáng tới đó
  float day = (1.0 - uNight) * 0.42 * exp(-zc * 2.1) * (0.55 + 0.45 * smoothstep(0.7, 0.1, p.y)), lampK = (0.1 + 0.5 * uLit) * (0.7 + 0.5 * hash12(vec2(seed, 9.0)));
  vec3 lampC = kind == 3.0 ? vec3(1.0, 0.68, 0.38) : kind == 5.0 || kind == 6.0 ? vec3(1.0, 0.74, 0.45) : mix(vec3(1.0, 0.82, 0.6), vec3(0.86, 0.96, 1.0), step(0.45, hash12(vec2(seed, 3.0))));
  float up = 1.0 / (1.0 + 2.2 * length(vec2(zc - 0.42, (TOP - q.y) * 0.9)));
  return c * (uGroundCol * day * 1.6 + lampC * lampK * up * 1.5); }
// phòng ở tầng trên: rèm, bóng đèn trần, tường màu; ban ngày chỉ thấy mờ mờ sau kính
vec3 homeRoom(vec2 p, vec3 d, float seed, float on, vec3 warm) {
  d.z = max(d.z, 0.05); p = clamp(p, vec2(0.025), vec2(0.965)); float tx = ((d.x > 0.0 ? 0.98 : 0.02) - p.x) / nz(d.x), ty = ((d.y > 0.0 ? 0.97 : 0.02) - p.y) / nz(d.y), t = min(1.0 / d.z, min(tx, ty));
  vec3 q = vec3(p, 0.0) + d * t; float h = hash12(vec2(seed, 1.0)); vec3 wall = mix(vec3(0.62, 0.55, 0.38), vec3(0.4, 0.55, 0.5), h); wall = mix(wall, vec3(0.7, 0.68, 0.62), step(0.6, hash12(vec2(seed, 2.0))));
  float lamp = 1.0 / (0.35 + 3.5 * dot(q - vec3(0.5, 0.92, 0.5), q - vec3(0.5, 0.92, 0.5))); vec3 c = wall * (t == ty && d.y < 0.0 ? 0.4 : 1.0);
  if (q.z > 0.9 && abs(q.x - 0.3 - h * 0.4) < 0.13 && q.y < 0.5) c *= 0.35; // tủ kê cuối phòng
  vec2 cp = p + d.xy / d.z * 0.03; float cw = 0.18 + 0.3 * hash12(vec2(seed, 4.0)), cur = step(cp.x, cw) + step(1.0 - cw * step(0.4, h), cp.x); vec3 cc = mix(vec3(0.7, 0.42, 0.3), vec3(0.5, 0.6, 0.62), step(0.5, fract(seed * 0.77))) * (0.75 + 0.25 * sin(cp.x * 130.0));
  vec3 lit = mix(c * lamp * 0.55, cc * 0.42, min(cur, 1.0)) * warm * on * uLit;
  return lit + mix(c * 0.03 * exp(-q.z), cc * 0.12, min(cur, 1.0)) * uGroundCol * (1.0 - uNight); }`;

export function facadeMaterial(tex, noise, quality) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff }), rich = quality.name !== 'low';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, skyU, { uFacade: { value: tex }, uNoise: { value: noise } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec2 aUv; attribute vec4 aFx; attribute vec4 aVar; varying vec2 vFUv; varying vec4 vFx; varying vec4 vVar; varying vec3 vWPos; varying vec3 vWN;`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvFUv = aUv; vFx = aFx; vVar = aVar; vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.fragmentShader = litFragment(sh.fragmentShader
      .replace('#include <common>', `#include <common>
        precision highp sampler2DArray;
        uniform sampler2DArray uFacade; uniform sampler2D uNoise;
        varying vec2 vFUv; varying vec4 vFx; varying vec4 vVar; varying vec3 vWPos; varying vec3 vWN;
        ${SKY_GLSL}${FIELD_GLSL}${ROOM_GLSL}
        ${palette('PAL', PAL)}
        ${palette('SIGNC', SIGN_COLORS)}`)
      .replace('#include <map_fragment>', `
        vec3 fxr = floor(vFx.xyz + 0.5); float fst = fxr.x, fseed = fxr.y, ffl = fxr.z, flagv = floor(vFx.w + 0.5);
        vec2 fuv = vFUv; float bay = floor(fuv.x), fl = floor(fuv.y);
        bool isRoof = fst < 9.5;
        float gnd = isRoof ? 0.0 : step(fuv.y, 1.0);
        float layer = floor((gnd > 0.5 ? vVar.y : vVar.x) + 0.5);
        if (!isRoof && fuv.y >= ffl) { layer = ${L.PARAPET}.0; fuv.y -= ffl; }
        vec3 tint = PAL[int(vVar.z + 0.5)];
        // mỗi tầng một chủ: tầng này vừa sơn lại màu khác, tầng kia để nguyên vôi cũ
        float own = ${rich ? 'hash12(vec2(fseed * 1.7 + 3.0, fl + 41.0))' : 'fract((fseed * 7.0 + fl * 13.0) * 0.6180)'}, fresh = 0.0; if (!isRoof && fl > 0.5 && fst < 15.5 && own > 0.74) { fresh = 1.0; if (vVar.z < 11.5) tint = PAL[int(mod(floor(vVar.z + 0.5) + 2.0 + floor(own * 37.0), 12.0))]; }
        // giờ mở cửa: ngoài giờ thì kéo cửa cuốn hoặc cửa xếp
        float kind = mod(flagv, 16.0), slot = floor(flagv / 16.0), isShop = step(${L.SHOP - 0.5}, layer) * step(layer, ${L.SHOP + L.N_SHOP - 0.5});
        if (isShop > 0.5 && kind > 0.5) { float cl = 17.5 + slot * 0.5, op = slot > 11.5 ? 9.5 : 6.2 + mod(slot, 4.0) * 0.7; if (uHour > cl || uHour < op) { float ch_ = hash12(vec2(fseed, bay + 17.0)); layer = ch_ < 0.42 ? ${L.SHOP + 1}.0 : ch_ < 0.74 ? ${L.SHOP + 4}.0 : ${L.WOOD}.0; } }
        vec2 fdx = dFdx(fuv), fdy = dFdy(fuv); float flod = max(0.0, log2(max(length(fdx), length(fdy)) * ${quality.texSize}.0));
        vec4 tx = texture(uFacade, vec3(fuv, layer));
        float shopL = isShop + step(${L.MOD_GND - 0.5}, layer) * step(layer, ${L.MOD_GND + 0.5});
        vec2 ff = fract(fuv);
        float mk = tx.a, fglass = mk * (1.0 - shopL), flit = mk * shopL;
        float fsign = isShop * step(0.045, ff.x) * step(ff.x, 0.955) * step(0.772, ff.y) * step(ff.y, 0.971);
        float lum = dot(tx.rgb, vec3(0.3, 0.59, 0.11)), sat = max(tx.r, max(tx.g, tx.b)) - min(tx.r, min(tx.g, tx.b));
        float plast = isRoof ? 1.0 : smoothstep(0.4, 0.62, lum) * (1.0 - smoothstep(0.05, 0.14, sat)) * (1.0 - mk) * (1.0 - fsign);
        vec3 fcol = tx.rgb * mix(vec3(1.0), tint, plast);
        fcol = mix(fcol, tx.rgb * SIGNC[int(vVar.w + 0.5)] * 1.5, fsign);
        // ----- dấu thời gian: vôi bạc màu loang lổ, vệt nước mưa chảy dọc, rêu mốc chân tường và chỗ khuất, vữa bong -----
        vec2 wuv = isRoof ? vWPos.xz * 0.28 : vec2((vWPos.x + vWPos.z) * 0.24 + fseed * 0.37, vWPos.y * 0.24);
        vec3 ns = texture(uNoise, wuv * 0.14 + fseed * 0.031).rgb, nm = ${rich ? 'texture(uNoise, wuv * 0.9).rgb' : 'ns.brg'}; float age = 0.35 + 0.65 * hash12(vec2(fseed, 91.0)); age *= 1.0 - 0.6 * fresh;
        fcol *= 0.8 + 0.34 * ns.r;
        if (!isRoof) {
          float run = texture(uNoise, vec2(wuv.x * 1.7, wuv.y * 0.07 + fseed * 0.1)).b, topd = max(ffl - vFUv.y, 0.0);
          float st = smoothstep(0.5, 0.86, run) * (0.35 + 0.65 * exp(-topd * 0.9)) * age;
          fcol *= 1.0 - st * 0.5 * (0.35 + 0.65 * plast) * (1.0 - fglass);
          fcol = mix(fcol, mix(fcol, vec3(dot(fcol, vec3(0.33))) * vec3(1.05, 1.0, 0.9), 0.5) * 1.05, plast * smoothstep(0.55, 0.85, ns.g * 0.4 + ns.b * 0.6) * age);
          ${rich ? `if (flod < 4.5) { // cục nóng nhỏ nước thành vệt rêu dưới gầm (gen/patina.js treo máy đúng chỗ này); mảng trát vá xi măng
            float ak = mod(fseed * 7.0 + fl * 13.0, 10.0); if (fl > 0.5 && ak < 2.5 && (fst == 10.0 || fst == 13.0 || fst == 15.0)) { float ax = mod(fseed + fl, 2.0) < 0.5 ? 0.14 : 0.86, dr = abs(ff.x - ax + (nm.g - 0.5) * 0.03); fcol = mix(fcol, fcol * vec3(0.36, 0.38, 0.28), smoothstep(0.05, 0.012, dr) * smoothstep(0.72, 0.69, ff.y) * (0.35 + 0.65 * ff.y) * (1.0 - fglass)); }
            vec2 pc = vec2(fract(own * 71.0), fract(own * 13.7)), ps = abs(ff - 0.2 - pc * 0.6) - vec2(0.08 + 0.12 * pc.y, 0.05 + 0.1 * pc.x); if (fract(own * 29.0) < 0.2 && fst < 12.5) fcol = mix(fcol, vec3(0.34, 0.33, 0.31) * (0.8 + 0.4 * nm.r), plast * smoothstep(0.012, 0.0, max(ps.x, ps.y) + (nm.g - 0.5) * 0.03)); }` : ''}
          float damp_ = smoothstep(1.7, 0.0, vWPos.y) * (0.5 + 0.7 * nm.r); fcol = mix(fcol, fcol * vec3(0.5, 0.55, 0.42), clamp(damp_, 0.0, 1.0) * 0.62 * (1.0 - fglass) * (1.0 - flit));
          fcol = mix(fcol, vec3(0.42, 0.4, 0.36) * (0.7 + 0.5 * nm.g), plast * smoothstep(0.735, 0.755, ns.b * 0.55 + nm.r * 0.45 ${rich ? ' + 0.09 * age * exp(-max(vWPos.y - 0.3, 0.0) * 0.9)' : ''}) * step(0.45, age) * 0.75);
          fcol *= 0.6 + 0.4 * smoothstep(0.1, 0.55, vWPos.y); // chân tường sát hè tối lại, nhà mới bám đất
          ${rich ? 'if (flod < 3.5) { float ck = abs(nm.b * 0.62 + ns.g * 0.38 - 0.5); fcol *= 1.0 - 0.32 * plast * age * smoothstep(0.007, 0.0, ck) * smoothstep(3.5, 2.0, flod) * smoothstep(0.42, 0.6, ns.r); } // vết nứt chân chim' : ''}
        } else fcol = mix(fcol, fcol * vec3(0.6, 0.68, 0.45), smoothstep(0.5, 0.85, ns.b * 0.6 + nm.g * 0.4) * 0.65);
        // mép trên và hai bên lỗ cửa tối dần: cửa lùi sâu vào tường
        if (mk > 0.4) { float up = texture(uFacade, vec3(fuv + vec2(0.0, 0.045), layer)).a; fcol *= 0.45 + 0.55 * up; }
        ${rich ? `else if (!isRoof && flod < 2.6) { // gờ, phào, cánh chớp nổi khối theo hướng nắng: lấy độ dốc sáng tối của ảnh làm gờ
          float e = 0.007; float l1 = dot(texture(uFacade, vec3(fuv + vec2(e, 0.0), layer)).rgb, vec3(0.33)), l2 = dot(texture(uFacade, vec3(fuv + vec2(0.0, e), layer)).rgb, vec3(0.33)); vec3 Tn = vec3(vWN.z, 0.0, -vWN.x);
          float gd = clamp((lum - l1) * dot(Tn, uSunDir) + (lum - l2) * uSunDir.y, -0.5, 0.5) * max(dot(vWN, uSunDir), 0.0); fcol *= 1.0 + gd * 1.5 * (1.0 - fsign) * smoothstep(2.6, 1.2, flod); }` : ''}
        float wetw = uWet * (isRoof ? 1.0 : 0.55 * smoothstep(0.35, 0.8, ns.r + exp(-max(ffl - vFUv.y, 0.0)) * 0.5)); fcol *= 1.0 - 0.32 * wetw * (1.0 - mk);
        fcol = mix(fcol, vec3(0.012, 0.018, 0.024), max(fglass, flit) * 0.92);
        diffuseColor.rgb *= fcol;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rseed = fseed + bay * 7.0 + fl * 13.0; vec3 roomC = vec3(0.0);
        if (mk > 0.05) {
          float onH = 21.0 + 4.5 * hash12(vec2(rseed, 8.0)), won = step(0.5, hash12(vec2(bay * 7.0 + fl * 13.0, fseed))) * step(uHour, onH);
          vec3 warm = mix(vec3(1.0, 0.7, 0.36), vec3(0.78, 0.9, 1.0), step(0.72, hash12(vec2(fl + 3.0, bay + fseed))));
          vec3 rv = normalize(vWPos - cameraPosition), rT = vec3(vWN.z, 0.0, -vWN.x); vec3 rd = vec3(dot(rv, rT) * 0.25, rv.y * 0.29, max(-dot(rv, vWN), 0.02) * 0.25);
          if (shopL > 0.5) roomC = shopRoom(ff, rd, isShop > 0.5 ? max(kind, 1.0) : 9.0, fseed + bay, max(flod - 0.6, 0.0), 0.0) * flit;
          else if (flod < 5.5) roomC = homeRoom(ff, rd, rseed, won, warm) * fglass; else roomC = warm * won * uLit * 0.22 * fglass;
        }
        totalEmissiveRadiance += roomC + fsign * fcol * 0.75 * uLit * step(uHour, 18.5 + slot * 0.5);`)
      .replace('#include <opaque_fragment>', `
        if (mk > 0.02 || (isRoof && uWet > 0.02)) { vec3 V = normalize(vWPos - cameraPosition), Nw = normalize(vWN); Nw.xz += (hash12(vec2(rseed, 6.0)) - 0.5) * 0.03; Nw.y += (hash12(vec2(rseed, 7.0)) - 0.5) * 0.02; Nw = normalize(Nw); vec3 Rf = reflect(V, Nw);
          float fr = 0.05 + 0.95 * pow(1.0 - clamp(dot(-V, Nw), 0.0, 1.0), 4.0); vec4 fo = occAt(vWPos.xz + normalize(Rf.xz + 1e-4) * 9.0); float bl = clamp(fo.b + fo.g * 0.8, 0.0, 1.0) * smoothstep(0.6, 0.0, Rf.y) * smoothstep(16.0, 5.0, vWPos.y);
          vec3 rc = mix(skyColor(Rf), uGroundCol * 0.3, bl) + (uLit > 0.01 ? fieldAt(vWPos.xz + normalize(Rf.xz + 1e-4) * 6.0) * uLit * 0.06 * smoothstep(9.0, 2.0, vWPos.y) : vec3(0.0));
          float gk = isShop > 0.5 ? (kind == 3.0 || kind == 5.0 || kind == 9.0 ? 0.6 : 0.12) * flit : max(fglass, flit);
          outgoingLight = mix(outgoingLight, rc + outgoingLight * 0.25, clamp(gk * fr, 0.0, 1.0));
          if (isRoof && uWet > 0.02) outgoingLight = mix(outgoingLight, skyColor(Rf), fr * uWet * 0.5); }
        #include <opaque_fragment>`));
  };
  return mat;
}
