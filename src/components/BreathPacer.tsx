import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { useReducedMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import { AppText } from './AppText';

export function BreathPacer({ size = 52 }: { size?: number }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(0.84));
  const [phase, setPhase] = useState<'in' | 'out'>('in');

  useEffect(() => {
    if (reduced) {
      scale.setValue(1);
      return;
    }
    let mounted = true;

    function breatheIn() {
      if (!mounted) return;
      setPhase('in');
      Animated.timing(scale, {
        toValue: 1.1,
        duration: 4000,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (!finished || !mounted) return;
        setPhase('out');
        Animated.timing(scale, {
          toValue: 0.84,
          duration: 6000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }).start(({ finished: outFinished }) => {
          if (outFinished && mounted) breatheIn();
        });
      });
    }

    breatheIn();
    return () => {
      mounted = false;
      scale.stopAnimation();
    };
  }, [reduced, scale]);

  const label = phase === 'in' ? 'Breathe in' : 'Breathe out';

  return (
    <View style={styles.wrap} accessibilityLabel={label}>
      <View
        style={[
          styles.outer,
          {
            width: size + 20,
            height: size + 20,
            borderRadius: (size + 20) / 2,
            borderColor: colors.border,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.circle,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: colors.accentSoft,
              borderColor: colors.accent,
              transform: [{ scale }],
            },
          ]}
        />
      </View>
      <AppText variant="base" tone="faint" style={styles.label}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
  },
  outer: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    borderWidth: 1,
  },
  label: {
    marginTop: 8,
  },
});
