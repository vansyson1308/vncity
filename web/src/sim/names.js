// Họ tên của cư dân, theo năm sinh, giới và quê: cụ sinh năm 1950 tên Nhài, cô sinh 1975 tên Hương, bé sinh 2018 tên Khang, ở nhà gọi là Khoai.
// Tỉ lệ các họ phỏng theo số ước tính cả nước, phần chỉnh theo vùng và tên theo lứa tuổi là tri thức người bản ngữ, không phải số khảo sát.
// Viết gọn: 'Nguyễn:38 Trần:10' là chữ kèm trọng số, dấu gạch dưới là dấu cách, dấu trừ là để trống. Tất định: r(k) là hàm băm của người ấy.
const tach = (s) => s.split(' ').map((q) => { const [t, w] = q.split(':'); return [t === '-' ? '' : t.replaceAll('_', ' '), w ? +w : 1]; });
export const DANH_RIENG = new Set(['Nụ', 'Thêm', 'Thắng', 'Quý', 'Minh', 'Tuấn', 'Khiêm', 'Hạnh', 'Vĩnh']); // nhân vật truyện: cư dân thường không được trùng tên
const HO = {
  hn: tach('Nguyễn:38 Trần:10 Lê:9 Phạm:8 Vũ:6 Hoàng:5 Đỗ:4 Bùi:3 Đặng:3 Ngô:2.5 Đinh:1.5 Dương:1.5 Phan:1.5 Đào:1.5 Trịnh:1 Lưu:0.8 Tạ:0.8 Chu:0.6 Kiều:0.4 Nghiêm:0.3'),
  nd: tach('Nguyễn:28 Trần:20 Phạm:12 Vũ:10 Đỗ:5 Lê:4 Bùi:4 Hoàng:4 Đoàn:3 Đinh:2 Lại:1.5 Mai:1.5 Đặng:1.5 Triệu:0.5'),
  na: tach('Nguyễn:36 Trần:10 Lê:8 Hồ:7 Phan:6 Hoàng:6 Phạm:4 Cao:4 Đặng:3 Võ:3 Thái:2 Đậu:2 Bùi:2 Chu:1.5 Ngô:1.5'),
  sg: tach('Nguyễn:32 Trần:12 Lê:10 Huỳnh:7 Phạm:6 Võ:6 Phan:4 Đặng:3 Bùi:2 Hồ:2 Lâm:2 Trương:2 Lý:1 Đoàn:1'),
};
// mỗi lứa: năm sinh tới, đệm và tên của nam, của nữ, chữ nào phải đi cặp với đệm nào
const LUA = [
  { den: 1955, nam: { dem: tach('Văn:60 Đức:8 Đình:7 Xuân:6 Bá:4 Trọng:4 Hữu:4'), ten: tach('Tỵ Dần Sửu Thìn Cần Lương Thịnh Phúc Lộc Thọ Vinh Hợi Mão Khang Bảng Chính Nghĩa Tín Tuất Đạt Hiển Ninh Sáu Tư Bính Đôn Lịch Cẩn') },
    nu: { dem: tach('Thị:92 -:8'), ten: tach('Mùi Tẹo Sen Nhài Cúc Lụa Tơ Gái Thơm Mận Đào Bưởi Hiền Nhàn Thìn Tý Lan Nga Mơ Hảo Tuyết Ngọ Chắt Hợi Nhớn Vân Khuê Bích') } },
  { den: 1970, nam: { dem: tach('Văn:45 Đức:10 Xuân:8 Quang:7 Đình:6 Ngọc:5 Mạnh:5 Hữu:4 Tiến:4'), ten: tach('Bình Hoà Hùng Dũng Sơn Hải Thanh Tiến Lợi Chiến Thành Cường Long Khánh Toàn Việt Nam Quang Trung Tường Thái Hưng Lâm Hiệp') },
    nu: { dem: tach('Thị:75 Thanh:6 Kim:5 Bích:5 Thị_Thanh:4 -:5'), ten: tach('Hoà Bình Thanh Hà Mai Lan Hương Liên Hằng Nga Yến Thuỷ Phượng Nguyệt Loan Hoa Tâm Vân Oanh Xuân Thu Chinh Dung Tuyết Hồng') } },
  { den: 1985, nam: { dem: tach('Văn:32 Anh:7 Đức:10 Mạnh:8 Quang:8 Việt:6 Ngọc:5 Quốc:5 Trung:4 Hoàng:4 Xuân:4'), ten: tach('Tuấn Hùng Dũng Cường Hải Sơn Hà Thắng Kiên Hưng Trung Toàn Thành Nam Long Quân Linh Tùng Việt Giang Khoa Phong Chung Thuỷ'), ghep: { Anh: tach('Tuấn:3 Việt:2 Đức:2') } },
    nu: { dem: tach('Thị:45 Thu:9 Thanh:9 Bích:6 Thị_Thu:6 Thị_Thanh:6 Kim:4 Minh:4 Hồng:4 Phương:3'), ten: tach('Hương Hà Hằng Thuỷ Hạnh Huệ Hiền Dung Nga Lan Phượng Hoa Tâm Nhung Vân Oanh Loan Thảo Yến Hường Mai Huyền Thơm Liễu Quyên') } },
  { den: 2000, nam: { dem: tach('Văn:20 Đức:11 Quang:8 Tuấn:6 Hoàng:8 Việt:6 Duy:6 Minh:6 Ngọc:5 Trung:5 Thế:4 Tiến:4'), ten: tach('Anh Đức Tùng Hiếu Nam Long Duy Dương Huy Linh Hoàng Trung Kiên Quân Đạt Thành Sơn Việt Tú Hưng Thịnh Khánh Nghĩa Trường Toàn'), ghep: { Anh: tach('Tuấn:4 Đức:3 Việt:2 Hoàng:2 Quang:1') } },
    nu: { dem: tach('Thị:28 Thu:9 Thuỳ:8 Phương:8 Thanh:7 Khánh:6 Ngọc:6 Hồng:5 Minh:5 Thị_Thu:5 Bích:3 Diệu:3'), ten: tach('Linh Trang Huyền Hương Hà Thảo Ngọc Anh Nhung Thuỷ Giang Hằng My Yến Vân Ngân Quỳnh Mai Nga Loan Phương Hạnh Lan Dung Uyên'), ghep: { Anh: tach('Lan:3 Phương:3 Vân:3 Quỳnh:2 Mai:2 Ngọc:2') } } },
  { den: 2012, nam: { dem: tach('Minh:12 Đức:12 Gia:8 Hoàng:8 Quang:8 Tuấn:6 Nhật:6 Duy:6 Văn:7 Việt:5 Bảo:5'), ten: tach('Anh Huy Hiếu Nam Dũng Khôi Long Phong Quân Khánh Đăng Bách Hưng Đạt Khoa Lâm Tùng Sơn Nguyên Việt'), ghep: { Anh: tach('Đức:4 Tuấn:3 Nhật:2 Việt:2 Duy:2') } },
    nu: { dem: tach('Khánh:10 Phương:10 Thuỳ:8 Ngọc:9 Minh:9 Hà:7 Thảo:5 Bảo:6 Thị:12 Mai:5 Quỳnh:5'), ten: tach('Linh Anh Chi Trang Ngân Vy Nhi My Ngọc Hà Thảo Phương Mai Hương Châu Giang Trà Thư Dương Ly'), ghep: { Anh: tach('Minh:3 Phương:3 Quỳnh:3 Mai:2 Hà:2 Châu:1') } } },
  { den: 2026, nam: { dem: tach('Gia:12 Minh:14 Bảo:8 Đăng:7 Nhật:6 Hải:5 Tuấn:5 Đức:6 Phúc:4'), ten: tach('Khang Khôi Bảo Bách Đăng Phúc An Khoa Quân Anh Nguyên Lâm Kiệt Phong Vinh Huy'), ghep: { Bảo: tach('Gia:4 Quốc:1'), Anh: tach('Tuấn:2 Đức:2 Nhật:2') } },
    nu: { dem: tach('Bảo:9 Minh:10 Khánh:8 An:6 Ngọc:7 Hà:5 Linh:5 Tuệ:5 Diệp:4 Thảo:4'), ten: tach('An Chi Anh Ngọc Châu Vy Nhi Linh Thư My Hân Diệp Lam Mai Nhiên San'), ghep: { Nhiên: tach('An:2 Diệp:1 Tuệ:1'), San: tach('Linh:1'), Anh: tach('Minh:3 Tú:2 Diệp:2'), Hân: tach('Gia:3 Ngọc:2') } } },
];
const NHA = 'Bống Tít Cún Bin Bông Gấu Sóc Na Mít Ổi Khoai Ngô Tôm Tép Nhím Thóc Kem Bí Đỗ Sâu Cà_Rốt Bơ Vừng Cốm'.split(' ').map((s) => s.replace('_', ' '));
const TAY = { nam: 'Tom Lukas Pierre Marco Kenji Min-jun Jan Oliver'.split(' '), nu: 'Emma Sofie Claire Yuki Anna Ji-woo Marta Lucy'.split(' ') };
// món điền vào câu bán hàng: bat là bưng bát, an là món nói chung, qua là hàng gánh
export const MON = {
  bat: [['phở', 'phở'], ['bún riêu', 'crab noodles'], ['bún ốc', 'snail noodles'], ['miến lươn', 'eel noodles'], ['cháo sườn', 'rice porridge'], ['bún thang', 'bún thang'], ['bánh canh', 'thick noodles'], ['mì vằn thắn', 'wonton noodles']],
  an: [['xôi', 'sticky rice'], ['bún chả', 'bún chả'], ['bánh cuốn', 'steamed rice rolls'], ['bánh mì', 'bánh mì'], ['bún đậu', 'bún đậu'], ['bánh rán', 'fried dough balls'], ['nem rán', 'fried spring rolls']],
  qua: [['ổi', 'guavas'], ['cam', 'oranges'], ['na', 'custard apples'], ['mận', 'plums'], ['sấu', 'sấu fruit'], ['roi', 'rose apples'], ['khế', 'star fruit'], ['hồng xiêm', 'sapodillas']],
};

const boc = (L, u) => { let s = 0; for (const x of L) s += x[1]; let t = u * s; for (const x of L) if ((t -= x[1]) <= 0) return x[0]; return L[0][0]; };
export const NAM_NAY = 2025;
// p: { age, fem, que, foreign, nha: số băm 0..1 chung cho cả nhà hoặc null } → { ten, ho, dem, goi?: tên ở nhà của trẻ con }
export function datTen(p, r) {
  const sex = p.fem ? 'nu' : 'nam', sinh = NAM_NAY - p.age; if (p.foreign) return { ten: TAY[sex][(r(21) * TAY[sex].length) | 0], ho: '', dem: '' };
  const q = (LUA.find((g) => sinh <= g.den) || LUA[LUA.length - 1])[sex]; let ten = ''; for (let k = 0; k < 9 && (!ten || DANH_RIENG.has(ten)); k++) ten = boc(q.ten, r(21 + k * 300)); if (DANH_RIENG.has(ten)) ten = p.fem ? 'Lan' : 'Sơn';
  const ho = boc(HO[p.que] || HO.hn, p.nha !== null && p.nha !== undefined && (!p.fem || p.age < 24) ? p.nha : r(26)); // con cái, chồng cùng một họ; vợ giữ họ nhà mình
  let dem = q.ghep && q.ghep[ten] ? boc(q.ghep[ten], r(27)) : boc(q.dem, r(27)); if (dem === ten || dem === ho) dem = '';
  const o = { ten, ho, dem }; if (sinh >= 2010 && r(28) < 0.6) o.goi = NHA[(r(29) * NHA.length) | 0]; return o;
}
