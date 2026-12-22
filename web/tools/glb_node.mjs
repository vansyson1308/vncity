// Nạp một mô hình .glb trong Node (bỏ ảnh, chỉ lấy lưới, xương, hoạt hình) để kiểm hoạt hình bằng số mà không cần trình duyệt.
import fs from 'node:fs';
import { Buffer } from 'node:buffer';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
globalThis.self = globalThis.self || globalThis;
export async function loadGlb(url) {
  const d = fs.readFileSync(url), L = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + L).toString()), rest = d.subarray(20 + L);
  delete j.images; delete j.textures; delete j.samplers; for (const m of j.materials) { delete m.normalTexture; delete m.pbrMetallicRoughness.baseColorTexture; } for (const k of ['extensionsUsed', 'extensionsRequired']) if (j[k]) j[k] = j[k].filter((e) => e !== 'EXT_texture_webp');
  let s = Buffer.from(JSON.stringify(j)); s = Buffer.concat([s, Buffer.alloc((4 - (s.length % 4)) % 4, 32)]); const h = Buffer.alloc(20); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + s.length + rest.length, 8); h.writeUInt32LE(s.length, 12); h.writeUInt32LE(0x4e4f534a, 16);
  const b = Buffer.concat([h, s, rest]), l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); await MeshoptDecoder.ready;
  return l.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
}
