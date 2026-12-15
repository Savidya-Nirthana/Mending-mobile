import { Image } from 'expo-image';
import type { JSX } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, sizes, spacing } from '@/shared/theme';
import { AppText, Banner, Card, Icon, SectionHeader, StatTile } from '@/shared/ui';
import { formatCount } from '@/shared/utils/number';

import type { ProgressCounts } from '../domain/taskRules';
import type { TaskReview } from '../types';

export interface TaskFact {
  /** List key when labels can repeat; defaults to the label. */
  id?: string;
  label: string;
  value: string;
  /** Red value, e.g. an overdue due date. */
  isAlert?: boolean;
  /** Optional tap handler (e.g., open Daily expenses payment details). */
  onPress?: () => void;
  testID?: string;
}

export interface TaskFactsCardProps {
  /** "Mending". */
  title: string;
  facts: readonly TaskFact[];
  testID?: string;
}

/** The work and its label / value rows (E 3.2): Location, Due, Style, Sizes. */
export function TaskFactsCard({ title, facts, testID }: TaskFactsCardProps): JSX.Element {
  return (
    <Card testID={testID}>
      <AppText variant="heading" style={styles.factsTitle}>
        {title}
      </AppText>
      {facts.map((fact) => {
        const content = (
          <>
            <AppText variant="body" color="textSecondary">
              {fact.label}
            </AppText>
            <View style={styles.factValueWrap}>
              <AppText
                variant="bodyStrong"
                color={fact.isAlert ? 'danger' : fact.onPress ? 'primaryStrong' : 'textPrimary'}
                align="right"
                numberOfLines={2}
                style={styles.factValue}
              >
                {fact.value}
              </AppText>
              {fact.onPress ? <Icon name="chevron-right" size="sm" color="primaryStrong" /> : null}
            </View>
          </>
        );
        if (fact.onPress) {
          return (
            <Pressable
              key={fact.id ?? fact.label}
              onPress={fact.onPress}
              accessibilityRole="button"
              accessibilityLabel={`${fact.label}: ${fact.value}. View payment details.`}
              testID={fact.testID}
              style={styles.factRow}
            >
              {content}
            </Pressable>
          );
        }
        return (
          <View key={fact.id ?? fact.label} style={styles.factRow} testID={fact.testID}>
            {content}
          </View>
        );
      })}
    </Card>
  );
}

export interface TaskInstructionsProps {
  text: string;
}

/** The assigner's note in the amber box (E 3.2). */
export function TaskInstructions({ text }: TaskInstructionsProps): JSX.Element {
  return <Banner tone="warning" icon={null} title="Instructions" message={text} />;
}

export interface TaskPhotosProps {
  /** Photo URLs (the submitted tally sheet). */
  photos: readonly string[];
}

/** Photo tiles (E 3.2). The backend keeps one photo per task: the signed tally sheet. */
export function TaskPhotos({ photos }: TaskPhotosProps): JSX.Element {
  return (
    <View style={styles.photoRow}>
      {photos.map((uri) => (
        <View key={uri} style={styles.photoTile}>
          <Icon name="image" size="lg" color="textPlaceholder" />
          <Image
            source={{ uri }}
            style={styles.photoImage}
            contentFit="cover"
            accessibilityLabel="Submitted tally sheet photo"
          />
        </View>
      ))}
    </View>
  );
}

export interface TaskProgressTilesProps {
  counts: ProgressCounts;
}

function countLabel(value: number | null): string {
  return value === null ? '–' : formatCount(value);
}

/**
 * "My progress" (E 3.2): submitted and approved pieces. Done is hidden after review, because the
 * review replaces the submitted count; the designed Rework and Rejected tiles have no data.
 */
export function TaskProgressTiles({ counts }: TaskProgressTilesProps): JSX.Element {
  return (
    <View>
      <SectionHeader title="My progress" style={styles.progressTitle} />
      <View style={styles.tiles}>
        {counts.done === null ? null : (
          <StatTile label="Done" value={countLabel(counts.done)} tone="brand" size="md" />
        )}
        <StatTile label="Accepted" value={countLabel(counts.accepted)} tone="success" size="md" />
      </View>
    </View>
  );
}

export interface TaskReviewNoticeProps {
  review: TaskReview;
  isSample?: boolean;
}

/** The supervisor's review: how many pieces were accepted (or sample approval), and their note. */
export function TaskReviewNotice({ review, isSample = false }: TaskReviewNoticeProps): JSX.Element {
  const count = review.acceptedQuantity;
  const summary = isSample
    ? 'Sample job reviewed by admin.'
    : `${formatCount(count)} ${count === 1 ? 'piece' : 'pieces'} accepted.`;
  return (
    <Banner
      tone="success"
      icon="check"
      title={isSample ? 'Reviewed by admin' : 'Reviewed by your supervisor'}
      message={review.notes ? `${summary}\n${review.notes}` : summary}
    />
  );
}

const styles = StyleSheet.create({
  factsTitle: { marginBottom: spacing.sm },
  factRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs + spacing.xxs,
  },
  factValueWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginLeft: spacing.lg,
    gap: spacing.xxs,
  },
  factValue: { flexShrink: 1 },
  photoRow: { flexDirection: 'row', gap: spacing.md - spacing.xxs },
  photoTile: {
    width: sizes.photoTile,
    height: sizes.photoTile,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoImage: { ...StyleSheet.absoluteFill },
  progressTitle: { marginBottom: spacing.md },
  tiles: { flexDirection: 'row', gap: spacing.sm },
});
