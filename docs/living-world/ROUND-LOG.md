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

## Việc còn lại

| Mức | Việc | Ở đâu | Tình trạng |
|---|---|---|---|
| Vừa | Đoạn chắn vô hình trên phố | Đồng Xuân, quanh (−263 tới −331; −988,6) | Có từ bản 5. Chưa đụng tới trong vòng 7 |
| Vừa | Trình duyệt lấy rồi trả WebGL thì lớp lá rụng không hiện lại | Mọi nơi | Có từ bản cũ. Chưa sửa |
| Vừa | Chưa thử trên điện thoại thật và card đồ hoạ thật | Cả tuyến | Máy dựng chỉ có SwiftShader |
| Nhẹ | Chữ trong bốn mặt Tháp Hòa Phong để trống | (111; 240) quanh tháp | Chưa có ảnh đủ rõ để chép đúng, không đoán chữ |
| Nhẹ | Hình đài phun, chậu, ghế ở quảng trường là giả định | Đông Kinh Nghĩa Thục | Chỉ đọc được đoạn trích báo. Giai đoạn 2 của quảng trường còn đổi |
| Nhẹ | Cạnh mặt đồng hồ 4,5 m chỉ có trong đề bài | Bưu điện | Cần nguồn thứ hai |
| Nhẹ | Nhà hàng Thủy Tạ vẫn là khối nhà thường | (−110; −259) | Chưa làm, để dành vì không nằm trên tuyến |

## Nếu mở rộng sang Hàng Đào và Đồng Xuân

Đây chỉ là đề xuất. Vòng 7 không làm gì cho hai phố này.

- **Điều kiện để bắt đầu:** anh chơi thử tuyến vòng 7 trên điện thoại và thấy ổn; đoạn chắn vô hình ở Đồng Xuân có bài kiểm đỏ rồi sửa xanh trước khi thêm bất cứ mô hình nào.
- **Dùng lại được:** `mat_dung.js` (tường có ô cửa lõm, gờ, chữ nổi), `DAY_NHA` trong `gen/ven_ho.js` (dãy mặt phố khai theo đoạn), va chạm theo đường khép kín, `moc_test`, `duong.mjs`, khung `bo_ho_r7.mjs`, lớp người theo giờ.
- **Phải giữ:** ngân sách như vòng 7 (Nhẹ +8 lệnh, +20.000 tam giác; Đẹp +18 lệnh, +60.000), đo trên từng góc.
- **Rủi ro:** chợ đêm chạy đúng trên Hàng Đào nên sạp, người và mặt phố mới sẽ cùng nằm trong một khung; phố hẹp nên mọi thứ đều ở gần máy quay, mức chi tiết xa gần như không giúp được. Đo khung nặng nhất của chợ đêm trước, rồi mới định dựng bao nhiêu.
