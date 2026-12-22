// Mười hai kiểu của cuộn phim trong truyện “Giao cho người trong ảnh”. Truyện và mọi nhân vật đều hư cấu; nơi chốn thì có thật.
// Ảnh cũ do tools/oldphotos.mjs chụp bằng chính game (không dùng ảnh tư liệu của ai).
//   at: chỗ đứng và hướng máy của người chụp năm xưa [x, z, hướng (sin, cos), ngẩng, góc ống kính]; h: khung giờ nắng khớp với ảnh; snap: giờ chụp ảnh cũ
//   dark: tấm rửa ra đen kịt, chỉ còn lời mặt sau: chụp hộ đúng thứ năm ấy không lên hình (điều kiện đọc từ game/moments.js look())
//   ch: chương được cầm tấm ấy; pin: chỗ gợi ý cho tấm đen; shade: bóng người chụp trong ảnh ('non' đội nón, 'xe' dắt xe đạp thồ hai sọt)
const HOA_SUA = ['Phố Quán Thánh', 'Phố Nguyễn Du', 'Phố Quang Trung', 'Phố Thụy Khuê', 'Đường Thụy Khuê'];
export const EYE = 1.18; // máy ảnh thời ấy cầm ngang ngực, nhìn từ trên xuống
export const FRAMES = [
  { k: 1, ch: 3, at: [-786, -1257.8, -1.79, 0.03, 54], h: [6, 10.5], snap: 8.3, month: 2.75, shade: 'xe', back: ['Trắng hết đường. Tưởng ai rắc gạo.', 'The whole street gone white. Thought someone had spilled rice.'] },
  { k: 2, ch: 3, at: [-822, -141.2, -1.77, 0.05, 46], h: [6.5, 17.8], snap: 9.2, month: 2.85, shade: 'non', train: true, back: ['Tàu qua, lá bay ngược lên cây.', 'Train going by. The leaves flew back up the tree.'] },
  { k: 3, ch: 3, dark: true, pin: [-262, -1500], ok: (c) => (c.h > 22.9 || c.h < 5.4) && Math.hypot(c.x + 260, c.z + 1515) < 135 && (Math.hypot(c.x + 260.6, c.z + 1506.6) < 14 || c.folk(() => true, 22) || c.walker(() => true, 22)), back: ['Ba giờ sáng. Có người ngủ đứng, tay vẫn giữ đòn gánh.', 'Three in the morning. Someone asleep standing up, still holding the pole.'] },
  { k: 4, ch: 4, dark: true, pin: [-456, -470], ok: (c) => c.street === 'Phố Hàng Thiếc' && c.rain > 0.45, back: ['Mưa tối sầm, chắc hỏng. Nghe thì biết ngay phố nào.', 'Rain, and the sky gone black. Ruined, I expect. But listen, and you know the street.'] },
  { k: 5, ch: 4, at: [-1546, -2078.2, -2.5, 0.05, 46], h: [5, 8.2], snap: 5.75, month: 5.5, shade: 'xe', back: ['Hồ hai bên. Chẳng biết bên nào to hơn.', 'A lake on either side. Couldn’t say which is bigger.'] },
  { k: 6, ch: 4, dark: true, pin: [134, 95], ok: (c) => c.lake < 0.12 && (c.h > 21.5 || c.h < 4.8) && c.sees('thap_rua', 420), back: ['Mất điện cả hồ. Tháp vẫn ở đấy, không tin thì thôi.', 'Power cut, the whole lake. The tower’s still there. Believe me or don’t.'] },
  { k: 7, ch: 0, at: [115.2, -212.6, -1.62, 0.1, 46], h: [6, 10.2], snap: 7.2, month: 9.55, shade: 'non', back: ['Đứng đợi hai mươi phút cho cầu hết người.', 'Waited twenty minutes for the bridge to empty.'] },
  { k: 8, ch: 1, at: [-48, -934.5, 1.75, 0.05, 46], h: [14.2, 17.9], snap: 16.3, month: 9.55, shade: 'xe', back: ['Hàng hết từ trưa. Đi không cho nhẹ.', 'Sold out by noon. Nice to walk home with the baskets empty.'] },
  { k: 9, ch: 1, dark: true, pin: [-630, -1282], ok: (c) => HOA_SUA.includes(c.street) && (c.h > 18.2 || c.h < 4) && c.hoasua > 0.25, back: ['Chắc hỏng. Chín giờ tối, hoa sữa nhức cả đầu. Thơm thật.', 'Ruined, probably. Nine at night and the milk flowers give you a headache. Lovely, though.'] },
  { k: 10, ch: 2, at: [-470, -1028, 0.62, 0.06, 46], h: [7.5, 17.6], snap: 10, month: 0.85, shade: 'non', back: ['Chỗ mình đứng. Đào năm nay bé mà đắt.', 'My pitch. Small peach blossom this year, big prices.'] },
  { k: 11, ch: 2, at: [171.4, -399, -2.55, 0.24, 44], h: [6.2, 17.9], snap: 10.5, month: 5.5, shade: 'non', back: ['Đừng mắng, chụp trộm đấy. Từ dưới đường trông bé như cái cúc áo.', 'Don’t scold, I took it on the sly. Looks no bigger than a shirt button from down in the street.'] },
  { k: 12, ch: 5, blank: true, back: ['Chưa bấm. Ra giêng ấm trời, chị đèo Nụ ra cầu. Kiểu này để Nụ bấm.', 'Not taken yet. After Tết, when it’s warm, I’ll cycle you to the bridge, Nụ. This one’s yours to take.'] },
];
export const byK = Object.fromEntries(FRAMES.map((f) => [f.k, f]));
// Mặt sau tấm 11 dính chặt tới cảnh 'lat': trước đó không nơi nào (phong bì, lúc soi, bưu thiếp, chữ thay ảnh) được để lộ.
export const peeled = { 11: false }, STUCK = ['Mặt sau còn dính, chưa đọc được.', 'The back is still stuck. Can’t read it yet.'];
export const backOf = (f) => (peeled[f.k] === false ? STUCK : f.back);
export const STALL = { x: 162.05, z: -412.15, yaw: Math.PI / 2, seat: [163.67, -413.13, -0.68] }; // góc quán nước Hàng Bè; seat: ghế của Minh
export const GATE = { x: 118.0, z: -209.5, yaw: 2.6 }; // chỗ ông Thắng đỗ xích lô sáng đầu tiên
export const MONTH = [9.55, 9.55, 0.85, 2.8, 5.5, 5.5, 5.5]; // tháng của từng chương: thu, thu, tháng Chạp, nồm, hạ, hạ
