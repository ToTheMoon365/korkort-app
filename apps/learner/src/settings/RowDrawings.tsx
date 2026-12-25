// The drawings of the rows in the settings (C64), as settings.js in
// docs/06-ux/mockups/src/home draws them (D-207): each row has a thing of its
// own, in white and in the app's blue, on a tile of soft linen. Light falls
// from the top left, with a soft shadow under each thing, as on the drawings
// of the parts (D-163).
import { StyleSheet, View } from 'react-native';
import {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  SvgXml,
} from 'react-native-svg';

import { dayNumbers } from '../dates';
import { DrawnText } from '../design/DrawnText';
import { checkUpTo, laneUpTo, rightEdgeUpTo, roadUpTo } from '../design/logo';
import { colours, logoColours, meaningColours } from '../design/tokens';
import { Tile } from '../home/PartDrawing';
import { f } from '../home/road';
import { useLanguage } from '../i18n/LanguageProvider';
import { levels, type Level } from '../newLearner/answers';
import { packageArt } from '../welcome/art';

import { blues, linen } from './settingsLook';

/** The size of the drawing of a row, in dp at a fit of 1. */
export const rowArt = 44;

/** A colour that goes from the top of a thing to its foot. */
export function Down({ id, from, to }: { id: string; from: string; to: string }) {
  return (
    <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <Stop offset="0" stopColor={from} />
      <Stop offset="1" stopColor={to} />
    </LinearGradient>
  );
}

/** The torn lower edge of the receipt, tooth by tooth from its end to its start. */
const teeth = Array.from(
  { length: 6 },
  (_, tooth) => `L${f(32.4 - tooth * 4)} 36.4L${f(30.4 - tooth * 4)} 39.6`,
).join('');
const receipt = `M10.4 10.4C10.4 8.4 11.8 7 13.8 7H31C33 7 34.4 8.4 34.4 10.4V39.6${teeth}Z`;

/** The lines on the receipt: where each starts, and how wide and high it is. */
const receiptLines = [
  { x: 14.4, y: 11.4, width: 10, height: 3, colour: blues.ink },
  { x: 14.4, y: 18, width: 9, height: 2, colour: '#b9cbe0' },
  { x: 26.4, y: 18, width: 4, height: 2, colour: '#b9cbe0' },
  { x: 14.4, y: 22.4, width: 7, height: 2, colour: '#b9cbe0' },
  { x: 26.4, y: 22.4, width: 4, height: 2, colour: '#b9cbe0' },
  { x: 14.4, y: 30, width: 6, height: 2.8, colour: blues.ink },
  { x: 23.4, y: 30, width: 7, height: 2.8, colour: blues.mid },
] as const;

/** Köp och kvitton: a paper receipt, torn off at its lower edge. */
export function ReceiptDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={linen}>
      {(shadow, id) => (
        <>
          <Defs>
            <Down id={`${id}p`} from="#ffffff" to="#eef3fa" />
          </Defs>
          <Ellipse cx="24.6" cy="42.2" rx="13" ry="1.9" fill={shadow} />
          <G transform="rotate(5 24 24) translate(1.4 0)">
            <G transform="translate(0.8 1.2)" opacity={0.1}>
              <Path d={receipt} fill="#1e2a3b" />
            </G>
            <Path d={receipt} fill={`url(#${id}p)`} />
            {receiptLines.map(({ x, y, width, height, colour }) => (
              <Rect
                key={`${String(x)},${String(y)}`}
                transform={`translate(${f(x)} ${f(y)})`}
                width={width}
                height={height}
                rx={height / 2}
                fill={colour}
              />
            ))}
            <Path
              d="M14.4 27.4H30.4"
              stroke="#b9cbe0"
              strokeWidth={1.1}
              strokeDasharray="1.9 1.5"
            />
          </G>
        </>
      )}
    </Tile>
  );
}

/** Körkort: the vehicle of the licence, as on the tour and on the learner's card. */
export function LicenceDrawing({
  size,
  vehicle,
}: {
  size: number;
  vehicle: keyof typeof packageArt;
}) {
  const scale = size / 48;
  const { xml, width, height } = packageArt[vehicle];
  const drawn = { width: 40, height: (40 * height) / width };
  return (
    <View style={{ width: size, height: size }}>
      <Tile size={size} colours={linen}>
        {(shadow) => <Ellipse cx="24" cy="34.6" rx="19" ry="2.2" fill={shadow} />}
      </Tile>
      <SvgXml
        xml={xml}
        width={drawn.width * scale}
        height={drawn.height * scale}
        style={[styles.vehicle, { top: (35.4 - drawn.height) * scale }]}
      />
    </View>
  );
}

/** Nivå: three steps of a stair, blue as far as the learner has come, with the learner's mark on the last blue one. */
export function LevelDrawing({ size, level }: { size: number; level: Level }) {
  const at = levels.indexOf(level);
  const width = 10.6;
  const deep = 3.2;
  const foot = 39.4;
  const top = (step: number) => 32.2 - step * 7;
  const start = (step: number) => 6.4 + step * width;
  const mark = { x: start(at) + width / 2 + 1.6, y: top(at) };
  return (
    <Tile size={size} colours={linen}>
      {(shadow, id) => (
        <>
          <Defs>
            <Down id={`${id}a`} from="#78abe0" to="#3f78b8" />
            <Down id={`${id}b`} from="#ffffff" to="#efe8dc" />
          </Defs>
          <Ellipse cx="24.6" cy="40.4" rx="18.4" ry="2.3" fill={shadow} />
          <Path
            d={`M${f(start(3))} ${f(top(2))}l${f(deep)} ${f(-deep)}V${f(foot - deep)}l${f(-deep)} ${f(deep)}z`}
            fill={at === 2 ? '#2c5c92' : '#d3c8b5'}
          />
          {levels.map((name, step) => (
            <G key={name}>
              <Path
                d={`M${f(start(step))} ${f(top(step))}l${f(deep)} ${f(-deep)}h${f(width)}l${f(-deep)} ${f(deep)}z`}
                fill={step <= at ? '#b9d8f5' : '#ffffff'}
              />
              <Rect
                transform={`translate(${f(start(step))} ${f(top(step))})`}
                width={width}
                height={foot - top(step)}
                fill={`url(#${id}${step <= at ? 'a' : 'b'})`}
              />
            </G>
          ))}
          <Ellipse cx={mark.x} cy={mark.y - 1.5} rx="3.1" ry="0.9" fill="#1e2a3b" opacity={0.22} />
          <Circle cx={mark.x} cy={mark.y - 5.6} r="4.3" fill="#ffffff" />
          <Circle cx={mark.x} cy={mark.y - 5.6} r="3.1" fill={meaningColours.good.mark} />
        </>
      )}
    </Tile>
  );
}

/** Provdag: the leaf of a calendar with the learner's own day, or an empty month before the test is booked. */
export function DayDrawing({ size, day }: { size: number; day: string }) {
  const { language } = useLanguage();
  return (
    <View style={{ width: size, height: size }}>
      <Tile size={size} colours={linen}>
        {(shadow, id) => (
          <>
            <Defs>
              <Down id={`${id}b`} from="#78abe0" to="#3f78b8" />
              <Down id={`${id}p`} from="#ffffff" to="#f1f5fb" />
            </Defs>
            <Ellipse cx="24.5" cy="41.8" rx="14.5" ry="2.2" fill={shadow} />
            <Rect
              transform="translate(10.1 11.2)"
              width="29.2"
              height="29.6"
              rx="5"
              fill="#1e2a3b"
              opacity={0.09}
            />
            <Rect
              transform="translate(9.4 9.8)"
              width="29.2"
              height="29.6"
              rx="5"
              fill={`url(#${id}p)`}
            />
            <Path
              d="M9.4 14.8C9.4 12 11.6 9.8 14.4 9.8H33.6C36.4 9.8 38.6 12 38.6 14.8V18.4H9.4Z"
              fill={`url(#${id}b)`}
            />
            {[15.6, 29.6].map((x) => (
              <Rect
                key={x}
                transform={`translate(${f(x)} 6.4)`}
                width="2.8"
                height="7.2"
                rx="1.4"
                fill={blues.ink}
              />
            ))}
            {day === ''
              ? [0, 1, 2].flatMap((row) =>
                  [0, 1, 2, 3].map((column) => (
                    <Rect
                      key={`${String(row)},${String(column)}`}
                      transform={`translate(${f(14 + column * 5.5)} ${f(22.4 + row * 5)})`}
                      width="3.5"
                      height="3"
                      rx="0.9"
                      fill={linen.pill}
                    />
                  )),
                )
              : null}
          </>
        )}
      </Tile>
      {day === '' ? null : (
        <DrawnText
          scale={size / 48}
          middle={24}
          baseline={34.9}
          size={16.4}
          spacing={-0.4}
          colour={colours.text}
          testID="day-drawing"
        >
          {dayNumbers(language)(day)}
        </DrawnText>
      )}
    </View>
  );
}

/** Appens språk: the globe, the sign for a language that a learner knows also when the words on the row are strange. */
export function GlobeDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={linen}>
      {(shadow, id) => (
        <>
          <Defs>
            <RadialGradient id={`${id}g`} cx="0.36" cy="0.28" r="0.85">
              <Stop offset="0" stopColor="#c6e0f8" />
              <Stop offset="0.5" stopColor="#7cafe3" />
              <Stop offset="1" stopColor="#36699f" />
            </RadialGradient>
            <ClipPath id={`${id}c`}>
              <Circle cx="24" cy="23.4" r="15" />
            </ClipPath>
          </Defs>
          <Ellipse cx="24" cy="41.6" rx="12" ry="2" fill={shadow} />
          <Circle cx="24" cy="23.4" r="15" fill={`url(#${id}g)`} />
          <G
            clipPath={`url(#${id}c)`}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={0.86}
            strokeWidth={1.35}
          >
            <Ellipse cx="24" cy="23.4" rx="6.6" ry="15" />
            <Path d="M24 8V39M8 23.4H40M10.4 15.2C17 18 31 18 37.6 15.2M10.4 31.6C17 28.8 31 28.8 37.6 31.6" />
          </G>
        </>
      )}
    </Tile>
  );
}

/** Andra språk: the same words in two languages, one bubble over the other. */
export function BubblesDrawing({ size }: { size: number }) {
  const over =
    'M23.4 20.2H35.6C39 20.2 41.6 22.8 41.6 26.2V31.6C41.6 33.7 40.6 35.5 39 36.6V42L33 37.6H23.4C20 37.6 17.4 35 17.4 31.6V26.2C17.4 22.8 20 20.2 23.4 20.2Z';
  const scale = size / 48;
  return (
    <View style={{ width: size, height: size }}>
      <Tile size={size} colours={linen}>
        {(shadow, id) => (
          <>
            <Defs>
              <Down id={`${id}a`} from="#78abe0" to="#3f78b8" />
              <Down id={`${id}b`} from="#ffffff" to="#eef3fa" />
            </Defs>
            <Ellipse cx="27" cy="42" rx="13" ry="2" fill={shadow} />
            <Path
              d="M12.6 7.6H25.4C28.8 7.6 31.4 10.2 31.4 13.6V19.6C31.4 23 28.8 25.6 25.4 25.6H15.4L9.2 30.4V24.6C7.6 23.5 6.6 21.7 6.6 19.6V13.6C6.6 10.2 9.2 7.6 12.6 7.6Z"
              fill={`url(#${id}a)`}
            />
            <G transform="translate(0.7 1.1)" opacity={0.1}>
              <Path d={over} fill="#1e2a3b" />
            </G>
            <Path d={over} fill={`url(#${id}b)`} />
          </>
        )}
      </Tile>
      <DrawnText scale={scale} middle={19} baseline={21.4} size={13.4} colour="#ffffff">
        A
      </DrawnText>
      <DrawnText scale={scale} middle={29.4} baseline={31.6} size={14} colour={blues.deep}>
        ع
      </DrawnText>
    </View>
  );
}

/** Uppläsning: a loudspeaker that speaks. */
export function SpeakerDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={linen}>
      {(shadow, id) => (
        <>
          <Defs>
            <Down id={`${id}a`} from="#6fa3da" to="#2b5c93" />
            <Down id={`${id}b`} from="#ffffff" to="#dbe6f3" />
          </Defs>
          <Ellipse cx="21" cy="41" rx="13" ry="2" fill={shadow} />
          <Rect
            transform="translate(6.6 17.6)"
            width="10.4"
            height="12.4"
            rx="3"
            fill={`url(#${id}a)`}
          />
          <Path
            d="M14.6 17.6L25.4 9.2C26.8 8.1 28.8 9.1 28.8 10.9V36.7C28.8 38.5 26.8 39.5 25.4 38.4L14.6 30Z"
            fill={`url(#${id}b)`}
          />
          <Path d="M14.6 17.6L25.4 9.2C26.8 8.1 28.8 9.1 28.8 10.9V14.4L14.6 23Z" fill="#ffffff" />
          <Ellipse cx="28.4" cy="23.8" rx="2.5" ry="14.6" fill={`url(#${id}a)`} />
          <Ellipse cx="28.5" cy="23.8" rx="1" ry="5.2" fill={blues.pale} />
          <Path
            d="M34 17.6C36.6 21 36.6 26.6 34 30M38.6 13.4C43 19.4 43 28.2 38.6 34.2"
            fill="none"
            stroke={blues.mid}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </>
      )}
    </Tile>
  );
}

/** Vibrationer: a phone that shakes in the hand. */
export function BuzzDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={linen}>
      {(shadow, id) => (
        <>
          <Defs>
            <Down id={`${id}a`} from="#4d6f97" to="#1f3a5c" />
            <Down id={`${id}b`} from="#e6f1fc" to="#a5c8ec" />
          </Defs>
          <Ellipse cx="24" cy="42" rx="10.6" ry="2" fill={shadow} />
          <G transform="rotate(9 24 24)">
            <Rect
              transform="translate(15.6 7.6)"
              width="16.8"
              height="31.6"
              rx="4.2"
              fill={`url(#${id}a)`}
            />
            <Rect
              transform="translate(17.4 10)"
              width="13.2"
              height="26.8"
              rx="2.4"
              fill={`url(#${id}b)`}
            />
            <Path
              d="M17.4 12.4C17.4 11 18.5 10 19.8 10H28.2C29.5 10 30.6 11 30.6 12.4V17.6C26 16 22 21.6 17.4 19Z"
              fill="#7cafe3"
            />
            <Rect
              transform="translate(20 31.6)"
              width="8"
              height="2.4"
              rx="1.2"
              fill={blues.deep}
            />
          </G>
          <Path
            d="M10.6 17.8C8.8 21.6 8.8 26.4 10.6 30.2M5.8 15C3.4 20.6 3.4 27.4 5.8 33M37.4 17.8C39.2 21.6 39.2 26.4 37.4 30.2M42.2 15C44.6 20.6 44.6 27.4 42.2 33"
            fill="none"
            stroke={blues.mid}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        </>
      )}
    </Tile>
  );
}

/** E-postadress: the envelope of the sign-in, a little askew as there. */
export function MailDrawing({ size }: { size: number }) {
  const flap =
    'M7.4 14.6C7.9 12.7 9.4 11.4 11.2 11.4H36.4C38.2 11.4 39.7 12.7 40.2 14.6L26.4 26.4C24.9 27.7 22.7 27.7 21.2 26.4Z';
  return (
    <Tile size={size} colours={linen}>
      {(shadow, id) => (
        <>
          <Defs>
            <Down id={`${id}p`} from="#ffffff" to="#e9f0f9" />
            <Down id={`${id}f`} from="#8dbbe9" to="#4c83c0" />
          </Defs>
          <Ellipse cx="24.4" cy="39.6" rx="16" ry="2.2" fill={shadow} />
          <G transform="rotate(-8 24 24)">
            <Rect
              transform="translate(7.4 12.6)"
              width="34"
              height="24.4"
              rx="4.4"
              fill="#1e2a3b"
              opacity={0.09}
            />
            <Rect
              transform="translate(6.8 11.4)"
              width="34"
              height="24.4"
              rx="4.4"
              fill={`url(#${id}p)`}
            />
            <Path
              d="M8.4 34.2L20.4 23.4M39.2 34.2L27.2 23.4"
              stroke="#c4d6ea"
              strokeWidth={1.3}
              strokeLinecap="round"
            />
            <G transform="translate(0 1.3)" opacity={0.1}>
              <Path d={flap} fill="#1e2a3b" />
            </G>
            <Path d={flap} fill={`url(#${id}f)`} />
          </G>
        </>
      )}
    </Tile>
  );
}

/** Version: the app's own picture, as on the phone's home screen, with a thin edge that sets it off the white card. */
export function AppDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={{ ...linen, tint: '#ffffff', pill: '#ffffff' }}>
      {() => (
        <>
          <G transform="translate(-4.24 10.71) scale(0.10026)">
            <Path d={checkUpTo(1, 1)} fill={logoColours.navy} />
            <Path d={roadUpTo(1)} fill={logoColours.green} />
            <Path d={laneUpTo(1, 0)} fill={logoColours.lines} />
            <Path d={rightEdgeUpTo(1)} fill={logoColours.navy} />
          </G>
          <Rect
            transform="translate(0.55 0.55)"
            width="46.9"
            height="46.9"
            rx="12.4"
            fill="none"
            stroke={linen.pill}
            strokeWidth={1.1}
          />
        </>
      )}
    </Tile>
  );
}

/** Se touren igen: two pages of the tour, one after the other, with the dots under them. */
export function TourDrawing({ size }: { size: number }) {
  return (
    <Tile size={size} colours={linen}>
      {(shadow) => (
        <>
          <Ellipse cx="24" cy="37.4" rx="15" ry="2" fill={shadow} />
          <TourPage at="translate(23.6 8.4) rotate(9)" front={false} />
          <TourPage at="translate(9.4 9.6) rotate(-5)" front />
          {[17.4, 24, 30.6].map((x, index) => (
            <Circle key={x} cx={x} cy="42.6" r="1.6" fill={index === 0 ? blues.deep : linen.line} />
          ))}
        </>
      )}
    </Tile>
  );
}

function TourPage({ at, front }: { at: string; front: boolean }) {
  return (
    <G transform={at}>
      <Rect
        transform="translate(0.8 1.2)"
        width="17.6"
        height="27"
        rx="3.6"
        fill="#1e2a3b"
        opacity={0.1}
      />
      <Rect width="17.6" height="27" rx="3.6" fill={front ? '#ffffff' : '#eef3fa'} />
      <Path
        d="M0 3.6C0 1.6 1.6 0 3.6 0H14C16 0 17.6 1.6 17.6 3.6V7.2C13.6 4.6 11 12.4 6 11.6C3.4 11.2 1.6 9.8 0 8.6Z"
        fill={front ? '#6fa3da' : '#b4d0ee'}
      />
      {front ? (
        <>
          <Rect transform="translate(3 14.6)" width="9.6" height="1.9" rx="0.95" fill={blues.ink} />
          <Rect transform="translate(3 18)" width="11.4" height="1.6" rx="0.8" fill="#c9d6e6" />
          <Rect
            transform="translate(3 21.8)"
            width="11.6"
            height="2.8"
            rx="1.2"
            fill={blues.deep}
          />
        </>
      ) : null}
    </G>
  );
}

const styles = StyleSheet.create({
  vehicle: {
    position: 'absolute',
    alignSelf: 'center',
  },
});
