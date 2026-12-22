// Thứ tự các lớp trong texture mảng mặt đứng (world/facades.js vẽ đúng thứ tự này). Dùng chung với worker.
export const L = { UP: 0, N_UP: 6, SHOP: 6, N_SHOP: 5, DOOR: 11, BLANK: 12, FR_UP: 14, FR_GND: 15, MOD: 16, MOD_GND: 18, APART: 19, PUB_UP: 20, PUB_GND: 21, TEMPLE: 22, CHURCH: 23, MARKET: 24, SMALL: 25, ROOF: 26, PARAPET: 29, BLANK_AD: 30, INT: 31, N_INT: 15, MID: 46, N_MID: 4, WOOD: 50, COUNT: 51 };
// Ngành hàng của cửa tiệm quyết định trong nhà bày gì, đóng cửa lúc nào (gói vào một byte cờ của mặt đứng: 4 bit ngành, 4 bit giờ).
// 1 tạp hoá, đồ lặt vặt · 2 hàng ăn · 3 cà phê, bia · 4 vải, quần áo · 5 vàng bạc, tủ kính · 6 đồ mã, đèn lồng, đồ thờ · 7 sách, giấy · 8 kim khí, sửa xe · 9 dịch vụ (tóc, thuốc, răng)
// 10 thuốc bắc · 11 đồ thiếc, tôn · 12 bánh kẹo, ô mai · 13 chiếu cói, tre nứa · 14 gốm sứ · 15 giày dép
export const closeHour = (slot) => 17.5 + slot * 0.5;
export const openHour = (slot) => (slot >= 12 ? 9.5 : 6.2 + (slot % 4) * 0.7);
