# 18. Hà Nội sống: ánh sáng, thời tiết, con người (bản web 3)

Bản 2 ([docs/17](17-ban-web-threejs.md)) dựng đúng thành phố. Bản 3 làm cho nó *sống*: cùng dữ liệu bản đồ, cùng 44 điểm
hộ chiếu, cùng tiến độ người chơi đã lưu, nhưng có không khí, có mưa, có người ngồi, có tàu chạy qua và có lý do để đứng lại.

| Trước | Sau |
|---|---|
| ![Tạ Hiện sau cơn mưa tối, trước](img/web3_ta_hien_mua_truoc.jpg) | ![Tạ Hiện sau cơn mưa tối, sau](img/web3_ta_hien_mua_sau.jpg) |
| ![Hàng Mã, đêm mưa, trước](img/web3_mua_dem_truoc.jpg) | ![Hàng Mã, đêm mưa, sau](img/web3_mua_dem_sau.jpg) |
| ![Hồ Gươm sớm mai, trước](img/web3_ho_guom_som_truoc.jpg) | ![Hồ Gươm sớm mai, sau](img/web3_ho_guom_som_sau.jpg) |
| ![Ngõ Gạch, nắng trưa, trước](img/web3_ngo_nho_truoc.jpg) | ![Ngõ Gạch, nắng trưa, sau](img/web3_ngo_nho_sau.jpg) |
| ![Hàng Đào giữa trưa, trước](img/web3_hang_dao_trua_truoc.jpg) | ![Hàng Đào giữa trưa, sau](img/web3_hang_dao_trua_sau.jpg) |
| ![Cổng đền Ngọc Sơn lúc chiều, trước](img/web3_ngoc_son_chieu_truoc.jpg) | ![Cổng đền Ngọc Sơn lúc chiều, sau](img/web3_ngoc_son_chieu_sau.jpg) |

| ![Tàu qua cầu Long Biên](img/web3_tau_long_bien.jpg) | ![Ngồi uống trà đá](img/web3_tra_da.jpg) |
|---|---|
| Tàu qua cầu Long Biên | Ngồi uống trà đá |

Ảnh chụp bằng `tools/postcards.mjs`, mức Đẹp, Chromium vẽ bằng CPU (SwiftShader), cùng góc máy và cùng giờ.

## 1. Có gì mới

- **Ánh sáng.** Mù ẩm dày theo hướng nắng và theo độ cao; bóng tiếp xúc dưới người, xe, chân tường; mắt quen dần khi ra nắng
  hay vào ngõ. Đêm không còn sáng đều: mỗi cột đèn, cửa hàng, đèn xe là một vũng sáng thật trên mặt đường, giữa các vũng là tối.
- **Mặt tiền có chiều sâu.** Nhìn vào cửa hàng thấy gian trong (tính trong shader), cửa hàng có giờ mở, tường ố theo mái và theo chân.
- **Thời tiết là một hệ.** Mây kéo, gió nổi, vài giọt, mưa rào, tạnh, đường khô dần. Mưa thì xe máy khoác áo mưa, người có ô
  mở ô, người không ô chạy vào hiên; mặt đường ướt phản đèn, vũng nước đọng chỗ trũng; dưới mái tôn nghe khác ngoài trời.
  Chọn "Hà Nội lúc này" thì lấy giờ và thời tiết thật từ Open-Meteo; không có mạng thì tự quay về thời tiết trong game.
- **Người có chỗ của mình.** Quán trà đá, bàn ăn vỉa hè, bà bán nước, chủ hàng ngồi cửa. Mỗi người có vai, giờ giấc và chỗ ngồi
  gắn với ngôi nhà, vỉa hè, gốc cây quanh đó. Gánh hàng rong đi trên phố, và tiếng rao đến đúng từ phía gánh hàng.
- **Đoàn tàu.** Chạy từ ga Hà Nội qua phố đường tàu lên cầu Long Biên, trên đúng tuyến ray của OSM. Xe và người dừng đợi.
- **Ngồi xuống.** Lại gần bà bán nước, bấm E, 3 nghìn một cốc trà. Bà kể chuyện, mách chỗ, và thời gian trôi nhanh hơn một chút.
- **Khoảnh khắc.** 16 lúc Hà Nội đẹp mà không ai báo trước (tháp trong sương, tàu trên cầu, phố lộn ngược trong vũng nước...).
  Không có dấu trên bản đồ, chỉ có lời mách. Chụp trúng thì tấm ảnh của chính người chơi vào sổ.
- **Nhìn bằng mắt mình** (C), **ẩn hết giao diện** (X), kéo gần khi chụp ảnh (lăn chuột, nút + và −). Nhịp bước và độ nghiêng
  của máy quay tắt được trong Cài đặt, và tự tắt khi máy đặt "giảm chuyển động".

## 2. Quyết định và lý do

| Quyết định | Vì sao |
|---|---|
| Hai "trường" nhìn từ trên xuống (đèn 200 m, độ cao và che khuất 340 m) thay cho đèn điểm và SSAO | Một lần đọc texture cho mọi vật liệu, số đèn không giới hạn, chạy được trên điện thoại. Bản sao trên CPU trả lời luôn "chỗ này có mái không" cho mưa, âm thanh và người trú mưa |
| Người ngồi được sinh trong worker cùng với ghế và bàn | Không ai ngồi lơ lửng: vị trí người suy ra từ đồ vật, không phải ngược lại |
| Người đi, người ngồi, người bán chung một lưới tạo hình bằng vài con số (dáng, tuổi, tóc, quần) | Đám đông đa dạng mà không thêm lệnh vẽ hay dung lượng tải |
| Không tăng ngân sách tam giác khi thêm đồ vật vỉa hè | Mật độ tự giảm ở ô đã dày; ô dày nhất 66.590 trên ngân sách 70.000 |
| Khoảnh khắc không hiện trên bản đồ | Có dấu trên bản đồ thì thành việc phải làm. Lời mách của bà bán nước thì thành chuyện đáng tò mò |
| Buổi chiều đầu tiên luôn trong | Ấn tượng đầu là nắng vàng Bờ Hồ; mưa tới sau, lúc đã biết đường về |

## 3. Cái gì là thật, cái gì là phỏng dựng

- **Theo dữ liệu:** đường, nhà, hồ, sông, ray tàu, cầu, cổng, vị trí 44 địa danh (OSM, Overture).
- **Phỏng dựng có căn cứ:** mặt tiền từng nhà, nghề theo phố, vỉa hè, cây (một phần), độ cao mặt cầu.
- **Tưởng tượng:** từng con người, quán nước cụ thể, giờ tàu chạy (dày hơn ngoài đời để người chơi gặp được), lời thoại.

## 4. Đo hiệu năng

`node tools/bench.mjs --dist=dist` chạy cùng một kịch bản cho mọi bản build: đứng ở Hàng Đào 17:18, vẽ 12 giây, tắt vẽ đo
JavaScript 6 giây, lao 150 m/s (gấp bảy lần xe máy) hai vòng 1,8 km rồi về chỗ cũ.

Điều kiện: máy ảo 4 nhân, **không có GPU**, Chromium vẽ bằng CPU (SwiftShader), mỗi lúc một bản. Số khung hình/giây ở đây
**không** cho biết máy thật chạy bao nhiêu; chỉ dùng để so hai bản với nhau. Nhiễu giữa các lần chạy khoảng ±15%.

| Đại lượng | Bản 2 | Bản 3 | Loại số |
|---|---|---|---|
| Tổng tải (gzip) | 2.255 KB | 2.294 KB | đo |
| Mã JavaScript (gzip) | 346 KB | 385 KB | đo |
| Khung hình đầu tiên, mức Đẹp | 10,9 giây | 11,9 giây | đo, vẽ bằng CPU |
| Nạp xong cả khu phố, mức Đẹp | 19,6 giây | 24,1 giây | đo, vẽ bằng CPU |
| JavaScript mỗi khung, đứng yên (trung bình / p95 / p99) | 0,89 / 1,3 / 1,8 ms | 0,97 / 1,4 / 2,4 ms | đo |
| JavaScript mỗi khung, chạy nhanh qua phố (trung bình / p95 / p99) | 0,96 / 1,4 / 2,0 ms | 1,16 / 1,9 / 2,9 ms | đo |
| Ô phố chờ nạp nhiều nhất khi chạy nhanh | 17 | 17 | đo |
| Bộ nhớ JavaScript, đầu và cuối bài, mức Đẹp | 101 → 116 MB | 127 → 152 MB | đo |
| Bộ nhớ JavaScript từng vòng, mức Nhẹ | 48, 55, 55 MB | 58, 67, 67 MB | đo, đứng lại sau vòng đầu |
| Người quanh người chơi, mức Đẹp | 32 | 75 | đo |
| Thời gian vẽ một khung 640×360, mức Đẹp | 173 ms | 222 ms (+28%) | vẽ bằng CPU |
| Thời gian vẽ một khung 640×360, mức Nhẹ | 74 ms | 99 ms (+34%) | vẽ bằng CPU |
| Trong đó phần không phụ thuộc số điểm ảnh, mức Nhẹ | 20 ms | 34 ms | vẽ bằng CPU |

Đọc bảng này thế nào: bản 3 **nặng hơn** bản 2 khoảng ba phần mười khi vẽ. Ở mức Nhẹ, hơn nửa phần tăng là xử lý đỉnh (nhiều người
hơn), thứ GPU thật làm rất nhanh; phần theo điểm ảnh tăng khoảng 20%. JavaScript, dung lượng tải và nhịp nạp phố gần như không đổi.
Trong mức Nhẹ, vết vá mặt đường, mây nhiều lớp và vệt phản chiếu dài được bỏ hẳn khỏi shader.

## 5. Còn lại

- **Chưa đo trên máy thật.** Môi trường này không có GPU. Cần chạy trên một điện thoại tầm trung, một laptop đồ hoạ tích hợp và một
  máy có card rời trước khi nói về số khung hình/giây. Bộ điều tiết sẽ tự hạ mức nếu máy yếu, nhưng ngưỡng của nó chưa được chỉnh trên máy thật.
- Thời tiết thật (Open-Meteo) mới thử với phản hồi giả lập và với mạng bị chặn, cả hai đều đúng; chưa gọi được máy chủ thật từ đây.
- Xe máy và ô tô còn khối; khi nhìn bằng mắt mình thì đồng hồ, gương còn đơn giản. Mọi người đều nặn từ một nhân vật mẫu nên nhìn sát vẫn thấy giống nhau.
- Âm thanh tổng hợp chưa được nghe trên loa thật, mới kiểm bằng mã và nghiệm thu tự động.

## 6. Hướng đáng làm tiếp

> Cả bốn đã làm trong bản 4, cùng một truyện mới: [docs/19](19-giao-cho-nguoi-trong-anh.md).

1. **Bốn mùa.** Trường độ cao và hệ thời tiết đã đủ để làm mùa hoa sữa, nồm tháng Hai, lá sấu rụng tháng Ba.
2. **Người quen.** Mỗi quán nước có chỗ cố định; chỉ cần nhớ người chơi đã ngồi mấy lần là bà bán nước nhận ra khách quen.
3. **Phố theo giờ.** Giờ mở cửa đã có; thêm chợ hoa đêm, phố đi bộ cuối tuần, tắt đèn Tháp Rùa lúc khuya.
4. **Ảnh chung.** Sổ khoảnh khắc lưu tại máy; có thể xuất thành một tấm bưu thiếp để gửi bạn bè mà không cần máy chủ.
