// Đồng hồ chung. t: số phút tuyệt đối của thế giới (ngày × 1440 + phút trong ngày), chỉ tăng. play: số giây thật đã chơi (đồng hồ của bước chân, hơi thở).
// Giờ trong ngày vẫn do engine/sky.js giữ, ngày và mùa do engine/season.js giữ; lớp này chỉ đọc rồi báo cho mọi hệ mô phỏng cùng một con số.
// Trời: rain, wind, over (mây che 0..1), mist (sương là là, sương mù thật mới chừng 0,012), puddle (nước đọng 0..1), nang (đang có nắng), tanh (vừa tạnh mưa), sap (cơn mưa đang kéo tới). Sim.tick lấy từ engine/weather.js mỗi khung.
export class Clock {
  constructor() { this.t = 0; this.h = 6.66; this.day = 0; this.dow = 4; this.month = 9.55; this.play = 0; this.rate = 360; this.jump = 0; this.rain = 0; this.cold = 0; this.nom = 0; this.night = 0; this.wind = 0; this.heat = 0.4; this.over = 0; this.mist = 0; this.puddle = 0; this.nang = false; this.tanh = false; this.sap = false; this._t = null; }
  // rate: một giờ game dài bao nhiêu giây thật. jump: khung này giờ có nhảy không (ngồi đợi, tua giờ): số phút đã nhảy, 0 là trôi bình thường
  tick(dt, { h, day, dow, month, speed }) { this.play += dt; this.h = h; this.day = day; this.dow = dow; this.month = month; this.rate = speed > 0 ? 1 / speed : 1e9; const t = day * 1440 + h * 60, d = this._t === null ? 0 : t - this._t; this.jump = d > 4 || d < -0.5 ? d : 0; this._t = t; this.t = Math.max(this.t, t); if (d < -0.5) this.t = t; }
  get weekend() { return this.dow >= 5; }
  get label() { return `ngày ${this.day} thứ ${this.dow === 6 ? 'CN' : this.dow + 2} ${Math.floor(this.h)}:${String(Math.floor((this.h % 1) * 60)).padStart(2, '0')}`; }
}
