// Máy ảnh đi theo xe có sức nặng: nhìn sớm vào trong cua, trôi tới khi phanh, tụt lại khi vọt ga, nhún theo phuộc nhưng êm hơn nhiều.
// Mọi thứ có trần thấp để không ai say; cam.calm (giảm chuyển động) thì tắt hẳn. Không đụng gì tới va chạm tường của engine/camera.js.
import { clamp, damp } from '../core/util.js';

export class BikeCam {
  constructor() { this.look = 0; this.tip = 0; this.push = 0; this.bob = 0; }
  // gọi sau khi camera đã đứng đúng chỗ: cộng thêm vào c (THREE.Camera). first: nhìn bằng mắt mình
  apply(cam, dt, p, first) {
    const on = p.mode === 'bike' && !cam.calm && !cam.photo && !(cam.hold && cam.hold.k > 0) ? 1 : 0, c = cam.cam, v = Math.abs(p.speed), rate = v * (p.curv || 0); // rate: xe đang quay bao nhiêu rad/s, dương là sang phải
    this.look = damp(this.look, on * clamp(rate * (first ? 0.3 : 0.2) * Math.min(1, v / 4), -0.16, 0.16), 2.6, dt); // tối đa 9 độ
    this.tip = damp(this.tip, on * clamp(-(p.accel || 0) * (first ? 0.006 : 0.0035), -0.022, 0.034), 5, dt); this.push = damp(this.push, on && !first ? clamp((p.accel || 0) * 0.045, -0.24, 0.16) : 0, 3.2, dt);
    this.bob = damp(this.bob, on * clamp(p.bump || 0, -0.05, 0.05), first ? 22 : 9, dt);
    if (Math.abs(this.look) > 1e-4) c.rotateY(-this.look); if (Math.abs(this.tip) > 1e-4) c.rotateX(-this.tip); if (this.push) c.translateZ(this.push); if (!first) c.position.y += this.bob * 0.35;
  }
}
