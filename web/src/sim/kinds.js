// Từ vựng chung của phần mô phỏng. Tệp này không phụ thuộc gì.
// Loại quán (world/gen/life.js đặt tên): ai bán, bán gì, tên hiển thị.
export const VENUE = {
  an: { vi: 'quán ăn', en: 'food stall' }, caphe: { vi: 'quán cà phê', en: 'café' }, bia: { vi: 'quán bia hơi', en: 'bia hơi joint' }, trada: { vi: 'quán nước', en: 'tea stall' },
  vai: { vi: 'hàng vải', en: 'fabric shop' }, suaxe: { vi: 'chỗ sửa xe', en: 'bike repair' }, long: { vi: 'hàng đèn lồng', en: 'lantern shop' }, taphoa: { vi: 'tạp hoá', en: 'corner shop' },
  hang: { vi: 'cửa hàng', en: 'shop' }, cattoc: { vi: 'chỗ cắt tóc', en: 'pavement barber' }, cua: { vi: 'cửa nhà', en: 'doorway' }, nha: { vi: 'nhà', en: 'house' },
};
// Nghề, kiểu ngày sống. share: phần trong 100 người ở phố (ước lượng của nhóm làm game, không phải số thống kê)
export const JOB = {
  hocsinh: { vi: 'học sinh', en: 'pupil', share: 12, age: [6, 16] }, sinhvien: { vi: 'sinh viên', en: 'student', share: 9, age: [18, 23] }, vanphong: { vi: 'nhân viên văn phòng', en: 'office worker', share: 19, age: [23, 52] },
  buonban: { vi: 'buôn bán', en: 'shopkeeper', share: 17, age: [25, 64] }, tho: { vi: 'thợ', en: 'tradesman', share: 9, age: [22, 58] }, noitro: { vi: 'nội trợ', en: 'homemaker', share: 9, age: [30, 62] },
  huutri: { vi: 'hưu trí', en: 'retiree', share: 17, age: [60, 84] }, hangrong: { vi: 'hàng rong', en: 'street vendor', share: 5, age: [28, 62] }, baove: { vi: 'bảo vệ', en: 'security guard', share: 3, age: [35, 60] },
  quetrac: { vi: 'công nhân vệ sinh', en: 'street sweeper', share: 1.2, age: [28, 55] }, bocvac: { vi: 'bốc vác chợ đêm', en: 'night-market porter', share: 1.2, age: [22, 50] },
  khach: { vi: 'khách du lịch', en: 'tourist', share: 0, age: [20, 66] },
};
// Việc đang làm khi ra khỏi nhà: tên việc dùng cho thoại, bảng soi và quyết định
export const ACT = {
  hoc: { vi: 'đi học', en: 'going to school' }, tanhoc: { vi: 'đi học về', en: 'coming home from school' }, lam: { vi: 'đi làm', en: 'going to work' }, ve: { vi: 'về nhà', en: 'heading home' },
  cho: { vi: 'đi chợ', en: 'off to market' }, an: { vi: 'đi ăn', en: 'going to eat' }, tra: { vi: 'đi uống nước', en: 'going for tea' }, theduc: { vi: 'đi tập thể dục', en: 'morning exercise' },
  don: { vi: 'đi đón con', en: 'picking up a child' }, dao: { vi: 'đi dạo', en: 'taking a stroll' }, choi: { vi: 'đi chơi', en: 'out playing' }, ban: { vi: 'gánh hàng đi bán', en: 'selling from the pole' },
  quet: { vi: 'quét đường', en: 'sweeping the street' }, thamquan: { vi: 'đi ngắm phố', en: 'sightseeing' }, viec: { vi: 'có việc', en: 'running an errand' }, ngoi: { vi: 'ngồi quán', en: 'sitting at a stall' }, trong: { vi: 'trông hàng', en: 'minding the shop' },
};
// Sự kiện trên bus. r: nghe hoặc thấy được trong bao nhiêu mét · tai: chủ yếu nghe (không cần nhìn thấy) · v, a: tâm trạng người chứng kiến đổi bao nhiêu
// (dễ chịu -1..1, bị kích động 0..1) trước khi nhân với tính nết · nho: có đáng nhớ và kể lại không (0..1)
export const EV = {
  coi: { r: 26, tai: 1, v: -0.12, a: 0.5, nho: 0.05 },            // bóp còi
  coi_xe: { r: 16, tai: 1, v: -0.03, a: 0.15, nho: 0 },           // xe trong dòng bóp còi
  suyt: { r: 9, v: -0.35, a: 0.9, nho: 0.5 },                     // xe lướt sát người
  va: { r: 30, tai: 1, v: -0.2, a: 0.7, nho: 0.6 },               // xe va vào vật, vào nhau
  do: { r: 18, tai: 1, v: -0.1, a: 0.4, nho: 0.3 },               // đồ đạc đổ, văng
  bat_nuoc: { r: 5, v: -0.5, a: 0.6, nho: 0.7 },                  // bị nước bắn
  chup: { r: 14, v: 0.12, a: 0.2, nho: 0.2 },                     // giơ máy ảnh lên chụp
  chao: { r: 6, v: 0.15, a: 0.1, nho: 0.15 }, giup: { r: 16, v: 0.5, a: 0.2, nho: 0.9 }, tra_do: { r: 10, v: 0.6, a: 0.3, nho: 1 }, kep_mau: { r: 8, v: 0.3, a: 0.1, nho: 0.7 }, // chào, giúp một tay, trả lại đồ
  mua: { r: 200, v: -0.1, a: 0.3, nho: 0 }, sam: { r: 400, tai: 1, v: -0.05, a: 0.5, nho: 0 }, tau: { r: 90, tai: 1, v: 0.05, a: 0.3, nho: 0 },
  cho_sua: { r: 30, tai: 1, v: 0, a: 0.25, nho: 0 }, chim_bay: { r: 20, v: 0.05, a: 0.1, nho: 0 }, bong: { r: 14, v: 0.1, a: 0.2, nho: 0.1 },
  tu_tap: { r: 22, v: 0.02, a: 0.2, nho: 0.3 }, het_hang: { r: 8, v: -0.2, a: 0.1, nho: 0.4 }, giao_hang: { r: 8, v: 0.3, a: 0.1, nho: 0.6 }, chuyen: { r: 0, v: 0, a: 0, nho: 1 }, // chuyen: bước ngoặt của một chuyện phố
};
export const key = (x, z) => Math.round(x * 10) * 100003 + Math.round(z * 10); // khoá nút đường, cùng cách tính với actors/traffic.js
