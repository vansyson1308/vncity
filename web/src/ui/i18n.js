// Chữ giao diện hai thứ tiếng. Phần tử có data-i18n tự đổi theo ngôn ngữ.
const S = {
  vi: {
    tagline: 'Một buổi chiều tối thong dong ở Hà Nội', loading: 'Đang tải bản đồ', building: 'Đang dựng phố phường', error: 'Lỗi tải:',
    goal: 'Đóng đầy cuốn hộ chiếu Hà Nội: đi tới các địa danh và món ngon, mỗi nơi một con dấu.',
    intro: 'Bạn là Minh, chạy xe ôm phố cổ. Dạo bộ quanh Hồ Gươm, lên xe luồn qua dòng xe máy, chở khách kiếm tiền ăn phở. Không thua, không đồng hồ đếm ngược: cứ thong thả.',
    k_move: 'đi, lái', k_run: 'chạy, tăng ga', k_bike: 'lên, xuống xe', k_use: 'đón khách, đọc thẻ', k_horn: 'bóp còi, phanh', k_map: 'bản đồ', k_time: 'đổi giờ', k_photo: 'chụp ảnh',
    t_move: 'nửa trái: di chuyển', t_look: 'nửa phải: nhìn quanh',
    play: 'Bắt đầu dạo phố', resume: 'Dạo tiếp', credit: 'Bản đồ © OpenStreetMap (ODbL) và Overture Maps. Nhân vật: Microsoft Rocketbox (MIT). Không quảng cáo, không thu thập dữ liệu. Chỉ khi bạn chọn “Hà Nội lúc này”, game mới hỏi thời tiết từ Open-Meteo.com (CC BY 4.0).',
    map: 'Bản đồ Hà Nội', maphelp: 'Bấm vào một điểm đã có dấu để xe ôm chở tới ngay. Điểm chưa đến hiện dấu hỏi.', book: 'Hộ chiếu Hà Nội', reset: 'Xoá dấu, chơi lại', share: 'Chia sẻ hộ chiếu', continue: 'Đi tiếp',
    settings: 'Cài đặt', s_quality: 'Chất lượng hình', s_sound: 'Âm thanh', s_music: 'Nhạc nền', s_lang: 'Ngôn ngữ', q_low: 'Nhẹ', q_medium: 'Vừa', q_high: 'Đẹp', on: 'Bật', off: 'Tắt',
    certk: 'Chứng nhận', cert: 'Người Hà Nội danh dự', certp: 'Bạn đã đi khắp Hồ Gươm, phố cổ, khu phố Pháp, Ba Đình và Hồ Tây, đóng đủ dấu hộ chiếu. Hà Nội ngoài đời còn đẹp hơn thế: hẹn bạn ở Bờ Hồ!',
    stamped: 'ĐÃ ĐẾN', built: 'Xây năm', kind_landmark: 'Địa danh', kind_food: 'Món ngon', kind_culture: 'Văn hoá', nearby: 'Gần đây:', read: 'E · đọc thêm', readTouch: 'Chạm để đọc thêm',
    page_hoguom: 'Hồ Gươm', page_phoco: 'Phố cổ', page_phophap: 'Khu phố Pháp', page_badinh: 'Ba Đình', page_hotay: 'Hồ Tây', pageDone: 'Đủ dấu trang {p}! Thưởng {m}.',
    dir_n: 'bắc', dir_ne: 'đông bắc', dir_e: 'đông', dir_se: 'đông nam', dir_s: 'nam', dir_sw: 'tây nam', dir_w: 'tây', dir_nw: 'tây bắc', toward: 'về phía',
    p_mount: 'Lên xe', p_dismount: 'Xuống xe', p_pick: 'Đón khách', p_eat: 'Ăn {d} ({m})', p_read: 'Đọc thêm',
    guide: 'Chú Thắng', g_first: 'Qua cổng đền Ngọc Sơn đóng con dấu đầu tiên đi cháu: Tháp Bút ngay trước mặt, rồi ra cầu Thê Húc.', g_bike: 'Giỏi! Giờ bấm F lên xe, làm một vòng quanh hồ. Cứ đi đều tay, xe khác tự tránh.',
    g_bikeT: 'Giỏi! Giờ bấm 🛵 lên xe, làm một vòng quanh hồ. Cứ đi đều tay, xe khác tự tránh.', g_fare: 'Thấy người giơ tay vẫy không? Tạt vào đón khách kiếm tiền ăn phở.', g_food: 'Đói chưa? Mũi tên cam là hàng ăn. Có tiền thì tạt vào làm bát.',
    g_night: 'Phố lên đèn rồi. Hà Nội về đêm mới là đẹp nhất đấy cháu.', g_cross: 'Sang đường thì cứ bước đều, đừng chạy, đừng lùi. Xe tự lách.', g_solemn: 'Khu vực trang nghiêm: mình dắt xe, đi chậm cháu nhé.', g_poor: 'Chưa đủ tiền rồi. Chở một cuốc xe ôm là có ngay.',
    g_fast: 'Giảm ga rồi hẵng xuống xe cháu ơi.', g_edge: 'Hết bản đồ rồi, quay lại thôi cháu.', g_page: 'Đủ dấu {p} rồi! Chú thưởng {m}.', g_stamp3: 'Ba dấu rồi đấy. Mở hộ chiếu (B) mà xem còn những đâu.',
    crash: ['Ối!', 'Úi giời!', 'Từ từ thôi!', 'Ối giời ơi!'], horn: 'Bíp bíp!',
    fare_to: 'Tới', fare_paid: '{n} trả {m}', fare_tip: 'thưởng thêm {m}', fare_wait: 'Khách đang chờ', fare_none: 'Lên xe đã rồi mới đón khách được.',
    c5: ['Êm quá, cảm ơn anh!', 'Đi với anh như ngồi xích lô.', 'Năm sao luôn!'], c4: ['Cũng được, cảm ơn anh.', 'Đường đông mà anh đi khéo đấy.'], c2: ['Đâm quệt thế này em sợ lắm, lần sau anh đi cẩn thận nhé.', 'Tới nơi rồi, may quá. Anh chạy ẩu quá.'], c3: ['Hơi xóc, nhưng tới nơi là được.', 'Lần sau đi chậm chút anh nhé.'],
    rank: 'Hạng xe ôm', rank0: 'Xe ôm tập sự', rank1: 'Xe ôm phố cổ', rank2: 'Xe ôm thạo đường', rank3: 'Thổ địa Hà Nội', rides: 'cuốc',
    s_view: 'Góc nhìn', v_third: 'Sau lưng', v_first: 'Mắt mình', s_motion: 'Nhịp máy quay', s_hud: 'Giao diện', h_full: 'Đủ', h_pure: 'Ẩn hết', pure_on: 'Chỉ còn bạn và Hà Nội. X (hoặc ⚙️) để hiện lại giao diện.', k_view: 'đổi góc nhìn', k_pure: 'ẩn giao diện',
    album: 'Khoảnh khắc', albumhelp: 'Những lúc Hà Nội đẹp mà không ai báo trước. Gặp thì đưa máy ảnh lên (P). Trang trống có ghi một lời mách.', moment: 'Khoảnh khắc', p_tea: 'Ngồi uống cốc trà đá (3k)', tea_who: 'Bà hàng nước', tea_up: 'Bước đi để đứng dậy', g_photo: 'Thấy gì đẹp thì bấm P đưa máy lên. Có những lúc phố chỉ đẹp đúng một chốc thôi.', g_train: 'Còi tàu đấy cháu. Đứng nép vào, xem tàu qua phố.',
    s_weather: 'Thời tiết', w_natural: 'Tự nhiên', w_real: 'Hà Nội lúc này', w_fair: 'Tạnh ráo', wx_live: 'Đúng giờ và thời tiết Hà Nội lúc này', wx_off: 'Chưa hỏi được thời tiết, tạm đoán theo khí hậu tháng này', wx_gather: 'Gió nổi rồi, sắp mưa…', wx_after: 'Tạnh rồi!', g_rain: 'Mưa rào Hà Nội. Đường trơn, phanh sớm hơn nhé; đứng dưới mái hiên nghe mưa cũng hay.',
    time_morning: 'Sáng sớm', time_noon: 'Giữa trưa', time_golden: 'Chiều vàng', time_night: 'Phố đêm',
    photo: 'Đã lưu ảnh. Bấm P hoặc chạm để tiếp tục.', photoHint: 'Kéo để chọn góc · Enter hoặc chạm 📷 để chụp · Esc để thoát',
    shareText: 'Mình đã đóng {n}/{t} dấu hộ chiếu ở Hà Nội Dạo Phố.', copied: 'Đã chép đường dẫn.', xeom: 'Xe ôm chở tới', perf: 'Khung hình: {f}/giây · độ phân giải {d}%',
    money: (v) => `${Math.round(v / 1000)}k`, km: 'km', m: 'm', quality: 'Đổi chất lượng sẽ tải lại trang.', q_confirm: 'Đổi chất lượng hình sang mức "{q}"? Game sẽ tải lại, vị trí và các dấu đã đóng vẫn được giữ.', perf_wait: 'Khung hình: đang đo…', credits_audio: 'Âm thanh và nhạc nền do game tự tổng hợp, không dùng bản ghi của ai. Chi tiết trong CREDITS.md.',
  },
  en: {
    tagline: 'An easy evening loose in Hanoi', loading: 'Loading the map', building: 'Raising the streets', error: 'Load error:',
    goal: 'Fill your Hanoi passport: reach landmarks and street food, one stamp each.',
    intro: 'You are Minh, a motorbike-taxi driver from the Old Quarter. Stroll around Hoàn Kiếm lake, hop on and thread the motorbike swarm, carry passengers to pay for your phở. No losing, no countdowns: take your time.',
    k_move: 'walk, ride', k_run: 'run, throttle up', k_bike: 'get on/off the bike', k_use: 'pick up, read card', k_horn: 'horn, brake', k_map: 'map', k_time: 'change time', k_photo: 'photo',
    t_move: 'left half: move', t_look: 'right half: look around',
    play: 'Start exploring', resume: 'Keep exploring', credit: 'Map © OpenStreetMap (ODbL) and Overture Maps. Character: Microsoft Rocketbox (MIT). No ads, no tracking. Only if you pick “Hanoi right now” does the game ask Open-Meteo.com (CC BY 4.0) for the weather.',
    map: 'Map of Hanoi', maphelp: 'Tap a stamped place and a xe ôm takes you there. Unvisited places show a question mark.', book: 'Hanoi passport', reset: 'Clear stamps, start over', share: 'Share passport', continue: 'Keep going',
    settings: 'Settings', s_quality: 'Graphics', s_sound: 'Sound', s_music: 'Music', s_lang: 'Language', q_low: 'Light', q_medium: 'Medium', q_high: 'Pretty', on: 'On', off: 'Off',
    certk: 'Certificate', cert: 'Honorary Hanoian', certp: 'You went all over Hoàn Kiếm lake, the Old Quarter, the French Quarter, Ba Đình and West Lake and filled your passport. The real Hanoi is even better: see you by the lake!',
    stamped: 'VISITED', built: 'Built', kind_landmark: 'Landmark', kind_food: 'Street food', kind_culture: 'Culture', nearby: 'Nearby:', read: 'E · read more', readTouch: 'Tap to read more',
    page_hoguom: 'Hoàn Kiếm lake', page_phoco: 'Old Quarter', page_phophap: 'French Quarter', page_badinh: 'Ba Đình', page_hotay: 'West Lake', pageDone: '{p} page complete! Bonus {m}.',
    dir_n: 'north', dir_ne: 'north-east', dir_e: 'east', dir_se: 'south-east', dir_s: 'south', dir_sw: 'south-west', dir_w: 'west', dir_nw: 'north-west', toward: 'to the',
    p_mount: 'Get on', p_dismount: 'Get off', p_pick: 'Pick up', p_eat: 'Eat {d} ({m})', p_read: 'Read more',
    guide: 'Uncle Thắng', g_first: 'Walk through the temple gate for your first stamp, kid: the Pen Tower is right ahead, then Thê Húc bridge.', g_bike: 'Nice! Now press F for the bike and do a lap of the lake. Keep it steady, the others flow around you.',
    g_bikeT: 'Nice! Now tap 🛵 for the bike and do a lap of the lake. Keep it steady, the others flow around you.', g_fare: 'See someone waving? Pull over and pick them up, that pays for your phở.', g_food: 'Hungry? Orange arrows are food. Got cash, go have a bowl.',
    g_night: 'Lights are coming on. Hanoi is at its best at night, kid.', g_cross: 'To cross, walk steadily. Do not run, do not step back. The bikes flow around you.', g_solemn: 'A solemn place: walk the bike and go slowly here.', g_poor: 'Not enough cash yet. One xe ôm fare will cover it.',
    g_fast: 'Slow down before you hop off, kid.', g_edge: 'That is the edge of the map, turn back.', g_page: '{p} page complete! Here is {m} from me.', g_stamp3: 'Three stamps already. Open the passport (B) to see what is left.',
    crash: ['Oops!', 'Whoa!', 'Easy there!', 'Oh dear!'], horn: 'Beep beep!',
    fare_to: 'To', fare_paid: '{n} paid {m}', fare_tip: 'plus a {m} tip', fare_wait: 'A passenger is waiting', fare_none: 'Get on the bike before picking anyone up.',
    c5: ['So smooth, thank you!', 'Like riding a cyclo.', 'Five stars!'], c4: ['Fine ride, thanks.', 'Busy streets, well handled.'], c2: ['That was scary. Please ride more carefully.', 'We made it, somehow. Too reckless.'], c3: ['A bit bumpy, but we made it.', 'Slower next time, please.'],
    rank: 'Xe ôm rank', rank0: 'Trainee xe ôm', rank1: 'Old Quarter xe ôm', rank2: 'Street-smart xe ôm', rank3: 'Hanoi insider', rides: 'rides', rides1: 'ride',
    s_view: 'View', v_third: 'Behind', v_first: 'Own eyes', s_motion: 'Camera motion', s_hud: 'Interface', h_full: 'Full', h_pure: 'Hidden', pure_on: 'Just you and Hanoi. X (or ⚙️) brings the interface back.', k_view: 'change view', k_pure: 'hide interface',
    album: 'Moments', albumhelp: 'Times when Hanoi is beautiful without telling anyone. When you meet one, raise the camera (P). Empty pages carry a small hint.', moment: 'A moment', p_tea: 'Sit down for iced tea (3k)', tea_who: 'Tea lady', tea_up: 'Walk to stand up', g_photo: 'See something lovely? Press P and raise the camera. Some streets are only beautiful for a minute.', g_train: 'That is the train horn. Tuck in and watch it pass through the houses.',
    s_weather: 'Weather', w_natural: 'Natural', w_real: 'Hanoi right now', w_fair: 'Always dry', wx_live: 'Matching the time and weather in Hanoi right now', wx_off: 'Live weather is out of reach, guessing from this month’s climate', wx_gather: 'The wind is up. Rain soon…', wx_after: 'The rain has passed!', g_rain: 'A Hanoi downpour. Roads are slick, brake earlier; or stand under an awning and listen.',
    time_morning: 'Early morning', time_noon: 'Midday', time_golden: 'Golden hour', time_night: 'Night streets',
    photo: 'Photo saved. Press P or tap to continue.', photoHint: 'Drag to frame · Enter or tap 📷 to shoot · Esc to leave',
    shareText: 'I have {n}/{t} passport stamps in Hanoi Stroll.', copied: 'Link copied.', xeom: 'Xe ôm ride to', perf: 'Frame rate: {f}/s · resolution {d}%',
    money: (v) => `${Math.round(v / 1000)}k₫`, km: 'km', m: 'm', quality: 'Changing quality reloads the page.', q_confirm: 'Switch graphics to "{q}"? The game will reload; your position and stamps are kept.', perf_wait: 'Frame rate: measuring…', credits_audio: 'All sound and music is synthesised by the game itself; no recordings are used. See CREDITS.md.',
  },
};
let cur = 'vi';
export const lang = () => cur;
export const T = (k, vars) => { let s = S[cur][k] ?? S.vi[k] ?? k; if (vars && typeof s === 'string') for (const v in vars) s = s.replace(`{${v}}`, vars[v]); return s; };
// Chuỗi theo cả hai ngôn ngữ (cho những nhãn tự đổi theo ngôn ngữ đang chọn, như ô la bàn).
export const both = (k) => ({ vi: S.vi[k], en: S.en[k] ?? S.vi[k] });
// Số đếm kèm danh từ: tiếng Anh chia số ít, số nhiều (khoá k và k + '1'); tiếng Việt không chia.
export const count = (n, k) => `${n} ${n === 1 && S[cur][k + '1'] ? S[cur][k + '1'] : T(k)}`;
// Dịch lại một chuỗi đang hiển thị sang ngôn ngữ hiện tại: tìm xem nó là chuỗi nào trong bảng của ngôn ngữ cũ.
export function retranslate(text, from) {
  const A = S[from], B = S[cur]; if (!A || from === cur) return text;
  for (const k in A) { const v = A[k]; if (v === text) return typeof B[k] === 'string' ? B[k] : text; if (Array.isArray(v)) { const i = v.indexOf(text); if (i >= 0 && Array.isArray(B[k])) return B[k][Math.min(i, B[k].length - 1)]; } }
  return text;
}
export const pick = (k) => { const a = T(k); return Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a; };
export const money = (v) => S[cur].money(v);
export const dist = (d) => (d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${Math.round(d / 5) * 5} m`);
export function setLang(l) {
  cur = S[l] ? l : 'vi';
  document.documentElement.lang = cur;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = T(el.dataset.i18n); });
  document.title = cur === 'vi' ? 'Hà Nội Dạo Phố' : 'Hanoi Stroll';
  try { localStorage.setItem('hn-lang', cur); } catch { /* chế độ riêng tư */ }
}
