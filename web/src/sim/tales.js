// Chuyện phố: những tình huống nhỏ có mở đầu, diễn tiến, kết và hậu quả; người dẫn chuyện chọn lúc chọn chỗ, không viết đè lên thành phố.
export class Tales {
  constructor() { this.name = 'tales'; this.sim = null; }
  start(sim) { this.sim = sim; }
  update() {} // (dt, sim)
}
