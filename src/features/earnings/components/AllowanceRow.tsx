import { memo, type JSX } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing, type StatusTone } from '@/shared/theme';
import { AppText, Badge, Card, Divider } from '@/shared/ui';

export interface AllowanceRowProps {
  expenseNumber: string;
  date: string;
  amount: string;
  status: { label: string; tone: StatusTone };
  paymentMethod: string | null;
  givenAtLabel: string | null;
  referenceNumber: string | null;
  notes: string | null;
  testID?: string;
}

interface PaymentDetailRow {
  label: string;
  value: string;
}

/** One day's daily expense with its status and structured payment information. */
function AllowanceRowView({
  expenseNumber,
  date,
  amount,
  status,
  paymentMethod,
  givenAtLabel,
  referenceNumber,
  notes,
  testID,
}: AllowanceRowProps): JSX.Element {
  const details: PaymentDetailRow[] = [];
  if (paymentMethod) details.push({ label: 'Payment method', value: paymentMethod });
  if (givenAtLabel) details.push({ label: 'Paid on', value: givenAtLabel });
  if (referenceNumber) details.push({ label: 'Reference', value: referenceNumber });
  if (notes) details.push({ label: 'Notes', value: notes });

  const subheader = expenseNumber ? `${date} · ${expenseNumber}` : date;

  return (
    <Card
      style={styles.card}
      testID={testID}
      accessibilityLabel={`${date}. ${amount}. ${status.label}.`}
    >
      <View style={styles.row}>
        <View style={styles.text}>
          <AppText variant="listTitle" weight="bold" numberOfLines={1}>
            {amount}
          </AppText>
          <AppText variant="label" weight="regular" color="textSecondary" numberOfLines={1}>
            {subheader}
          </AppText>
        </View>
        <Badge label={status.label} tone={status.tone} dot />
      </View>
      {details.length > 0 ? (
        <>
          <Divider style={styles.divider} />
          <View style={styles.details}>
            {details.map((row) => (
              <View key={row.label} style={styles.detailRow}>
                <AppText variant="caption" color="textSecondary">
                  {row.label}
                </AppText>
                <AppText
                  variant="caption"
                  weight="semibold"
                  color="textBody"
                  align="right"
                  numberOfLines={2}
                  style={styles.detailValue}
                >
                  {row.value}
                </AppText>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </Card>
  );
}

/** Memoised for the FlashList. */
export const AllowanceRow = memo(AllowanceRowView);

const styles = StyleSheet.create({
  card: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, marginRight: spacing.md, gap: spacing.xxs },
  divider: { marginVertical: spacing.sm + spacing.xxs },
  details: { gap: spacing.xs },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  detailValue: { flex: 1 },
});
