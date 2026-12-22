# Chuyện tự sinh

Bốn chuyện dưới đây không ai viết sẵn. Người chơi đứng yên trên vỉa hè, máy chạy ba giờ phố, rồi bài kiểm lần ngược sổ sự kiện (`sim.bus`) xem việc nào sinh ra việc nào. Chỉ kể điều sổ có ghi; `#n` là số thứ tự sự kiện, `→` là quan hệ nguyên nhân mà chính game ghi lại (`from`).

Chạy lại:

```
cd web && npx vite build
node tools/exp_eh.mjs h --goc=1 --so=/tmp/so.json    # chuyện 1, Tạ Hiện
node tools/exp_eh.mjs h --goc=0 --so=/tmp/so.json    # chuyện 2 và 3, phố cổ buổi sáng
```

Bài kiểm ghim số ngẫu nhiên và đồng hồ nên cùng một bản dựng thì ra đúng những sự kiện này. So "vân tay" in ở mỗi góc; vân tay khác nghĩa là mã game đã đổi, số thứ tự dưới đây không còn khớp. Toàn bộ sự kiện nằm trong tệp `--so`, tên có thêm đuôi `_h`.

| Chuyện | Bản dựng | Vân tay |
|---|---|---|
| 1, 2, 3 | 0c27751 (giữa chừng, 22/12) | Tạ Hiện `jrmzel`, phố cổ `q1u82m` |
| 4 | ba0b56e (bản chốt của đợt này, 22/12) | Tạ Hiện `1ncb4be` |

Bản 0c27751 còn mấy lỗi nay đã sửa: vòng lặp ném lỗi ở `bake.ranges` (bài kiểm vá tạm rồi chạy tiếp), và xe đứng bấm còi mãi vì vướng vật nhỏ.

## 1. Cái ghế nhựa ở Tạ Hiện

Hệ đi qua: xe → đồ vật → người → dọn dẹp, rồi lại xe → người. Góc `--goc=1`, thứ Sáu, 18:36 tới 20:59.

- 18:36, `#14 va`: một chiếc xe máy (xe:67) quẹt vào một cái ghế quán, cách chỗ mình đứng chừng mười lăm mét.
- `#14 → #15 do`: ghế đổ. Anh Long 21 tuổi ngoái lại; bà Lụa 78 tuổi khoanh tay cau mặt; ông Thìn 75 tuổi liếc sang.
- 18:38: chị Ngân 30 tuổi, khách quán gần đấy, đứng lên đi nhặt (vì `#15`). 18:46 sổ lại ghi chị đi nhặt đúng cái ghế ấy lần nữa: lượt đầu không xong.
- 20:22, `#14 → #80 coi_xe`: gần hai giờ sau, một xe khác (xe:920) đi tới đúng chỗ ấy, vướng một cái bát, bấm còi. Sổ vẫn lần được tiếng còi về cú quẹt lúc 18:36.
- `#81 → #82 can_nhan`: nó bấm tiếp vào chị Giang 31 tuổi đang đứng trước mũi. Chị càu nhàu. Rồi `#84 → #85` và `#86 → #87` y như vậy.

Phần cuối buồn cười theo kiểu không định trước: chiếc xe ấy vướng một ống đũa và đứng nguyên đó bấm còi tới 20:59, tất cả 55 tiếng. Đó là lỗi của game (xe không biết gạt vật nhỏ), không phải chuyện hay. Lỗi ấy đã sửa, nên bản bây giờ không còn đoạn đuôi này.

## 2. Đứng dậy vội

Hệ đi qua: người → đồ vật → đám đông → dọn dẹp → tin đồn. Góc `--goc=0`, thứ Sáu, 8:39 tới 8:51.

- 8:39: anh Hưng 40 tuổi, khách vãng lai, ăn xong: "Tiền đây nhé."
- 8:42, `#518 do`: cái ghế đổ, sổ ghi thủ phạm là anh.
- Anh Tùng 36 tuổi ngồi cạnh, miệng vừa nói "Tiền đây nhé.", đứng lên đi nhặt.
- `#518 → #519 tu_tap`: người ta xúm lại nhìn một cái ghế đổ. Chị Dung 38 tuổi dừng xem, chị Phương 30 tuổi liếc rồi đứng xem hẳn, bà Nhớn 79 tuổi quay sang hỏi, ông Thanh 64 tuổi và ông khách Tây Marco 65 tuổi liếc theo.
- Hai việc thành hai tin truyền miệng (tin 20 do ba người thấy, tin 21 do bốn người thấy). Tám phút phố sau, cách đó ba mét, một xe va vào thứ gì đó giữa đường (`#570 va → #571 tu_tap`, sổ không ghi tên vật), và đám xúm mới được ghi chung vào tin 21.
- 8:51: anh Tùng ra nhặt ghế lần thứ hai: lượt đầu không xong.

## 3. Trời kéo mây trên Cầu Gỗ

Hệ đi qua: trời → chim → người. Góc `--goc=0`, thứ Sáu, 8:34 tới 8:53.

- 8:34, `#480 mua_sap`: trời sầm lại. Ông Khang 82 tuổi và chị Phương 30 tuổi liếc lên.
- 8:36, `#483 do`: gió hất một cái nón ngay cạnh chị bán hàng tên Yến 34 tuổi. Chị giật mình, đứng lên, ngoái theo, rồi buột miệng: "Gió to thế không biết." 8:40, chị Hằng 58 tuổi đi nhặt cái nón. (Sổ ghi thủ phạm là trời nhưng không nối `#483` với `#480`; hai việc chỉ liền nhau về giờ.)
- 8:48, `#480 → #553 gio → #554 chim_bay`: một cơn gió mạnh, đàn chim sẻ ở phía đầu phố bay lên.
- 8:48, `#480 → #557 mua`: những hạt đầu tiên. 28 người che đầu, từ bé Hân 8 tuổi tới ông Khang 82 tuổi.
- 8:52, `#557 → #581 mua`: mưa ập xuống. 8:53, `#557 → #592 sam`: sấm.

## 4. Gió vào phố bia trước mưa

Hệ đi qua: xe → đồ vật → người → dọn dẹp → tin đồn, rồi trời → đồ vật → người. Góc `--goc=1`, thứ Sáu, 18:37 tới 19:51.

- 18:37, `#33 va → #34 do`: một chiếc xe quệt đổ cái ghế. Anh Huy 38 tuổi bán hàng giật mình; anh Nam 36 tuổi với chị Dung 42 tuổi né sang bên; ông Mão và bà Nhàn, cùng 76 tuổi, dừng lại xem.
- `#34 → #36 tu_tap`: bốn người xúm quanh cái ghế. Chi, cô sinh viên 20 tuổi, cau mặt nhìn. 18:39, chị Ngân 30 tuổi ra dựng ghế lên. Chuyện thành ba tin truyền miệng, Chi và chị Dung là người thấy tận mắt.
- 19:29: trời đã kéo mây, gió bắt đầu lùa. Trong bốn phút phố, mười cái ghế và một cái bàn ngã, lăn dọc hai bên hè.
- 19:32: người ta ra nhặt. Mười một phút sau đó sổ ghi mười chín lượt, mười lăm lượt là của bốn người: anh Phong thợ, chị Yến, anh Trung văn phòng và Kenji, ông khách 35 tuổi. Nhặt chưa xong thì gió lại hất thêm.
- 19:40, `#177 mua → #178 chuyen`: hạt mưa đầu tiên. Anh Hưng 43 tuổi chủ quán gọi với ra nhờ người bê ghế. Đoạn này là một tình huống có viết sẵn, nhưng nó chỉ mở ra vì mưa tới đúng lúc quán còn bày ngoài hè.
- 19:43 mưa ập xuống, 19:45 sấm. 19:51, chị Yến dựng cái ghế cuối cùng.

Một chỗ chưa tới: sổ ghi "trời" làm đổ ghế nhưng không nối các việc ấy với cơn dông (`mua_sap`), nên lần ngược từ cái ghế thì chỉ dừng ở gió.

## Đọc thêm từ lượt chạy của bản 0c27751

| Góc | Giờ | Việc | Việc do việc khác sinh ra | Chuỗi từ ba mắt, qua ít nhất hai hệ |
| --- | --- | --- | --- | --- |
| Phố Cầu Gỗ | 7:00-10:00 | 1262 | 72 | 84 |
| Tạ Hiện | 18:30-21:30 | 179 | 8 | 9 |
| Cổng chợ Đồng Xuân | 10:30-13:30 | 138 | 7 | 10 |
| Cầu Thê Húc | 15:30-18:30 | 18 | 11 | 6 |

"Mắt" đếm cả sự kiện lẫn phản ứng của người, lượt đi nhặt và tin đồn. Phần lớn chuỗi ngắn: chuỗi chỉ gồm sự kiện nối sự kiện dài nhất là ba.
