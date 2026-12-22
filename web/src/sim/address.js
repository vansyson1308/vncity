// Xưng hô tiếng Việt, đủ để lập trình: hai người bất kỳ gặp nhau thì xưng gì, gọi gì, đệm chữ gì cuối câu. Hàm thuần, không phụ thuộc gì, chạy cả trong Node lẫn trình duyệt.
// Người: { age, sex: 'nam' | 'nu', org?: 'hn' | 'nd' | 'na' | 'sg' | 'tay', name?, job?, trait?: [], tu?: 'tớ' (tật xưng riêng, như ông Thắng), look?: tuổi trông bề ngoài }
// Cảnh: { fam: 0..3 (lạ, quen mặt, quen, thân), role?: 'ban' (đang bán cho người kia) | 'xeom' (đang chở người kia), mood?, haiGiong?: true }
// Nguyên lý: BẬC tính một lần từ phía người ít tuổi (người ít tuổi gọi người kia là gì), rồi suy ra cả hai chiều, nên hai bên không bao giờ lệch nhau
// trừ ba chỗ lệch có chủ ý, đánh dấu lech: người bán nâng khách, xe ôm nâng khách, người già lịch sự kiểu cũ gọi thanh niên lạ là "anh" xưng "tôi".
// Các mốc tuổi là quy ước của người viết (người Bắc nghe thuận tai), không phải số khảo sát: chưa tìm được nghiên cứu nào cho con số. Xem docs/living-world.

export const MINH = { age: 25, sex: 'nam', org: 'hn', job: 'xe_om', name: 'Minh' };
const tuoi = (p) => p.look ?? p.age; // xưng hô theo tuổi trông thấy, không theo giấy khai sinh
const an = (s) => (s === 'nu' ? 'chị' : 'anh'), chu = (s) => (s === 'nu' ? 'cô' : 'chú'), ong = (s) => (s === 'nu' ? 'bà' : 'ông');

// Bậc của người nhiều tuổi hơn, nhìn từ người ít tuổi: bang · anh · bacem (đã đứng tuổi, gọi "bác" xưng "em", kiểu gọi thay con) · chu · bac · ong · cu
export function bac(y, o) {
  const A = tuoi(y), B = tuoi(o), d = B - A, nu = o.sex === 'nu', nam = y.org === 'sg';
  if (d <= (A < 15 ? 1 : A >= 60 ? 11 : 2)) return 'bang'; // từ sáu mươi trở lên thì hơn kém chục tuổi cũng "tôi" với "ông", "bà"
  if (B >= 80 && d >= 20) return 'cu';
  if (A >= 33) return d <= (nam ? 17 : 11) ? 'anh' : d <= 24 ? (nam ? 'chu' : 'bacem') : 'bac';
  if (d <= (A <= 12 ? 11 : 15)) return 'anh';
  if ((B >= 65 && d >= 35) || (B >= 58 && d >= 48)) return 'ong';
  return d >= (nu ? 30 : 24) ? 'bac' : 'chu'; // "bác" cho người cỡ hơn tuổi bố mẹ mình; phụ nữ thì giữ "cô" lâu hơn, gọi già là mất lòng
}

// Trả về { me, you, rel, bac, lech }; rel nhìn từ người nói: 'duoi' (nói lên) · 'ngang' · 'tren' (nói xuống)
export function xung(a, b, c = {}) {
  const A = tuoi(a), B = tuoi(b), fam = c.fam ?? 0, tr = a.trait || [], ra = (me, you, rel, t, lech) => ({ me: a.tu && rel !== 'duoi' ? a.tu : me, you, rel, bac: t, lech: !!lech });
  if (a.org === 'tay') return ra('tôi', B < 15 ? 'em' : 'bạn', 'ngang', 'tay'); // khách học tiếng Việt qua sách: tôi, bạn, với tất cả mọi người
  if (b.org === 'tay') return B < 15 ? ra(A < 25 ? an(a.sex) : A < 60 ? chu(a.sex) : ong(a.sex), A < 25 ? 'em' : 'cháu', A < B ? 'ngang' : 'tren', 'tay') : A < 15 ? ra('cháu', B >= 60 ? ong(b.sex) : chu(b.sex), 'duoi', 'tay') : ra(c.role ? 'em' : 'tôi', B >= 65 ? ong(b.sex) : an(b.sex), c.role ? 'duoi' : 'ngang', 'tay', true);
  const treHon = A < B, t = treHon ? bac(a, b) : bac(b, a), y = treHon ? a : b, o = treHon ? b : a, chau = a.org === 'sg' ? 'con' : 'cháu', Y = tuoi(y);
  // lệch có chủ ý, chỉ với người lạ và người lớn cả
  if (fam === 0 && Y >= 18 && t !== 'bang') {
    if (!treHon && c.role && (c.role === 'ban' ? A - B <= 10 && A <= 48 : A - B <= 12) && B >= 20) return ra('em', an(b.sex), 'duoi', t, true); // nâng khách lên
    if (!treHon && A >= 60 && B < 45 && tr.includes('lich') && a.org === 'hn') return ra('tôi', an(b.sex), 'ngang', t, true); // cụ già Hà Nội nói với thanh niên lạ: "Anh làm ơn cho tôi hỏi"
  }
  // bực với người không thân: rút họ hàng ra khỏi câu, còn "tôi" với "anh", "chị"
  if (c.mood === 'buc' && fam <= 1 && Y >= 18 && (t === 'anh' || t === 'bang' || (!treHon && t !== 'cu'))) return ra('tôi', an(b.sex), 'ngang', t, true);
  if (t === 'bang') {
    if (A < 15) return ra('tớ', 'cậu', 'ngang', t);
    if (A < 33) return fam === 3 && a.sex === 'nam' && b.sex === 'nam' ? ra('tôi', 'ông', 'ngang', t) : fam >= 1 && a.org !== 'sg' && a.org !== 'na' ? ra('tớ', 'cậu', 'ngang', t) : ra('mình', 'bạn', 'ngang', t);
    if (A >= 78 && B >= 78) return ra('tôi', 'cụ', 'ngang', t);
    if (A >= 58 || fam === 3) return ra('tôi', ong(b.sex), 'ngang', t);
    return ra('tôi', fam === 2 && a.org !== 'sg' ? 'bác' : an(b.sex), 'ngang', t); // hai ông bà đứng tuổi, hàng xóm: "bác" với "tôi"
  }
  if (treHon) {
    const you = { anh: an(b.sex), bacem: 'bác', chu: chu(b.sex), bac: 'bác', ong: ong(b.sex), cu: 'cụ' }[t];
    return ra(t === 'anh' || t === 'bacem' ? 'em' : chau, you, 'duoi', t);
  }
  if (t === 'anh') return ra(an(a.sex), 'em', 'tren', t);
  if (t === 'bacem') return ra('tôi', chu(b.sex), 'tren', t); // người trên năm mươi gọi người ngoài ba mươi là "chú", "cô", xưng "tôi"
  if (t === 'cu' && B >= 45) return ra('tôi', an(b.sex), 'tren', t);
  return ra(t === 'chu' ? chu(a.sex) : t === 'bac' ? 'bác' : ong(a.sex), chau, 'tren', t);
}

// Nhắc tới người thứ ba khi nói với b: lấy bậc theo người ít tuổi hơn trong hai người đang nói ("Nụ ơi" thì không, "bà Nụ" thì có, dù người nói là ông Thắng). Bằng hoặc kém tuổi: "anh", "chị", "em", trẻ con thì "cháu"
export function nhac(a, b, x) {
  if (x.org === 'tay') return x.name;
  const y = tuoi(a) <= tuoi(b) ? a : b, X = tuoi(x), Y = tuoi(y); if (X < 13) return `${Y > 24 ? 'cháu' : 'em'} ${x.name}`;
  if (X <= Y && !(Y >= 58 && X >= 58)) return Y - X > 14 && X < 25 ? `cháu ${x.name}` : Y - X > 5 && X < 28 ? `em ${x.name}` : `${an(x.sex)} ${x.name}`;
  if (Y >= 58 && X >= 58) return `${X >= 80 && X - Y >= 20 ? 'cụ' : ong(x.sex)} ${x.name}`; const t = bac(y, x); return `${{ bang: an(x.sex), anh: an(x.sex), bacem: 'bác', chu: chu(x.sex), bac: 'bác', ong: ong(x.sex), cu: 'cụ' }[t]} ${x.name}`;
}

// Gọi với theo: lạ thì "anh gì ơi", người bán gọi khách thì thôi chữ "gì"; quen thì gọi tên nếu ngang hoặc dưới
export function goi(a, b, c = {}) {
  const p = xung(a, b, c), f = c.fam ?? 0; if (b.org === 'tay') return tuoi(b) < 15 ? `${hoa(p.you)} ơi` : 'Hello';
  if (f >= 2 && b.name) return p.rel === 'duoi' ? `${hoa(p.you)} ${b.name} ơi` : `${b.name} ơi`;
  return f === 0 && !c.role && p.rel !== 'duoi' && ['anh', 'chị', 'em', 'cô', 'chú'].includes(p.you) ? `${hoa(p.you)} gì ơi` : `${hoa(p.you)} ơi`;
}
// Chào mở đầu, theo bậc và độ quen. Người Hà Nội quen nhau hiếm khi chào bằng chữ "chào": hỏi một câu thay lời chào (xem act "chao" trong lines.json)
export function chao(a, b, c = {}) {
  const p = xung(a, b, c); if (p.bac === 'tay') return a.org === 'tay' ? 'Xin chào!' : 'Hello!';
  if (p.rel === 'duoi') return p.bac === 'anh' || p.bac === 'bacem' ? `Em chào ${p.you} ạ.` : `${hoa(p.me)} chào ${p.you} ạ.`;
  return `Chào ${p.you}.`;
}
// Ừ, vâng, dạ. Bắc: "vâng" với người trên; Nam: "dạ"; Nghệ ra Hà Nội vẫn giữ "dạ". Nói "ừ" với người trên là hỗn, nói "vâng" với trẻ con là đùa
export const u = (p, a = {}) => (p.rel === 'duoi' ? (a.org === 'sg' || a.org === 'na' ? 'Dạ' : 'Vâng') : p.rel === 'ngang' && (p.me === 'tôi' && p.you !== 'ông') ? (a.org === 'sg' ? 'Dạ' : 'Vâng') : 'Ừ');

// Từ đệm cuối câu theo việc đang làm: hoi (hỏi) · hoi_lai (hỏi lại cho chắc) · ru (rủ, dặn) · bao (cho biết) · moi (mời) · gat (gắt nhẹ) · treu (trêu) · nhat (rủ đồng tình)
// "ạ" đi với người trên và đứng cuối cùng ("đấy ạ", "thế ạ"). "Nhé ạ" thì tránh: câu dặn chọn một trong hai
const DEM = {
  duoi: { hoi: 'ạ', hoi_lai: 'ạ', ru: 'nhé', bao: 'ạ', moi: 'ạ', gat: 'ạ', treu: 'cơ ạ', nhat: '{you} nhỉ' },
  ngang: { hoi: '', hoi_lai: 'à', ru: 'nhé', bao: 'đấy', moi: 'nhé', gat: 'chứ', treu: 'cơ đấy', nhat: 'nhỉ' },
  tren: { hoi: 'hả {you}', hoi_lai: 'à', ru: 'nhé', bao: 'đấy', moi: 'đi', gat: 'đấy nhé', treu: 'cơ đấy', nhat: 'nhỉ' },
};
const VUNG = { nd: { nhé: 'nhá' }, na: { nhé: 'nghe', nhỉ: 'hè' }, sg: { nhé: 'nha', nhỉ: 'ha', đấy: 'đó', 'cơ đấy': 'dữ', 'đấy nhé': 'đó nha', 'cơ ạ': 'lắm ạ', chứ: 'chớ', '{you} nhỉ': '{you} ha', à: 'hả' } };
export function dem(p, viec, a = {}, c = {}) { const w = DEM[p.rel][viec] ?? ''; const vung = (c.fam ?? 0) >= 1 ? VUNG[a.org]?.[w] : 0; return (vung || w).replaceAll('{you}', p.you); } // với người lạ, người tỉnh khác nói tiếng phổ thông, quen rồi giọng nhà mới lộ ra

export const hoa = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// Điền biến. {me} {you} {name} {place} {food} tự viết hoa khi đứng đầu câu; {You}, {Place}... viết hoa sẵn. Thiếu biến thì ném lỗi, để máy ghép không bao giờ in ra ngoặc nhọn
export function dien(s, v) {
  return s.replace(/\{(\w+)\}/g, (m, k, i) => {
    const up = k[0] !== k[0].toLowerCase(), x = v[up ? k[0].toLowerCase() + k.slice(1) : k]; if (x == null) throw new Error(`thiếu biến ${m} trong: ${s}`);
    return up || i === 0 || /(^|[.?!…:]\s*)[“"]?$/.test(s.slice(0, i)) ? hoa(x) : x;
  });
}
// Nhuốm giọng: chỉ đổi từ đệm đứng cuối câu, là chỗ đổi mà không sai nghĩa. Không đụng "thế", "đâu", "gì" giữa câu: thay máy móc ở đó thành giễu giọng người ta
const CUOI = { nd: [['nhé', 'nhá']], na: [['nhé', 'nghe'], ['nhỉ', 'hè']], sg: [['nhé', 'nha'], ['nhỉ', 'ha'], ['đấy ạ', 'đó ạ'], ['đấy', 'đó']] };
export function giong(s, org) { for (const [x, y] of CUOI[org] || []) s = s.replace(new RegExp(` ${x}(?=[.?!,]|$)`, 'g'), ` ${y}`); return org === 'sg' ? s.replace(/^Vâng(?=[ ,.])/, 'Dạ') : s; }

// Khớp nhãn điều kiện của một câu trong lines.json với tình huống st. Khoảng [a, b] (hoặc nhiều khoảng [[a, b], [c, d]]) với h thì vòng qua nửa đêm; mảng là "một trong"; mem, has: phải có đủ
const TRONG = (r, x) => Array.isArray(r[0]) ? r.some((q) => TRONG(q, x)) : x != null && (r[0] <= r[1] ? x >= r[0] && x <= r[1] : x >= r[0] || x <= r[1]);
export function khop(k, st) {
  for (const f in k) {
    const w = k[f], x = st[f];
    if (f === 'h' || f === 'th' || f === 'age' || f === 'toAge' || f === 'fam') { if (!TRONG(w, x)) return false; }
    else if (f === 'mem' || f === 'has') { if (!w.every((q) => x && x.includes(q))) return false; }
    else if (f === 'trait' || f === 'wx' || f === 'canh') { if (!w.some((q) => x && x.includes(q))) return false; }
    else if (!w.includes(x)) return false;
  }
  return true;
}
// Càng nhiều nhãn càng hợp cảnh: câu nói về đúng việc vừa xảy ra phải thắng câu vô thưởng vô phạt
export const diem = (k) => 1 + ('ev' in k) * 6 + ('mem' in k) * 5 + ('tin' in k) * 4 + ('wx' in k) * 2 + ('job' in k) * 2 + ('org' in k) * 1.5 + ('trait' in k) + ('mood' in k) + ('h' in k) + ('has' in k) + ('age' in k) * 0.5;

// ---- tự kiểm: gọi từ tools/talk_check.mjs
export function tuKiem() {
  let n = 0; const ok = (x, m) => { n++; if (!x) throw new Error('hỏng: ' + m); }, P = (age, sex = 'nam', o = {}) => ({ age, sex, org: 'hn', ...o });
  const la = (a, b, me, you, c) => { const p = xung(a, b, c); ok(p.me === me && p.you === you, `${a.age}${a.sex} → ${b.age}${b.sex}: ra ${p.me}/${p.you}, đợi ${me}/${you}`); };
  // khớp với truyện đang có
  la(MINH, P(72, 'nu'), 'cháu', 'bà'); la(P(72, 'nu'), MINH, 'bà', 'cháu', { fam: 3 }); la(P(70, 'nam', { tu: 'tớ' }), MINH, 'tớ', 'cháu', { fam: 3 }); la(P(70, 'nam', { tu: 'tớ' }), P(72, 'nu'), 'tớ', 'bà', { fam: 3 });
  la(P(56), MINH, 'bác', 'cháu', { fam: 1 }); la(P(36, 'nu'), MINH, 'chị', 'em'); la(P(72, 'nu'), P(70), 'tôi', 'ông', { fam: 3 });
  // Minh với đời
  la(MINH, P(7, 'nu'), 'chú', 'cháu'); la(P(7, 'nu'), MINH, 'cháu', 'chú'); la(MINH, P(14), 'anh', 'em'); la(MINH, P(26), 'mình', 'bạn'); la(MINH, P(25), 'tôi', 'ông', { fam: 3 }); la(MINH, P(45, 'nu'), 'cháu', 'cô'); la(MINH, P(45), 'cháu', 'chú'); la(MINH, P(53), 'cháu', 'bác'); la(MINH, P(53, 'nu'), 'cháu', 'cô'); la(MINH, P(84), 'cháu', 'cụ');
  la(MINH, P(22, 'nu'), 'em', 'chị', { role: 'xeom' }); la(MINH, P(22, 'nu'), 'anh', 'em', { fam: 2, role: 'xeom' }); la(P(34, 'nu'), MINH, 'em', 'anh', { role: 'ban' }); la(P(34, 'nu'), MINH, 'chị', 'em', { role: 'ban', fam: 1 });
  la(P(74, 'nu', { trait: ['lich'] }), MINH, 'tôi', 'anh'); la(P(74, 'nu', { trait: ['lich'] }), MINH, 'bà', 'cháu', { fam: 2 }); la(P(45), MINH, 'tôi', 'anh', { mood: 'buc' });
  // người đứng tuổi với nhau, trẻ con với nhau, người Nam
  la(P(38), P(55), 'em', 'bác'); la(P(55), P(38, 'nu'), 'tôi', 'cô'); la(P(47), P(46), 'tôi', 'bác', { fam: 2 }); la(P(8), P(8, 'nu'), 'tớ', 'cậu'); la(P(25, 'nam', { org: 'sg' }), P(66), 'con', 'ông'); la(P(26, 'nam', { org: 'tay' }), MINH, 'tôi', 'bạn');
  // quét mọi cặp tuổi: không lệch chiều (trừ chỗ cố ý), không ai tự xưng bậc trên với người hơn tuổi, không chữ rỗng
  const LEN = { cháu: 0, con: 0, em: 1, tớ: 2, mình: 2, tôi: 2, anh: 3, chị: 3, chú: 4, cô: 4, bác: 5, ông: 6, bà: 6 };
  for (const org of ['hn', 'nd', 'na', 'sg']) for (let A = 4; A < 96; A++) for (let B = 4; B < 96; B++) for (const s of ['nam', 'nu']) for (const q of ['nam', 'nu']) for (let fam = 0; fam < 4; fam++) for (const role of [undefined, 'ban', 'xeom']) for (const mood of [undefined, 'buc']) {
    const a = P(A, s, { org, trait: ['lich'] }), b = P(B, q, { org }), p = xung(a, b, { fam, role, mood }), v = xung(b, a, { fam }); if (!p.me || !p.you) ok(0, 'chữ rỗng');
    if (B - A > 2 && LEN[p.me] > 2) ok(0, `${A} xưng ${p.me} với ${B}`); if (Math.abs(A - B) > 2 && !p.lech && !v.lech && !['bacem', 'bang'].includes(p.bac) && !(p.bac === 'cu') && (p.me !== v.you || p.you !== v.me)) ok(0, `lệch chiều ${A}${s}/${B}${q}: ${p.me}/${p.you} đối ${v.me}/${v.you}`);
    if (p.rel === 'duoi' && B < A && !p.lech) ok(0, 'nói lên với người ít tuổi hơn'); n++;
  }
  ok(nhac(P(70), MINH, P(56, 'nam', { name: 'Quý' })) === 'bác Quý', 'nhắc bác Quý theo tuổi Minh'); ok(nhac(P(72, 'nu'), P(70), P(40, 'nu', { name: 'Lan' })) === 'chị Lan', 'hai người già nhắc chị Lan'); ok(nhac(MINH, P(50), P(6, 'nam', { name: 'Tít' })) === 'cháu Tít', 'cháu Tít');
  ok(goi(P(40, 'nu'), MINH) === 'Em gì ơi', 'gọi người lạ'); ok(goi(P(72, 'nu'), { ...MINH }, { fam: 3 }) === 'Minh ơi', 'gọi người quen'); ok(chao(MINH, P(72, 'nu')) === 'Cháu chào bà ạ.', 'chào');
  ok(u(xung(MINH, P(72, 'nu'))) === 'Vâng' && u(xung(P(72, 'nu'), MINH)) === 'Ừ' && u(xung(P(30, 'nam', { org: 'sg' }), P(50)), { org: 'sg' }) === 'Dạ', 'ừ, vâng, dạ');
  ok(dem(xung(MINH, P(72, 'nu')), 'hoi') === 'ạ' && dem(xung(P(72, 'nu'), MINH), 'hoi') === 'hả cháu' && dem(xung(P(40, 'nam', { org: 'sg' }), MINH), 'ru', { org: 'sg' }, { fam: 2 }) === 'nha', 'từ đệm');
  ok(dien('{me} về đây. {me} chào {you}.', { me: 'cháu', you: 'bà' }) === 'Cháu về đây. Cháu chào bà.', 'viết hoa đầu câu'); let e = 0; try { dien('{place} à?', {}); } catch { e = 1; } ok(e, 'thiếu biến phải báo');
  ok(giong('Đi cẩn thận nhé. Đông nhỉ?', 'na') === 'Đi cẩn thận nghe. Đông hè?', 'nhuốm giọng'); ok(khop({ h: [22, 2], fam: [1, 3], mem: ['di_xe'] }, { h: 23.5, fam: 2, mem: ['di_xe', 'coi'] }) && !khop({ h: [22, 2] }, { h: 12 }) && !khop({ ev: ['coi'] }, {}), 'khớp nhãn');
  return n;
}
