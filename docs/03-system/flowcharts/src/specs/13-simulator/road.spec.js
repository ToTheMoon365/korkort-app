// How the learner writes where to drive, and meets the places on the way before driving there.
// As the PO approved the flow in D-210 (WP-102 #253, WP-174 #359).
const MX = 440, MW = 480, MC = MX + MW / 2; // the main way
const RX = 1086, RW = 430; // what the learner gets instead, and the map data
const LX = 60, LW = 276; // the rules around it
window.SPEC = {
  id: 'simulator-road',
  name: 'Drive your own road',
  title: 'Drive your own road',
  subtitle: 'How the learner writes where to drive, as in a GPS, and meets the places on the way in the simulator before driving there. The PO approved the flow on 2026-12-25 (D-210, WP-174 #359). It is built after the test on one real drive (WP-114 #265).',
  nodes: [
    { id: 'want', kind: 'start', cx: MC, y: 0, w: 440, title: '"På lördag ska vi övningsköra till Mölndal"' },
    { id: 'write', kind: 'screen', x: MX, below: 'want', gap: 56, w: MW, title: 'S34 "Kör din väg"', items: ['The learner writes from where and to where, as in a GPS', 'Roads to choose without writing: known roundabouts, and the roads near a place of the driving test', '"Min plats" asks for the location only when the learner taps it'] },
    { id: 'dArea', kind: 'decision', cx: MC, below: 'write', gap: 60, w: 340, h: 136, html: 'Do we have the map<br>of the whole way?' },
    { id: 'find', kind: 'step', x: MX, below: 'dArea', gap: 72, w: MW, title: 'The way, and what there is to learn on it', items: ['Roundabouts, crossings without signs, changes of lane, slip roads, schools, crossings for people who walk, new speed limits and parking', 'Five to eight places are chosen: first the rules that the learner has missed, then what the learner has not met'] },
    { id: 'build', kind: 'step', x: MX, below: 'find', gap: 56, w: MW, title: 'Each place is built from the map', items: ['The lanes, bends, islands, crossings, signs and speed limits, and the houses, trees and bus stops around', 'The light of the time and the weather of the day, or snow and darkness when the learner wants to try them'] },
    { id: 'dHold', kind: 'decision', cx: MC, below: 'build', gap: 60, w: 340, h: 136, html: 'Does the rule engine<br>come through the place?' },
    { id: 'map', kind: 'screen', x: MX, below: 'dHold', gap: 72, w: MW, title: 'S52 The way on a map', items: ['The places as dots along the way: "6 platser på vägen"', '"Skylten på plats gäller alltid före kartan."'] },
    { id: 'drive', kind: 'connector', cx: MC, below: 'map', gap: 56, w: 480, title: 'The learner drives the places, from above or from the seat (S36)', link: 'flowchart.drawio.svg' },
    { id: 'end', kind: 'screen', x: MX, below: 'drive', gap: 56, w: MW, title: 'S44 The way again, with how it went', items: ['Each dot says whether the place went right', 'A missed place can be driven again, in other weather too'] },
    { id: 'done', kind: 'ok', x: MX, below: 'end', gap: 56, w: MW, title: 'The learner has met the road before driving it', text: ['A missed rule comes back in practice, as from any other situation (SYS-190).'] },

    { id: 'away', kind: 'state', x: RX, alignMid: 'dArea', w: RW, title: '"Där har vi inte vägarna än"', items: ['The learner gets the nearest places that we have', 'The pilot starts with the area of Gothenburg'] },
    { id: 'skip', kind: 'state', x: RX, alignMid: 'dHold', w: RW, title: 'The place is left out', items: ['The map lacks something that the rules need, or two road users would touch', 'The next best place on the way takes its spot, and the fault goes on a list for us'] },
    { id: 'data', kind: 'note', x: RX, alignTop: 'build', dy: -30, w: RW, title: 'What the map gives', text: ['Trafikverket\'s road database NVDB is free to use (CC0): speed limits, junctions, crossings, stop and give-way, widths and roundabouts. OpenStreetMap has the exact shape, lanes, islands, trees and houses, and wants a credit line (ODbL). SMHI\'s weather is open too (CC BY 4.0).', 'OpenStreetMap already holds 185 whole roundabouts in the area of Gothenburg. The playable page has one of them, at Danska vägen.'] },

    { id: 'before', kind: 'note', x: LX, alignTop: 'write', dy: 0, w: LW - 20, title: 'Before the drive, never during', text: ['A driver may not hold a phone (trafikförordningen 4 kap. 10 e §), so the road is driven here first and the car afterwards (D-147).'] },
    { id: 'private', kind: 'note', x: LX, alignTop: 'find', dy: 0, w: LW - 20, title: 'The addresses are forgotten', text: ['They are used to find the way and are not stored. What stays is the places, as numbers in the map, with how each one went.'] },
    { id: 'noAi', kind: 'note', x: LX, alignTop: 'dHold', dy: 0, w: LW - 20, title: 'No AI here', text: ['The place comes from the map and the right order from the rules, so a way costs no AI call.'] },
    { id: 'cost', kind: 'note', x: LX, alignTop: 'map', dy: 0, w: LW - 20, title: 'What it may cost', text: ['The map data costs nothing. Finding the way between two addresses needs a server of ours or a paid service, and that cost needs the PO\'s approval (D-039). The spike in WP-114 (#265) tries it first, on one real drive.'] },
  ],
  edges: [
    { from: 'want', fs: 'b', to: 'write', ts: 't' },
    { from: 'write', fs: 'b', to: 'dArea', ts: 't' },
    { from: 'dArea', fs: 'r', to: 'away', ts: 'l', level: true, style: 'problem', label: { text: 'No' } },
    { from: 'dArea', fs: 'b', to: 'find', ts: 't', label: { text: 'Yes' } },
    { from: 'find', fs: 'b', to: 'build', ts: 't' },
    { from: 'build', fs: 'b', to: 'dHold', ts: 't' },
    { from: 'dHold', fs: 'r', to: 'skip', ts: 'l', level: true, style: 'problem', label: { text: 'No' } },
    { from: 'dHold', fs: 'b', to: 'map', ts: 't', label: { text: 'Yes' } },
    { from: 'map', fs: 'b', to: 'drive', ts: 't', label: { text: 'Kör', kind: 'button' } },
    { from: 'drive', fs: 'b', to: 'end', ts: 't' },
    { from: 'end', fs: 'b', to: 'done', ts: 't' },
  ],
};
