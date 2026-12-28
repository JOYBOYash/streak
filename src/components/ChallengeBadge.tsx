import { useEffect, useId, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import type { ChallengeBadgeTier } from '@/lib/challengeBadges';
import { useReducedMotion } from '@/lib/motion';
import { AppText } from './AppText';

/**
 * Faceted geometric rank emblem inspired by competitive tier crests
 * (Bronze Novice -> Silver Cruiser -> Flame Wall Breaker -> Gold Pro -> Legend).
 */
export function ChallengeBadge({
  tier,
  size = 84,
  locked = false,
  rays = false,
}: {
  tier: ChallengeBadgeTier;
  size?: number;
  locked?: boolean;
  /** Shows rotating radial sunburst light rays behind the emblem (used on celebration screen). */
  rays?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const idMain = `bg_${uid}`;
  const idShade = `sh_${uid}`;
  const idGlow = `gl_${uid}`;
  const reduced = useReducedMotion();
  const [spin] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!rays || reduced) {
      spin.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 24000,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [rays, reduced, spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const cTop = locked ? '#4a4a4a' : tier.accentLight;
  const cMid = locked ? '#2c2c2c' : tier.accent;
  const cDark = locked ? '#1a1a1a' : tier.accentDark;
  const cRim = locked ? '#525252' : tier.rim;
  const raySize = Math.round(size * 2.1);

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      {rays && !locked ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.rayLayer,
            {
              width: raySize,
              height: raySize,
              transform: [{ rotate }],
            },
          ]}
        >
          <Svg width={raySize} height={raySize} viewBox="0 0 200 200">
            <Defs>
              <RadialGradient id={idGlow} cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor={tier.accent} stopOpacity="0.48" />
                <Stop offset="55%" stopColor={tier.accent} stopOpacity="0.14" />
                <Stop offset="100%" stopColor={tier.accent} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx="100" cy="100" r="98" fill={`url(#${idGlow})`} />
            {Array.from({ length: 12 }, (_, i) => {
              const a1 = ((i * 30 - 6) * Math.PI) / 180;
              const a2 = ((i * 30 + 6) * Math.PI) / 180;
              const x1 = 100 + Math.cos(a1) * 96;
              const y1 = 100 + Math.sin(a1) * 96;
              const x2 = 100 + Math.cos(a2) * 96;
              const y2 = 100 + Math.sin(a2) * 96;
              return (
                <Polygon
                  key={i}
                  points={`100,100 ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`}
                  fill={tier.accentLight}
                  fillOpacity="0.13"
                />
              );
            })}
          </Svg>
        </Animated.View>
      ) : null}

      <Svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        style={locked ? styles.lockedSvg : undefined}
      >
        <Defs>
          <LinearGradient id={idMain} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={cTop} />
            <Stop offset="52%" stopColor={cMid} />
            <Stop offset="100%" stopColor={cDark} />
          </LinearGradient>
          <LinearGradient id={idShade} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={cRim} stopOpacity="0.85" />
            <Stop offset="100%" stopColor={cDark} stopOpacity="0.9" />
          </LinearGradient>
        </Defs>

        {tier.id === 'novice' ? (
          <>
            {/* Bold single bronze chevron */}
            <Path
              d="M 16 26 L 50 52 L 84 26 L 84 48 L 50 78 L 16 48 Z"
              fill={`url(#${idMain})`}
              stroke={cRim}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <Path
              d="M 50 52 L 84 26 L 84 48 L 50 78 Z"
              fill="#000000"
              fillOpacity="0.18"
            />
          </>
        ) : null}

        {tier.id === 'cruiser' ? (
          <>
            {/* Winged brushed-silver double chevron */}
            <Path
              d="M 12 20 L 34 38 L 50 28 L 66 38 L 88 20 L 82 54 L 50 84 L 18 54 Z"
              fill={`url(#${idMain})`}
              stroke={cRim}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <Path
              d="M 28 48 L 50 66 L 72 48 L 70 58 L 50 76 L 30 58 Z"
              fill={`url(#${idShade})`}
              fillOpacity="0.85"
            />
          </>
        ) : null}

        {tier.id === 'breaker' ? (
          <>
            {/* Blazing Quitter's Day flame shield */}
            <Path
              d="M 14 22 L 50 12 L 86 22 L 82 58 L 50 88 L 18 58 Z"
              fill={`url(#${idMain})`}
              stroke={cRim}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <Path
              d="M 50 24 C 54 34, 68 40, 68 54 C 68 65, 60 72, 50 72 C 40 72, 32 65, 32 54 C 32 45, 37 40, 41 37 C 40 43, 43 46, 45 46 C 44 37, 46 30, 50 24 Z"
              fill={locked ? '#666666' : '#FFFFFF'}
              fillOpacity={locked ? 0.45 : 0.92}
            />
          </>
        ) : null}

        {tier.id === 'pro' ? (
          <>
            {/* Faceted gold crowned crest */}
            <Path
              d="M 10 24 L 30 40 L 50 18 L 70 40 L 90 24 L 84 56 L 50 86 L 16 56 Z"
              fill={`url(#${idMain})`}
              stroke={cRim}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <Path
              d="M 50 18 L 70 40 L 90 24 L 84 56 L 50 86 Z"
              fill="#000000"
              fillOpacity="0.14"
            />
            <Polygon
              points="50,38 56,52 50,68 44,52"
              fill={locked ? '#555555' : '#FFFFFF'}
              fillOpacity={locked ? 0.4 : 0.9}
            />
          </>
        ) : null}

        {tier.id === 'legend' ? (
          <>
            {/* Multi-wing diamond-ignited Legend crest */}
            <Path
              d="M 6 24 L 26 32 L 50 10 L 74 32 L 94 24 L 86 58 L 50 90 L 14 58 Z"
              fill={`url(#${idMain})`}
              stroke={cRim}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <Path
              d="M 20 34 L 50 56 L 80 34 L 74 52 L 50 74 L 26 52 Z"
              fill={locked ? '#444444' : '#FFFFFF'}
              fillOpacity={locked ? 0.35 : 0.92}
            />
            <Polygon
              points="50,22 60,38 50,52 40,38"
              fill={locked ? '#666666' : '#FFD166'}
            />
          </>
        ) : null}
      </Svg>
    </View>
  );
}

/**
 * Visual hashtag stamp backed by flame rays + sculpted badge emblem
 * (replaces the old flat orange pill on celebration and share cards!).
 */
export function ChallengeStamp({
  tier,
  label,
  compact = false,
}: {
  tier: ChallengeBadgeTier;
  label?: string;
  compact?: boolean;
}) {
  const display = label ?? tier.tag;
  return (
    <View
      style={[
        styles.stampWrap,
        compact && styles.stampCompact,
        {
          backgroundColor: 'rgba(18, 18, 18, 0.86)',
          borderColor: tier.accent,
          ...(Platform.OS === 'web'
            ? ({ boxShadow: `0 6px 20px ${tier.glow}` } as object)
            : {
                shadowColor: tier.accent,
                shadowOpacity: 0.45,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 3 },
              }),
        },
      ]}
    >
      <View style={styles.stampGlow} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 180 44" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={`st_${tier.id}`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor={tier.accent} stopOpacity="0.34" />
              <Stop offset="55%" stopColor={tier.accent} stopOpacity="0.1" />
              <Stop offset="100%" stopColor={tier.accent} stopOpacity="0.26" />
            </LinearGradient>
          </Defs>
          <Path d="M 0 0 H 180 V 44 H 0 Z" fill={`url(#st_${tier.id})`} />
        </Svg>
      </View>

      <ChallengeBadge tier={tier} size={compact ? 22 : 28} />
      <AppText
        variant="eyebrow"
        style={[
          styles.stampText,
          compact && styles.stampTextCompact,
          { color: tier.accentLight },
        ]}
      >
        {display}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  rayLayer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedSvg: {
    opacity: 0.42,
  },
  stampWrap: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  stampCompact: {
    gap: 6,
    paddingLeft: 6,
    paddingRight: 11,
    paddingVertical: 4,
  },
  stampGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  stampText: {
    letterSpacing: 1,
    fontSize: 11.5,
  },
  stampTextCompact: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
});
