import * as Haptics from 'expo-haptics';
import { useMemo } from 'react';

import { useStore } from '@/store';

function safely(run: () => Promise<unknown>) {
  run().catch(() => {
    // Haptics are an enhancement, never a requirement.
  });
}

export function useHaptics() {
  const { state } = useStore();
  const enabled = state.settings.haptics;

  return useMemo(
    () => ({
      select() {
        if (!enabled) return;
        safely(() => Haptics.selectionAsync());
      },
      soft() {
        if (!enabled) return;
        safely(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft));
      },
      light() {
        if (!enabled) return;
        safely(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
      },
      success() {
        if (!enabled) return;
        safely(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
      },
      warning() {
        if (!enabled) return;
        safely(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
      },
    }),
    [enabled],
  );
}
