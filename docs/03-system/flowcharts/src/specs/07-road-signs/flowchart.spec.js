// Vägmärken: the page of the road signs (S18), a group (S46), a sign (S47), and a round of practice (S19) to its
// end (S44), from SignsScreen.tsx, SignSearchScreen.tsx, SignGroupScreen.tsx, SignRoundScreen.tsx and src/signs;
// UX S18, S19, S46 and S47, D-189 and D-196.
const LX = 60, LW = 276; // where a lock and the coach lead, and the notes
const MX = 440, MW = 480, MC = MX + MW / 2; // the page and a round
const RX = 1086, RW = 430, RC = RX + RW / 2; // a group, a sign and the notes
window.SPEC = {
  id: 'road-signs',
  name: 'Road signs',
  title: 'Vägmärken (S18, S46, S47, S19, S44)',
  subtitle: 'From the door Vägmärken on Home to what the learner knows: the page of the road signs, a group of signs, one sign, and a round of practice to its end. The PO approved the flow and the design on 2026-12-23, in Vägmärken\'s yellow and the pattern of Övning, Prov and Teorikunskap (D-189, D-196).',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 440, title: 'Home: the door Vägmärken', link: '../04-home/flowchart.drawio.svg' },
    { id: 's18', kind: 'screen', x: MX, below: 'in', gap: 60, w: MW, title: 'S18 Vägmärken: "Vad skylten säger"', items: ['Under the title, how many signs the package has, and that the app chooses which ones come', 'A card on top names what the button starts, with a green bar of the signs that the learner knows out of all, and five of the signs that come next as small pictures: "Att öva igen" with "12 skyltar" while missed signs are left, and otherwise "Öva härnäst" with the next group. Before the first round: "Börja här" with "Varningsmärken". When every sign is known: "Du kan alla skyltar"', '"Grupperna": each group with its typical sign, whose shape and colour the learner sees on the road, its name and "14 av 41"', '"AI-coachen" with the number of conversations about road signs, when there are any (D-180)', 'The magnifier at the top opens the search, a page of its own that fades in: it finds a sign by its name, by its code such as C39 or by a word of its meaning, also without a connection, and opens it in S47', 'In the free version, the group Varningsmärken is open as a taste, and the other groups show a lock, whose popup says what opens them (C52, D-193)'], ux: 'designed', ids: 'SWR-APP-043, SWR-APP-239, SWR-APP-262, SWR-APP-267, SWR-APP-277 to SWR-APP-279' },
    { id: 'pick', kind: 'step', x: MX, below: 's18', gap: 86, w: MW, title: 'The app chooses ten signs', text: ['First the signs answered wrong, then a few that the learner knows, when it is time to repeat them, and then signs on the way and new ones, in the order of the groups. A round from a group takes only its signs.', 'What the learner has just had right waits for the others, and a sign missed in the round before is asked last (D-202, SWR-APP-299).'] },
    { id: 's19', kind: 'screen', x: MX, below: 'pick', gap: 64, w: MW, title: 'S19 A round: "3 av 10"', text: ['A new sign shows its picture with four names. Once the learner has it right, it comes back in a later round as a name with four pictures. The app chooses the way, so that the learner has nothing to choose. A missed sign that comes back says "en gång till".', 'The wrong choices are the hard ones: first the signs that this learner has mixed it up with, then the signs that look like it, and then others of its group.', 'The close button, the count and the tools stand where practice has them (S07), with ten small parts under them that fill sign by sign, and "Svara" gives the same haptic.'], ux: 'designed', ids: 'SWR-APP-044, SWR-APP-045, SWR-APP-272 to SWR-APP-275' },
    { id: 'store', kind: 'step', x: MX, below: 's19', gap: 64, w: MW, text: ['The answer is stored on the phone before the feedback shows. The first answer to a sign in a round decides its state, and the answers after it are only for learning.'] },
    { id: 'fb', kind: 'screen', x: MX, below: 'store', gap: 56, w: MW, title: 'S19 The answer', text: ['It rises from the foot in the colour of right or wrong, as in practice (S08): "Rätt" or "Inte riktigt", with the sign, its name and what it means.', 'After a wrong choice, the two signs stand side by side, "Du valde" and "Rätt svar", each with its name and what it means, so that the learner sees the difference.'], ux: 'designed', ids: 'SWR-APP-046, SWR-APP-276, SWR-APP-282' },
    { id: 'dLeft', kind: 'decision', cx: MC, below: 'fb', gap: 64, w: 300, h: 124, html: 'A sign left<br>in the round?' },
    { id: 'sum', kind: 'screen', x: MX, below: 'dLeft', gap: 64, w: MW, title: 'S44 "Omgången är klar"', text: ['"8 av 10 rätt på första försöket", the signs of the round with their new states, the missed ones first, and how many signs the learner knows now. A tap on a sign opens it (S47).', 'Din plan with today\'s minutes, which count as Vägmärken in Din vecka (SWR-APP-173).', 'The close button shows it too, and a round without answers goes back without it. After the check of a moment, "Klar" goes to Teorikunskap.'], ux: 'designed', ids: 'SWR-APP-283' },
    { id: 'end', kind: 'start', cx: MC, below: 'sum', gap: 64, w: 420, title: 'Back to where the round began' },

    { id: 's46', kind: 'screen', x: RX, alignTop: 's18', dy: 0, w: RW, title: 'S46 A group, such as "Varningsmärken"', items: ['How to know the group on the road: its shape and colour and what its signs do, in one or two short sentences', 'How many of its signs the learner knows, and a bar with the number of signs in each state', '"Läs lektionen", when the moment about the group has a lesson', 'Its signs as a poster in three columns, each with the symbol of its state on its corner (C33)'], ux: 'designed', ids: 'SWR-APP-043, SWR-APP-280' },
    { id: 's47', kind: 'screen', x: RX, below: 's46', gap: 60, w: RW, title: 'S47 A sign, a sheet over the group', text: ['The sign large, its name and code, what it means in plain words, and one link to its section of the law.', '"Lätt att blanda ihop med": the signs that this learner has mixed it up with, and then those that look like it. A tap sets the two side by side, each with what it means.', 'A swipe, or "Föregående" and "Nästa", goes through the group. "Lyssna" reads the sign\'s text aloud.'], ux: 'designed', ids: 'SWR-APP-043, SWR-APP-281, SWR-APP-282' },
    { id: 'toLaw', kind: 'connector', cx: RC, below: 's47', gap: 56, w: 400, title: 'Practice: S10, the wording of the law', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'toLesson', kind: 'connector', cx: RC, below: 'toLaw', gap: 28, w: 400, title: 'Teorikunskap: the group\'s lesson (S40)', link: '../04-home/book.drawio.svg' },

    { id: 'nKnown', kind: 'note', x: RX, below: 'toLesson', gap: 52, w: RW, title: 'When the learner knows a sign', text: ['"Kan": the latest answers are right both ways, the name of the sign and the sign of the name. "På väg": right one way so far. "Öva igen": the latest answer was wrong. "Ny": no answer yet. The symbols are those of Teorikunskap (C33).'] },
    { id: 'nBack', kind: 'note', x: RX, below: 'nKnown', gap: 26, w: RW, title: 'Signs that come back', text: ['A missed sign comes back in the same round after three others, until the learner has it right, and stays in "Att öva igen" until a later round.', 'A sign that the learner knows comes back after 1, 3, 8, 20 and 50 days (SWR-APP-271).'] },
    { id: 'nPhone', kind: 'note', x: RX, below: 'nBack', gap: 26, w: RW, text: ['In the pilot, the answers about signs stay on the phone, as the answers of the checks do.'] },

    { id: 'toLock', kind: 'connector', x: LX, alignTop: 's18', dy: 14, w: LW, title: 'The popup of the lock (C52), with the ways to sign in and to premium', link: '../10-access-and-purchase/flowchart.drawio.svg' },
    { id: 'toConversations', kind: 'connector', x: LX, below: 'toLock', gap: 34, w: LW, title: 'Coach: AI-coachen (S45), about road signs', link: '../09-coach/conversations.drawio.svg' },
    { id: 'none', kind: 'state', x: LX, below: 'toConversations', gap: 34, w: LW, title: '"Paketet har inga vägmärken ännu."', text: ['The card says it, and there is no button.'] },
    { id: 'fromCheck', kind: 'connector', x: LX, alignMid: 'pick', w: LW, title: 'Teorikunskap and Din plan: "Öva skyltarna" after the check of a moment about signs (S41)', link: '../04-home/book.drawio.svg' },
    { id: 'nDoor', kind: 'note', x: LX, alignTop: 's19', dy: 8, w: LW - 20, text: ['The door on Home says how far the learner has come, "Du kan 84 av 324 skyltar", or "84 av 324" with "12 att öva igen" in the red flag of wrong answers (C42, SWR-APP-284).'] },
    { id: 'nPlan', kind: 'note', x: LX, below: 'nDoor', gap: 26, w: LW - 20, text: ['In Din plan, a moment about signs says "Lektion, kontroll och 10 skyltar", because its practice is a round of its signs and not ten questions (SWR-APP-285).'] },
    { id: 'nContent', kind: 'note', x: LX, below: 'nPlan', gap: 26, w: LW - 20, text: ['Car B has 324 signs in ten groups, with Transportstyrelsen\'s own pictures and their meanings in plain words (WP-154). Each sign names the signs that look like it, and each group its lesson and its typical sign (SWR-CMS-062 to SWR-CMS-066).'] },
    { id: 'nLink', kind: 'note', x: LX, below: 'nContent', gap: 26, w: LW - 20, text: ['A link to a locked group opens a page that says the same as the popup, with the same ways on (SWR-APP-262).'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 's18', ts: 't' },
    { from: 's18', fs: 'l', to: 'toLock', ts: 'r', straight: true, label: { text: 'A lock' } },
    { from: 's18', fs: 'l', to: 'toConversations', ts: 'r', straight: true, label: { text: 'AI-coachen', kind: 'link' } },
    { from: 's18', fs: 'l', to: 'none', ts: 'r', straight: true, style: 'problem' },
    { from: 's18', fs: 'r', fa: 0.16, to: 's46', ts: 'l', level: true, style: 'twoWay', label: { text: 'A group' } },
    { from: 's46', fs: 'b', to: 's47', ts: 't', style: 'twoWay', label: { text: 'A sign' } },
    { from: 's47', fs: 'b', to: 'toLaw', ts: 't', style: 'twoWay', label: { text: 'The law', kind: 'link' } },
    { from: 's46', fs: 'r', to: 'toLesson', ts: 'r', via: [{ x: 1566 }], label: { text: 'Läs lektionen', kind: 'link', seg: 1, t: 0.62 } },
    { from: 's46', fs: 'l', fa: 0.86, to: 'pick', ts: 'r', via: [{ x: 1003 }], label: { text: 'Öva varningsmärken', kind: 'button', seg: 1, t: 0.72 } },
    { from: 's18', fs: 'b', to: 'pick', ts: 't', label: { text: 'Öva skyltar', kind: 'button' } },
    { from: 'fromCheck', fs: 'r', to: 'pick', ts: 'l', level: true },
    { from: 'pick', fs: 'b', to: 's19', ts: 't' },
    { from: 's19', fs: 'b', to: 'store', ts: 't', label: { text: 'Svara', kind: 'button' } },
    { from: 'store', fs: 'b', to: 'fb', ts: 't' },
    { from: 'fb', fs: 'b', to: 'dLeft', ts: 't', label: { text: 'Nästa skylt', kind: 'button' } },
    { from: 'dLeft', fs: 'l', to: 's19', ts: 'l', ta: 0.7, via: [{ x: MX - 34 }], label: { text: 'Yes', seg: 1, t: 0.5 } },
    { from: 'dLeft', fs: 'b', to: 'sum', ts: 't', label: { text: 'No' } },
    { from: 's19', fs: 'r', fa: 0.86, to: 'sum', ts: 'r', ta: 0.3, via: [{ x: 1003 }], label: { text: 'The close button', seg: 1, t: 0.72 } },
    { from: 'sum', fs: 'l', to: 'pick', ts: 'l', ta: 0.8, via: [{ x: MX - 60 }], label: { text: 'Öva 10 till', kind: 'link', seg: 1, t: 0.12 } },
    { from: 'sum', fs: 'b', to: 'end', ts: 't', label: { text: 'Klar', kind: 'button' } },
  ],
};
