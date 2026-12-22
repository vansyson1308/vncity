// Nghe, thấy, và lòng người: sự kiện trên bus tới tai ai thì người ấy phản ứng theo tính nết, tâm trạng, và điều đã nhớ.
export class Mind {
  constructor() { this.name = 'mind'; this.sim = null; }
  start(sim) { this.sim = sim; }
  update() {} // (dt, sim)
  react(a, re) { if (!a) return; a.re = { t: 1.5, ...re }; } // đặt phản ứng đang diễn cho một người (hợp đồng a.re ở actors/crowd.js)
}
