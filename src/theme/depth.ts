import { Platform, type ViewStyle } from 'react-native';

import type { AppScheme } from './tokens';

export type DepthLevel =
  | 'card'
  | 'raised'
  | 'hero'
  | 'float'
  | 'sheet'
  | 'button'
  | 'segment';

type DepthSpec = {
  boxShadow: string;
  color: string;
  opacity: number;
  radius: number;
  offsetY: number;
  elevation: number;
};

/**
 * Monochrome, low-stimulation depth. Cards lean on hairlines instead of
 * shadows; only floating chrome (tab bar, sheets) gets a soft neutral lift.
 */
const DEPTH: Record<AppScheme, Record<DepthLevel, DepthSpec>> = {
  light: {
    card: {
      boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
      color: '#000000',
      opacity: 0.05,
      radius: 8,
      offsetY: 2,
      elevation: 1,
    },
    raised: {
      boxShadow: '0 6px 20px rgba(0, 0, 0, 0.07)',
      color: '#000000',
      opacity: 0.08,
      radius: 14,
      offsetY: 5,
      elevation: 3,
    },
    hero: {
      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)',
      color: '#000000',
      opacity: 0.11,
      radius: 18,
      offsetY: 8,
      elevation: 5,
    },
    float: {
      boxShadow: '0 8px 28px rgba(0, 0, 0, 0.1)',
      color: '#000000',
      opacity: 0.1,
      radius: 20,
      offsetY: 8,
      elevation: 8,
    },
    sheet: {
      boxShadow: '0 -8px 32px rgba(0, 0, 0, 0.12)',
      color: '#000000',
      opacity: 0.12,
      radius: 24,
      offsetY: -8,
      elevation: 16,
    },
    button: {
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.08)',
      color: '#000000',
      opacity: 0.08,
      radius: 4,
      offsetY: 1,
      elevation: 1,
    },
    segment: {
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.08)',
      color: '#000000',
      opacity: 0.08,
      radius: 3,
      offsetY: 1,
      elevation: 1,
    },
  },
  dark: {
    card: {
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.3)',
      color: '#000000',
      opacity: 0.2,
      radius: 4,
      offsetY: 1,
      elevation: 0,
    },
    raised: {
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.4)',
      color: '#000000',
      opacity: 0.3,
      radius: 10,
      offsetY: 2,
      elevation: 1,
    },
    hero: {
      boxShadow: '0 2px 12px rgba(0, 0, 0, 0.45)',
      color: '#000000',
      opacity: 0.32,
      radius: 12,
      offsetY: 3,
      elevation: 1,
    },
    float: {
      boxShadow: '0 10px 32px rgba(0, 0, 0, 0.6)',
      color: '#000000',
      opacity: 0.55,
      radius: 20,
      offsetY: 8,
      elevation: 10,
    },
    sheet: {
      boxShadow: '0 -8px 36px rgba(0, 0, 0, 0.65)',
      color: '#000000',
      opacity: 0.6,
      radius: 24,
      offsetY: -8,
      elevation: 18,
    },
    button: {
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.35)',
      color: '#000000',
      opacity: 0.28,
      radius: 4,
      offsetY: 1,
      elevation: 1,
    },
    segment: {
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.35)',
      color: '#000000',
      opacity: 0.3,
      radius: 3,
      offsetY: 1,
      elevation: 1,
    },
  },
};

export const continuous: ViewStyle =
  Platform.OS === 'ios' ? { borderCurve: 'continuous' } : {};

export function squircle(radius: number): ViewStyle {
  return { borderRadius: radius, ...continuous };
}

export function depthStyle(scheme: AppScheme, level: DepthLevel = 'card'): ViewStyle {
  const spec = DEPTH[scheme][level];
  if (Platform.OS === 'web') {
    return { boxShadow: spec.boxShadow };
  }
  return {
    shadowColor: spec.color,
    shadowOpacity: spec.opacity,
    shadowRadius: spec.radius,
    shadowOffset: { width: 0, height: spec.offsetY },
    elevation: spec.elevation,
  };
}
