# Số đo

Máy dựng: 4 nhân dùng chung, không có GPU, vẽ bằng phần mềm. Khung hình mỗi giây ở đây vô nghĩa; số so được là mili giây JavaScript, lệnh vẽ, tam giác và các phép đếm hành vi. **Chưa đo trên điện thoại thật.**

## Hành vi trên phố, trước và sau

Mười một chỗ, giờ khác nhau, mỗi chỗ một lượt 2 đến 3 phút mô phỏng; bản cũ dùng ngẫu nhiên nên số nhỏ có thể lệch.

| Điều đo | Bản cũ | Ngưỡng nhắm tới | Bản 5, mức Đẹp | Bản 5, mức Nhẹ |
|---|---|---|---|---|
| Người nghe còi trong 12 m có phản ứng trong 1,5 giây | 0/380 (trong 25 m) | ≥ 60% | 51/59 (86%) | 31/37 (84%) |
| Đi xuyên người đang ngồi | 99/99 lần | 0 | **4 lần** trong 33 phút, đều là người kẹt quá bảy giây nên len | 0 |
| Lần đổi việc mỗi người, mỗi 5 phút | 0 | ≥ 1 | ≥ 5,6 | ≥ 5,9 |
| Đi xa năm phút rồi về, gặp lại người còn quanh đấy | 0 | ≥ 70% | 350/350 | 134/134 |
| Người đi bộ dịch nhanh hơn 4 m/s | 1.255 lần/30 phút | 0 | 0 | 0 |
| Thời gian xe đè lên xe khác, chỗ nặng nhất | tới 28% | < 2% | 1,8%; năm lượt trong ngày từ 1,2% đến **2,6%** | 1,5% |
| Người, xe hiện ra hay biến mất trước mắt | tới 168 xe/2 phút | 0 | 0 | 0 |
| Người thấy trong một khung, bốn chỗ phố cổ | 0 đến 1,3 (Nhẹ) | ≥ 3 | 25,2 · 21,2 · 5,9 · 7,8 | 5,5 · 6,7 · **2,0** · 3,9 |
| Khung không có người lẫn xe | 9/11 chỗ quá nửa (Nhẹ) | < 20% | ≤ 1% | 0% đến 17%; mấy lượt trước Hồ Gươm lúc 6:18 có lần tới **44%** |

Số là của bản cuối; chỗ ghi khoảng là qua mấy lượt đo trong ngày trên những bản dựng sát nhau. Đo lại bằng `node tools/nguong.mjs --dist=… --q=high|low`. Chữ đậm là chưa đạt. Phần người đổi hướng khi bị xe chạm và đồ thấp có thân chặn nằm trong bài kiểm `body` và `props`.

## Hiệu năng, trước và sau

Hai bản đo trong cùng một ngày, trên cùng một máy đang rảnh, cùng một kịch bản (`node tools/bench.mjs --dist=… --q=… --size=…`), ngày 22/12/2026.

| | Đẹp 1280×720, trước | Đẹp, bản 5 | Nhẹ 390×844, trước | Nhẹ, bản 5 |
|---|---|---|---|---|
| JS mỗi khung, đứng yên (trung vị / p99) | 1,1 / 2,2 ms | 1,6 / 3,8 ms | 0,7 / 1,2 ms | 0,9 / 2,5 ms |
| JS mỗi khung, chạy xe nhanh (trung vị / p99) | 1,1 / 2,5 ms | 1,7 / 5,2 ms | 0,7 / 2,1 ms | 1,2 / 4,3 ms |
| Khung chậm nhất khi chạy nhanh | 8,4 ms | 22 đến 29 ms | 6,9 ms | 10 đến 13 ms |
| Lệnh vẽ | 178 | 194 | 55 | 76 |
| Tam giác | 342 nghìn | 408 nghìn | 111 nghìn | 165 nghìn |
| Bộ nhớ JS sau ba vòng | 147 MB | 188 MB | 67 MB | 95 MB |
| Tới lúc chơi được | 42,3 s | 46,8 s | 11,1 s | 13,5 s |
| JavaScript phải tải (nén) | 385 KB | 830 KB | 385 KB | 830 KB |

- Bộ nhớ đứng lại sau vòng thứ hai ở cả bốn lượt, tức là không rò.
- Phần sống tốn thêm chừng 0,2 đến 0,6 ms mỗi khung (trung vị) trên máy này. Điện thoại tầm trung thường chậm hơn máy này nhiều lần, nên con số thật trên máy phải đo tại chỗ.
- Khung 22 đến 29 ms là lúc một ô phố mới được nhận vào trong khi phóng nhanh; mức Đẹp còn chỗ để rải việc ấy ra.
- Tổng thư mục game nén còn 3,3 MB, trước là 2,3 MB. Ảnh truyện chỉ tải khi mở tới.
- "Tới lúc chơi được" ở đây chậm vì vẽ bằng phần mềm; chỉ dùng để so hai bản với nhau.

## Ngâm phiên dài

`node tools/soak.mjs --phut=120`: 124 phút chơi liền (chừng hai mươi giờ phố), đi bộ, đi xe, ngồi quán, mưa nắng, nhận chuyện rồi bỏ dở. Mức Vừa.

| | Phút 21 | Phút 124 |
|---|---|---|
| Bộ nhớ JS | 45,7 MB | 49,8 MB |
| Nút DOM | 1.307 | 1.298 |
| Texture | 36 | 37 |
| Geometry (đáy nửa đầu, đáy nửa sau) | 177 | 197 |
| JS mỗi khung | 1,0 ms | 1,1 ms |
| Sổ lưu | 11,0 KB | 34,2 KB |

Không lỗi, không khung nào vỡ, không ai ngồi quá giờ hay đứng kẹt quá hạn đặt ra.

## Trục Hồ Gươm, trước và sau (24/12/2026)

Bản mốc `a064937` và bản mới, đo xen kẽ từng lượt trên cùng máy đang rảnh, mỗi cấu hình ba lần, ba vòng chạy nhanh; bảng ghi trung vị. Vẽ bằng phần mềm SwiftShader, khung nhìn 390×844 là cửa sổ giả lập: **không suy ra khung hình trên điện thoại từ các số này.**

`node tools/bench.mjs --dist=… --q=… --size=… --laps=3 [--at=122.5,-270.5]`

| | Phố cổ, Đẹp | Phố cổ, Nhẹ | Băng qua hồ, Đẹp | Băng qua hồ, Nhẹ |
|---|---|---|---|---|
| JS mỗi khung, đứng yên, trung vị | 2,9 → 2,7 ms | 1,6 → 1,7 | 2,9 → 3,0 | 1,6 → 1,7 |
| như trên, p99 | 6,8 → 5,8 | 3,2 → 3,8 | 7,1 → 7,9 | 3,6 → 3,7 |
| JS mỗi khung, chạy nhanh, trung vị | 2,9 → 2,8 | 2,0 → 1,9 | 2,4 → 2,6 | 1,8 → 1,8 |
| như trên, p99 | 9,3 → 9,4 | 6,4 → 6,1 | 8,1 → 9,1 | 5,8 → 5,9 |
| Khung chậm nhất trong ba lượt | 40,9 → 41,9 | 25,1 → 31,0 | 33,5 → 27,7 | 21,4 → 20,4 |
| Khoảng cách hai khung vẽ | 804 → 797 | 110 → 121 | 1196 → 1095 | 184 → 190 |
| Khung hình đầu tiên | 16,8 → 17,2 s | 12,4 → 12,9 | 19,5 → 18,1 | 13,3 → 13,6 |
| Nạp xong mọi ô quanh người chơi | 48,6 → 47,4 s | 14,1 → 14,5 | 63,3 → 58,3 | 14,9 → 15,3 |
| Bộ nhớ JS cao nhất | 269 → 274 MB | 173 → 175 | 258 → 262 | 162 → 166 |
| Sau vòng một → sau vòng ba, bản mới | 190 → 191 MB | 96 → 97 | 185 → 186 | 98 → 99 |

- Tải trước khi chơi được: 2.669 → 2.683 KB nén (+14 KB). Lại gần Hồ Gươm không tải thêm byte nào: công trình nạp cùng lúc với các công trình khác.
- Cả thư mục game nén: 3.310 → 3.324 KB. Đây là tổng thư mục, không phải số phải tải lúc mở.
- Chênh lệch JS nằm trong dao động giữa các lượt của cùng một bản, trừ p99 ở tuyến băng qua hồ mức Đẹp: ba lượt cũ 7,8 · 8,1 · 9,0, ba lượt mới 7,9 · 9,1 · 9,5. Có thể tăng nhẹ, chưa đủ lượt để chắc.
- `calls` và `tris` của bench.mjs lấy từ đúng một khung. Mức Đẹp cứ hai khung mới vẽ bóng đổ một lần, nên cùng một bản có lượt ra 194, có lượt ra 255. Muốn so lệnh vẽ thì dùng bảng dưới.
- Loạt này đo trước ba chỉnh sửa nhỏ cuối: hạ sáng bóng nước ban đêm, bớt gờ mái ở nhà kiểu Pháp, thay ảnh truyện số 7 (lớn hơn 1 KB). Chưa đo lại thời gian sau đó.

Lệnh vẽ và tam giác, đứng yên cùng máy quay, không kể người và xe vì hai lượt không bao giờ đông giống hệt nhau (`node tools/ho_guom_check.mjs anh <thư mục> … --vang`):

| Góc | Nhẹ | Đẹp, khung không vẽ bóng đổ | Đẹp, khung có vẽ bóng đổ |
|---|---|---|---|
| Hoàng hôn cạnh Tháp Bút | | +2 lệnh, +17.614 | +4, +35.228 |
| Bờ bắc nhìn cầu (nặng nhất) | | +2, +17.614 | +4, +35.228 |
| Bờ hồ nhìn đình | +2, +17.830 | +2, +17.614 | +4, +35.228 |
| Trong nghi môn | +2, +17.614 | +2, +17.614 | +4, +35.228 |
| Thấp cạnh cầu | +2, +18.148 | +2, +15.272 | +4, +32.886 |
| Sát cửa giả nghi môn nội | +2, +17.830 | +3, +54.212 | **+5, +71.826** |

Góc cuối nhảy cao vì một ô phố bên cạnh lọt vào rìa khung nhìn, ô ấy nay có hộp bao rộng hơn; tổng ở đó 404 nghìn, thấp hơn góc nặng nhất (448 nghìn). Tính cả người và xe thì chênh lệch dao động theo đám đông: có góc giảm 34 nghìn, có góc tăng 68 nghìn ở khung vẽ bóng đổ.

## Vòng 7: từ quảng trường tới kem Tràng Tiền (25/12/2026)

- Bản mốc: `6dd8271`, mã băm `db2e5110602f`. Bản cuối: `ab02a89`, mã băm `94d00baafa38`. Mã băm do `node tools/ban_dung.mjs <thư mục dist>` tính.
- Vẽ bằng phần mềm SwiftShader, 4 nhân, không có card đồ hoạ: **không suy ra khung hình trên điện thoại từ các số này.**
- Đủ từng góc, từng lượt: [vong-7/so-do.json](vong-7/so-do.json).

### Lệnh vẽ và tam giác

29 góc dọc tuyến, cùng máy quay ở hai bản. Trong ngoặc là chênh so với vòng 6. Trần: Nhẹ +8 lệnh, +20.000 tam giác; Đẹp +18 lệnh, +60.000. **Mọi góc đều trong trần.**

| Cách đo | Nhiều lệnh nhất | Tăng lệnh nhiều nhất | Nhiều tam giác nhất | Tăng tam giác nhiều nhất |
|---|---|---|---|---|
| Nhẹ, không người | `qt_bac` 82 (+2) | `hoa_phong_gan` +4 (tổng 78) | `bd_xa` 204.362 (−3.036) | `qt_bac` +14.457 (tổng 170.335) |
| Đẹp, không người, khung không bóng | `qt_bac` 189 (+6) | `qt_bac` +6 (tổng 189) | `qt_bac` 361.114 (+29.311) | `qt_bac` +29.311 (tổng 361.114) |
| Đẹp, không người, khung có bóng | `qt_bac` 240 (+7) | `bd_xa` +8 (tổng 234) | `nha_hat` 582.894 (+23.600) | `qt_bac` +38.657 (tổng 575.909) |
| Đẹp, có người, khung không bóng | `qt_bac` 217 (+5) | `hoang_hon` +5 (tổng 208) | `qt_bac` 563.262 (+8.982) | `qt_dong` +22.782 (tổng 440.525) |
| Đẹp, có người, khung có bóng | `qt_bac` 285 (+5) | `bd_xa` +8 (tổng 282) | `nha_hat` 958.658 (−18.342) | `qt_dong` +53.641 (tổng 800.291) |

`node tools/ho_guom_check.mjs anh <thư mục> --dist=<bản> --q=low|high --size=640x360 --vang` (bỏ `--vang` là kể cả người và xe).

- Có người thì chênh lệch lẫn cả dao động của đám đông: `bd_nguoc` giảm 123.208 không phải nhờ tối ưu. Muốn biết công trình mới tốn bao nhiêu thì đọc dòng không người.
- Góc `qt_dai` lệch máy quay tới 2 m giữa hai bản, vì mặt bằng quảng trường khác đi. Con số ở góc ấy chỉ gần đúng.

### Vào chơi

| | Nhẹ 390×844, 9 lượt | Đẹp 1280×720, 5 lượt |
|---|---|---|
| Nút Bắt đầu bấm được | 10,81 → 10,92 s (+1,0%) | 13,59 → 13,20 s (−2,9%) |
| Điều khiển được | 11,21 → 11,29 s (+0,7%) | 15,35 → 15,06 s (−1,9%) |

`node tools/vao_choi.mjs --dist=<cũ>,<mới> --q=low --lan=9`. Hai bản đo xen kẽ, đảo thứ tự sau mỗi lượt. Trần là +10%.

Dữ liệu phải tải trước khi điều khiển được: 2.683 → 2.704 KB nén (**+21 KB**, trần 150). Cả thư mục game: 3.323 → 3.344 KB, là tổng thư mục chứ không phải số phải tải lúc mở.

### Chạy nhanh ba vòng

Trung vị. Tuyến phố sáu lượt mỗi bản, tuyến hồ ba lượt. Ba lượt đầu của tuyến phố và cả tuyến hồ đo ở bản `1c6deddf`, trước lần sửa người né máy quay; ba lượt sau của tuyến phố đo ở bản `55967f32`, chỉ khác bản cuối ở màu và pháp tuyến của lõi tán cây. Các số này không đo lại trên bản cuối.

| | Phố, Đẹp | Phố, Nhẹ | Băng qua hồ, Đẹp | Băng qua hồ, Nhẹ |
|---|---|---|---|---|
| JS đứng yên, p50 (ms) | 3,2 → 3,4 | 1,8 → 2 | 2,7 → 2,8 | 1,9 → 1,9 |
| JS đứng yên, p99 | 6,4 → 6,8 | 4,2 → 4,2 | 6,4 → 6 | 3,9 → 4 |
| JS chạy nhanh, p50 | 3,4 → 3,1 | 2,2 → 2,3 | 2,4 → 2,4 | 1,9 → 1,8 |
| JS chạy nhanh, p99 | 10,5 → 10,1 | 7,3 → 7 | 8,4 → 7,9 | 5,9 → 5,4 |
| Khung hình đầu tiên (s) | 16,4 → 16,5 | 12,3 → 13,6 | 17,1 → 16,8 | 12,3 → 12,7 |
| Nạp xong mọi ô quanh người chơi (s) | 46,9 → 46,1 | 14,0 → 15,3 | 52,8 → 51,4 | 13,7 → 13,9 |
| Bộ nhớ JS sau vòng ba (MB) | 189 → 192 | 97 → 99 | 186 → 189 | 99 → 102 |
| Bộ nhớ JS cao nhất | 269 → 277 | 172 → 176 | 260 → 266 | 161 → 159 |

`node tools/bench.mjs --dist=<bản> --q=… --size=… --laps=3 [--at=122.5,-270.5]`

- Phố mức Nhẹ: khung đầu tiên chậm hơn 10,7%, nạp xong mọi ô chậm hơn 9,6%. Ba lượt sau, đảo thứ tự hai bản, thì còn 6,3% và 5,2%. Hai mốc này đến sau lúc điều khiển được. Có thể chậm hơn thật, các lượt còn chồng lên nhau nên chưa chắc.
- JS chênh trong dao động giữa các lượt của cùng một bản.
- Bộ nhớ sau vòng ba tăng 2 đến 3 MB và không phình theo vòng.

## Vòng 8: từ Hàng Đào lên chợ Đồng Xuân (26/12/2026)

- Bản mốc: `b600aeb`, mã băm `94d00baafa38`. Bản cuối: mã băm `55452eb00043`. Lệnh vẽ đo ở bản `0af141c5bc4e`, khác bản cuối ở hai chỗ không thuộc phần vẽ: chỗ đứng khi đi nhanh tới đền Bạch Mã (một toạ độ trong `places.json`) và cách ô tô vòng qua người đứng yên (`traffic-flow.js`).
- Vẽ bằng phần mềm SwiftShader, 4 nhân, không có card đồ hoạ: **không suy ra khung hình trên điện thoại từ các số này.** Không hạ DPR, FOV, tầm nhìn hay dân số.
- Đủ từng góc, từng lượt: [vong-8/so-do.json](vong-8/so-do.json).

### Lệnh vẽ và tam giác

46 góc: 29 góc của vòng 7 và 17 góc mới. Nhẹ 960×540, Đẹp 1280×720. Trong bảng là [lệnh vẽ, tam giác] vòng 7 → vòng 8. Trần: Nhẹ +8 lệnh, +20.000 tam giác; Đẹp +18 lệnh, +60.000 kể cả bóng đổ.

| Cách đo | Nặng nhất | Tăng tam giác nhiều nhất | Tăng lệnh nhiều nhất | Tổng 46 góc |
|---|---|---|---|---|
| Nhẹ, cảnh không người | `hang_dao_ve` 77, 336.913 → 77, 346.645 | `hang_ngang_ve` +10.191 | `cho_dem_mua` +3 | 3.163, 6,38 triệu → 3.175, 6,51 triệu |
| Nhẹ, cả khung | `hang_dao_ve` 107, 394.948 → 107, 404.648 | `cho_dem_cho` +12.940 | `cho_ket` +3 | 4.374, 8,68 triệu → 4.385, 8,84 triệu |
| Đẹp có bóng, cảnh không người | `hang_duong_ve` 221, 738.167 → 221, 756.463 | `hang_ngang_ve` +20.639 | `cho_dem_mua` +5 | 9.673, 21,96 triệu → 9.694, 22,25 triệu |
| Đẹp có bóng, cả khung | `hang_duong_ve` 275, 1.052.443 → 275, 1.071.819 | `kem` **+114.820** | `cho_dem_ve` +6 | 11.982, 32,03 triệu → 12.000, 32,55 triệu |

**Cảnh dựng nằm trong trần ở mọi góc, mọi mức. Khung đủ người và xe ở mức Đẹp vượt trần tại hai góc.** Cả hai đã đối chứng:

- `kem` +114.820. Góc nền không hợp lệ: ở vòng 7 điểm đứng nằm trong một căn nhà vẽ lệch giữa đường, phố chỉ sinh 35 người thay vì 84. Dời 16 m ra ngoài (`kem_ngoai`): 666.659 → 662.155.
- `hang_ngang` +62.216, quá trần 2.216. Lúc chụp có thêm mấy người đi ngang. Lấy 14 thời điểm mỗi bản: trung vị 848.555 → 879.434 (+30.879), trong khi riêng bản cũ đã dao động từ 792.598 tới 894.742.

`node tools/ho_guom_check.mjs anh <thư mục> --dist=<bản> --q=low|high --vang=nguoi` và `node tools/do_nguoi.mjs --dist=<cũ>,<mới> --goc=…`.

### Chợ đêm

| Góc, cảnh không người | Nhẹ | Đẹp có bóng |
|---|---|---|
| `cho_dem` (đầu chợ) | +2 lệnh, +6.436 | +4, +15.970 |
| `cho_dem_ve` (nhìn ngược) | +2, +6.221 | +4, +7.637 |
| `cho_dem_mua` (mưa) | +3, +7.598 | +5, +18.060 |
| `cho_dem_cho` (gần chợ Đồng Xuân) | +3, +3.284 | +4, +5.712 |

### Tải về, thời gian vào chơi, CPU

Đo ở bản cuối `55452eb00043`, xen kẽ với bản vòng 7, máy không chạy việc khác.

- **Tải về:** cả bản dựng nén gz 3.413.951 → 3.425.619 byte, thêm 11,7 KB (mức cho phép 150 KB).

| Thời gian tới lúc điều khiển được, trung vị 3 lượt | Vòng 7 | Vòng 8 | Chênh |
|---|---|---|---|
| Nhẹ, 390×844 | 11.639 ms | 11.610 ms | −0,2% |
| Đẹp, 1280×720 | 14.797 ms | 14.880 ms | +0,6% |

| JavaScript mỗi bước game, trung vị 5 lượt | Trung vị | p95 | p99 |
|---|---|---|---|
| Chợ mở lúc 18:00, Nhẹ | 1,1 → 1,2 ms | 2,9 → 2,9 | 5,6 → 5,1 |
| Chợ mở lúc 18:00, Đẹp | 2,2 → 2,1 | 5,2 → 4,7 | 7,9 → 7,4 |
| Quay đầu xe ở Hàng Đường, Nhẹ | 1,2 → 1,2 | 3,6 → 3,5 | 6,9 → 6,2 |
| Quay đầu xe ở Hàng Đường, Đẹp | 2,1 → 2,0 | 5,1 → 4,7 | 8,7 → 7,5 |

Chênh lệch CPU nằm trong mức dao động giữa các lượt, không coi là nhanh hơn hay chậm hơn. Máy đo không có card đồ hoạ: các số này chỉ để so hai bản, không nói gì về điện thoại.

Lệnh: `node tools/vao_choi.mjs --dist=<cũ>,<mới> --q=low --size=390x844 --lan=3` và `node tools/do_cpu.mjs --dist=<cũ>,<mới> --q=low --lan=5`. Số đầy đủ: [vong-8/so-do.json](vong-8/so-do.json).

## Vòng 9: chuyến đầu tiên của người mới (26/12/2026)

Vòng 8 `55452eb0…` so với vòng 9 `0536cf4c…`. Sau đó bản `21c51e6e…` đổi cách la bàn nhớ lối, chữ trên ô ghim và bộ đo, không đổi mã vẽ hay đồ đạc; phần đo lại trên bản này ở cuối mục. Bản cuối `452f04a4…` chỉ khác hai dòng luật đi và gỡ xe trong `traffic-flow.js`, không đổi mã vẽ, giao diện hay la bàn, nên không đo lại góc nhìn. **Máy dựng không có card đồ hoạ (SwiftShader). Chưa đo trên điện thoại thật**, đừng suy ra tốc độ điện thoại từ bảng này. Số từng góc ở [vong-9/so-do.json](vong-9/so-do.json).

82 góc, gồm cả góc cũ và góc phố cổ, chợ đêm. Trần: Nhẹ +8 lệnh, +20.000 tam giác; Đẹp có bóng +18 lệnh, +60.000. **Không góc nào vượt.**

| Cách đo | Tăng tam giác nhiều nhất | Tăng lệnh nhiều nhất | Tổng 82 góc |
|---|---|---|---|
| Nhẹ, cảnh không người | `hang_dao_ve` +12.319 | `giua_cau_bo` +3 | 5.671, 10.787.326 → 5.672, 10.848.223 |
| Nhẹ, cả khung | `hang_dao_ve` +12.547 | `thap_but` +3 | 7.677, 14.515.250 → 7.686, 14.579.754 |
| Đẹp có bóng, cảnh không người | `hang_dao_ve` +24.666 | `ra_pho` +3 | 17.348, 36.242.518 → 17.351, 36.409.698 |
| Đẹp có bóng, cả khung | `hang_ngang` +24.740 | `ra_pho` +3 | 21.174, 51.288.626 → 21.166, 51.404.324 |

Hai góc vòng 8 từng vượt trần, thêm hai góc nặng nhất, mức Đẹp, 14 thời điểm mỗi bản, ghép cặp cùng thời điểm:

| Góc | Trung vị vòng 8 → vòng 9 | Cặp tăng nhiều nhất |
|---|---|---|
| `kem` | 729.168 → 723.578 | +12.328 |
| `kem_ngoai` | 679.524 → 680.278 | +15.394 |
| `hang_ngang` | 861.683 → 905.650 | +54.108 |
| `hang_dao_ve` | 995.563 → 1.025.981 | +52.944 |

Hai góc phố chỉ còn cách trần chừng 6.000 tam giác ở thời điểm xấu nhất. Vòng sau thêm đồ ở Hàng Ngang hay Hàng Đào thì phải bớt chỗ khác.

| Mục | Vòng 8 | Vòng 9 | Trần |
|---|---|---|---|
| Tải bắt buộc, nén gzip | 1.683.992 byte | 1.688.120 byte (+4,0 KiB) | +150 KiB |
| Tới lúc điều khiển được, Nhẹ 390×844, trung vị 3 lượt xen kẽ | 11.103 ms | 11.252 ms (+1,3%) | +10% |
| Tới lúc điều khiển được, Đẹp 1280×720 | 14.578 ms | 14.372 ms (−1,4%) | +10% |
| CPU p95 lúc mở chợ, Nhẹ / Đẹp | 2,6 / 4,3 ms | 2,7 / 4,5 ms | |
| CPU p99 lúc quay xe, Nhẹ / Đẹp | 6,4 / 7,5 ms | 6,7 / 7,3 ms | |
| Sau ba vòng phố: hình, ảnh, ô đi được | | 101, 20, 62: vòng ba bằng vòng một | không tăng |
| Bộ đo `?qc=r9` | | 3,9 KB nén, chỉ tải khi bật | |
| Dựng lưới đường cho la bàn | | 36 ms một lần, mỗi lần hỏi 1 tới 4 ms | |
| Một ô phố tới sau khi xin, chạy đúng tốc độ thật | | trung vị 112 ms, lâu nhất 136 ms | |

**Đo lại trên bản `21c51e6e…`, so với vòng 8.** Bảy góc trên tuyến hoặc gần trần nhất, một thời điểm:

| Cách đo | Tăng tam giác nhiều nhất | Tăng lệnh nhiều nhất | Vượt trần |
|---|---|---|---|
| Nhẹ, không người / cả khung | `hang_dao_ve` +12.243 / +12.243 | 0 / 0 | không |
| Đẹp có bóng, không người / cả khung | `hang_dao_ve` +24.684 / +23.220 | 0 / 0 | không |

| Mục | Vòng 8 | Bản `21c51e6e…` |
|---|---|---|
| Tới lúc điều khiển được, Nhẹ 390×844 | 11.120 ms | 11.170 ms (+0,4%) |
| Tới lúc điều khiển được, Đẹp 1280×720 | 14.333 ms | 14.303 ms (−0,2%) |
| JS và CSS nén, không kể bộ đo | 897.772 byte | 902.489 byte (+4,6 KiB) |
| Bộ đo `?qc=r9` | | 4,6 KB nén, chỉ tải khi bật |
| Tìm lối la bàn | | lần đầu 44 tới 47 ms gồm dựng lưới, các lần sau lâu nhất 1,8 ms |

Lệnh: `node tools/do_loi.mjs` cho la bàn; `node tools/ho_guom_check.mjs anh <thư mục> --dist=<bản> --q=low|high --vang=nguoi` rồi `node tools/so_goc.mjs <thư mục log> low|high`; `do_nguoi.mjs`, `vao_choi.mjs`, `do_cpu.mjs` như vòng 8.

## Vòng 10: đi vào chợ Đồng Xuân (31/12/2026)

Vòng 9 `690fd448…` so với vòng 10 `b2b6119d…`. Bản cuối của vòng 10 là `e95cc38c…`, chỉ khác hai dòng CSS của nút mời: mã JS và mô hình so từng tệp giống hệt, nên các số vẽ dưới đây không đo lại; tải nén đo lại lệch 4 byte. **Máy dựng không có card đồ hoạ (SwiftShader). Chưa đo trên điện thoại thật**, đừng suy ra tốc độ điện thoại từ bảng này. Số từng góc ở [vong-10/so-do.json](vong-10/so-do.json).

82 góc cũ, một thời điểm mỗi góc. Trần: Nhẹ +8 lệnh, +20.000 tam giác; Đẹp có bóng +18 lệnh, +60.000. **Không góc nào vượt.**

| Cách đo | Tăng tam giác nhiều nhất | Tăng lệnh nhiều nhất | Tổng 82 góc |
|---|---|---|---|
| Nhẹ, cảnh không người | `cho_cua` +9.749 | +2 | 5.666, 10.847.869 → 5.682, 10.895.167 |
| Nhẹ, cả khung | `cho_cua` +17.849 | +2 | 7.671, 14.522.456 → 7.684, 14.603.179 |
| Đẹp có bóng, cảnh không người | `cho_cua` +11.089 | +3 | 17.354, 36.409.868 → 17.370, 36.473.784 |
| Đẹp có bóng, cả khung | `cho_cua` +22.199 | +3 | 21.186, 51.570.490 → 21.177, 51.519.066 |

Bốn góc gần chợ, 14 thời điểm mỗi bản, ghép cặp cùng thời điểm:

| Góc | Trung vị vòng 9 → vòng 10 | Mức tăng giữa | Cặp tăng nhiều nhất |
|---|---|---|---|
| `cho_cua`, Nhẹ | 153.569 → 166.646 | +16.503 | **+21.668** |
| `cho_ket`, Nhẹ | 141.243 → 156.988 | +16.772 | +19.366 |
| `dong_xuan`, Nhẹ | 215.233 → 225.800 | +10.230 | +17.329 |
| `dong_xuan_ve`, Nhẹ | 140.461 → 150.430 | +11.174 | +15.130 |
| `cho_cua`, Đẹp | 734.945 → 771.798 | +35.695 | +52.641 |
| `cho_ket`, Đẹp | 820.098 → 838.951 | +26.093 | +35.355 |

Ba trong 56 cặp mức Nhẹ vượt 20.000, đều ở `cho_cua`. Riêng bản vòng 9 ở góc ấy đã tự dao động từ 144.538 tới 163.163 vì người qua lại. Phần vòng này thêm vào, không kể người qua đường, là 9.749; còn lại là ba người của chợ và người đi ngang. **Góc này sát trần, vòng sau thêm đồ trước chợ thì phải bớt chỗ khác.**

Bảy góc mới trong và ngoài cửa sảnh không có gì để so, vì vòng 9 chỗ đó là khối đặc. Trần tuyệt đối đặt theo góc phố đông đã có:

| Mức | Góc nặng nhất | Trần |
|---|---|---|
| Nhẹ | 99 lệnh (`ngoai_nhin_vao`); 158.986 tam giác (`trong_nhin_ra`) | 150; 330.000 |
| Đẹp | 289 lệnh (`ngoai_nhin_vao`); 821.078 tam giác (`doc_sanh_trai`) | 330; 1.120.000 |

| Mục | Vòng 9 | Vòng 10 | Trần |
|---|---|---|---|
| Tải cả bản dựng, nén gzip | 3.436.418 byte | 3.460.627 byte (+23,6 KiB) | +150 KiB |
| Tới lúc điều khiển được, Nhẹ 390×844, trung vị 5 lượt xen kẽ | 10.654 ms | 11.145 ms (+4,6%) | +10% |
| Tới lúc điều khiển được, Đẹp 1280×720, trung vị 3 lượt xen kẽ | 13.624 ms | 14.004 ms (+2,8%) | +10% |
| Năm vòng ra vào và đi xa, mức Nhẹ: hình; ảnh; tường; vật trong cảnh | | 63, 71, 70, 71, 70; 27; 80; 133 | không tăng |
| Như trên, mức Đẹp | | 255, 267, 260, 267, 262; 42; 80; 133 | không tăng |
| Tiếng xe nền, ngoài phố → trong sảnh | | 0,1185 → 0,0298 | |
| Tiếng mưa đường; mưa gõ mái tôn trong sảnh | | 0,34 → 0,17; 0,36 | |

Lệnh: `ho_guom_check.mjs anh … --vang=nguoi` rồi `so_goc.mjs` (công cụ này tách khung có bóng và không bóng, đừng so thẳng cột `calls`); `do_nguoi.mjs`, `vao_choi.mjs` như vòng 9; `dong_xuan_r10.mjs ngan_sach am_thanh`, thêm `--q=high` cho mức Đẹp.
