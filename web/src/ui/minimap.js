// Bản đồ nhỏ góc màn hình (xoay theo hướng nhìn) (bản đồ lớn ở ui/bigmap.js). Nền là ảnh worker vẽ sẵn; đường gần người chơi
// được vẽ lại bằng nét vẽ để luôn sắc nét khi phóng to.
import { K } from '../world/data.js';
import { MAP_COLORS } from '../world/gen/mapdraw.js';

import { shape } from './bigmap.js';
const KIND_COL = { landmark: '#35a7ff', food: '#ff8a2a', culture: '#ff5fa2' };
export class Minimap {
  constructor(canvas, world, nav) { this.c = canvas; this.g = canvas.getContext('2d'); this.world = world; this.nav = nav; this.bitmap = null; this.ppm = 1; this.R = 120; this.tick = 0; }
  setBitmap(bmp, ppm) { this.bitmap = bmp; this.ppm = ppm; }

  draw(player, camYaw, marks, riding) {
    if (++this.tick % 2) return; const px = player.pos.x, pz = player.pos.z, V = this._v || (this._v = { x: 1e9, z: 0, c: 0, y: 0, n: 0 });
    // đứng yên thì khỏi vẽ lại (chừng nửa giây một lần cho mốc và khách mới hiện). Hỏi offsetWidth bắt trình duyệt dàn lại trang, nên thưa thôi
    const im = Math.abs((riding ? 190 : 115) - this.R) < 1 && Math.abs(px - V.x) + Math.abs(pz - V.z) < 0.25 && Math.abs(camYaw - V.c) + Math.abs(player.yaw - V.y) < 0.012; if (im && ++V.n < 15) return; if (!im || V.n >= 15) V.n = 0;
    if (this.show === undefined || this.tick % 32 === 0) this.show = this.c.offsetWidth > 0; if (!this.show) return; V.x = px; V.z = pz; V.c = camYaw; V.y = player.yaw;
    const g = this.g, S = this.c.width, h = S / 2, b = this.world.bounds;
    this.R += ((riding ? 190 : 115) - this.R) * 0.05; const R = this.R, s = h / R;
    g.save(); g.clearRect(0, 0, S, S);
    g.beginPath(); g.arc(h, h, h, 0, 7); g.clip();
    g.fillStyle = MAP_COLORS.bg; g.fillRect(0, 0, S, S);
    g.translate(h, h); g.rotate(camYaw); g.scale(s, s); g.translate(-px, -pz);
    if (this.bitmap) { g.imageSmoothingEnabled = true; g.drawImage(this.bitmap, b.x0, b.z0, this.bitmap.width / this.ppm, this.bitmap.height / this.ppm); }
    // đường gần đây, nét sắc
    g.lineCap = 'round'; g.lineJoin = 'round';
    const seen = this._seen || (this._seen = new Set()); seen.clear();
    const gc = this.nav.gc, x0 = Math.floor((px - R) / gc), x1 = Math.floor((px + R) / gc), z0 = Math.floor((pz - R) / gc), z1 = Math.floor((pz + R) / gc);
    for (let pass = 0; pass < 2; pass++) {
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const l = this.nav.grid.get(cx * 65537 + cz); if (!l) continue;
        for (let k = 0; k < l.length; k += 2) {
          const r = l[k]; if (!r.veh || r.kind > K.residential) continue; const major = r.kind <= K.secondary;
          if ((pass === 1) !== major) continue; const key = r.i * 2 + pass; if (seen.has(key)) continue; seen.add(key);
          const p = r.p; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
          g.strokeStyle = major ? '#a8b2c0' : '#6b7584'; g.lineWidth = Math.max(r.w, major ? 7 : 4.5); g.stroke();
        }
      }
    }
    // mốc: gợi ý đóng dấu, khách, điểm trả
    for (const m of marks) {
      let dx = m.x - px, dz = m.z - pz; const d = Math.hypot(dx, dz), edge = d > R * 0.9;
      if (edge) { dx *= (R * 0.9) / d; dz *= (R * 0.9) / d; }
      shape(g, m.kind, px + dx, pz + dz, (m.big ? 8 : 6) / s * (edge ? 0.8 : 1)); g.fillStyle = m.color || KIND_COL[m.kind] || '#fff'; g.fill(); g.lineWidth = 2 / s; g.strokeStyle = '#fff'; g.stroke();
    }
    g.restore();
    // mũi tên người chơi và chữ B (bắc)
    g.save(); g.translate(h, h); g.rotate(camYaw + Math.PI - player.yaw);
    g.fillStyle = '#ffd23a'; g.strokeStyle = '#1d2330'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 13); g.lineTo(0, 6); g.lineTo(-11, 13); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.fillStyle = '#fff'; g.font = '800 22px "Be Vietnam Pro", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('B', h + Math.sin(camYaw) * (h - 20), h - Math.cos(camYaw) * (h - 20));
  }
}
