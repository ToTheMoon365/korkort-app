// Makes a place of the simulator from map data: a roundabout with its roads, crossings and surroundings.
//
//   node tools/place.mjs <answer from Overpass, as JSON> <name of the place> <file to write>
//
// The answer holds the ways and nodes round one roundabout, with `out tags geom`. For Danska vägen:
//
//   [out:json];(way(around:105,57.70814,12.00734)[highway];way(around:105,57.70814,12.00734)[building];
//   node(around:90,57.70814,12.00734);way(around:80,57.70814,12.00734);out tags geom;
//
// The data is © OpenStreetMap contributors, under the Open Database License. A place that is shown to
// anyone has to say so.
import { readFileSync, writeFileSync } from 'node:fs';

const [from, name, to] = process.argv.slice(2);
if (!to) throw new Error('Name the map data, the place and the file to write');
const { elements, osm3s } = JSON.parse(readFileSync(from, 'utf8'));
const ways = elements.filter((e) => e.type === 'way');
const nodes = elements.filter((e) => e.type === 'node' && e.tags);

// Metres from the middle of the roundabout, east and north.
const round = ways.filter((w) => w.tags?.junction === 'roundabout');
if (round.length !== 1)
  throw new Error(`${round.length} roundabouts in the data, and one is needed`);
const [ring] = round;
const mean = (list) => list.reduce((sum, x) => sum + x, 0) / list.length;
let zero = {
  lat: mean(ring.geometry.slice(1).map((p) => p.lat)),
  lon: mean(ring.geometry.slice(1).map((p) => p.lon)),
};
const metres = ({ lat, lon }) => [
  (lon - zero.lon) * 111320 * Math.cos((zero.lat * Math.PI) / 180),
  (lat - zero.lat) * 111195,
];
/** The circle that lies closest to the points. */
const circle = (points) => {
  let x = 0,
    y = 0;
  for (let i = 0; i < 200; i++) {
    const r = mean(points.map((p) => Math.hypot(p[0] - x, p[1] - y)));
    x = mean(points.map((p) => p[0] - ((p[0] - x) / Math.hypot(p[0] - x, p[1] - y)) * r));
    y = mean(points.map((p) => p[1] - ((p[1] - y) / Math.hypot(p[0] - x, p[1] - y)) * r));
  }
  return { x, y, r: mean(points.map((p) => Math.hypot(p[0] - x, p[1] - y))) };
};
const fit = circle(ring.geometry.slice(1).map(metres));
const at = (p) => {
  const [x, y] = metres(p);
  return [x - fit.x, y - fit.y];
};
const far = ([x, y]) => Math.hypot(x, y);
const tenth = (p) => p.map((x) => Math.round(x * 10) / 10);
const same = (p) => `${p.lat},${p.lon}`;

// The roads that lead to the ring, each followed outwards as straight on as it goes.
const ROADS = /^(trunk|primary|secondary|tertiary|unclassified|residential|living_street)$/;
const roads = ways.filter((w) => ROADS.test(w.tags?.highway) && w !== ring);
const onRing = new Set(ring.geometry.map(same));
const LABELS = ['E', 'N', 'W', 'S'];
const arms = [];
for (const first of roads) {
  const ends = [first.geometry, [...first.geometry].reverse()].filter((g) =>
    onRing.has(same(g[0])),
  );
  for (const start of ends) {
    let line = [...start],
      parts = [first];
    while (far(at(line.at(-1))) < 85) {
      const end = same(line.at(-1));
      const [ax, ay] = at(line.at(-2)),
        [bx, by] = at(line.at(-1));
      const on = roads
        .filter((w) => !parts.includes(w))
        .flatMap((w) => [w.geometry, [...w.geometry].reverse()].map((g) => ({ w, g })))
        .filter(({ g }) => same(g[0]) === end)
        .map(({ w, g }) => {
          const [cx, cy] = at(g[1]);
          const turn = Math.atan2(cy - by, cx - bx) - Math.atan2(by - ay, bx - ax);
          return { w, g, turn: Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) };
        })
        .sort((p, q) => p.turn - q.turn)[0];
      if (!on) break;
      parts.push(on.w);
      line.push(...on.g.slice(1));
    }
    if (parts.some((w) => w.tags.oneway === 'yes'))
      throw new Error(
        `${first.tags.name} has a road of its own for each way, which this tool cannot join yet`,
      );
    const points = line.map(at);
    const along = [far(points[0])];
    for (let i = 1; i < points.length; i++)
      along.push(
        along[i - 1] + far([points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]]),
      );
    const marks = nodes
      .filter((n) => n.tags.highway === 'crossing' && n.tags.crossing !== 'no')
      .map((n) => ({ n, k: line.findIndex((p) => same(p) === `${n.lat},${n.lon}`) }))
      .filter(({ k }) => k >= 0 && along[k] < 40)
      .sort((p, q) => along[p.k] - along[q.k]);
    const width = parts.map((w) => Number(w.tags.width)).find(Boolean);
    const [bx, by] = points[0];
    arms.push({
      name: LABELS[Math.round(((Math.atan2(by, bx) * 180) / Math.PI + 360) / 90) % 4],
      road: first.tags.name,
      limit: Number(parts[0].tags.maxspeed) || undefined,
      ...(width && { lane: width / 2 }),
      split: marks[0]?.n.tags['crossing:island'] === 'yes' ? 2 : 0,
      ...(marks[0] && { zebra: Math.round(along[marks[0].k] * 10) / 10 }),
      line: points.filter((p, i) => i === 0 || along[i] < 110).map(tenth),
    });
  }
}
if (new Set(arms.map((a) => a.name)).size !== arms.length)
  throw new Error('Two roads on the same side');

// What lies round it.
const near = (reach) => (w) => w.geometry.some((p) => far(at(p)) < reach);
/** The parts of a line that lie near, as the ground is drawn no further out than that. */
const pieces = (points, reach = 90) => {
  const out = [];
  let run = null;
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]];
    if (far(p) > reach && far(q) > reach) run = null;
    else if (run) run.push(tenth(q));
    else out.push((run = [tenth(p), tenth(q)]));
  }
  return out;
};
const WIDTH = { path: 2.6, cycleway: 2.4, footway: 1.9, steps: 2, pedestrian: 4, platform: 2.4 };
const lines = (wanted, width) =>
  ways
    .filter((w) => wanted(w.tags || {}))
    .flatMap((w) =>
      pieces(w.geometry.map(at)).map((line) => ({
        width: Number(w.tags.width) || width(w.tags),
        line,
      })),
    );
const paths = lines(
  (t) => WIDTH[t.highway],
  (t) => WIDTH[t.highway],
);
const yards = lines(
  (t) => t.highway === 'service',
  () => 5,
);
const shape = (w) => w.geometry.slice(1).map(at).map(tenth);
const FLOORS = { apartments: 4, school: 2, church: 3, yes: 2, office: 4, retail: 1 };
const buildings = ways
  .filter((w) => w.tags?.building && w.tags.amenity !== 'shelter')
  .map((w) => ({
    kind: w.tags.building,
    ...(w.tags.name && { name: w.tags.name }),
    floors: Number(w.tags['building:levels']) || FLOORS[w.tags.building] || 1,
    known: Boolean(w.tags['building:levels'] || w.tags.height),
    shape: shape(w),
  }));
const spots = (wanted) =>
  nodes
    .filter(wanted)
    .map(at)
    .filter((p) => far(p) < 88)
    .map(tenth);
const place = {
  name,
  source: `© OpenStreetMap contributors, Open Database License 1.0, as of ${osm3s.timestamp_osm_base.slice(0, 10)}`,
  radius: Math.round(fit.r * 10) / 10,
  arms,
  paths,
  yards,
  platforms: ways
    .filter((w) => w.tags?.highway === 'platform')
    .map((w) => w.geometry.map(at).map(tenth)),
  buildings,
  shelters: ways.filter((w) => w.tags?.amenity === 'shelter').map(shape),
  parking: ways.filter((w) => w.tags?.amenity === 'parking_space').map(shape),
  walls: ways.filter((w) => w.tags?.barrier === 'wall').map((w) => w.geometry.map(at).map(tenth)),
  fences: ways.filter((w) => w.tags?.barrier === 'fence').map((w) => w.geometry.map(at).map(tenth)),
  trees: spots((n) => n.tags.natural === 'tree'),
  lamps: spots((n) => n.tags.highway === 'street_lamp'),
};
const NAME = name
  .normalize('NFD')
  .replace(/[^\w ]/g, '')
  .toUpperCase()
  .replaceAll(' ', '_');
writeFileSync(
  to,
  `// ${name}, made from map data by tools/place.mjs. Do not change it by hand.\n// ${place.source}: https://www.openstreetmap.org/copyright\nexport const ${NAME} = ${JSON.stringify(place)};\n`,
);
console.log(
  `${name}: a ring of ${place.radius} m, ${arms.map((a) => `${a.name} ${a.road}${a.zebra ? `, crossing at ${a.zebra} m` : ''}${a.split ? ' with an island' : ''}`).join('; ')}`,
);
console.log(
  `${paths.length} paths, ${yards.length} yards, ${buildings.length} buildings (${buildings.filter((b) => b.known).length} with a known height), ${place.shelters.length} bus shelters, ${place.parking.length} parking spaces, ${place.trees.length} trees, ${place.lamps.length} lamps`,
);
