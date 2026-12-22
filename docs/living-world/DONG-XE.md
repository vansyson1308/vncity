# Dòng xe

Mã: `web/src/sim/mang.js` (mạng đường, tìm đường, đèn), `web/src/actors/traffic-trips.js` (việc, nơi đi, nơi đến), `traffic-flow.js` (nghĩ và chạy, không three.js), `traffic.js` (vẽ), `traffic-lights.js` (cột đèn).

## Một chiếc xe

- Hiện ra giữa đường nhưng có lai lịch: `viec`, `tu`, `toi`, `dang`. Bốc việc theo giờ, tìm đường thật (A*) tới nơi đến, rồi chọn nơi đi sao cho chỗ đang chạy nằm hợp lý ở giữa. Quãng đã qua không tính.
- Gần nửa số xe có lộ trình ghé ngang một phố trong 120 m quanh người chơi, miễn không vòng quá xa. Đừng dồn cả vào một phố: đã thử, nút kế bên kẹt cứng.
- Ga và phanh theo IDM. Lách bằng bảy vị trí ngang cách nhau 0,55 m. Hai quãng đường sắp cắt nhau thì ai có vé nhỏ hơn đi trước, người kia lăn chậm lại cho vừa kịp.
- Vé chốt khi còn 20 m tới nút giao đã gộp. Lối ra đang tắc thì ô tô và phần lớn xe máy dừng trước vạch.
- Nghĩ 20 lần mỗi giây khi có người trước mặt, 10 lần trong 45 m, thưa dần ra xa.
- Hiện ra và biến mất chỉ khi khuất mắt, hoặc xa hơn 160 m thì lớn dần lên.

## Dùng từ hệ khác

- `traffic.hazard(x, z, r, giây, from, who)`: cả dòng né một chỗ. Gọi lại đúng chỗ thì gia hạn, `giây = 0` thì dọn.
- `traffic.scare(x, z, fx, fz)`, `countNear(x, z, r)`, `trap()`, `edges`, `nodes`, `honks`, `touch`, `train`, `rain`, `coat`: như cũ. `a.coat` nay là `null` khi chưa mặc áo mưa.
- Phát lên `sim.bus`: `coi_xe`, `suyt`, `va`, `bat_nuoc`. `who` là `xe:<số>`, `from` là sự kiện đã đẻ ra vật cản nếu có.
- Đọc: `crowd.people`, `sim.by.fauna` (`near` hoặc `list`), `sim.by.props.near/push`, `sim.surface`. Hệ nào chưa có thì bỏ qua.

## Đèn giao thông là suy đoán

Bản đồ gốc không ghi chỗ nào có đèn. Mã đoán từ cấp đường: hai trục từ tertiary trở lên cắt nhau, ít nhất một trục secondary. Rồi bỏ tay những chỗ đáng ngờ, mỗi chỗ ghi lý do trong `NO_LIGHT` ở `mang.js` (quanh Ba Đình, dọc đê, gầm cầu, phố nhỏ ra hồ). Còn 44 nút, 135 cột.

Pha 64 giây, vàng 3 giây, đỏ cả hai phía từ 2 giây, nháy vàng từ 23 giờ tới 5 giờ: đều là số đoán. Hướng nào không có chỗ dựng cột thì coi như không có đèn, nên không xe nào dừng vì một cái đèn vô hình.

Cần người Hà Nội xem lại trước hết: Điện Biên Phủ cắt Trần Phú và cắt Hoàng Diệu (ba pha, tách một trục cho khỏi kẹt), Hàng Khay cắt Lê Thái Tổ, Hùng Vương cắt Trần Phú, Yên Phụ cắt Hàng Đậu. Thêm hay bỏ nút thì sửa `NO_LIGHT`.

## Những số khác cũng là đoán

Bảng việc theo giờ (`shares`), tỉ lệ người sống ngoài khung bản đồ (0,42), năm cổng trường không có tên trong dữ liệu (`TRUONG`), chỗ xe ôm đợi khách.

## Kiểm

- `node tools/traffic_check.mjs`: năm nút, qua đường, vật cản, đêm khuya, sự kiện, bộ nhớ, tất định. Số của mã cũ nằm ở `tools/traffic_before.json`.
- `node tools/traffic_live.mjs thu`: chơi thử trong trình duyệt. `node tools/traffic_live.mjs anh <thư mục>`: chụp ảnh.
