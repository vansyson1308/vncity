# Kiến trúc phần sống

Mã ở `web/src/sim/`. Cách các hệ nói chuyện với nhau: [CONTRACTS.md](CONTRACTS.md). Vì sao chọn thế: [DECISIONS.md](DECISIONS.md).

## Ý chính

**Người là một phép tính cho tới khi mình nhìn thấy họ.** Mã `d:12:9:31` luôn sinh ra cùng một người: cùng tên, tuổi, nghề, tính nết, nhà, người thân (`bio.js`). Lịch của người ấy trong một ngày là hàm của (người, ngày) (`plan.js`). Vì thế không cần lưu dân số, không cần chạy thành phố khi vắng người xem, và tới chỗ nào cũng gặp đúng người đang làm dở đúng việc.

| Tầng | Ai | Tốn gì | Ở đâu |
|---|---|---|---|
| Lý lịch | mọi cư dân của ô phố quanh mình | vài phép băm | `bio.js`, `plan.js` |
| Sổ tay | người vừa ra khỏi tầm nhìn khi đang đi | một phép tính vị trí theo thời gian | `life.js` (`onPaper`) |
| Nhập thân | người quanh mình, số lượng theo mức chất lượng | hoạt hình, né nhau, phản ứng | `actors/crowd.js` |

Khi một thân thể rời tầm nhìn, chuyến đi của họ được ghi vào sổ và trôi tiếp trên giấy. Quay lại đủ sớm thì gặp lại họ ở đúng chỗ đáng lẽ họ tới.

## Tệp nền

| Tệp | Việc |
|---|---|
| `kinds.js` | bảng loại: nơi chốn, nghề, việc, sự kiện |
| `clock.js` | một đồng hồ cho mọi hệ, báo khi giờ nhảy |
| `bus.js` | sự kiện có nguyên nhân và bốn cái phanh |
| `memory.js` | nhớ, quên, thiện cảm; bản lưu theo ngăn |
| `bio.js`, `names.js` | lý lịch tất định, gia đình |
| `walk.js` | đồ thị vỉa hè, tìm đường A* |
| `plan.js`, `life.js` | lịch ngày, dân số quanh mình, ai xuất hiện ở đâu |
| `sim.js`, `index.js` | nhạc trưởng, thứ tự các hệ |
| `inspect.js` | bộ soi thế giới (`?debug=life`) |

Dữ liệu cửa nhà và quán xá không phải một tệp tải thêm: luồng dựng phố (`world/gen/`) ghi lại chỗ nó vừa đặt cửa, ghế, quán rồi gửi kèm từng ô.

## Nhân quả

Mỗi sự kiện biết ai gây ra và sự kiện nào sinh ra nó. Bốn cái phanh giữ cho một cú va không thành bão: chuỗi sâu tối đa 3, một gốc tối đa 12 việc, gộp trùng trong 0,25 giây, phần diễn có mức 1,5 việc mỗi giây. Hết mức diễn thì việc vẫn vào sổ (đồ vẫn đổ, người vẫn nhớ), chỉ không ai làm động tác. Việc do người chơi gây ra được miễn mức này.

## Trí nhớ

Nhớ phai theo số ngày, chậm lại mỗi lần gặp lại: `trọng số × (1 + ngày)^(−0,9 / (1 + 0,8 × số lần))`. Dạng của đường cong lấy từ nghiên cứu về quên; các hệ số là phỏng đoán thiết kế. Giọng nhớ đi qua bốn mức: rõ, mang máng, kể lại, quên. Mỗi điều nhớ ghi nguồn: tự thấy, hay nghe ai kể.

## Lưu

Ngăn `hn-life-v1`, tách khỏi `hn-save-v2` (hộ chiếu, truyện). Mỗi hệ một ngăn con, ngăn nào hỏng thì chỉ bỏ ngăn ấy. Chỉ lưu phần khác đi vì người chơi.
