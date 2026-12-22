// Soi chữ với sự thật: câu nói có đúng với đồng hồ, thực đơn, mùa và tuổi người nói trong game thật không. talk_check tự đặt trời nắng, trời tạnh vào đồng hồ giả nên không thấy được đồng hồ thật thiếu gì.
// Hàm thuần, chạy Node, dưới hai giây: node tools/chu_check.mjs. Bài này đang ĐỎ ở những chỗ game chưa đạt, đừng nới điều kiện, sửa game.
import fs from 'node:fs';
globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.location = { search: '' };
const { Clock } = await import('../src/sim/clock.js'), { Sim } = await import('../src/sim/sim.js').catch(() => ({})), { troi } = await import('../src/sim/chat.js'), A = await import('../src/sim/address.js'), SL = await import('../src/sim/shop-lines.js'), { GOODS, menu } = await import('../src/sim/shop-goods.js'), { MON } = await import('../src/sim/names.js'), K = await import('../src/actors/bike-khach.js'), { hash } = await import('../src/core/util.js');
let bad = 0; const ok = (c, m, x) => { console.log(`${c ? '✓' : '✗'} ${m}${c || x === undefined ? '' : ` ${JSON.stringify(x)}`}`); if (!c) bad++; };

// 1. đồng hồ thật, trời quang, trưa tháng Mười: người phố phải biết là đang nắng
if (Sim) { const c = new Clock(), g = { sky: { hours: 11.5, speed: 1 / 360, night: 0 }, season: { day: 3, dow: 0, month: 9.55, cold: 0, nom: 0 }, weather: { v: { rain: 0, wind: 0.2, over: 0.06 } } }; Sim.prototype.tick.call({ g, clock: c }, 0.05); const w = troi(c); ok(w.includes('nang') && !w.includes('may'), 'trời quang giữa trưa thì câu về trời là câu nắng', { nang: c.nang, wx: w }); } else ok(false, 'nạp được sim.js trong Node');

// 2. chủ quán: một người không được có hai cách xưng với Minh (bấm E và mở thực đơn), từ 28 tuổi trở lên
{ const L = []; for (let age = 28; age <= 85; age++) for (const fem of [0, 1]) { const a = A.xung({ age, sex: fem ? 'nu' : 'nam', org: 'hn' }, A.MINH, { fam: 2 }), s = SL.xung({ age, fem }); if (a.me !== s.b || a.you !== s.c) L.push(`${age}${fem ? 'nữ' : 'nam'}: ${a.me}/${a.you} ≠ ${s.b}/${s.c}`); } ok(!L.length, `xưng hô ở quán khớp với lúc trò chuyện (${L.length} tuổi lệch)`, L.filter((_, i) => i % 9 === 0)); }

// 3. hàng ăn chỉ nhắc món mình bán
{ let n = 0, l = 0; for (let i = 0; i < 4000; i++) for (const h of [7, 12, 19]) { const m = MON.bat[(hash(i * 7919 + 13, 77) * MON.bat.length) | 0][0]; n++; if (!menu('an', i * 104729, h).some((k) => GOODS[k].n[0].includes(m))) l++; } ok(l / n < 0.01, `món trong lời hàng ăn có trong thực đơn (${((l / n) * 100).toFixed(0)}% lệch)`); }
ok(MON.qua.every((q) => Array.isArray(q[2])), 'hoa quả hàng rong có ghi tháng bán', MON.qua.filter((q) => !q[2]).map((q) => q[0]));

// 4. khách ngồi sau: ghép xong không có chữ thường đầu câu, không hở biến
{ const L = new Set(); for (const k in K.CAU) for (const l of K.CAU[k]) K.XUNG.forEach((_, i) => { const v = K.noi(l, i)[0]; if (/[.!?] \p{Ll}/u.test(v) || /[{}]|undefined/.test(v)) L.add(v); }); ok(!L.size, `câu của khách ngồi sau viết hoa đúng (${L.size} câu hỏng)`, [...L].slice(0, 2)); }

// 5. tiếng vùng khác lọt vào lời người Hà Nội (câu có nhãn org riêng trong lines.json thì được)
{ const NAM = /(?<!\p{L})(thối (nhầm|thiếu|thừa|tiền)|mập|hột vịt|chén cơm)(?!\p{L})/iu, L = []; const di = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${f.name}`; if (f.isDirectory()) di(p); else if (f.name.endsWith('.js')) fs.readFileSync(p, 'utf8').split('\n').forEach((s, i) => { if (NAM.test(s.replace(/(^|[^:])\/\/.*$/, '$1'))) L.push(`${p.replace(/^.*src\//, '')}:${i + 1}`); }); } }; di(new URL('../src', import.meta.url).pathname); ok(!L.length, `không có tiếng Nam trong lời người Bắc`, L); }
console.log(bad ? `còn ${bad} chỗ chữ chưa khớp phố` : 'chữ khớp phố'); process.exit(bad ? 1 : 0);
