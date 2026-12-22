// Đồ vật rời trên phố: ghế nhựa, bàn, sọt, ô... có khối lượng, có chủ, đổ được, bê được, nhớ chỗ mình bị bỏ lại.
export class Props {
  constructor() { this.name = 'props'; this.sim = null; }
  start(sim) { this.sim = sim; }
  update() {} // (dt, sim)
  near() { return []; } // (x, z, r) → vật đang có thân thể
  push() { return null; } // (x, z, r, vx, vz, { who, from }) truyền một cú đẩy cho mọi vật trong tầm
  carrying() { return null; } // người chơi đang cầm gì
}
