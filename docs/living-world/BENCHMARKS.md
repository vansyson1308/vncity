# Số đo

Máy dựng: 4 nhân dùng chung, không có GPU, vẽ bằng phần mềm. Khung hình mỗi giây ở đây vô nghĩa; số so được là mili giây JavaScript, lệnh vẽ, tam giác và các phép đếm hành vi. **Chưa đo trên điện thoại thật.**

## Hành vi trên phố, trước và sau

Mười một chỗ, giờ khác nhau, mỗi chỗ một lượt 2 đến 3 phút mô phỏng; bản cũ dùng ngẫu nhiên nên số nhỏ có thể lệch.

| Điều đo | Bản cũ | Ngưỡng nhắm tới | Bản 5, mức Đẹp | Bản 5, mức Nhẹ |
|---|---|---|---|---|
| Người nghe còi trong 12 m có phản ứng trong 1,5 giây | 0/380 (trong 25 m) | ≥ 60% | 60/70 (86%) | 36/43 (84%) |
| Đi xuyên người đang ngồi | 99/99 lần | 0 | **5 lần** trong 33 phút: 4 lần kẹt quá bảy giây nên len, 1 lần đang chạy đi trú | 0 |
| Lần đổi việc mỗi người, mỗi 5 phút | 0 | ≥ 1 | ≥ 5,5 | ≥ 2,9 |
| Đi xa năm phút rồi về, gặp lại người còn quanh đấy | 0 | ≥ 70% | 352/352 | 135/135 |
| Người đi bộ dịch nhanh hơn 4 m/s | 1.255 lần/30 phút | 0 | 0 | 0 |
| Thời gian xe đè lên xe khác, chỗ nặng nhất | tới 28% | < 2% | **1,2% đến 2,6%** qua bốn lượt | 0,3% đến 1,0% |
| Người, xe hiện ra hay biến mất trước mắt | tới 168 xe/2 phút | 0 | 0 | 0 |
| Người thấy trong một khung, bốn chỗ phố cổ | 0 đến 1,3 (Nhẹ) | ≥ 3 | 25,1 · 21,1 · 5,5 · 7,7 | 5,5 · 6,6 · **2,0** · 4,0 |
| Khung không có người lẫn xe | 9/11 chỗ quá nửa (Nhẹ) | < 20% | ≤ 1% | Hồ Gươm 6:18: **6% đến 44%** tuỳ lượt; Ngõ Phất Lộc 15 đến 20%; các chỗ khác ≤ 13% |

Số là của bản cuối; chỗ ghi khoảng là qua mấy lượt đo trong ngày trên bốn bản dựng sát nhau. Đo lại bằng `node tools/nguong.mjs --dist=… --q=high|low`. Chữ đậm là chưa đạt. Phần người đổi hướng khi bị xe chạm và đồ thấp có thân chặn nằm trong bài kiểm `body` và `props`.

## Hiệu năng, trước và sau

Hai bản đo liền nhau trên cùng một máy đang rảnh, cùng một kịch bản (`node tools/bench.mjs --dist=… --q=… --size=…`), ngày 22/12/2026.

| | Đẹp 1280×720, trước | Đẹp, bản 5 | Nhẹ 390×844, trước | Nhẹ, bản 5 |
|---|---|---|---|---|
| JS mỗi khung, đứng yên (trung vị / p99) | 1,1 / 2,2 ms | 1,8 / 4,6 ms | 0,7 / 1,2 ms | 1,0 / 2,0 ms |
| JS mỗi khung, chạy xe nhanh (trung vị / p99) | 1,1 / 2,5 ms | 2,1 / 7,7 ms | 0,7 / 2,1 ms | 1,4 / 5,2 ms |
| Khung chậm nhất khi chạy nhanh | 8,4 ms | 29 ms | 6,9 ms | 13,1 ms |
| Lệnh vẽ | 178 | 194 | 55 | 76 |
| Tam giác | 342 nghìn | 411 nghìn | 111 nghìn | 165 nghìn |
| Bộ nhớ JS sau ba vòng | 147 MB | 187 MB | 67 MB | 95 MB |
| Tới lúc chơi được | 42,3 s | 47,9 s | 11,1 s | 14,2 s |
| JavaScript phải tải (nén) | 385 KB | 829 KB | 385 KB | 829 KB |

- Bộ nhớ đứng lại sau vòng thứ hai ở cả bốn lượt, tức là không rò.
- Phần sống tốn thêm chừng 0,3 đến 1 ms mỗi khung trên máy này. Điện thoại tầm trung thường chậm hơn máy này nhiều lần, nên con số thật trên máy phải đo tại chỗ.
- Khung 29 ms là lúc một ô phố mới được nhận vào trong khi phóng nhanh; mức Đẹp còn chỗ để rải việc ấy ra.
- Tổng thư mục game nén còn 3,3 MB, trước là 2,3 MB. Ảnh truyện chỉ tải khi mở tới.
- "Tới lúc chơi được" ở đây chậm vì vẽ bằng phần mềm; chỉ dùng để so hai bản với nhau.

## Ngâm phiên dài

`node tools/soak.mjs --phut=120`: 123 phút chơi liền (chừng hai mươi giờ phố), đi bộ, đi xe, ngồi quán, mưa nắng, nhận chuyện rồi bỏ dở. Mức Vừa.

| | Phút 20 | Phút 123 |
|---|---|---|
| Bộ nhớ JS | 45,2 MB | 50,5 MB |
| Nút DOM | 1.309 | 1.309 |
| Texture | 36 | 37 |
| Geometry (đáy nửa đầu, đáy nửa sau) | 180 | 205 |
| JS mỗi khung | 1,3 ms | 1,1 ms |
| Sổ lưu | 9,2 KB | 34,5 KB |

Không lỗi, không khung nào vỡ, không ai ngồi quá giờ hay đứng kẹt quá hạn đặt ra.
