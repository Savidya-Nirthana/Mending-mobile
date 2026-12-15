import type { JSX } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/shared/theme';
import { AppText, Card, Icon } from '@/shared/ui';

export interface PaymentStreamSummary {
  pending: string;
  paid: string;
}

export interface PaymentStreamCardsProps {
  salary: PaymentStreamSummary;
  allowance: PaymentStreamSummary;
  onPressSalary: () => void;
  onPressAllowance: () => void;
}

/**
 * Two side-by-side tappable wallet cards on Home:
 * - Salary (order piece-rate): Pending / Paid
 * - Allowance (sample & daily): Pending / Paid
 */
export function PaymentStreamCards({
  salary,
  allowance,
  onPressSalary,
  onPressAllowance,
}: PaymentStreamCardsProps): JSX.Element {
  return (
    <View style={styles.row} testID="home-payment-streams">
      <Card
        onPress={onPressSalary}
        style={styles.card}
        accessibilityLabel={`Salary. Pending ${salary.pending}. Paid ${salary.paid}.`}
        testID="home-salary-card"
      >
        <View style={styles.header}>
          <Icon name="briefcase" size="sm" color="primaryStrong" />
          <AppText variant="bodyStrong" style={styles.title} numberOfLines={1}>
            Salary
          </AppText>
        </View>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          Order piece-rate
        </AppText>
        <View style={styles.line}>
          <AppText variant="caption" color="textSecondary">
            Pending
          </AppText>
          <AppText
            variant="bodyStrong"
            color="primaryStrong"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.value}
          >
            {salary.pending}
          </AppText>
        </View>
        <View style={styles.lineSmall}>
          <AppText variant="caption" color="textSecondary">
            Paid
          </AppText>
          <AppText
            variant="caption"
            weight="semibold"
            color="success"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.value}
          >
            {salary.paid}
          </AppText>
        </View>
      </Card>

      <Card
        onPress={onPressAllowance}
        style={styles.card}
        accessibilityLabel={`Allowance. Pending ${allowance.pending}. Paid ${allowance.paid}.`}
        testID="home-allowance-card"
      >
        <View style={styles.header}>
          <Icon name="credit-card" size="sm" color="warningText" />
          <AppText variant="bodyStrong" style={styles.title} numberOfLines={1}>
            Allowance
          </AppText>
        </View>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          Sample &amp; daily
        </AppText>
        <View style={styles.line}>
          <AppText variant="caption" color="textSecondary">
            Pending
          </AppText>
          <AppText
            variant="bodyStrong"
            color="warningText"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.value}
          >
            {allowance.pending}
          </AppText>
        </View>
        <View style={styles.lineSmall}>
          <AppText variant="caption" color="textSecondary">
            Paid
          </AppText>
          <AppText
            variant="caption"
            weight="semibold"
            color="success"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.value}
          >
            {allowance.paid}
          </AppText>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm + spacing.xxs },
  card: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + spacing.xxs },
  title: { flex: 1 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  lineSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  value: { flexShrink: 1, textAlign: 'right' },
});
