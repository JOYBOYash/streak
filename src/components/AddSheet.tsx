import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useHaptics } from '@/lib/haptics';
import { useStore } from '@/store';
import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';
import { radii } from '@/theme/tokens';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

const SPARK_TASKS: { label: string; icon: IconName; minutes: number }[] = [
  { label: 'Clear desk', icon: 'layout', minutes: 10 },
  { label: 'Reply to messages', icon: 'clock', minutes: 10 },
  { label: 'Study session', icon: 'book', minutes: 25 },
  { label: 'Quick reset', icon: 'sun', minutes: 5 },
];

export function AddSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { colors, scheme } = useTheme();
  const { actions } = useStore();
  const haptics = useHaptics();

  function openTask() {
    onClose();
    haptics.soft();
    router.push('/task/new');
  }

  function openChain() {
    onClose();
    haptics.soft();
    router.push('/chain/edit');
  }

  function quickStart(label: string, minutes: number) {
    onClose();
    haptics.success();
    const created = actions.addTask({ title: label, steps: [] });
    actions.setActiveChain(null);
    actions.setFocusTask(created.id);
    router.push({ pathname: '/focus', params: { minutes: String(minutes) } });
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Start something">
      <View style={styles.bentoRow}>
        <PressableScale
          onPress={openTask}
          accessibilityRole="button"
          accessibilityLabel="Add one task"
          style={[
            styles.bentoCard,
            squircle(radii.card),
            depthStyle(scheme, 'raised'),
            { backgroundColor: colors.ink, borderColor: colors.ink },
          ]}
          pressedStyle={styles.pressed}
          scaleTo={0.96}
        >
          <View style={[styles.bentoIcon, { backgroundColor: colors.onInk }]}>
            <Icon name="task" size={20} color={colors.ink} strokeWidth={2.1} />
          </View>
          <View style={styles.bentoText}>
            <AppText variant="cardTitle" tone="onInk">
              One task
            </AppText>
            <AppText variant="base" tone="onInk" style={styles.dimOnInk}>
              Focus now
            </AppText>
          </View>
        </PressableScale>

        <PressableScale
          onPress={openChain}
          accessibilityRole="button"
          accessibilityLabel="Build a chain"
          style={[
            styles.bentoCard,
            squircle(radii.card),
            depthStyle(scheme, 'card'),
            { backgroundColor: colors.panel, borderColor: colors.borderStrong },
          ]}
          pressedStyle={styles.pressed}
          scaleTo={0.96}
        >
          <View style={styles.miniChain}>
            <View style={[styles.miniNode, { backgroundColor: colors.strong }]} />
            <View style={[styles.miniLink, { backgroundColor: colors.borderStrong }]} />
            <View style={[styles.miniNode, { backgroundColor: colors.tile, borderColor: colors.borderStrong, borderWidth: 1 }]} />
            <View style={[styles.miniLink, { backgroundColor: colors.borderStrong }]} />
            <View style={[styles.miniNode, { backgroundColor: colors.tile, borderColor: colors.borderStrong, borderWidth: 1 }]} />
          </View>
          <View style={styles.bentoText}>
            <AppText variant="cardTitle">A chain</AppText>
            <AppText variant="base" tone="muted">
              Linked steps
            </AppText>
          </View>
        </PressableScale>
      </View>

      <AppText variant="eyebrow" tone="faint" style={styles.sparkHead}>
        INSTANT START
      </AppText>
      <View style={styles.sparkGrid}>
        {SPARK_TASKS.map((item) => (
          <PressableScale
            key={item.label}
            onPress={() => quickStart(item.label, item.minutes)}
            accessibilityRole="button"
            accessibilityLabel={`Start ${item.label} for ${item.minutes} minutes`}
            style={[
              styles.sparkPill,
              squircle(radii.pill),
              { backgroundColor: colors.tile, borderColor: colors.border },
            ]}
            pressedStyle={styles.pressed}
            scaleTo={0.95}
          >
            <Icon name={item.icon} size={14} color={colors.strong} strokeWidth={2} />
            <AppText variant="baseStrong" tone="strong" numberOfLines={1}>
              {item.label}
            </AppText>
            <AppText variant="base" tone="faint">
              {item.minutes}m
            </AppText>
          </PressableScale>
        ))}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  bentoRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  bentoCard: {
    flex: 1,
    minHeight: 138,
    padding: 18,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  bentoIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniChain: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
  },
  miniNode: {
    width: 14,
    height: 14,
    borderRadius: 5,
  },
  miniLink: {
    width: 10,
    height: 2,
    borderRadius: 1,
  },
  bentoText: {
    gap: 2,
  },
  dimOnInk: {
    opacity: 0.72,
  },
  sparkHead: {
    marginTop: 22,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sparkGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  sparkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: {
    opacity: 0.7,
  },
});
