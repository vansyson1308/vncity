// Chạy từ web/. Không thay đổi game hoặc file lưu. Bản R6 dự kiến đỏ.
import fs from 'node:fs';
import { nav, world, standable } from './reach_check.mjs';
import { Player } from '../src/actors/player.js';
const lake = world.water.find(w => world.names[w.name] === 'Hồ Hoàn Kiếm');
if (!lake) throw Error('Thiếu mặt hồ');
const pts = lake.p, poi = JSON.parse(fs.readFileSync('public/world/places.json', 'utf8')).items;
const runs = [[], []];
for (let i = 0; i < pts.length; i += 2) {
  const j = (i + 2) % pts.length, ax = pts[i], az = pts[i + 1];
  const dx = pts[j] - ax, dz = pts[j + 1] - az, L = Math.hypot(dx, dz);
  if (ax < 70 || L < 1) continue;
  const mx = ax + dx / 2, mz = az + dz / 2;
  let nx = -dz / L, nz = dx / L;
  if (nav.isWater(mx + nx, mz + nz)) { nx = -nx; nz = -nz; }
  const x = mx + nx * 0.48, z = mz + nz * 0.48;
  if (poi.some(a => a.solemn && Math.hypot(a.x - x, a.z - z) < 100) ||
      nav.deckAt(x, z, 2) || !standable(x, z) || nav.isWater(x, z) || nav.collide({ x, z }, 0.42)) continue;
  for (const side of [0, 1]) {
    const yaw = Math.atan2(nz, -nx) + side * Math.PI;
    const p = Object.assign(Object.create(Player.prototype), {
      nav, pos: { x, z }, y: nav.groundY(x, z), yaw, mode: 'bike', speed: 0,
      _col: {}, bikePos: {}, ride: { reset() {} }, helmet: { visible: true }
    });
    const result = p.toggleBike(), a = p.pos.x, b = p.pos.z;
    runs[side].push({ x, z, yaw, result, a, b, wet: nav.isWater(a, b),
      finite: Number.isFinite(a + b), off: p.mode === 'walk' && result === 'off' });
  }
}
for (const [i, r] of runs.entries()) {
  const wet = r.filter(t => t.wet);
  console.log(i ? 'Hướng đối chứng' : 'Hướng xuống nước',
    { tested: r.length, wet: wet.length, off: r.filter(t => t.off).length }, wet.slice(0, 1));
  if (!r.length || wet.length || r.some(t => !t.finite || !t.off)) process.exitCode = 1;
}
if (process.argv.includes('--ghi')) fs.writeFileSync(process.argv.at(-1), JSON.stringify(runs[0].map((t) => [+t.x.toFixed(4), +t.z.toFixed(4), +t.yaw.toFixed(5)])));
