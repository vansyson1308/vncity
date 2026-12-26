import { sites, nav, standable, world } from './reach_check.mjs'
import { pointInRing } from '../src/core/util.js'
import { siteSolids } from '../src/world/landmarks/sites.js'

let failures = 0
const expect = (ok, msg) => {
  if (!ok) failures++
  console.log(ok ? 'OK' : 'FAIL', msg)
}
const buildings = ['buu_dien', 'nha_hat_mua_roi', 'trang_tien_plaza']
for (const id of buildings) {
  const s = sites.find(v => v.id === id)
  if (!s || s.why || !s.poly?.length) throw Error('Mất đa giác ' + id)
  for (const ring of s.poly) {
    const a = siteSolids({ ...s, poly: [ring], solid: null }), poly = []
    for (let i = 0; i < a.length; i += 5) poly.push(a[i], a[i + 1])
    const xs = poly.filter((_, i) => i % 2 === 0), zs = poly.filter((_, i) => i % 2 === 1)
    let n = 0, accepted = 0
    for (let x = Math.ceil(Math.min(...xs)); x < Math.max(...xs); x++)
      for (let z = Math.ceil(Math.min(...zs)); z < Math.max(...zs); z++) {
        if (!pointInRing(x, z, poly)) continue
        n++
        if (standable(x, z)) accepted++
      }
    expect(n > 0 && accepted === 0, { id, edges: ring.length, inside: n, accepted })
  }
}
const r = world.roads.find(a => world.names[a.name] === 'Phố Đồng Xuân' &&
  a.p[1] > -975 && a.p.at(-1) < -1000)
if (!r || !r.veh || r.skip) throw Error('Không tìm thấy đoạn đường chuẩn')
for (const lat of [0, -2, 2]) {
  let total = 0, hits = 0, first = null
  for (let j = 0; j + 3 < r.p.length; j += 2) {
    const [a, b, c, d] = r.p.slice(j, j + 4), L = Math.hypot(c - a, d - b)
    for (let i = 0; i < L; i += 0.1) {
      const x = a + ((c - a) * i - (d - b) * lat) / L
      const z = b + ((d - b) * i + (c - a) * lat) / L
      standable(x, z) // nạp các ô kề
      const p = { x, z }
      total++
      if (nav.collide(p, 0.42, false, 0) && Math.hypot(p.x - x, p.z - z) > 0.01) {
        hits++
        first ??= [x, z]
      }
    }
  }
  expect(total >= 480 && hits === 0, { road: r.i, lat, total, hits, first })
}
if (failures) process.exitCode = 1
