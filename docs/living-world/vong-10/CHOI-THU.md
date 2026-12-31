# Phiếu chơi thử vòng 10

**Trạng thái: chưa đo trên máy thật, chưa có người thử.** Phiếu vòng 9 ([CHOI-THU.md](../vong-9/CHOI-THU.md)) tới 31/12/2026 vẫn để trống, trong thư mục không có tệp đo hay câu trả lời nào được thêm vào. Số của máy dựng nằm ở [BENCHMARKS.md](../BENCHMARKS.md), không được chép sang bảng dưới.

## Mở bản cần thử

Bản công khai vẫn là vòng 9 cho tới khi chủ repo cho gộp. Thử trước khi gộp, cùng mạng Wi-Fi: trên máy tính chạy `cd web && npm ci && npm run build && npx vite preview --host`, mở địa chỉ `Network` bằng điện thoại, thêm `?qc=r9`. Cửa sổ riêng tư, không dùng bản lưu của ai.

## Phần 1: chuyến đi (giữ nguyên câu của vòng 9)

Bốn người mới, hai điện thoại, mỗi máy hai người. Chỉ nói đúng một câu:

> Từ Bờ Hồ, thử tìm một món ô mai rồi đưa Minh đến chợ Đồng Xuân.

**Đừng nói** là vào được trong chợ, có cô bán vải, hay có gì để cầm. Người thử dừng ở ngoài cửa vẫn là đi hết. Đo bằng nút **Đo**, lấy nhóm `di_chuyen`: mức Nhẹ p50 không quá 33,3 ms, p95 không quá 50 ms, đủ mẫu.

| | Máy A, người 1 | Máy A, người 2 | Máy B, người 3 | Máy B, người 4 |
|---|---|---|---|---|
| Máy, hệ điều hành, trình duyệt; mã bản trong tệp đo | | | | |
| Mốc cuối tự tới được; lần đầu cần giúp, vì sao | | | | |
| Đi ngoài phố: p50 / p95 (ms), đủ mẫu không | | | | |
| Tự bước vào sảnh không, sau bao lâu; nói gì lúc vừa qua cửa | | | | |
| Có thấy lời mời giữ vải không; giữ, từ chối hay không để ý | | | | |
| Lúc giữ: tự tìm ra kéo lùi cho vải căng không; tự buông được không | | | | |
| Có lúc nào thấy kẹt, bị giật máy quay, không ra được cửa không | | | | |

## Phần 2: hôm sau có nhận ra không

Chỉ hỏi người đã giữ vải tới lúc cô kẹp. Cho chơi tiếp, bấm nút đổi giờ tới sáng hôm sau, rồi để người ấy đi về phía hồ qua Hàng Ngang. **Không nhắc gì tới tấm vải.**

1. Đi qua cửa tiệm rồi mới hỏi: "Đoạn vừa rồi có gì quen không?" Ghi nguyên lời.
2. Chỉ khi không nhắc tới, hỏi tiếp: "Tấm vải treo ở kia, bạn thấy ở đâu chưa?" Ghi riêng, không tính là tự nhận ra.

| | Người 1 | Người 2 | Người 3 | Người 4 |
|---|---|---|---|---|
| Mẫu đã giữ (kẻ sọc, hoa vuông) | | | | |
| Tự nhận ra, nhận ra khi hỏi, hay không | | | | |
| Nguyên lời | | | | |

## Nhận ra phố

Dùng tám ảnh ở [vong-9/nhan-ra](../vong-9/nhan-ra/), riêng `a-1` và `a-2` (trước chợ) thay bằng ảnh cùng tên ở [vong-10/nhan-ra](nhan-ra/), vì mặt chợ đã đổi. Sáu ảnh phố giữ nguyên. Cách hỏi như phiếu vòng 9, ghi điểm tách x/6 ảnh phố và y/2 ảnh chợ.
