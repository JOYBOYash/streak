import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { radii } from '@/theme/tokens';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Icon } from './Icon';

const GUIDE_STEPS = [
  {
    num: '1',
    title: 'Name the chain',
    detail: 'Pick one routine like Morning, Study, or Clean up.',
    visual: 'name' as const,
  },
  {
    num: '2',
    title: 'Snap task blocks',
    detail: 'Add one small step per block. Keep each simple.',
    visual: 'task' as const,
  },
  {
    num: '3',
    title: 'Drag to connect',
    detail: 'Hold the left grip and slide any block up or down.',
    visual: 'drag' as const,
  },
  {
    num: '4',
    title: 'Add rules & breaks',
    detail: 'Snap an If / Else rule (e.g. 30m → Next, else +15m) or a Break.',
    visual: 'rule' as const,
  },
];

export function ChainGuideSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { colors } = useTheme();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="How chains work"
      description="Simple to smart in 4 steps."
      scroll
    >
      <View style={styles.list}>
        {GUIDE_STEPS.map((step, idx) => (
          <View key={step.num} style={styles.stepRow}>
            <View style={styles.leftTrack}>
              <View
                style={[
                  styles.numBadge,
                  {
                    backgroundColor: idx === 0 ? colors.ink : colors.tile,
                    borderColor: idx === 0 ? colors.ink : colors.borderStrong,
                  },
                ]}
              >
                <AppText
                  variant="baseStrong"
                  tone={idx === 0 ? 'onInk' : 'strong'}
                >
                  {step.num}
                </AppText>
              </View>
              {idx < GUIDE_STEPS.length - 1 ? (
                <View style={[styles.connector, { backgroundColor: colors.borderStrong }]} />
              ) : null}
            </View>

            <View
              style={[
                styles.stepCard,
                squircle(radii.row),
                { backgroundColor: colors.panel, borderColor: colors.border },
              ]}
            >
              <View style={styles.stepText}>
                <AppText variant="cardTitle">{step.title}</AppText>
                <AppText variant="base" tone="muted" style={styles.stepDetail}>
                  {step.detail}
                </AppText>
              </View>

              <MiniVisual kind={step.visual} />
            </View>
          </View>
        ))}
      </View>

      <Button label="Start building" onPress={onClose} style={styles.cta} />
    </BottomSheet>
  );
}

function MiniVisual({ kind }: { kind: 'name' | 'task' | 'drag' | 'rule' }) {
  const { colors } = useTheme();

  if (kind === 'name') {
    return (
      <View style={[styles.miniBox, { backgroundColor: colors.tile }]}>
        <Icon name="chain" size={16} color={colors.strong} strokeWidth={2.2} />
      </View>
    );
  }

  if (kind === 'task') {
    return (
      <View style={styles.miniStack}>
        <View style={[styles.miniBrick, { backgroundColor: colors.ink }]} />
        <View
          style={[
            styles.miniBrick,
            { backgroundColor: colors.tile, borderColor: colors.borderStrong, borderWidth: 1 },
          ]}
        />
      </View>
    );
  }

  if (kind === 'drag') {
    return (
      <View style={[styles.miniBox, { backgroundColor: colors.tile }]}>
        <Icon name="grip" size={16} color={colors.strong} strokeWidth={2.2} />
      </View>
    );
  }

  return (
    <View style={[styles.miniBox, { backgroundColor: colors.tile }]}>
      <Icon name="branch" size={17} color={colors.strong} strokeWidth={2.2} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
    marginTop: 4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  leftTrack: {
    alignItems: 'center',
    width: 28,
  },
  numBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connector: {
    width: 2,
    flex: 1,
    marginTop: 4,
    borderRadius: 1,
  },
  stepCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stepText: {
    flex: 1,
    gap: 2,
  },
  stepDetail: {
    lineHeight: 19,
  },
  miniBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniStack: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  miniBrick: {
    width: 30,
    height: 11,
    borderRadius: 4,
  },
  miniRule: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniRuleText: {
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.6,
  },
  cta: {
    marginTop: 18,
    marginBottom: 4,
  },
});
