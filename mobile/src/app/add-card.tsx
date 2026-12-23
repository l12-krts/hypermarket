import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { BarcodeView } from '@/features/wallet/BarcodeView';
import { CARD_IMAGES } from '@/features/wallet/cardImages';
import { CardFace } from '@/features/wallet/CardFace';
import { ALL_FORMATS, savedFormat } from '@/features/wallet/scanFormats';
import { api } from '@/lib/api';
import { FORMAT_LABELS } from '@/lib/barcode';
import { useI18n } from '@/lib/i18n';
import { useCardMutations } from '@/lib/queries';
import { useTheme } from '@/theme/useTheme';
import { Button } from '@/ui/Button';
import { useChainName } from '@/ui/Chain';
import { Chip, Chips } from '@/ui/Chip';
import { Group, Head } from '@/ui/Rows';
import { Scanner } from '@/ui/Scanner';
import { Screen } from '@/ui/Screen';
import { toast } from '@/ui/Toast';

const STORES = ['ab', 'masoutis', 'galaxias', 'synka', 'xalkiadakis', 'thanopoulos', 'kritikos', 'bazaar', 'lidl'];
const CHOICES = [...STORES, 'other'].filter((k) => k in CARD_IMAGES);

const detect = (number: string) =>
  api.post<{ chain: string | null }>('/cards/detect', { number }).then((r) => r.chain, () => null);

/** Scan a loyalty card. A card we recognise is saved at once; any other one asks for its shop. */
export default function AddCard() {
  const { t } = useI18n();
  const name = useChainName();
  const router = useRouter();
  const { add } = useCardMutations();
  const [form, setForm] = useState<{ number: string; format: string } | null>(null);

  const save = (card: { chain: string; number: string; format: string; label: string | null }, recognised = false, onError?: () => void) => {
    add.mutate(card, {
      onSuccess: () => {
        router.back();
        toast(recognised ? `${t('wallet.detected')}: ${name(card.chain)}` : t('wallet.added'));
      },
      onError: () => {
        toast(t('common.error'), 'warning');
        onError?.();
      },
    });
  };
  const scanned = async (number: string, type: string) => {
    const format = savedFormat(type);
    const chain = number.replace(/\s/g, '').length >= 6 ? await detect(number) : null;
    if (chain) save({ chain, number, format, label: null }, true, () => setForm({ number, format }));
    else setForm({ number, format });
  };

  if (form) return <Form {...form} busy={add.isPending} onSave={(card) => save(card)} onClose={() => router.back()} />;
  return (
    <Scanner
      title={t('wallet.add')}
      hint={t('wallet.scanHint')}
      found={t('scan.found')}
      formats={ALL_FORMATS}
      onScan={scanned}
      onClose={() => router.back()}
      onType={() => setForm({ number: '', format: 'code128' })}
      typeLabel={t('wallet.manual')}
    />
  );
}

function Form({ number: first, format: firstFormat, busy, onSave, onClose }: {
  number: string; format: string; busy: boolean; onClose(): void;
  onSave(card: { chain: string; number: string; format: string; label: string | null }): void;
}) {
  const { c } = useTheme();
  const { t } = useI18n();
  const name = useChainName();
  const { width } = useWindowDimensions();
  const [number, setNumber] = useState(first);
  const [format, setFormat] = useState(firstFormat);
  const [chain, setChain] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const face = (width - 32 - 24) / 3;
  const input = [styles.input, { backgroundColor: c.card, color: c.fg }];
  const guess = async () => {
    if (chain || number.replace(/\s/g, '').length < 6) return;
    const found = await detect(number);
    if (found) setChain((old) => old ?? found);
  };
  return (
    <Screen title={t('wallet.add')} onClose={onClose}>
      <Head first>{t('wallet.number')}</Head>
      <TextInput
        value={number} onChangeText={setNumber} onBlur={guess} accessibilityLabel={t('wallet.number')}
        autoCapitalize="none" autoCorrect={false} autoFocus={!first} style={[input, styles.number]}
      />
      {!!number.trim() && (
        <Group style={styles.preview}><BarcodeView value={number} format={format} height={72} /></Group>
      )}
      <Head>{t('wallet.pick')}</Head>
      <View style={styles.grid}>
        {CHOICES.map((k) => (
          <Pressable
            key={k}
            accessibilityRole="radio"
            accessibilityState={{ checked: chain === k }}
            accessibilityLabel={name(k)}
            onPress={() => setChain(k)}
            style={[styles.face, { borderColor: chain === k ? c.accentFill : 'transparent' }]}
          >
            <CardFace chain={k} width={face - 8} />
          </Pressable>
        ))}
      </View>
      <Head>{t('wallet.label')}</Head>
      <TextInput value={label} onChangeText={setLabel} accessibilityLabel={t('wallet.label')} maxLength={40} style={input} />
      <Head>{t('wallet.format')}</Head>
      <Chips>
        {Object.entries(FORMAT_LABELS).map(([k, text]) => <Chip key={k} on={format === k} label={text} onPress={() => setFormat(k)} />)}
      </Chips>
      <Button
        style={{ marginTop: 14 }}
        label={t('wallet.save')}
        disabled={busy || !number.trim() || !chain}
        onPress={() => onSave({ chain: chain!, number: number.trim(), format, label: label.trim() || null })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { height: 52, borderRadius: 22, paddingHorizontal: 18, fontSize: 17 },
  number: { letterSpacing: 1.5, fontVariant: ['tabular-nums'] },
  preview: { backgroundColor: '#ffffff', padding: 16, marginTop: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  face: { borderWidth: 3, borderRadius: 12, padding: 1 },
});
