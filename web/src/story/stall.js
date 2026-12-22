// Quán nước của bà ở phố Hàng Bè: cái ròng rọc trên cửa sổ tầng ba, dây thừng, chiếc đèn (năm xưa là cái giỏ), đôi nạng dựng góc tường, dây phơi ảnh,
// xích lô của ông Thắng. Bàn ghế và cái ô là của phố (world/gen/life.js); người thì do story.js mời ra.
// Toạ độ riêng của quán: x dọc mặt nhà, z ra phía đường, gốc ở giữa chân tường. Quán và người đều hư cấu.
import * as THREE from 'three';
import { G } from '../core/geo.js';
import { propGeometry } from '../world/materials.js';
import { CURB } from '../world/data.js';
import { cyclo } from '../models/vehicles.js';
import { litMaterial } from '../engine/fields.js';
import { photos } from './photos.js';
import { STALL } from './frames.js';

export const PULLEY = { x: 1.12, y: 10.2, z: 0.62, win: 9.0 }; // chỗ bắt ròng rọc: sát mép phải cửa sổ tầng ba, với tay là tới
const wood = (g) => g.rgb(0.3, 0.17, 0.08).gloss(0.12);

export class Stall {
  constructor(scene, mats, nav) {
    const M = mats.makeProp({ side: THREE.DoubleSide }); this.root = new THREE.Group(); this.root.position.set(STALL.x, CURB, STALL.z); this.root.rotation.y = STALL.yaw; scene.add(this.root);
    const mk = (f, parent = this.root) => { const g = new G(); f(g); const m = new THREE.Mesh(propGeometry(g.pack()), M); m.castShadow = true; parent.add(m); return m; }, P = PULLEY;
    mk((g) => { // giá sắt, bánh xe ròng rọc, dây thả xuống, cọc quấn dây ở chân tường
      g.rgb(0.07, 0.07, 0.075).gloss(0.4).tube([P.x, P.y + 0.12, 0], [P.x, P.y + 0.12, P.z + 0.06], 0.022, 5).tube([P.x, P.y - 0.45, 0.02], [P.x, P.y + 0.1, P.z - 0.1], 0.015, 4);
      g.push().move(P.x, P.y - 0.02, P.z).rotZ(Math.PI / 2).rgb(0.28, 0.2, 0.12).gloss(0.2).cyl(0, -0.03, 0, 0.13, 0.13, 0.06, 14, true, true).pop();
      g.rgb(0.46, 0.38, 0.24).gloss(0).tube([P.x, P.y, P.z + 0.13], [P.x, 2.62, P.z + 0.13], 0.011, 4).tube([P.x, P.y, P.z - 0.13], [P.x + 0.12, 1.15, 0.06], 0.011, 4);
      g.rgb(0.1, 0.1, 0.1).cube(P.x + 0.12, 1.1, 0.05, 0.16, 0.03, 0.05); for (let i = 0; i < 4; i++) g.rgb(0.46, 0.38, 0.24).tube([P.x + 0.06, 1.06 - i * 0.03, 0.09], [P.x + 0.18, 1.07 - i * 0.03, 0.09], 0.012, 4);
      for (const [x, r] of [[-2.12, 0.05], [-1.98, -0.03]]) { wood(g); g.tube([x - 0.05, 0, 0.36], [x - 0.09 + r, 1.12, 0.05], 0.014, 4).tube([x + 0.05, 0, 0.36], [x + 0.09 + r, 1.12, 0.05], 0.014, 4).tube([x - 0.1 + r, 1.13, 0.05], [x + 0.1 + r, 1.13, 0.05], 0.024, 5).tube([x - 0.07, 0.68, 0.17], [x + 0.07, 0.68, 0.17], 0.013, 4); } // đôi nạng gỗ
      g.rgb(0.5, 0.42, 0.28).gloss(0).tube([-1.85, 1.98, 0.07], [0, 1.93, 0.1], 0.006, 3).tube([0, 1.93, 0.1], [1.35, 1.98, 0.07], 0.006, 3); // dây phơi ảnh
    });
    this.lamp = mk((g) => { g.rgb(0.1, 0.12, 0.1).gloss(0.4).cyl(P.x, 2.42, P.z + 0.13, 0.2, 0.05, 0.16, 12, true).tube([P.x, 2.56, P.z + 0.13], [P.x, 2.66, P.z + 0.13], 0.01, 4).gloss(0).rgb(1, 0.78, 0.42).glow(1).ball(P.x, 2.4, P.z + 0.13, 0.07, 8, 6).glow(0); });
    this.basket = mk((g) => { g.rgb(0.42, 0.3, 0.15).lathe(P.x, 2.02, P.z + 0.13, [[0, 0.01], [0.16, 0], [0.23, 0.12], [0.25, 0.26]], 12); for (const a of [0, 1.57, 3.14, 4.71]) g.tube([P.x + Math.cos(a) * 0.24, 2.27, P.z + 0.13 + Math.sin(a) * 0.24], [P.x, 2.64, P.z + 0.13], 0.007, 3); }); this.basket.visible = false;
    this.sign = mk((g) => { g.rgb(0.58, 0.44, 0.26).cube(0, 0.44, 1.2, 0.5, 0.3, 0.012); }); this.sign.visible = false; this.board = this.label('Đi chơi'); this.board.position.set(0, 0.59, 1.21); this.root.add(this.board); this.board.visible = false;
    this.cyclo = new THREE.Group(); { const g = new G(); cyclo(g); const m = new THREE.Mesh(propGeometry(g.pack()), M); m.castShadow = true; this.cyclo.add(m); } scene.add(this.cyclo); this.nav = nav; this.prints = []; this.lampRow = [];
  }
  label(text) { const c = document.createElement('canvas'); c.width = 256; c.height = 150; const x = c.getContext('2d'); x.fillStyle = '#b08a56'; x.fillRect(0, 0, 256, 150); x.fillStyle = '#1d1a1a'; x.font = 'italic 800 62px "Be Vietnam Pro", sans-serif'; x.textAlign = 'center'; x.translate(128, 96); x.rotate(-0.05); x.fillText(text, 0, 0); return this.quad(new THREE.CanvasTexture(c), 0.48, 0.28); }
  quad(tex, w, h) { tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }); litMaterial(m); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); }
  toWorld(x, z) { const c = Math.cos(STALL.yaw), s = Math.sin(STALL.yaw); return [STALL.x + x * c + z * s, STALL.z - x * s + z * c]; }
  // xích lô: 'gate' trước cổng Ngọc Sơn buổi đầu, rồi về đậu cạnh quán
  park(x, z, yaw) { if (this.parked === x) return; this.parked = x; this.cyclo.position.set(x, this.nav.groundY(x, z), z); this.cyclo.rotation.y = yaw; const c = Math.cos(yaw), s = Math.sin(yaw), q = (u, v) => [x + u * c + v * s, z - u * s + v * c], P = [q(-1.25, -0.42), q(1.2, -0.42), q(1.2, 0.42), q(-1.25, 0.42)], W = []; for (let i = 0; i < 4; i++) W.push(...P[i], ...P[(i + 1) % 4], 1.05); this.nav.removeChunk('truyen'); this.nav.addChunk('truyen', new Float32Array(W), new Float32Array(0)); }
  lamps(on) { const [x, z] = this.toWorld(0.7, 1.15); return new Float32Array(on ? [x, 2.35, z, 7.5, 1, 0] : []); }
  // treo ảnh người chơi chụp lên dây: danh sách id trong kho ảnh, ảnh đầu tiên ở giữa
  async hang(ids) {
    const key = ids.join(); if (key === this._hung) return; this._hung = key; const got = []; for (const id of ids.slice(0, 7)) { const b = await photos.get(id); if (b) got.push(b); } if (key !== this._hung) return;
    for (const p of this.prints) { this.root.remove(p); p.geometry.dispose(); p.material.map.dispose(); p.material.dispose(); } this.prints = [];
    const slots = [0, -1, 1, -2, 2, -3, 3]; got.forEach(async (b, i) => { const im = await createImageBitmap(b, { resizeWidth: 256, resizeHeight: 256, imageOrientation: 'flipY' }).catch(() => null); if (!im || key !== this._hung) return; const t = new THREE.Texture(im); t.flipY = false; t.needsUpdate = true; const big = i === 0 && ids[0].endsWith('k12'), s = big ? 0.42 : 0.3, m = this.quad(t, s, s), x = -0.28 + slots[i] * 0.42; m.position.set(x, 1.94 - s / 2 - 0.02, 0.12); m.rotation.z = Math.sin(i * 2.3) * 0.05; this.root.add(m); this.prints.push(m); });
  }
}
