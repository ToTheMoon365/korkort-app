// The drawing: one program for solids with a shadow map from the sun, one for
// flat marks on the ground. Plain WebGL 2, which expo-gl gives the phone too.
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aD; layout(location=3) in vec3 aL; layout(location=4) in vec3 aS;
uniform mat4 uVP, uM, uSunVP;
out vec3 vP, vN, vD, vL; out vec4 vQ; flat out vec3 vS;
void main() { vec4 p = uM * vec4(aP, 1.); vP = p.xyz; vN = mat3(uM) * aN; vD = aD; vL = aL; vS = aS; vQ = uSunVP * vec4(p.xyz + normalize(vN) * .018, 1.); gl_Position = uVP * p; }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN, vD, vL; in vec4 vQ; flat in vec3 vS;
uniform vec3 uEye, uSun, uSunCol, uSkyCol, uFogCol, uTint; uniform vec2 uFade; uniform vec4 uAir; uniform float uNight, uOn[7], uGlow, uDim, uShade;
uniform sampler2DShadow uMap; uniform vec4 uHeadP[4], uHeadD[4]; uniform vec4 uPost[6]; uniform float uTexel, uGround; uniform vec3 uZenith, uHorizon;
out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
float shadow() {
  vec3 q = vQ.xyz / vQ.w * .5 + .5;
  if (q.x < .002 || q.y < .002 || q.x > .998 || q.y > .998 || q.z > 1.) return 1.;
  float s = 0.; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { vec2 d = vec2(float(i), float(j)); if (dot(d, d) > 6.) continue; s += texture(uMap, vec3(q.xy + d * uTexel * 1.25, q.z - .0009)); }
  return s / 21.;
}
void main() {
  vec3 n = normalize(vN), e = normalize(uEye - vP); if (!gl_FrontFacing && dot(n, e) < 0.) n = -n;
  float d = max(dot(n, uSun), 0.), s = shadow(), up = .5 + .5 * n.z;
  float k = pow(d, .85) * s * (1. - .38 * uNight);
  vec3 dark = vD * mix(.86, 1.06, up), c = mix(dark, vL, clamp(k * .9 + up * .1, 0., 1.));
  if (uGround > .5) { float g = noise(vP.xy * 1.7) * .6 + noise(vP.xy * 5.3) * .4, fine = noise(vP.xy * 46.) - .5; c *= 1. + (g - .5) * .10 + fine * .045; }
  c = c * mix(uSkyCol, uSunCol, clamp(k, 0., 1.));
  vec3 h = normalize(uSun + e); float sp = pow(max(dot(n, h), 0.), vS.y) * vS.x * s * (1. - uNight * .8), f = pow(1. - max(dot(n, e), 0.), 4.) * vS.x;
  c += sp * uSunCol * .75;
  if (vS.x > .22) { vec3 r = reflect(-e, n); float fr = pow(1. - max(dot(n, e), 0.), 3.); vec3 env = r.z > 0. ? mix(uHorizon, uZenith, sqrt(r.z)) : mix(uHorizon, uHorizon * .34, min(1., -r.z * 2.6)); float g = vS.x > .9 ? .34 + .56 * fr : vS.x * (.10 + .95 * fr); c = mix(c, env, clamp(g, 0., .92)); }
  if (uNight > .01) {
    vec3 w = vec3(0.);
    for (int i = 0; i < 4; i++) { if (uHeadP[i].w <= 0.) continue; vec3 t = vP - uHeadP[i].xyz; float l = length(t); t /= max(l, .001); float a = dot(t, uHeadD[i].xyz), cone = smoothstep(.80, .985, a); w += vec3(1., .93, .74) * cone * uHeadP[i].w * (.8 / (1. + .15 * l * l)) * (max(dot(n, -t), 0.) * .75 + .25); }
    for (int i = 0; i < 6; i++) { if (uPost[i].w <= 0.) continue; vec3 t = uPost[i].xyz - vP; float l = length(t); t /= max(l, .001); w += vec3(1., .84, .58) * uPost[i].w * smoothstep(.35, .9, t.z) * max(dot(n, t), 0.) * 2.4 / (1. + l * l * .42); }
    c += vL * w * uNight;
  }
  int lamp = int(vS.z + .5);
  if (lamp > 0) { float on = uOn[lamp]; vec3 g = lamp == 1 ? vec3(1., .97, .86) : lamp == 2 ? vec3(1., .16, .13) : lamp == 5 ? vec3(1., .80, .46) : lamp == 6 ? vec3(1., .93, .74) : vec3(1., .68, .16); c = mix(c, g, on * (lamp == 5 ? .88 : .96)); }
  c = mix(c, uTint, uGlow);
  c = mix(c, c * .62 + uFogCol * .30, uDim);
  float away = length((vP.xy - uAir.xy) * vec2(1., uAir.w)), fog = smoothstep(uFade.x, uFade.y, away);
  o = vec4(mix(c, uFogCol, fog), 1.);
}`;
const SVS = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; uniform mat4 uVP, uM; void main() { gl_Position = uVP * uM * vec4(aP, 1.); }`;
const SFS = `#version 300 es
precision mediump float; void main() {}`;
// Marks: a corner of the mesh carries its place, a coordinate along and across the mark, and nothing else.
const MVS = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec2 aT; uniform mat4 uVP, uM; out vec2 vT; out vec3 vP;
void main() { vec4 p = uM * vec4(aP, 1.); vP = p.xyz; vT = aT; gl_Position = uVP * p; }`;
const MFS = `#version 300 es
precision highp float; in vec2 vT; in vec3 vP; uniform vec4 uCol; uniform float uKind, uFrom, uTo, uPhase; uniform vec2 uFade; uniform vec4 uAir; out vec4 o;
void main() {
  float a = uCol.a;
  if (uKind < .5) { vec2 q = abs(vT); float d = length(max(q - vec2(.55, .35), 0.)); a *= 1. - smoothstep(0., .62, d); }
  else if (uKind < 1.5) { float w = fwidth(vT.y) * 1.2; a *= smoothstep(1., 1. - w * 2., abs(vT.y)) * smoothstep(uFrom, uFrom + .12, vT.x) * (1. - smoothstep(uTo - .02, uTo, vT.x)); }
  else if (uKind < 2.5) { float r = length(vT), w = fwidth(r) * 1.3; a *= smoothstep(uTo + w, uTo, r) * (.20 + .80 * smoothstep(uFrom - w, uFrom, r)); }
  else { float g = 1. - smoothstep(0., 1., length(vT)); a *= g * g; o = vec4(uCol.rgb * a, 0.); return; }
  a *= 1. - smoothstep(uFade.x, uFade.y, length((vP.xy - uAir.xy) * vec2(1., uAir.w)));
  o = vec4(uCol.rgb * a, a);
}`;

const KVS = `#version 300 es
precision highp float; out vec2 vC; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vC = p * 2. - 1.; gl_Position = vec4(vC, .99999, 1.); }`;
const KFS = `#version 300 es
precision highp float; in vec2 vC; uniform vec3 uRight, uUp, uAhead, uFogCol, uZenith, uHorizon; uniform vec2 uLens, uShift; uniform float uSky; out vec4 o;
void main() { vec2 q = (vC - uShift) * uLens; vec3 d = normalize(uAhead + uRight * q.x + uUp * q.y); float z = max(d.z, 0.); vec3 s = mix(uHorizon, uZenith, smoothstep(0., .62, z)); o = vec4(mix(uFogCol, s, uSky), 1.); }`;

function drawer(canvas, o = {}) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('No WebGL 2');
  const MAP = o.map ?? 3072;
  const make = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); } return { p, u }; };
  const main = make(VS, FS), shade = make(SVS, SFS), marks = make(MVS, MFS), sky = make(KVS, KFS), none = gl.createVertexArray();
  const map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, map); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, MAP, MAP, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  let triangles = 0;
  const upload = (mesh, layout = [3, 3, 3, 3, 3]) => {
    const a = mesh instanceof Float32Array ? mesh : mesh.array(), vao = gl.createVertexArray(), vb = gl.createBuffer(), stride = layout.reduce((x, y) => x + y, 0); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    let at = 0; layout.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, at * 4); at += n; }); gl.bindVertexArray(null); triangles += a.length / stride / 3; return { vao, vb, n: a.length / stride };
  };
  const drop = (g) => { gl.deleteVertexArray(g.vao); gl.deleteBuffer(g.vb); };
  /** Draws one picture. `list` holds { g, m, shadow, on, tint, glow, dim } and `flat` the marks on the ground. */
  function draw(cam, light, list, flat, lamps = {}) {
    const w = canvas.width, h = canvas.height, proj = M4.persp(cam.fov, w / h, 0.05, 90), sh = cam.shift ?? [0, 0]; proj[8] = -sh[0]; proj[9] = -sh[1]; const vp = M4.mul(proj, M4.look(cam.eye, cam.at, cam.up ?? [0, 0, 1])), R = light.reach ?? 8.5, c = light.centre ?? [0, 0.6, 0];
    const f = 1 / Math.max(1e-6, 1), ortho = new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -2 / 44, 0, 0, 0, -1, 1]); ortho[14] = -1; ortho[10] = -2 / 44; const sunVP = M4.mul(ortho, M4.look(V.add(c, V.mul(light.sun, 22)), c, [0, 1, 0.01]));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, MAP, MAP); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(shade.p); gl.uniformMatrix4fv(shade.u.uVP, false, sunVP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
    for (const it of list) { if (it.shadow === false) continue; gl.uniformMatrix4fv(shade.u.uM, false, it.m ?? ONE); gl.bindVertexArray(it.g.vao); gl.drawArrays(gl.TRIANGLES, 0, it.g.n); }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    const fog = light.fog; gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if ((cam.sky ?? 0) > 0.002) { const z = V.unit(V.sub(cam.at, cam.eye)), x = V.unit(V.cross(z, cam.up ?? [0, 0, 1])), y = V.cross(x, z), t = Math.tan(cam.fov / 2); gl.useProgram(sky.p); gl.disable(gl.DEPTH_TEST); gl.uniform3fv(sky.u.uRight, x); gl.uniform3fv(sky.u.uUp, y); gl.uniform3fv(sky.u.uAhead, z); gl.uniform2f(sky.u.uLens, t * w / h, t); gl.uniform2f(sky.u.uShift, sh[0], sh[1]); gl.uniform3fv(sky.u.uFogCol, fog); gl.uniform3fv(sky.u.uZenith, light.zenith ?? [0.62, 0.78, 0.94]); gl.uniform3fv(sky.u.uHorizon, light.horizon ?? [0.95, 0.96, 0.96]); gl.uniform1f(sky.u.uSky, cam.sky); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); }
    const u = main.u, fade = cam.fade ?? [8.2, 13.5], air = cam.air ?? [0, 0.6, 0, 1]; gl.useProgram(main.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, map); gl.uniform1i(u.uMap, 0); gl.uniform1f(u.uTexel, 1 / MAP);
    gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uSunVP, false, sunVP); gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uSun, light.sun); gl.uniform3fv(u.uSunCol, light.sunCol); gl.uniform3fv(u.uSkyCol, light.skyCol); gl.uniform3fv(u.uFogCol, fog); gl.uniform2fv(u.uFade, fade); gl.uniform4fv(u.uAir, air); gl.uniform1f(u.uNight, light.night ?? 0); gl.uniform3fv(u.uZenith, light.zenith ?? [0.62, 0.78, 0.94]); gl.uniform3fv(u.uHorizon, light.horizon ?? [0.95, 0.96, 0.96]);
    const hp = new Float32Array(16), hd = new Float32Array(16), pp = new Float32Array(24); (lamps.heads ?? []).slice(0, 4).forEach((l, i) => { hp.set([...l.p, l.k], i * 4); hd.set([...l.d, 0], i * 4); }); (lamps.posts ?? []).slice(0, 6).forEach((p, i) => pp.set([...p, light.night ?? 0], i * 4));
    gl.uniform4fv(u.uHeadP, hp); gl.uniform4fv(u.uHeadD, hd); gl.uniform4fv(u.uPost, pp);
    const solidDraw = (it) => { gl.uniformMatrix4fv(u.uM, false, it.m ?? ONE); const on = it.on ?? {}, nt = light.night ?? 0; gl.uniform1fv(u.uOn, new Float32Array([0, on.head ?? nt, on.tail ?? nt * 0.8, on.left ?? 0, on.right ?? 0, on.window ?? nt, on.street ?? nt])); gl.uniform3fv(u.uTint, it.tint ?? WHITE); gl.uniform1f(u.uGlow, it.glow ?? 0); gl.uniform1f(u.uDim, it.dim ?? 0); gl.uniform1f(u.uGround, it.ground ? 1 : 0); gl.bindVertexArray(it.g.vao); gl.drawArrays(gl.TRIANGLES, 0, it.g.n); };
    const ground = list.filter((it) => it.ground), rest = list.filter((it) => !it.ground && !it.hide); ground.forEach(solidDraw);
    // The marks lie on the ground, under everything that stands on it.
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(marks.p); gl.uniformMatrix4fv(marks.u.uVP, false, vp); gl.uniform2fv(marks.u.uFade, fade); gl.uniform4fv(marks.u.uAir, air);
    for (const f1 of flat) { if (!(f1.col[3] > 0.002)) continue; gl.uniformMatrix4fv(marks.u.uM, false, f1.m ?? ONE); gl.uniform4fv(marks.u.uCol, f1.col); gl.uniform1f(marks.u.uKind, f1.kind); gl.uniform1f(marks.u.uFrom, f1.from ?? 0); gl.uniform1f(marks.u.uTo, f1.to ?? 1); gl.bindVertexArray(f1.g.vao); gl.drawArrays(gl.TRIANGLES, 0, f1.g.n); }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.useProgram(main.p); rest.forEach(solidDraw);
    // The halo round a lamp that is lit.
    if (lamps.glows?.length) { const z = V.unit(V.sub(cam.at, cam.eye)), x = V.unit(V.cross(z, [0, 0, 1])), y = V.cross(x, z); gl.enable(gl.BLEND); gl.depthMask(false); gl.useProgram(marks.p); gl.uniformMatrix4fv(marks.u.uVP, false, vp); for (const q of lamps.glows) { const c = V.sub(q.p, V.mul(z, 0.08)); gl.uniformMatrix4fv(marks.u.uM, false, new Float32Array([x[0] * q.r, x[1] * q.r, x[2] * q.r, 0, y[0] * q.r, y[1] * q.r, y[2] * q.r, 0, -z[0], -z[1], -z[2], 0, c[0], c[1], c[2], 1])); gl.uniform4fv(marks.u.uCol, q.col); gl.uniform1f(marks.u.uKind, 3); gl.bindVertexArray(lamps.quad.vao); gl.drawArrays(gl.TRIANGLES, 0, lamps.quad.n); } gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null);
    return vp;
  }
  return { gl, upload, drop, draw, triangles: () => triangles };
}
const ONE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
/** A flat quad in the plane, with its corners from -1 to 1. */
const quadMark = (z = 0.012) => new Float32Array([[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([x, y]) => [x, y, z, x, y]));
/** A band along a line on the ground, whose first coordinate counts the length from its start. */
function bandMark(pts, w, z = 0.014) {
  const out = [], n = pts.length, nor = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); let s = 0;
  for (let i = 0; i + 1 < n; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), v = (p, q, side, t) => [p[0] + q[0] * w * side, p[1] + q[1] * w * side, z, t, side], A = v(a, nor[i], -1, s), B = v(b, nor[i + 1], -1, s + l), C = v(b, nor[i + 1], 1, s + l), D = v(a, nor[i], 1, s); out.push(...A, ...B, ...C, ...A, ...C, ...D); s += l; }
  return { a: new Float32Array(out), len: s };
}
/** A slice of a disc: its corners hold their place from the middle. */
function sliceMark(r, a0, a1, z = 0.013) { const out = [], n = 40; for (let i = 0; i < n; i++) { const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n; out.push(0, 0, z, 0, 0, Math.cos(p) * r, Math.sin(p) * r, z, Math.cos(p), Math.sin(p), Math.cos(q) * r, Math.sin(q) * r, z, Math.cos(q), Math.sin(q)); } return new Float32Array(out); }
const arrowHead = (len, w, z = 0.016) => new Float32Array([len, 0, z, 0.5, 0, 0, w, z, 0.5, 0.6, 0, -w, z, 0.5, -0.6]);
