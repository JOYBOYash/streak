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

const DEPTH: Record<AppScheme, Record<DepthLevel, DepthSpec>> = {
  light: {
    card: {
      boxShadow: '0 1px 2px rgba(74, 70, 60, 0.04), 0 10px 24px rgba(74, 70, 60, 0.07)',
      color: '#4a463c',
      opacity: 0.07,
      radius: 18,
      offsetY: 9,
      elevation: 3,
    },
    raised: {
      boxShadow: '0 2px 4px rgba(74, 70, 60, 0.05), 0 15px 32px rgba(74, 70, 60, 0.09)',
      color: '#4a463c',
      opacity: 0.09,
      radius: 24,
      offsetY: 12,
      elevation: 5,
    },
    hero: {
      boxShadow: '0 2px 4px rgba(74, 70, 60, 0.05), 0 22px 44px rgba(74, 70, 60, 0.11)',
      color: '#4a463c',
      opacity: 0.11,
      radius: 32,
      offsetY: 18,
      elevation: 8,
    },
    float: {
      boxShadow: '0 2px 6px rgba(74, 70, 60, 0.06), 0 16px 34px rgba(74, 70, 60, 0.15)',
      color: '#4a463c',
      opacity: 0.15,
      radius: 26,
      offsetY: 14,
      elevation: 12,
    },
    sheet: {
      boxShadow: '0 -12px 40px rgba(74, 70, 60, 0.18)',
      color: '#4a463c',
      opacity: 0.18,
      radius: 30,
      offsetY: -12,
      elevation: 20,
    },
    button: {
      boxShadow: '0 1px 2px rgba(74, 70, 60, 0.08), 0 6px 14px rgba(74, 70, 60, 0.12)',
      color: '#4a463c',
      opacity: 0.12,
      radius: 10,
      offsetY: 5,
      elevation: 3,
    },
    segment: {
      boxShadow: '0 1px 3px rgba(74, 70, 60, 0.1)',
      color: '#4a463c',
      opacity: 0.1,
      radius: 6,
      offsetY: 2,
      elevation: 2,
    },
  },
  dark: {
    card: {
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.22), 0 12px 28px rgba(0, 0, 0, 0.3)',
      color: '#000000',
      opacity: 0.3,
      radius: 22,
      offsetY: 10,
      elevation: 4,
    },
    raised: {
      boxShadow: '0 2px 4px rgba(0, 0, 0, 0.25), 0 16px 34px rgba(0, 0, 0, 0.36)',
      color: '#000000',
      opacity: 0.36,
      radius: 28,
      offsetY: 14,
      elevation: 7,
    },
    hero: {
      boxShadow: '0 2px 4px rgba(0, 0, 0, 0.26), 0 24px 48px rgba(0, 0, 0, 0.42)',
      color: '#000000',
      opacity: 0.42,
      radius: 36,
      offsetY: 20,
      elevation: 10,
    },
    float: {
      boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3), 0 18px 38px rgba(0, 0, 0, 0.45)',
      color: '#000000',
      opacity: 0.45,
      radius: 28,
      offsetY: 16,
      elevation: 14,
    },
    sheet: {
      boxShadow: '0 -12px 44px rgba(0, 0, 0, 0.5)',
      color: '#000000',
      opacity: 0.5,
      radius: 32,
      offsetY: -12,
      elevation: 22,
    },
    button: {
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.25), 0 8px 18px rgba(0, 0, 0, 0.3)',
      color: '#000000',
      opacity: 0.3,
      radius: 12,
      offsetY: 6,
      elevation: 4,
    },
    segment: {
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.3)',
      color: '#000000',
      opacity: 0.3,
      radius: 6,
      offsetY: 2,
      elevation: 2,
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
