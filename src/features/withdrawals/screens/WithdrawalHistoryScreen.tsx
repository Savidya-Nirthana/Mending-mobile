import { FlashList } from '@shopify/flash-list';
import type { JSX } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { AllowanceRow, type AllowanceListItem } from '@/features/earnings';
import { colors, spacing } from '@/shared/theme';
import {
  Banner,
  Chip,
  EmptyState,
  ErrorState,
  Header,
  Loader,
  Screen,
  SyncStatusPill,
  TableEmptyRow,
} from '@/shared/ui';

import { WithdrawalFilterChips } from '../components/WithdrawalFilterChips';
import { WithdrawalSummaryCards } from '../components/WithdrawalSummaryCards';
import { WithdrawalTableHeader, WithdrawalTableRow } from '../components/WithdrawalTable';
import {
  useWithdrawalHistoryViewModel,
  type WithdrawalRow,
} from '../hooks/useWithdrawalHistoryViewModel';

export interface WithdrawalHistoryScreenProps {
  /** The Withdraw tab's first screen (requests off): no back button. */
  isTabRoot?: boolean;
}

function keyExtractor(item: WithdrawalRow): string {
  return item.id;
}

function expenseKeyExtractor(item: AllowanceListItem): string {
  return item.id;
}

function renderRow({ item }: { item: WithdrawalRow }): JSX.Element {
  return (
    <WithdrawalTableRow
      date={item.dateLabel}
      reference={item.reference}
      account={item.accountLabel}
      amount={item.amountLabel}
      status={item.status}
      statusLabel={item.statusLabel}
      last={item.isLast}
      testID={`withdrawal-row-${item.id}`}
    />
  );
}

function renderExpenseRow({ item }: { item: AllowanceListItem }): JSX.Element {
  return (
    <AllowanceRow
      expenseNumber={item.expenseNumber}
      date={item.date}
      amount={item.amount}
      status={item.status}
      paymentMethod={item.paymentMethod}
      givenAtLabel={item.givenAtLabel}
      referenceNumber={item.referenceNumber}
      notes={item.notes}
      testID={`withdrawal-expense-row-${item.id}`}
    />
  );
}

/** Withdrawal history (E 5.5): totals, status filters, payouts table, and daily expense payouts. */
export default function WithdrawalHistoryScreen({
  isTabRoot = false,
}: WithdrawalHistoryScreenProps): JSX.Element {
  const viewModel = useWithdrawalHistoryViewModel({ isTabRoot });
  const { state, syncPill } = viewModel;
  const isExpenses = viewModel.payoutCategory === 'expenses';

  const categoryBar = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
    >
      {viewModel.categoryOptions.map((option) => (
        <Chip
          key={option.value}
          label={option.label}
          selected={option.value === viewModel.payoutCategory}
          onPress={() => {
            viewModel.selectPayoutCategory(option.value);
          }}
          testID={`payout-category-${option.value}`}
        />
      ))}
    </ScrollView>
  );

  return (
    <Screen
      bottomInset={false}
      header={
        <Header
          title="Withdrawals"
          subtitle={viewModel.subtitle}
          onBack={viewModel.goBack}
          right={
            <SyncStatusPill
              status={syncPill.status}
              pendingCount={syncPill.pendingCount}
              failedCount={syncPill.failedCount}
              onPress={viewModel.openSyncCenter}
            />
          }
        />
      }
    >
      {state === 'loading' ? <Loader fullScreen label="Loading your payouts" /> : null}
      {state === 'waitingForNetwork' ? (
        <EmptyState
          icon="cloud-off"
          title="You're offline"
          body="Your payouts will load when you're back online."
        />
      ) : null}
      {state === 'error' ? (
        <ErrorState message={viewModel.loadError?.message} onRetry={viewModel.retry} />
      ) : null}
      {state === 'ready' && !isExpenses ? (
        <FlashList
          data={viewModel.rows}
          renderItem={renderRow}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={viewModel.isRefreshing}
              onRefresh={viewModel.refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {viewModel.refreshFailed && viewModel.isOnline ? (
                <Banner
                  variant="alert"
                  tone="warning"
                  message="Couldn't refresh. Showing your saved withdrawals."
                />
              ) : null}
              {categoryBar}
              <WithdrawalSummaryCards
                withdrawn={viewModel.withdrawnLabel}
                pending={viewModel.pendingLabel}
              />
              <WithdrawalFilterChips
                options={viewModel.filterOptions}
                selected={viewModel.selectedFilter}
                onSelect={viewModel.selectFilter}
              />
              <WithdrawalTableHeader />
            </View>
          }
          ListEmptyComponent={
            <TableEmptyRow message={viewModel.emptyMessage} testID="withdrawals-empty" />
          }
        />
      ) : null}
      {state === 'ready' && isExpenses ? (
        <FlashList
          data={viewModel.expenseItems}
          renderItem={renderExpenseRow}
          keyExtractor={expenseKeyExtractor}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={viewModel.isRefreshing}
              onRefresh={viewModel.refresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            <View style={styles.expenseHeader}>
              {viewModel.refreshFailed && viewModel.isOnline ? (
                <Banner
                  variant="alert"
                  tone="warning"
                  message="Couldn't refresh. Showing your saved daily expenses."
                />
              ) : null}
              {categoryBar}
              <WithdrawalSummaryCards
                withdrawn={viewModel.expensesReceivedLabel}
                pending={viewModel.expensesPendingLabel}
                withdrawnTitle="Received"
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chips}
              >
                {viewModel.expenseFilterOptions.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    selected={option.value === viewModel.selectedExpenseFilter}
                    onPress={() => {
                      viewModel.selectExpenseFilter(option.value);
                    }}
                    testID={`withdrawal-expense-filter-${option.value}`}
                  />
                ))}
              </ScrollView>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="inbox"
              title={viewModel.expenseEmptyMessage}
              body="Daily expenses your admin pays out will appear here with payment details."
            />
          }
          testID="withdrawals-expenses-list"
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  // The chips' 16 dp gap continues into the table card, whose header is the last child here.
  listHeader: { gap: spacing.lg },
  expenseHeader: { gap: spacing.lg, marginBottom: spacing.lg },
  chips: { gap: spacing.sm },
});
