import { Redirect } from 'expo-router';
import { Fragment, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Linking } from 'react-native';

import { useAccount } from '../account/AccountProvider';
import { BookFooter } from '../book/BookFooter';
import { useFit } from '../design/fit';
import { Hairline, WhiteCard } from '../design/WhiteCard';
import { useLanguage } from '../i18n/LanguageProvider';
import { useAskWhile } from '../purchase/waitingPurchase';
import { keepAsPdf } from '../receipts/keepReceipt';
import { periodWords, purchaseLine, storeOf, type Words } from '../receipts/purchaseWords';
import { Receipt } from '../receipts/Receipt';
import { fileName, receiptHtml } from '../receipts/receiptFile';
import { ReadingPage, ReadingTitle } from '../settings/ReadingPage';
import { ReceiptDrawing, rowArt } from '../settings/RowDrawings';
import { SettingRow } from '../settings/SettingRow';
import { usePurchases } from '../sync/SyncProvider';

/**
 * S51, what the learner has bought: the latest purchase open as a paper
 * receipt, with the button that makes a file of it, and a row for each other
 * purchase, whose receipt a press opens in the place of the one above
 * (SWR-APP-328 to SWR-APP-333). The purchases lie on the phone, so all of it
 * but the store's own page works without a connection.
 */
export function ReceiptsScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const purchases = usePurchases();
  const { state } = useAccount();
  const [chosen, setChosen] = useState<string>();
  const [making, setMaking] = useState(false);
  const [failed, setFailed] = useState(false);
  // A purchase that someone approves becomes a receipt while the learner looks at it.
  useAskWhile(purchases.some(({ status }) => status === 'waiting'));

  const [latest] = purchases;
  // Nobody comes here without a purchase, but it may belong to an account that has signed out.
  if (latest === undefined || state.status === 'signed out') return <Redirect href="/settings" />;

  const words: Words = { t, language };
  const open = purchases.find(({ id }) => id === chosen) ?? latest;
  const others = purchases.filter((purchase) => purchase !== open);
  const store = storeOf(open);
  const buyer = state.status === 'signed in' ? state.email : '';

  async function keep() {
    setMaking(true);
    setFailed(false);
    try {
      const html = receiptHtml(words, open, buyer);
      await keepAsPdf(html, fileName(words, open), t('receipts.keep'));
    } catch {
      setFailed(true);
      AccessibilityInfo.announceForAccessibility(t('receipts.failed'));
    }
    setMaking(false);
  }

  return (
    <ReadingPage
      foot={
        open.status === 'waiting' ? undefined : (
          <BookFooter
            label={t('receipts.keep')}
            onPress={() => {
              if (!making) void keep();
            }}
            working={{ label: t('receipts.making'), now: making }}
            quiet={failed ? t('receipts.failed') : undefined}
            link={
              store === undefined || failed
                ? undefined
                : {
                    label: t('receipts.inStore', { store: store.name }),
                    onPress: () => void Linking.openURL(store.purchases),
                    out: true,
                    testID: 'receipt-in-store',
                  }
            }
            testID="keep-receipt"
          />
        )
      }
      testID="receipts"
    >
      <ReadingTitle
        label={t('receipts.once')}
        title={t(purchases.length === 1 ? 'receipts.one' : 'receipts.many')}
        intro={undefined}
      />
      <Receipt purchase={open} />
      {others.length === 0 ? null : (
        <WhiteCard
          title={t(open === latest ? 'receipts.earlier' : 'receipts.others')}
          testID="other-purchases"
        >
          {others.map((purchase, index) => (
            <Fragment key={purchase.id}>
              {index === 0 ? null : <Hairline />}
              <SettingRow
                art={<ReceiptDrawing size={rowArt * fit} />}
                name={periodWords(words, purchase)}
                line={purchaseLine(words, purchase)}
                onPress={() => {
                  setChosen(purchase.id);
                  setFailed(false);
                }}
                testID={`purchase-${String(index)}`}
              />
            </Fragment>
          ))}
        </WhiteCard>
      )}
    </ReadingPage>
  );
}
