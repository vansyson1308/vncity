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

## Hiệu năng của mốc xuất phát

| | JS trung vị | Lệnh vẽ | Tam giác |
|---|---|---|---|
| Mức Đẹp, 1280×720 | 1,2 đến 1,6 ms | 198 đến 246 | 355 đến 809 nghìn |
| Mức Nhẹ, 390×844 | 0,9 đến 1,0 ms | 54 đến 71 | 49 đến 198 nghìn |
