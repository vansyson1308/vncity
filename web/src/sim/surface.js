// Mặt đường ở từng chỗ: ướt bao nhiêu, có vũng không, bám bao nhiêu. Mọi hệ (xe, người, tiếng, thú) hỏi cùng một nơi.
export class Surface {
  constructor() { this.name = 'surface'; this.sim = null; }
  start(sim) { this.sim = sim; }
  update() {} // (dt, sim)
  at(x, z) { const w = this.sim.g.weather, d = this.sim.g.fields ? 1 - this.sim.g.fields.shelter(x, z) : 1; return { wet: w.wet * d, puddle: w.puddle * d > 0.55 ? w.puddle * d : 0, mu: 0.8 - 0.3 * Math.min(1, w.wet * d) }; }
}
