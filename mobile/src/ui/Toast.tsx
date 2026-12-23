import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullWindowOverlay } from 'react-native-screens';
import { useTheme } from '@/theme/useTheme';
import { Icon, type IconName } from './Icon';
import { Press } from './Pressable';
import { Txt } from './Text';

type Message = { id: number; text: string; icon: IconName; action?: { label: string; onPress(): void } };

let show: (m: Message) => void = () => {};
let lastId = 0;

/** A short message at the top of the screen, above sheets too. */
export function toast(text: string, icon: IconName = 'check', action?: Message['action']) {
  show({ id: ++lastId, text, icon, action });
  AccessibilityInfo.announceForAccessibility(text);
}

export function ToastHost() {
  const [message, setMessage] = useState<Message | null>(null);
  const { top } = useSafeAreaInsets();
  const { c } = useTheme();

  useEffect(() => {
    show = setMessage;
    return () => { show = () => {}; };
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), message.action ? 5000 : 2400);
    return () => clearTimeout(timer);
  }, [message]);

  const content = (
    <View style={[styles.wrap, { top: top + 6 }]} pointerEvents="box-none">
      {message && (
        <Animated.View
          key={message.id}
          entering={FadeInUp.duration(260).reduceMotion(ReduceMotion.System)}
          exiting={FadeOutUp.duration(180).reduceMotion(ReduceMotion.System)}
          style={[styles.pill, { backgroundColor: c.fg }]}
        >
          <Icon name={message.icon} size={16} color={c.bg} weight="semibold" />
          <Txt variant="sub" weight="600" color={c.bg} style={{ flexShrink: 1 }}>{message.text}</Txt>
          {message.action && (
            <Press hitSlop={12} onPress={() => { message.action!.onPress(); setMessage(null); }}>
              <Txt variant="sub" weight="700" color={c.bg} style={{ textDecorationLine: 'underline' }}>{message.action.label}</Txt>
            </Press>
          )}
        </Animated.View>
      )}
    </View>
  );
  return Platform.OS === 'ios' ? <FullWindowOverlay>{content}</FullWindowOverlay> : content;
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, minHeight: 44, paddingVertical: 10, borderRadius: 22, maxWidth: 420 },
});
