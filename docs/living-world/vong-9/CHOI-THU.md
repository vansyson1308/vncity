# Phiếu chơi thử vòng 9

**Trạng thái: chưa đo trên máy thật, chưa có người thử.** Mọi ô trống bên dưới để trống thật, chưa ai điền.

## Mở game

- Chơi bình thường: https://vansyson1308.github.io/vncity/
- Bật đo: thêm `?qc=r9`, tức https://vansyson1308.github.io/vncity/?qc=r9
- Bản vòng 9 phải được đưa lên thì `?qc=r9` mới có tác dụng. Trước lúc đó, thử trong cùng mạng Wi-Fi: trên máy tính chạy `cd web && npm ci && npm run build && npx vite preview --host`, rồi mở địa chỉ `Network` hiện ra bằng điện thoại, thêm `?qc=r9`.

## Lấy số đo

1. Chơi như thường. Trên cùng màn hình có chữ **Đo** nhỏ, không cần động tới.
2. Chơi xong, chạm **Đo**, rồi **Lưu tệp**. Máy chặn tải thì chạm **Chép** và dán vào tin nhắn.
3. Dừng đo: đóng trang, lần sau mở đường dẫn thường. **Đo lại từ đầu** xoá số cũ.

Tệp chỉ nằm trên máy người thử, game không gửi đi đâu. Trong tệp có thống kê thời gian khung hình theo đoạn phố, cỡ màn hình, mức chất lượng và mốc giờ. Không có tên, vị trí thật, lời thoại, bản lưu hay đường dẫn đã mở.

Đọc tệp:

- `di_chuyen` là số lúc Minh đang đi thật, dùng số này để xét máy có đủ nhanh không. `choi` gồm cả lúc đứng yên.
- `du_mau: false` là chưa đủ 600 khung và 30 giây đi: đi thêm rồi lấy lại, đừng coi là đạt.
- Chơi quá 36.000 khung (10 phút ở 60 hình một giây) thì phần đầu bị ghi đè. `phut_dau_tinh_tu` ghi `dau_phan_con_giu` nghĩa là "phút đầu" không còn là phút đầu của phiên. Muốn xem máy nóng lên có chậm đi không thì lưu tệp trước mốc ấy.

## Cách mời người thử

Bốn người mới, hai điện thoại, mỗi máy hai người. Mở cửa sổ riêng tư, chưa từng chơi, không dùng bản lưu của ai. Chỉ nói đúng một câu:

> Từ Bờ Hồ, thử tìm một món ô mai rồi đưa Minh đến chợ Đồng Xuân.

Không chỉ nút, không nói tên phố ở giữa, không nói rẽ đâu. Người thử kẹt hơn hai phút hoặc xin giúp thì **ghi lại trước**, rồi mới gợi ý. Ván mới bắt đầu quãng 6 giờ 40 trong game, quầy ô mai mở từ 6 giờ 54 tới 22 giờ. Tới sớm hơn thì thấy quán đóng: cứ để họ tự xử lý và ghi lại.

| | Máy A, người 1 | Máy A, người 2 | Máy B, người 3 | Máy B, người 4 |
|---|---|---|---|---|
| Máy, hệ điều hành, trình duyệt | | | | |
| `ban` và chất lượng ghi trong tệp | | | | |
| Mốc cuối cùng tự đi được (đi được, dấu đầu, lên xe, mua ô mai, tới chợ, về hồ) | | | | |
| Lần đầu cần giúp: ở mốc nào | | | | |
| Vì sao: không biết thao tác, bị chỉ sai đường, quầy chưa mở, hay máy khựng | | | | |
| Nói gì lúc ấy; kẹt lâu nhất ở đâu, bao lâu | | | | |
| Tự đi hết, đi hết sau gợi ý, hay bỏ cuộc | | | | |
| Lúc đang đi (`di_chuyen`): đủ mẫu không, số khung, số giây | | | | |
| Lúc đang đi: p50, p95, p99 (ms); phần trăm khung trên 50 ms; số khung trên 100 ms | | | | |
| Phút đầu so với phút cuối (máy nóng lên có chậm đi không) | | | | |
| Tối thứ Bảy có mưa: đi hết chợ đêm rồi quay ra được không | | | | |

Mốc thăm dò cho điện thoại ở mức Nhẹ: p50 không quá 33,3 ms, p95 không quá 50 ms trong nhóm `di_chuyen`, đủ mẫu. Đây là mốc đề xuất, chưa phải kết quả.

## Nhận ra phố

Đưa tám ảnh trong [nhan-ra](nhan-ra/) lần lượt từ `a-1` tới `a-8`. Đừng mở `dap-an.json` trước mặt người thử.

1. Hỏi trước: "Bạn nghĩ đây là đoạn nào, chi tiết nào khiến bạn nghĩ vậy?" Ghi nguyên lời.
2. Rồi mới đưa lựa chọn: Hàng Đào, Hàng Ngang, Hàng Đường, trước chợ Đồng Xuân, không rõ.

| Ảnh | 1: tự nói | 1: chọn | 2: tự nói | 2: chọn | 3: tự nói | 3: chọn | 4: tự nói | 4: chọn |
|---|---|---|---|---|---|---|---|---|
| a-1 | | | | | | | | |
| a-2 | | | | | | | | |
| a-3 | | | | | | | | |
| a-4 | | | | | | | | |
| a-5 | | | | | | | | |
| a-6 | | | | | | | | |
| a-7 | | | | | | | | |
| a-8 | | | | | | | | |

Mốc thăm dò: chọn đúng ít nhất 6 trên 8. Hai ảnh chụp chợ có chữ tên chợ trên tường, nên ghi điểm riêng: x/6 ảnh phố và y/2 ảnh chợ. Ghi cả cặp hay nhầm. Báo theo từng người, không gộp phần trăm khi mới có vài người.
