# Sảnh trước chợ Đồng Xuân: cái gì thật, cái gì tự đặt

## Lấy từ đâu

- Đường bao chợ, hướng quay, phố và hè: dữ liệu OpenStreetMap đã có trong repo từ trước (© những người đóng góp OpenStreetMap, giấy phép ODbL). Vòng này không tải thêm dữ liệu bản đồ.
- Bề rộng ba vòm, chiều sâu sảnh: theo số trong đề của vòng 10. Sảnh là đoạn 8,5 m từ mặt tiền (`zf` = 32) tới lưng sảnh (`zh` = 23,5). Khối nhà phía sau vẫn đặc như cũ.
- Mô hình, hoa văn vải, chất liệu, tiếng động: dựng bằng mã trong repo. Không lấy mô hình, ảnh hay tile của dịch vụ khác.

## Tự đặt, không phải khảo sát

- Cách bày quầy vải, đống hàng, kệ đồ, đèn, cửa cuốn trong sảnh.
- Ba nhân vật: cô bán vải (`s:cho_vai`), chị khách (`s:cho_khach`), chú vác hàng (`s:cho_khuan`), lời họ nói và tiệm vải ở Hàng Ngang.
- Giờ giấc: sảnh có người 6 giờ rưỡi tới 18 giờ, cô ngồi quầy 7 giờ tới 17 giờ 45, nghỉ trưa 12 giờ tới 13 giờ 15, bắt đầu dọn 17 giờ 21. Tách hẳn giờ chợ đêm. **Đừng dùng làm thông tin du lịch.** Mọi số ở một chỗ: `GIO` trong `web/src/sim/cho.js`.

## Kích thước

Gốc ở giữa mặt tiền, `u` dọc mặt tiền, `d` tính từ mép cửa vào trong.

| | |
|---|---|
| Ba vòm | u = −13,75 / 0 / 13,75 m, rộng 5 / 6 / 5 m, tường dày 1,2 m |
| Trong sảnh | 40 × 7,3 m, trần 10 m |
| Tường va chạm | 80 đoạn, đăng ký một lần, dùng chung cho mô hình thật và khối tạm |
| Hàng hoá | 8.403 tam giác vẽ mọi lúc sảnh trong tầm mắt; thêm 2.677 của hai kệ áp lưng tường mặt tiền và lõi cuộn vải, chỉ vẽ khi máy quay trong sảnh hoặc cách mặt tiền dưới 4 m |
| Lối dọc sảnh | đi được suốt giữa ba vòm, rộng hơn 2 m sau khi bày hàng |

## Giữ đầu vải

1. Cô mời khi có đủ cô ở quầy, chị khách đứng xem, Minh đi bộ và rảnh tay. Hai lựa chọn: tấm kẻ sọc và tấm hoa vuông. Không có tấm nào đúng hơn.
2. Chạm một lần (hoặc E) là cầm. Kéo cần hay phím lùi thì vải căng, chạm lần nữa là buông. Lên xe, chụp ảnh, mở bản đồ, đổi giờ, đi xa đều buông êm.
3. Chỉ lúc cô kẹp xong, khi chị khách đã xem, mới ghi `cho.don = { m, ngay, gio }`. Đây là chỗ ghi duy nhất.
4. Từ 9 giờ hôm sau, tiệm ở Hàng Ngang treo đúng tấm ấy và chị khách đứng đó. Không giúp thì tiệm vẫn mở, treo tấm trơn không hoa văn, và chị khách không có mặt. Không có tiền, dấu hay nhiệm vụ nào gắn với việc này.
