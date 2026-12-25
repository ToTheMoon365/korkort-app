// The receipt of a purchase (C66), as settings.js in
// docs/06-ux/mockups/src/home draws it (S51, D-207): a paper on the milk
// white, torn off at its lower edge, with the app, the state of the purchase,
// what it gives, when and how it was paid, and the price with the VAT in it.
import type { DevicePurchase } from '@teoriproffs/local-store';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LayoutAnimationConfig } from 'react-native-reanimated';
import Svg, { Line, Path } from 'react-native-svg';

import { swedishTime, writtenDate } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours, partSizes, type Meaning } from '../design/tokens';
import { f } from '../home/road';
import { useLanguage } from '../i18n/LanguageProvider';
import { Flag } from '../plan/Flag';
import { AppDrawing } from '../settings/RowDrawings';
import { useToday } from '../today';

import {
  dayWords,
  lastDayOfPurchase,
  moneyWords,
  paidWithWords,
  periodWords,
  stateOf,
  vatPercent,
  type Words,
} from './purchaseWords';

/** The width of a tooth of the torn edge, in dp at a fit of 1, and how far it hangs down. */
const tooth = { width: 14, depth: 7 };

/** The meaning of each state, whose flag has a word and a colour. A test has the orange of a tester. */
const meanings = {
  paid: 'good',
  waiting: 'gap',
  refunded: 'quiet',
} as const satisfies Record<string, Meaning>;

export function Receipt({ purchase }: { purchase: DevicePurchase }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const today = useToday();
  const words: Words = { t, language };
  const { amount, vat, number, orderedAt, paidAt, refundedAt, test } = purchase;
  const state = stateOf(purchase);
  const lastDay = lastDayOfPurchase(purchase);
  const boughtAt = paidAt ?? orderedAt;
  const lasts =
    lastDay === undefined
      ? t('receipts.comes')
      : t(state === 'refunded' || lastDay < today ? 'receipts.lasted' : 'receipts.lasts', {
          date: writtenDate(lastDay, language),
        });
  const vatLine =
    typeof refundedAt === 'number'
      ? t('receipts.refundedOn', { date: dayWords(words, refundedAt) })
      : test
        ? t('receipts.noMoney')
        : t('receipts.vat', { percent: vatPercent(purchase), price: moneyWords(words, vat) });

  return (
    // The paper stands there as the page opens; only what another purchase changes on it fades in.
    <LayoutAnimationConfig skipEntering>
      <View style={{ marginTop: 16 * fit }} testID="receipt">
        <View
          style={[
            styles.paper,
            {
              paddingTop: 18 * fit,
              paddingHorizontal: 18 * fit,
              paddingBottom: 18 * fit,
              borderTopLeftRadius: 18 * fit,
              borderTopRightRadius: 18 * fit,
            },
          ]}
        >
          <View style={[styles.head, { gap: 12 * fit, minHeight: 43 * fit }]}>
            <AppDrawing size={40 * fit} />
            <View style={styles.app}>
              <AppText style={styles.strong}>Teoriproffs</AppText>
              <AppText style={styles.small}>{t('receipts.receipt')}</AppText>
            </View>
            <Changing id={purchase.id}>
              {state === 'test' ? (
                <TestFlag text={t('receipts.state.test')} />
              ) : (
                <Flag
                  large
                  meaning={meanings[state]}
                  text={t(`receipts.state.${state}`)}
                  testID="receipt-state"
                />
              )}
            </Changing>
          </View>
          <Dashes />
          <Changing id={purchase.id}>
            <AppText style={styles.strong}>
              {t('receipts.item', { period: periodWords(words, purchase) })}
            </AppText>
            <AppText style={styles.small} testID="receipt-lasts">
              {lasts}
            </AppText>
          </Changing>
          <View style={{ marginTop: 10 * fit }}>
            <ReceiptLine
              name={t(paidAt === null ? 'receipts.ordered' : 'receipts.bought')}
              value={t('receipts.at', {
                day: dayWords(words, boughtAt),
                time: swedishTime(boughtAt, language),
              })}
              id={purchase.id}
            />
            <ReceiptLine
              name={t('receipts.paidWith')}
              value={paidWithWords(words, purchase)}
              id={purchase.id}
            />
            <ReceiptLine name={t('receipts.number')} value={number} id={purchase.id} />
          </View>
          <Dashes />
          <View
            style={styles.total}
            accessible
            accessibilityLabel={`${t('receipts.total')}, ${moneyWords(words, amount)}`}
          >
            <AppText style={styles.strong}>{t('receipts.total')}</AppText>
            <Changing id={purchase.id}>
              <AppText style={styles.price}>{moneyWords(words, amount)}</AppText>
            </Changing>
          </View>
          <Changing id={purchase.id}>
            <AppText style={styles.small} testID="receipt-vat">
              {vatLine}
            </AppText>
          </Changing>
        </View>
        <TornEdge />
      </View>
    </LayoutAnimationConfig>
  );
}

/** What another purchase changes on the paper, whose other words stand still. */
function Changing({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Animated.View key={id} entering={FadeIn.duration(240)}>
      {children}
    </Animated.View>
  );
}

/** A line of the receipt: what it is, and its value at the end. */
function ReceiptLine({ name, value, id }: { name: string; value: string; id: string }) {
  const fit = useFit();
  return (
    <View
      style={[styles.line, { minHeight: 32 * fit, gap: 12 * fit }]}
      accessible
      accessibilityLabel={`${name}, ${value}`}
    >
      <AppText style={styles.name}>{name}</AppText>
      <View style={styles.valueRoom}>
        <Changing id={id}>
          <AppText style={styles.value}>{value}</AppText>
        </Changing>
      </View>
    </View>
  );
}

/** The mark of a purchase in which no money moved, in the orange of a tester. */
function TestFlag({ text }: { text: string }) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.test,
        { minHeight: 28 * fit, borderRadius: 14 * fit, paddingHorizontal: 12 * fit },
      ]}
      testID="receipt-state"
    >
      <AppText style={styles.testText}>{text}</AppText>
    </View>
  );
}

/** A dashed line across the paper, as a receipt has between its parts. */
function Dashes() {
  const fit = useFit();
  return (
    <View
      style={{ marginVertical: 14 * fit }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height={1.5 * fit}>
        <Line
          x1="0"
          y1={0.75 * fit}
          x2="100%"
          y2={0.75 * fit}
          stroke="#d9d0c1"
          strokeWidth={1.5 * fit}
          strokeDasharray={`${f(4 * fit)} ${f(3 * fit)}`}
        />
      </Svg>
    </View>
  );
}

/** The torn lower edge of the paper: a row of teeth from side to side, whole at both ends. */
function TornEdge() {
  const fit = useFit();
  const [width, setWidth] = useState(0);
  const depth = tooth.depth * fit;
  const teeth = Math.max(1, Math.round(width / (tooth.width * fit)));
  const each = width / teeth;
  const edge = Array.from(
    { length: teeth },
    (_, index) => `L${f((index + 0.5) * each)} ${f(depth)}L${f((index + 1) * each)} 0`,
  ).join('');
  return (
    <View
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width);
      }}
      // A hair under the paper's own edge, so that no line shows between them.
      style={{ height: depth, marginTop: -0.5 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="torn-edge"
    >
      {width === 0 ? null : (
        <Svg width={width} height={depth}>
          <Path d={`M0 0${edge}Z`} fill={colours.surface} />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.07), 0 6px 14px rgba(30, 42, 59, 0.08)',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  app: {
    flex: 1,
    minWidth: 0,
  },
  strong: {
    fontSize: partSizes.lesson,
    lineHeight: 23,
    fontWeight: '600',
  },
  small: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    fontSize: partSizes.moment,
    lineHeight: 22,
  },
  valueRoom: {
    flexShrink: 1,
    alignItems: 'flex-end',
  },
  value: {
    fontSize: partSizes.moment,
    lineHeight: 22,
    fontWeight: '600',
  },
  total: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  price: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '600',
  },
  test: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fde8d6',
  },
  testText: {
    color: '#7d3a10',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
