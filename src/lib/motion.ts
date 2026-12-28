import { AccessibilityInfo, Easing } from 'react-native';
import { useEffect, useState } from 'react';

/**
 * Shared silky easing curves across the entire app so every press,
 * sheet, tab indicator, switch, and slider glides smoothly.
 */
export const EASE_SMOOTH = Easing.bezier(0.22, 1, 0.36, 1);
export const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1);
export const EASE_EXIT = Easing.bezier(0.4, 0, 1, 1);

export const MOTION_DURATION = {
  pressIn: 140,
  pressOut: 240,
  toggle: 260,
  tab: 320,
  enter: 380,
  exit: 220,
  progress: 420,
  sliderSnap: 220,
} as const;

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReduced(value);
      })
      .catch(() => {
        // Assume motion is fine when the platform does not answer.
      });

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (value) => setReduced(value),
    );

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
