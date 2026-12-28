import { useEffect, useId, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import { EASE_SMOOTH, useReducedMotion } from '@/lib/motion';

const DOT_RINGS = [
  { radius: 58, count: 28, minDot: 0.7, maxDot: 1.9, phase: 0 },
  { radius: 66, count: 34, minDot: 0.65, maxDot: 2.35, phase: 1.1 },
  { radius: 74, count: 40, minDot: 0.55, maxDot: 1.65, phase: 2.4 },
] as const;

const DOT_CANVAS = 176;
const DOT_CENTER = DOT_CANVAS / 2;

/**
 * Smooth, liquid monochrome glass orb (strictly grayscale) paired with the
 * signature counter-rotating halftone dot-matrix rings layered over its rim.
 * - Idle: silky drifting radial clouds + gentle orbiting dot waves.
 * - Pressed: sphere compresses and dot rings cinch smoothly inward.
 * - Triggered (pulseToken): rings bloom outward with a crisp echo ripple.
 */
export function OrbAura({
  size = 138,
  darkSurface = true,
  tone,
  showDots = false,
  dotColor,
  pressed = false,
  pulseToken = 0,
}: {
  size?: number;
  /** True when rendered on a dark card surface (e.g. light-mode hero / share card). */
  darkSurface?: boolean;
  /** Render the orb as luminous pearl (light) or smoked obsidian (dark). */
  tone?: 'pearl' | 'obsidian';
  /** Layer the wave-modulated halftone dot-matrix orbital rings over/around the orb. */
  showDots?: boolean;
  /** Optional override color for the halftone orbital dots. */
  dotColor?: string;
  pressed?: boolean;
  pulseToken?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const idHalo = `halo_${uid}`;
  const idBody = `body_${uid}`;
  const idBounce = `bounce_${uid}`;
  const idSpec = `spec_${uid}`;
  const idRim = `rim_${uid}`;
  const idCloudA = `cloudA_${uid}`;
  const idCloudB = `cloudB_${uid}`;
  const idCloudC = `cloudC_${uid}`;

  const resolvedTone = tone ?? (darkSurface ? 'pearl' : 'obsidian');
  const isPearl = resolvedTone === 'pearl';
  const reduced = useReducedMotion();

  const [spinA] = useState(() => new Animated.Value(0));
  const [spinB] = useState(() => new Animated.Value(0));
  const [breathe] = useState(() => new Animated.Value(0));
  const [pressScale] = useState(() => new Animated.Value(1));
  const [dotContract] = useState(() => new Animated.Value(1));
  const [rippleScale] = useState(() => new Animated.Value(0.9));
  const [rippleOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduced) {
      spinA.setValue(0);
      spinB.setValue(0);
      breathe.setValue(0);
      return;
    }

    const loopA = Animated.loop(
      Animated.timing(spinA, {
        toValue: 1,
        duration: 16000,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    const loopB = Animated.loop(
      Animated.timing(spinB, {
        toValue: 1,
        duration: 22000,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    const breatheLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 3200,
          easing: EASE_SMOOTH,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 3200,
          easing: EASE_SMOOTH,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );

    loopA.start();
    loopB.start();
    breatheLoop.start();
    return () => {
      loopA.stop();
      loopB.stop();
      breatheLoop.stop();
    };
  }, [breathe, reduced, spinA, spinB]);

  useEffect(() => {
    if (reduced) {
      pressScale.setValue(1);
      dotContract.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.timing(pressScale, {
        toValue: pressed ? 0.9 : 1,
        duration: pressed ? 160 : 280,
        easing: EASE_SMOOTH,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(dotContract, {
        toValue: pressed ? 0.86 : 1,
        duration: pressed ? 160 : 280,
        easing: EASE_SMOOTH,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [dotContract, pressScale, pressed, reduced]);

  useEffect(() => {
    if (reduced || pulseToken === 0) return;

    rippleScale.setValue(0.88);
    rippleOpacity.setValue(0.4);
    pressScale.setValue(0.91);
    dotContract.setValue(0.88);

    Animated.parallel([
      Animated.sequence([
        Animated.timing(pressScale, {
          toValue: 1.09,
          duration: 180,
          easing: EASE_SMOOTH,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pressScale, {
          toValue: 1,
          duration: 280,
          easing: EASE_SMOOTH,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
      Animated.sequence([
        Animated.timing(dotContract, {
          toValue: 1.12,
          duration: 180,
          easing: EASE_SMOOTH,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(dotContract, {
          toValue: 1,
          duration: 300,
          easing: EASE_SMOOTH,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
      Animated.timing(rippleScale, {
        toValue: 1.44,
        duration: 480,
        easing: EASE_SMOOTH,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(rippleOpacity, {
        toValue: 0,
        duration: 480,
        easing: EASE_SMOOTH,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [dotContract, pressScale, pulseToken, reduced, rippleOpacity, rippleScale]);

  const rotateA = spinA.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const rotateB = spinB.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });
  const auraScale = breathe.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1.05],
  });

  // Matches visual diameter of the original r=52 in 140 viewBox.
  const sphereSize = Math.round(size * (106 / 140));
  const haloColor = darkSurface ? '#f0f0f0' : '#000000';

  // Strictly monochrome silky glass gradients.
  const bodyCore = isPearl ? '#f7f7f7' : '#262626';
  const bodyMid = isPearl ? '#e0e0e0' : '#181818';
  const bodyDeep = isPearl ? '#b0b0b0' : '#0c0c0c';
  const bodyEdge = isPearl ? '#8a8a8a' : '#070707';

  const specColor = isPearl ? '#ffffff' : '#b8b8b8';
  const cloudLight = isPearl ? '#ffffff' : '#a8a8a8';
  const cloudShade = isPearl ? '#7a7a7a' : '#4a4a4a';
  const bounceColor = isPearl ? '#ffffff' : '#858585';
  const rimBright = isPearl ? '#ffffff' : '#cfcfcf';

  const resolvedDotColor = dotColor ?? (darkSurface ? '#f0f0f0' : '#1a1a1a');
  const dotSize = Math.round(size * (DOT_CANVAS / 158));

  return (
    <View pointerEvents="none" style={[styles.wrap, { width: size, height: size }]}>
      {/* Outward tactile echo ripple */}
      <Animated.View
        style={[
          styles.echo,
          {
            width: sphereSize,
            height: sphereSize,
            borderRadius: sphereSize / 2,
            borderColor: rimBright,
            opacity: rippleOpacity,
            transform: [{ scale: rippleScale }],
          },
        ]}
      />

      {/* Subtle ambient glow (light halo on dark card, soft shadow cushion on light card) */}
      <Animated.View
        style={[
          styles.layer,
          {
            width: size,
            height: size,
            transform: [{ scale: auraScale }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 140 140">
          <Defs>
            <RadialGradient id={idHalo} cx="50%" cy="54%" r="48%">
              <Stop
                offset="52%"
                stopColor={haloColor}
                stopOpacity={darkSurface ? '0.24' : '0.16'}
              />
              <Stop
                offset="78%"
                stopColor={haloColor}
                stopOpacity={darkSurface ? '0.08' : '0.05'}
              />
              <Stop offset="100%" stopColor={haloColor} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="70" cy="70" r="70" fill={`url(#${idHalo})`} />
        </Svg>
      </Animated.View>

      {/* Clipped liquid-silk monochrome sphere */}
      <Animated.View
        style={[
          styles.sphereClip,
          {
            width: sphereSize,
            height: sphereSize,
            borderRadius: sphereSize / 2,
            transform: [{ scale: pressScale }],
          },
        ]}
      >
        {/* Base deep radial shading */}
        <Svg width={sphereSize} height={sphereSize} viewBox="0 0 100 100" style={styles.fill}>
          <Defs>
            <RadialGradient id={idBody} cx="42%" cy="32%" r="74%">
              <Stop offset="0%" stopColor={bodyCore} stopOpacity="1" />
              <Stop offset="48%" stopColor={bodyMid} stopOpacity="1" />
              <Stop offset="82%" stopColor={bodyDeep} stopOpacity="1" />
              <Stop offset="100%" stopColor={bodyEdge} stopOpacity="1" />
            </RadialGradient>
            {/* Soft lower-right bounce light inside the glass */}
            <RadialGradient id={idBounce} cx="76%" cy="84%" r="52%">
              <Stop
                offset="0%"
                stopColor={bounceColor}
                stopOpacity={isPearl ? '0.42' : '0.26'}
              />
              <Stop offset="100%" stopColor={bounceColor} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="50" fill={`url(#${idBody})`} />
          <Circle cx="50" cy="50" r="50" fill={`url(#${idBounce})`} />
        </Svg>

        {/* Soft orbiting internal silk cloud A */}
        <Animated.View
          style={[
            styles.fill,
            {
              transform: [{ rotate: rotateA }],
            },
          ]}
        >
          <Svg width={sphereSize} height={sphereSize} viewBox="0 0 100 100">
            <Defs>
              <RadialGradient id={idCloudA} cx="50%" cy="50%" r="50%">
                <Stop
                  offset="0%"
                  stopColor={cloudLight}
                  stopOpacity={isPearl ? '0.48' : '0.28'}
                />
                <Stop
                  offset="55%"
                  stopColor={cloudLight}
                  stopOpacity={isPearl ? '0.16' : '0.09'}
                />
                <Stop offset="100%" stopColor={cloudLight} stopOpacity="0" />
              </RadialGradient>
              <RadialGradient id={idCloudB} cx="50%" cy="50%" r="50%">
                <Stop
                  offset="0%"
                  stopColor={cloudShade}
                  stopOpacity={isPearl ? '0.26' : '0.32'}
                />
                <Stop offset="100%" stopColor={cloudShade} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Ellipse cx="26" cy="24" rx="46" ry="38" fill={`url(#${idCloudA})`} />
            <Ellipse cx="80" cy="76" rx="42" ry="36" fill={`url(#${idCloudB})`} />
          </Svg>
        </Animated.View>

        {/* Soft counter-orbiting internal mist cloud B */}
        <Animated.View
          style={[
            styles.fill,
            {
              transform: [{ rotate: rotateB }],
            },
          ]}
        >
          <Svg width={sphereSize} height={sphereSize} viewBox="0 0 100 100">
            <Defs>
              <RadialGradient id={idCloudC} cx="50%" cy="50%" r="50%">
                <Stop
                  offset="0%"
                  stopColor={cloudLight}
                  stopOpacity={isPearl ? '0.34' : '0.2'}
                />
                <Stop offset="100%" stopColor={cloudLight} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Ellipse cx="78" cy="26" rx="40" ry="32" fill={`url(#${idCloudC})`} />
          </Svg>
        </Animated.View>

        {/* Top-left soft specular cushion + delicate Fresnel glass rim */}
        <Svg width={sphereSize} height={sphereSize} viewBox="0 0 100 100" style={styles.fill}>
          <Defs>
            <RadialGradient id={idSpec} cx="32%" cy="16%" r="44%">
              <Stop
                offset="0%"
                stopColor={specColor}
                stopOpacity={isPearl ? '0.68' : '0.26'}
              />
              <Stop offset="65%" stopColor={specColor} stopOpacity="0.04" />
              <Stop offset="100%" stopColor={specColor} stopOpacity="0" />
            </RadialGradient>
            <LinearGradient id={idRim} x1="0" y1="0" x2="1" y2="1">
              <Stop
                offset="0%"
                stopColor={rimBright}
                stopOpacity={isPearl ? '0.85' : '0.52'}
              />
              <Stop
                offset="45%"
                stopColor={rimBright}
                stopOpacity={isPearl ? '0.12' : '0.06'}
              />
              <Stop
                offset="100%"
                stopColor={rimBright}
                stopOpacity={isPearl ? '0.42' : '0.3'}
              />
            </LinearGradient>
          </Defs>
          <Ellipse cx="38" cy="18" rx="34" ry="20" fill={`url(#${idSpec})`} />
          <Circle
            cx="50"
            cy="50"
            r="49.2"
            fill="none"
            stroke={`url(#${idRim})`}
            strokeWidth="1.4"
          />
        </Svg>
      </Animated.View>

      {/* Previous signature halftone dot-matrix wave rings layered on top of the blob */}
      {showDots ? (
        <Animated.View
          style={[
            styles.layer,
            {
              width: dotSize,
              height: dotSize,
              transform: [{ scale: dotContract }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.layer,
              {
                width: dotSize,
                height: dotSize,
                transform: [{ rotate: rotateA }],
              },
            ]}
          >
            <Svg
              width={dotSize}
              height={dotSize}
              viewBox={`0 0 ${DOT_CANVAS} ${DOT_CANVAS}`}
            >
              {DOT_RINGS.slice(0, 2).map((ring, rIdx) =>
                Array.from({ length: ring.count }, (_, i) => {
                  const angle = (i / ring.count) * Math.PI * 2;
                  const wave = (Math.sin(angle * 2 + ring.phase) + 1) / 2;
                  const dotR = ring.minDot + wave * (ring.maxDot - ring.minDot);
                  const opacity = 0.14 + wave * 0.5;
                  const cx = DOT_CENTER + Math.cos(angle) * ring.radius;
                  const cy = DOT_CENTER + Math.sin(angle) * ring.radius;
                  return (
                    <Circle
                      key={`a-${rIdx}-${i}`}
                      cx={cx}
                      cy={cy}
                      r={dotR}
                      fill={resolvedDotColor}
                      fillOpacity={opacity}
                    />
                  );
                }),
              )}
            </Svg>
          </Animated.View>

          <Animated.View
            style={[
              styles.layer,
              {
                width: dotSize,
                height: dotSize,
                transform: [{ rotate: rotateB }],
              },
            ]}
          >
            <Svg
              width={dotSize}
              height={dotSize}
              viewBox={`0 0 ${DOT_CANVAS} ${DOT_CANVAS}`}
            >
              {(() => {
                const ring = DOT_RINGS[2];
                return Array.from({ length: ring.count }, (_, i) => {
                  const angle = (i / ring.count) * Math.PI * 2;
                  const wave = (Math.cos(angle * 3 + ring.phase) + 1) / 2;
                  const dotR = ring.minDot + wave * (ring.maxDot - ring.minDot);
                  const opacity = 0.1 + wave * 0.36;
                  const cx = DOT_CENTER + Math.cos(angle) * ring.radius;
                  const cy = DOT_CENTER + Math.sin(angle) * ring.radius;
                  return (
                    <Circle
                      key={`b-${i}`}
                      cx={cx}
                      cy={cy}
                      r={dotR}
                      fill={resolvedDotColor}
                      fillOpacity={opacity}
                    />
                  );
                });
              })()}
            </Svg>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sphereClip: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  echo: {
    position: 'absolute',
    borderWidth: 1.5,
  },
});
