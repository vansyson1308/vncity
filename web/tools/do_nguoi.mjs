// Khung đủ người và xe dao động bao nhiêu chỉ vì lúc chụp: đứng yên một góc, lấy nhiều thời điểm cách nhau vài giây game, hai bản như nhau.
//   node tools/do_nguoi.mjs --dist=<cũ>,<mới> [--q=high] [--goc=kem,hang_ngang] [--lan=14] [--cach=6] [--thaotuong=x,z,r] [--ghi=tệp.json]
//   --thaotuong: đối chứng, gỡ mọi đoạn tường cách (x, z) dưới r mét ở cả hai bản rồi mới đo
// Một ảnh lẻ không so được hai bản khi có người qua lại; so trung vị và khoảng dao động ở đây.
import fs from 'node:fs';
import { openGame } from './ride_lib.mjs';
import { banDung } from './ban_dung.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split(/=(.*)/s))), ban = opt.dist.split(','), goc = (opt.goc || 'kem,hang_ngang').split(','), N = Number(opt.lan || 14), C = Number(opt.cach || 6), R = {};
const { GOC } = await import('./ho_guom_check.mjs');
await Promise.all(goc.flatMap((k) => ban.map(async (b, j) => {
  process.env.DIST = b; const { page, close } = await openGame(`q=${opt.q || 'high'}&${/wx=/.test(GOC[k]) ? '' : 'wx=clear&'}${GOC[k]}`, { w: 1280, h: 720 }); try {
    (R[k] ??= [])[j] = await page.evaluate(([N, C, tt]) => { const g = window.__game; if (tt) for (const c of g.nav.chunks.values()) for (let k = 0; k < c.segs.length; k += 5) if (Math.hypot((c.segs[k] + c.segs[k + 2]) / 2 - tt[0], (c.segs[k + 1] + c.segs[k + 3]) / 2 - tt[1]) < tt[2]) for (let j = 0; j < 4; j++) c.segs[k + j] = 1e6 + j; const i = g.R.r.info, L = []; for (let n = 0; n < N; n++) { window.__step(n ? C * 30 : 10, 1 / 30); let m = [0, 0]; for (let f = 0; f < 4; f++) { g.R.render(16, g.sky.exposure * (g.G.eye || 1), g.sky.night); if (i.render.triangles > m[1]) m = [i.render.calls, i.render.triangles]; } L.push([...m, +g.camera.position.distanceTo({ x: g.player.pos.x, y: g.player.y + 1.5, z: g.player.pos.z }).toFixed(1)]); } return L; }, [N, C, opt.thaotuong && opt.thaotuong.split(',').map(Number)]);
  } finally { await close(); }
})));
const tv = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length >> 1; return s.length % 2 ? s[n] : (s[n - 1] + s[n]) / 2; };
for (const k of goc) R[k].forEach((L, j) => { const t = L.map((q) => q[1]); console.log(k.padEnd(12), j ? 'mới' : 'cũ ', `tam giác trung vị ${tv(t)} · thấp ${Math.min(...t)} · cao ${Math.max(...t)} · lệnh trung vị ${tv(L.map((q) => q[0]))} · máy lùi ${tv(L.map((q) => q[2]))} m`); });
if (opt.ghi) fs.writeFileSync(opt.ghi, JSON.stringify({ q: opt.q || 'high', cach_giay: C, ban: ban.map((b) => banDung(b).bam), goc: R }, null, 1));
