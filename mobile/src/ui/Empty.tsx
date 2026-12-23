import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/useTheme';
import { Icon, type IconName } from './Icon';
import { Press } from './Pressable';
import { Txt } from './Text';

export function Empty({ icon, title, hint, action }: {
  icon: IconName; title: string; hint?: string; action?: { label: string; onPress(): void };
}) {
  const { c } = useTheme();
  return (
    <View style={styles.wrap}>
      <Icon name={icon} size={40} color={c.subtle} weight="regular" />
      <Txt variant="section" style={styles.center}>{title}</Txt>
      {hint && <Txt variant="sub" style={styles.center}>{hint}</Txt>}
      {action && (
        <Press onPress={action.onPress} style={[styles.button, { backgroundColor: c.accentFill }]}>
          <Txt weight="600" color={c.accentFg}>{action.label}</Txt>
        </Press>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10, paddingHorizontal: 32, paddingVertical: 48 },
  center: { textAlign: 'center' },
  button: { minHeight: 48, borderRadius: 24, paddingHorizontal: 24, justifyContent: 'center', marginTop: 10 },
});
