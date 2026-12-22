// Đạo diễn nhịp điệu. Mặc định là im. Không sinh ra chuyện: chỉ chọn trong những việc mô phỏng đã có sẵn nguyên nhân.
// Mọi con số là phỏng đoán ban đầu, phải chơi thử rồi chỉnh.
export const N = {
  im: 75,           // giây im tối thiểu giữa hai tình cờ
  imChuyen: 300,    // giữa hai chuyện phố
  sauTruyen: 180, sauAnh: 30, sauNgoi: 45, sauChuyen: 120, dauVan: 60, // im bắt buộc sau cảnh truyện chính, sau khi bấm máy, sau khi vừa ngồi xuống, sau khi xong một chuyện phố, lúc mới vào game
  tran: 4, cuaSo: 900,  // nhiều nhất 4 tình cờ trong 15 phút
  nguong0: 1.5, nguong1: 0.55, ha: 300, // ngưỡng điểm: vừa có chuyện thì đòi điểm cao, im 5 phút thì hạ
  nguoiMs: 6.5,     // đi nhanh hơn mức này (m/s) thì thôi
};
export class Nhip {
  constructor(n = N) { this.n = n; this.t = 0; this.cam = n.dauVan; this.cuoi = -1e9; this.chuyen = -1e9; this.nhat = []; this.mat = {}; }
  bao(loai) { const n = this.n; this.cam = Math.max(this.cam, this.t + ({ truyen: n.sauTruyen, anh: n.sauAnh, ngoi: n.sauNgoi, chuyen: n.sauChuyen }[loai] || 0)); }
  // c: { v tốc độ, truyen: đang có cảnh, khach: đang chở khách, chup, ngam: ẩn giao diện, menu, chuyen: đang dở một chuyện }
  duoc(c) { return !(c.truyen || c.menu || c.chup || c.ngam || c.khach || c.chuyen) && this.t >= this.cam && this.t - this.cuoi >= this.n.im; }
  nguong() { const n = this.n, k = Math.min(1, Math.max(0, (this.t - this.cuoi - n.im) / n.ha)); return n.nguong0 + (n.nguong1 - n.nguong0) * k; }
  // u: ứng viên { id, loai: 'tinh_co' | 'chuyen', moi: giây từ lúc nguyên nhân xảy ra, d: khoảng cách (m), thay: đang trong tầm mắt, quen: đã gặp vai này, r: số xác định 0..1 }
  diem(u) { const lap = this.mat[u.id] !== undefined ? Math.max(0, 1 - (this.t - this.mat[u.id]) / 3600) : 0; return 0.5 * Math.exp(-u.moi / 60) + 0.4 * (u.thay ? 1 : 0.3) + 0.25 * Math.max(0, 1 - u.d / 40) + 0.3 * (u.quen ? 1 : 0) + 0.2 * u.r + (u.loai === 'chuyen' ? 0.35 : 0) - 0.9 * lap; }
  chon(ds, c) { // gọi mỗi 2 giây
    if (!this.duoc(c)) return null; const n = this.n; this.nhat = this.nhat.filter((x) => this.t - x < n.cuaSo); if (this.nhat.length >= n.tran) return null; let hon = null, s = this.nguong();
    for (const u of ds) { if (u.loai === 'chuyen' && this.t - this.chuyen < n.imChuyen) continue; if (c.v > n.nguoiMs && !u.xa) continue; const q = this.diem(u); if (q >= s) { s = q; hon = u; } }
    if (!hon) return null; this.cuoi = this.t; this.nhat.push(this.t); this.mat[hon.id] = this.t; if (hon.loai === 'chuyen') this.chuyen = this.t; return hon; }
}
