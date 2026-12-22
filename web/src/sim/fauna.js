// Chim sẻ, mèo, chó, cò: có chỗ ở, có thói quen, biết sợ, biết lại gần.
export class Fauna {
  constructor() { this.name = 'fauna'; this.sim = null; }
  start(sim) { this.sim = sim; }
  update() {} // (dt, sim)
}
