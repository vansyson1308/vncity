// Dựng các công trình biểu tượng ở luồng chính: mỗi công trình một lưới gộp (một lệnh vẽ), đặt đúng toạ độ thật.
// Các tệp mô hình nằm cùng thư mục, mỗi tệp xuất build(g).
import * as THREE from 'three';
import { G, MAT } from '../../core/geo.js';
import { CURB, roadY, alongAt, LB_TRUSS_X } from '../data.js';
import { phut } from './dong_ho.js';
import { segDist2 } from '../../core/util.js';
import { siteCollision, siteEdges } from './sites.js';
import { propGeometry } from '../materials.js';

const modules = import.meta.glob('./*.js');

// Mạng chập chờn: nạp lại một lần rồi mới chịu thua.
const nap = async (load) => { try { return await load(); } catch { await new Promise((r) => setTimeout(r, 600)); return load(); } };
// Khối nhà trên bản đồ đã bị worker bỏ mà mô hình không nạp hay không dựng được: dựng khối giản lược đúng mặt bằng (tường vôi, nắp ngói),
// nhà mở thì chỉ cột và mái, để không thành bãi đất trống và va chạm vẫn khớp với thứ nhìn thấy.
export function khoiTam(g, s) {
  const c = Math.cos(s.yaw), k = Math.sin(s.yaw), P = []; for (let i = 0; i < (s.ring || []).length; i += 2) { const x = s.ring[i] - s.x, z = s.ring[i + 1] - s.z; P.push([x * c - z * k, x * k + z * c]); }
  const S = s.solid || [], big = S.some((q) => (q[2] - q[0]) * (q[3] - q[1]) > 4);
  g.mat(MAT.plaster).color(0xd8cfb9); for (const [x0, z0, x1, z1, h] of S) { const y = !h ? 3.4 : h < 8 ? h : s.tam || h; g.box(x0, 0, z0, x1, y, z1, h ? 'xXzZY' : 'xXzZ'); }
  for (const [x0, z0, x1, z1, y] of s.nap || []) g.mat(MAT.concrete).color(0x9a958a).box(x0, y, z0, x1, y + 0.3, z1).mat(MAT.plaster).color(0xd8cfb9);
  for (const [x0, z0, x1, z1, y] of s.floor || []) g.mat(MAT.stone).color(0x8c887e).box(x0, 0, z0, x1, y, z1, 'xXYzZ');
  if (s.poly) { const H = s.tam || 6; for (const R of s.poly) { g.mat(MAT.plaster).color(0xd8cfb9).prism(R, 0, H, false); g.mat(MAT.concrete).color(0x9a958a).prism(R, H, H + 0.5, true, true); } } else if (P.length) { if (!S.length) g.mat(MAT.plaster).color(0xd8cfb9).prism(P, 0, 3.4, false); g.mat(MAT.tile).color(0x5e3b2c).prism(P, 3.4, big || !S.length ? 4.6 : 3.8, true, true); }
  g.mat();
}

// Kim đồng hồ: một lưới nhỏ riêng, chỉ chép lại toạ độ đỉnh khi phút trong game đổi (giờ lấy từ bầu trời, không lấy giờ máy).
function chayKim(mesh, kim) {
  let cu = -1; const P = mesh.geometry.attributes.position;
  return (h) => { const p = phut(h); if (p === cu) return false; cu = p; const k = new G(); kim(k, p); P.array.set(k.pos); P.needsUpdate = true; mesh.userData.phut = p; return true; };
}

// hong(id): bài kiểm tra giả lập công trình không nạp được (?hong=id), để thấy khối tạm
export async function buildLandmarks(scene, sites, mats, nav, world, hong = () => false) {
  const out = [];
  // cầu Long Biên: dàn thép dựng dọc tuyến đường sắt trên cầu (đoạn ngoài đê), lan can dọc hai làn xe; chia khúc để khuất tầm nhìn thì không vẽ
  try {
    const rail = world.rails.filter((r) => r.elev).sort((a, b) => b.len - a.len)[0];
    if (rail && modules['./cau_long_bien.js']) {
      const mod = await modules['./cau_long_bien.js'](), o = [0, 0, 0, 0, 0], y0 = rail.elev.H;
      const add = (g, x, z) => { if (!g.count) return; const mesh = new THREE.Mesh(propGeometry(g.pack()), mats.prop); mesh.castShadow = true; mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.name = 'cau_long_bien'; scene.add(mesh); out.push({ site: { id: 'cau_long_bien', x, z }, mesh }); };
      // tim cầu đoạn có dàn thép: từ mép đê ra tới mép bản đồ
      const P = []; for (let s = 0; s <= rail.len; s += 20) { alongAt(rail, s, o); if (o[0] > LB_TRUSS_X) P.push([o[0], o[1]]); }
      let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      const SEG = 106 * 2, n = Math.ceil(L / SEG);
      for (let q = 0; q < n; q++) { const g = new G(); mod.buildAlong(g, P, q * SEG, Math.min(L, (q + 1) * SEG), y0); const c = P[Math.min(P.length - 1, Math.round(((q + 0.5) * SEG) / 20))]; add(g, c[0], c[1]); }
      // lan can: mép ngoài (phía xa đường sắt) của từng làn xe, chỗ mặt cầu đã lên cao
      const railD = (x, z) => { let d = 1e9; for (let i = 0; i < rail.p.length - 2; i += 2) d = Math.min(d, segDist2(x, z, rail.p[i], rail.p[i + 1], rail.p[i + 2], rail.p[i + 3])); return d; };
      for (const r of world.roads) {
        if (!r.elev || !/Long Biên/.test(world.names[r.name] || '')) continue;
        for (let a = 0; a < r.len; a += 198) {
          const E = [], b = Math.min(r.len, a + 198), m = Math.max(1, Math.round((b - a) / 6.6));
          for (let k = 0; k <= m; k++) {
            const s = a + ((b - a) * k) / m, y = roadY(r, s); if (y < 0.45) continue;
            alongAt(r, s, o); const nx = -o[3], nz = o[2], sd = railD(o[0] + nx, o[1] + nz) > railD(o[0] - nx, o[1] - nz) ? 1 : -1, e = r.w / 2 - 0.08;
            E.push([o[0] + nx * sd * e, y, o[1] + nz * sd * e]);
          }
          if (E.length > 1) { const g = new G(); mod.buildRailing(g, E); const c = E[E.length >> 1]; add(g, c[0], c[2]); }
        }
      }
    }
  } catch (e) { console.warn('cau_long_bien', e); }
  for (const s of sites) {
    const load = modules[`./${s.id}.js`]; if (!load || s.why) continue; // why: bản đồ không cho đúng một toà hợp lệ, khối nhà cũ còn nguyên
    let g = new G(), kim = null; const lf = new G();
    try {
      const mod = hong(s.id) ? null : await nap(load); if (!mod) throw new Error('giả lập không nạp được'); if (!mod.build) continue;
      mod.build(g, { lf }); kim = mod.kim || null;
      // Đắc Nguyệt Lâu (lầu Đón Trăng) đứng ở đầu cầu Thê Húc phía đảo
      if (s.id === 'cau_the_huc' && modules['./ngoc_son_gate.js']) { const gate = await nap(modules['./ngoc_son_gate.js']); if (gate.moonPavilion) { g.push().move(0, 0, 46.2 + 1.7); gate.moonPavilion(g); g.pop(); } }
    } catch (e) { console.warn('landmark', s.id, e.message); g = new G(); kim = null; if (s.house) khoiTam(g, s); }
    if (!g.count) continue;
    const mesh = new THREE.Mesh(propGeometry(g.pack()), s.lake ? mats.landmarkLake : mats.landmark);
    mesh.position.set(s.x, CURB + (s.lift || 0), s.z); mesh.rotation.y = s.yaw; mesh.castShadow = true; mesh.receiveShadow = true; mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.name = s.id;
    scene.add(mesh); const l = { site: s, mesh }; out.push(l);
    if (kim) { const k = new G(); kim(k, 0); const m = new THREE.Mesh(propGeometry(k.pack()), mats.landmark); m.position.copy(mesh.position); m.rotation.y = s.yaw; m.updateMatrix(); m.matrixAutoUpdate = false; m.name = s.id + '_kim'; scene.add(m); out.push({ site: s, mesh: m, tick: chayKim(m, kim) }); }
    // va chạm cho các khối đặc khai báo trong sites.js (toạ độ cục bộ)
    // va chạm: khối khai trong sites.js, hoặc mặt bằng của chính mô hình nếu là công trình kín
    { const col = siteCollision({ ...s, y: 0 }, g.pos); if (col.length) nav.addChunk('lm:' + s.id, col, new Float32Array(0)); const e = siteEdges(s); if (e.length) nav.addChunk('le:' + s.id, e, new Float32Array(0)); }
  }
  return out;
}
