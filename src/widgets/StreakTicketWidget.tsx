import type { StreakWidgetProps } from './StreakWidget.types';

/**
 * Web and fallback implementation. Native builds resolve
 * `StreakTicketWidget.ios.tsx` or `StreakTicketWidget.android.tsx` instead.
 */
const StreakTicketWidget = {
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

export default StreakTicketWidget;
