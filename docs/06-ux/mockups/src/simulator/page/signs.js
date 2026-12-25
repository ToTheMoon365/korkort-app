import * as THREE from 'three';
const cache = new Map(),
  pole = new THREE.MeshStandardMaterial({ color: '#8d9398', metalness: 0.65, roughness: 0.42 }),
  back = new THREE.MeshStandardMaterial({
    color: '#8b9095',
    metalness: 0.35,
    roughness: 0.6,
    alphaTest: 0.5,
  });
/** The official picture of a sign as a texture, with its own proportions. */
export async function picture(name, px = 512) {
  if (cache.has(name)) return cache.get(name);
  const made = (async () => {
    const text = await (await fetch(new URL(`../signs/sign-${name}.svg`, import.meta.url))).text(),
      box = text
        .match(/viewBox="([^"]+)"/)?.[1]
        .split(/[\s,]+/)
        .map(Number),
      w = box ? box[2] : Number(text.match(/width="([\d.]+)/)[1]),
      h = box ? box[3] : Number(text.match(/height="([\d.]+)/)[1]),
      img = new Image(),
      k = px / Math.max(w, h);
    img.width = w * k;
    img.height = h * k;
    img.src = URL.createObjectURL(
      new Blob([text.replace('<svg ', `<svg width="${w * k}" height="${h * k}" `)], {
        type: 'image/svg+xml',
      }),
    );
    await img.decode();
    const c = document.createElement('canvas');
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { t, ratio: w / h };
  })();
  cache.set(name, made);
  return made;
}
const plates = new Map();
/** Signs on a pole, from the top down: [name, width in metres]. The front faces -x of the group. */
export async function signPost(list, { low = 2.1, gap = 0.05 } = {}) {
  const g = new THREE.Group();
  let z = low;
  for (const [name, w, turned] of [...list].reverse()) {
    const { t, ratio } = await picture(name),
      h = w / ratio;
    if (!plates.has(name))
      plates.set(name, [
        new THREE.MeshStandardMaterial({
          map: t,
          alphaTest: 0.5,
          roughness: 0.38,
          emissive: '#ffffff',
          emissiveMap: t,
          emissiveIntensity: 0.05,
          side: THREE.DoubleSide,
        }),
        (() => {
          const m = back.clone();
          m.alphaMap = null;
          m.map = null;
          m.onBeforeCompile = (s) => {
            s.uniforms.shape = { value: t };
            s.vertexShader = s.vertexShader
              .replace('#include <common>', '#include <common>\nvarying vec2 vQ;')
              .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = uv;');
            s.fragmentShader = s.fragmentShader
              .replace(
                '#include <common>',
                '#include <common>\nvarying vec2 vQ; uniform sampler2D shape;',
              )
              .replace(
                '#include <map_fragment>',
                'diffuseColor.a = texture2D(shape, vec2(1.0 - vQ.x, vQ.y)).a;',
              );
          };
          return m;
        })(),
      ]);
    const [front, rear] = plates.get(name),
      q = new THREE.PlaneGeometry(w, h);
    for (const [mat, s] of [
      [front, -1],
      [rear, 1],
    ]) {
      const p = new THREE.Mesh(q, mat);
      p.rotation.set(Math.PI / 2, (s * Math.PI) / 2, 0, 'YXZ');
      p.rotation.set(0, 0, 0);
      p.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(
          new THREE.Vector3(0, s, 0),
          new THREE.Vector3(0, 0, 1),
          new THREE.Vector3(s, 0, 0),
        ),
      );
      p.position.set(-0.045 + s * 0.006, 0, z + h / 2);
      p.castShadow = s > 0;
      p.receiveShadow = true;
      if (turned) p.scale.x = -1;
      g.add(p);
    }
    z += h + gap;
  }
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, z - 0.02, 10), pole);
  c.rotation.x = Math.PI / 2;
  c.position.z = (z - 0.02) / 2;
  c.castShadow = true;
  g.add(c);
  return g;
}
/** How bright the signs are when head lamps reach them at night. */
export const reflect = (k) =>
  plates.forEach(([f]) => {
    f.emissiveIntensity = 0.05 + 0.5 * k;
  });
/** The sign of a bus, in lamps. */
export function busBoard(text) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#0a0b0c';
  x.fillRect(0, 0, 1024, 128);
  x.fillStyle = '#ffb02e';
  x.font = '700 92px Arial, sans-serif';
  x.textBaseline = 'middle';
  x.fillText(text, 40, 68);
  x.globalCompositeOperation = 'destination-out';
  x.fillStyle = 'rgba(0,0,0,.45)';
  for (let i = 0; i < 1024; i += 8) x.fillRect(i, 0, 2, 128);
  for (let j = 0; j < 128; j += 8) x.fillRect(0, j, 1024, 2);
  x.globalCompositeOperation = 'destination-over';
  x.fillStyle = '#0a0b0c';
  x.fillRect(0, 0, 1024, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({
    color: '#0b0c0d',
    emissive: '#ffffff',
    emissiveMap: t,
    emissiveIntensity: 1.1,
    roughness: 0.3,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\nvEmissiveMapUv = vec2(position.y / 1.8 + 0.5, (position.z - 2.61) / 0.22);',
    );
  };
  return m;
}
