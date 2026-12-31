# Hợp đồng giữa các hệ của thành phố sống

Tài liệu cho người viết mã. Hệ nào cũng nằm trong `web/src/sim/`, cắm vào game qua một nhạc trưởng duy nhất (`sim.js`), và chỉ nói chuyện với nhau bằng những thứ dưới đây.

## Một khung hình

`sim.tick(dt)` (đồng hồ) → người chơi, xe, tàu, đám đông nhúc nhích → `sim.update(dt)`: bus phát sự kiện, rồi từng hệ theo thứ tự trong `index.js`: surface, props, fauna, mind, shop, talk, tales, inspect. Khi mở bảng hoặc chưa vào game thì `sim.update` không chạy. Khi `sim.g.story.busy` khác null là truyện đang diễn: không chen lời, không mở tình huống mới, không di chuyển người trong khung hình.

Một hệ: `{ name, start(sim), update(dt, sim), save(), load(v), reset(sim), offers(sim) }`. `sim.by.<name>` để hệ khác gọi. `offers` trả về việc làm được bằng phím E: `[{ d, pri, text, act(sim) }]`; hỏi mỗi khung nên phải rẻ. Thứ tự ưu tiên ngoài cùng vẫn là truyện, cuốc xe, món ăn đóng dấu, rồi tới `offers`, rồi quán trà cũ.

Lời mời có thể kèm `at: { x, y, z }` (nhãn bay ngay tại vật, y tính bằng mét thế giới; người thì trên đầu, đồ thì sát mặt trên), `hold: giây` (phải giữ nút, có vòng đầy dần), `id` (khoá ổn định, để nhãn không nháy khi chữ đổi), `kind` (loại việc, để giao diện nhớ người chơi đã quen tay). `pri` nên trong 0..5. Trong cùng một bậc, việc nào nằm đúng hướng nhìn và gần hơn thì được mời; người chơi đổi bằng Q, vuốt nhãn, hoặc chạm thẳng vào vật. Chọn ở `sim/offer.js`, vẽ ở `ui/deeds.js`. Hệ thoại có thể cho `sim.by.talk.book()` → `[{ pid, name, x, z, h, level, note }]` để bản đồ lớn chỉ chỗ người quen hay ở.

`sim.g`: scene, camera, world, nav, mats, quality, sky, season, weather, hours, chunks, fields, player, cam, input, traffic, crowd, train, passport, fares, hud, audio, sites, params, R, story, moments, G, stoolMesh, warp, jumpTo, pan, counts, natural, photoMode, isSolemnAt.

## Thời gian: `sim.clock`

`t` phút tuyệt đối của thế giới, `h` giờ trong ngày, `day`, `dow` (0 thứ Hai … 6 Chủ nhật), `month`, `play` giây thật đã chơi, `rate` giây thật cho một giờ game (360), `jump` số phút vừa nhảy (0 là trôi bình thường), `rain`, `wind`, `night`, `cold`, `heat`, `nom`. Trời lấy từ `engine/weather.js` mỗi khung: `over` mây che, `mist` sương là là (sương mù thật chừng 0,012), `puddle` nước đọng, `nang` đang có nắng, `tanh` vừa tạnh mưa, `sap` cơn mưa đang kéo tới. Câu chuyện trời chỉ dựa vào nhãn của `chat.js troi(clock)`. Hệ nào tự đếm giờ thì phải xử lý `jump`. Cấm `Date.now()`; ngẫu nhiên có ảnh hưởng tới danh tính hay kết quả phải lấy từ `hash(seed, k)`.

## Con người

- Lý lịch: `bio(pid)` tất định: `{ id, name, fem, age, job, que, foreign, tinh: { coi, to, nong, nhat, tot, voi }, kid, old, con, vo, thich }`. Mã: `d:` dân phố, `q:` người quen đường, `v:` vãng lai, `s:` người của chỗ ngồi.
- Người nhà: `kin(pid)` → `[{ id, la }]` (vochong, anhem, con, bome, chau, ongba).
- Giọng nhớ: `sim.memory.tone(fact)` → `ro`, `mang`, `ke`, hoặc null (đã quên).
- Thân thể (`sim.people(x, z, r)`, `sim.find(pid)`): `{ pid, b, x, z, y, yaw, act, trip, seat, role, sp, mood, re, vendor }`. Vị trí do `actors/crowd.js` quyết định; hệ khác không ghi vào x, z.
- Muốn ai làm gì thì đặt phản ứng: `sim.react(a, { t, clip?, look?: {x, z}, turn?, v?, side? }, sựKiệnGốc)`. Không gán thẳng `a.clip`.
- Người ở ghế mà đang bận nơi khác: thêm pid vào `crowd.away`.
- Nhớ: `sim.memory.meet(pid)`, `.like(pid, ±)`, `.learn(pid, loại, { w, src, x })`, `.recall(pid, loại)`, `.level(pid)` 0 lạ, 1 biết mặt, 2 quen, 3 thân. `src` là `thay` nếu tự thấy, hoặc pid của người kể. Người chỉ được biết điều họ đã thấy, nghe, hoặc được kể.
- Nói: `sim.say(a, [vi, en], giây)`.
- Xưng hô: chỉ một nguồn là `sim/address.js` (`xung(người nói, người nghe, { fam })`). Quán xá, đồ đổ, chuyện phố, tình cờ đều hỏi ở đó; `shop-lines.js xung(b)` là bản gọn cho chủ quán với Minh, `sim.by.shop.nguoiKe()` là người đang bán chỗ Minh ngồi. Lời viết sẵn dùng `{me}` `{you}`, không viết cứng "cô", "cháu".
- Phản ứng còn nhận: `to: {x, z}` bước tới chỗ ấy (đi bằng chân, chuyến đi đứng chờ), `pri` 0 trò chuyện, 1 chào, 2 giật mình trước sự kiện (mặc định), 3 truyện: đang diễn việc quan trọng hơn thì trả `null`. Đoạn chưa có trong kho tư thế thì tự lùi về đoạn gần nghĩa.
- Lòng người, `sim.by.mind`: `.mood(pid)` -1..1, `.why(pid)` cớ nặng nhất `{ type, who, vi, en }`, `.like(pid)` thiện cảm với mình kể cả phần nghe kể, `.heard(pid)` tin đã nghe `[{ k, hop, tu, la, tone, line, mine }]`, `.tie(p, q)` hai người quen nhau thế nào, `.murmur()` mấy cặp đang rì rầm quanh mình (cho tiếng), `.onReact((a, re, e) => ...)` ai vừa làm gì (`re.ten`: cau, cuoi, giat, gat, vay..., `re.mat` nét mặt), `.peek(pid)` xem trong đầu một người.
- `a.mua`: 0 còn chần chừ trước mưa, 1 đã chạy, để trống là bình thường. Ghi bởi `sim/mind-mua.js`.
- Tin đồn: tính lại từ nhân chứng, tối đa ba bậc quen, tin xấu một bậc. Việc nào cần thành tin thì phát trên bus như thường, ai nhìn thấy là nhân chứng.

## Tư thế: `a.re.clip`

Đặt `a.re = { t, clip, look }` là người ấy diễn. Chuyển dáng tự trộn mượt, đang ngồi thì tự đứng dậy hay ở nguyên ghế, đang đi thì vẫn đi. Cứ gọi tên gốc, lớp thân thể tự chọn bản hợp với người ấy:

| Gọi | Đứng | Đi (`di_`) | Ngồi (`ngoi_`) |
|---|---|---|---|
| `vay` vẫy tay | có | có | có |
| `giatminh` giật mình (1,3 giây, một lần) | có | không, vẫn đi | có |
| `chi` chỉ tay | có | không | có |
| `khoatay` nói chuyện khoa tay | có | có | có |
| `talk` nghe chuyện, `phone`, `work` cắm cúi làm | có | chỉ `phone` | có |
| `rot` rót nước | có | không | có |
| `chedau` che đầu | có | chạy mưa: tự chọn `chay_chedau` | không |
| `quat` ngồi quạt, `ngoi_baba` đọc báo | không | không | có |
| `nhat` cúi nhặt (một lần), `chupanh`, `duongsinh`, `vuonvai`, `chong` chống nạnh, `lean` khoanh tay, `xom` ngồi xổm, `dung` đứng nghỉ một chân | có | không | không |
| `quet`, `be` bê thùng, `ganh`, `xach`, `chaptay` tay sau lưng, `gay` chống gậy, `o` cầm ô, `dat_t`/`dat_p` dắt trẻ bên trái/phải | có | có | không |

- Không có bản hợp thì người ấy làm tiếp việc đang làm, không ai bật khỏi ghế vì một cái tên.
- Đồ cầm tay tự hiện theo đoạn: `phone` ra điện thoại, `quet` ra chổi, `be` ra thùng, `rot` ra ấm, `quat` ra quạt nan.
- `look: { x, z, y? }`: đầu quay trước, tối đa 70 độ mỗi bên; xa hơn nữa thì thân xoay theo. `y` là cao độ thế giới, bỏ trống thì nhìn ngang mặt người. `turn: 1` xoay cả người (chỉ khi đang đứng).
- `a.hold` việc tay đang bận (`'ganh' 'be' 'xach' 'quet' 'chaptay' 'gay'`), đổi được lúc đang chạy: bốc vác nhấc thùng thì đặt `a.hold = 'be'`, xong đặt `null`. `a.left` đồ xách tay trái khi `hold = 'xach'` (`lan tui cap bong`).
- `a.nhom` những người đi cùng (người dẫn đầu giữ danh sách), `a.mate` người dẫn đầu của mình, `a.dat` đang nắm tay trẻ, `a.ban` người ngồi cạnh để nói chuyện.
- `crowd.actor(c)`: có `c.of` hoặc `c.stall` thì ăn mặc như dân phố, không có thì là nhân vật truyện, giữ đúng dáng tác giả đặt.
- Người cách máy quá 34 m vẽ bằng lưới thưa (`models/human_far.glb`), cùng tư thế và quần áo. Ai cần biết: `a.thua`.
- Danh sách đầy đủ: `CLIPS` trong `actors/pose.js`. Món đồ: `GEAR` trong `actors/gear.js`. Nghề nào mặc gì: `actors/looks.js`. Kiểm: `node tools/body_check.mjs`. Soi bằng mắt: `node tools/people.mjs <thư mục> "ten=s=clips&names=vay,chi"`.

## Sự kiện: `sim.bus`

`bus.emit(type, { x, z, who, to, mag, from, ... })`, `bus.on(type | [types] | '*', fn)`. `who` là `minh` cho người chơi, pid cho người, `xe:<số>` cho xe, `troi` cho thời tiết. Việc sinh ra từ một sự kiện khác **phải** truyền `from`. Bus tự chặn chuỗi sâu quá 3, mỗi gốc tối đa 12 việc, gộp trùng trong 0,25 giây. `e.show` là `false` khi hết ngân sách diễn (1,5 việc mỗi giây, việc do người chơi gây ra được miễn): khi đó chỉ ghi sổ (nhớ, đồ đổ, nợ), không diễn. Luật mới phải giữ tổng xác suất sinh việc con dưới 0,8, nhân `bus.fade(e)`. Loại sự kiện khai ở `EV` (`kinds.js`); hệ nào cần loại mới thì `Object.assign(EV, {...})` trong tệp của mình.

Ai phát gì: xe của mình → `coi`, `va`, `bat_nuoc`; dòng xe → `coi_xe`, `va`, `suyt` (xe lướt sát người); đồ vật → `do`; thời tiết → `mua`, `sam`; tàu → `tau`; máy ảnh → `chup`; thoại → `chao`; quán → `tra_tien` (Minh trả tiền lúc đứng dậy), `het_hang`, `giao_hang`; chuyện phố → `chuyen`, `giup`, `tra_do`, `tu_tap`; thú → `cho_sua`, `chim_bay`.

## Mặt đường, đồ vật, quán, xe

- `sim.surface(x, z)` → `{ wet 0..1, puddle 0..1, mu }`.
- `sim.by.props`: `near(x, z, r)`, `push(x, z, r, vx, vz, { who, from })`, `carrying()`. Vật: `{ id, kind, x, y, z, yaw, vx, vz, mass, owner, home: {x, z, yaw}, upset }`.
- `sim.by.shop.at(x, z)` → `{ id, kind, open, stock, owner }`. Tiền: `sim.pay(±đồng)`.
- Xe trong dòng (`traffic.agents`): `traffic.hazard(x, z, r, giây)` để cả dòng né một chỗ.

## Sảnh chợ Đồng Xuân: `sim.by.cho`

- Mặt bằng ở một chỗ: `DONG_XUAN` trong `world/landmarks/mat_bang.js` (ba vòm, khối đặc, quầy). Mô hình, khối tạm, tường đi, la bàn, bóng nắng đều đọc nó. Đổi mặt bằng thì chạy `dong_xuan_r10.mjs tinh am_tinh nap`.
- Toạ độ trong sảnh: `choTrong(x, z)` ra `[u, d]`, `choRa(u, d)` ngược lại, `trongSanh(x, z, mép)` (`world/cho.js`).
- Giờ giấc ở `GIO`, tiệm ở Hàng Ngang ở `TIEM` (`sim/cho.js`). Không đọc giờ chợ đêm.
- `cho.don = { m, ngay, gio } | null` là kết quả duy nhất được lưu (`hn-life-v1` → `p.cho`). **Chỉ `kep()` được ghi.** Bài kiểm chỉ đọc.
- Sự kiện `kep_mau` `{ who: 'minh', to: 's:cho_khach', mau: 1|2 }`. Hai người nhớ qua `Memory.learn(id, 'giu_vai')`.
- Lời mời là hai offer `vai_1`, `vai_2`, kiểu `giu_vai`. Đang giữ thì `player.giuMat` có giá trị: máy quay nhìn qua vai, nút ✋ thành nút buông.

## Lưu

Ngăn riêng `hn-life-v1` trong localStorage, tách khỏi `hn-save-v2` (hộ chiếu, truyện). Mỗi hệ một ngăn con qua `save()/load()`; ngăn hỏng thì bỏ riêng ngăn ấy. Chỉ lưu phần khác đi vì người chơi. Không lưu lý lịch: tính lại được.

## Ngân sách

Cả phần sống ≤ 1,2 ms JS mỗi khung ở mức Vừa trên máy dựng (đo bằng `sim.cost`), không cấp phát mảng lớn mỗi khung, lệnh vẽ thêm ≤ 25, tải thêm ≤ 250 KB nén (thư viện nặng phải tải sau).
