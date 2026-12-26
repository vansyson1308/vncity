// Phố theo giờ: cùng một con phố, tối thứ Sáu là phố đi bộ, nửa đêm là chợ đầu mối, sáng sớm là hàng hoa.
// Lớp này giữ lịch (thứ, giờ, mùa), đóng mở lòng đường (r.closed: dòng xe, cuốc xe, người đi bộ đều đọc cờ này), bày đồ, thắp đèn, mời người ra đứng.
// Không sinh lại ô phố: mọi thứ là lưới instance dựng một lần, hiện quanh người chơi. Lịch và độ chắc của từng mục: docs/19, mục Phố theo giờ.
import * as THREE from 'three';
import { G } from '../core/geo.js';
import { clamp, hash } from '../core/util.js';
import { K } from './data.js';
import { propGeometry } from './materials.js';
import { FESTIVAL } from '../models/festival.js';
import { skyU } from '../engine/sky.js';

const LAKE = ['Phố Đinh Tiên Hoàng', 'Phố Lê Thạch', 'Phố Đinh Lễ', 'Phố Nguyễn Xí', 'Phố Hàng Khay', 'Phố Lê Thái Tổ', 'Phố Hàng Dầu', 'Phố Hồ Hoàn Kiếm'];
const FLOWER_ST = ['Phố Phan Đình Phùng', 'Đường Hoàng Diệu', 'Đường Thanh Niên', 'Đường Thụy Khuê'];
// lịch: (thứ 0..6 tính từ thứ Hai, giờ, tháng) → có đang họp không
export const PLAN = {
  ho: { on: (d, h) => { const w = d * 24 + h; return w >= 115 && w < 168; }, close: (n, r) => LAKE.includes(n) || (n === 'Phố Lê Lai' && r.bb[0] < 380) || (n === 'Phố Tràng Tiền' && r.bb[2] < 330) || (n === 'Phố Lò Sũ' && r.bb[2] < 260) }, // 19 giờ thứ Sáu tới hết Chủ nhật
  cho_dem: { on: (d, h) => d >= 4 && h >= 18, close: (n) => ['Phố Hàng Đào', 'Phố Hàng Ngang', 'Phố Hàng Đường', 'Phố Đồng Xuân'].includes(n) },
  ta_hien: { on: (d, h) => d >= 4 && h >= 19, close: (n) => ['Phố Tạ Hiện', 'Phố Lương Ngọc Quyến', 'Phố Mã Mây', 'Phố Đào Duy Từ', 'Phố Hàng Buồm', 'Phố Hàng Giầy'].includes(n) },
  hoa_tet: { on: (d, h, m, tet) => (tet === null ? m >= 0.6 && m < 1.05 : tet >= 1 && tet <= 15) && h >= 8 && h < 22, close: (n) => n === 'Phố Hàng Lược' },
  long_bien: { on: (d, h) => h >= 23 || h < 5.5, open: true, close: (n, r) => r.veh && !r.elev && !r.bridge && r.kind >= K.residential && Math.hypot((r.bb[0] + r.bb[2]) / 2 + 260, (r.bb[1] + r.bb[3]) / 2 + 1515) <= 105 }, // lối trong chợ: xe qua đường tránh ra, không rào, vẫn dắt xe vào được
  xe_hoa: { on: (d, h) => h >= 5 && h < 11 },
  mua_roi: { on: (d, h) => h >= 14.5 && h < 20.2 }, // khách xếp hàng trước Nhà hát Múa rối nước, khung giờ ước lượng theo các suất chiều và tối
};
// màu hoa theo tháng: [đỏ, lục, lam]; loa kèn tháng Tư, sen tháng Sáu, cúc hoạ mi tháng Mười một
const FLOWERS = [[[0.7, 0.05, 0.08], [0.75, 0.3, 0.4]], [[0.7, 0.05, 0.08], [0.8, 0.5, 0.1]], [[0.75, 0.3, 0.4], [0.55, 0.3, 0.6]], [[0.86, 0.86, 0.78]], [[0.8, 0.3, 0.45], [0.86, 0.86, 0.78]], [[0.8, 0.22, 0.4]], [[0.8, 0.22, 0.4], [0.8, 0.6, 0.1]], [[0.8, 0.55, 0.08], [0.75, 0.3, 0.4]], [[0.8, 0.55, 0.08], [0.55, 0.3, 0.6]], [[0.75, 0.3, 0.4], [0.8, 0.55, 0.08]], [[0.9, 0.9, 0.86]], [[0.7, 0.05, 0.08], [0.9, 0.9, 0.86]]];
// Ba nhóm hàng của chợ đêm theo đoạn phố: [quần áo, túi giày, ô mai ăn vặt]. Nghề của phố ban ngày gợi ra nhóm hàng ban đêm, là lựa chọn mỹ thuật chứ không phải sơ đồ sạp thật.
export const SAP = new Set(['stall', 'sapTui', 'sapAn']), DOAN = { 'Phố Hàng Đào': [0.72, 0.2, 0.08], 'Phố Hàng Ngang': [0.3, 0.55, 0.15], 'Phố Hàng Đường': [0.14, 0.14, 0.72], 'Phố Đồng Xuân': [0.36, 0.3, 0.34] };
const CANOPY = [[0.55, 0.05, 0.05], [0.05, 0.16, 0.42], [0.05, 0.28, 0.16], [0.55, 0.36, 0.04]];

export class Hours {
  constructor(scene, world, nav, mats, quality, { season, traffic, crowd, statue, roi }) {
    this.world = world; this.nav = nav; this.season = season; this.traffic = traffic; this.crowd = crowd; this.R = quality.name === 'high' ? 130 : quality.name === 'medium' ? 95 : 60;
    this.on = {}; this.items = []; this.coMat = null; this.kiem = 0; this.dem = { hoan: 0, ra: 0 }; // coMat: hàm trả về những thứ đang chiếm chỗ (main.js đặt); dem: số món phải đợi chỗ, số món được bày sau khi đợi
     this.lamps = new Float32Array(0); this.last = { x: 1e9, z: 1e9 }; this.t = 0; this.onChange = null; this.onLamps = null; this.first = true; this.glow = 1;
    this.nSap = Math.ceil(68 * (this.R / 130)) + 4; const cap = { fence: 90, sign: 24, stall: 60, sapTui: 60, sapAn: 60, phuBat: 60, flowerbike: 12, peach: 70, kumquat: 70, balloons: 8, busker: 5, tohe: 5, chalk: 6, crates: 70 }, mat = mats.makeProp({ instanced: true }); this.mesh = {};
    for (const k in FESTIVAL) { const g = new G(); FESTIVAL[k](g); const n = SAP.has(k) || k === 'phuBat' ? this.nSap : Math.ceil(cap[k] * (this.R / 130) + 4), geo = propGeometry(g.pack()); for (const a of ['aTint', 'aTint2']) geo.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3)); const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = quality.shadow > 0 && k !== 'phuBat'; m.receiveShadow = true; m.name = 'gio:' + k; scene.add(m); this.mesh[k] = m; }
    this.roads = {}; for (const k in PLAN) { const f = PLAN[k].close; this.roads[k] = f ? world.roads.filter((r) => !r.skip && (r.name >= 0 || PLAN[k].open) && f(r.name >= 0 ? world.names[r.name] : '', r)) : []; }
    this.plan = { ho: this.lakeside(statue), cho_dem: this.market(), hoa_tet: this.tet(), long_bien: this.wholesale(), xe_hoa: this.flowers(), ta_hien: [], mua_roi: roi ? [this.queue(roi)] : [] };
  }
  // điểm cách đầu con đường s mét, lệch ngang lat (dương: bên phải); hướng dọc đường
  pt(r, s, lat) { let i = 0; while (i < r.cum.length - 2 && r.cum[i + 1] < s) i++; const L = r.cum[i + 1] - r.cum[i] || 1, t = clamp((s - r.cum[i]) / L, 0, 1), p = r.p, dx = (p[i * 2 + 2] - p[i * 2]) / L, dz = (p[i * 2 + 3] - p[i * 2 + 1]) / L; return { x: p[i * 2] + dx * t * L - dz * lat, z: p[i * 2 + 1] + dz * t * L + dx * lat, dx, dz }; }
  named(list) { return this.world.roads.filter((r) => r.name >= 0 && !r.skip && r.veh && !r.elev && list.includes(this.world.names[r.name])); }
  // cast: người đứng, ngồi cùng món đồ, toạ độ riêng của món đồ [x, z, hướng, dáng, vai, nét riêng]
  item(k, x, z, yaw, o = {}) { return { k, x, z, yaw, id: `${k}:${x.toFixed(1)},${z.toFixed(1)}`, tint: null, cast: null, lamp: null, col: 0, ...o }; }

  lakeside(statue) { // mấy đám vui quanh hồ, cách nhau chừng năm chục mét, bày giữa lòng đường đã cấm xe
    const out = [], KID = { kid: true, scale: 0.7, hat: false, grey: 0, belly: 0 };
    for (const r of this.roads.ho) { if (!r.veh || r.w < 6.5 || r.len < 24) continue; for (let s = 12; s < r.len - 12; s += 8) { const p = this.pt(r, s, 0); if (out.some((o) => (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < 2700)) continue;
      const h = hash(Math.round(p.x * 3), Math.round(p.z)), away = statue ? Math.hypot(p.x - statue.x, p.z - statue.z) > 75 : true; let k = h < 0.24 ? 'busker' : h < 0.46 ? 'tohe' : h < 0.72 ? 'chalk' : 'balloons'; if (k === 'busker' && !away) k = 'balloons';
      const yaw = Math.atan2(p.dx, p.dz) + (h * 10 % 1 < 0.5 ? 0 : Math.PI), cast = [];
      if (k === 'busker') { cast.push([0, 0.1, 0, 'talk', 0, { kid: false, old: false, scale: 0.95 }]); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36, q = hash(i + r.i, 5); cast.push([Math.sin(a) * (3.4 + q * 0.7), Math.cos(a) * (3.4 + q * 0.7), a + Math.PI, q < 0.3 ? 'phone' : 'stand', 0, i % 4 === 3 ? KID : null]); } }
      else if (k === 'tohe') { cast.push([0, -0.62, 0, 'sitwork', 2, { fem: 0, hair: false }], [-0.45, 0.95, Math.PI - 0.4, 'stand', 0, KID], [0.4, 1.0, Math.PI + 0.35, 'stand', 0, KID], [0.05, 1.75, Math.PI, 'phone', 0, null]); }
      else if (k === 'chalk') cast.push([-0.55, 0.85, Math.PI, 'sit', 0, { ...KID, scale: 0.78 }], [0.5, 0.85, Math.PI, 'sit', 0, { ...KID, scale: 0.76 }], [-0.4, -0.85, 0, 'sit', 0, { ...KID, scale: 0.77 }], [0.65, -0.85, 0, 'sit', 0, { ...KID, scale: 0.79 }], [1.8, 0.5, -1.7, 'lean', 0, null]);
      else cast.push([0.05, -0.12, 0, 'talk', 0, { kid: false, hat: true }], [0.75, 0.95, -2.5, 'stand', 0, KID]);
      out.push(this.item(k, p.x, p.z, yaw, { r, cast, col: k === 'chalk' ? 0 : 0.5, lamp: k === 'busker' || k === 'tohe' ? [7, 2] : null })); } }
    return out;
  }
  market() { // chợ đêm: một dãy sạp giữa đường, sạp quay trái, sạp quay phải
    const out = []; let n = 0; for (const r of this.roads.cho_dem) for (let s = 6; s < r.len - 5; s += 3.6) { const side = n++ & 1 ? 1 : -1, p = this.pt(r, s, side * 0.35), h = hash(n, 41), yaw = Math.atan2(-p.dz * side, p.dx * side), cast = [[(h - 0.5) * 0.9, -0.95, 0, h < 0.5 ? 'talk' : 'stand', 3, null]];
      if (h > 0.35) cast.push([(hash(n, 42) - 0.5) * 1.3, 1.25, Math.PI, h > 0.7 ? 'phone' : 'stand', 0, null]); const D = DOAN[this.world.names[r.name]], u = hash(n, 43), k = u < D[0] ? 'stall' : u < D[0] + D[1] ? 'sapTui' : 'sapAn', sg = 0.35 + 0.75 * hash(n, 44); /* mỗi quầy một độ sáng: có quầy một dây đèn yếu, có quầy đèn trắng sáng choang */ out.push(this.item(k, p.x, p.z, yaw, { r, tint: CANOPY[(h * 4) | 0], sang: sg, cast, col: 1.05, colz: 0.6, lamp: n % 2 ? [4.6 + 2.6 * sg, sg > 0.85 ? 4 : 3] : null })); }
    return out;
  }
  tet() { // chợ hoa Hàng Lược: đào một bên, quất một bên
    const out = []; let n = 0; for (const r of this.roads.hoa_tet) for (let s = 5; s < r.len - 4; s += 1.9) for (const side of [-1, 1]) { n++; const h = hash(n, 51), p = this.pt(r, s, side * (r.w / 2 - 0.75 - h * 0.35)); const yaw = Math.atan2(-p.dz * -side, p.dx * -side);
      out.push(this.item((Math.floor(s / 14) + (side > 0 ? 1 : 0)) & 1 ? 'kumquat' : 'peach', p.x, p.z, h * 6.28, { tint: h < 0.75 ? [0.78, 0.13, 0.22] : [0.85, 0.42, 0.5], size: 0.85 + h * 0.4, col: 0.24, cast: n % 7 === 3 ? [[0.75, 0, null, h < 0.5 ? 'talk' : 'stand', 3, null, yaw]] : null, lamp: n % 9 === 0 ? [7, 2] : null })); }
    return out;
  }
  wholesale() { // chợ đầu mối Long Biên: sọt quả dọc các lối trong chợ
    const out = []; let n = 0; for (const r of this.roads.long_bien) {
      for (let s = 4; s < r.len - 4; s += 3.4) { n++; const h = hash(n, 61), side = h < 0.5 ? 1 : -1; if (hash(n, 62) < 0.3) continue; const p = this.pt(r, s, side * (r.w / 2 + 0.3)); out.push(this.item('crates', p.x, p.z, Math.atan2(-p.dz * -side, p.dx * -side) + (h - 0.5) * 0.4, { free: true, col: 0.7, cast: h > 0.25 && h < 0.75 ? [[(h - 0.5) * 2, 1.0, Math.PI, 'work', h < 0.5 ? 3 : 0, { kid: false }]] : null, lamp: n % 4 === 0 ? [8, 1] : null })); } }
    return out;
  }
  flowers() { // xe đạp hoa đỗ sát vỉa hè buổi sớm
    const out = []; for (const r of this.named(FLOWER_ST)) { if (r.len < 20) continue; const p = this.pt(r, r.len * 0.5, r.w / 2 + 0.45); if (out.some((o) => (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < 14000)) continue; const h = hash(r.i, 71); out.push(this.item('flowerbike', p.x, p.z, Math.atan2(p.dx, p.dz) - Math.PI / 2, { free: true, flower: h, col: 0.35, cast: [[-0.55, 0.95, 0.3, h < 0.5 ? 'stand' : 'work', 1, { hat: true }]] })); }
    return out;
  }
  // hàng khách nép theo chân vòng cung kính, đầu hàng dừng bên phải cửa: cửa, lối vào và phần sân rộng ngoài kia đều để trống. Không có món đồ nào, chỉ có người,
  // và người lấy trong hạn mức sẵn có của phố.
  queue(s) {
    const P = [[-3.1, 9.5], [-1.0, 10.9], [1.6, 12.1], [4.2, 12.7]], cast = []; let i = 0, a = 0; for (let k = 0; k < 7; k++) { let d = k * 0.95 + (hash(k, 91) - 0.5) * 0.2 - a, L; while (i < 2 && d > (L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]))) { d -= L; a += L; i++; } const A = P[i], B = P[i + 1]; L = Math.hypot(B[0] - A[0], B[1] - A[1]); d = Math.max(0, d);
      cast.push([A[0] + ((B[0] - A[0]) * d) / L, A[1] + ((B[1] - A[1]) * d) / L + (hash(k, 92) - 0.5) * 0.25, Math.atan2(A[0] - B[0], A[1] - B[1]) + (hash(k, 93) - 0.5) * 0.7, k === 2 || k === 5 ? 'phone' : k === 3 ? 'talk' : 'stand', 0, k === 4 ? { kid: true, scale: 0.7, hat: false, grey: 0, belly: 0 } : null]); }
    return this.item('xep_hang', s.x, s.z, s.yaw, { cast });
  }
  fences() { // rào ở mọi chỗ phố đóng gặp phố mở, chừa lối giữa cho người đi bộ
    const out = [], T = this.traffic; for (const e of T.edges) { if (!e.r.closed || e.r.free) continue; for (const end of [0, 1]) { const node = T.nodes.get(end ? e.n1 : e.n0) || []; const wide = node.reduce((m, q) => (q.r.closed ? m : Math.max(m, q.w)), 0); if (!wide) continue;
      // lùi vào khỏi lòng phố đang mở (phố cắt chéo thì lùi thêm); hết phố mà vẫn vướng thì thôi, khỏi rào
      const hw = e.w / 2 + 0.6, clear = (s) => [-hw, 0, hw].every((l) => { const q = this.pt(e.r, s, l), h = this.nav.nearestRoad(q.x, q.z, 14, (r) => r.veh && !r.closed && !r.elev && !r.bridge); return !h || h.d > h.r.w / 2 + 0.4; });
      let d = Math.max(3.6, wide / 2 + 1.2); while (d < e.len * 0.8 && !clear(end ? e.len - d : d)) d += 0.8; if (d >= e.len * 0.8) continue; const s = end ? e.len - d : d, c = this.pt(e.r, s, 0); if (out.some((o) => o.k === 'sign' && Math.hypot(o.x - c.x, o.z - c.z) < 5)) continue;
      const yaw = Math.atan2(c.dx, c.dz), half = Math.max(1, Math.floor((e.w - 1.5) / 4.3)); for (const side of [-1, 1]) for (let i = 0; i < half; i++) { const q = this.pt(e.r, s, side * (0.75 + 1.05 + i * 2.16)); out.push(this.item('fence', q.x, q.z, yaw, { r: e.r, col: 1.05, colz: 0.05 })); } const q = this.pt(e.r, s, e.w / 2 + 0.5); out.push(this.item('sign', q.x, q.z, yaw + (end ? 0 : Math.PI), { r: e.r })); } }
    return out;
  }

  at(k, h = this.season.sky.hours) { return PLAN[k].on(this.season.dow, h, this.season.month, this.season.tet); }
  // đang ở trong phố cấm xe?
  walkOnly(x, z) { if (!this.closed) return false; const h = this.nav.nearestRoad(x, z, 9, (r) => r.veh && r.kind <= K.residential); return !!h && !!h.r.closed && !h.r.free && h.d < h.r.w / 2 + 1.5; }

  refreshPlan() {
    let changed = false; const said = []; for (const k in PLAN) { const v = this.at(k); if (v !== !!this.on[k]) { changed = true; this.on[k] = v; said.push([k, v]); } }
    if (!changed && !this.first) return; this.first = false;
    for (const k in PLAN) for (const r of this.roads[k]) r.closed = r.free = false; this.closed = 0; for (const k in PLAN) if (this.on[k]) for (const r of this.roads[k]) { r.closed = true; r.free = !!PLAN[k].open; this.closed++; } for (const r of this.roads.cho_dem) r.sap = this.on.cho_dem; this.traffic.trap();
    const cu = new Set(this.items.filter((o) => !o.doi).map((o) => o.id)); this.items = this.fences(); for (const k in PLAN) if (this.on[k]) this.items.push(...this.plan[k]);
    // món mới bày mà chỗ ấy đang có người, xe, khách: để đó, đợi trống mới dựng (xemCho). Món đã đứng sẵn từ trước thì giữ nguyên.
    this.kiem = 0; const V = this.vat(); for (const o of this.items) { o.doi = !cu.has(o.id) && this.ban(o, V); if (o.doi) this.dem.hoan++; }
    this.solid(); this.last.x = 1e9; this.traffic.nearT = 0; this.crowd.nearT = 0;
    this.crowd.cast = this.cast(); this.crowd.folkT = 0; for (const [k, v] of said) if (this.onChange) this.onChange(k, v);
  }
  // Ai, cái gì đang chiếm chỗ: { nguoi: [x, z, r], xe: [x, z, r], duong: các con đường còn xe đang chạy ra }
  vat() {
    const V = { cho: [], duong: new Set() }, T = this.traffic, C = this.coMat; if (C) V.cho.push(...C()); for (const a of this.crowd.people) V.cho.push([a.x, a.z, 0.3]);
    for (const a of T.agents || []) { V.cho.push([a.x, a.z, a.type === 5 ? 4.6 : a.type >= 3 ? 2.6 : 1.1]); const r = a.route && T.net && T.net.R[a.route[a.i] >> 1]; if (r && r.closed && !(a.stuck > 20)) V.duong.add(r); } return V;
  }
  // chỗ của món o còn bận không. Xe đang tìm lối ra khỏi phố vừa đóng thì cả đoạn phố ấy chờ xe ra hết, quá một phút rưỡi thì chỉ xét đúng chỗ
  ban(o, V) {
    if (o.free || !(o.col || o.k === 'sign')) return false; if (o.r && this.kiem < 90 && V.duong.has(o.r)) return true; const c = Math.cos(o.yaw), s = Math.sin(o.yaw), a = o.col || 0.35, b = o.colz ?? a;
    for (const [x, z, m] of V.cho) { const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > 40) continue; if (Math.abs(dx * c - dz * s) < a + m && Math.abs(dx * s + dz * c) < b + m) return true; } return false;
  }
  xemCho() { // mỗi giây một lần, chỉ khi còn món đang đợi
    if (!this.items.some((o) => o.doi)) return; this.kiem++; const V = this.vat(); let n = 0; for (const o of this.items) if (o.doi && !this.ban(o, V)) { o.doi = false; n++; } if (!n) return; this.dem.ra += n; this.solid(); this.last.x = 1e9; this.crowd.cast = this.cast(); this.crowd.folkT = 0;
  }
  away(o) { return (this.wet || this.khuya) && (o.k === 'busker' || o.k === 'tohe' || o.k === 'chalk' || o.k === 'balloons'); } // mưa thì mấy đám vui thu dọn, sạp có bạt vẫn đứng
  solid() { // tường chắn và đèn của những món đang bày
    const L = [], W = []; for (const o of this.items) { const ve = this.away(o); o.ve = ve && this.khuya; if (ve || o.doi) continue; const c = Math.cos(o.yaw), s = Math.sin(o.yaw); if (o.lamp) L.push(o.x, 2.2, o.z, o.lamp[0], o.lamp[1], 0);
      if (o.col && !o.free) { const a = o.col, b = o.colz ?? o.col, q = (u, v) => [o.x + u * c + v * s, o.z - u * s + v * c], P = [q(-a, -b), q(a, -b), q(a, b), q(-a, b)]; for (let i = 0; i < 4; i++) if (o.k !== 'fence' || i === 0) W.push(...P[i], ...P[(i + 1) % 4], 1.05); } }
    this.nav.removeChunk('gio'); if (W.length) this.nav.addChunk('gio', new Float32Array(W), new Float32Array(0));
    this.lamps = new Float32Array(L); if (this.onLamps) this.onLamps();
  }
  cast() {
    const out = []; for (const o of this.items) { if (!o.cast || o.doi) continue; const c = Math.cos(o.yaw), s = Math.sin(o.yaw); o.cast.forEach(([x, z, a, clip, role, look, abs], i) => out.push({ id: `${o.id}#${i}`, x: o.x + x * c + z * s, z: o.z - x * s + z * c, yaw: abs ?? o.yaw + a, clip, role, look, stall: SAP.has(o.k) ? 'stall' : o.k, of: o })); }
    return out;
  }

  update(dt, px, pz) {
    const sky = this.season.sky, h = sky.hours, d = this.season.dow; this.t -= dt; if (this.t <= 0) { this.t = 1; this.refreshPlan(); this.xemCho(); }
    // đèn trang trí quanh hồ: 22 giờ ngày thường, 23 giờ tối thứ Bảy, Chủ nhật theo quy định chung về đèn trang trí của thành phố (Chỉ thị 06/CT-UBND, 17/4/2026); văn bản không nêu riêng Tháp Rùa
    const off = d >= 5 ? 23 : 22, want = h > 12 && h < off ? 1 : 0; this.glow += (want - this.glow) * Math.min(1, dt * 1.4); if (this.snap) { this.glow = want; this.snap = false; } skyU.uLake.value = this.glow;
    const wet = this.crowd.rain > 0.2, khuya = h < 7.5 || h > 23.4; if (wet !== this.wet || khuya !== this.khuya) { this.wet = wet; this.khuya = khuya; this.crowd.folkT = 0; /* gần nửa đêm hàng rào còn đó nhưng người hát rong, bác nặn tò he đã dọn về */ this.solid(); this.last.x = 1e9; }
    if (Math.hypot(px - this.last.x, pz - this.last.z) > 9) { this.last.x = px; this.last.z = pz; this.fill(px, pz); }
  }
  fill(px, pz) {
    const n = {}, R2 = this.R * this.R, m4 = this._m || (this._m = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Quaternion()), up = this._u || (this._u = new THREE.Vector3(0, 1, 0)), P = this._p || (this._p = new THREE.Vector3()), S = this._s || (this._s = new THREE.Vector3()), F = FLOWERS[Math.floor(this.season.month) % 12]; for (const k in this.mesh) n[k] = 0;
    const near = this.items.filter((o) => this.mesh[o.k] && !this.away(o) && !o.doi && (o.dd = (o.x - px) ** 2 + (o.z - pz) ** 2) < R2).sort((a, b) => a.dd - b.dd);
    let sap = 0; this.ve = new Set(); for (const o of near) { const m = this.mesh[o.k], i = n[o.k]; if (i >= m.instanceMatrix.count || (SAP.has(o.k) && sap >= this.nSap)) continue; if (o.free) { const pt = { x: o.x, z: o.z }; o.hid = !!(this.nav.collide(pt, 0.45) || this.nav.isWater(o.x, o.z)); if (o.hid) continue; }
      n[o.k]++; P.set(o.x, o.y ?? (o.y = this.nav.groundY(o.x, o.z)), o.z); q.setFromAxisAngle(up, o.yaw); S.setScalar(o.size || 1); m4.compose(P, q, S).toArray(m.instanceMatrix.array, i * 16);
      const t = o.flower !== undefined ? F[Math.floor(o.flower * F.length)] : o.tint; if (t) { const a = m.geometry.attributes.aTint.array; a[i * 3] = t[0]; a[i * 3 + 1] = t[1]; a[i * 3 + 2] = t[2]; } this.ve.add(o.id);
      if (SAP.has(o.k)) { sap++; const g = o.sang, a = m.geometry.attributes.aTint2.array; a[i * 3] = g; a[i * 3 + 1] = g * (g > 0.85 ? 1 : 0.86); a[i * 3 + 2] = g * (g > 0.85 ? 1.1 : 0.62); if (this.wet) { const w = this.mesh.phuBat, j = n.phuBat++; m4.toArray(w.instanceMatrix.array, j * 16); } } }
    for (const k in this.mesh) { const m = this.mesh[k]; m.count = n[k]; m.visible = n[k] > 0; if (n[k]) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aTint.needsUpdate = m.geometry.attributes.aTint2.needsUpdate = true; } }
  }
}
