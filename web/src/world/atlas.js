// Bảng chữ biển hiệu: một canvas 2048×3072 chia 4×24 ô, mỗi ô một biển; từ ô 64 là số nhà, biển dọc, mặt hàng của phố nghề (goodsCells). Mức Nhẹ vẽ nửa cỡ. Ô 0 để trắng cho mọi hình không có chữ.
import * as THREE from 'three';
import { SIGNS, SIGN_COLORS, ATLAS, FLAG_CELL, CELL, VERT } from './signs.js';
import { rng } from '../core/util.js';

const hex = (h) => '#' + h.toString(16).padStart(6, '0');
export async function signAtlas(renderer, aniso = 4) {
  // phông tiếng Việt tự lưu trữ; nếu chưa kịp tải thì canvas dùng phông hệ thống
  try { await Promise.race([Promise.all([document.fonts.load('800 60px "Be Vietnam Pro"', 'PHỞ'), document.fonts.load('600 24px "Be Vietnam Pro"', 'PHỞ')]), new Promise((r) => setTimeout(r, 2500))]); } catch { /* bỏ qua */ }
  const S = ATLAS.size, cw = S / ATLAS.cols, ch = ATLAS.high / ATLAS.rows, c = document.createElement('canvas'), half = aniso <= 2 ? 0.5 : 1; c.width = S * half; c.height = ATLAS.high * half;
  const g = c.getContext('2d'); g.scale(half, half); g.fillStyle = '#fff'; g.fillRect(0, 0, S, ATLAS.high);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  SIGNS.forEach((s, i) => {
    if (!s) return;
    const x = (i % ATLAS.cols) * cw, y = Math.floor(i / ATLAS.cols) * ch, bg = SIGN_COLORS[s[2]], light = s[2] === 10 || s[2] === 3;
    g.fillStyle = hex(bg); g.fillRect(x, y, cw, ch);
    const gr = g.createLinearGradient(0, y, 0, y + ch); gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(0,0,0,0.2)'); g.fillStyle = gr; g.fillRect(x, y, cw, ch);
    g.strokeStyle = light ? 'rgba(120,20,20,0.9)' : 'rgba(255,230,150,0.9)'; g.lineWidth = 4; g.strokeRect(x + 8, y + 8, cw - 16, ch - 16);
    const fg = light ? '#b3121f' : i % 3 === 0 ? '#ffe27a' : '#ffffff';
    let size = 62; g.font = `800 ${size}px "Be Vietnam Pro", Arial, sans-serif`;
    while (g.measureText(s[0]).width > cw - 60 && size > 30) { size -= 3; g.font = `800 ${size}px "Be Vietnam Pro", Arial, sans-serif`; }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillText(s[0], x + cw / 2 + 2, y + ch * 0.42 + 3);
    g.fillStyle = fg; g.fillText(s[0], x + cw / 2, y + ch * 0.42);
    let s2 = 22; g.font = `600 ${s2}px "Be Vietnam Pro", Arial, sans-serif`;
    while (g.measureText(s[1]).width > cw - 50 && s2 > 13) { s2 -= 1; g.font = `600 ${s2}px "Be Vietnam Pro", Arial, sans-serif`; }
    g.fillStyle = light ? '#333' : 'rgba(255,255,255,0.92)'; g.fillText(s[1], x + cw / 2, y + ch * 0.8);
  });
  { // cờ đỏ sao vàng
    const x = (FLAG_CELL % ATLAS.cols) * cw, y = Math.floor(FLAG_CELL / ATLAS.cols) * ch;
    g.fillStyle = '#da251d'; g.fillRect(x, y, cw, ch); g.fillStyle = '#ffff00';
    const cx = x + cw / 2, cy = y + ch / 2, R = ch * 0.3, r = R * 0.382; g.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rr * (cw / ch) * 0.375, cy + Math.sin(a) * rr); }
    g.closePath(); g.fill();
  }
  goodsCells(g, cw, ch);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(aniso, renderer.capabilities.getMaxAnisotropy()); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// Mặt hàng, số nhà, mặt máy: mỗi ô 512×128, toạ độ vẽ tính theo ô.
function goodsCells(g, cw, ch) {
  const R = rng(5150), pick = (a) => a[(R() * a.length) | 0], F = '"Be Vietnam Pro", Arial, sans-serif';
  const cell = (i, bg, fn) => { g.save(); g.translate((i % ATLAS.cols) * cw, Math.floor(i / ATLAS.cols) * ch); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, cw, ch); fn((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }); g.restore(); };
  const dot = (x, y, r, col, sq = 1) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r * sq, 0, 0, 7); g.fill(); };
  const text = (s, x, y, size, col, w = 800) => { g.font = `${w} ${size}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
  cell(CELL.num, '#1d3f86', () => { for (let i = 0; i < 10; i++) text(String(i), (i + 0.5) * 51.2, 68, 84, '#f4f6fa'); }); // biển số nhà xanh lam chữ trắng, mỗi chữ số một phần mười ô
  cell(CELL.bits, '#d9d9d3', (q) => { // bốn mặt vuông: cục nóng điều hoà, công tơ điện, cánh cửa sổ nhôm, thùng cáp
    q(0, 0, 128, 128, '#dcdcd6'); dot(52, 64, 46, '#8d9090'); dot(52, 64, 42, '#3b3f41'); g.strokeStyle = '#a9adac'; g.lineWidth = 2; for (let r = 8; r < 44; r += 7) { g.beginPath(); g.arc(52, 64, r, 0, 7); g.stroke(); } for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(52, 64); g.lineTo(52 + Math.cos(i) * 44, 64 + Math.sin(i) * 44); g.stroke(); } for (let j = 14; j < 116; j += 8) q(106, j, 16, 3, '#8b8e8c'); q(0, 118, 128, 10, 'rgba(90,70,40,0.35)');
    q(128, 0, 128, 128, '#9a9d98'); for (const [x, y] of [[138, 8], [196, 8], [138, 68], [196, 68]]) { q(x, y, 50, 52, '#c8cac4'); q(x + 6, y + 6, 38, 24, '#20262a'); dot(x + 25, y + 18, 9, '#e8e8e0'); q(x + 10, y + 36, 30, 6, '#6c6f6c'); }
    q(256, 0, 128, 128, '#c3c8c8'); for (const x of [262, 324]) { q(x, 8, 54, 112, '#2c3a42'); g.fillStyle = 'rgba(170,200,215,0.35)'; g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 40, 8); g.lineTo(x, 90); g.fill(); }
    q(384, 0, 128, 128, '#6f7573'); q(392, 8, 112, 112, '#7d8481'); q(400, 60, 96, 3, '#555a58'); q(446, 52, 10, 18, '#2c2f2e'); q(400, 16, 40, 16, '#c9b23a'); });
  cell(CELL.jewel, '#6a1420', (q) => { for (let r = 0; r < 3; r++) { q(4, 4 + r * 41, 504, 37, r === 1 ? '#7d1a26' : '#5a0f1a'); for (let i = 0; i < 26; i++) { const x = 16 + i * 19.2, y = 22 + r * 41; g.strokeStyle = pick(['#f2c84a', '#ffe08a', '#e0a82c', '#e8e8ea']); g.lineWidth = 3.4; g.beginPath(); r === 1 ? g.arc(x, y, 7, 0, 7) : g.ellipse(x, y - 8, 7, 15, 0, 0, Math.PI); g.stroke(); if (r !== 1) dot(x, y + 9, 3.6, '#fff0b0'); } } q(0, 0, 512, 5, '#f2ead0'); });
  cell(CELL.herbs, '#5a3316', (q) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { const x = i * 32, y = j * 32; q(x + 1.5, y + 1.5, 29, 29, `rgb(${112 + R() * 30},${66 + R() * 18},${30 + R() * 10})`); q(x + 6, y + 6, 20, 9, '#ead9b0'); q(x + 9, y + 9, 14, 2, '#5a2a1a'); dot(x + 16, y + 22, 2.6, '#d8a83a'); } });
  cell(CELL.books, '#efe9da', (q) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 13; i++) { const x = i * 39.4 + 2, y = j * 64 + 3, col = pick(['#b33a2c', '#2f5f8f', '#e9dfc6', '#3f7a52', '#d9a832', '#6a4a7a', '#24303c', '#d86a3a', '#7ab0b8']); q(x, y, 35, 57, col); q(x + 4, y + 8, 27, 7, 'rgba(255,255,255,0.85)'); q(x + 4, y + 18, 18, 4, 'rgba(255,255,255,0.6)'); q(x + 6, y + 28, 23, 22, pick(['rgba(0,0,0,0.25)', 'rgba(255,255,255,0.3)', 'rgba(240,190,80,0.55)'])); q(x + 33, y, 2, 57, 'rgba(0,0,0,0.3)'); } });
  cell(CELL.boxes, '#3a2016', (q) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) { const x = i * 46.6 + 1, y = j * 42.6 + 1, col = pick(['#c8241e', '#e0a020', '#d84a7a', '#2f8f5a', '#f0d060', '#c23a1a', '#8a2a8a', '#f4ecd0']); q(x, y, 44, 40, col); q(x + 4, y + 10, 36, 17, 'rgba(255,248,220,0.88)'); q(x + 8, y + 14, 26, 5, '#a3221c'); q(x + 12, y + 22, 18, 2.5, '#5a4a3a'); q(x, y + 37, 44, 3, 'rgba(0,0,0,0.3)'); } });
  cell(CELL.votive, '#a8120e', (q) => { for (let i = 0; i < 9; i++) { const x = i * 57 + 2, kind = i % 3; if (kind === 0) { q(x, 6, 52, 116, '#d9a21c'); for (let j = 0; j < 9; j++) q(x, 8 + j * 13, 52, 2, 'rgba(120,60,10,0.6)'); q(x + 14, 36, 24, 52, '#c8201a'); } else if (kind === 1) { q(x, 6, 52, 116, '#d4241c'); dot(x + 26, 62, 19, '#f2c23a'); dot(x + 26, 62, 13, '#d4241c'); text('LỘC', x + 26, 63, 13, '#f8dc7a'); } else { q(x, 6, 52, 116, pick(['#e85a8a', '#3a9a6a', '#f0a030'])); for (let j = 0; j < 6; j++) q(x + 5, 14 + j * 18, 42, 8, pick(['#f8e08a', '#fff4d6', '#c8201a'])); } } });
  cell(CELL.art, '#4a3a2c', (q) => { const W = [120, 150, 100, 126]; let x = 4; W.forEach((w, i) => { q(x, 5, w - 6, 118, pick(['#c9a24a', '#2c1a10', '#7a4a24'])); q(x + 7, 12, w - 20, 104, ['#e8ddc0', '#7fa8a8', '#a3281e', '#e6cf9a'][i]); if (i === 0) { dot(x + 45, 80, 20, '#d84a3a'); dot(x + 72, 62, 16, '#e8b030'); q(x + 50, 26, 5, 46, '#3a5a2a'); } else if (i === 1) { q(x + 7, 76, w - 20, 40, '#3f6a5a'); dot(x + 66, 52, 13, '#f0c25a'); q(x + 30, 60, 30, 22, '#4a3a2c'); } else if (i === 2) { for (let k = 0; k < 7; k++) dot(x + 18 + R() * 60, 26 + R() * 76, 8, pick(['#f0b83a', '#f8e0b0', '#2f6a4a'])); } else { dot(x + 50, 60, 27, '#c23a2a'); dot(x + 72, 78, 17, '#3f7a52'); dot(x + 40, 46, 8, '#24303c'); } x += w; }); });
  cell(CELL.shoes, '#d8d2c4', (q) => { for (let j = 0; j < 3; j++) { q(0, j * 42.6 + 37, 512, 5, '#8a7a62'); for (let i = 0; i < 17; i++) { const x = i * 30 + 3, y = j * 42.6 + 24, col = pick(['#1c1a1a', '#5a321c', '#8a5a34', '#c23a2a', '#f0ece2', '#2f4a7a', '#d8a8b0', '#3a3a3e']); g.fillStyle = col; g.beginPath(); g.moveTo(x, y + 13); g.lineTo(x, y - 6); g.quadraticCurveTo(x + 9, y - 9, x + 12, y + 2); g.quadraticCurveTo(x + 25, y + 5, x + 26, y + 13); g.fill(); q(x, y + 11, 26, 2.5, 'rgba(255,255,255,0.6)'); } } });
  cell(CELL.mat, '#cdb06a', (q) => { for (let y = 0; y < 128; y += 3) q(0, y, 512, 1, 'rgba(90,60,20,0.35)'); for (let i = 0; i < 4; i++) { const x = i * 128, c = ['#a8301e', '#3a6a3a', '#a8301e', '#6a3a6a'][i]; q(x + 4, 6, 120, 7, c); q(x + 4, 115, 120, 7, c); for (let k = 0; k < 5; k++) { g.fillStyle = c; g.beginPath(); const cx = x + 16 + k * 24; g.moveTo(cx, 40); g.lineTo(cx + 11, 64); g.lineTo(cx, 88); g.lineTo(cx - 11, 64); g.fill(); } q(x, 0, 3, 128, 'rgba(60,40,16,0.7)'); } });
  cell(CELL.cloth, '#2a2420', (q) => { let x = 0; while (x < 512) { const w = 13 + R() * 11, c = pick(['#c8324a', '#2f5fa8', '#e0b23c', '#3a8a6a', '#e9e0d0', '#8a4aa0', '#e88aa8', '#1f2f5a', '#d86a2a', '#7ac0c0']); q(x, 6, w - 1.5, 118, c); q(x, 6, 3, 118, 'rgba(255,255,255,0.28)'); q(x + w - 5, 6, 3.5, 118, 'rgba(0,0,0,0.35)'); if (R() < 0.35) for (let y = 14; y < 120; y += 13) dot(x + w / 2, y, 2.2, 'rgba(255,240,200,0.75)'); x += w; } });
  cell(CELL.quilt, '#e8e2d6', (q) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { const x = i * 171 + 3, y = j * 21 + 2, c = pick(['#e8a0b4', '#a8c0e0', '#e8d8b0', '#c03a4a', '#b0d0b8', '#f0ece4', '#7a5a9a']); q(x, y, 164, 19, c); q(x, y + 15, 164, 4, 'rgba(0,0,0,0.22)'); for (let k = 0; k < 8; k++) dot(x + 10 + k * 20, y + 8, 3.6, 'rgba(255,255,255,0.55)'); } });
  cell(CELL.pots, '#54462f', (q) => { for (let j = 0; j < 2; j++) { q(0, j * 64 + 58, 512, 6, '#a08a62'); for (let i = 0; i < 14; i++) { const x = i * 36.4 + 18, y = j * 64 + 58, c = pick(['#f0f0ea', '#dfe8ea', '#8fb0a0', '#5a3a22', '#e8e0cc']), t = (R() * 3) | 0; g.fillStyle = c; g.beginPath(); if (t === 0) { g.moveTo(x - 7, y); g.quadraticCurveTo(x - 20, y - 24, x - 6, y - 40); g.lineTo(x - 8, y - 48); g.lineTo(x + 8, y - 48); g.lineTo(x + 6, y - 40); g.quadraticCurveTo(x + 20, y - 24, x + 7, y); } else for (let k = 0; k < 4 + t * 2; k++) g.ellipse(x, y - 5 - k * 6, 15, 4.5, 0, 0, 7); g.fill(); if (c[1] !== '5') { q(x - 9, y - 26, 18, 2.4, '#2f56a0'); dot(x, y - 18, 3.4, '#2f56a0'); } } } });
  cell(CELL.ads, '#c9c4b4', (q) => { // rao vặt dán chồng lên nhau, số điện thoại để trống
    const A = [['KHOAN CẮT BÊ TÔNG', '#1f3a7a', '#f4f4ee'], ['THÔNG TẮC CỐNG', '#a3221c', '#fbf0c0'], ['CHO THUÊ NHÀ', '#1a1a1a', '#f4e04a'], ['SỬA KHOÁ', '#f4f4ee', '#1f5fa0'], ['GIA SƯ', '#2a2a2a', '#ffffff'], ['CHUYỂN NHÀ', '#f8f0d8', '#c2401c']];
    A.forEach(([s, fg, bg], i) => { const x = (i % 3) * 170 + 4 + R() * 6, y = ((i / 3) | 0) * 63 + 3 + R() * 5; q(x, y, 158, 53, bg); g.font = `800 21px ${F}`; const w = g.measureText(s).width, k = Math.min(1, 148 / w); g.save(); g.translate(x + 79, y + 20); g.scale(k, 1); text(s, 0, 0, 21, fg); g.restore(); text('09.. ... ...', x + 79, y + 41, 14, fg, 600); }); for (let i = 0; i < 26; i++) q(R() * 512, R() * 128, 6 + R() * 26, 3 + R() * 7, 'rgba(201,196,180,0.75)'); });
  VERT.forEach((s, i) => cell(CELL.vert + i, hex(SIGN_COLORS[[7, 4, 7, 9, 0, 3, 6, 11, 8, 4, 2, 1, 5, 1][i]]), (q) => { // chữ quay 90 độ trong ô, dựng lên thì thành chữ xếp dọc
    const light = i === 5, L = [...s].filter((x) => x !== ' '), n = L.length, st = Math.min(60, 470 / n); q(0, 0, 512, 7, 'rgba(255,255,255,0.5)'); q(0, 121, 512, 7, 'rgba(255,255,255,0.5)'); let x = 256 - ((n + (s.includes(' ') ? 0.35 : 0)) * st) / 2; const gap = s.indexOf(' ');
    L.forEach((a, k) => { if (gap > 0 && k === gap) x += st * 0.35; g.save(); g.translate(x + st / 2, 64); g.rotate(-Math.PI / 2); text(a, 0, 2, Math.min(74, st * 1.02), light ? '#b3121f' : i % 2 ? '#ffffff' : '#ffe27a'); g.restore(); x += st; }); }));
  cell(CELL.banner, '#b3121f', () => { text('XÂY DỰNG TUYẾN PHỐ', 256, 42, 40, '#ffe14a'); text('XANH · SẠCH · ĐẸP', 256, 90, 40, '#ffe14a'); });
  cell(CELL.jars, '#2c1c14', (q) => { for (let j = 0; j < 2; j++) { q(0, j * 64 + 59, 512, 5, '#8a6a48'); for (let i = 0; i < 12; i++) { const x = i * 42.6 + 4, y = j * 64 + 10, c = pick(['#8a3a1e', '#c8862c', '#5a2a1a', '#d8b45a', '#a3221c', '#6a7a2c', '#3a2018']); q(x, y, 35, 49, '#d8d4c4'); q(x + 2.5, y + 7, 30, 40, c); for (let k = 0; k < 9; k++) dot(x + 6 + R() * 24, y + 12 + R() * 30, 3.4, 'rgba(0,0,0,0.22)'); q(x + 1, y - 5, 33, 9, pick(['#c8241e', '#d8a83a', '#e9e3d0'])); q(x + 5, y + 20, 25, 13, '#fbf4dc'); q(x + 5, y + 8, 4, 38, 'rgba(255,255,255,0.35)'); } } });
  cell(CELL.tin, '#8c9396', (q) => { for (let i = 0; i < 9; i++) { const x = i * 57, k = 0.75 + R() * 0.35, gr = g.createLinearGradient(x, 0, x + 55, 0); for (const [t, v] of [[0, 70], [0.22, 205], [0.4, 132], [0.7, 168], [1, 62]]) gr.addColorStop(t, `rgb(${v * k},${v * k * 1.01},${v * k * 1.02})`); g.fillStyle = gr; g.fillRect(x, 4, 55, 120); for (const y of [14, 62, 112]) q(x, y, 55, 3, 'rgba(40,44,46,0.5)'); } });
  cell(CELL.extra, '#ffffff', (q) => { // bốn mặt: thực đơn viết tay, gạch nâng cấp trước cửa, lồng quạt, bảng phấn
    q(0, 0, 128, 128, '#f4efe0'); text('THỰC ĐƠN', 64, 18, 19, '#b3261e'); for (let i = 0; i < 6; i++) { q(12, 36 + i * 15, 56 + R() * 14, 5, '#3a3028'); q(94, 36 + i * 15, 22, 5, '#b3261e'); }
    q(128, 0, 128, 128, '#1f2a22'); text('HÔM NAY', 192, 26, 21, '#f4ecd0'); for (let i = 0; i < 4; i++) q(146, 48 + i * 18, 60 + R() * 30, 4, '#d8d4c0');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) q(257 + i * 32, j * 32 + 1, 30, 30, (i + j) % 2 ? '#b8523a' : '#d8c8a8');
    q(384, 0, 128, 128, '#e8e4d8'); for (let i = 0; i < 128; i += 16) q(384 + i, 0, 8, 128, '#c23a2e'); });
}
