// How the learner asks the simulator, and how a question becomes a scene that follows the rules.
// As the PO approved the flow in D-210 (WP-102 #253, WP-171 #356).
const MX = 440, MW = 480, MC = MX + MW / 2; // the main way
const RX = 1086, RW = 430; // what the learner gets instead
const LX = 60, LW = 276; // where AI takes part, what it costs and why five
window.SPEC = {
  id: 'simulator-ask',
  name: 'Ask the simulator',
  title: 'Ask the simulator',
  subtitle: 'How the learner asks how something works in traffic, and gets a scene of it that follows the rules. The PO approved the flow on 2026-12-25 (D-210, WP-171 #356). None of it is built yet.',
  nodes: [
    { id: 'ask', kind: 'start', cx: MC, y: 0, w: 440, title: '"Hur byter man fält i en dubbel rondell?"' },
    { id: 's34', kind: 'screen', x: MX, below: 'ask', gap: 56, w: MW, title: 'S34 Simulator', items: ['The picture "Fråga simulatorn" opens a sheet with a field, where the learner writes in their own words', 'Questions to tap, chosen from what the learner has missed, and one line that says how many new scenes are left', 'The same field opens from an explanation, a lesson and the coach'] },
    { id: 'dLib', kind: 'decision', cx: MC, below: 's34', gap: 60, w: 340, h: 136, html: 'Does a checked situation<br>on the phone answer it?' },
    { id: 'dMay', kind: 'decision', cx: MC, below: 'dLib', gap: 72, w: 340, h: 136, html: 'Connected, and new<br>scenes left today?' },
    { id: 'write', kind: 'step', x: MX, below: 'dMay', gap: 72, w: MW, title: 'Claude writes a description of the scene', items: ['The question check of the coach comes first: traffic only, and nothing personal', 'The description is data in a fixed form: the place, the light, the weather, the road users and where they go', 'It may use only the places, the road users and the signs that the engine knows', 'It draws nothing, and it never says who drives first'] },
    { id: 'run', kind: 'step', x: MX, below: 'write', gap: 56, w: MW, title: 'The rule engine runs the scene', text: ['From start to end, before anyone sees it. Nobody may touch anybody, everyone comes through, and the right order comes from the rules and not from Claude.'] },
    { id: 'dHold', kind: 'decision', cx: MC, below: 'run', gap: 60, w: 320, h: 124, html: 'Does the scene hold?' },
    { id: 'build', kind: 'screen', x: MX, below: 'dHold', gap: 72, w: MW, title: 'S36 The scene is built in front of the learner', items: ['The learner waits in the sheet, and the scene opens when it holds (D-211). The lines of the road are drawn, and the world rises from them', 'Three ticks say what is ready: the place, the road users, and "Väjningen är kontrollerad"'] },
    { id: 'play', kind: 'connector', cx: MC, below: 'build', gap: 56, w: 440, title: 'The scene explains itself step by step, with one sentence and its provision for each step (S36)', link: 'flowchart.drawio.svg' },
    { id: 'try', kind: 'screen', x: MX, below: 'play', gap: 56, w: MW, title: 'S36 "Nu är det din tur"', items: ['"Prova själv": the learner drives through the same place, holding a button to drive and letting go to brake', 'There is more traffic now, another each time, and always a way on for the learner who waits for it', 'When a rule is broken, the learner hears which one'] },
    { id: 'saved', kind: 'ok', x: MX, below: 'try', gap: 56, w: MW, title: 'The scene stays with the learner', text: ['It is found again under "Dina scener". A scene that many ask for is reviewed and becomes a situation in the library, free for everyone (D-037).'] },

    { id: 'now', kind: 'ok', x: RX, alignMid: 'dLib', w: RW, title: 'It is offered at once', items: ['A tap plays it, offline, and it does not count as one of the five (D-211)', 'The search runs on the phone while the learner writes, on the words and the moments of the situations'] },
    { id: 'none', kind: 'state', x: RX, alignMid: 'dMay', w: RW, title: 'No new scene now', items: ['Offline: "Du behöver internet för en ny scen."', 'Five made today: "Du får fem nya scener i morgon."', 'The nearest checked situations are offered in its place'] },
    { id: 'again', kind: 'state', x: RX, alignMid: 'dHold', w: RW, title: 'Once more, and then an honest no', items: ['Claude gets the fault and writes the description again, once', 'If it still does not hold: "Det kan jag inte visa än." The nearest situation is offered, and the coach answers in words', 'It does not count, and the question goes on the list of places to build'] },

    { id: 'aiHere', kind: 'note', x: LX, alignTop: 'write', dy: 4, w: LW - 20, title: 'AI takes part here', text: ['And only here. The answer is a few lines of data that code can check, and no picture or film that somebody has to trust.'] },
    { id: 'five', kind: 'note', x: LX, alignTop: 'dMay', dy: -30, w: LW - 20, title: 'Why five a day', text: ['The PO named the number and approved it (D-209, D-210). The business owner can change it, as for the coach (SYS-037).'] },
    { id: 'cost', kind: 'note', x: LX, alignTop: 'build', dy: -60, w: LW - 20, title: 'What it costs', text: ['About 1 öre for each new scene, at the prices in ADR-005, and nothing for a situation from the library.', 'If 50 testers ask five times every day, it is about 85 kr a month, inside the cap of 500 kr (SYS-038, D-210). When the cap is reached, the library still answers.'] },
  ],
  edges: [
    { from: 'ask', fs: 'b', to: 's34', ts: 't' },
    { from: 's34', fs: 'b', to: 'dLib', ts: 't' },
    { from: 'dLib', fs: 'r', to: 'now', ts: 'l', level: true, label: { text: 'Yes' } },
    { from: 'dLib', fs: 'b', to: 'dMay', ts: 't', label: { text: 'No' } },
    { from: 'dMay', fs: 'r', to: 'none', ts: 'l', level: true, style: 'problem', label: { text: 'No' } },
    { from: 'dMay', fs: 'b', to: 'write', ts: 't', label: { text: 'Yes' } },
    { from: 'write', fs: 'b', to: 'run', ts: 't' },
    { from: 'run', fs: 'b', to: 'dHold', ts: 't' },
    { from: 'dHold', fs: 'r', to: 'again', ts: 'l', level: true, style: 'problem', label: { text: 'No' } },
    { from: 'again', fs: 't', to: 'write', ts: 'r', ta: 0.7, label: { text: 'Once', seg: 1, t: 0.5 } },
    { from: 'dHold', fs: 'b', to: 'build', ts: 't', label: { text: 'Yes' } },
    { from: 'build', fs: 'b', to: 'play', ts: 't' },
    { from: 'play', fs: 'b', to: 'try', ts: 't' },
    { from: 'try', fs: 'b', to: 'saved', ts: 't' },
  ],
};
