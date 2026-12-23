import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Press } from './Pressable';
import { Txt } from './Text';

/** A white card that holds rows. */
export function Group({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[styles.group, { backgroundColor: c.card }, style]}>{children}</View>;
}

export type RowProps = {
  left?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode;
  /** The first row has no line above it. */
  first?: boolean; inset?: number; onPress?(): void; label?: string; style?: StyleProp<ViewStyle>;
};

export function Row({ left, title, sub, right, first, inset = 70, onPress, label, style }: RowProps) {
  const { c } = useTheme();
  const body = (
    <>
      {!first && <View style={[styles.line, { left: inset, backgroundColor: c.line }]} />}
      {left}
      <View style={styles.text}>
        {typeof title === 'string' ? <Txt numberOfLines={2} style={styles.title}>{title}</Txt> : title}
        {typeof sub === 'string' ? <Txt variant="sub" numberOfLines={2}>{sub}</Txt> : sub}
      </View>
      {right}
    </>
  );
  if (!onPress) return <View style={[styles.row, style]}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      unstable_pressDelay={40}
      style={({ pressed }) => [styles.row, style, pressed && { backgroundColor: c.card2 }]}
    >
      {body}
    </Pressable>
  );
}

/** A section's title, with a link to all of it. */
export function Head({ children, action, onAction, first, left }: { children: string; action?: string; onAction?(): void; first?: boolean; left?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={[styles.head, { marginTop: first ? 8 : 26 }]}>
      {left}
      <Txt variant="section" accessibilityRole="header" style={{ flex: 1 }}>{children}</Txt>
      {action && (
        <Press onPress={onAction} hitSlop={12} accessibilityLabel={`${children}: ${action}`}>
          <Txt weight="500" color={c.accent}>{action}</Txt>
        </Press>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: radius.card, borderCurve: 'continuous', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10, paddingHorizontal: 14 },
  line: { position: 'absolute', top: 0, right: 0, height: StyleSheet.hairlineWidth * 2 },
  text: { flex: 1, gap: 3 },
  title: { fontWeight: '500', lineHeight: 20 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 4, marginBottom: 12 },
});
