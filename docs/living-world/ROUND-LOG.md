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
| `nguoi_moi` đỏ trên `main` ngay sau khi gộp, dù cùng mã đó vừa xanh ở nhánh | Bấm E 80 lần không hết lời mở; đo tại máy: bấm cách 11 ms thì 76/80 lần bị bỏ qua | Hộp thoại cố ý bỏ lần bấm sớm hơn 220 ms để chống bấm đúp, còn bài bấm dồn không nghỉ; máy càng nhanh càng dễ hỏng | Bài bấm cách nhau 250 ms như người thật, trần siết từ 80 xuống 20 lần. Game không đổi | `pho_co_r8.mjs nguoi_moi` | Bài thử phải chơi theo nhịp người, không theo nhịp máy |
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
