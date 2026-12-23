import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, ReduceMotion } from 'react-native-reanimated';
import { useI18n } from '@/lib/i18n';
import { useAddToList, useSearch } from '@/lib/queries';
import { useDebounced } from '@/lib/useDebounced';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Icon } from '@/ui/Icon';
import { Price } from '@/ui/Price';
import { ProductImage } from '@/ui/ProductImage';
import { Group, Row } from '@/ui/Rows';

/** Type anything and press done, or pick a product to have its prices compared. */
export function AddField() {
  const { c } = useTheme();
  const { t } = useI18n();
  const add = useAddToList();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const typed = text.trim();
  const settled = useDebounced(typed, 250);
  const { data } = useSearch(settled.length >= 3 ? settled : '');
  const found = typed.length >= 3 ? data?.results.slice(0, 5) ?? [] : [];
  const done = (item: Parameters<typeof add.mutate>[0]) => {
    add.mutate(item);
    setText('');
  };
  return (
    <>
      <View style={[styles.field, { backgroundColor: c.card, borderColor: focused ? c.accent : c.card }]}>
        <Icon name="plus" size={22} color={c.accent} />
        <TextInput
          ref={input}
          value={text}
          onChangeText={setText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={() => typed && done({ text: typed })}
          submitBehavior="submit"
          placeholder={t('list.add')}
          placeholderTextColor={c.muted}
          accessibilityLabel={t('list.add')}
          returnKeyType="done"
          style={[styles.input, { color: c.fg }]}
        />
      </View>
      {found.length > 0 && (
        <Animated.View entering={FadeInDown.duration(180).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(120)} style={{ marginBottom: 12 }}>
          <Group>
            {found.map((p, i) => (
              <Row key={p.id} first={!i} title={p.name} sub={p.size ?? undefined} left={<ProductImage src={p.image} size={44} />}
                right={<Price value={p.best_price} />} onPress={() => done({ product: p })} />
            ))}
          </Group>
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: radius.card, borderWidth: 2, paddingHorizontal: 14, marginBottom: 12 },
  input: { flex: 1, height: 48, fontSize: 17, padding: 0, outlineWidth: 0 },
});
