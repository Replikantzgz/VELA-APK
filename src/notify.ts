import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

let ready = false;
export async function ensureNotifications(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('vela-signals', { name: 'Señales de la IA', importance: Notifications.AndroidImportance.HIGH });
    let p = await Notifications.getPermissionsAsync();
    if (!p.granted) p = await Notifications.requestPermissionsAsync();
    ready = p.granted;
  } catch { ready = false; }
  return ready;
}
export async function notify(title: string, body: string) {
  try {
    if (!ready && !(await ensureNotifications())) return;
    await Notifications.scheduleNotificationAsync({ content: { title, body, ...(Platform.OS === 'android' ? { channelId: 'vela-signals' } : {}) } as any, trigger: null });
  } catch {}
}
