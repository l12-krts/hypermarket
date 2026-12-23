import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/useTheme';
import { ChainTile, useChainName } from './Chain';
import { Press } from './Pressable';
import { Txt } from './Text';

export function Chip({ on, label, left, onPress }: { on?: boolean; label: string; left?: ReactNode; onPress(): void }) {
  const { c } = useTheme();
  return (
    <Press accessibilityState={{ selected: !!on }} onPress={onPress} style={[styles.chip, { backgroundColor: on ? c.fg : c.card }]}>
      {left}
      <Txt weight="500" maxFontSizeMultiplier={1.3} color={on ? c.bg : c.fg} style={styles.label}>{label}</Txt>
    </Press>
  );
}

/** A row of chips that runs to the edges of the screen. */
export function Chips({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.bleed} contentContainerStyle={styles.row}>
      {children}
    </ScrollView>
  );
}

export function ChainChips({ chains, value, all, onChange }: { chains: string[]; value: string | null; all: string; onChange(c: string | null): void }) {
  const name = useChainName();
  return (
    <Chips>
      <Chip on={!value} label={all} onPress={() => onChange(null)} />
      {chains.map((k) => (
        <Chip key={k} on={value === k} label={name(k)} left={<ChainTile chain={k} size={22} />} onPress={() => onChange(value === k ? null : k)} />
      ))}
    </Chips>
  );
}

const styles = StyleSheet.create({
  chip: { height: 44, borderRadius: 22, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 7 },
  label: { fontSize: 15, lineHeight: 19 },
  bleed: { marginHorizontal: -16, marginBottom: 12, flexGrow: 0 },
  row: { gap: 8, paddingHorizontal: 16 },
});
