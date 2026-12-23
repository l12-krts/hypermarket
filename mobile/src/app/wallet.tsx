import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { ScreenBar } from '@/ui/TopBar';

export default function Wallet() {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <View style={{ flex: 1 }}>
      <ScreenBar title={t('wallet.title')} onClose={() => router.back()} />
    </View>
  );
}
