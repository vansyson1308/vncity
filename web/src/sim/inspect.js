// Bộ soi thế giới cho người phát triển (?debug=life): chọn một người, một vật, một sự kiện để hỏi vì sao.
export class Inspect {
  constructor() { this.name = 'inspect'; this.sim = null; }
  start(sim) { this.sim = sim; }
  update() {} // (dt, sim)
}
