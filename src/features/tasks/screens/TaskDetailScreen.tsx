import { useLocalSearchParams } from 'expo-router';
import { useState, type JSX } from 'react';
import { Modal, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { TaskUploadNotice } from '@/features/submission';
import { colors, radius, spacing } from '@/shared/theme';
import {
  AppText,
  Banner,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Header,
  Loader,
  Screen,
  SyncStatusPill,
  TextField,
} from '@/shared/ui';

import {
  TaskFactsCard,
  TaskInstructions,
  TaskPhotos,
  TaskProgressTiles,
  TaskReviewNotice,
} from '../components/TaskDetailSections';
import { useTaskDetailViewModel } from '../hooks/useTaskDetailViewModel';

/** Task detail (E 3.2) with the backend's accept and photo-submit actions in the footer. */
export default function TaskDetailScreen(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const viewModel = useTaskDetailViewModel(id);
  const { task, upload, syncPill } = viewModel;
  const [showAcceptJobConfirm, setShowAcceptJobConfirm] = useState(false);
  const [showRejectJobModal, setShowRejectJobModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const header = (
    <Header
      title={viewModel.heading}
      subtitle={viewModel.customerName ?? undefined}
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

  if (!task) {
    return (
      <Screen header={header} bottomInset={false}>
        {viewModel.state === 'loading' ? <Loader fullScreen /> : null}
        {viewModel.state === 'waitingForNetwork' ? (
          <EmptyState
            icon="cloud-off"
            title="You're offline"
            body="This task will load when you're back online."
          />
        ) : null}
        {viewModel.state === 'error' ? (
          <ErrorState message={viewModel.loadError?.message} onRetry={viewModel.retry} />
        ) : null}
        {viewModel.state === 'notFound' ? (
          <EmptyState
            icon="search"
            title="Task not found"
            body="It may have been removed or reassigned."
            actionLabel="Back to tasks"
            onAction={viewModel.goBack}
            actionVariant="outline"
          />
        ) : null}
      </Screen>
    );
  }

  let footer: JSX.Element | undefined;
  if (viewModel.canAccept) {
    footer = (
      <Button
        title="Accept task"
        leftIcon="check"
        onPress={viewModel.accept}
        loading={viewModel.isAccepting}
        testID="task-accept"
      />
    );
  } else if (viewModel.canDecideSample) {
    footer = (
      <View style={styles.sampleFooterRow}>
        <Button
          title="Reject job"
          variant="danger"
          leftIcon="x"
          onPress={() => {
            setRejectReason('');
            setShowRejectJobModal(true);
          }}
          loading={viewModel.isRejectingSampleJob}
          disabled={viewModel.isAcceptingSampleJob}
          style={styles.sampleFooterButton}
          testID="sample-reject-job"
        />
        <Button
          title="Accept job"
          variant="primary"
          leftIcon="check"
          onPress={() => setShowAcceptJobConfirm(true)}
          loading={viewModel.isAcceptingSampleJob}
          disabled={viewModel.isRejectingSampleJob}
          style={styles.sampleFooterButton}
          testID="sample-accept-job"
        />
      </View>
    );
  } else if (upload?.status === 'failed' && (upload.canRetry || viewModel.canRetake)) {
    footer = (
      <View style={styles.footerButtons}>
        {upload.canRetry ? (
          <Button
            title="Retry upload"
            leftIcon="refresh-cw"
            onPress={viewModel.retryUpload}
            testID="task-retry-upload"
          />
        ) : null}
        {viewModel.canRetake ? (
          <Button
            title={task.type === 'SAMPLE' ? 'Submit again' : 'Take a new photo'}
            leftIcon={task.type === 'SAMPLE' ? 'send' : 'camera'}
            variant={upload.canRetry ? 'outline' : 'primary'}
            onPress={viewModel.completeTask}
            testID="task-retake"
          />
        ) : null}
      </View>
    );
  } else if (viewModel.canSubmit) {
    footer = (
      <Button
        title="Submit today's work"
        leftIcon={task.type === 'SAMPLE' ? 'send' : 'camera'}
        onPress={viewModel.completeTask}
        testID="task-complete"
      />
    );
  }

  return (
    <Screen
      scroll
      padded
      bottomInset={false}
      header={header}
      footer={footer}
      refreshControl={
        <RefreshControl
          refreshing={viewModel.isRefreshing}
          onRefresh={viewModel.refresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.content}>
        <TaskFactsCard title={task.title} facts={viewModel.facts} />
        {upload ? <TaskUploadNotice upload={upload} isOnline={viewModel.isOnline} /> : null}
        {viewModel.acceptError ? (
          <Banner variant="alert" tone="danger" message={viewModel.acceptError} />
        ) : null}
        {viewModel.sampleDecisionError ? (
          <Banner variant="alert" tone="danger" message={viewModel.sampleDecisionError} />
        ) : null}
        {viewModel.isAcceptQueued ? (
          <Banner
            variant="alert"
            tone="info"
            icon="cloud-off"
            message="Accepted on this device. It will sync when you're back online."
          />
        ) : null}
        {task.instructions ? <TaskInstructions text={task.instructions} /> : null}
        {viewModel.photos.length > 0 ? <TaskPhotos photos={viewModel.photos} /> : null}
        {viewModel.workSection ? (
          <TaskFactsCard
            title={viewModel.workSection.title}
            facts={viewModel.workSection.rows}
            testID="task-work-section"
          />
        ) : null}
        {viewModel.progress ? <TaskProgressTiles counts={viewModel.progress} /> : null}
        {task.review ? (
          <TaskReviewNotice review={task.review} isSample={task.type === 'SAMPLE'} />
        ) : null}
        {task.latestSubmission?.note && !task.review ? (
          <Banner
            tone="info"
            icon="message-square"
            title="Your note"
            message={task.latestSubmission.note}
          />
        ) : null}
        {viewModel.statusNote ? (
          <Banner
            variant="alert"
            tone={viewModel.statusNote.tone}
            message={viewModel.statusNote.message}
            testID="task-status-note"
          />
        ) : null}
      </View>

      <ConfirmDialog
        visible={showAcceptJobConfirm}
        title="Accept sample job?"
        message="This will update the admin dashboard so the admin can review and accept the quotation."
        confirmLabel="Accept job"
        loading={viewModel.isAcceptingSampleJob}
        onConfirm={() => {
          setShowAcceptJobConfirm(false);
          viewModel.acceptSampleJob();
        }}
        onCancel={() => setShowAcceptJobConfirm(false)}
        testID="sample-accept-confirm-dialog"
      />

      <Modal
        visible={showRejectJobModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!viewModel.isRejectingSampleJob) setShowRejectJobModal(false);
        }}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={viewModel.isRejectingSampleJob ? undefined : () => setShowRejectJobModal(false)}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
        >
          <Pressable
            style={styles.modalCard}
            onPress={() => undefined}
            testID="sample-reject-modal"
          >
            <AppText variant="heading">Reject sample job?</AppText>
            <AppText variant="body" color="textSecondary" style={styles.modalMessage}>
              Admin will see this rejection on the dashboard and review it before updating the
              quotation.
            </AppText>
            <View style={styles.modalInput}>
              <TextField
                label="Rejection reason (optional)"
                placeholder="e.g. Color mismatch or fabric issue..."
                value={rejectReason}
                onChangeText={setRejectReason}
                multiline
                maxLength={500}
                testID="sample-reject-reason-input"
              />
            </View>
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="secondary"
                size="md"
                onPress={() => setShowRejectJobModal(false)}
                disabled={viewModel.isRejectingSampleJob}
                style={styles.sampleFooterButton}
              />
              <Button
                title="Reject job"
                variant="danger"
                size="md"
                loading={viewModel.isRejectingSampleJob}
                onPress={() => {
                  setShowRejectJobModal(false);
                  viewModel.rejectSampleJob(rejectReason.trim() || undefined);
                }}
                style={styles.sampleFooterButton}
                testID="sample-reject-confirm"
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.lg },
  footerButtons: { gap: spacing.md + spacing.xxs },
  sampleFooterRow: { flexDirection: 'row', gap: spacing.md },
  sampleFooterButton: { flex: 1 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    alignSelf: 'stretch',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
  },
  modalMessage: { marginTop: spacing.sm },
  modalInput: { marginTop: spacing.lg },
  modalActions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
});
