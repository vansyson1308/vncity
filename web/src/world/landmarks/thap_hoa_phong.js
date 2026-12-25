// Tháp Hòa Phong, bờ đông Hồ Gươm: phần còn lại của chùa Báo Ân. Ba tầng gạch, tầng dưới to hẳn, bốn mặt trổ cửa vòm nên nhìn thấu và bước qua được.
// Quan sát từ ảnh chụp 02/09/2022 (Commons, ba hướng: từ phố nhìn sang tây, chéo, dọc lối đi nhìn về nam); số đo suy ra theo người đứng cạnh, xem mat_bang.js.
// Bia và hoành phi ngoài đời có chữ Hán; chưa có bản đọc chắc nên để ô đắp trơn, không vẽ nét giả chữ.
import { MAT } from '../../core/geo.js';
import { HOA_PHONG as T } from './mat_bang.js';
import { weather, spire, STONE, STONE_D } from './bo_phan.js';
import { chu4, go, tuongO, vom, vanhVom } from './mat_dung.js';

const GACH = 0x7a6152, VUA = 0x9c8a72, DAT = 0x82644c, DAM = 0x3f3b36;
const vuongP = (a) => [[-a, a], [a, a], [a, -a], [-a, -a]];
const bon = (g, fn) => { for (let k = 0; k < 4; k++) { g.push().rotY((k * Math.PI) / 2); fn(k); g.pop(); } };
// tấm bia lõm: khung vữa, lòng đá sẫm
const bia = (g, w, y0, y1, z) => { const h = w / 2; g.mat(MAT.plaster).color(VUA); g.box(-h, y0, z - 0.02, h, y1, z + 0.045, 'xXyYZ'); g.mat(MAT.stone).color(DAM); chu4(g, -h + 0.07, y0 + 0.07, h - 0.07, y1 - 0.07, z + 0.056); };

// Con nghê ngồi trên trụ góc, mặt nhìn ra +z: thân, ức, đầu có bờm, hai tai, hai chân trước.
function nghe(g) {
  g.mat(MAT.mossy).color(0x77705f); g.ball(0, 0.16, -0.06, 0.15, 6, 4, 1.15); g.ball(0, 0.28, 0.03, 0.12, 6, 4, 1.2); g.ball(0, 0.46, 0.07, 0.13, 7, 4, 0.95);
  g.box(-0.07, 0.38, 0.15, 0.07, 0.46, 0.24, 'xXyYZ'); for (const s of [-1, 1]) { g.box(s * 0.09 - 0.03, 0, 0.06, s * 0.09 + 0.03, 0.26, 0.13, 'xXzZ'); g.tri3([s * 0.05, 0.55, 0.05], [s * 0.13, 0.52, 0.04], [s * 0.12, 0.66, 0]); }
  g.quad([-0.02, 0.1, -0.2], [0.02, 0.1, -0.2], [0.03, 0.5, -0.24], [-0.03, 0.5, -0.24]);
}

export function build(g) {
  const a = T.w / 2, y1 = 3.85, d = T.day, c = T.cua, ys = 1.62; g.gloss(0).glow(0).sway(0);
  // khoảnh lát quanh chân tháp, bằng mặt hè
  g.mat(MAT.pave).color(0x8f8a7e); g.box(-2.45, -0.05, -2.22, 2.45, 0.025, 2.22, 'xXYzZ');
  // tầng dưới: mỗi mặt một cửa vòm sâu, mặt ngoài và mặt trong đều là tường thật
  let n0 = g.count;
  bon(g, () => {
    g.push().move(0, 0, a); g.mat(MAT.brick).color(GACH); const top = ys + c / 2;
    tuongO(g, -a, a, 0, y1, [[0, c]], 0, top, d, () => {}); vom(g, 0, ys, c, d);
    g.mat(MAT.plaster).color(VUA); vanhVom(g, 0, ys, c, 0.24, 0.07); for (const s of [-1, 1]) { const x = s * (c / 2 + 0.12); g.box(x - 0.12, 0, -0.01, x + 0.12, ys, 0.07, 'xXYZ'); } // vành vòm và trụ má cửa
    bia(g, 1.75, 2.88, 3.3, 0); g.pop();
    // mặt trong lòng tháp
    const b = a - d; g.push().rotY(Math.PI).move(0, 0, -b); g.mat(MAT.brick).color(0x5d4a3f); g.shade(0.8); chu4(g, -b, 0, -c / 2, top, 0); chu4(g, c / 2, 0, b, top, 0); chu4(g, -b, top, b, 3.3, 0); vom(g, 0, ys, c, 0.01, 0, 5, 0.002); g.pop();
  });
  { const b = a - d; g.mat(MAT.brick).color(0x4a3c34); g.quad([-b, 3.3, -b], [b, 3.3, -b], [b, 3.3, b], [-b, 3.3, b]); g.mat(MAT.pave).color(0x77705f); g.quad([-a, 0.03, a], [a, 0.03, a], [a, 0.03, -a], [-a, 0.03, -a]); }
  weather(g, n0, 0, y1, 11, 0.7, 0.5);
  // gờ trên tầng dưới
  g.mat(MAT.brick).color(0x6c5648); go(g, vuongP(a), [[0, y1 - 0.02], [0.07, y1], [0.07, y1 + 0.1], [0.14, y1 + 0.12], [0.14, y1 + 0.24], [-0.3, y1 + 0.25]], true); const san = y1 + 0.25;
  g.mat(MAT.mossy).color(0x7d7768); g.quad([-a, san, a], [a, san, a], [a, san, -a], [-a, san, -a]);
  // trụ góc đội nghê, lan can đắp trổ thủng giữa các trụ
  n0 = g.count;
  bon(g, () => {
    const p = a - 0.2; g.push().move(p, san, p); g.mat(MAT.plaster).color(0x8d8270); g.box(-0.2, 0, -0.2, 0.2, 0.62, 0.2, 'xXzZ'); g.box(-0.25, 0.62, -0.25, 0.25, 0.72, 0.25); g.move(0, 0.72, 0).rotY(Math.PI / 4).scale(1.05); nghe(g); g.pop();
    g.mat(MAT.mossy).color(0x857b68); const z0 = a - 0.27, z1 = a - 0.13; g.box(-p + 0.2, san, z0, p - 0.2, san + 0.1, z1, 'YzZ'); // chân lan can
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (0.28 + i * 0.34), h = 0.26 + i * 0.075; g.box(x - 0.1, san + 0.1, z0 + 0.03, x + 0.1, san + h, z1 - 0.03, 'xXzZ'); g.box(x - 0.17, san + h, z0, x + 0.17, san + h + 0.07, z1, 'xXyYzZ'); }
    g.box(-0.16, san + 0.1, z0 + 0.02, 0.16, san + 0.3, z1 - 0.02, 'xXYzZ');
  });
  weather(g, n0, san, san + 1, 5, 0.6, 0.7);
  // tầng hai và tầng ba: thân vuông hẹp dần, cột góc đắp, bia đá mỗi mặt, mái đua chồng gờ
  const tang = (y, h, r, mai, seed) => {
    const m = g.count; g.mat(MAT.plaster).color(DAT); g.box(-r, y, -r, r, y + h, r, 'xXzZ');
    bon(g, () => { g.mat(MAT.plaster).color(0x86725c); for (const s of [-1, 1]) g.box(s * (r - 0.09) - 0.09, y, r - 0.02, s * (r - 0.09) + 0.09, y + h, r + 0.05, 'xXZ'); });
    g.mat(MAT.brick).color(0x6c5648); go(g, vuongP(r), [[0.06, y], [0.1, y + 0.02], [0.1, y + 0.16], [0, y + 0.2]], true);
    g.mat(MAT.mossy).color(0x6f6656); go(g, vuongP(r), [[0.03, y + h - 0.16], [0.12, y + h - 0.12], [0.12, y + h - 0.05], [mai, y + h], [mai, y + h + 0.09], [-0.12, y + h + 0.3]], true); weather(g, m, y, y + h + 0.3, seed, 0.35, 0.8); return y + h + 0.24;
  };
  let y = tang(san, 1.75, 0.86, 0.26, 3); bon(g, () => { bia(g, 1.0, san + 0.62, san + 1.42, 0.86); });
  const y3 = y; y = tang(y3, 1.35, 0.72, 0.24, 7); bon(g, () => { bia(g, 0.96, y3 + 0.62, y3 + 1.0, 0.72); });
  // mái chụp cong, đế hoa sen và bầu hồ lô
  const m = g.count; g.mat(MAT.mossy).color(0x6b6252); go(g, vuongP(0.62), [[0, y - 0.06], [-0.02, y + 0.12], [-0.12, y + 0.26], [-0.3, y + 0.36], [-0.34, y + 0.46]], true); g.quad([-0.28, y + 0.46, 0.28], [0.28, y + 0.46, 0.28], [0.28, y + 0.46, -0.28], [-0.28, y + 0.46, -0.28]);
  bon(g, () => { g.mat(MAT.mossy).color(0x7b705d); g.tri3([-0.6, y - 0.03, 0.6], [-0.44, y + 0.02, 0.62], [-0.74, y + 0.22, 0.74]); }); // đầu đao
  g.mat(MAT.stone).color(STONE_D); spire(g, y + 0.46, [[0.27, 0], [0.31, 0.06], [0.2, 0.12], [0.24, 0.24], [0.2, 0.36], [0.1, 0.43], [0.15, 0.53], [0.11, 0.64], [0.03, 0.72], [0, 0.9]], 8); g.color(STONE); weather(g, m, y, y + 1.4, 9, 0.4, 0.6);
  g.color(0xffffff).gloss(0).glow(0).mat();
}
