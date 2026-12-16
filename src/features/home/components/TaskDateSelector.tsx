import type { JSX } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, sizes, spacing } from '@/shared/theme';
import { AppText, Icon } from '@/shared/ui';

export interface TaskDateSelectorProps {
  /** Selected date label, e.g. "Today · Wed 16 Dec". */
  label: string;
  onPress: () => void;
  testID?: string;
}

/** Dropdown trigger for switching the Home dashboard tasks between Today and the next 3 days. */
export function TaskDateSelector({
  label,
  onPress,
  testID = 'home-task-date-selector',
}: TaskDateSelectorProps): JSX.Element {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Filter tasks by date. Selected: ${label}`}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed ? styles.pressed : null]}
      testID={testID}
    >
      <View style={styles.left}>
        <Icon name="calendar" size="sm" color="primary" />
        <AppText variant="buttonSm" color="textPrimary" numberOfLines={1} style={styles.label}>
          {label}
        </AppText>
      </View>
      <Icon name="chevron-down" size="sm" color="textMuted" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: sizes.buttonSm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: sizes.borderWidth,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  left: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: spacing.sm },
  label: { marginLeft: spacing.sm, flexShrink: 1 },
});
