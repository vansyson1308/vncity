# 32 mô-đun: đã có gì, chưa có gì

Cột "Mức": **chạy** là có trong game và có bài kiểm chạy lại được; **một phần** là phần chính chạy, còn thiếu điều ghi ở cột cuối; **chưa** là chưa làm. Tệp tính từ `web/src/`.

## Nền

| | Mô-đun | Mức | Ở đâu | Còn thiếu |
|---|---|---|---|---|
| M01 | Lõi mô phỏng, đồng hồ | chạy | `sim/{sim,clock,index}.js` | |
| M02 | Lý lịch bền | chạy | `sim/{bio,names,plan,life}.js` | số hộ mỗi ô là ước đoán theo số cửa |
| M03 | Sự kiện, nhân quả | chạy | `sim/bus.js`, `sim/kinds.js` | |
| M04 | Lưu, nạp | chạy | `sim/memory.js`, `actors/player.js`, `ui/` | chỉ lưu trên một máy |

## Người

| | Mô-đun | Mức | Ở đâu | Còn thiếu |
|---|---|---|---|---|
| M05 | Nhu cầu, thói quen | một phần | `sim/plan.js`, `sim/rhythm.js` | lịch theo nghề và tuổi, chưa có đói, mệt chạy liên tục |
| M06 | Thấy, nghe, quyết định | chạy | `sim/mind-nghe.js`, `sim/mind-chon.js` | |
| M07 | Tính nết, tâm trạng | chạy | `sim/mind-feel.js` | |
| M08 | Quan hệ, tin đồn | chạy | `sim/mind-tin.js`, `sim/social.js`, `sim/memory.js` | tin chỉ lan giữa người thật sự quen nhau trong ô |

## Vật chất và thân thể

| | Mô-đun | Mức | Ở đâu | Còn thiếu |
|---|---|---|---|---|
| M09 | Vật lý | chạy | `sim/vat.js` | bộ giải riêng cho đồ nhỏ vỉa hè, không phải engine vật lý đủ loại |
| M10 | Đồ vật tương tác | chạy | `sim/{props,dovat,don_dep}.js` | xe máy đỗ không đổ được |
| M11 | Cử động người | một phần | `actors/{bodies,pose,play,gear}.js` | cùng một lưới mặt cho mọi người; tay chạm đồ chỉ gần đúng |
| M12 | Động lực xe máy | chạy | `actors/{bike-dyn,bike-ride,bike-look}.js` | hệ số bám lấy từ tài liệu, chưa so với xe thật |

## Thành phố

| | Mô-đun | Mức | Ở đâu | Còn thiếu |
|---|---|---|---|---|
| M13 | Đi lại, tìm đường | chạy | `sim/walk.js`, `world/nav.js` | xe đỗ chưa vào bản đồ né |
| M14 | Dòng xe | chạy | `sim/mang.js`, `actors/traffic-*.js` | vị trí đèn là suy đoán, xem [DONG-XE.md](DONG-XE.md) |
| M15 | Nhà có công năng, vào được | một phần | `sim/shop*.js`, `world/gen/` | quán vỉa hè dùng được; **chưa có nhà nào bước vào trong được** |
| M16 | Kinh tế, nghề | một phần | `sim/shop-{stock,goods,viec}.js` | hàng có tồn kho, giá, giao đá; phần lớn giá là giá đoán |

## Trời, đất, thú

| | Mô-đun | Mức | Ở đâu | Còn thiếu |
|---|---|---|---|---|
| M17 | Thời tiết | chạy | `engine/weather.js`, `sim/{storm,wind}.js` | |
| M18 | Ướt, vũng, khô | chạy | `sim/surface.js`, `engine/puddles.js` | |
| M19 | Cây, thú | chạy | `sim/fauna.js`, `engine/critters.js` | chưa có gà, chuột |
| M20 | Nhịp ngày, tuần, mùa | chạy | `sim/rhythm.js`, `engine/{season,hours}.js` | chưa có cảnh dọn hàng cuối ngày; cổng trường chưa dựng |

## Chuyện

| | Mô-đun | Mức | Ở đâu | Còn thiếu |
|---|---|---|---|---|
| M21 | Đạo diễn chuyện | chạy | `sim/tales.js` | |
| M22 | Việc có hậu quả | chạy | `sim/tales/`, `sim/memory.js` | |
| M23 | Lời nói tiếng Việt, không cần mạng | chạy | `sim/{chat,replies,address,talk}.js` | câu ghép từ mẫu, không phải mô hình ngôn ngữ |
| M24 | Gặp gỡ tự nảy ra | chạy | `sim/tales/tinh-co.js`, bus | |

## Hình, tiếng

| | Mô-đun | Mức | Ở đâu | Còn thiếu |
|---|---|---|---|---|
| M25 | Dựng hình | chạy | `engine/renderer.js`, `world/materials.js` | ngoài vùng đèn đêm còn tối |
| M26 | Nhà, đồ dựng thủ tục | chạy | `world/gen/`, `models/` | vỉa hè và hàng bày là dựng lại, không phải ảnh chụp từng nhà |
| M27 | Nhân vật, hoạt hình | một phần | `actors/{humans,looks,bodies}.js` | như M11 |
| M28 | Âm thanh không gian | chạy | `sim/sound.js`, `audio/{space,recipes}.js` | mọi tiếng tổng hợp bằng mã; **chưa có người ngồi nghe kỹ** |

## Dùng được

| | Mô-đun | Mức | Ở đâu | Còn thiếu |
|---|---|---|---|---|
| M29 | Một cách tương tác | chạy | `sim/offer.js`, `ui/deeds.js` | |
| M30 | Máy quay, giao diện, trợ năng | một phần | `engine/{camera,gamepad}.js`, `ui/` | tay cầm mới thử bằng tay cầm giả; chưa thử trình đọc màn hình thật |
| M31 | Hiệu năng, nạp dần | một phần | `engine/{governor,chunks}.js`, `config.js` | **chưa đo khung hình trên điện thoại thật** |
| M32 | Tự kiểm | chạy | `web/tools/` | |
