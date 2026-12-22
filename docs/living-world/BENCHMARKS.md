# Số đo

Máy dựng: 4 nhân dùng chung, không có GPU, vẽ bằng phần mềm. Khung hình mỗi giây ở đây vô nghĩa; số so được là mili giây JavaScript, lệnh vẽ, tam giác và các phép đếm hành vi. **Chưa đo trên điện thoại thật.**

## Mốc xuất phát: bản trước khi có phần sống

Mười một chỗ, giờ khác nhau, mỗi chỗ một lượt 2 đến 3 phút mô phỏng; bản cũ dùng ngẫu nhiên nên số nhỏ có thể lệch.

| Điều đo | Bản cũ | Ngưỡng nhắm tới ở bản 5 |
|---|---|---|
| Người trong 25 m ngoái lại khi mình bóp còi | 0/380 | ≥ 60% người trong 12 m, trong 1,5 giây |
| Người đi bộ đổi hướng khi bị xe chạm | 0/120 | mọi người |
| Đi xuyên người đang ngồi | 99/99 | 0 |
| Ô đồ vật thấp đi xuyên được | 94% | đồ có thân chặn hoặc lăn |
| Lần đổi việc mỗi 3 phút, mỗi chỗ | 0 | ≥ 1 lần mỗi người mỗi 5 phút |
| Người đi bộ gặp lại sau khi đi xa rồi về | 0 | ≥ 70% theo đúng lịch |
| Người đi bộ dịch nhanh hơn 4 m/s | 1.255 lần/30 phút | 0 |
| Thời gian xe đè lên xe khác | tới 28% (Hàng Bông 17:47) | < 2% |
| Xe biến mất vì đường cụt giả | tới 168 xe/2 phút | 0 trong tầm nhìn |
| Người thấy trong một khung điện thoại (mức Nhẹ) | 0 đến 1,3 | ≥ 3 ở phố cổ ban ngày |
| Khung điện thoại không có người lẫn xe | 9/11 chỗ quá nửa | < 20% |

Ngưỡng do nhóm tự đặt, chưa kiểm là đạt được. Kết quả bản 5 sẽ điền vào cột riêng khi ghép xong.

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
