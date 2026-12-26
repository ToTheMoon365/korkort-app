import * as THREE from 'three';
const shared = { seams: { value: null } };
export const useSeams = (t) => {
  shared.seams.value = t;
};
/** Adds the light that reaches each point, which was worked out when the model was built, and on paint the lines of the doors. */
export function shaded(m, { seams = false } = {}) {
  m.onBeforeCompile = (s) => {
    s.uniforms.seamMap = shared.seams;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float open; varying float vOpen; varying vec3 vObj; varying vec3 vObjN;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvOpen = open; vObj = position; vObjN = normal;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vOpen; varying vec3 vObj; varying vec3 vObjN; uniform sampler2D seamMap;
float seamAt(vec2 uv) { return texture2D(seamMap, uv).r * 0.032; }`,
      )
      .replace(
        '#include <aomap_fragment>',
        `
float opened = clamp(vOpen, 0.0, 1.0); reflectedLight.indirectDiffuse *= opened; reflectedLight.directDiffuse *= mix(0.55, 1.0, smoothstep(0.0, 0.5, opened)); reflectedLight.indirectSpecular *= smoothstep(0.05, 0.75, opened);
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect *= smoothstep(0.05, 0.75, opened);
#endif`,
      );
    if (seams)
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
vec3 an = abs(normalize(vObjN)); vec2 uv = an.y > max(an.x, an.z) ? vec2((vObj.x + 2.4) / 4.8, vObj.z / 1.8 * 0.375) : an.z > an.x ? vec2((vObj.x + 2.4) / 4.8, 0.375 + abs(vObj.y) * 0.25) : vObj.x < 0.0 ? vec2(abs(vObj.y), 0.625 + vObj.z / 1.6 * 0.375) : vec2(0.0, 0.62);
float sd = seamAt(uv), fw = max(length(fwidth(vObj)) * 0.6, 0.0008), gap = (1.0 - smoothstep(0.0022, 0.0022 + fw * 1.6, sd)) * clamp(0.0045 / fw, 0.0, 1.0); diffuseColor.rgb *= 1.0 - 0.86 * gap;`,
        )
        .replace(
          '#include <clearcoat_normal_fragment_begin>',
          '#include <clearcoat_normal_fragment_begin>',
        );
  };
  m.customProgramCacheKey = () => (seams ? 'seams' : 'shaded');
  return m;
}
const P = (o) => new THREE.MeshPhysicalMaterial(o),
  S = (o) => new THREE.MeshStandardMaterial(o);
/** The glass of a side mirror, which shows the same picture as the mirror under the roof. */
export const sideMirror = (t) => {
  const m = new THREE.MeshBasicMaterial({ map: t });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\nfloat out_ = abs(position.y), side_ = sign(position.y); vMapUv = vec2(0.5 + side_ * (0.44 - (out_ - 0.90) / 0.22 * 0.36), 0.12 + (position.z - 1.0) / 0.14 * 0.80);',
    );
  };
  return m;
};
export const paint = (colour, { seams = true, metalness = 0.25 } = {}) =>
  shaded(P({ color: colour, metalness, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.03 }), {
    seams,
  });
export const stuff = {
  caster: Object.assign(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), {
    shadowSide: THREE.DoubleSide,
  }),
  plastic: shaded(S({ color: '#1b1e22', roughness: 0.72 })),
  dark: shaded(S({ color: '#0c0e11', roughness: 0.85 })),
  rubber: shaded(S({ color: '#0b0c0e', roughness: 0.6 })),
  gloss: P({ color: '#07090b', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02 }),
  glass: P({
    color: '#0d1417',
    roughness: 0.02,
    metalness: 0,
    transparent: true,
    opacity: 0.48,
    envMapIntensity: 1.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
  lamp: shaded(S({ color: '#4b525a', metalness: 0.85, roughness: 0.28 })),
  beam: P({ color: '#dfe8f2', roughness: 0.05, metalness: 0.1, clearcoat: 1 }),
  glow: S({ color: '#f4f8ff', emissive: '#eaf2ff', emissiveIntensity: 0.5, roughness: 0.4 }),
  lens: P({
    color: '#ffffff',
    roughness: 0.02,
    transparent: true,
    opacity: 0.14,
    envMapIntensity: 1.2,
    depthWrite: false,
  }),
  tail: P({ color: '#8d0f12', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 }),
  tailglow: S({ color: '#d3201f', emissive: '#ff1a14', emissiveIntensity: 0.35, roughness: 0.4 }),
  mirror: S({ color: '#c8d0d8', metalness: 1, roughness: 0.03 }),
  cloth: shaded(S({ color: '#2a2e34', roughness: 0.92 })),
  plate: S({ color: '#f5f5f0', roughness: 0.5 }),
  tyre: S({ color: '#17181a', roughness: 0.9 }),
  alloy: shaded(S({ color: '#b9bfc6', metalness: 0.9, roughness: 0.28 })),
  steel: shaded(S({ color: '#5a5f66', metalness: 0.8, roughness: 0.45 })),
  hub: shaded(S({ color: '#a7adb4', metalness: 0.75, roughness: 0.36 })),
  trim: shaded(S({ color: '#b4babf', metalness: 0.7, roughness: 0.38 })),
  load: shaded(S({ color: '#f0f0ec', roughness: 0.48 })),
  pole: S({ color: '#e8b820', roughness: 0.4 }),
  lining: shaded(S({ color: '#8f948f', roughness: 0.9 })),
  skin: shaded(S({ color: '#d9a382', roughness: 0.6 })),
  hair: shaded(S({ color: '#3a2a1e', roughness: 0.8 })),
  coat: shaded(S({ color: '#46607a', roughness: 0.9 })),
};
/** A car of its own colour from the parts of the model. */
export function vehicle(model, colour, o = {}) {
  const g = new THREE.Group(),
    body = paint(colour, { seams: model.name === 'car', metalness: o.metalness }),
    second = o.second ? paint(o.second, { seams: false, metalness: 0.1 }) : body,
    wheels = model.meta.wheels.map(([x, y, deep]) => {
      const w = new THREE.Group(),
        steer = new THREE.Group();
      steer.position.set(x, y, model.meta.radius);
      if (y < 0) steer.rotation.z = Math.PI;
      steer.add(w);
      g.add(steer);
      w.userData = { deep: !!deep, steer, side: y < 0 ? -1 : 1, front: x > 0 };
      return w;
    });
  for (const p of model.parts) {
    const mat =
      p.material === 'paint'
        ? body
        : p.material === 'second'
          ? second
          : p.material === 'board'
            ? o.board || stuff.gloss
            : (o.stuff && o.stuff[p.material]) || stuff[p.material];
    for (const at of p.wheel
      ? wheels.filter((w) => p.deep === undefined || !!p.deep === w.userData.deep)
      : [g]) {
      const mesh = new THREE.Mesh(p.geometry, mat);
      mesh.userData = { material: p.material, shared: true };
      mesh.castShadow = p.material === 'caster';
      mesh.receiveShadow = true;
      if (/glass|lens/.test(p.material)) mesh.renderOrder = 5;
      at.add(mesh);
    }
  }
  g.userData.wheels = wheels;
  return g;
}
