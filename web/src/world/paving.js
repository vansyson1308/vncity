// Hoa văn mặt phố, vẽ trong shader theo toạ độ thế giới nên không tốn thêm tam giác và không lặp ảnh:
//   - vỉa hè: sáu kiểu lát đúng cỡ viên thật, xoay theo hướng bó vỉa của từng khối phố; viên lệch màu, viên nứt, góc vỡ lấp xi măng, viên mới thay;
//   - lòng đường: rãnh sát bó vỉa, bụi dồn vào mép, vệt dầu chỗ hay đậu xe, sơn kẻ đường mòn, miếng vá, nắp cống, song chắn rác.
// Thuộc tính đỉnh aLayer = (lớp, a, b, c), gen/ground.js ghi vào. Lòng đường: a = độ gần bó vỉa (1 sát mép, 0 cách 1,6 m). Vỉa hè: a = kiểu lát, b = góc xoay (0..90 độ).
// Lớp 12 nắp cống · 13 song chắn rác · 14 miếng vá nhựa (a = tuổi miếng vá) · 15 miếng vá xi măng trên hè: b, c = toạ độ riêng 0..1 của miếng.
// Cỡ viên theo hiểu biết chung về vỉa hè Hà Nội (đá tự nhiên từ đợt lát lại 2016 trở đi, gạch block, gạch xi măng ô vuông đời cũ); khu nào lát gì là phỏng dựng, không phải khảo sát.
export const PAVE = { stone: 0, granite: 1, block: 2, oldTile: 3, terrazzo: 4, cement: 5 };
export const EDGE = 1.6; // m

export const PAVE_VS = /* glsl */'vLayer = aLayer.x; vLay = aLayer.yzw / 255.0; { float pa = vLay.y * 1.5707963, pc = cos(pa), ps = sin(pa); vec2 pw = (modelMatrix * vec4(transformed, 1.0)).xz; vPv = vec2(pw.x * pc + pw.y * ps, -pw.x * ps + pw.y * pc); }';

// rich: có vết nứt, vệt dầu, viên vỡ. Mức Nhẹ chỉ giữ mạch gạch và màu từng viên.
export const pavingGLSL = (rich) => /* glsl */`
vec3 pavement(vec3 grain, vec2 p, float kind, float pick, vec4 oc, vec3 n, vec3 n2) {
  vec2 sz = kind < 0.5 ? vec2(0.6, 0.3) : kind < 1.5 ? vec2(0.8, 0.4) : kind < 2.5 ? vec2(0.2, 0.1) : kind < 3.5 ? vec2(0.2) : kind < 4.5 ? vec2(0.4) : vec2(2.6);
  float px = max(length(dFdx(p)), length(dFdy(p))); vec2 g = p;
  if (kind > 1.5 && kind < 2.5) { vec2 b = floor(p * 5.0); if (mod(b.x + b.y, 2.0) < 0.5) g = p.yx; }
  vec2 q = g / sz; if (kind < 1.5) q.x += 0.5 * mod(floor(q.y), 2.0);
  vec2 id = floor(q), f = fract(q), e = min(f, 1.0 - f) * sz; float jd = min(e.x, e.y), h = hash12(id + kind * 17.0 + (kind > 1.5 && kind < 2.5 && g.x == p.y ? 50.0 : 0.0)), h2 = fract(h * 73.7);
  float fade = clamp(1.7 - px / (sz.y * 0.42), 0.0, 1.0), jw = kind > 1.5 && kind < 2.5 ? 0.0022 : 0.0035, jo = clamp((jw - jd) / max(px, 0.0012) + 0.5, 0.0, 1.0) * fade;
  vec3 c;
  if (kind < 0.5) c = mix(vec3(0.33, 0.34, 0.335), vec3(0.39, 0.37, 0.33), step(0.72, h2));
  else if (kind < 1.5) c = mix(vec3(0.47, 0.455, 0.43), vec3(0.43, 0.375, 0.345), step(0.62, h2));
  else if (kind < 2.5) c = pick < 0.5 ? mix(vec3(0.33, 0.175, 0.125), vec3(0.36, 0.33, 0.28), step(0.8, h2)) : vec3(0.35, 0.34, 0.31);
  else if (kind < 3.5) { c = mix(vec3(0.41, 0.3, 0.21), vec3(0.34, 0.31, 0.26), step(0.55, h2)); vec2 m = abs(f - 0.5) * sz.x; jo = max(jo, clamp((0.0018 - min(m.x, m.y)) / max(px, 0.0012) + 0.5, 0.0, 1.0) * 0.45 * fade); }
  else if (kind < 4.5) c = mix(vec3(0.4, 0.385, 0.33), pick < 0.5 ? vec3(0.36, 0.215, 0.165) : vec3(0.31, 0.345, 0.3), mod(id.x + id.y, 2.0) * fade + 0.5 * (1.0 - fade));
  else c = vec3(0.36, 0.35, 0.325);
  c *= mix(1.0, kind > 4.5 ? 0.95 + 0.1 * h : 0.84 + 0.3 * h, fade); c = mix(c, c * 1.3, step(h, 0.022) * step(kind, 4.5) * fade);
  c *= grain * 2.0;
  ${rich ? `// chỗ hư dồn thành cụm: rễ cây đội, xe leo lề, chỗ vừa đào lên lấp lại
  float bad = smoothstep(0.42, 0.78, n2.r * 0.55 + n.g * 0.25 + oc.g * 0.45);
  if (fade > 0.05 && kind < 4.5 && h > 0.985 - 0.2 * bad) { float a = h2 * 6.28; vec2 w = (f - 0.5) * sz; float s = max(sz.y, 0.2), ln = abs(dot(w, vec2(cos(a), sin(a))) + sin(w.x * 31.0 + a) * 0.012);
    c *= 1.0 - 0.6 * clamp((0.003 - ln) / max(px, 0.0015) + 0.6, 0.0, 1.0) * fade; vec2 k = h2 < 0.5 ? f : 1.0 - f; float hole = step(k.x * sz.x + k.y * sz.y, s * (0.2 + 0.5 * fract(h2 * 9.0))) * step(0.35, fract(h2 * 5.0));
    c = mix(c, mix(vec3(0.17, 0.145, 0.11), vec3(0.31, 0.3, 0.28), step(0.5, fract(h2 * 13.0))) * (0.7 + 0.6 * n2.g), hole * fade); }
  if (kind > 4.5) { float cr = abs(n2.b * 0.6 + n.b * 0.4 - 0.5); c *= 1.0 - 0.4 * smoothstep(0.006, 0.0, cr) * smoothstep(0.03, 0.01, px); }` : ''}
  c = mix(c, vec3(0.105, 0.1, 0.088), jo * 0.8);
  ${rich ? `c *= 1.0 - 0.3 * smoothstep(0.5, 0.85, n.b * 0.45 + n2.g * 0.55); // vệt bẩn loang
  c = mix(c, c * vec3(0.6, 0.66, 0.45), clamp(oc.b * 1.2 + oc.g * 0.5, 0.0, 1.0) * smoothstep(0.45, 0.8, n2.r) * 0.6); // rêu, nước ố chân tường` : 'c *= 1.12 - 0.3 * n2.g;'}
  return c; }
vec3 roadway(vec3 c, vec2 p, float edge, vec3 n, vec3 n2, vec3 n3) {
  c *= mix(vec3(1.14, 1.12, 1.09), vec3(1.64, 1.58, 1.48), n3.r)${rich ? ' * (1.0 - 0.34 * smoothstep(0.7, 0.92, n2.b * 0.5 + n3.g * 0.5))' : ''};
  if (edge < 0.02) return c;
  float d = (1.0 - edge) * ${EDGE.toFixed(1)};
  ${rich ? `c = mix(c, c * vec3(1.16, 1.06, 0.88), smoothstep(1.4, 0.3, d) * (0.35 + 0.65 * n2.r)); // bụi đất dồn vào mép
  if (d > 0.28 && d < 1.5) { vec2 o = p * 1.15, oi = floor(o); float oh = hash12(oi + 3.0); if (oh > 0.62) { float r = 0.07 + 0.26 * fract(oh * 37.0), od = length(fract(o) - 0.5 - (vec2(fract(oh * 91.0), fract(oh * 53.0)) - 0.5) * 0.45) + (n2.g - 0.5) * 0.16; c *= 1.0 - 0.42 * fract(oh * 17.0) * smoothstep(r, r * 0.35, od) * smoothstep(1.5, 1.2, d); } }` : ''}
  if (d > 0.36) return c;
  float gut = smoothstep(0.34, 0.3, d); c = mix(c, vec3(0.25, 0.24, 0.215) * (0.65 + 0.7 * n2.r) * (0.75 + c.g * 2.5), gut * 0.85); // rãnh bê tông bẩn
  c *= 1.0 - 0.62 * smoothstep(0.13, 0.0, d); // đường nước đen sát chân bó vỉa
  return c; }
vec3 roadDecal(float gl, vec3 road, vec2 uv, float age, vec3 n2) {
  float px = max(length(dFdx(uv)), length(dFdy(uv)));
  if (gl < 12.5) { vec2 q = uv - 0.5; float r = length(q) * 2.0; vec2 b = fract(uv * 9.0) - 0.5; float bump = smoothstep(0.32, 0.2, max(abs(b.x), abs(b.y))) * clamp(1.6 - px * 30.0, 0.0, 1.0);
    vec3 iron = vec3(0.105, 0.09, 0.078) * (0.75 + 0.8 * bump + 0.5 * n2.r); vec3 c = mix(iron, vec3(0.02), smoothstep(0.78, 0.8, r) * smoothstep(0.87, 0.85, r)); c = mix(c, vec3(0.27, 0.262, 0.245) * (0.75 + 0.5 * n2.g), smoothstep(0.85, 0.87, r)); return mix(c, road, smoothstep(0.98 - px, 1.0 + px, r)); }
  if (gl < 13.5) { vec2 m = abs(uv - 0.5) * 2.0; float fr = max(m.x, m.y), bar = smoothstep(0.25, 0.33, abs(fract(uv.x * 11.0) - 0.5)); vec3 c = mix(vec3(0.012), vec3(0.13, 0.11, 0.095), mix(bar, 0.5, clamp(px * 14.0, 0.0, 1.0))); return mix(c, vec3(0.3, 0.29, 0.27) * (0.8 + 0.4 * n2.r), step(0.84, fr)); }
  vec2 m = abs(uv - 0.5) * 2.0; float ed = max(m.x, m.y) + (n2.g - 0.5) * 0.05, in_ = smoothstep(1.0, 0.965, ed); vec3 c = road * mix(vec3(0.5, 0.5, 0.52), vec3(1.38, 1.35, 1.28), age);
  return mix(road, c * (1.0 - 0.45 * smoothstep(0.9, 0.96, ed) * step(age, 0.7)), in_); }`;
