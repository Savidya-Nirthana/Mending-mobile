import { FlashList } from '@shopify/flash-list';
import type { JSX } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/shared/theme';
import {
  AppText,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Header,
  Loader,
  Screen,
  SyncStatusPill,
} from '@/shared/ui';

import { AllowanceRow } from '../components/AllowanceRow';
import { useAllowancesViewModel, type AllowanceListItem } from '../hooks/useAllowancesViewModel';

function keyExtractor(item: AllowanceListItem): string {
  return item.id;
}

function renderItem({ item }: { item: AllowanceListItem }): JSX.Element {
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
      testID={`allowance-row-${item.id}`}
    />
  );
}

/** Daily expenses, newest first (GET /employee/expenses). */
export default function AllowancesScreen(): JSX.Element {
  const viewModel = useAllowancesViewModel();
  const { syncPill } = viewModel;

  const header = (
    <Header
      title="Daily expenses"
      subtitle="Daily expense payouts from your admin"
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
  );

  if (viewModel.state !== 'ready') {
    return (
      <Screen header={header} bottomInset={false}>
        {viewModel.state === 'loading' ? <Loader fullScreen /> : null}
        {viewModel.state === 'waitingForNetwork' ? (
          <EmptyState
            icon="cloud-off"
            title="You're offline"
            body="Your daily expenses will load when you're back online."
          />
        ) : null}
        {viewModel.state === 'error' ? (
          <ErrorState message={viewModel.loadError?.message} onRetry={viewModel.retry} />
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen header={header} bottomInset={false}>
      <FlashList
        data={viewModel.items}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <View style={styles.summaryRow}>
              <Card style={styles.summaryCard} testID="allowances-received-total">
                <AppText variant="caption" color="textSecondary">
                  Received
                </AppText>
                <AppText variant="cardTitle" color="success" numberOfLines={1} adjustsFontSizeToFit>
                  {viewModel.receivedTotalLabel}
                </AppText>
              </Card>
              <Card style={styles.summaryCard} testID="allowances-pending-total">
                <AppText variant="caption" color="textSecondary">
                  Pending
                </AppText>
                <AppText
                  variant="cardTitle"
                  color="warningText"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {viewModel.pendingTotalLabel}
                </AppText>
              </Card>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
            >
              {viewModel.filterOptions.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={option.value === viewModel.selectedFilter}
                  onPress={() => {
                    viewModel.selectFilter(option.value);
                  }}
                  testID={`allowances-filter-${option.value}`}
                />
              ))}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="inbox" title={viewModel.emptyTitle} body={viewModel.emptyBody} />
        }
        refreshControl={
          <RefreshControl
            refreshing={viewModel.isRefreshing}
            onRefresh={viewModel.refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        testID="allowances-list"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: { paddingHorizontal: spacing.xl, paddingVertical: spacing.lg },
  listHeader: { gap: spacing.lg, marginBottom: spacing.lg },
  summaryRow: { flexDirection: 'row', gap: spacing.md },
  summaryCard: { flex: 1, paddingVertical: spacing.md, paddingHorizontal: spacing.md },
  chips: { gap: spacing.sm },
});
