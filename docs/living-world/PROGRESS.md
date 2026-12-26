# Nhật ký tiến độ

Đợt làm "thành phố sống", ngày 22/12/2026. Mỗi đợt ghi: làm gì, bằng chứng gì. Số đo nằm ở [BENCHMARKS.md](BENCHMARKS.md), điều chưa ổn ở [KNOWN_ISSUES.md](KNOWN_ISSUES.md).

## Đợt 0. Soi bản cũ

Sáu hướng nghiên cứu chạy song song, đo bản cũ trước khi sửa. Ra được bảng "trước": không ai ngoái lại khi nghe còi, người đi xuyên người ngồi, xe tan biến ở đường cụt.

## Đợt 1. Nền

Đồng hồ chung, lý lịch cố định theo từng căn nhà, lịch ngày tính ra được chứ không lưu, sổ sự kiện có nguyên nhân, trí nhớ, bản lưu có số phiên bản. Bản lưu cũ vẫn đọc được.

## Đợt 2. Các hệ, làm song song

| Nhánh | Đem về |
|---|---|
| Thân thể | kho tư thế, đồ cầm tay, tuổi và vóc khác nhau, người xa nhẹ hơn |
| Lòng người | thấy, nghe, giật mình, nguôi, quen tai, truyền tin |
| Đồ vật | ghế, bàn, thùng, gánh hàng có khối lượng; đổ thì có người dựng lại; Minh bê được |
| Xe cộ | mạng đường, đèn, nhường nhau, luồn; động lực xe máy |
| Quán xá | kho hàng, giờ mở, gọi món, nhờ việc |
| Lời nói | hơn một nghìn câu, xưng hô theo tuổi, nhớ người quen |
| Chuyện phố | mười lăm chuyện viết sẵn, mười kiểu tình cờ |
| Trời | mưa đi từng phố, mặt đường ướt khô theo nắng, chó mèo chim |
| Tiếng | mỗi tiếng có chỗ phát thật |
| Mỹ thuật | chi tiết phố, ánh sáng đêm, bạt hiên |
| Thao tác | một phím, một nhãn; phụ đề; tay cầm; bản đồ |

## Đợt 3. Ghép và phản biện

Năm người phản biện độc lập chơi bản đã ghép. Những lỗi nặng họ tìm ra, đều đã sửa và có bài kiểm:

- **Treo cứng cả trang** khi một món đồ đã xê dịch nằm trong ô phố vừa lùi khỏi tầm.
- **Ba lỗi sập:** người bán cúi nhặt đồ; tình cờ "hai cái loa"; nghe chuyện một người chưa có lai lịch.
- **Khung hình đầu tiên chạy lùi thời gian** gần một giây, Minh bị hất vào tường.
- **32 km ngõ có tên không có ai đi**, vì bị xếp chung với lối vào bãi xe.
- **Một phần năm số nhà hở tường bên**, nhìn xuyên thấy trời.
- **Người ngồi mà không có ghế** ở mức hình Nhẹ.
- **Ba mươi câu nói sai cảnh:** trời quang mà than âm u, quán chè mời ăn phở, gọi sai vai.

Một lần sửa đã tự gây lỗi: né người ngồi bị sai dấu nên một phần tư số người giậm chân tại chỗ. Bài đếm người kẹt bắt được, giờ còn 2 trên 298.

## Đợt 4. Nghiệm thu theo tám trải nghiệm

Hai bài kiểm mới chơi bằng chính phím bấm trong trình duyệt: `exp_ad.mjs` (quán nước, ghế đổ, cơn dông, người cũ) và `exp_eh.mjs` (một ngày vắng người chơi, chuyến xe ôm, trở về, chuyện không ai viết). Thêm `soak.mjs` để ngâm phiên dài. Những chỗ chúng bắt được mà người ngồi nhìn ảnh không thấy:

- **Cầm ghế đứng ngây nửa phút.** Người đi nhặt dừng thiếu vài phân so với tầm tay nên không bao giờ "tới nơi".
- **Giẫm lên ghế đổ.** Mười trên mười người đi bộ bước thẳng qua. Giờ họ thấy từ xa và vòng.
- **Bà hàng nước có lúc không ngẩng lên** khi có khách ngồi xuống.
- **Cơn mưa quên mất vì đâu mình tới.** Chuỗi nguyên nhân đứt khi sổ đầy việc vặt.
- **Đồng hồ lùi trọn một ngày trong đúng một khung hình** lúc nửa đêm.
- **Hát rong tới bốn giờ sáng.** Đám hát rong và tò he ở lại suốt đêm thứ Sáu.
- **Quán mở mà vắng chủ** sau cơn mưa, nếu Minh cứ đứng nhìn vào đó: luật "không ai hiện ra trước mắt" chặn luôn cả người có nhà ngay sau lưng. Giờ chủ quán bước từ cửa ra; mưa hắt thì lùi vào cửa đứng bán.
- **Khách đứng đợi giữa lòng đường**, xe nhường mãi thành kẹt.
- **Xem hết truyện, đóng game, mở lại thì rơi về chương ba.** Phần vá bản lưu hỏng ghim số chương tối đa là 3, trong khi truyện có bảy chương. Lỗi chỉ nằm trên nhánh, chưa ra bản mạng. Giờ `sim_check` thử mở lại đủ bảy chương.
- **Kẹt giữa hai mâm ngồi thì đi xuyên qua.** Giờ vòng ra phía lòng đường trước, bảy giây không thoát mới len qua.
- **Bà hàng nước kể tin đồn được nửa chừng thì câu chào chèn vào**, và ghế đổ ngay cạnh mà không nhắc vì quanh đó đông người.
- **Một bà cụ gọi bảy suất trong hai giờ.** Cứ đứng lên nhặt ghế rồi ngồi lại là game coi như khách mới. Giờ hàng ăn một người một suất, trả tiền một lần, khi đi thật.
- **Vào ghế trong, hay vừa đứng dậy, thì bước xuyên người ngồi cạnh.** Hai lúc ấy từng được miễn né. Giờ vòng quanh.
- **Mưa xuống mà hiếm ai mặc áo mưa trước mắt mình.** Hai lỗi chồng nhau: xe khuất mắt mặc ngay, nên tới trước mặt thì đã mặc xong; còn xe đã tấp vào lề thì đứng mấy giây rồi đi tiếp mà không mặc gì, vì lúc đỗ đoạn mã mặc áo không được gọi. Giờ phần lớn chạy cố thêm một đoạn rồi tấp vào, khoác áo xong mới đi. `exp_ad` đếm riêng số người mặc xong ngay trong tầm mắt.
- **Ghế đổ bên này, bên kia không thấy.** Đi xa rồi quay về thì ô phố dựng lại, quán và ghế là những vật mới, nhưng danh sách người đi quán vẫn cầm ghế cũ, có khi tới 213 giây. Trong lúc ấy có thể có người đi tới đúng cái ghế đang đổ, hoặc ghế mình đang ngồi. `soak.mjs` bắt được. Giờ cập nhật mỗi giây, và hỏi lại quán ngay trước lúc chọn ghế.
- **Người ở xa hơn 70 m bước xuyên người ngồi**, vì ngoài khoảng ấy không tính va chạm. Người đang rảo đi trú mưa, đi nhặt đồ cũng vậy. Giờ tính hết tầm nhìn thấy người.
- **Một xe máy lùi ra đâm vào suốt 13 phút, bấm còi 145 lần**, vì có cái nón lá đổ đúng chỗ người ấy định tấp vào mặc áo mưa. Lệnh tấp lề đè lên lệnh vòng tránh. Giờ vướng thì đỗ luôn tại đó; vòng bảy lần không xong thì gạt món đồ vào lề.
- **Đêm có người giậm chân tới sáng** giữa đám bàn ghế xô lệch chưa ai dọn, và bạn đưa nhau tới quán thì ngồi lì khi quán đã đóng. Những người ấy còn chiếm suất, làm người quét đường không ra được. Giờ hai giờ sáng ở Cầu Gỗ chỉ còn hai người quét đường và một người đi làm sớm.

## Vòng 7. Từ quảng trường tới kem Tràng Tiền (25/12/2026)

Năm công trình mới, xuống xe an toàn, mốc chỉ đường nhận ở phía hồ, người né máy quay. Lỗi và bài giữ lại ở [ROUND-LOG.md](ROUND-LOG.md), số đo ở [BENCHMARKS.md](BENCHMARKS.md), nguồn và phần ước lượng ở [HO-GUOM.md](HO-GUOM.md).
