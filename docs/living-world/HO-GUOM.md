# Trục Hồ Gươm: từ phố vào đền Ngọc Sơn

Cập nhật 25/12/2026 (vòng 7). Bản mốc để so: `6dd8271` cho vòng 7, `a064937` cho vòng 6. Lỗi, nguyên nhân và bài kiểm từng vòng: [ROUND-LOG.md](ROUND-LOG.md). Muốn xem lại nhanh từng phần: `?guong=0` tắt bóng công trình trên mặt hồ; `?hong=dinh_tran_ba` hoặc `?hong=den_ngoc_son_dien` giả lập mô hình không nạp được.

## Có gì, dựa vào đâu

| Phần | Tệp | Lấy từ bản đồ | Có mô tả trong tài liệu | Ước lượng |
|---|---|---|---|---|
| Đình Trấn Ba | `landmarks/dinh_tran_ba.js` | tâm, hướng, cỡ mái | tám cột bê tông giả gỗ, nền cao 45 cm, bó gạch, hai tầng tám mái, đao cong mảnh, quay nam | cột xếp 4 ngoài 4 trong; mọi chiều cao; bậc lên |
| Đền Ngọc Sơn | `landmarks/den_ngoc_son_dien.js` | mặt bằng 12 đỉnh, các chỗ nhô | tiền tế ba gian hai tầng mái, trung đường, nhà cầu, hậu cung, tả vu nhìn ra Đắc Nguyệt, hữu vu quay tây | chỗ chia từng nhà trong mặt bằng, cao độ, số cửa, ô cửa tròn. Chỉ có mặt ngoài |
| Nghi môn nội | `innerGate` trong `landmarks/ngoc_son_gate.js` | trục đi | hai trụ lớn đội nghê, hai cửa giả đắp Long môn và Hổ bảng | vị trí dọc trục, bề rộng, chiều cao. Bức đắp chỉ gợi sóng nước và mây núi, không tạc rồng hổ, không đặt chữ |
| Cầu Thê Húc | `landmarks/cau_the_huc.js` | hai đầu cầu | 15 nhịp, rộng 2,6 m, chân bê tông | dài 46,2 m theo bản đồ (hồ sơ ghi 45 m); bậc đá hai đầu |
| Kè, tường cạnh cầu, mặt phố | `gen/ven_ho.js` | mép hồ, đường tường, mặt bằng, số tầng, khoảng lùi | không | toàn bộ gờ, ban công, mái hắt, nóc nhà là biến thể minh hoạ, không phải bản đo từng căn |
| Quảng trường Đông Kinh Nghĩa Thục | `landmarks/dong_kinh_nghia_thuc.js` | luống tròn bán kính 5,3 m có lỗ 4,7 m, mép đường, dải cây | giữ đài phun và vòng hoa cũ, sân nâng bằng một bậc, chậu cây và ghế đá làm hàng ngăn phía Đinh Tiên Hoàng, tòa Hàm Cá Mập đã hạ | hình đài phun, số tia nước, kiểu chậu và ghế |
| Nhà hát Múa rối nước Thăng Long | `landmarks/nha_hat_mua_roi.js` | mặt bằng, vòng cung kính, chỗ lùi của sảnh | tháp vuông mái cong, dải xanh dọc tháp, mái hiên xanh, dải gạch màu, chữ trên nóc (ba ảnh Commons) | cao độ từng tầng, chia ô kính, khung giờ khách xếp hàng |
| Bưu điện Hà Nội | `landmarks/buu_dien.js`, `dong_ho.js` | mặt bằng cả khối, ba cánh | tháp đồng hồ bốn mặt trên nóc, dòng chữ, tầng trệt ốp đá | cạnh mặt số 4,5 m chỉ có trong đề bài; chia ô cửa, chiều cao tầng |
| Tháp Hòa Phong | `landmarks/thap_hoa_phong.js` | tâm; bản đồ vẽ 4,95 × 4,45 m | bốn cửa vòm thông nhau, tầng thu dần, gạch trần (ảnh Commons 02/09/2022) | thân 3,6 m, cao chừng 8,6 m. Ô chữ để trống vì chưa đọc được chữ thật |
| Tràng Tiền Plaza | `landmarks/trang_tien_plaza.js` | mặt bằng, giữ nguyên các đỉnh góc vát phía hồ | tầng trệt ốp đá, cột đôi, mái đua, màn hình lớn ở góc (hai ảnh Commons 02/09/2022, chụp từ Hàng Khay) | bề rộng ô cửa, cao độ. Màn hình để tối, không đưa nội dung quảng cáo hay nhãn hàng vào |

**Không có gì ở đây là bản quét thật.** Tất cả dựng tay bằng mã, không dùng ảnh hay mô hình của ai. Số mặt bằng nằm một chỗ ở `landmarks/mat_bang.js`, mô hình, nền đi được và va chạm cùng đọc từ đó.

Nguồn mô tả: [Cục Di sản văn hoá](https://dsvh.gov.vn/di-tich-lich-su-va-danh-lam-thang-canh-ho-hoan-kiem-va-den-ngoc-son-2978), [Nhịp sống Hà Nội](https://nhipsonghanoi.hanoimoi.vn/den-ngoc-son-680722.html), [Ngân hàng dữ liệu di sản](https://nvsk.vnanet.vn/di-tich-lich-su-va-danh-lam-thang-canh-ho-hoan-kiem-va-den-ngoc-son-1-32977.vna). Máy dựng không mở được ba trang này, chỉ đọc được đoạn trích qua công cụ tìm kiếm. **Cần người đối chiếu lại**, nhất là: cột đình (có nguồn khác nói bốn cột ngoài bằng đá, bốn cột trong bằng gỗ), chỗ đứng của nghi môn nội, cao độ từng nóc đền.

Vòng 7 dựa thêm vào các trang sau. Những bài về quảng trường cũng chỉ đọc được đoạn trích qua công cụ tìm kiếm:

- Quảng trường: [VnExpress](https://vnexpress.net/quang-truong-dong-kinh-nghia-thuc-sau-chinh-trang-4935843.html), [Báo Tin Tức](https://baotintuc.vn/toan-canh-quang-truong-dong-kinh-nghia-thuc-vua-chinh-trang-phan-ky-1-post1096979.html), [Mekong ASEAN](https://mekongasean.vn/dien-mao-khoang-dat-cua-quang-truong-dong-kinh-nghia-thuc-sau-cai-tao-46129.html), [Hàm Cá Mập đã hạ xong](https://vnexpress.net/hoan-thanh-pha-do-toa-nha-ham-ca-map-4924778.html). Cảnh trong game là **sau chỉnh trang giai đoạn 1**. Giai đoạn 2 (phần ngầm) còn đang bàn ([Dân trí, 3/2026](https://dantri.com.vn/thoi-su/bat-ngo-voi-phoi-canh-quang-truong-dong-kinh-nghia-thuc-20260318222216155.htm)), có thể làm mặt đất đổi nữa.
- Bưu điện: [Nhà đầu tư](https://nhadautu.vn/tra-lai-ten-cho-buu-dien-ha-noi-ket-hop-dai-tu-dong-ho-4-mat-d17190.html). Tháp Hòa Phong: [mia.vn](https://mia.vn/cam-nang-du-lich/thap-hoa-phong-ha-noi-15530), [VinWonders](https://vinwonders.com/vi/wonderpedia/news/thap-hoa-phong-ha-noi/). Tràng Tiền Plaza: [Wikipedia](https://en.wikipedia.org/wiki/Trang_Tien_Plaza).
- Ảnh trên Wikimedia Commons chỉ để nhìn mà dựng, không ảnh nào nằm trong game.

Bản đồ: © OpenStreetMap contributors, Overture Maps Foundation. Không dùng gì từ dịch vụ bản đồ 3D khác.

## Thêm một công trình từ mặt bằng

1. Tìm nhà trong `public/world/hanoi.json` qua `decodeWorld` (đơn vị mét, +X đông, +Z nam). Khoá là **tên + vùng tìm + diện tích**. Đừng dùng số thứ tự nhà, nó đổi mỗi lần làm lại bản đồ.
2. Thêm một mục vào `landmarks/sites.js`: `name`, `at`, `near`, `area`, `yaw` gần đúng, `fit: true`. `resolveSites` tự lấy tâm và hướng thật. Không khớp đúng một nhà thì mục bị bỏ, khối nhà cũ ở lại và có cảnh báo.
3. Viết `landmarks/<id>.js` xuất `build(g)`: mặt chính nhìn +z, y = 0 là mặt sân. Lấy mái, ngói, cột, xà, cửa, nền từ `bo_phan.js`. Số mặt bằng để ở `mat_bang.js`.
4. Nhà mở khai `open: true` và `solid` cho từng cột. Không lấy hộp bao cả mái làm va chạm. Nền cao khai `floor` (đi lên được) và `edge` (mép không bước qua). Quanh hồ thì thêm `lake: true` để tắt đèn đúng giờ.
5. Id không được trùng tên điểm hộ chiếu nếu hai thứ khác nhau (vì thế có `den_ngoc_son_dien` bên cạnh điểm `den_ngoc_son`).
6. Chạy `npm run studio`, `npm run reach`, rồi `node tools/ho_guom_check.mjs choi`. Đứng gần nước thì thêm hình thay thế vào `landmarks/guong.js`.

## Thay chất liệu bằng ảnh được phép dùng

Hiện chất liệu tính trong shader (`world/detail.js`): `son` là sơn son mòn dọc tay vịn, `ke` là đá kè có ngấn nước. Chỉ công trình nào gọi `g.mat(MAT.son)` hay `MAT.ke` mới đổi, phố khác giữ nguyên.

- Chỉ dùng ảnh tự chụp hoặc có giấy phép rõ. Poly Haven (CC0) được. Wikimedia Commons thì xem giấy phép từng ảnh.
- Cắt mảng phẳng, chụp vuông góc; ghi cỡ thật theo mét; màu để sRGB, pháp tuyến và độ nhám để linear; WebP có mip. Nạp sau khi đã chơi được, hỏng thì giữ chất liệu tính sẵn.
- Không chiếu nguyên ảnh mặt tiền lên hộp. Mỗi tệp thêm một dòng vào `CREDITS.md`: tác giả, địa chỉ, ngày, giấy phép, cách xử lý, đơn vị, cỡ, số tam giác, số byte.
- Nếu sau này có mô hình quét: GLB nén meshopt, mét, +Y lên, gốc ở tâm mặt sân, mặt chính +z, ít nhất hai mức chi tiết. Lần này chưa có mô hình nào nên chưa dựng bộ nạp.

## Chụp ảnh cho đợt sau

1. Điện thoại là đủ. Chỉ chụp chỗ công cộng cho phép; bên trong đền phải xin phép. Không dùng flycam.
2. Chọn lúc trời râm. Một ống kính, một mức zoom, khoá phơi sáng và cân bằng trắng.
3. Vật nhỏ (một con nghê, một đầu đao, một trụ): thử 40 đến 80 ảnh, hai vòng ở hai độ cao, ảnh sau trùng ảnh trước chừng 75 đến 85%. Đây là khoảng để thử, không bảo đảm dựng được. Người chụp phải **di chuyển**, không đứng một chỗ xoay máy.
4. Thêm ảnh chéo dưới mái, dưới tay vịn. Đo ba tới năm cạnh bằng thước rồi ghi lại. Để riêng năm ảnh không đưa vào dựng, dùng để kiểm sai số.
5. Tránh mặt người và biển số. Bỏ ảnh nhoè. Đừng chụp để quét: người, xe, nước, tán lá.
6. Ảnh gốc để ngoài `web/public` và ngoài git. Dựng tại máy bằng COLMAP rồi Blender. Không đưa ảnh thô lên dịch vụ ngoài.
7. Thiếu góc thì dừng, giữ bản dựng tay.

Cần nhất: bốn mặt đình Trấn Ba, đầu cột và đầu đao đình; nghi môn nội chụp thẳng hai mặt; mặt đông tả vu; tay vịn cầu; ngấn nước trên kè; dãy nhà nhìn ra đầu Đinh Tiên Hoàng.

## Tuyến vòng 7: chơi và kiểm

Từ quảng trường, qua nhà hát, tới cổng đền, xuống bờ đông thấy đồng hồ và Tháp Hòa Phong, rẽ Hàng Khay gặp góc Plaza rồi tới kem Tràng Tiền: 1.031 m đi bộ. Nhà hát có khách xếp hàng từ 14 giờ 30 tới 20 giờ 12, trời mưa thì không; họ là người trong hạn mức sẵn có của phố (`mua_roi` trong `world/hours.js`).

```bash
npm run build
node tools/bo_ho_r7.mjs                       # mọi bài, thoát khác 0 khi sai
node tools/bo_ho_r7.mjs tuyen gio --q=high    # chọn bài, chọn mức
node tools/ho_guom_check.mjs anh shots/goc qt_dong nha_hat hoa_phong_cheo plaza_goc --q=high
```

Trên GitHub, việc `bo-ho` trong luồng `web` chạy đúng các bài này rồi để ảnh cùng `may.json` (số đo, mã băm bản dựng, lệnh tái tạo) ở tệp tải về `bo-ho-vong-7`.

## Sau khi làm lại bản đồ

1. `node tools/ho_guom_check.mjs choi gia`: báo ngay nếu đình hoặc đền không còn khớp đúng một nhà.
2. `npm run reach` rồi `node tools/ho_guom_check.mjs choi di va xoay`.
3. Mặt bằng đổi quá nửa mét thì sửa số trong `mat_bang.js`. Đầu cầu đổi thì sửa `at` và `yaw` của `cau_the_huc`; `ngoc_son_gate` đặt theo đầu cầu.
4. `node tools/ho_guom_check.mjs anh <thư mục ngoài dist>`, so với ảnh cũ. `may.json` ghi máy quay thật, lệnh vẽ và tam giác từng góc.

