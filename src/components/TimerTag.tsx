import type { StyleProp, ViewStyle } from 'react-native';

import { AppText } from './AppText';

/** Quiet inline duration label. No pill, no badge. */
export function TimerTag({
  minutes,
  tone = 'quiet',
  style,
}: {
  minutes: number | null;
  tone?: 'quiet' | 'assigned';
  style?: StyleProp<ViewStyle>;
}) {
  if (!minutes) return null;

  return (
    <AppText
      variant={tone === 'assigned' ? 'baseStrong' : 'base'}
      tone={tone === 'assigned' ? 'strong' : 'faint'}
      style={style}
      numberOfLines={1}
    >
      {minutes} min
    </AppText>
  );
}
