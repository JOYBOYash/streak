import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextStyle } from 'react-native';

import { RESOLUTION_SUGGESTIONS } from '@/lib/challenge';
import { CHALLENGE_BADGES } from '@/lib/challengeBadges';
import { useHaptics } from '@/lib/haptics';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { fonts, radii } from '@/theme/tokens';
import { AnimatedFlame, FLAME_ORANGE } from './AnimatedFlame';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button, TextButton } from './Button';
import { ChallengeBadge } from './ChallengeBadge';
import { PressableScale } from './PressableScale';

const NO_WEB_OUTLINE = (
  Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0 } : null
) as unknown as TextStyle | null;

export function ChallengeInviteSheet({
  visible,
  onJoin,
  onDismiss,
}: {
  visible: boolean;
  onJoin: (resolution: string) => void;
  onDismiss: () => void;
}) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [resolution, setResolution] = useState('');

  const canJoin = resolution.trim().length > 0;
  const previewBadges = CHALLENGE_BADGES.filter((b) =>
    ['novice', 'breaker', 'legend'].includes(b.id),
  );

  return (
    <BottomSheet visible={visible} onClose={onDismiss} scroll>
      <View style={styles.wrap}>
        {/* Dark-ember stage matching the full Challenge flow */}
        <View style={[styles.hero, squircle(24)]}>
          <View style={styles.badgePill}>
            <AnimatedFlame size={14} active />
            <AppText variant="eyebrow" style={{ color: '#ffd2af', fontSize: 10 }}>
              JAN 1 – JAN 21 · 21 DAYS
            </AppText>
          </View>

          <AppText variant="displaySmall" style={styles.heroTitle}>
            Outlast Jan 12.
          </AppText>
          <AppText variant="base" style={styles.heroCopy}>
            Jan 12 is Quitter&apos;s Day. Pick one habit, check in with a daily selfie for 21
            days, and unlock a stronger badge &amp; stamp every week.
          </AppText>

          {/* Clean 3-milestone badge roadmap */}
          <View style={styles.milestoneRow}>
            {previewBadges.map((tier, idx) => (
              <View key={tier.id} style={styles.milestoneItem}>
                <ChallengeBadge tier={tier} size={42} />
                <AppText variant="label" style={styles.milestoneTitle}>
                  {tier.name}
                </AppText>
                <AppText
                  variant="label"
                  style={{
                    fontSize: 9.5,
                    color: idx === 1 ? FLAME_ORANGE : 'rgba(245,245,245,0.5)',
                  }}
                >
                  {tier.id === 'breaker' ? 'Jan 12' : `Day ${tier.minDays}`}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.form}>
          <AppText variant="eyebrow" tone="faint">
            YOUR ONE RESOLUTION
          </AppText>
          <TextInput
            value={resolution}
            onChangeText={(text) => setResolution(text.replace(/\n/g, ' '))}
            placeholder="e.g. Run 2 km every day"
            placeholderTextColor={colors.faint}
            selectionColor={colors.strong}
            maxLength={64}
            accessibilityLabel="Your daily challenge resolution"
            style={[
              styles.input,
              squircle(16),
              NO_WEB_OUTLINE,
              {
                backgroundColor: colors.panel,
                borderColor: colors.borderStrong,
                color: colors.strong,
              },
            ]}
          />

          <View style={styles.chips}>
            {RESOLUTION_SUGGESTIONS.map((item) => {
              const selected = resolution === item;
              return (
                <PressableScale
                  key={item}
                  onPress={() => {
                    haptics.select();
                    setResolution(item);
                  }}
                  accessibilityRole="button"
                  scaleTo={0.95}
                  style={[
                    styles.chip,
                    squircle(radii.pill),
                    {
                      backgroundColor: selected ? colors.ink : colors.tile,
                      borderColor: selected ? colors.ink : colors.border,
                    },
                  ]}
                >
                  <AppText variant="label" tone={selected ? 'onInk' : 'muted'}>
                    {item}
                  </AppText>
                </PressableScale>
              );
            })}
          </View>
        </View>

        <View style={styles.footer}>
          <Button
            label="Join challenge"
            disabled={!canJoin}
            onPress={() => {
              if (!canJoin) return;
              haptics.success();
              onJoin(resolution.trim());
            }}
          />
          <TextButton label="Maybe later" tone="muted" onPress={onDismiss} />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 18,
    paddingBottom: 6,
  },
  hero: {
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 26, 0.28)',
    padding: 20,
    gap: 10,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 107, 26, 0.16)',
  },
  heroTitle: {
    color: '#f5f5f5',
    marginTop: 2,
  },
  heroCopy: {
    color: 'rgba(245, 245, 245, 0.72)',
    lineHeight: 20,
  },
  milestoneRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  milestoneItem: {
    alignItems: 'center',
    gap: 4,
  },
  milestoneTitle: {
    color: '#f5f5f5',
    fontSize: 11,
  },
  form: {
    gap: 10,
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: StyleSheet.hairlineWidth,
  },
  footer: {
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
});
