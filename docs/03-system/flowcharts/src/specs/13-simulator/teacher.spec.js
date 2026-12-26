// How the learner drives with a teacher in the seat beside: what it asks, sees and says (D-212, WP-102 #253).
// The playable page has it (docs/06-ux/mockups/src/simulator/page/teacher.js), and the PO approved it with the design of S36 (D-213).
const LX = 60, LW = 276; // the sound, the learner who does not see the picture, and the line
const MX = 440, MW = 480, MC = MX + MW / 2; // the main way
const RX = 1086, RW = 430; // what the teacher says
window.SPEC = {
  id: 'simulator-teacher',
  name: 'The teacher beside the learner',
  title: 'The learner drives with a teacher',
  subtitle: 'What the app asks, sees and says while the learner drives in the simulator, as the PO asked for on 2026-12-26 (D-212, WP-102 #253). It can be tried in the playable page. The PO approved its design with S36 the same day (D-213), and it is not built in the app yet.',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 480, title: '"Vad gör du?" in the simulator, or "Prova själv" after a scene that explains', link: 'flowchart.drawio.svg' },
    { id: 'ask', kind: 'screen', x: MX, below: 'in', gap: 56, w: MW, title: 'S36 The teacher asks: "Ta tredje avfarten"', items: ['Any exit that the rules allow, and another one the next time. "Vänd i rondellen" is one of them', 'The words are heard and written, with the way as a small drawing beside them', 'The traffic stands still until the learner drives off, so nobody has to hurry'], ux: 'approved', ids: 'SYS-263, SYS-271, SYS-273' },
    { id: 'drive', kind: 'screen', x: MX, below: 'ask', gap: 56, w: MW, title: 'S36 The learner drives', items: ['The pedal under one thumb: hold it to drive, and let go to brake', 'The two turn signals under the other. The car follows them: to the lane beside when it is free, or out at the next exit. Without a signal it goes on round', 'A blue line on the road shows where the car goes now, and bends when the learner signals'], ux: 'approved', ids: 'SYS-262, SYS-265' },
    { id: 'sees', kind: 'step', x: MX, below: 'drive', gap: 56, w: MW, title: 'The teacher sees five things (3 kap.)', items: ['Väjning: who is in the ring, and who walks over (22 §, 61 §)', 'Körfält: the lane for the exit, and who is beside (25 §, 43 §)', 'Blinkers: in time before the exit (65 §)', 'Flyt: nobody has to wait for the learner without a reason (16 §)', 'Avfart: the exit that was asked for. Another one is the wrong way and no fault'] },
    { id: 'dMiss', kind: 'decision', cx: MC, below: 'sees', gap: 64, w: 340, h: 130, html: 'Is something about<br>to be missed?' },
    { id: 'dHinder', kind: 'decision', cx: MC, below: 'dMiss', gap: 84, w: 340, h: 130, html: 'Does somebody have to<br>brake for the learner?' },
    { id: 'dOut', kind: 'decision', cx: MC, below: 'dHinder', gap: 84, w: 340, h: 130, html: 'Out by the exit<br>that was asked for?' },
    { id: 'result', kind: 'screen', x: MX, below: 'dOut', gap: 76, w: MW, title: 'S36 What the teacher saw', items: ['"Bra kört", "Bra, med lite hjälp" or "Inte riktigt"', 'What was not so good comes first, in one sentence with its provision and a button that plays the moment', 'What went well stands together in one line'], ux: 'approved', ids: 'SYS-186, SYS-266' },
    { id: 'help', kind: 'step', x: MX, below: 'result', gap: 56, w: MW, title: 'How much the teacher says the next time', text: ['Everything before it comes, then only what the learner forgets, and at last only "Sväng vänster". Less after a drive without remarks, and more after a fault. What was missed comes again with another traffic (SYS-259, SYS-269).'] },
    { id: 'end', kind: 'start', cx: MC, below: 'help', gap: 56, w: 420, title: 'The next situation, or once more' },

    { id: 'full', kind: 'state', x: RX, alignTop: 'drive', dy: 0, w: RW, title: 'The lane beside is not free', items: ['The car waits with its signal on: "Vänta, den bruna bilen är bredvid"', 'Too near the line, the teacher asks for another exit: "Det är fullt, ta andra avfarten". That is no fault', 'Who never changed lanes hears "För sent att byta, ta andra avfarten"'], ids: 'SYS-264, SYS-265' },
    { id: 'word', kind: 'screen', x: RX, alignMid: 'dMiss', w: RW, title: 'S36 A word in time', items: ['"Byt till vänster körfält", "Nästa är din, blinka höger", "Väj för den bruna bilen"', 'The control that the words are about has a ring round it', 'Who stands still in the ring hears "Kör vidare, du stoppar trafiken". Those behind stop, and one uses the horn'], ux: 'approved', ids: 'SYS-267, SYS-268' },
    { id: 'told', kind: 'screen', x: RX, alignMid: 'dHinder', w: RW, title: 'S36 The teacher says it at once', items: ['"Den bruna bilen fick bromsa", with a mark on that car', 'When it is about to end in a crash, the teacher brakes: "Stopp!". The drive ends there, and nobody is hit'], ux: 'approved', ids: 'SYS-185, SYS-266' },
    { id: 'lap', kind: 'state', x: RX, alignMid: 'dOut', w: RW, title: 'Another lap, or another way', items: ['"Du missade avfarten, ta ett varv till", as every driver may', 'Another exit ends the drive: "Det är fel väg, men inget trafikfel"'] },
    { id: 'again', kind: 'screen', x: RX, alignMid: 'result', w: RW, title: 'S36 The moment again', text: ['Slowly and from above, with a mark on the one that the remark is about.'], ux: 'approved', ids: 'SYS-270' },

    { id: 'nVoice', kind: 'note', x: LX, alignTop: 'ask', dy: 6, w: LW - 20, title: 'The voice', text: ['It is the phone\'s own and costs nothing. One button turns the voice, the horn and the tick of the signal off.'] },
    { id: 'nLine', kind: 'note', x: LX, alignTop: 'sees', dy: -20, w: LW - 20, title: 'Not strict at the line', text: ['The nose may be a little over the give-way line. It is a fault only when somebody has to brake, stop or wait, as the rule says (3 kap. 5 §).'] },
    { id: 'nReader', kind: 'note', x: LX, below: 'nLine', gap: 26, w: LW - 20, title: 'Without driving', text: ['A learner who uses a screen reader, or has asked for less motion, chooses from a list what the driver should do (SYS-182, SYS-193, SYS-194).'] },
    { id: 'nTest', kind: 'note', x: LX, below: 'nReader', gap: 26, w: LW - 20, title: 'The teacher is tested', text: ['507 drives run without a picture. Who drives by the book hears no remark, and who makes a mistake hears about that one.'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'ask', ts: 't' },
    { from: 'ask', fs: 'b', to: 'drive', ts: 't', label: { text: 'Håll in för att köra', kind: 'button' } },
    { from: 'drive', fs: 'r', to: 'full', ts: 'l', straight: true, style: 'twoWay' },
    { from: 'drive', fs: 'b', to: 'sees', ts: 't' },
    { from: 'sees', fs: 'b', to: 'dMiss', ts: 't' },
    { from: 'dMiss', fs: 'r', to: 'word', ts: 'l', level: true, style: 'twoWay', label: { text: 'Yes' } },
    { from: 'dMiss', fs: 'b', to: 'dHinder', ts: 't', label: { text: 'No' } },
    { from: 'dHinder', fs: 'r', to: 'told', ts: 'l', level: true, style: 'twoWay', label: { text: 'Yes' } },
    { from: 'dHinder', fs: 'b', to: 'dOut', ts: 't', label: { text: 'No' } },
    { from: 'dOut', fs: 'r', to: 'lap', ts: 'l', level: true, style: 'twoWay', label: { text: 'No' } },
    { from: 'dOut', fs: 'b', to: 'result', ts: 't', label: { text: 'Yes' } },
    { from: 'result', fs: 'r', to: 'again', ts: 'l', level: true, style: 'twoWay', label: { text: 'The play button' } },
    { from: 'result', fs: 'b', to: 'help', ts: 't' },
    { from: 'help', fs: 'b', to: 'end', ts: 't' },
  ],
};
