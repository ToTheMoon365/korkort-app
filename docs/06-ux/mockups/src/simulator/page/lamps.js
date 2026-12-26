// The lamps of the night: street lamps and head lamps that light every material, for one small loop in the shader.
import * as THREE from 'three';
export const LAMPS = 8,
  BEAMS = 5;
const V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 0)),
  U = { lampAt: { value: V4(LAMPS) }, beamAt: { value: V4(BEAMS) }, beamTo: { value: V4(BEAMS) } },
  on = [new THREE.Vector4()];
U.lampOn = { value: on };
Object.assign(THREE.ShaderLib.physical.uniforms, U);
// Every material gets a copy of the uniforms of its shader. The lamps are shared instead, so that they can change while the scene runs.
const copy = THREE.UniformsUtils.clone;
THREE.UniformsUtils.clone = (from) => {
  const to = copy(from);
  if (from.lampOn) Object.assign(to, U);
  return to;
};
THREE.ShaderChunk.lights_pars_begin =
  `uniform vec4 lampAt[${LAMPS}]; uniform vec4 beamAt[${BEAMS}]; uniform vec4 beamTo[${BEAMS}]; uniform vec4 lampOn[1];
vec3 lampSpot(vec3 p, vec3 n) { vec3 sum = vec3(0.0); for (int i = 0; i < ${LAMPS}; i++) { if (lampAt[i].w <= 0.0) continue; vec3 v = lampAt[i].xyz - p; float d2 = dot(v, v), d = sqrt(d2); vec3 l = v / d; float down = smoothstep(0.12, 0.85, l.z); sum += vec3(1.0, 0.76, 0.47) * lampAt[i].w * max(dot(n, l) * 0.86 + 0.14, 0.0) * down * 105.0 / (11.0 + d2 * (1.0 + d2 * 0.006)); }
for (int i = 0; i < ${BEAMS}; i++) { if (beamAt[i].w <= 0.0) continue; vec3 v = p - beamAt[i].xyz; float d = length(v), a = dot(v, beamTo[i].xyz) / max(d, 0.01), side = 0.10 * smoothstep(0.62, 0.95, a) + 0.90 * smoothstep(0.885, 0.992, a), low = smoothstep(1.35 + d * 0.035, 0.55, p.z); sum += vec3(1.0, 0.95, 0.86) * beamAt[i].w * side * mix(0.12, 1.0, low) * max(dot(n, -v / max(d, 0.01)) * 0.75 + 0.42, 0.0) * 5.2 / (1.0 + d * d * 0.022) * smoothstep(0.2, 2.2, d); } return sum; }
` + THREE.ShaderChunk.lights_pars_begin;
THREE.ShaderChunk.lights_fragment_end += `
if (lampOn[0].x > 0.0) { vec3 wp = cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition, wn = transpose(mat3(viewMatrix)) * normal; reflectedLight.directDiffuse += lampOn[0].x * material.diffuseColor * lampSpot(wp, wn);
vec3 ray = transpose(mat3(viewMatrix)) * reflect(-normalize(vViewPosition), normal); float shine = pow(1.0 - clamp(material.roughness, 0.0, 1.0), 2.0); if (shine > 0.03) { for (int i = 0; i < ${LAMPS}; i++) { if (lampAt[i].w <= 0.0) continue; vec3 l = normalize(lampAt[i].xyz - wp); vec2 e = vec2(dot(l.xy, normalize(ray.xy + 1e-5)), l.z), r = vec2(length(ray.xy), ray.z); float side = length(l.xy - normalize(ray.xy + 1e-5) * e.x); reflectedLight.directSpecular += lampOn[0].x * vec3(1.0, 0.76, 0.47) * lampAt[i].w * shine * 1.6 * exp(-side * side * 260.0) * exp(-pow(e.y - r.y, 2.0) * 26.0) * step(0.0, e.x); } } }`;
/** Sets which lamps and head lamps shine: [x, y, z, power] and [x, y, z, power, angle]. */
export function shine(power, lamps = [], beams = [], near = [0, 0]) {
  on[0].x = power;
  const L = [...lamps].sort(
    (a, b) =>
      Math.hypot(a[0] - near[0], a[1] - near[1]) - Math.hypot(b[0] - near[0], b[1] - near[1]),
  );
  U.lampAt.value.forEach((v, i) =>
    L[i] ? v.set(L[i][0], L[i][1], L[i][2], L[i][3] ?? 1) : v.set(0, 0, 0, 0),
  );
  U.beamAt.value.forEach((v, i) => {
    const b = beams[i];
    if (b) {
      v.set(b[0], b[1], b[2], b[3]);
      U.beamTo.value[i].set(Math.cos(b[4]), Math.sin(b[4]), -0.045, 0).normalize();
    } else v.set(0, 0, 0, 0);
  });
}
