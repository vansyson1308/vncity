// Lời nói: bong bóng thoại của người qua đường, chuyện trò với bất kỳ ai, xưng hô, sổ người quen.
export class Talk {
  constructor() { this.name = 'talk'; this.sim = null; }
  start(sim) { this.sim = sim; }
  update() {} // (dt, sim)
  say(a, line, sec = 3) { void a; void line; void sec; } // line: [vi, en] hoặc hàm trả về cặp ấy
  name(a) { return a && a.b ? a.b.name : ''; } // tên hiện cho người chơi: người lạ thì chỉ là "bà hàng nước", quen rồi mới biết tên
}
