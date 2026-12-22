// Quán xá sống: mở đóng, còn hàng gì, giá bao nhiêu, ai đang phục vụ ai. Tiền trao tay thật, hàng vơi thật.
export class Shop {
  constructor() { this.name = 'shop'; this.sim = null; }
  start(sim) { this.sim = sim; }
  update() {} // (dt, sim)
  at() { return null; } // (x, z) → { id, kind, open, stock, owner } của quán gần nhất
}
