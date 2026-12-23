import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isWeb } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';
import { devSignIn, useSession } from '@/lib/session';
import { useTheme } from '@/theme/useTheme';
import { Press } from '@/ui/Pressable';
import { Txt } from '@/ui/Text';

export default function SignIn() {
  const { c } = useTheme();
  const { t, lang } = useI18n();
  const { setLang } = usePrefs();
  const { signIn, error } = useSession();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');

  const run = async (how: () => Promise<void>) => {
    setBusy(true);
    await how();
    setBusy(false);
  };

  return (
    <View style={[styles.page, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 }]}>
      <LinearGradient pointerEvents="none" colors={[c.accentSoft, c.bg]} style={styles.glow} />
      <Press
        onPress={() => setLang(lang === 'el' ? 'en' : 'el')}
        accessibilityLabel={lang === 'el' ? 'English' : 'Ελληνικά'}
        style={[styles.lang, { backgroundColor: c.card }]}
      >
        <Txt variant="sub" weight="600" color={c.fg}>{lang === 'el' ? 'EN' : 'ΕΛ'}</Txt>
      </Press>

      <View style={styles.middle}>
        <Image source={require('@assets/icon.png')} style={styles.logo} accessible={false} />
        <Txt variant="title" accessibilityRole="header">{t('login.title')}</Txt>
        <Txt color={c.muted} style={styles.tagline}>{t('login.tagline')}</Txt>
      </View>

      {error && (
        <Txt variant="sub" color={c.danger} accessibilityLiveRegion="polite" style={styles.tagline}>
          {t(error === 'not_allowed' ? 'login.notAllowed' : 'login.error')}
        </Txt>
      )}
      {isWeb && (
        <TextInput
          value={email}
          onChangeText={setEmail}
          onSubmitEditing={() => run(() => devSignIn(email))}
          placeholder="preview@hypermarket.local"
          placeholderTextColor={c.subtle}
          autoCapitalize="none"
          keyboardType="email-address"
          style={[styles.input, { backgroundColor: c.card, color: c.fg }]}
        />
      )}
      <Press
        disabled={busy}
        onPress={() => run(isWeb ? () => devSignIn(email) : signIn)}
        style={[styles.button, { backgroundColor: c.accentFill }]}
      >
        {busy ? <ActivityIndicator color={c.accentFg} /> : <Txt weight="600" color={c.accentFg}>{t('login.google')}</Txt>}
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 24, gap: 12 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 360 },
  lang: { alignSelf: 'flex-end', minWidth: 48, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  logo: { width: 96, height: 96, borderRadius: 22, borderCurve: 'continuous', marginBottom: 12 },
  tagline: { textAlign: 'center', maxWidth: 320, alignSelf: 'center' },
  input: { height: 50, borderRadius: 25, paddingHorizontal: 20, fontSize: 16 },
  button: { height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
});
