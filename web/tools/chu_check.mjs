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

// 3. hàng ăn chỉ nhắc món mình bán: hỏi đúng hàm Chat.mon mà người phố dùng, đưa cho nó thực đơn thật của từng quán. Lệch một lần cũng là hỏng
{ const { Chat } = await import('../src/sim/chat.js'), clock = new Clock(); let T = null, n = 0, l = 0, co = 0; const chat = new Chat({ clock, mem: null, life: null, thucDon: () => T }), P = { id: 's:1:1', job: 'hang_an' };
  for (let i = 0; i < 4000; i++) for (const h of [7, 12, 15, 19]) for (const ret of [false, true]) { T = menu('an', i * 104729, h, ret); const m = chat.mon(P, {}); n++; if (m) co++; if (m && !T.some((k) => GOODS[k].n[0] === m.vi && GOODS[k].n[1] === m.en && GOODS[k].an && !GOODS[k].kho.startsWith('da'))) l++; }
  T = null; ok(l === 0 && co === n && chat.mon(P, {}) === null && ['hang_cafe', 'hang_bia', 'hang_nuoc'].every((job) => chat.mon({ ...P, job }, {}) === null), `món trong lời hàng ăn có trong thực đơn (${l}/${n} lệch, ${co} lần có món), không có thực đơn thì không nhắc món`);
  const L = []; for (let th = 0; th < 12; th++) for (let i = 0; i < 300; i++) { clock.month = th + 0.5; const m = chat.mon({ id: `v:${i}`, job: 'hang_rong' }, {}), q = MON.qua.find((x) => x[0] === m.vi), [a, b] = q[2], t = th + 1; if (!(a <= b ? t >= a && t <= b : t >= a || t <= b)) L.push(`${q[0]} tháng ${t}`); } ok(!L.length, 'hàng rong bán quả đúng mùa', L.slice(0, 5)); }
ok(MON.qua.every((q) => Array.isArray(q[2])), 'hoa quả hàng rong có ghi tháng bán', MON.qua.filter((q) => !q[2]).map((q) => q[0]));

// 4. khách ngồi sau: ghép xong không có chữ thường đầu câu, không hở biến
{ const L = new Set(); for (const k in K.CAU) for (const l of K.CAU[k]) K.XUNG.forEach((_, i) => { const v = K.noi(l, i)[0]; if (/[.!?] \p{Ll}/u.test(v) || /[{}]|undefined/.test(v)) L.add(v); }); ok(!L.size, `câu của khách ngồi sau viết hoa đúng (${L.size} câu hỏng)`, [...L].slice(0, 2)); }

// 5. tiếng vùng khác lọt vào lời người Hà Nội (câu có nhãn org riêng trong lines.json thì được)
{ const NAM = /(?<!\p{L})(thối (nhầm|thiếu|thừa|tiền)|mập|hột vịt|chén cơm)(?!\p{L})/iu, L = []; const di = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${f.name}`; if (f.isDirectory()) di(p); else if (f.name.endsWith('.js')) fs.readFileSync(p, 'utf8').split('\n').forEach((s, i) => { if (NAM.test(s.replace(/(^|[^:])\/\/.*$/, '$1'))) L.push(`${p.replace(/^.*src\//, '')}:${i + 1}`); }); } }; di(new URL('../src', import.meta.url).pathname); ok(!L.length, `không có tiếng Nam trong lời người Bắc`, L); }
// 6. nhãn trời: chạy đồng hồ thật qua mọi cảnh của engine/weather.js, mọi giờ, mọi mùa. Nhãn nào có câu dùng thì phải có lúc bật được, và không bật những nhãn cãi nhau
if (Sim) {
  const { STATES } = await import('../src/engine/weather.js'), { REPLIES } = await import('../src/sim/replies.js'), BANK = JSON.parse(fs.readFileSync(new URL('../src/sim/lines.json', import.meta.url), 'utf8')), can = new Set([...REPLIES.flatMap((o) => (o.if && o.if.wx) || []), ...BANK.flatMap((o) => (o[3] && o[3].wx) || [])]), thay = new Set(), cai = new Set();
  for (const s in STATES) for (let h = 0; h < 24; h += 0.5) for (const [month, cold, nom] of [[0.9, 0.9, 0], [2.5, 0.2, 0.8], [6, 0, 0], [9.55, 0, 0]]) for (const troi1 of [{ sap: null, wet: false, at: { tanh: -1e9 } }, { sap: {}, wet: false, at: { tanh: -1e9 } }, { sap: null, wet: false, at: { tanh: 0 } }]) {
    const c = new Clock(), v = STATES[s]; if (troi1.sap && s !== 'gather' && s !== 'cloudy') continue; Sim.prototype.tick.call({ g: { sky: { hours: h, speed: 1 / 360, night: 0 }, season: { day: 3, dow: 0, month, cold, nom }, weather: { v, to: s, puddle: v.rain > 0.9 ? 0.9 : 0 } }, clock: c, by: { troi: troi1 } }, 0.05); const w = troi(c), co = (k) => w.includes(k); for (const k of w) thay.add(k);
    if (co('may') && (co('nang') || co('mat') || v.over < 0.5)) cai.add(`${s} ${h}h: ${w}`); if (co('mat') && (co('nong') || co('ret') || co('nom') || co('mua'))) cai.add(`${s} ${h}h: ${w}`); if (co('mua') !== v.rain > 0.12 || (co('tanh') && v.rain > 0.05) || (co('sap') && !troi1.sap) || (co('suong') && s !== 'mist') || (co('nang') && (v.over >= 0.4 || h <= 6 || h >= 17.8))) cai.add(`${s} ${h}h: ${w}`); }
  const chet = [...can].filter((k) => !thay.has(k)); ok(!chet.length, `cả ${can.size} nhãn trời có câu dùng đều bật được từ đồng hồ thật`, chet); ok(!cai.size, 'nhãn trời không cãi nhau, không cãi trời', [...cai].slice(0, 4));
}
console.log(bad ? `còn ${bad} chỗ chữ chưa khớp phố` : 'chữ khớp phố'); process.exit(bad ? 1 : 0);
