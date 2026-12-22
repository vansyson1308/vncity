// Bóng tiếp xúc dưới chân người và gầm xe: một đốm tối mềm, có cả lúc trời râm và ban đêm khi mặt trời không đổ bóng.
import * as THREE from 'three';
import { skyU } from './sky.js';

export class Blobs {
  constructor(scene, max = 260) {
    const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({ uniforms: skyU, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: 'varying vec2 vP; varying float vD; void main(){ vP = position.xz; vec4 mv = viewMatrix * instanceMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec2 vP; varying float vD; void main(){ float r = dot(vP, vP), a = max(0.0, 1.0 - r); a = a * a * 0.62 * smoothstep(70.0, 35.0, vD); if (a < 0.004) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, a); }' });
    this.mesh = new THREE.InstancedMesh(g, m, max); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.max = max; scene.add(this.mesh);
  }
  put(x, y, z, yaw, w, l) { if (this.n >= this.max) return; const a = this.mesh.instanceMatrix.array, o = this.n++ * 16, s = Math.sin(yaw), c = Math.cos(yaw); a[o] = c * w; a[o + 1] = 0; a[o + 2] = -s * w; a[o + 4] = 0; a[o + 5] = 1; a[o + 6] = 0; a[o + 8] = s * l; a[o + 9] = 0; a[o + 10] = c * l; a[o + 12] = x; a[o + 13] = y + 0.025; a[o + 14] = z; a[o + 15] = 1; }
  update(player, traffic, crowd, cam) {
    this.n = 0; const near = (a) => (a.x - cam.x) ** 2 + (a.z - cam.z) ** 2 < 4900;
    if (player.mode === 'bike') this.put(player.pos.x, player.y, player.pos.z, player.yaw, 0.55, 1.25); else { this.put(player.pos.x, player.y, player.pos.z, 0, 0.42, 0.42); const b = player.bikePos; this.put(b.x, b.y ?? player.y, b.z, b.yaw, 0.55, 1.2); }
    for (const a of crowd.all || crowd.people) if (near(a)) this.put(a.x, a.y ?? 0.16, a.z, a.yaw, 0.4, 0.42);
    for (const a of crowd.thu || []) if (near(a)) this.put(a.x, a.y, a.z, a.yaw, a.meo ? 0.13 : 0.2, a.meo ? 0.24 : 0.42); // chó mèo (engine/critters.js)
    for (const a of traffic.agents) if (near(a)) { const t = a.type; this.put(a.x, a.y || 0, a.z, a.yaw, t < 3 ? 0.55 : t === 5 ? 1.7 : 1.25, t < 3 ? 1.25 : t === 5 ? 5.9 : 2.7); }
    this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
