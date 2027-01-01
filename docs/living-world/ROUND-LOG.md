# Sổ vòng

Mỗi vòng làm xong thì nối thêm vào đây. Một dòng là một lỗi có thật: tái hiện được, có nguyên nhân đã chứng minh, có bài kiểm giữ lại. Lệnh chạy từ `web/`; bài nào cần trình duyệt thì `npm run build` trước.

Vòng 6 là PR 28 (`6dd8271`), vòng 7 bắt đầu từ đúng bản đó.

## Bài học từ vòng 6

| Vòng | Lỗi thực tế | Cách tái hiện | Nguyên nhân đã chứng minh | Thay đổi | Bài giữ lại | Kết quả cuối | Áp dụng cho vòng tới |
|---|---|---|---|---|---|---|---|
| R6 | **Điểm chỉ dẫn.** Cột sáng đền Ngọc Sơn mọc lên giữa mái tả vu, đứng ngoài sân không biết đi đâu | `node tools/moc_test.mjs --du-lieu=<places.json của 6dd8271>`: chân cột (23,8; −221,3) nằm trong nhà | Một toạ độ gánh hai việc: chỗ chỉ đường và tâm vùng nhận dấu. Dựng xong ngôi đền thì chỗ ấy thành trong nhà | Tách mốc chỉ đường (`g` trong `places.json`) khỏi tâm nhận dấu; la bàn, khoảng cách, cột sáng cùng đọc `game/moc.js` | `moc_test.mjs`, chạy trong CI | ~~Cả 44 mốc đứng được, không cắt mái, nối ra phố.~~ **Đính chính ở vòng 8, 26/12/2026:** câu này sai. Bản phát hành `b600aeb` in 27 mốc đạt và 17 mốc nằm trong danh sách ngoại lệ (`tools/mau/moc_can_xem.json`); chỉ có 44 vùng nhận dấu và 44 chỗ đi nhanh là đạt đủ. Bản vòng 8: 30 mốc đạt, 14 ngoại lệ. Bản lưu cũ giữ nguyên dấu | Dựng nhà lên bản đồ xong phải chạy lại `moc_test`. "Có chỗ đứng gần đó" không phải là "mốc đặt đúng" |
| R6 | **Kiểm đường đi theo giây đồng hồ thật.** Bài đi bộ lúc đạt lúc hỏng tuỳ máy bận hay rảnh | Chạy hai bài trình duyệt cùng lúc trên máy không có card đồ hoạ | Máy chậm thì một giây thật chỉ được vài bước mô phỏng; bài hết giờ khi Minh mới đi nửa đường | Bài đi bộ đếm bước mô phỏng (`__step`), giới hạn theo số bước | `ho_guom_check.mjs di`, `bo_ho_r7.mjs tuyen` | Cùng một tuyến ra cùng quãng đường, chênh 1 m, dù máy bận | Mọi bài đi, lái, chờ đều đếm bước. Giây thật chỉ dùng cho thứ người chơi đọc (thẻ, lời thoại) |
| R6 | **Tầm nhìn phải xét ở máy quay thật.** Toạ độ "đẹp" trên bản đồ, đứng vào thì chỉ thấy lá | Đứng ở sân đông đền hoặc chỗ ngắm Tháp Rùa | Kiểm bằng tia thẳng từ mắt nhân vật, trong khi máy quay ở sau lưng 4 m, đã bị đẩy vì va chạm, và tán cây không nằm trong va chạm | Đo bằng điểm ảnh ở máy quay sau va chạm | `bo_ho_r7.mjs nhin`, `rua`, `doan` | Xem các dòng R7 dưới | Góc nào hứa cho người chơi thì đếm điểm ảnh ở góc ấy |
| R6 | **Góc nặng nhất không phải góc tăng nhiều nhất.** Báo cáo ghi góc nặng nhất tăng 35.228 tam giác, trong khi góc sát nghi môn nội tăng 71.826 | `ho_guom_check.mjs anh … --vang` cho hai bản rồi trừ từng góc | Ô phố bên cạnh lọt vào rìa khung vì hộp bao rộng hơn | Báo cả hai góc, trừ từng cặp cùng toạ độ, tách khung có và không vẽ bóng đổ | `ho_guom_check.mjs anh` ghi `khong`, `bong`, `tinh` cho từng góc | Bảng vòng 7 ở [BENCHMARKS.md](BENCHMARKS.md) có đủ hai cột | Đừng lấy một góc làm đại diện |

## Phát hiện của vòng 7

| Vòng | Lỗi thực tế | Cách tái hiện | Nguyên nhân đã chứng minh | Thay đổi | Bài giữ lại | Kết quả cuối | Áp dụng cho vòng tới |
|---|---|---|---|---|---|---|---|
| R7 | Xuống xe sát mép hồ thì Minh đứng dưới nước | `node tools/qc_bo_ho.mjs` trên 6dd8271: 48/48 lần quay về phía hồ đều ướt chân | `toggleBike` luôn đặt người sang một phía cố định, không hỏi phía ấy là gì | Tính chỗ đứng trước, đạt mới đổi trạng thái; vây kín thì giữ nguyên người và xe, báo ngắn | `qc_bo_ho.mjs`, `xuong_xe_test.mjs` trong CI | 0/48 ướt, 48/48 xuống được | Kiểm trước rồi mới đổi, đừng đổi rồi mới sửa |
| R7 | **Cả màn hình đen** ban đêm mức Đẹp khi tới gần Tháp Hòa Phong. Lỗi do chính vòng 7 sinh ra, chưa từng lên bản công khai | `bo_ho_r7.mjs loe` với `core/geo.js` trước 96f8a81 | Tứ giác có hai đỉnh trùng nhau ra pháp tuyến 0; chia cho 0 thành NaN; lớp loé sáng loang một điểm NaN ra cả khung | Pháp tuyến lấy theo đường chéo; chốt chặn NaN trước lớp loé và ở khung cuối; lint báo lỗi "pháp tuyến 0" | `npm run studio` (đỏ với bản cũ: 48 và 114 đỉnh), `bo_ho_r7.mjs loe` | 7 góc không còn điểm NaN; cố tình bơm NaN khung vẫn sáng | Ảnh ban ngày đẹp không nói gì về ban đêm. Mô hình mới phải chụp cả đêm, mức Đẹp |
| R7 | Người chơi mới gần như không thấy con dấu đầu tiên | Mở game không có `?shot`, bản lưu trống, bấm chơi | Dấu đóng ngay khi bấm chơi; chưa tới một giây sau lời mở truyện đè lên | Hoãn nhận dấu tới khi lời mở truyện đóng | `bo_ho_r7.mjs moi` | Thẻ hiện 3 giây, không che Minh, cầu, nút; đúng ở hai cỡ màn, hai thứ tiếng | Mọi bài kiểm đều chạy với `?shot` nên không bài nào đi qua lối của người thật. Mỗi vòng phải có một bài không dùng cờ thử |
| R7 | Xe vẫn chạy xuyên phố đi bộ sau giờ rào (chừng 4% xe mới). Có từ trước vòng 7 | `bo_ho_r7.mjs gio`: đếm xe sinh sau giờ đóng | Tìm đường chỉ phạt nặng phố đóng chứ không cấm; nhà ở trong khu đóng thì xe vẫn đi qua | Chuyến mới mà đường đi chạm phố đóng thì chọn lại | `bo_ho_r7.mjs gio` | 99 xe mới, 0 xe đi vào; tổng số xe không giảm | Phạt nặng không phải là cấm |
| R7 | Đi nhanh tới Tháp Rùa mà không thấy tháp, chỉ thấy một gốc liễu | `bo_ho_r7.mjs rua` | Đếm điểm ảnh: 3% tháp lộ ra. Bài cũ (`c.sees`) chỉ xét hướng và khoảng cách nên vẫn báo đạt | Cây trong hành lang nhìn xê dọc bờ ra ngoài mép, số cây giữ nguyên | `bo_ho_r7.mjs rua` | 70% tháp lộ ra, bờ đông 76%, bờ nam 72% | Logic nhận ảnh và mắt người chơi là hai chuyện, kiểm cả hai |
| R7 | Đứng yên ở đầu cầu thì có lúc một người dừng chân đúng giữa máy quay và Minh tới 21 giây | `bo_ho_r7.mjs doan`, 16 giờ 30 thứ Bảy, đứng mười phút | Người đi cặp dừng theo bạn, không ai xét chỗ dừng có chắn máy quay hay không | Bị chắn quá hai giây thì người ấy xích sang bên nửa bước rồi đứng tiếp; không bớt người, không đổi lịch | `bo_ho_r7.mjs doan` | Lâu nhất 6,4 giây, 1,1% thời gian. Đài Nghiên và trước nghi môn: 0 | Lần đo đầu chỉ kéo dài một phút nên báo "không có gì". Chuyện hiếm thì phải quan sát đủ lâu |
| R7 | Mảng đen kịt giữa tán cây, thấy rõ khi đứng trước vòm Tháp Hòa Phong. Có từ trước, vòng 7 làm lộ hơn vì hàng cây bờ đông dùng tán thưa lá | Góc `qua_vom`, mức Đẹp | Lõi tán (khối che trời sau lớp lá) có nửa dưới quay xuống đất nên gần như không nhận sáng: 0,0014 so với 0,05 tới 0,1 của lá bên cạnh | Ngả pháp tuyến của lõi lên trời như thẻ lá đã làm từ trước; không thêm tam giác. Cây `xacucao` nay cũng đổi màu theo mùa | `npm run studio` (đỏ với bản cũ ở mọi loài cây) | Chỗ lộ lõi ra màu xanh trong bóng | Đọc giá trị ánh sáng thô trước khi đoán. Hai lần đoán đầu (do màu, do NaN) đều sai |
| R7 | Kính tầng trệt ban đêm là tấm vàng phẳng phát sáng | Đứng góc Hàng Khay, 20 giờ | Cả ô kính một độ sáng | Sáng dồn lên trần, tối dần xuống, mỗi ô một độ, có bóng quầy sát kính | Ảnh `nha_hat_dem`, `plaza_dem` | Nhìn ra là có phòng bên trong | Thêm bốn đỉnh có độ sáng khác nhau rẻ hơn mọi cách khác |
| R7 | Bài kiểm sai chứ game không sai: chờ đồng hồ mà giờ đứng yên; nhân chứng đứng sau tường; đếm cứng "có hai nền"; đếm bộ nhớ khi ô phố chưa nạp xong; tìm đường 75 giây | Lịch sử ở 6519ca5, 0648044, 1cad382 | `?h=` khoá giờ; lấy người đầu danh sách; số viết cứng từ vòng 6; đợi theo số khung chứ không theo việc; loang đều cả bản đồ | Dùng bản lưu có giờ; chọn người gần nhất; so trước và sau theo từng công trình; đợi nạp xong rồi mới đếm; A* | Chính các bài ấy | Các bài ổn định, `tuyen` nhanh hơn chừng trăm lần ở khâu tìm đường | Bài đỏ thì chạy ngay trên bản nền: nền cũng đỏ thì soi bài trước |

Nghi ngờ rồi đo, không phải lỗi, nên không sửa:

- Cây và đồ phố đổi mức chi tiết: đi 480 m dọc bờ đông, lúc nào cũng đúng một bản, không hở, không chồng, chỗ đổi gần nhất cách 18 m, đi tới đi lui quanh ngưỡng không nhấp nháy (`bo_ho_r7.mjs lod`).

## Phát hiện của vòng 8

Vòng 8 bắt đầu từ `b600aeb` (băm bản dựng `94d00baa…`), làm tuyến quảng trường, Hàng Đào, Hàng Ngang, Hàng Đường, chợ Đồng Xuân. Mỗi bài học ghi đủ: vấn đề, giả thuyết, đối chứng, nguyên nhân đã chứng minh, thay đổi, bài giữ lại, kết quả ở bản cuối, áp dụng cho vòng tới.

### 1. Đa giác: phép kiểm "đứng được" nhận cả chỗ trong nhà

- **Vấn đề:** 3.614 điểm nằm sâu trong Bưu điện, nhà hát Múa rối, Tràng Tiền Plaza được báo là đứng được.
- **Giả thuyết:** tường thật có lỗ, hoặc phép kiểm đọc sai tường.
- **Đối chứng:** ép người đi vào tường trong game thì không lọt; đọc lại đúng từng vòng nhà thì số nhận nhầm về 0.
- **Nguyên nhân:** `reach_check` cắt dãy đoạn tường thành từng bốn cạnh. Đường bao 23 cạnh vỡ vụn, cạnh cuối của nhà này còn ghép với cạnh cột của nhà kia. Game không sai.
- **Thay đổi:** một hàm `siteRings` trả từng vòng kín; tường va chạm và phép kiểm cùng đọc nó.
- **Bài giữ lại:** `qc_r8.mjs` (ba tòa nhà), `trong_nha_test.mjs` (chữ L, nhà có cột, vòng nhiều cạnh). Cả hai chạy trong CI.
- **Bản cuối:** 0 điểm nhận nhầm, 44/44 dấu có lối tới.
- **Áp dụng:** công cụ kiểm phải hỏi cùng một nguồn với game, đừng dựng lại hình từ dữ liệu đã trải phẳng.

### 2. Xoay công trình: góc chợ Đồng Xuân thò ra lòng đường

- **Vấn đề:** đi bộ hay chạy xe trên phố Đồng Xuân tới (−328,4; −988,3) thì đứng khựng, trước mặt không có gì hoặc có góc nhà giữa đường.
- **Giả thuyết:** tường thừa, xe đỗ, hoặc công trình đặt lệch.
- **Đối chứng:** ba đường quét dọc phố chạm 27, 27, 28 mẫu; xoay riêng khối chợ theo cạnh thật trên bản đồ thì cả ba về 0.
- **Nguyên nhân:** chợ đặt cứng ở −90°, trong khi phố chạy chéo và nhà thật quay −66,1°. Mô hình lại là một hình hộp tự đặt chứ không theo đường bao 9 đỉnh.
- **Thay đổi:** hướng lấy từ cạnh nhà thật (`fit`), đường bao thật là nguồn chung cho mô hình, vùng chiếm đất và tường. Mặt tiền dựng lại cho vừa, đầu hồi quay ra ngã rẽ có cửa chớp và ô hàng.
- **Bài giữ lại:** `qc_r8.mjs`; `pho_co_r8.mjs cho_ket cho_quanh cho_kin` (đi hai chiều, hai hè, lái xe, ép bốn mặt, mô hình không nạp được).
- **Bản cuối:** 0 mẫu chạm trên cả ba đường; một mô hình, một lớp tường 32 đoạn, kể cả khi mạng chậm 6 giây, mất mạng hay tệp mô hình lỗi.
- **Áp dụng:** công trình nào có nhà thật trên bản đồ thì lấy hướng từ bản đồ. Góc gõ tay phải có bài quét đường kèm theo.

### 3. Mốc ngoại lệ: danh sách bỏ qua che lỗi thật

- **Vấn đề:** vòng 7 miễn cho 17 mốc chỉ đường nằm trong nhà, dưới nước hay dưới mái. Ba trong số đó (Ô Quan Chưởng, đền Bạch Mã, Tạ Hiện) ở sát tuyến vòng 8.
- **Giả thuyết:** ngoại lệ vô hại, hoặc cột sáng thật sự dẫn người chơi vào chỗ không tới được.
- **Đối chứng:** đưa dữ liệu vòng 7 vào `moc_test.mjs --du-lieu=…` sau khi gỡ ba ngoại lệ: cả ba đỏ, một cột xuyên mái ở 3,9 m, hai mốc trong tường.
- **Nguyên nhân:** mốc lấy tâm công trình; phép kiểm được miễn thay vì mốc được sửa.
- **Thay đổi:** ba mốc có chỗ đứng riêng trên hè, sửa ở nguồn sinh `build_places.mjs`. ID và bản lưu giữ nguyên. **Còn 14 ngoại lệ ngoài tuyến, chưa sửa**, vẫn ghi từng lý do trong `tools/mau/moc_can_xem.json`.
- **Bài giữ lại:** `moc_test.mjs`, trong CI; danh sách có mục thừa cũng bị báo lỗi, nên chỉ có thể ngắn đi.
- **Bản cuối:** 30/44 mốc cắm đúng chỗ (vòng 7: 27), 14 ngoại lệ. Cả 44 điểm đều có lối đi tới và nhận dấu được.
- **Áp dụng:** mỗi vòng gỡ ngoại lệ trên tuyến mình làm trước khi trang trí.

### 4. Ảnh canvas thiếu HUD

- **Vấn đề:** ảnh nghiệm thu thẻ dấu của vòng 7 không có thẻ dấu nào trong hình, dù bài báo đạt.
- **Giả thuyết:** thẻ hiện quá ngắn, hoặc cách chụp bỏ sót thẻ.
- **Đối chứng:** cùng một lúc, ảnh lấy từ canvas thì trống, ảnh chụp cả trang thì có thẻ.
- **Nguyên nhân:** thẻ và HUD là HTML nằm trên canvas; `__shot()` chỉ đọc canvas.
- **Thay đổi:** bài `nguoi_moi` mở game không có cờ thử, bấm bằng chuột hoặc ngón tay, chụp cả trang lúc thẻ đang hiện, ghi khung nhìn, cỡ canvas, chỗ của thẻ, thứ tiếng, thời điểm.
- **Bài giữ lại:** `pho_co_r8.mjs nguoi_moi`, 390×844 cảm ứng và 960×540 bàn phím, tiếng Việt và tiếng Anh.
- **Bản cuối:** bốn kiểu đều đạt, thẻ nằm gọn trong màn hình.
- **Áp dụng:** muốn nói về giao diện thì chụp cả trang. Ảnh canvas chỉ dùng cho cảnh 3D.

### 5. Chi phí sạp chợ đêm

- **Vấn đề:** chợ có 152 sạp, mức Nhẹ chỉ vẽ được 32. Thêm loại sạp hay đồ bày là dễ vượt sức chứa: sạp có tường mà không có hình.
- **Giả thuyết:** sức chứa vẫn đủ, hoặc có sạp vô hình sát người chơi.
- **Đối chứng:** đếm số sạp trong tầm vẽ dọc cả tuyến: chỗ đông nhất chừng 30 sạp ở mức Nhẹ, 60 ở mức Đẹp, rất sát trần cũ 32 và 64.
- **Nguyên nhân:** mỗi loại đồ có trần riêng đặt tay, không ai so với số sạp thật.
- **Thay đổi:** ba loại sạp dùng chung một trần tính từ tầm nhìn (36 và 72). Mỗi sạp 312 tới 428 tam giác (vòng 7: 372). Tấm ni lông không đổ bóng. Mỗi loại lặp bằng một lệnh vẽ.
- **Bài giữ lại:** năm bài `dem_*` soi mỗi nửa giây xem hình, tường và người bán có cùng mã; `studio.mjs` có mục `cho_dem` với trần 1.200.
- **Bản cuối:** 152/152 sạp, không sạp nào có tường mà thiếu hình. Bốn góc chợ đêm tăng nhiều nhất 3 lệnh và 7.598 tam giác ở mức Nhẹ, 5 lệnh và 18.060 tam giác ở mức Đẹp.
- **Áp dụng:** thứ gì lặp nhiều thì trần phải tính ra từ mật độ thật, không gõ tay.

### Các lỗi khác đã khép

| Lỗi thực tế | Cách tái hiện | Nguyên nhân đã chứng minh | Thay đổi | Bài giữ lại | Áp dụng cho vòng tới |
|---|---|---|---|---|---|
| Xe đỗ cắm vào gốc xà cừ ở (109; 268), hai tâm cách 0,29 m | Góc `hoa_phong_cheo`, `bd_dem` trên bản vòng 7 | Chỗ dựng xe chỉ hỏi tường; gốc cây không có trong va chạm | Ô phố gửi kèm danh sách gốc cây, chỗ dựng xe tính xe như thanh dài 1,5 m. Bản lưu cũ được nhích ra | `xuong_xe_test.mjs` | Vật nhìn thấy mà không va chạm thì phải hỏi riêng khi đặt đồ |
| Máy quay áp gáy trên đường vào quán kem | Góc `kem` (160; 384) và đi bộ 15 m cuối, bản vòng 7 | Hai nguyên nhân: một căn nhà 7 × 2,5 m trên bản đồ vẽ lệch ra giữa lòng phố, và xe con đi sau chắn máy | Bỏ khối dưới 32 m² không tên nằm sâu trong lòng đường. Nhấc máy qua nóc xe con trước, xe buýt mới tiến lại. Mốc kem dời lên hè | `pho_co_r8.mjs kem` | Kiểm giả thuyết bằng đối chứng tắt riêng từng nguyên nhân: tắt phần né xe mà máy vẫn áp gáy thì còn nguyên nhân khác |
| Góc `kem` tốn thêm 114.820 tam giác ở mức Đẹp, vượt trần | `do_nguoi.mjs --goc=kem` | Không phải mã mới nặng hơn. Ở bản vòng 7 điểm ấy nằm trong căn nhà vẽ lệch, phố chỉ sinh 35 người thay vì 84. Năm điểm đứng hợp lệ có số người như nhau ở hai bản | Thêm góc `kem_ngoai` cách 16 m để so công bằng: 666.659 → 662.155 | `do_nguoi.mjs` | Trước khi so, kiểm góc nền có hợp lệ không |
| Một xe kẹt 74 giây sau lưng Minh đứng yên giữa phố | `dem_di` hỏng hơn nửa số lượt | Xe máy chỉ lách vật cản, không lách người đứng | Đợi bốn giây thì lách qua người, không đẩy người | `dem_di`, lặp 8 lượt | Lỗi lúc có lúc không thì chạy lặp trước khi kết luận |
| Sạp dựng đè lên người, xe đỗ, khách đang trả cuốc lúc 18 giờ | `dem_dung`, `dem_dau`, `dem_khach` | Giờ mở là dựng hết một lượt | Sạp vướng thì đợi, thoáng mới dựng cả hình lẫn tường | Năm bài `dem_*` | Đồ hiện theo giờ phải hỏi chỗ trước |
| Lá rụng và bóng dưới tán biến mất sau khi trình duyệt lấy lại WebGL | `mat_webgl`: 3.897 điểm ảnh lá trước, 298 sau | Ảnh "chỗ nào dưới tán" chỉ vẽ lại khi đi quá 14 m | Có lại WebGL thì vẽ lại ngay | `pho_co_r8.mjs mat_webgl` | Mọi ảnh vẽ sẵn một lần phải nghe sự kiện mất WebGL |
| Bài chọn mức Nhẹ hay Đẹp mà game chạy mức Vừa | Đọc `R.q.name` trong trang | Công cụ chèn sẵn `q=medium` đứng trước, game đọc giá trị đầu tiên | Chỉ chèn mặc định khi bài không tự đặt | `ride_lib.mjs`, dòng `mo …  q=` in ra mức thật | Bài kiểm phải in ra mức game đang chạy |
| Điều kiện dấu của bài tuyến vòng 7 chỉ đòi được dấu Bưu điện | Bỏ dấu khác ra, bài vẫn đạt | Vế "hoặc" bị vế sau nuốt mất | Xét cả tập dấu theo đường đi thật, thứ tự và chỗ nhận | `dau.mjs`, ca cố tình thiếu mốc trong `trong_nha_test.mjs` | Phép kiểm nào cũng cần một ca phải hỏng |
| Đi nhanh tới đền Bạch Mã thì máy quay áp gáy | `npm run accept`, mục A3: máy cách đầu 0,63 m | Chỗ đứng mới sát cổng, phố hẹp, lưng không còn chỗ lùi | Chọn chỗ trên hè nhìn về cổng mà sau lưng còn 5 m thoáng | `npm run accept` A3 | Dời mốc xong phải thử cả đi nhanh lẫn đi bộ |
| Bài `mat_webgl` báo hỏng oan một lần | Tô đen chỗ hai ảnh khác nhau | Khác nhau là bóng dưới chân người xe đang đi, không phải lá | Giữa hai ảnh không cho thời gian trôi, siết ngưỡng 3% xuống 0,5%. Bản vòng 7 vẫn bị bắt lỗi: 3.891 → 276 | `pho_co_r8.mjs mat_webgl` | Phép đo ảnh nào cũng cần một ca phải đạt và một ca phải hỏng |
| Một bài in "đạt cả" mà không kiểm gì | Sửa bài, dòng ghi chú `//` nuốt mất phần kiểm cùng dòng | Bộ chạy chỉ đếm mục hỏng, không đếm mục đã kiểm | Mỗi bài có số mục tối thiểu, thiếu là hỏng | Bảng `DU` trong `pho_co_r8.mjs` | Nhìn con số, đừng chỉ nhìn chữ "đạt" |
| Lái xe qua bốn phố hỏng 2 trên 65 lượt vì đứng yên quá 6 giây | Lặp `xe_ngay` 40 lượt, ghi xe quanh Minh lúc đứng yên | Ô tô dừng đợi Minh, tay lái máy lại đợi ô tô đủ 4 giây mới lách | Giữ mốc 6 giây, tay lái lách sau 1,5 giây về phía trống. 40 lượt sau: lâu nhất 3,5 giây | `pho_co_r8.mjs xe_ngay` | Bài có xe cộ phải lặp nhiều lượt mới biết có ổn định không |
| Ô tô đứng mãi sau lưng Minh khi Minh đứng yên giữa đường, có lúc kẹt lại trong phố chợ vừa đóng | Luồng `pho-co` trên GitHub đỏ ở `dem_di`; tại máy lặp 16 lượt gặp 3. Đặt Minh trước mũi ô tô thì lần nào cũng gặp, bản vòng 7 cũng vậy | Đoạn lách qua người đứng yên chỉ áp cho xe máy; ô tô đợi không có hạn | Ô tô đợi sáu giây rồi lùi lấy đà và vòng qua, chỉ lấn tim đường khi không có xe ngược chiều; dừng cách người đứng yên xa hơn nửa mét so với trước | `pho_co_r8.mjs oto_vong` (bản cũ hỏng cả bốn ca), 20/20 lượt đạt | Đạt vài lượt chưa phải là hết: ca hiếm phải dựng cho chắc chắn xảy ra |
| `nguoi_moi` đỏ trên `main` ngay sau khi gộp, dù cùng mã đó vừa xanh ở nhánh | Bấm E 80 lần không hết lời mở; đo tại máy: bấm cách 11 ms thì 76/80 lần bị bỏ qua | Hộp thoại cố ý bỏ lần bấm sớm hơn 220 ms để chống bấm đúp, còn bài bấm dồn không nghỉ; máy càng nhanh càng dễ hỏng | Bài bấm cách nhau 250 ms như người thật, trần siết từ 80 xuống 20 lần. Game không đổi | `pho_co_r8.mjs nguoi_moi` | Bài thử phải chơi theo nhịp người, không theo nhịp máy. **Vòng 9 đã thay**: khoảng chờ 250 ms cũng chỉ là đoán, nay bài đọc trạng thái hộp thoại (bài học 1 của vòng 9) |
| Phép đo CPU khi quay xe so hai việc khác nhau | Số bước: vòng 7 3.614, vòng 8 khoảng 1.390 | Bản vòng 7 không tới đích nên lái mãi một chỗ tới hết giờ, bản vòng 8 đi trọn đường | Đặt xe theo từng bước lên cùng một đường, hai bản cùng số bước | `do_cpu.mjs` | Trước khi so thời gian, so số bước đã làm |

**Bài âm thanh trong `npm run life` có dao động sẵn.** Mục `loudness()` so trung bình ở hai nhóm chỗ đứng đã trừ tiếng ồn xe chạy gần, chênh có khi chỉ 0,01. Lấy 600 thời điểm: bản vòng 7 sai 1 lần, bản vòng 8 sai 0 lần; trong 80 thời điểm khác, bản vòng 8 sai 1 lần. Chưa sửa bài này.

Vì lỗi `q=medium`, các bài chơi vòng 7 chạy bằng `bo_ho_r7.mjs` thật ra ở mức Vừa. Bảng số lệnh vẽ và tam giác vòng 7 không bị ảnh hưởng, vì `ho_guom_check.mjs` tự mở trang.

### Tuyến phố nhận ra bằng gì

Em tự soi ba khung liền nhau mỗi đoạn, tắt HUD. **Chưa có người chơi thật nào thử**, nên đây là nhận xét của người làm.

| Đoạn | Dấu hiệu đọc được | Chỗ còn nhầm |
|---|---|---|
| Hàng Đào | Hàng cây thưa, lụa và ma nơ canh, tầng trên cửa chớp gỗ xanh | Giống Hàng Ngang khi chỉ nhìn cửa hàng |
| Hàng Ngang | Phố ít cây hơn, ban công dày, cây vải dựng trước cửa, khe ngõ tối | Biển "Lụa" có ở cả hai phố |
| Hàng Đường | Tủ thấp chìa ra hè, khay ô mai, lọ nắp đỏ, kệ hộp mứt kín tường | Rõ nhất trong bốn đoạn |
| Đồng Xuân | Đầu hồi có cửa chớp hiện trước, rồi ba vòm lỗ tổ ong, hè rộng, hàng sỉ xếp chồng | Nhà quanh ngã rẽ còn trơn |

- **Nhìn thấy trên ảnh và báo:** chợ còn ba đầu hồi lỗ tổ ong, hai dãy ngoài đã mất đầu thập niên 1990; tuyến chợ đêm đi từ Hàng Đào tới Đồng Xuân.
- **Suy ra từ bản đồ:** hướng và đường bao của chợ, bề rộng phố, số nhà mỗi đoạn.
- **Giả định mỹ thuật:** hình từng mặt nhà, biển hiệu, loại hàng, mức sáng. Không gắn tên nhà cụ thể, không chép ảnh báo.

## Việc còn lại sau vòng 8

| Mức | Việc | Ở đâu | Tình trạng |
|---|---|---|---|
| Vừa | Chưa thử trên điện thoại thật và card đồ hoạ thật | Cả tuyến | Máy dựng chỉ có SwiftShader |
| Vừa | 14 cột sáng chỉ đường còn cắm vào tâm công trình hoặc giữa hồ | Ngoài tuyến, danh sách ở `tools/mau/moc_can_xem.json` | Vẫn tới được và nhận dấu được, chỉ là cột sáng đứng sai chỗ |
| Vừa | Chưa có người chơi thật thử nhận phố khi tắt HUD | Bốn đoạn | Cần người ngoài nhóm làm |
| Vừa | Đưa lên GitHub Pages không đợi hai luồng bài chơi | `web.yml` | Chỉ đề xuất, chưa đổi: thêm `bo-ho` và `pho-co` vào `needs` của `deploy` |
| Nhẹ | Mục `loudness()` của `npm run life` thỉnh thoảng hỏng oan, khoảng 1 trên 600 thời điểm | `tools/audio_check.mjs` | Có từ trước vòng 8, chạy lại là đạt |
| Nhẹ | Hàng Đào và Hàng Ngang còn dễ nhầm khi chỉ nhìn cửa hàng | (−158; −584) | Xem bảng trên |
| Nhẹ | Nhà quanh ngã rẽ cạnh chợ còn là tường trơn | (−330; −1000) | Ngoài bốn đoạn làm vòng này |
| Nhẹ | Chữ trong bốn mặt Tháp Hòa Phong để trống | (111; 240) quanh tháp | Chưa có ảnh đủ rõ để chép đúng, không đoán chữ |
| Nhẹ | Hình đài phun, chậu, ghế ở quảng trường là giả định | Đông Kinh Nghĩa Thục | Chỉ đọc được đoạn trích báo |
| Nhẹ | Cạnh mặt đồng hồ 4,5 m chỉ có trong đề bài | Bưu điện | Cần nguồn thứ hai |
| Nhẹ | Nhà hàng Thủy Tạ vẫn là khối nhà thường | (−110; −259) | Chưa làm, không nằm trên tuyến |

## Đề xuất cho vòng 9

**Chơi thử có người thật trên điện thoại thật, rồi sửa theo đúng những gì họ vấp.** Đi hết tuyến từ Bờ Hồ lên chợ, ban ngày bằng xe và tối thứ Bảy đi bộ, đo khung hình trên hai máy tầm trung và hỏi họ đang đứng ở phố nào khi tắt HUD.

Lý do: các lỗi chặn đường, sai tiền, kẹt xe dựng lại được trên tuyến này đã khép. Còn hai câu hỏi lớn nhất (chợ đêm có mượt trên điện thoại không, người chơi có nhận ra phố không) thì máy dựng này không trả lời được. Vòng 8 không làm phần này.

## Phát hiện của vòng 9

Nền so sánh: gộp vòng 8 `2d155f1`, bản dựng `55452eb0…`. Bản cuối vòng 9, gồm cả phần sửa R9.1 ở cuối mục này: `452f04a4b1dd2d3b6f96daaccfedbdaea5effefe6d7b5e90223d5927faa49d9e` (56 tệp). Bảng dưới đây ghi lúc bản còn là `0536cf4c…`; chỗ nào đo lại trên bản cuối thì nói rõ ở mục R9.1. Số đo ở [BENCHMARKS.md](BENCHMARKS.md), JSON và ảnh ở [vong-9/](vong-9/), phiếu chơi thử ở [vong-9/CHOI-THU.md](vong-9/CHOI-THU.md).

### Bảng cho chủ repo

| Nhóm | Vấn đề | Tái hiện, bằng chứng ở vòng 8 | Thay đổi | Kết quả bản cuối | Chưa chắc | Bằng chứng |
|---|---|---|---|---|---|---|
| A1 | Bài người mới lúc xanh lúc đỏ trên GitHub | Bấm nhanh 26 lần thì 21 lần rơi vào 220 ms đầu và bị bỏ qua; hộp thoại không hề kẹt | Bài đọc trạng thái hộp thoại rồi mới bấm, báo đúng câu kẹt. Game thêm chữ "Chạm để nghe tiếp ▸" đúng lúc bấm được | `nguoi_moi` 32/32 ở bốn lượt cuối: một mình, hai lượt có hai bài nặng chạy kèm (hạt 20011, 31), và trong trọn bộ ba luồng. Trước đó có hai lượt hỏng do bài, xem mục Lượt hỏng | Nhịp bấm của người thật | `tools/loi_mo.mjs`, `r9.mjs bam_loan` |
| A2 | Ảnh đi đường dài có đoạn trống phố | Bài bước nhanh hơn luồng dựng phố, chụp trước khi ô phố tới | Bài đi đợi đủ ô phố trong 80 m và ghi lại từng lần đợi. Game không đổi | Tối mưa: 116 lần soi, 0 ô thiếu. Chạy đúng tốc độ thật 60 giây: 0 ô thiếu, một ô phố tới sau 112 ms (trung vị), 136 ms (lâu nhất) | Độ trễ đo trên máy không card đồ hoạ | `tools/co_pho.mjs`, `r9.mjs toc_do_that o_cham ngo_ben` |
| A3 | Ô tô, xe máy vào chợ đêm sau khi đã rào. **Lỗi game thật** | Tối thứ Sáu, đứng ở mép chợ (phiên `le`), hạt 20011: hai xe vào lúc 18:02 và 18:04, từ Gia Ngư và Hàng Bạc | Lối vòng mà vẫn xuyên phố cấm thì đổi chuyến, không có chuyến thì gửi xe trước rào. Xe sắp tới nút lúc vừa rào thì xét lại lộ trình ngay | **Đính chính:** bản `0536cf4c…` vẫn còn khe, 1 trên 8 lượt có một xe lọt vào (bài học 7). Bản cuối: 29 xe đặt sát nút đúng lúc rào, ba hạt, 0 xe lọt (bản trước lọt 10); phiên từng hỏng chạy lại 12 lượt đều đạt; 15 phiên, ba hạt: 0 xe vào trái phép. Dựng sẵn 18 xe trước rào, ba hạt: 0 xe lăn vào, 24/24 lượt cắt ngang vẫn qua được | Xe có sẵn trong phố lúc đóng phần lớn biến mất khi khuất mắt, ít xe tự lái ra: vẫn như vòng 8 | `tools/xe_cho.mjs` |
| A4 | Bài đỏ mà vẫn lên trang | Lượt chạy `main` của vòng 8 đỏ ở phố cổ, trang vẫn được đưa lên | Phát hành phải đợi cả bốn việc xanh và khớp mã băm | Bài soát luồng đạt; luồng của vòng 8 trượt 11 mục | Đã chạy trên PR, và chính `hanh-trinh` đỏ đã chỉ ra khe ở bài học 7. Bước chặn đưa lên trang chỉ chạy trên `main`, chưa thử | `tools/luong_ci.mjs` |
| B1 | Người mới không được bảo cách đi, còn lời về tấm ảnh, thẻ dấu, ba gợi ý thì hiện cùng lúc | Ảnh từng giây sau lời mở, 390×844 và 960×540 | Mỗi lúc một lời: đi, rồi tấm ảnh, rồi xe và bản đồ. Lời cất ngay khi đã làm được | 10 tổ hợp khung và ngôn ngữ: đúng một lời, không đè nhau | Người thật có đọc kịp không | `r9.mjs khung khung_phim` |
| B1 | La bàn chỉ xuyên nhà và mặt hồ; ghim chợ nằm bên kia đường | Ghim chợ ở (−340; −1004), chỗ đứng trước cửa ở (−331; −1008,5) | La bàn chỉ theo phố, báo trước chỗ rẽ; ghim đặt trước cửa; ghim do người chơi tự đặt, bỏ lúc nào cũng được | Lái theo la bàn 791,5 m tới quầy, 239,5 m tới chợ | Người thật có tìm ra bản đồ không | `r9.mjs ngay` |
| B1 | Nút trên máy tính 40 px; "Bỏ qua" ở 844×390 bị chữ khác chiếm chỗ bấm | `khung` trên bản giữa vòng: 6 trên 10 tổ hợp hỏng | Nới vùng bấm, hình nút giữ nguyên | Trúng đủ 44×44 ở cả 10 tổ hợp | | `r9.mjs khung khung_phim` |
| B2 | Hàng Đào và Hàng Ngang trông như một | Ảnh cùng chỗ đứng, ngày và đêm | Hàng Đào: vệt bạt sọc đỏ, ngọc; ma-nơ-canh trên bục. Hàng Ngang: ô văng sâu, ban công đặc, súc vải, vệt đèn đêm | [Ngày](vong-9/pho_ngay_tren_r8_duoi_r9.jpg), [đêm](vong-9/pho_dem_tren_r8_duoi_r9.jpg) | Chưa hỏi người ngoài. Nhà ngay góc ranh giới chưa đổi | `tools/anh_nhan_ra.mjs` |
| B2 | Tán lá che nửa quầy ô mai trên điện thoại | Ảnh 390×844 trước quầy | Bỏ cây hè ngay trước quầy | Cả quầy, người bán và giá đều hiện | | [Chuyến ngày](vong-9/chuyen_ngay_390x844.jpg) |
| B2 | Bức tường trống trong ảnh `xe_ngay_cho.jpg` | Chỗ (−340; −1004) là hè đối diện, không phải cửa | Xử lý ở ghim và la bàn, không dựng thêm gì | Ở 30 m, 15 m, chỗ dừng xe và lúc quay ra đều thấy vòm | | `anh_nhan_ra.mjs cho` |
| B3 | Chưa từng có bài chơi liền từ nút Bắt đầu tới chợ | | `ngay`: chỉ chạm và vuốt, không đặt chỗ, không sửa ví. `dem_mua`: tối thứ Bảy mưa, chỉ phím và chuột sau khi vào | 22/22 và 8/8 | Đây là máy chơi, không phải người mới | `r9.mjs ngay dem_mua` |
| C1 | Chưa có cách đo trên máy thật | | `?qc=r9`: nút nhỏ, xuất JSON tại máy; không bật thì không tải tệp nào thêm | Thử giả lập đạt 9/9 (sau R9.1) | **Chưa đo trên máy thật** | `src/qc/do_may.js`, [phiếu](vong-9/CHOI-THU.md) |

### Bài học

**1. Lời mở (lỗi bài thử).** Quan sát: cùng một mã, nhánh xanh mà `main` đỏ vì bấm 80 lần chưa hết thoại. Giả thuyết: hộp thoại kẹt. Phép bác bỏ: ghi lại từng lần bấm; 21 trên 26 lần rơi vào 220 ms chống bấm đúp, còn bấm khi hộp thoại sẵn sàng thì năm lần là xong, cả tiếng Việt lẫn tiếng Anh. Kết luận: hộp thoại đúng, bài sai nhịp. Giữ lại: `loi_mo.mjs` và một bài cố ý kẹt thoại để chắc rằng bài biết kêu. Đổi từ vòng sau: đọc trạng thái, không chờ theo giây, không tăng số lần bấm.

**2. Đường dài thiếu phố (lỗi bài thử, một phần là giới hạn máy).** Quan sát: ảnh có khoảng trống sau vài trăm mét. Giả thuyết: game dựng phố không kịp người đi. Phép bác bỏ: chạy đúng tốc độ thật 60 giây thì không thiếu ô nào; ép mỗi ô phố tới chậm 8 giây thì chỗ trống gần nhất vẫn cách 27 m. Kết luận: chỉ bài chạy nhanh mới vượt luồng dựng. Giữ lại: `co_pho.mjs`, báo riêng thời gian đợi của bài và độ trễ thật. Đổi từ vòng sau: ảnh nào cũng kèm số ô thiếu.

**3. Xe vào chợ (lỗi game).** Quan sát: bài đêm có lúc thấy xe giữa dãy sạp. Giả thuyết: đó là xe có sẵn từ trước khi rào. Phép bác bỏ: ghi từng xe từ lúc sinh ra; hai xe đi từ ngoài vào sau 18 giờ. Kết luận: phép tìm đường chỉ coi phố cấm là đường đắt gấp 40, không phải đường cấm. Giữ lại: `xe_cho.mjs`, năm phiên, ba hạt. Đổi từ vòng sau: nghi có sẵn thì phải có sổ chứng minh.

**4. Phát hành khi đỏ (lỗi quy trình).** Quan sát: phố cổ đỏ mà trang vẫn lên. Giả thuyết: đã có chỗ chặn. Phép bác bỏ: đọc luồng của vòng 8, việc phát hành chỉ đợi khâu dựng. Kết luận: không có gì chặn. Giữ lại: `luong_ci.mjs`, chạy trên luồng cũ thì phải trượt. Chưa xác minh: bước chặn trên `main`.

**5. "Đứng yên" chưa phải bằng chứng (lỗi bài thử của chính vòng này).** Quan sát: bài ngón tay bất trắc xanh mười mục, chỉ một mục đỏ là "Minh có đi". Giả thuyết: cần ảo hỏng. Phép bác bỏ: hỏi trang xem chạm trúng gì thì điểm chạm nằm ngoài khung. Kết luận: khung hình truyền sai tham số, mười mục xanh kia không chứng minh gì. Giữ lại: bài nào kiểm "không động đậy" phải kiểm trước là có động đậy được.

**6. Cú nhả tay tới muộn (lỗi bài thử).** Quan sát: chạy ba luồng, sau khi hệ điều hành giật cử chỉ thì Minh trôi 13 cm. Giả thuyết: cần ảo bị kẹt. Phép bác bỏ: 240 lần nhả có ghi trạng thái cần; Minh đi tiếp đúng 4 lần, cả 4 đều là lúc sự kiện chưa tới trang, còn khi đã tới thì lần nào cũng dừng. Kết luận: trình duyệt không đợi trang nhận `touchcancel`. Giữ lại: bài đợi game nhận cú nhả rồi mới đo.

**7. Một lượt xanh chưa chứng minh "không bao giờ" (lỗi game và lỗi kết luận).** Quan sát: lượt GitHub đầu tiên đỏ ở sổ xe tối thứ Bảy, cùng hạt mà máy này đã xanh hai lần. Giả thuyết: máy chậm làm bài kêu nhầm. Phép bác bỏ: chạy lại 8 lượt, 1 lượt có xe máy từ Hàng Mã lăn vào Phố Đồng Xuân đúng 18:00 mà chưa hề xét lại lộ trình. Kết luận: xe nghĩ thưa tới 0,3 giây một lần nhưng lăn ở mọi khung, nên xe ở sát nút lúc rào thì lọt. Bài `rao` không bắt được vì đặt xe từ 1 m trở ra rồi mới đợi rào. Giữ lại: phiên `khe`, đặt xe cách nút 20 cm đúng khung rào, bản cũ trượt 10 trên 29 xe. Đổi từ vòng sau: việc phụ thuộc thời điểm thì dựng đúng thời điểm xấu nhất, đừng trông vào số lượt chạy.

### Lượt hỏng trong lúc làm

| Bài | Lượt hỏng | Nguyên nhân đầu tiên, chặn những gì | Sửa ở đâu |
|---|---|---|---|
| `nguoi_moi` | 6/7 mục | Biến trong bài trùng tên hàm đi bộ, chặn cả đoạn đi tới Hàng Đào | Bài |
| `nguoi_moi` khi máy đang gánh ba việc | 30/32 mục | Đè phím 5,5 giây đồng hồ mà máy chỉ vẽ được 15 tới 19 khung, Minh mới đi 0,8 và 1,0 m. Không chặn mục sau | Bài: giữ tay tới khi đủ 40 khung |
| `tay` | 1 mục đỏ, 10 mục xanh giả | Điểm chạm nằm ngoài khung (bài học 5) | Bài |
| `tay` chạy ba luồng | 11/12 | Cú nhả tới muộn (bài học 6) | Bài |
| `qc` chạy ba luồng | 4/5 | Bài thoát trước khi hộp thoại kịp mở, nên không có giao dịch để ghi | Bài |
| `dem_mua` | 7/8 | Điểm rẽ chọn bằng tay rơi vào giữa dãy nhà | Bài: tìm phố bên thật từ bản đồ |
| `khung` | 6 trên 10 tổ hợp | Vùng bấm nhỏ hơn 44 px | **Game** |
| `xe` trên GitHub | 0/1 | Xe ở sát nút lúc rào lọt vào chợ (bài học 7). Nhật ký không in lý do nên phải dựng lại tại máy | **Game**; bài nay in luôn sổ của chiếc vi phạm |
| `toc_do_that` trên GitHub | 1/2 | 60 giây chỉ vẽ được 121 khung nên Minh mới đi 15 m | Bài: chạy tới khi đủ quãng 70 m |


### R9.1: la bàn giữ lối cũ sau khi lên xe hay khi phố rào

Chủ repo soi bản `8b3e6b8` và chỉ ra một lỗi chặn. Hai lỗi chồng nhau: game giữ lối cũ, còn bài thử thì tự xoá lối trước khi chấm nên không bao giờ thấy.

| | Trước, dựng lại trên bản cũ | Thay đổi | Sau, trên bản cuối | Bài giữ lại |
|---|---|---|---|---|
| Ghim lúc đi bộ rồi lên xe | Hồ sơ mới, 390×844, xe ở (114,26; −211,39): vẫn giữ lối đi bộ, còn 1.017,62 m, đầu tiên rẽ trái. Lối đúng cho xe 1.047,38 m, đầu tiên rẽ phải | Lối nhớ kèm đích, phương tiện và `traffic.epoch`; lệch một trong ba thì tính lại ngay khung ấy | 1.047,38 m, "↱ Rẽ phải 20 m", đúng từ khung đầu tiên, tìm thêm đúng một lần. Lên xe trước rồi ghim ra cùng lối ấy | `r9.mjs la_ban` |
| Xuống xe giữa đường | Vẫn giữ lối đi xe | như trên | Tính lại một lần, rồi đi bộ theo mũi tên được | `r9.mjs la_ban` |
| Phố rào, mở theo lịch thật | Ngồi trên xe ở Hàng Bạc tối thứ Bảy, qua 18 giờ vẫn chỉ xuyên chợ: 623,04 m, trong khi lối đúng 739,03 m | như trên, `traffic.epoch` do chính lịch phố tăng | 18 giờ 623 → 739 m; 19 giờ → 863 m; 20 giờ 12 và 23 giờ lối vẫn vậy; 0 giờ về đúng 623 m. Năm lần đổi lịch, năm lần tìm | `r9.mjs lich_pho` |
| Ngã rẽ đầu tiên không có tên phố | La bàn chỉ có mũi tên nhỏ và tên chợ, không nói rẽ | "↰ Rẽ trái", "↱ Turn right" kèm số mét, dùng đúng ô ghim sẵn có | [Ảnh trước và sau](vong-9/la_ban_truoc_sau.jpg) | `r9.mjs la_ban`, đọc chữ trên trang |
| Bài thử tự chữa lỗi | `loiLaBan` gán `L.P = null` rồi gọi `hoi` | Bài chỉ đợi rồi đọc bản sao, so với một lối tính riêng; sai thì đỏ kèm toạ độ, chữ la bàn, ảnh | Tắt phần sửa lúc chạy thì bài đỏ đúng lý do dù hàm đọc không đổi | `r9.mjs hong_la_ban`, gọi từ `am_tinh` |

Bốn ca đối chứng của chủ repo nằm trong `tools/loi_duong.mjs`, chạy trong khâu dựng: mã cũ trượt 4/4, mã mới đạt 4/4. Cùng tệp ấy có mười một ca nữa, gồm đứng yên hỏi 3.000 lần thì không tìm lại lần nào, đi trọn 1.006 m theo lối cũng không, rẽ nhầm 20 m rồi quay lại thì giữ lối, lạc 45 m thì tìm lại một lần.

Có thêm hai chỗ chỉnh nhỏ: gỡ ghim thì quên lối cũ, và khi không tìm ra lối thì hai giây sau mới thử lại thay vì thử mỗi lần hỏi. Ngã rẽ không tên nằm trong 32 m quanh đích thì không báo, vì tới đó la bàn đã chỉ thẳng vào đích.

**Bộ đo `?qc=r9`** từng chép 80 ký tự đầu của đường dẫn vào tệp. Nay chỉ còn bốn tham số biết trước (`qc`, `q`, `dpr`, `lang`), giá trị lạ bị bỏ. Thêm nhóm `di_chuyen` chỉ gồm khung Minh có dời chỗ, tách đi bộ và đi xe, ghi rõ đủ mẫu hay chưa (600 khung và 30 giây). Phiên dài quá 36.000 khung thì ghi rằng phút đầu chỉ tính trong phần còn giữ.

**8. Quan sát đường mà game đã tạo, không chỉnh trạng thái trước khi chấm (lỗi game, bị bài thử che).** Quan sát: bài `ngay` xanh 22/22, mà chủ repo soi thì thấy lên xe rồi la bàn vẫn giữ lối đi bộ. Giả thuyết: bản đồ sai. Phép bác bỏ: cùng một chỗ, tính mới thì đúng, đọc lối game đang giữ thì sai; và chính hàm đọc của bài đã xoá lối ấy trước khi đọc. Kết luận: game quên hỏi "lối này tính cho ai, lúc nào", còn bài thì chấm một lối do nó tự tạo. Giữ lại: bốn bài mới, và quy tắc trong `nguoi_choi.mjs`. Đổi từ vòng sau: hàm đọc của bài thử không được ghi gì vào game; bài mới nào cũng phải có một lượt tắt phần sửa để thấy nó đỏ.

#### Lệnh đã chạy trên bản cuối

Bảng này là lượt chạy trên bản `21c51e6e…` (SHA `100fd5e`), cài lại bằng `npm ci`. Cột cuối ghi cả lượt hỏng. Lên CI thì bản ấy đỏ; bảng của bản cuối `452f04a4…` nằm ở mục tiếp theo.

| Lệnh | Kết quả |
|---|---|
| `npm ci`, `npm run lint`, `npm run build`, `ban_dung.mjs`, `luong_ci.mjs`, `qc_r8.mjs` | thoát 0 |
| `loi_duong.mjs`, `do_may_test.mjs` | 15/15 và 11/11; `loi_duong` với `loi.js` của `8b3e6b8`: 0/4 |
| `xe_cho.mjs le rao --hat=20011,31,77` | 0 xe vào trái phép |
| `r9.mjs ngay --jobs=1` | 22/22 |
| `r9.mjs --jobs=3` | Lượt 1: 14/15 bài, `lich_pho` trượt một mục do bài (xem dưới). Sau khi sửa bài, bản dựng không đổi: hạt 20011 và hạt 31 đều 15/15 bài, 140/140 mục |
| `pho_co_r8.mjs --jobs=3` | 19/19 bài, 235/235 mục |
| `bo_ho_r7.mjs` | thoát 0, 932 giây |
| `npm test`, `life`, `accept`, `story`, `ho_guom_check.mjs choi`, `reach`, `physics`, `studio`, `moc_test`, `qc_bo_ho`, `xuong_xe_test`, `trong_nha_test`, `gen_check` | thoát 0 |

`lich_pho` trượt ở lượt 1: đứng chờ sáu giờ game thì xe Minh bị xe khác quệt, xê 1,5 m, nên quãng còn lại ngắn hơn 1,6 m so với lúc đầu. La bàn đúng; bài so với chỗ đứng cũ. Nay bài so tên các phố và trừ quãng bị xê.

#### Tìm lối tốn bao nhiêu

Máy dựng rảnh, 60 giây game, lên xuống xe 12 lần, hai lượt mỗi bản (`tools/do_loi.mjs`). Chỉ là thời gian tính, không phải tốc độ khung hình.

| | Bản `0536cf4c…` | Bản cuối |
|---|---|---|
| Số lần tìm lối | 1 (nên chỉ sai) | 13: một lần ghim, mười hai lần đổi phương tiện |
| Lần đầu, gồm dựng lưới đường | 42 và 44 ms | 44 và 47 ms |
| Mỗi lần sau | không có | trung vị 0,8 tới 0,9 ms, lâu nhất 1,8 ms |
| Khung tính trên 16,7 ms | 1 và 1 trên 1.800 | 1 và 2 trên 1.800; khung có đổi phương tiện không khung nào chậm |

#### CI đỏ trên `100fd5e` và bản sửa sau đó

Máy dựng xanh hết nhưng CI thì không: `ci`, `build`, `bo-ho` xanh, `pho-co` 18/19 bài và `hanh-trinh` 13/15 bài. Trang không được phát hành. Các nguyên nhân:

| Bài đỏ | Quan sát | Nguyên nhân | Sửa | Kiểm lại |
|---|---|---|---|---|
| `dem_dau`, một xe biến mất trước mắt | `BIEN_TRUOC_MAT: 1`. Sau đó `dem_di` trên máy dựng cũng gặp, và lần này bộ ghi kể đủ: xe đứng ở cuối chuyến cũ, vừa nhận chuyến ra khỏi bản đồ, bị gỡ khi cách 97 m trong tầm mắt | **Lỗi game, đã có trong bản vòng 8.** Xe hết lúc nghỉ thì nhận chuyến mới, nhưng phần còn lại của khung ấy vẫn tính trên đường cũ. Đường cũ một khúc thì xe bị gỡ ngay; đường cũ dài thì xe nhảy về đầu đường cũ một khung (đo được 164 tới 255 m ở Cầu Gỗ và Gia Ngư). Chưa chắc xe trên CI là đúng ca này, vì nhật ký lượt ấy chưa ghi chi tiết | Đọc đường sau khi đã nhận chuyến mới | Bài mới `xe_cho.mjs giao`: bản trước 7 xe tan và 12 xe nhảy chỗ trên 24, bản cuối 0 và 0 |
| (tìm thấy khi lần theo lỗi trên) | Xe tới nơi lúc khuất, khung sau máy quay kịp quay sang thì tan trước mắt | **Lỗi game**, hiếm | Xe đang trong tầm mắt thì tấp lề, rồi đi tiếp hoặc được gỡ lúc khuất | Bài mới `xe_cho.mjs mat`: bản trước tan 16/16, bản cuối 0/16 |
| `qc`, đứng 3 giây chỉ thêm 4 khung | Máy CI vẽ khoảng 2 khung mỗi giây | **Lỗi bài thử:** đợi theo giây trên máy chậm | Đợi theo số khung và quãng đường thật, có hạn 90 giây. Mức đòi hỏi giữ nguyên | Đạt trên máy dựng |
| `dem_mua`, quá hạn 900 giây | Vòng chạy lại trên máy dựng cũng đỏ một lượt, 3/8: Minh giằng co 40 lần cạnh quầy ô mai, sau lưng hai khách | **Lỗi bài thử:** gặp người đứng chắn thì bài tạt mù sang bên, đâm vào sạp rồi quay lại lối cũ. Dựng lại được ở Hàng Đào: 2 trên 43 lượt đi dọc phố không tới nơi, và cả hai lần đều đo thấy còn hướng đi ra, nên người chơi không bị nhốt. Lượt trên CI không rõ là giằng co hay chỉ chậm | Bài dò một lối vòng quanh người và sạp như người thật; bị vây kín thì đứng đợi. Vẫn đỏ nếu đứng im quá 6 giây. Hạn mỗi tiến trình 900 → 1.500 giây | 51 lượt đi dọc phố trên ba hạt: tới nơi cả 51 |

Có một bản sửa phải bỏ: ban đầu em giữ cả xe đi ra khỏi bản đồ khi còn trong tầm mắt, và 13 xe dồn lại ở một cổng rìa. Nay chỉ giữ xe tới nơi trong phố; cổng rìa ghi vào [KNOWN_ISSUES.md](KNOWN_ISSUES.md).

`life` cũng đỏ một lượt trên bản mới ở mục âm thanh: bài so trung bình tiếng còi ở chỗ thoáng với chỗ khuất, mà hai nhóm nằm ở hướng khác nhau nên lệch ngược 0,01. Nay bài so từng chỗ khuất với chính chỗ ấy khi bỏ nhà che, chặt hơn trước.

Bản sửa đầu `a6bf251` (dựng ra `b4afae50…`) xanh trọn trên CI, nhưng cùng lúc `pho_co_r8` trên máy dựng đỏ hai mục nên bản ấy không được xin duyệt. Một mục là lỗi giao chuyến ở bảng trên: lúc đầu em chỉ thấy ca máy quay và loại nhầm ca này. Mục kia, `dem_dung` báo rào dựng đè lên người, là do bài soi mỗi nửa giây một lần: game chừa 0,3 m quanh người khi dựng, còn người đi bộ kịp bước thêm khoảng 0,7 m trước lần soi (suy ra từ cách tính, chưa bắt lại được đúng lượt). Nay bài soi ngay khung sau khi dựng.

Bản `8913406` lại đỏ một mục trên CI: `oto_vong`, ô tô biến mất ngay khung đầu ở phố vừa rào; máy dựng thì xanh cả ba hạt. **Lỗi bài thử, đã dựng lại được:** bài dời Minh tới trước mũi xe mà máy quay còn ở chỗ cũ, nên khung kế tiếp game coi xe là khuất mắt; cứ 16 khung game xét gỡ xe khuất trong phố rào một lần. Rơi đúng khung ấy thì cách dựng cũ mất xe 6/6 lần, dời cả máy quay thì còn 12/12. Game không đổi.

**9. Xanh trên máy nhanh chưa phải là xanh.** Quan sát: hai bài chỉ hỏng ở máy chậm hay khi có người đứng đúng chỗ. Đổi từ vòng sau: bài chạy theo giờ thật phải đợi theo số khung; máy chơi phải tránh người bằng cách nhìn quanh, không tạt mù.

#### Lệnh đã chạy trên bản cuối `452f04a4…`

| Lệnh | Kết quả |
|---|---|
| `npm run lint`, `npm run build`, `ban_dung.mjs`, `luong_ci.mjs`, `qc_r8.mjs`, `loi_duong.mjs`, `do_may_test.mjs` | thoát 0 |
| `xe_cho.mjs le rao khe mat giao --hat=20011,31,77` | 15/15 phiên: 0 xe vào trái phép, 0 tan trước mắt, 0 nhảy chỗ |
| `r9.mjs ngay --jobs=1` | 22/22 |
| `r9.mjs --jobs=3`, hạt 20011 và 31 | 15/15 bài, 142/142 mục, cả hai hạt |
| `pho_co_r8.mjs --jobs=3`, hạt 20011, 31, 77 | 19/19 bài, 235/235 mục, cả ba hạt. Sau đó CI đỏ ở `oto_vong`; sửa bài rồi chạy lại riêng `oto_vong` ba hạt: đạt |
| `bo_ho_r7.mjs` | thoát 0, 534 giây |
| `npm test`, `life`, `accept` | thoát 0 |
| `story` | **Lượt đầu đỏ một mục**, chạy cùng lúc với hai bộ khác. Ba lượt chạy riêng sau đó đều thoát 0. Nguyên nhân ở [KNOWN_ISSUES.md](KNOWN_ISSUES.md) |

Trên CI: `100fd5e` đỏ, `a6bf251` xanh trọn nhưng bị thay vì còn lỗi xe, `8913406` đỏ ở `oto_vong`. Kết quả của SHA cuối ghi ở PR, không ghi ở đây vì sửa trang này là đổi SHA. Không đo lại góc nhìn: từ bản đã đo tới bản cuối không có thay đổi giao diện hay mã vẽ.

### R9.2: lượt `main` đỏ sau khi gộp PR 31

Gộp xong `6ee86bd` (CI xanh), lượt `main` trên `bb52861` đỏ ở `dem_mua`: đụng hạn 1.500 giây lúc đi chiều về. Bước chặn phát hành chạy thật lần đầu và làm đúng việc: trang vẫn là bản vòng 8.

**Em đã bỏ sót một dấu hiệu.** Trong lượt PR xanh trước khi gộp, `dem_mua` mất 1.227 giây, gấp ba lần hai lượt trước. Số ấy có trong nhật ký, em không báo.

| Bài đỏ | Quan sát | Nguyên nhân | Sửa | Kiểm lại |
|---|---|---|---|---|
| `dem_mua` hết giờ (`main`) | Cùng một bản dựng: 361, 1.227, rồi trên 1.500 giây. Thêm số đo nhịp rồi chạy lại trên CI: bước game vẫn 3 tới 8 ms, không đợi ô phố, nhưng mỗi lần trả lượt cho trình duyệt mất 0,1 tới 4,9 giây | **Trình duyệt của CI.** Máy dựng chạy Chromium đầy đủ, CI để mặc định nên chạy `chrome-headless-shell`. `dem_mua` cầm chuột, game xin khóa con trỏ, và ở bản rút gọn thì từ lúc khóa được mỗi lần trả lượt chậm hẳn. Đối chứng trên máy dựng: bản rút gọn 105 ms, chặn khóa còn 16 ms; Chromium đầy đủ có khóa vẫn 18 ms; tắt tiếng không đổi gì | Mọi công cụ mở Chromium đầy đủ (`channel: 'chromium'`). Không nới hạn, không bỏ bài | Trên máy dựng, chạy chung với hai bài khác: 90 giây |
| `oto_vong` (PR 32) | Ô tô đứng kề hông rồi đẩy Minh đi 2,8 m | **Lỗi game, có từ trước vòng 9.** Xe vòng qua người xong, hoặc đợi đèn đỏ ngay cạnh người, thì muốn về làn. Phép hỏi "có vướng ai không" chỉ tính lúc mũi xe tới nơi, nên khi thân xe đang kề hông người thì nó trả lời là không vướng | `Flow.ep()`: chưa qua hết đuôi thì không dạt về phía người (`traffic-flow.js`) | Bài mới `xe_cho.mjs ep`, hai hạt: mỗi hạt 32 xe, bản trước ép 27, đẩy tới 1,75 m; bản sửa ép 0 |
| `xe`, mục `thu7mua` (PR 32) | Chợ mở lại mà không thấy xe nào qua | **Lỗi bài thử.** Phố mở thật, 0/21 đoạn còn rào, nhưng nửa đêm mưa thì 35 tới 45 giây mới có một xe, mà bài chỉ nhìn 100 giây: cứ chừng mười hai lượt lại có một lượt không thấy | Bài kiểm thẳng cờ rào (chặt hơn trước) và nhìn tới 10 phút | Ba hạt đạt: thấy ba xe sau 17, 29 và 95 giây |

**10. Máy dựng và CI phải chạy cùng một trình duyệt.** Quan sát: mất ba lượt CI đi tìm một chỗ chậm không bao giờ có ở máy dựng. Đổi từ vòng sau: bài xanh mà lâu gấp đôi lần trước thì coi là có chuyện, phải nói ra trước khi xin gộp.

#### Lệnh đã chạy trên bản cuối `0b2cbe82…`

| Lệnh | Kết quả |
|---|---|
| `npm run lint`, `npm run build`, `ban_dung.mjs`, `luong_ci.mjs` | thoát 0 |
| `r9.mjs --jobs=3` | 15/15 bài, 143/143 mục |
| `pho_co_r8.mjs --jobs=3` | 19/19 bài, 235/235 mục |
| `pho_co_r8.mjs oto_vong`, thêm hạt 31 và 77 | đạt |
| `xe_cho.mjs le rao khe mat giao ep thu7mua --hat=20011,31,77` | 21/21 phiên |
| `npm test` | thoát 0 |

`bo_ho_r7`, `accept`, `life` và kết quả CI của SHA cuối ghi ở PR. Không đo lại góc nhìn và dung lượng: chỉ đổi luật lái xe, không đổi hình hay mã vẽ.

### R9.3: lượt `main` đỏ sau khi gộp PR 32

PR 32 xanh trên `95d996c`, gộp thành `3af2593`, cùng bản dựng `0b2cbe82`; lượt `main` đỏ ở `oto_vong` 3/4 mục. Phát hành lại bị chặn, trang vẫn là bản vòng 8. `dem_mua` lần này xanh.

Bài hỏng vì ô tô lách qua Minh đang đứng yên mà chỉ hở 0,14 m, hạn 0,15. Hụt có một phân, nhưng không nới hạn: dựng lại cảnh ấy vài trăm lượt thì có lượt hở 0,07 m và có lượt đè vào chỗ Minh đứng.

| Quan sát | Nguyên nhân | Sửa | Kiểm lại |
|---|---|---|---|
| Xe kẹt giữa chợ, lùi một bước lấy đà thì quét sát Minh | **Lỗi game.** `trongSau()` chỉ xem sau lưng có xe không, không xem có người không | `Flow.nguoiSau()`: xem trước khi lùi và trong lúc lùi | `xe_cho.mjs duoi`, kiểu lùi: bản trước 22/22 xe chạm Minh, bản sửa 0/22, hở nhỏ nhất 0,39 m |
| Xe dạt ra xa Minh mà khoảng hở lại hẹp đi | **Lỗi game.** Đánh lái thì thân xoay quanh tâm, đuôi văng sang phía ngược lại. `ep()` ở R9.2 chỉ xét chiều dạt ngang | `Flow.xoay()`: góc xoay không vượt khoảng hở thật với người đứng cạnh, chừa 0,25 m | `duoi`, kiểu văng: bản trước 11/16 xe sát dưới 0,15 m, hai xe chạm; bản sửa 0/16, hở nhỏ nhất 0,31 m |
| Lượt dựng lại đầu tiên hay có xe đẩy Minh ngay khung 0 | **Lỗi bài thử.** Minh bị đặt chồng lên một ô tô khác | `oto_vong` chọn lượt mà chỗ sắp đặt Minh đang trống | |
| Lượt hỏng mất 42,7 giây, sát hạn 45 | **Bài đo lẫn việc khác.** Có lượt xe đứng 21 giây đợi khách đi chợ | Hạn 45 giây chỉ tính việc vòng qua Minh; đứng đợi người hay xe khác thì không tính, trần chung 120 giây | 640 lượt: một lượt quá 45 giây, vì đợi khách |

Sau khi sửa, 1.097 lượt ô tô gặp Minh trong chợ vừa rào: hở nhỏ nhất 0,20 m. Từ 19 giờ chợ đông thì khách đi bộ vẫn có thể lấn Minh 0,15 tới 0,3 m; đó là luật chen vai có sẵn trong `player.js`, không phải xe.

**11. Bài có xe mà hụt sát hạn thì dựng lại vài trăm lượt.** Quan sát: R9.2 sửa đúng một đường ép người rồi dừng, trong khi còn hai đường nữa; ba hạt đều xanh nên không thấy. Đổi từ vòng sau: đo khoảng hở nhỏ nhất qua nhiều lượt, không chỉ đếm va chạm.

Kết quả lượt kiểm đủ và CI của SHA cuối ghi ở PR.

### Ba kết luận

1. **Xác nhận kỹ thuật: đạt trên máy dựng**, sau ba lượt CI, hai lượt đỏ. Đủ danh sách lệnh nghiệm thu, hai hạt cho bộ vòng 9, ba hạt cho phố cổ, không góc nào trong 7 góc đo lại vượt trần. Bước chặn phát hành trên `main` đã chạy thật một lần và chặn đúng, xem R9.2.
2. **Thử thiết bị: chưa có.** Bộ đo đã sẵn sàng và đã kiểm trên trình duyệt giả lập, nhưng chưa có số nào từ điện thoại thật.
3. **Kết quả người chơi: chưa có.** Máy chơi đi được từ nút Bắt đầu tới ô mai, chợ rồi về hồ, cả theo lối lẫn theo mũi tên. Nó biết trước phải mở bản đồ và gõ tên chợ, nên không nói được người mới có làm được không.

Vì mục 2 và 3 còn trống nên vòng 9 **chưa hoàn tất toàn bộ**; phần làm được trên máy dựng thì xong.

## Việc còn lại sau vòng 9

| Mức | Việc | Ở đâu |
|---|---|---|
| **Cao** | Chưa đo máy thật, chưa có người mới chơi thử | [vong-9/CHOI-THU.md](vong-9/CHOI-THU.md) |
| Vừa | 14 cột sáng chỉ đường đứng sai chỗ, ngoài tuyến | `tools/mau/moc_can_xem.json` |
| Nhẹ | Xe có sẵn trong phố lúc rào phần lớn biến mất khi khuất mắt | `traffic-flow.js` |
| Nhẹ | Nhà quanh ngã rẽ cạnh chợ còn là tường trơn; nhà ngay góc Hàng Đào, Hàng Ngang chưa đổi | (−330; −1000), (−158; −584) |

## Đề xuất cho vòng 10

Chỉ làm sau khi R9.1 được nghiệm thu kỹ thuật. Chưa làm gì của vòng này.

**Cho bốn người mới chơi chuyến đầu tiên trên hai điện thoại, mỗi máy hai người, đúng bản đã duyệt.** Chưa có người thật thì ghi chưa đo, không tự điền. Không dùng bản lưu cá nhân để thử. Muốn thử trước khi gộp thì chạy Vite preview trong mạng tin cậy; trang công khai vẫn là bản trên `main` cho tới khi phát hành xong.

1. Chỉ nói: "Từ Bờ Hồ, thử tìm một món ô mai rồi đưa Minh đến chợ Đồng Xuân."
2. Ghi mốc cuối cùng tự đi được, lần đầu cần giúp và nguyên nhân: không biết thao tác, bị chỉ sai đường, quầy chưa mở, hay máy khựng.
3. Đi đoạn đêm mưa, rồi hỏi nhận diện tám ảnh không HUD, tách 6 ảnh phố và 2 ảnh chợ. Trả lời tự do trước, lựa chọn sau. Mốc thăm dò: đúng ít nhất 6 trên 8.

| Kết quả | Việc tiếp theo |
|---|---|
| Hai người vấp cùng một chỗ | Sửa đúng chỗ ấy trước |
| Máy mức Nhẹ có p50 trên 33,3 ms hoặc p95 trên 50 ms lúc đang đi, đủ mẫu | Khoanh đúng đoạn phố nặng |
| Ít nhất 3 trên 4 người tự đi hết, không chỗ vấp nào lặp lại, cả hai máy đạt | Lúc ấy mới đề xuất mở rộng |

## Phát hiện của vòng 10

Vòng 10 bắt đầu từ `f79ca42` (băm bản dựng `690fd448…`, 56 tệp). Bản cuối: `e95cc38cedf3f40b722689bc7646b6b2fe64c9cad250e87d7133e5800cedc0ce` (58 tệp). Một lát cắt: đi thật vào sảnh trước chợ Đồng Xuân, giữ một đầu tấm vải cho cô bán hàng, hôm sau gặp lại đúng tấm ấy ở Hàng Ngang. Cái gì tự đặt, cái gì theo bản đồ: [vong-10/SANH-CHO.md](vong-10/SANH-CHO.md).

### Bảng cho chủ repo

| Nhóm | Vấn đề | Bằng chứng ở vòng 9 | Thay đổi | Kết quả bản cuối | Bài giữ lại |
|---|---|---|---|---|---|
| A | Vòm chợ là tấm đen, đi tới là đứng khựng | Giữ W 180 bước từ (−332,53; −1007,78): đi được 3,70 m | Ba vòm mở thật, sảnh sâu 8,5 m, tường và hình cùng đọc một mặt bằng | 55/55 đường vào, 6/6 cặp cửa, 80 đoạn tường không trùng, bốn cách nạp như nhau | `dong_xuan_r10.mjs tinh nap di_lai loi_ra`, `trong_nha_test.mjs` |
| A | Xe máy, bản lưu cũ, đường sát chợ | | Dắt xe trong sảnh chừng 1,5 m/s, không hất người; bản lưu trúng quầy thì xích ra chỗ gần nhất | Đường 6723 lệch −2/0/+2 m: 0 chạm trên 579 điểm; bản lưu vòng 8, 9 chép nguyên mở được | `xe luu_cu luu_vong_truoc` |
| B | Bên trong phải ra chợ ở mọi giờ | | Nắng qua vòm tính theo hướng mặt trời thật, đèn quầy khi trời tối hay mưa, tiếng xe dịu đi, mưa gõ mái tôn | Tiếng xe nền trong sảnh còn chừng một phần tư ngoài phố, đổi dần không nhảy | `am_thanh gio may_quay man_hinh` |
| C | Người thật chứ không phải hình nộm | | Cô bán vải, chú vác hàng, chị khách, mỗi người một mã cố định | Đứng xem một phút thấy cô mở, trải, đo, gấp, trao gói mà không cần Minh | `mot_phut` |
| D | Một việc làm bằng tay | | Giữ đầu vải: kẻ sọc hoặc hoa vuông, kéo cho căng, buông lúc nào cũng được | Chạm và phím đều trọn vẹn; tám cách bỏ dở đều êm, không cảm ơn nhầm | `vai_a vai_b vai_bo` |
| E | Hôm sau thấy hệ quả | | Chỉ ghi lúc cô kẹp; tiệm ở Hàng Ngang treo đúng mẫu | Ba lượt cùng góc, cùng giờ, cùng hạt ra ba ảnh khác nhau; tắt mở lại vẫn đúng | `hom_sau tai_lai` |
| F | Bài cũ đếm cứng 32 đoạn tường | `pho_co_r8.mjs cho_kin` | Đếm theo mặt bằng, thêm "một lần đăng ký", "không đoạn trùng", ép từ cả ba cửa và hai trụ | 5/5, vùng cấm sau lưng sảnh giữ nguyên | `cho_kin`, `am_tinh` (ba bản cố ý hỏng) |

### Bài học

1. **Chú thích nuốt mất lệnh.** *Thấy:* bài âm thanh đọc tiếng xe nền bằng 0 cả ngoài phố lẫn trong sảnh. *Giả thuyết:* máy thử không mở được âm thanh. *Bác bỏ:* bật âm thanh thật bằng `OfflineAudioContext`, tiếng mưa có số mà tiếng xe vẫn 0. *Nguyên nhân:* em thêm một chú thích `//` vào giữa dòng dài, phần sau của dòng, gồm cả lệnh phát tiếng xe, thành chú thích. ESLint không báo. Lỗi do chính vòng này sinh ra, chưa lên bản công khai. *Đổi:* dùng `/* */`, rà lại mọi dòng đã sửa. *Giữ:* `am_thanh`, nay đòi tiếng xe ngoài phố phải lớn hơn 0. *Số cuối:* 0,118 ngoài phố, 0,030 trong sảnh.
2. **Bài kiểm xanh vì không đo được gì.** *Thấy:* bản đầu của `am_thanh` có điều kiện "không có tiếng thì bỏ qua". *Bác bỏ:* bỏ điều kiện ấy thì đỏ ngay và lộ lỗi số 1. *Đổi:* phép đo nào cũng phải chứng minh mình có đo. *Giữ:* `r.co && ngoài > 0,005`.
3. **Lời mời bị chính Minh chắn.** *Thấy:* đứng đúng chỗ tự nhiên trước quầy thì đợi mãi không được mời. *Giả thuyết:* chị khách vắng. *Bác bỏ:* chị đang ở đó nhưng không tới được chỗ xem vì Minh đứng trên đường. *Đổi:* chị có hai chỗ đứng, chỗ nào trống thì tới. *Giữ:* `tai_lai`, `vai_a`.
4. **Cầm được mà không buông được.** *Thấy:* trên màn chạm, đang giữ vải thì nút bàn tay biến mất. *Nguyên nhân:* nút chỉ hiện khi có lời mời. *Đổi:* đang giữ thì nút ở lại làm nút buông. *Giữ:* `man_hinh` (năm cỡ màn, 44×44, nhả ngón ngoài nút, xoay máy khi đang giữ).
5. **Tấm vải bay một mình.** *Thấy:* màn dọc, lưng Minh sát tường thì máy quay lọt vào người, Minh ẩn đi, chỉ còn tấm vải lơ lửng. *Đổi:* lúc giữ vải máy quay nhìn qua vai. *Giữ:* `man_hinh`, `may_quay`.
6. **Đếm bộ nhớ lấy nhầm mốc.** *Thấy:* số hình tăng từ 62 lên 69 sau ba vòng, giống rò rỉ. *Bác bỏ:* chạy tám vòng, từ vòng 2 tới vòng 8 chỉ đổi giữa 60 và 61. *Nguyên nhân:* vòng 1 các ô phố còn đang nạp lại. *Đổi:* so vòng 5 với vòng 2 và siết sai số từ 6 xuống 3. *Giữ:* `ngan_sach`.
7. **Lỗi chỉ mắt mới thấy.** *Thấy:* trong ảnh trước/sau có "cái đầu người" trên đống kiện. *Nguyên nhân:* cuộn vải đặt lùi sau kiện và cao hơn 12 cm, lơ lửng giữa không khí; đầu cuộn sẫm màu. Không bài số nào bắt được. *Đổi:* gác hẳn lên hai kiện trên cùng. *Giữ:* chưa có bài tự động; phải xem ảnh `nap_*` và `cham_1_cua` mỗi vòng.
8. **Đèn hắt mặt tiền lọt vào nhà.** *Thấy:* ban đêm tường lưng sảnh có vệt sáng hình vòm và sàn cháy sáng. *Nguyên nhân:* đèn hắt mặt tiền không biết có trong và ngoài. *Đổi:* đèn ấy tắt dần khi qua ngưỡng cửa. *Giữ:* `gio` (đêm mưa, 0 giờ).
9. **Bài xanh nhưng số giây kể chuyện khác.** *Thấy:* `vai_bo` xanh cả, mà nhật ký ghi có lượt "đợi 72 giây" mới được mời. *Giả thuyết:* bài đứng sai chỗ. *Bác bỏ:* đứng đúng trước quầy ở mười thời điểm bất kỳ, có lượt đợi 74,5 giây. *Nguyên nhân:* chị khách nhận gói xong thì đi hẳn ra phố, vắng thêm tới 42 giây, không biết có người đang đợi. *Đổi:* thấy có người đợi thì chị ngoái lại; quãng vắng trôi nhanh gấp ba khi Minh ở quầy. *Giữ:* `doi_moi`, trần 30 giây. *Số cuối:* lâu nhất 16 giây trong mười lượt. Bản sửa đầu nới tay quá: ai đứng xem cách quầy 5 m cũng níu chị lại, `mot_phut` đỏ vì mất cảnh ra về, nên chỉ tính người đứng ngay ở quầy.

10. **Xanh ở máy này, đỏ trên GitHub, và lần sửa đầu chưa đủ.** *Thấy:* lượt CI đầu (`5f6fd7e`) bốn ca đỏ vì trang không mở xong trong 90 giây, 19 ca kia xanh. *Giả thuyết 1:* mở quá nhiều trang một lúc. Ép một nhân thì tái hiện được, giới hạn hai trang mỗi ca thì hết. *Bác bỏ một phần:* lượt CI sau (`d84943e`) vẫn đỏ một ca, `mot_phut`, dù chỉ còn hai tiến trình. *Thấy tiếp:* `hom_sau` chạy ngay cạnh trong cả hai lượt, và chậm hơn máy này bốn lần trong khi ca khác chậm hai lần. *Nguyên nhân:* để máy quay đứng yên, `hom_sau` vẽ thật 72 khung mỗi trang; không có GPU thì mỗi khung chiếm hết các nhân. *Đổi:* bước mà không vẽ, chỉ vẽ mấy khung cuối để chụp; giữ cả giới hạn hai trang (`tung`), CI hai tiến trình. Không nâng trần 90 giây, không chạy lại lấy may. *Giữ:* trang nào mở quá 45 giây thì ghi vào nhật ký. *Số cuối:* hai nhân, `hom_sau` từ 118 xuống 47 giây, ca chạy cạnh từ 62 xuống 25 giây, vẫn 21/21 mục và ba ảnh như cũ.

11. **Vượt trần ở góc ngoài cửa.** *Thấy:* so 82 góc, `cho_cua` mức Nhẹ thêm 21.145 tam giác, trần 20.000. *Giả thuyết:* do người qua đường. *Bác bỏ:* ghép cặp 14 thời điểm vẫn có lúc thêm hơn 22.000 ở `cho_cua` và `cho_ket`. *Nguyên nhân:* hàng hoá 12.667 tam giác vẽ đủ cả khi đứng ngoài phố, gồm hai kệ áp lưng tường mặt tiền mà ngoài phố không nhìn tới. *Đổi:* bỏ mặt khuất trong chồng vải, sau kiện; bớt cạnh của nón, rổ, bát; hàng trên hai kệ ấy và lõi giấy của cuộn vải thành lưới riêng, chỉ vẽ khi máy quay trong hoặc sát cửa. Không bỏ món nào, không bớt người, không nới trần. Có thử cuộn vải sáu cạnh, nhìn gần thấy góc cạnh nên trả lại bảy. *Số cuối:* từ ngoài phố còn 8.403; trung vị cặp cao nhất 16.772. Còn 3 trong 56 cặp vượt 20.000, cả ba ở `cho_cua`, cao nhất 21.668; ở góc ấy riêng bản cũ đã tự dao động từ 144.538 tới 163.163 vì người qua lại. So lại đủ 82 góc cả hai mức: `cho_cua` còn thêm 17.849, không góc nào vượt.

12. **Hai bên nhường nhau mãi.** *Thấy:* CI trên `379674b`, lần đẩy chỉ đổi tài liệu, đỏ ở `ngo_ben`: Minh "đứng im quá 6 giây" cạnh một xe máy đang đợi Minh. Sửa xong chạy lại cả bộ ở máy này thì `hanh_trinh_phim` đỏ: đi xe được 1.008,8 m trên 1.027. *Giả thuyết 1:* Minh bị xe nhốt thật. *Bác bỏ:* đứng sát hông xe, giữ một phím 1,5 giây là bước ra 1,8 m, cả ba hướng; Minh dựng xe đứng yên giữa làn 150 giây thì xe trong dòng lâu nhất 32,5 giây là tự lách. *Giả thuyết 2, cho lượt đi xe:* có gì khoá điều khiển theo đồng hồ thật. *Bác bỏ:* không có chỗ nào khoá; tổng giờ game 478 giây, lượt xanh chừng 300, tức là xe chạm trần 420 giây của chặng. *Nguyên nhân:* cả hai nằm ở người lái của bài kiểm. Chạm hông xe thì Minh đứng cách tâm xe 0,6 m, lọt trong vòng cấm 1 m của phép dò lối, mọi bước đầu đều bị cấm nên nó đứng đợi chiếc xe đang đợi nó. Đi xe thì nhích tới, phanh, nhích tới, phanh tới hết giờ. *Đổi:* đang lọt trong vòng cấm thì được bước ra xa, ra rồi vẫn giữ đủ khoảng cách cũ; lái xe mà 12 giây không tiến nổi 3 m thì lùi ra, vòng qua đầu hay đuôi xe, bằng cần và phanh của game. Không nới hạn 6 giây hay 420 giây; game không đổi, băm bản dựng giữ nguyên. *Sai giữa chừng:* bản đầu của ca đi xe tự đỏ, xe khựng giữa đường trống. Đó là chiếc xe em ghim: trong lượt cập nhật nó vẫn va chạm ở chỗ cũ trên lộ trình. Rút nó khỏi lượt ấy (`ghimXe`), bỏ hết số đo cũ, đo lại từ đầu. *Giữ:* `xe_chan`, `lai_xe_chan` trong `r9.mjs`, cả hai đỏ với người lái cũ. *Số cuối:* 36 thế xe đứng chắn, người lái cũ hỏng 9 (7 thế chắn ngang, 2 thế ô tô ngay trước mặt), người lái mới qua cả 36, lặp 216 lượt đều qua, lâu nhất 58,6 giây. *Chưa chắc:* lượt đi xe đỏ ấy không ghi lại xe nào chắn, và 112 lượt trọn chặng sau đó với người lái cũ không gặp lại, nên đây là suy từ dấu hiệu trùng khớp, chưa bắt tận tay. Từ nay chặng đỏ thì ghi rõ lý do và chỗ dừng.

13. **Nút mời thiếu một điểm ảnh.** *Thấy:* CI trên `b85105c` đỏ ở `man_hinh`: màn 360×800, nút mời 43×44 px. Mọi lượt trước xanh, cùng một mã game. *Giả thuyết:* bài đo sớm, chữ chưa kịp hiện. *Bác bỏ:* 43 px là cỡ thật của dạng gọn: đã làm việc ấy đủ năm lần, hoặc màn nhỏ chật chỗ, thì nút chỉ còn biểu tượng. Các lượt xanh chỉ vì gặp đúng lúc nút đủ chữ. *Nguyên nhân:* CSS cho dạng gọn đủ cao mà không giữ bề rộng. Đo từng hàng ở mọi khung thì lộ thêm hàng "việc kế bên" cao 40 px; bài cũ đo gộp hai hàng nên bỏ sót. *Đổi:* hai dòng CSS, cả hai đủ 44 px; không hạ mức của bài. *Giữ:* `man_hinh` đo từng hàng ở mọi khung nút hiện, tách dạng gọn và đủ chữ; đỏ 6 mục với bản cũ, xanh với bản mới ở hạt 20011, 31, 62, 77.

14. **Lời nhắc còn trong suốt lúc đo.** *Thấy:* gộp PR 34 xong, lượt CI của `main` (`5032bb1`) đỏ ở `hanh-trinh`, ca `khung`, 844×390: không thấy lời nhắc đầu tiên, và chỉ đếm được 8 nút thay vì 9. Bước phát hành bị chặn, trang giữ bản vòng 9. Cùng cây mã ấy đã xanh trên nhánh. *Giả thuyết 1:* Minh đã lên xe hay lời nhắc hết giờ. *Bác bỏ:* lặp 12 lượt ở ba mức ghìm CPU, trạng thái game giống hệt nhau, lời nhắc đang bật. *Nguyên nhân:* hiệu ứng hiện dần của CSS chạy theo đồng hồ thật; bài đợi 400 ms cố định rồi đo, máy nghẽn thì `#dan` và `#minimap` còn trong suốt. Đo sớm ở máy này cũng mất đúng `minimap`, còn 8 nút. *Đổi:* bài đợi mọi hiệu ứng chuyển chạy hết rồi mới đo, quá 15 giây là lỗi có nêu tên (`hienXong` trong `r9.mjs`). Game không đổi. *Thử hai chiều:* làm hiệu ứng chậm đi thì bài cũ đỏ đúng kiểu CI, bài mới xanh; giấu hẳn lời nhắc thì bài mới vẫn đỏ. *Chưa chắc:* nhật ký CI không ghi độ mờ lúc ấy, nên phần "máy CI nghẽn" là suy từ dấu vết trùng khớp.

15. **Người khách vừa định đi.** *Thấy:* CI của PR 35 (`fe2452c`) đỏ ở `pho-co`, ca `omai_khach`, một mục có từ vòng 8: Minh tới mua mà khách không lùi sang chỗ đợi. PR ấy không đụng quầy ô mai hay bộ phố cổ. *Giả thuyết:* khách tự rời quầy trước lúc Minh bấm mua. *Bằng chứng:* khách chỉ nhường khi Minh đã bấm mua hoặc đứng sát dưới 0,85 m, mà chỗ mua cách chỗ khách 1,12 m; bài thì đặt Minh vào rồi 20 khung sau mới bấm. Chọn đúng khách sắp hết giờ xem thì ra y dấu vết trên CI: khách rời quầy 0,37 giây trước cú bấm, cách gần nhất 0,6 m, Minh vẫn trả đúng 30.000 đ. *Nguyên nhân:* bài bắt khách ở thời điểm bất kỳ; game làm đúng. *Đổi:* hỏi hai cảnh riêng: khách vừa đứng xem thì phải lùi sang chỗ đợi, khách vừa quyết xong thì Minh vẫn mua được và không ai đụng ai. Game không đổi.

### Nghi ngờ rồi đo, không phải lỗi

- Tường lưng sảnh hở khi mô hình tới muộn: ép vào tường trước, trong và sau lúc mô hình tới, không lọt; tường không đăng ký lại (`nap`).
- Xe trong dòng giao thông coi sảnh là phố tắt: 60.107 lượt xét trong 50 giây trước chợ, 0 lần cắt qua (`xe`).
- Người chơi bị nhốt khi tới giờ dọn: sáu mốc giờ (7, 17 giờ 21, 17 giờ 45, 18, 19 giờ thứ Bảy, 0 giờ), Minh đứng yên không bị đẩy, sau đó vẫn ra vào được cả ba cửa (`gio`).

### Lệnh đã chạy trên bản cuối

Một máy 4 nhân, Node v22.24.0, Chromium với SwiftShader, bản `e95cc38c…`. Chạy lại trọn danh sách sau lần sửa cuối, không chép số của bản trước.

| Lệnh | Kết quả | Giây |
|---|---|---|
| `dong_xuan_r10.mjs --jobs=3`, hạt 20011 | 23/23 ca | 377 |
| như trên, 12 ca dễ sai, hạt 31 và 77 | 12/12, 12/12 | 233, 230 |
| `lint`, `ban_dung.mjs`, `luong_ci.mjs`, `studio`, `loi_duong.mjs`, `qc_r8.mjs`, `qc_bo_ho.mjs`, `physics` | đạt | từ 5 trở xuống |
| `reach`, `moc_test.mjs`, `xuong_xe_test.mjs`, `trong_nha_test.mjs` | đạt | 7, 8, 20, 2 |
| `npm test`, `story`, `life`, `accept` | đạt | 83, 84, 81, 259 |
| `bo_ho_r7.mjs` | đạt | 540 |
| `pho_co_r8.mjs --jobs=3` | đạt cả | 375 |
| `r9.mjs --jobs=3`, có `xe_chan`, `lai_xe_chan` | đạt cả | 417 |
| `xe_cho.mjs ep duoi rao`, hạt 20011, 31, 77 | đạt | 61 |
| `ui_check.mjs` (ngoài danh sách, không nằm trong CI) | **2 mục đỏ** | 74 |

Hai mục đỏ của `ui_check` có từ trước vòng này: bản vòng 9 `690fd448…` đỏ y hệt, 84 dòng bố cục hỏng trùng nhau từng dòng (chữ của các nút tròn góc trên), không dòng nào về nút mời. Chưa sửa.

CI: `4028f0c` xanh; `379674b` đỏ ở `hanh-trinh` (bài học 12); `b85105c` đỏ ở `cho-dong-xuan` (bài học 13), `hanh-trinh` xanh; `cecfbc9`, mã game và bài kiểm cuối cùng, xanh cả. Sau `cecfbc9` chỉ đổi tài liệu. `5032bb1` trên `main`: đỏ ở `hanh-trinh` (bài học 14), chưa phát hành. `fe2452c` (PR 35): đỏ ở `pho-co` (bài học 15).

Không chạy: điện thoại thật, trình duyệt khác Chromium.

### Ba kết luận

1. **Chất lượng kỹ thuật: đạt ở máy dựng và CI.** Từ trang trắng, bằng nút và phím thật: đi vào, giữ vải, ra vòm khác, về hồ. Phần hôm sau kiểm riêng: đổi giờ bằng nút của game, nhưng chỗ đứng ở Hàng Ngang do bài bày sẵn. Đủ 82 góc trong trần cả hai mức. Còn một chỗ sát: `cho_cua` mức Nhẹ có 3 trong 14 thời điểm thêm hơn 20.000 tam giác, cao nhất 21.668.
2. **Người mới trên điện thoại: chưa đo.** Màn 390×844 giả lập đi hết hành trình chạm, nhưng đó không phải điện thoại, và máy chơi biết trước phải làm gì.
3. **Người chơi có nhận ra việc mình làm vào hôm sau không: chưa đo.** Kỹ thuật thì đúng tấm vải, đúng tiệm, đúng ngày. Tấm hoa vuông nổi rõ ở cửa tiệm; tấm kẻ sọc sáng màu, nhìn thoáng qua dễ lẫn với hàng treo phía sau, nên hỏi riêng theo mẫu.

## Việc còn lại sau vòng 10

| Mức | Việc | Ở đâu |
|---|---|---|
| **Cao** | Hai vòng liền chưa có số máy thật và người mới | [vong-10/CHOI-THU.md](vong-10/CHOI-THU.md) |
| Vừa | Chưa biết tấm kẻ sọc có đủ nổi ở Hàng Ngang không | `TIEM` trong `sim/cho.js` |
| Nhẹ | 14 cột sáng chỉ đường ngoài tuyến còn đứng sai chỗ | `tools/mau/moc_can_xem.json` |
| Nhẹ | Lỗi vật lơ lửng chưa có bài tự động | ảnh `nap_*`, `cham_1_cua` |

## Đề xuất cho vòng 11

**Cho bốn người chơi đúng chuyến này trên hai điện thoại, rồi chỉ sửa chỗ có từ hai người vấp trở lên.** Chưa làm gì của vòng này.

Vì sao: mọi bài máy đều xanh, còn cả ba câu hỏi về người vẫn để trống từ vòng 9. Bài máy cũng đã cho thấy giới hạn của nó: bộ `vai_bo` xanh trong khi có lượt phải đứng đợi hơn 70 giây. Thêm nội dung lúc này là thêm thứ chưa ai kiểm. Cách làm và mốc ở [vong-10/CHOI-THU.md](vong-10/CHOI-THU.md).
