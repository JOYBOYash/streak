import * as Notifications from 'expo-notifications';
import { router, usePathname } from 'expo-router';
import { addUserInteractionListener } from 'expo-widgets';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { syncReminders } from '@/lib/notifications';
import { buildReminderPlan } from '@/lib/reminders';
import { activeChain, focusTask, nextChainTask } from '@/lib/selectors';
import { syncWidget } from '@/lib/widgetSync';
import { useStore } from '@/store';
import type { PracticeState } from '@/store/types';

function hasFocusTarget(state: PracticeState) {
  if (state.activeSession) return true;
  const chain = activeChain(state);
  return Boolean((chain && nextChainTask(chain)) || focusTask(state));
}

export function AppEffects() {
  const { state, hydrated } = useStore();
  const latest = useRef(state);
  const pathname = usePathname();
  const path = useRef(pathname);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const styleId = 'streak-web-link-reset';
    if (document.getElementById(styleId)) return;
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent =
      'a, a:visited, a:hover, a:active, a:focus { color: inherit; text-decoration: none; outline-color: currentColor; }';
    document.head.appendChild(style);
  }, []);

  useEffect(() => {
    latest.current = state;
  });

  useEffect(() => {
    path.current = pathname;
  }, [pathname]);

  useEffect(() => {
    if (!hydrated || Platform.OS === 'web') return;

    const timer = setTimeout(() => {
      syncWidget(latest.current);
      void syncReminders(buildReminderPlan(latest.current));
    }, 850);

    return () => clearTimeout(timer);
  }, [state, hydrated]);

  useEffect(() => {
    if (!hydrated) return;

    const subscription = AppState.addEventListener('change', (status) => {
      if (status !== 'active') return;
      syncWidget(latest.current);
      void syncReminders(buildReminderPlan(latest.current));
    });

    return () => subscription.remove();
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated || Platform.OS === 'web') return;

    let active = true;

    function handle(response: Notifications.NotificationResponse | null) {
      if (!active || !response) return;

      // Consume the response once, even if onboarding is still in the way.
      Notifications.clearLastNotificationResponseAsync().catch(() => {
        // The response is already consumed.
      });

      if (!latest.current.onboarded) return;

      // A session is already in view; do not restart it from a reminder tap.
      if (path.current === '/focus') return;

      const data = response.notification.request.content.data;
      const screen = data && typeof data.screen === 'string' ? data.screen : null;
      if (screen === 'focus' && hasFocusTarget(latest.current)) {
        router.navigate('/focus');
      } else {
        router.navigate('/');
      }
    }

    Notifications.getLastNotificationResponseAsync()
      .then(handle)
      .catch(() => {
        // No pending response.
      });

    const subscription = Notifications.addNotificationResponseReceivedListener(handle);

    const widgetSub = addUserInteractionListener((event) => {
      if (event.source === 'StreakWidget' || event.source === 'StreakTicketWidget') {
        if (!latest.current.onboarded) return;
        if (path.current === '/focus') return;
        if (hasFocusTarget(latest.current)) {
          router.navigate('/focus');
        } else {
          router.navigate('/');
        }
      }
    });

    return () => {
      active = false;
      subscription.remove();
      widgetSub.remove();
    };
  }, [hydrated]);

  return null;
}
