import type { StreakWidgetProps } from './StreakWidget.types';

/**
 * Web and fallback implementation. Native builds resolve
 * `StreakWidget.ios.tsx` or `StreakWidget.android.tsx` instead.
 */
const StreakWidget = {
  updateSnapshot(_props: StreakWidgetProps) {
    // Widgets only exist in native builds.
  },
  updateTimeline(_entries: { date: Date; props: StreakWidgetProps }[]) {
    // Timelines are iOS-only.
  },
  reload() {
    // Nothing to reload outside a native build.
  },
};

export default StreakWidget;
