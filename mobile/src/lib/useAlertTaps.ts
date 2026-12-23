import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { alertPath, alertsOn, checkAlerts } from './alerts';
import { isWeb } from './api';

/** Opens the product of a tapped alert, also when the tap started the app. `ready` once someone is signed in. */
function usePhoneAlertTaps(ready: boolean) {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || !response) return;
    const { identifier, content } = response.notification.request;
    if (opened.current === identifier) return;
    opened.current = identifier;
    Notifications.clearLastNotificationResponse();
    router.push(alertPath(content.data?.url));
  }, [ready, response, router]);
  useEffect(() => {
    if (ready) alertsOn().then((on) => (on ? checkAlerts({ quiet: true }) : undefined)).catch(() => {});
  }, [ready]);
}

export const useAlertTaps = isWeb ? (_ready: boolean) => {} : usePhoneAlertTaps;
