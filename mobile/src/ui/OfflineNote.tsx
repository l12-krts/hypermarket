import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/theme/useTheme';
import { Icon } from './Icon';
import { Txt } from './Text';

export const useOnline = () =>
  useSyncExternalStore((l) => onlineManager.subscribe(l), () => onlineManager.isOnline(), () => true);

export function OfflineNote() {
  const { c } = useTheme();
  const { t } = useI18n();
  if (useOnline()) return null;
  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      pointerEvents="none"
      style={[styles.pill, { backgroundColor: c.card, borderColor: c.lineStrong }]}
    >
      <Icon name="offline" size={14} color={c.muted} />
      <Txt variant="caption" color={c.muted} style={{ flexShrink: 1 }}>{t('common.offline')}</Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 24,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth,
  },
});
