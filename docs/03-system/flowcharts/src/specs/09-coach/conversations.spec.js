// The coach's conversations: CoachConversationsScreen.tsx and coach/conversations.ts in the learner app; UX S45.
const LX = 60, LW = 300; // the notes
const MX = 440, MW = 480, MC = MX + MW / 2; // the page
const RX = 1060, RW = 470; // what the page shows instead
window.SPEC = {
  id: 'coach-conversations',
  name: 'Coach conversations',
  title: 'The coach\'s conversations (S45)',
  subtitle: 'The learner finds a conversation with the coach again without answering its question first, as the PO asked on 2026-12-22 (D-180, WP-151). Drawn from the learner app (CoachConversationsScreen.tsx and coach/conversations.ts) with the screen IDs of the UX specification. The page takes the tag and the colours of the part that opens it, and so does the coach that it opens.',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 540, title: 'Övning S43, the start of Prov S11 or Vägmärken S18: "AI-coachen"', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'dFrom', kind: 'decision', cx: MC, below: 'in', gap: 56, w: 300, h: 124, html: 'Opened from<br>Vägmärken?' },
    { id: 'signs', kind: 'step', x: RX, alignMid: 'dFrom', w: RW, text: ['The page opens with "Vägmärken" chosen, on the conversations about road signs (SWR-APP-238).'] },
    { id: 's45', kind: 'screen', x: MX, below: 'dFrom', gap: 64, w: MW, title: 'S45 "AI-coachen"', items: ['Under the title: "Läs coachens svar igen utan att fråga på nytt."', '"Sök i frågor och svar" (C45), over the practice question, the learner\'s questions and the coach\'s answers', 'The choices (C46): "Alla", "Vägmärken" when a conversation is about road signs, and each test area with conversations, in the package\'s order', 'The conversations, one for each practice question, the newest first under their day, "I dag", "I går" or "Måndag 21 december": the whole question, and "Du:" with the learner\'s latest question'], ux: 'designed', ids: 'D-180, SWR-APP-235, SWR-APP-236, SWR-APP-237, WP-151' },
    { id: 'noMatch', kind: 'state', x: RX, alignTop: 's45', dy: 130, w: RW, title: '"Inget samtal innehåller ”parkering”."', text: ['A search that no conversation matches.'] },
    { id: 'empty', kind: 'state', x: RX, below: 'noMatch', gap: 18, w: RW, title: '"Inga samtal om vägmärken än"', text: ['Or "Inga samtal med coachen än", for a choice without conversations, with "Fråga coachen om en fråga efter ditt svar i Övning eller Prov, så sparas samtalet här."'] },
    { id: 'toCoach', kind: 'connector', cx: MC, below: 's45', gap: 72, w: 480, title: 'Coach (S17), with all the questions and answers', link: 'flowchart.drawio.svg' },

    { id: 'nWays', kind: 'note', x: LX, alignMid: 'dFrom', w: LW, text: ['Övning always shows "AI-coachen", grey without conversations. Prov and Vägmärken show it only when it has conversations to open (SWR-APP-239).'] },
    { id: 'nRule', kind: 'note', x: LX, alignTop: 's45', dy: 6, w: LW, text: ['A question is about road signs when its picture or an option\'s picture is a road sign of the package, or when it cites a provision, by its name, number and section, that a road sign cites (D-180).'] },
    { id: 'nPhone', kind: 'note', x: LX, below: 'nRule', gap: 26, w: LW, text: ['The conversations stay on the phone (PD-031), and the search runs there, without regard to capitals.'] },
  ],
  groups: [
    { id: 'gStates', label: 'S45 shows instead of the conversations', x: RX - 20, x2: RX + RW + 20, top: (N) => N.noMatch.y - 44, bottom: (N) => N.empty.y + N.empty.h + 20 },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'dFrom', ts: 't' },
    { from: 'dFrom', fs: 'r', to: 'signs', ts: 'l', label: { text: 'Yes' } },
    { from: 'signs', fs: 'b', to: 's45', ts: 'r', ta: 0.1 },
    { from: 'dFrom', fs: 'b', to: 's45', ts: 't', label: { text: 'No: "Alla" is chosen' } },
    { from: 's45', fs: 'r', fa: 0.62, to: 'gStates', ts: 'l', ta: 0.5 },
    { from: 's45', fs: 'b', to: 'toCoach', ts: 't', label: { text: 'A conversation' } },
  ],
};
