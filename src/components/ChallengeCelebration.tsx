import { useEffect, useState } from 'react';
import { Animated, Modal, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, Polygon, RadialGradient, Stop, Circle } from 'react-native-svg';

import type { ChallengeBadgeTier } from '@/lib/challengeBadges';
import { EASE_SMOOTH, useReducedMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import { AnimatedFlame, FLAME_ORANGE } from './AnimatedFlame';
import { AppText } from './AppText';
import { Button, TextButton } from './Button';
import { ChallengeBadge, ChallengeStamp } from './ChallengeBadge';
import { Icon } from './Icon';

const CONFETTI_LOTTIE = require('../../assets/lottie/confetti.json');

let NativeLottieView: typeof import('lottie-react-native').default | null = null;
if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    NativeLottieView = require('lottie-react-native').default;
  } catch {
    NativeLottieView = null;
  }
}

export type CelebrationMode = 'daily' | 'unlock' | 'smashed' | 'back_on_track';

/**
 * Full-screen dramatic dark-ember celebration modal inspired by top streak &
 * badge unlock screens:
 * - `daily`: glowing orange sunburst rays + giant streak day + 7-day capsule strip
 * - `unlock` / `smashed`: rotating rays + sculpted 3D badge emblem + stamp preview
 * - `back_on_track`: calm centered recovery number + capsule strip
 */
export function ChallengeCelebration({
  visible,
  mode,
  dayNumber,
  streak,
  tier,
  checkedDays,
  onShare,
  onClose,
}: {
  visible: boolean;
  mode: CelebrationMode;
  dayNumber: number;
  streak: number;
  tier: ChallengeBadgeTier;
  checkedDays: Set<number>;
  onShare: () => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [heroScale] = useState(() => new Animated.Value(0.65));
  const [fadeIn] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) return;
    if (reduced) {
      heroScale.setValue(1);
      fadeIn.setValue(1);
      return;
    }
    heroScale.setValue(0.62);
    fadeIn.setValue(0);
    Animated.parallel([
      Animated.spring(heroScale, {
        toValue: 1,
        friction: 6,
        tension: 75,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(fadeIn, {
        toValue: 1,
        duration: 380,
        easing: EASE_SMOOTH,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [fadeIn, heroScale, reduced, visible]);

  if (!visible) return null;

  const isBadgeMode = mode === 'unlock' || mode === 'smashed';
  const accent = isBadgeMode ? tier.accent : FLAME_ORANGE;

  // Compute the 7-day window surrounding `dayNumber` for the clean capsule strip.
  const winStart = Math.max(1, Math.min(15, Math.floor((dayNumber - 1) / 7) * 7 + 1));
  const weekDays = Array.from({ length: 7 }, (_, i) => winStart + i);

  const heading =
    mode === 'smashed'
      ? 'Challenge\nSmashed!'
      : mode === 'unlock'
        ? `${tier.name}\nunlocked!`
        : mode === 'back_on_track'
          ? 'Back on track'
          : `Day ${dayNumber} locked in`;

  const sub =
    mode === 'smashed'
      ? '21 straight days. You outlasted Jan 12 and forged the habit.'
      : mode === 'unlock'
        ? tier.subtitle
        : mode === 'back_on_track'
          ? 'One small step restarts your flame.'
          : dayNumber === 12
            ? "You beat Quitter's Day. Keep rolling to 21."
            : `${streak} ${streak === 1 ? 'day' : 'days'} streak and climbing.`;

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <SafeAreaView style={styles.screen} edges={['top', 'bottom', 'left', 'right']}>
        {/* Ambient radial ember glow + diagonal dramatic rays */}
        <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="celGlow" cx="50%" cy="38%" r="58%">
              <Stop offset="0%" stopColor={accent} stopOpacity="0.46" />
              <Stop offset="48%" stopColor={accent} stopOpacity="0.14" />
              <Stop offset="100%" stopColor="#0b0b0b" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="50%" cy="38%" r="65%" fill="url(#celGlow)" />
          {!isBadgeMode ? (
            <>
              <Polygon points="0,0 160,0 50,380 0,320" fill={accent} fillOpacity="0.06" />
              <Polygon points="400,0 240,0 350,380 400,320" fill={accent} fillOpacity="0.06" />
            </>
          ) : null}
        </Svg>

        {/* Bundled Lottie confetti burst */}
        {Platform.OS !== 'web' && NativeLottieView && !reduced ? (
          <View pointerEvents="none" style={styles.confettiBox}>
            <NativeLottieView
              source={CONFETTI_LOTTIE}
              autoPlay
              loop={false}
              speed={0.95}
              style={styles.confettiAnim}
            />
          </View>
        ) : null}

        <Animated.View style={[styles.body, { opacity: fadeIn }]}>
          <View style={styles.eyebrowPill}>
            <AppText variant="eyebrow" style={{ color: isBadgeMode ? tier.accentLight : '#ffd2af' }}>
              {mode === 'unlock' || mode === 'smashed'
                ? 'NEW BADGE & STAMP'
                : mode === 'back_on_track'
                  ? 'STREAK RESTARTED'
                  : 'OUTLAST JAN 12'}
            </AppText>
          </View>

          {/* Centerpiece: sculpted emblem OR glowing flame + giant day number */}
          <Animated.View style={[styles.centerpiece, { transform: [{ scale: heroScale }] }]}>
            {isBadgeMode ? (
              <ChallengeBadge tier={tier} size={136} rays />
            ) : (
              <View style={styles.flameHero}>
                <AnimatedFlame size={70} active />
                <AppText variant="hero" style={styles.bigDayNum}>
                  {dayNumber}
                </AppText>
              </View>
            )}
          </Animated.View>

          <AppText variant="displaySmall" style={styles.title}>
            {heading}
          </AppText>
          <AppText variant="body" style={styles.subtitle}>
            {sub}
          </AppText>

          {/* Earned visual hashtag stamp */}
          <View style={styles.stampHolder}>
            <ChallengeStamp tier={tier} />
          </View>

          {/* Clean 7-day capsule strip (no messy wrapped grid) */}
          <View style={styles.weekStripCard}>
            <View style={styles.weekStripRow}>
              {weekDays.map((d) => {
                const done = checkedDays.has(d);
                const isCurrent = d === dayNumber;
                const isWall = d === 12;
                return (
                  <View key={d} style={styles.capCol}>
                    <AppText
                      variant="label"
                      style={{
                        fontSize: 10,
                        color: isWall ? FLAME_ORANGE : 'rgba(245,245,245,0.6)',
                      }}
                    >
                      D{d}
                    </AppText>
                    <View
                      style={[
                        styles.capDot,
                        {
                          backgroundColor: isCurrent
                            ? accent
                            : done
                              ? '#f5f5f5'
                              : 'rgba(255,255,255,0.1)',
                          borderColor: isWall && !done ? FLAME_ORANGE : 'transparent',
                          borderWidth: isWall && !done ? 1.5 : 0,
                        },
                      ]}
                    >
                      {done ? (
                        <Icon
                          name="check"
                          size={13}
                          color={isCurrent ? '#ffffff' : '#121212'}
                          strokeWidth={2.8}
                        />
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </Animated.View>

        <View style={styles.footer}>
          <Button
            label={isBadgeMode ? 'Share badge' : 'Share check-in'}
            variant="inverted"
            icon={<Icon name="share" size={16} color={colors.strong} strokeWidth={2.3} />}
            onPress={onShare}
          />
          <TextButton label="Continue" tone="onInk" onPress={onClose} style={styles.skipBtn} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0c0c0c',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  confettiBox: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    top: -120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confettiAnim: {
    width: 340,
    height: 340,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  eyebrowPill: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 8,
  },
  centerpiece: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    minHeight: 150,
  },
  flameHero: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  bigDayNum: {
    fontSize: 78,
    lineHeight: 84,
    color: '#ffffff',
    fontVariant: ['tabular-nums'],
  },
  title: {
    color: '#f5f5f5',
    textAlign: 'center',
  },
  subtitle: {
    color: 'rgba(245, 245, 245, 0.72)',
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 22,
  },
  stampHolder: {
    marginTop: 6,
  },
  weekStripCard: {
    marginTop: 14,
    width: '100%',
    maxWidth: 360,
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  weekStripRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  capCol: {
    flex: 1,
    alignItems: 'center',
    gap: 7,
  },
  capDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
    gap: 10,
    paddingBottom: 18,
    paddingTop: 12,
  },
  skipBtn: {
    opacity: 0.8,
  },
});
