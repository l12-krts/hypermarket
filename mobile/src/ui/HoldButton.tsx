import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Platform, Pressable, StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useI18n } from '@/lib/i18n';
import { Icon, type IconName } from './Icon';

/** Hold to confirm: it fills up while held. With a screen reader it asks instead. */
export function HoldButton({ icon, label, question, holdMs = 1000, onConfirm }: { icon: IconName; label: string; question: string; holdMs?: number; onConfirm(): void }) {
  const { t } = useI18n();
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reader = useRef(false);
  const k = useSharedValue(0);
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then((on) => { reader.current = on; });
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', (on) => { reader.current = on; });
    return () => {
      clearTimeout(timer.current);
      sub.remove();
    };
  }, []);
  const stop = () => {
    clearTimeout(timer.current);
    setHolding(false);
    k.value = withTiming(0, { duration: 180 });
  };
  const start = () => {
    if (reader.current) return;
    setHolding(true);
    k.value = withTiming(1, { duration: holdMs, easing: Easing.linear });
    timer.current = setTimeout(() => {
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      stop();
      onConfirm();
    }, holdMs);
  };
  const ask = () => {
    if (!reader.current) return;
    Alert.alert(question, undefined, [{ text: t('common.cancel'), style: 'cancel' }, { text: t('list.delete'), style: 'destructive', onPress: onConfirm }]);
  };
  const fill = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - k.value) * 48 }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPressIn={start} onPressOut={stop} onPress={ask} style={styles.button}>
      <Animated.View style={[styles.fill, fill]} />
      <Icon name={icon} size={22} color={holding ? '#ffffff' : '#b3260e'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#fbe3dc', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  fill: { ...StyleSheet.absoluteFill, backgroundColor: '#e8553a' },
});
