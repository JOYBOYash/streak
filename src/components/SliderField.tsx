import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Platform,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type PanResponderInstance,
  type ViewStyle,
} from 'react-native';

import { EASE_SMOOTH, MOTION_DURATION, useReducedMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import { AppText } from './AppText';

const THUMB_SIZE = 28;
const TRACK_HEIGHT = 12;

export function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  formatValue,
  minLabel,
  maxLabel,
  accessibilityLabel,
  inverted = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
  minLabel?: string;
  maxLabel?: string;
  accessibilityLabel?: string;
  inverted?: boolean;
}) {
  const { colors, scheme } = useTheme();
  const reduced = useReducedMotion();

  const span = Math.max(1, max - min);
  const clampRatio = (raw: number) => Math.min(1, Math.max(0, raw));
  const valueToRatio = (v: number) => clampRatio((v - min) / span);

  const [trackWidth, setTrackWidth] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [previewValue, setPreviewValue] = useState<number | null>(null);
  const [webInputValue, setWebInputValue] = useState(value);
  const [progress] = useState(() => new Animated.Value(valueToRatio(value)));
  const [thumbScale] = useState(() => new Animated.Value(1));
  const [panResponder, setPanResponder] = useState<PanResponderInstance | null>(null);

  const widthRef = useRef(0);
  const draggingRef = useRef(false);
  const startRatioRef = useRef(valueToRatio(value));
  const committedRef = useRef(value);
  const lastPreviewRef = useRef(value);
  const minRef = useRef(min);
  const maxRef = useRef(max);
  const stepRef = useRef(step);
  const onChangeRef = useRef(onChange);
  const reducedRef = useRef(reduced);

  useEffect(() => {
    minRef.current = min;
    maxRef.current = max;
    stepRef.current = step;
    onChangeRef.current = onChange;
    reducedRef.current = reduced;
  }, [max, min, onChange, reduced, step]);

  // Smoothly ease to external value updates when not actively dragging.
  useEffect(() => {
    if (draggingRef.current) return;
    committedRef.current = value;
    lastPreviewRef.current = value;
    const target = clampRatio((value - min) / Math.max(1, max - min));
    if (reduced) {
      progress.setValue(target);
      return;
    }
    Animated.timing(progress, {
      toValue: target,
      duration: MOTION_DURATION.sliderSnap,
      easing: EASE_SMOOTH,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [max, min, progress, reduced, value]);

  const snapValue = (rawVal: number) => {
    const mn = minRef.current;
    const mx = maxRef.current;
    const s = stepRef.current;
    const snapped = Math.round((rawVal - mn) / s) * s + mn;
    return Math.min(mx, Math.max(mn, snapped));
  };

  const snapFromRatio = (ratio: number) => {
    const mn = minRef.current;
    const mx = maxRef.current;
    return snapValue(mn + clampRatio(ratio) * Math.max(1, mx - mn));
  };

  const animateThumb = (toValue: number) => {
    if (reducedRef.current) {
      thumbScale.setValue(toValue);
      return;
    }
    Animated.timing(thumbScale, {
      toValue,
      duration: toValue > 1 ? 140 : 220,
      easing: EASE_SMOOTH,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const commitValue = (nextVal: number) => {
    const snapped = snapValue(nextVal);
    const targetRatio = clampRatio(
      (snapped - minRef.current) / Math.max(1, maxRef.current - minRef.current),
    );
    draggingRef.current = false;
    setDragging(false);
    setPreviewValue(null);
    setWebInputValue(snapped);
    animateThumb(1);

    if (reducedRef.current) {
      progress.setValue(targetRatio);
    } else {
      Animated.timing(progress, {
        toValue: targetRatio,
        duration: MOTION_DURATION.sliderSnap,
        easing: EASE_SMOOTH,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    }

    if (snapped !== committedRef.current) {
      committedRef.current = snapped;
      lastPreviewRef.current = snapped;
      onChangeRef.current(snapped);
    }
  };

  // Native PanResponder using 100% GPU-composited transforms (no mid-drag parent re-renders!).
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const ratioFromEvent = (evt: GestureResponderEvent) => {
      const usable = Math.max(1, widthRef.current - THUMB_SIZE);
      const x = evt.nativeEvent.locationX - THUMB_SIZE / 2;
      return clampRatio(x / usable);
    };

    const emitPreviewOnly = (ratio: number) => {
      const snapped = snapFromRatio(ratio);
      if (snapped !== lastPreviewRef.current) {
        lastPreviewRef.current = snapped;
        setPreviewValue(snapped);
      }
      return snapped;
    };

    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        draggingRef.current = true;
        setDragging(true);
        animateThumb(1.18);

        const initial = ratioFromEvent(evt);
        startRatioRef.current = initial;
        progress.stopAnimation();
        progress.setValue(initial);
        emitPreviewOnly(initial);
      },
      onPanResponderMove: (_evt, gesture) => {
        const usable = Math.max(1, widthRef.current - THUMB_SIZE);
        const next = clampRatio(startRatioRef.current + gesture.dx / usable);
        progress.setValue(next);
        emitPreviewOnly(next);
      },
      onPanResponderRelease: (_evt, gesture) => {
        const usable = Math.max(1, widthRef.current - THUMB_SIZE);
        const next = clampRatio(startRatioRef.current + gesture.dx / usable);
        commitValue(minRef.current + next * Math.max(1, maxRef.current - minRef.current));
      },
      onPanResponderTerminate: () => {
        commitValue(lastPreviewRef.current);
      },
    });

    setPanResponder(responder);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, thumbScale]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const w = event.nativeEvent.layout.width;
    widthRef.current = w;
    setTrackWidth(w);
  };

  const shownValue = dragging && previewValue !== null ? previewValue : value;
  const display = formatValue ? formatValue(shownValue) : String(shownValue);
  const usableWidth = Math.max(0, trackWidth - THUMB_SIZE);

  // GPU-composited transforms (no layout width changes during drag!).
  const thumbX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, usableWidth],
  });

  const fillTranslateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-usableWidth / 2, 0],
  });

  const trackBg = inverted
    ? 'rgba(128, 128, 128, 0.36)'
    : scheme === 'dark'
      ? colors.tile
      : '#dcdcdc';
  const fillBg = inverted ? colors.onInk : colors.strong;
  const thumbBg = inverted ? colors.onInk : colors.strong;

  const currentRatio = valueToRatio(shownValue);

  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityValue={{ min, max, now: shownValue, text: display }}
      style={styles.wrap}
    >
      <View style={styles.head}>
        <AppText
          variant="label"
          tone={inverted ? 'onInk' : 'muted'}
          style={inverted ? styles.dimLabel : undefined}
        >
          {label}
        </AppText>
        <AppText variant="bodyStrong" tone={inverted ? 'onInk' : 'strong'} style={styles.value}>
          {display}
        </AppText>
      </View>

      <View
        onLayout={handleLayout}
        {...(Platform.OS !== 'web' && panResponder ? panResponder.panHandlers : {})}
        style={styles.touchArea}
      >
        {/* Background track */}
        <View
          pointerEvents="none"
          style={[styles.track, { backgroundColor: trackBg }]}
        />

        {/* GPU-composited fill bar */}
        <View pointerEvents="none" style={styles.fillMask}>
          <Animated.View
            style={[
              styles.fillBar,
              {
                backgroundColor: fillBg,
                transform:
                  trackWidth > 0
                    ? [{ translateX: fillTranslateX }, { scaleX: progress }]
                    : [{ scaleX: currentRatio }],
              },
            ]}
          />
        </View>

        {/* GPU-composited thumb */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              backgroundColor: thumbBg,
              transform: [
                {
                  translateX: trackWidth > 0 ? thumbX : 0,
                },
                { scale: thumbScale },
              ],
              ...(Platform.OS === 'web'
                ? ({
                    boxShadow:
                      scheme === 'dark'
                        ? '0 3px 10px rgba(0, 0, 0, 0.6)'
                        : '0 3px 10px rgba(0, 0, 0, 0.24)',
                  } as unknown as ViewStyle)
                : scheme === 'dark'
                  ? {
                      shadowColor: '#000000',
                      shadowOpacity: 0.55,
                      shadowRadius: 7,
                      shadowOffset: { width: 0, height: 3 },
                    }
                  : {
                      shadowColor: '#000000',
                      shadowOpacity: 0.24,
                      shadowRadius: 7,
                      shadowOffset: { width: 0, height: 3 },
                    }),
            },
          ]}
        />

        {/* Web: invisible native continuous range input for buttery 120Hz browser dragging */}
        {Platform.OS === 'web' ? (
          <input
            type="range"
            min={min}
            max={max}
            step="any"
            value={dragging ? webInputValue : value}
            aria-label={accessibilityLabel ?? label}
            onPointerDown={() => {
              draggingRef.current = true;
              setDragging(true);
              progress.stopAnimation();
              animateThumb(1.18);
            }}
            onInput={(e) => {
              const raw = parseFloat((e.currentTarget as HTMLInputElement).value);
              if (!Number.isFinite(raw)) return;
              const ratio = clampRatio((raw - min) / span);
              setWebInputValue(raw);
              progress.setValue(ratio);
              const snapped = snapValue(raw);
              if (snapped !== lastPreviewRef.current) {
                lastPreviewRef.current = snapped;
                setPreviewValue(snapped);
              }
            }}
            onChange={(e) => {
              const raw = parseFloat(e.currentTarget.value);
              if (!Number.isFinite(raw)) return;
              if (!draggingRef.current) {
                commitValue(raw);
              }
            }}
            onPointerUp={(e) => {
              const raw = parseFloat((e.currentTarget as HTMLInputElement).value);
              commitValue(Number.isFinite(raw) ? raw : lastPreviewRef.current);
            }}
            onPointerCancel={() => {
              commitValue(lastPreviewRef.current);
            }}
            onBlur={() => {
              if (draggingRef.current) {
                commitValue(lastPreviewRef.current);
              }
            }}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              opacity: 0,
              margin: 0,
              cursor: dragging ? 'grabbing' : 'grab',
              touchAction: 'none',
            }}
          />
        ) : null}
      </View>

      {minLabel || maxLabel ? (
        <View style={styles.ends}>
          <AppText variant="base" tone="faint">
            {minLabel ?? ''}
          </AppText>
          <AppText variant="base" tone="faint">
            {maxLabel ?? ''}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 2,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  value: {
    fontVariant: ['tabular-nums'],
  },
  dimLabel: {
    opacity: 0.72,
  },
  touchArea: {
    height: 44,
    justifyContent: 'center',
    position: 'relative',
  },
  track: {
    position: 'absolute',
    left: THUMB_SIZE / 2,
    right: THUMB_SIZE / 2,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
  },
  fillMask: {
    position: 'absolute',
    left: THUMB_SIZE / 2,
    right: THUMB_SIZE / 2,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    overflow: 'hidden',
  },
  fillBar: {
    width: '100%',
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
  },
  thumb: {
    position: 'absolute',
    left: 0,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
  },
  ends: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -4,
  },
});
