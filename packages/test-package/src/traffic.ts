// The traffic situations of the test package: the nine crossings of the
// approved design (D-213), with the light and the weather that the simulator
// can draw. The rules of the road decide their order, so they cite
// Trafikförordningen with its official wording, and not the fictional statute.
import type { ContentFileInput } from '@teoriproffs/content-schema';

type Situation = Extract<ContentFileInput, { kind: 'situation' }>;
type Scene = Pick<
  Situation,
  'summary' | 'place' | 'light' | 'weather' | 'roadUsers' | 'order' | 'sources'
>;
type RoadUser = Situation['roadUsers'][number];
type Road = RoadUser['from'];
type Sign = 'B1' | 'B2' | 'B4';

export const trafficStatute = { name: 'Trafikförordningen', number: '1998:1276' };

const rightHand = '3 kap. 18 §';
const stop = '3 kap. 19 §';
const giveWay = '3 kap. 21 §';
const leftTurn = '3 kap. 24 §';

/** The wording of the provisions that the situations cite, by their section. */
export const trafficWordings: ReadonlyMap<string, string> = new Map([
  [
    rightHand,
    'När två fordons kurser skär varandra har förare väjningsplikt mot det fordon som närmar sig från höger utom i de fall som avses i 21-23 §§.',
  ],
  [
    stop,
    `En förare som har stopplikt eller skall stanna på grund av trafiksignal skall stanna vid stopplinje. Om stopplinje saknas skall föraren stanna omedelbart före signalen eller innan föraren kör in på den korsande vägen, leden eller spårområdet.

Bestämmelserna i 5 § andra stycket gäller även förare som har stopplikt.`,
  ],
  [
    giveWay,
    `En förare som från en väg kör in på en annan väg som är huvudled, motorväg eller motortrafikled och där accelerationsfält saknas, har väjningsplikt mot fordon på den väg föraren kör in på. Väjningsplikten gäller dock inte där föraren kommer in på huvudleden, motorvägen eller motortrafikleden utan att byta körfält.

En förare har också väjningsplikt mot varje fordon vars kurs skär den egna kursen när föraren kommer in på en väg

1. från en parkeringsplats, en fastighet, en bensinstation eller från något annat liknande område i anslutning till vägen,

2. från en stig, en ägoväg eller någon annan liknande utfartsväg,

3. från en cykelbana, en gågata, ett gångfartsområde, en cykelgata eller från terräng, eller

4. efter att ha korsat en gång- eller cykelbana.

En förare har dessutom väjningsplikt mot fordon på en körbana när föraren kommer in på den från en vägren eller från en sådan cykelbana som är en del av vägen.

Väjningsplikten enligt första och andra styckena gäller inte cyklande och förare av moped klass II som ska korsa en körbana eller cykelbana på en cykelöverfart.`,
  ],
  [
    leftTurn,
    'En förare som skall svänga i en vägkorsning eller skall lämna eller korsa den körbana han eller hon färdas på skall förvissa sig om att det kan ske utan hinder för mötande trafik eller för trafikanterna på den körbana som föraren avser att köra in på.',
  ],
]);

const you = (to: Road): RoadUser => ({ id: 'you', kind: 'car', from: 'south', to });
const other = (kind: 'taxi' | 'bus' | 'truck' | 'bike', from: Road, to: Road): RoadUser => ({
  id: kind,
  kind,
  from,
  to,
});
/** The signs of a crossing in which the road of the learner and the road across it have one each. */
const signs = (own: Sign, across: Sign): Situation['place']['signs'] => ({
  south: own,
  east: across,
  north: own,
  west: across,
});
const cites = (...sections: string[]): Scene['sources'] =>
  sections.map((section) => ({ ...trafficStatute, section }));

/** The nine scenes: the right-hand rule, the signs, and a turn to the left. */
export const trafficScenes: readonly Scene[] = [
  {
    summary: {
      sv: 'Tre möts i en korsning utan skyltar.',
      en: 'Three meet at a junction without signs.',
      ar: 'ثلاثة يلتقون عند تقاطع بلا لافتات مرورية.',
      so: 'Saddex baa ku kulma isgoys aan lahayn calaamado waddo.',
    },
    place: { signs: {}, turned: 0 },
    roadUsers: [you('north'), other('taxi', 'east', 'west'), other('truck', 'west', 'east')],
    order: ['taxi', 'you', 'truck'],
    sources: cites(rightHand),
  },
  {
    summary: {
      sv: 'En cyklist och en buss i en korsning.',
      en: 'A cyclist and a bus at a junction.',
      ar: 'راكب دراجة وحافلة عند تقاطع.',
      so: 'Baaskiil-wade iyo bas baa isgoys jooga.',
    },
    place: { signs: {}, turned: 1 },
    roadUsers: [you('north'), other('bike', 'east', 'west'), other('bus', 'west', 'east')],
    order: ['bike', 'you', 'bus'],
    sources: cites(rightHand),
  },
  {
    summary: {
      sv: 'Din väg korsar en större väg.',
      en: 'Your road crosses a larger road.',
      ar: 'طريقك يقطع طريقًا أكبر.',
      so: 'Waddadaadu waxay gudubtaa waddo ka weyn.',
    },
    place: { signs: signs('B1', 'B4'), turned: 2 },
    weather: 'rain',
    roadUsers: [you('north'), other('bus', 'east', 'west'), other('truck', 'west', 'east')],
    order: ['bus', 'truck', 'you'],
    sources: cites(giveWay),
  },
  {
    summary: {
      sv: 'En buss kommer emot dig.',
      en: 'A bus is coming towards you.',
      ar: 'حافلة تأتي نحوك.',
      so: 'Bas baa kaa soo horjeeda.',
    },
    place: { signs: {}, turned: 3 },
    light: 'dusk',
    roadUsers: [you('west'), other('taxi', 'west', 'south'), other('bus', 'north', 'south')],
    order: ['taxi', 'bus', 'you'],
    sources: cites(rightHand, leftTurn),
  },
  {
    summary: {
      sv: 'En cyklist och en taxi i en korsning.',
      en: 'A cyclist and a taxi at a junction.',
      ar: 'راكب دراجة وسيارة أجرة عند تقاطع.',
      so: 'Baaskiil-wade iyo taksi baa isgoys jooga.',
    },
    place: { signs: {}, turned: 1 },
    roadUsers: [you('north'), other('bike', 'west', 'east'), other('taxi', 'north', 'south')],
    order: ['you', 'bike', 'taxi'],
    sources: cites(rightHand),
  },
  {
    summary: {
      sv: 'Tre möts vid en större väg.',
      en: 'Three meet at a larger road.',
      ar: 'ثلاثة يلتقون عند طريق أكبر.',
      so: 'Saddex baa ku kulma waddo weyn.',
    },
    place: { signs: signs('B4', 'B2'), turned: 0 },
    weather: 'snow',
    roadUsers: [you('west'), other('truck', 'north', 'south'), other('taxi', 'east', 'west')],
    order: ['truck', 'you', 'taxi'],
    sources: cites(stop, leftTurn),
  },
  {
    summary: {
      sv: 'Du ska ut på en större väg.',
      en: 'You are going out onto a larger road.',
      ar: 'أنت خارج إلى طريق أكبر.',
      so: 'Waxaad u baxaysaa waddo ka weyn.',
    },
    place: { signs: signs('B1', 'B4'), turned: 3 },
    weather: 'fog',
    roadUsers: [you('west'), other('taxi', 'west', 'east'), other('truck', 'east', 'west')],
    order: ['taxi', 'truck', 'you'],
    sources: cites(giveWay),
  },
  {
    summary: {
      sv: 'En väg med en skylt som säger stopp.',
      en: 'A road with a sign that says stop.',
      ar: 'طريق عليه لافتة تقول قف.',
      so: 'Waddo leh calaamad oranaysa joogso.',
    },
    place: { signs: signs('B2', 'B4'), turned: 1 },
    light: 'night',
    roadUsers: [you('north'), other('bus', 'west', 'east'), other('taxi', 'east', 'west')],
    order: ['bus', 'taxi', 'you'],
    sources: cites(stop),
  },
  {
    summary: {
      sv: 'En lastbil kommer emot dig.',
      en: 'A lorry is coming towards you.',
      ar: 'شاحنة تأتي نحوك.',
      so: 'Gaari xamuul ah baa kaa soo horjeeda.',
    },
    place: { signs: {}, turned: 2 },
    roadUsers: [you('west'), other('bike', 'west', 'south'), other('truck', 'north', 'south')],
    order: ['bike', 'truck', 'you'],
    sources: cites(rightHand, leftTurn),
  },
];
