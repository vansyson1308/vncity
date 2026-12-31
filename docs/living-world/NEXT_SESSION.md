# Nếu phiên sau mở ra thì đọc trang này trước

## Bản đồ nhanh

- `web/src/sim/` là thành phố sống: `clock.js` giờ, `bio.js` lai lịch, `plan.js` lịch ngày, `life.js` ai đang ở đâu, `bus.js` sổ nhân quả, `memory.js` ai nhớ gì, `mind*.js` lòng người, `chat.js` trò chuyện, `shop*.js` quán xá, `props.js` + `dovat.js` + `vat.js` đồ rời, `tales*` chuyện phố, `storm.js` + `surface.js` mưa và mặt đường, `fauna.js` chó mèo chim.
- `web/src/actors/crowd.js` là thân xác: đặt người lên phố, cho bước đi, né nhau.
- Hợp đồng giữa các hệ: [CONTRACTS.md](CONTRACTS.md). Vì sao chọn thế này mà không thế kia: [DECISIONS.md](DECISIONS.md).

## Soi một người, một sự việc

Thêm `?debug=life` vào địa chỉ, bấm vào một người: tên, việc đang làm, vì sao, đang nhớ gì về Minh. Trong bảng điều khiển trình duyệt, `__game.sim.bus.log` là sổ sự kiện, `bus.why(e)` kể ngược chuỗi nguyên nhân.

## Chạy kiểm

```bash
cd web && npm run lint && npm run life && npm test
```

`npm run life` chạy các bài nhanh (`tools/*_check.mjs`, chừng hai phút; riêng `audio` cần Chromium và bản dựng ở `dist`, nên phải `npx vite build` trước). Bài cần trình duyệt: `smoke`, `accept`, `story`, `live`, `nguong`, `tales_play`, `shop_play`, `exp_ad` và `exp_eh` (tám trải nghiệm nghiệm thu), `soak` (ngâm phiên dài). Bài nào cũng nhận bản dựng ở nơi khác qua `DIST=` hoặc `--dist=`. Máy đang bận thì bài trình duyệt hết giờ chờ, không phải lỗi game: chạy lại từng bài khi máy rảnh.

Tuyến quanh Hồ Gươm: `node tools/bo_ho_r7.mjs` chạy mọi mục, thêm tên mục để chạy riêng, ví dụ `bo_ho_r7.mjs loe doan`. Luồng `web` trên GitHub chạy bài này và để ảnh ở `bo-ho-vong-7`. Sổ lỗi theo vòng: [ROUND-LOG.md](ROUND-LOG.md), đọc trước khi mở vòng mới.

Tuyến Hàng Đào tới chợ Đồng Xuân: `node tools/pho_co_r8.mjs --jobs=3` chạy mọi bài, mỗi bài một tiến trình; thêm tên bài để chạy riêng, ví dụ `pho_co_r8.mjs xe_ngay bo_dem`. `--som` chỉ chạy đoạn mở chợ của các bài `dem_*`, dùng khi cần lặp nhiều lượt. Luồng `web` để ảnh, log, số liệu ở `pho-co-vong-8`. Đo cặp trước và sau: `ho_guom_check.mjs anh … --vang=nguoi` (chỉ ẩn người và xe) và `do_cpu.mjs`.

Chuyến đầu tiên của người mới (vòng 9): `node tools/r9.mjs` chạy hết, thêm `--jobs=3` để chạy song song; `node tools/r9.mjs ngay` chỉ chạy chuyến ban ngày; `HAT=31 node tools/r9.mjs ngay` chạy lại đúng một ca. Bài nào thiếu mục so với bảng đếm thì tính là hỏng. Sổ xe chợ đêm: `node tools/xe_cho.mjs`. So góc với trần: `node tools/so_goc.mjs`. Bộ ảnh hỏi nhận ra phố: `node tools/anh_nhan_ra.mjs bo <thư mục>`. La bàn: `node tools/loi_duong.mjs` (không cần trình duyệt), `r9.mjs la_ban lich_pho hai_luot`; `r9.mjs hong_la_ban` phải đỏ. Bộ đo: `node tools/do_may_test.mjs`, `r9.mjs qc`. Đo máy thật: [vong-9/CHOI-THU.md](vong-9/CHOI-THU.md).

Sảnh trước chợ Đồng Xuân (vòng 10): `node tools/dong_xuan_r10.mjs --jobs=3` chạy trọn bộ, thêm tên ca để chạy riêng, `HAT=31` để đổi hạt, `--q=high` để đổi mức. Ba ca `hong_*` cố ý hỏng, chạy lẻ thì phải thoát khác 0; `am_tinh` kiểm việc đó. Luồng `web` để ảnh, log, số liệu ở `cho-dong-xuan-vong-10`. Ca nào có chữ "bày sẵn" là đặt giờ, đặt chỗ; hai ca `hanh_trinh_*` thì không, chỉ dùng nút và phím thật. Thiết kế và cái gì tự đặt: [vong-10/SANH-CHO.md](vong-10/SANH-CHO.md).

## Bẫy đã dính, đừng dính lại

- **Đừng thêm chú thích `//` vào giữa một dòng dài.** Mọi lệnh sau nó thành chú thích, ESLint không báo. Vòng 10 mất tiếng xe nền vì vậy. Dùng `/* */`.
- **"Không đo được thì bỏ qua" là bài kiểm không tồn tại.** Bắt phép đo chứng minh nó có đo (tiếng ngoài phố > 0, số mẫu > 0).
- **Trong bài kiểm, chờ máy quay hay người đứng yên thì để `__norender = true`.** Vẽ bằng CPU chiếm hết các nhân, bài chạy cạnh hết giờ mở trang mà bài gây ra thì vẫn xanh.
- **So góc thì dùng `tools/so_goc.mjs`.** Mức Đẹp vẽ bóng cách khung, so thẳng cột `calls`, `tris` sẽ ra lệch giả tới 300.000 tam giác.
- **Muốn ghim một chiếc xe trong cảnh dựng thì dùng `ghimXe` của `tools/r9.mjs`.** Đặt lại toạ độ sau mỗi lượt là chưa đủ: trong lượt ấy game vẫn cho nó va chạm ở chỗ cũ, thành xe vô hình giữa phố.
- **Đo giao diện thì đợi `hienXong(page)`, đừng đợi một quãng cố định.** Hiệu ứng CSS chạy theo đồng hồ thật, còn game trong bài chạy theo bước.
- **Đừng đặt tên bài bắt đầu bằng `hong_`** trừ khi nó cố ý hỏng: bộ mặc định bỏ qua cả nhóm ấy.
- **Đang có bài chạy thì đừng dựng đè lên `dist`.** Chép bản cần kiểm ra chỗ khác rồi trỏ `DIST=` vào đó.
- **Sửa cách lái ở gần người thì đo khoảng hở, xét cả đuôi xe.** Thân xe xoay quanh tâm nên dạt ra xa vẫn có thể văng đuôi vào người. Chạy `node tools/xe_cho.mjs ep duoi` rồi `node tools/pho_co_r8.mjs oto_vong` với vài hạt.
- **Công cụ mới mở trình duyệt thì ghi `channel: 'chromium'`.** Để mặc định, CI chạy `chrome-headless-shell`, và từ lúc game khóa được con trỏ thì trang chậm đi nhiều lần. Muốn dựng lại: `CHROME_PATH=` trỏ vào bản rút gọn ấy.
- **Xem cả số giây, không chỉ dấu ✓.** Bài xanh mà lâu gấp đôi lần trước là có chuyện: `dem_mua` từng xanh ở 1.227 giây rồi hỏng ngay lượt sau.
- **Bài thử dời Minh thì phải dời luôn máy quay** (`cam._first = true; cam.update(...)`). Khung kế tiếp game còn hỏi tầm mắt ở chỗ cũ, xe khuất có thể bị gỡ.
- **Bài chạy theo giờ thật thì đợi theo số khung và quãng đường**, không đợi theo giây: máy CI có lúc chỉ vẽ hai khung mỗi giây.
- **Trong `Flow.move()`, đọc `a.route` sau `onward()`.** Xe có thể vừa nhận chuyến mới trong chính khung ấy.
- **Tham số trên đường dẫn: game đọc giá trị đầu tiên.** Công cụ chèn sẵn `q=medium` nên `--q=low` không có tác dụng suốt vòng 7. Xem dòng `mo … q=` để biết mức thật.
- **Vị trí công trình lấy từ bản đồ thì hướng cũng phải lấy từ bản đồ.** Chợ Đồng Xuân đặt cứng −90° là góc chợ nằm giữa đường.
- **Ảnh vẽ sẵn một lần mất sạch khi trình duyệt lấy lại WebGL.** Thêm ảnh vẽ sẵn mới thì nghe `webglcontextrestored` như `engine/fields.js`.
- **Bài thử không được chờ theo giây đồng hồ.** Hộp thoại thì đọc trạng thái (`loi_mo.mjs`), ô phố thì đợi đủ ô (`co_pho.mjs`), giữ phím thì đếm khung đã vẽ.
- **Quan sát đường mà game đã tạo, không chỉnh trạng thái trước khi chấm.** Bài từng xoá lối la bàn rồi mới đọc nên xanh suốt trong khi người chơi bị chỉ sai. Hàm đọc trong `nguoi_choi.mjs` không được ghi gì vào game.
- **Kết quả nhớ lại thì phải nhớ cả điều kiện của nó.** Lối la bàn phụ thuộc đích, phương tiện và `traffic.epoch`. Thêm thứ gì đổi được giá đường thì phải tăng `epoch` hoặc thêm vào phép so trong `loi.js`.
- **"Không động đậy" là câu dễ xanh nhất.** Kiểm trước là có động đậy được, rồi mới kiểm đứng yên.
- **`nav.nearestRoad` trả về cùng một vật dùng lại.** Gọi hai lần mà không chép ra thì hai kết quả là một.
- **Điểm ghim và điểm đi nhanh là hai thứ.** Điểm đi nhanh của chợ Đồng Xuân nằm bên kia đường để ngắm mặt tiền; ghim thì phải ở trước cửa.
- **Ảnh lấy từ canvas không có HUD.** Nói về giao diện thì dùng `page.screenshot`.
- **Đồ hiện theo giờ phải hỏi chỗ trước khi dựng** (`coMat` trong `world/hours.js`), hình và tường phải hiện cùng lúc.
- **Bài có xe cộ, người đi thì lặp vài chục lượt trước khi tin.** Bài `xe_ngay` đạt nhiều lượt liền rồi mới hỏng một lượt.
- **Sửa bài kiểm xong thì nhìn số mục đã kiểm.** Một dấu `//` từng nuốt mất cả phần kiểm mà bài vẫn báo đạt; bảng `DU` chặn chuyện này.

- **Đừng thêm phần tử vào Map trong lúc duyệt chính nó.** `props.js` từng treo cứng cả trang vì thế.
- **Ngõ có tên là loại đường `service`.** Lọc bỏ `service` là bỏ mất 32 km ngõ. Dùng `laNgo()` trong `sim/walk.js`.
- **Khoảng cách tới ô phố phải tính tới mép ô.** Ô rộng 128 m, đứng ở góc thì tâm ô cách 90 m.
- **Sửa cách né nhau thì chạy `density_check`.** Một dấu trừ sai làm một phần tư số người giậm chân tại chỗ mà nhìn ảnh tĩnh không thấy.
- **Khung hình lấy từ SwiftShader không nói gì về card thật.** Đừng tối ưu theo nó.
- **Luật "không hiện ra trước mắt" cần lối thoát.** Người chơi đứng nhìn một chỗ cả ngày thì chỗ ấy không bao giờ có người mới. Cho họ đi tới, hoặc bước từ cửa ra (`buocRa` trong `crowd.js`).
- `crowd.bake` chỉ có `drops`; bảng động tác nằm ở `crowd.bodies.bake.ranges`.
- **Mô hình mới phải chụp cả ban đêm mức Đẹp.** Một tứ giác có hai đỉnh trùng nhau từng làm đen cả màn hình, ban ngày không thấy gì.
- **`?shot` bỏ qua lời mở truyện và nút Bắt đầu.** Muốn kiểm lối của người chơi mới thì mở trang không có cờ nào (`bo_ho_r7.mjs moi`, `vao_choi.mjs`).
