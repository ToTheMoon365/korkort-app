// How a traffic situation is written, checked, varied, released, judged and drawn, and where AI takes part.
// A proposal in WP-102 (#253), before the design and the code (D-142).
const MX = 440, MW = 480, MC = MX + MW / 2; // the main way
const RX = 1086, RW = 430; // the rules, a refusal and what the engine knows
const LX = 60, LW = 276; // where AI takes part, and what it costs
window.SPEC = {
  id: 'simulator-engine',
  name: 'Simulator engine',
  title: 'The engine of the simulator',
  subtitle: 'How a traffic situation is written, checked against the traffic rules, varied, brought to the phone, judged and drawn, and where AI takes part. A proposal in WP-102 (#253) that waits for the PO. None of it is built yet.',
  nodes: [
    { id: 'rule', kind: 'start', cx: MC, y: 0, w: 440, title: 'A rule that has to be seen, such as the right-hand rule' },
    { id: 'write', kind: 'step', x: MX, below: 'rule', gap: 60, w: MW, title: 'The situation is written as data, not as a film', items: ['The place with its roads, signs, signals and markings, the light and the weather', 'The road users: what they are, where they come from and where they go', 'The question, the moment it belongs to, and the provisions behind it', 'AI agents write it from the law, a second agent verifies it, and the PO approves samples, as for the questions (D-037)'] },
    { id: 'dRule', kind: 'decision', cx: MC, below: 'write', gap: 64, w: 320, h: 132, html: 'Does the rule engine<br>give the same answer?' },
    { id: 'variants', kind: 'step', x: MX, below: 'dRule', gap: 72, w: MW, title: 'The engine makes the variants', text: ['Mirrored, with other road users, and in other light and weather. Each variant goes through the same check, so that no picture teaches a wrong order (SYS-187, SYS-188, RISK-013).'] },
    { id: 'release', kind: 'step', x: MX, below: 'variants', gap: 56, w: MW, title: 'A content release', text: ['Signed, and brought to the phone as the questions are. A situation is data and no film, so it works offline and in all four languages, and changes without a new version of the app.'] },
    { id: 'choice', kind: 'connector', cx: MC, below: 'release', gap: 56, w: 440, title: 'The learner acts in S36', link: 'flowchart.drawio.svg' },
    { id: 'judge', kind: 'step', x: MX, below: 'choice', gap: 56, w: MW, title: 'The rule engine judges the choice', text: ['On the phone, at once. In an order, the mistake is the first road user who drives before someone that it has to yield to. When the rules let two drive at the same time, every such order is right.'] },
    { id: 'move', kind: 'step', x: MX, below: 'judge', gap: 56, w: MW, title: 'The motion engine plays it', text: ['It works out where everyone is at every moment, with the size of each road user, and stops just before two of them would touch (SYS-184, SYS-185). The same choice always plays in the same way, so tests can check it.'] },
    { id: 'draw', kind: 'step', x: MX, below: 'move', gap: 56, w: MW, title: 'The phone draws the scene', text: ['In 3D, from shapes that the app builds from code: the vehicles of the welcome tour, houses, trees, signs, sun and dusk. There is no film to download, and one scene gives both the view from above and the driver\'s seat.'] },
    { id: 'words', kind: 'step', x: MX, below: 'draw', gap: 56, w: MW, title: 'The reason becomes the explanation', text: ['Each answer of the rule engine carries its reason and its provision. The app has the words for it in the learner\'s language: "Taxin kommer från höger. Då väntar du." (SYS-186).'] },
    { id: 'result', kind: 'ok', x: MX, below: 'words', gap: 56, w: MW, title: 'The learner knows the rule in a new picture', text: ['The first answer counts in the mastery of the moment (SYS-190). A missed rule comes back as a variant.'] },

    { id: 'refuse', kind: 'state', x: RX, alignMid: 'dRule', w: RW, title: 'The content build refuses it', items: ['The written answer differs from the rules', 'The rules give no answer, as when four cars meet at the same time without signs', 'Two road users would touch although the order is right'] },
    { id: 'knows', kind: 'note', x: RX, alignTop: 'write', dy: -20, w: RW, title: 'What the rule engine knows', text: ['Who yields to whom, and why: the right-hand rule, give way and stop, the main road, the roundabout, exits and cycle paths, turning, buses, trams and emergency vehicles, and the crossings for those who walk and cycle.', 'Each rule cites its provision in trafikförordningen. The first situation needs only the right-hand rule, and each new situation adds the rule that it needs.'] },
    { id: 'nSame', kind: 'note', x: RX, alignTop: 'judge', dy: 0, w: RW, title: 'One engine, three places', text: ['The content build, the phone and the tests use the same code (packages/core), so what was checked is what the learner meets.'] },
    { id: 'nSpeed', kind: 'note', x: RX, alignTop: 'draw', dy: 0, w: RW, title: 'Measured before it is built', text: ['The drawing is tried on real phones first: 95 % of the pictures within 17 ms on the reference phone (SYS-195). When a phone cannot do it, the flat view from above is the way back.'] },

    { id: 'aiWrite', kind: 'note', x: LX, alignTop: 'write', dy: 10, w: LW - 20, title: 'AI takes part here: writing', text: ['Before the release, in the project\'s own tools, as for the questions. The rule engine has the last word.'] },
    { id: 'aiNo', kind: 'note', x: LX, alignTop: 'judge', dy: 0, w: LW - 20, title: 'No AI here', text: ['A language model can be wrong about who drives first, costs something every time and needs a connection. The rules are the same every time, so code gives the right answer at once, offline and for free (D-144).'] },
    { id: 'aiCoach', kind: 'note', x: LX, below: 'aiNo', gap: 26, w: LW - 20, title: 'AI takes part here: the coach', text: ['Only when the learner asks. The coach gets the situation as text, with the reason of the rule engine, within the daily limit and the monthly cap (D-042, SYS-037).'] },
    { id: 'cost', kind: 'note', x: LX, alignTop: 'words', dy: 0, w: LW - 20, title: 'What it costs', text: ['0 kr for each situation played, no licence and no new service (D-039, D-144).'] },
  ],
  edges: [
    { from: 'rule', fs: 'b', to: 'write', ts: 't' },
    { from: 'write', fs: 'b', to: 'dRule', ts: 't' },
    { from: 'dRule', fs: 'r', to: 'refuse', ts: 'l', level: true, style: 'problem', label: { text: 'No' } },
    { from: 'refuse', fs: 't', to: 'write', ts: 'r', ta: 0.86, label: { text: 'Written again', seg: 1, t: 0.5 } },
    { from: 'dRule', fs: 'b', to: 'variants', ts: 't', label: { text: 'Yes' } },
    { from: 'variants', fs: 'b', to: 'release', ts: 't' },
    { from: 'release', fs: 'b', to: 'choice', ts: 't' },
    { from: 'choice', fs: 'b', to: 'judge', ts: 't', label: { text: 'Kör', kind: 'button' } },
    { from: 'judge', fs: 'b', to: 'move', ts: 't' },
    { from: 'move', fs: 'b', to: 'draw', ts: 't' },
    { from: 'draw', fs: 'b', to: 'words', ts: 't' },
    { from: 'words', fs: 'b', to: 'result', ts: 't' },
  ],
};
