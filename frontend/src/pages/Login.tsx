import { useState } from 'react';
import { motion } from 'motion/react';
import { useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../lib/api';
import { useAuthConfig } from '../lib/queries';
import { useI18n } from '../lib/i18n';
import { InfoTip, PrimaryButton } from '../components/ui';
import { EASE_OUT } from '../lib/motion';

export function Login() {
  const { t, lang, setLang } = useI18n();
  const cfg = useAuthConfig();
  const qc = useQueryClient();
  const params = new URLSearchParams(location.search);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(
    params.get('error') === 'not_allowed' ? t('login.notAllowed') : params.get('error') ? t('login.error') : null,
  );
  const [busy, setBusy] = useState(false);

  const devLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post('/auth/dev-login', { email });
      history.replaceState(null, '', '/');
      await qc.invalidateQueries({ queryKey: ['me'] });
    } catch (err) {
      setError(err instanceof ApiError && err.status === 403 ? t('login.notAllowed') : t('login.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
      {/* soft accent glow, decorative */}
      <div className="pointer-events-none absolute -top-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-accent-fill opacity-[0.13] blur-[90px]" />
      <button
        onClick={() => setLang(lang === 'el' ? 'en' : 'el')}
        className="pressable absolute right-5 top-[calc(16px+env(safe-area-inset-top))] rounded-full bg-card px-3 py-1.5 text-[13px] font-semibold shadow-[var(--shadow-card)]"
      >
        {lang === 'el' ? 'EN' : 'ΕΛ'}
      </button>
      <motion.div
        className="relative w-full max-w-sm text-center"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
      >
        <img src="/icon.svg" alt="" className="mx-auto mb-6 size-20 rounded-[22px] shadow-[0_12px_32px_rgb(22_163_74/0.3)]" />
        <h1 className="text-[34px] font-bold tracking-[-0.035em]">{t('login.title')}</h1>
        <p className="mx-auto mt-2 max-w-[300px] text-[16px] leading-snug text-muted">{t('login.tagline')}</p>

        <div className="mt-10 space-y-3">
          {cfg.data?.google && (
            <a
              href="/api/auth/google/login"
              className="pressable flex h-[52px] items-center justify-center gap-3 rounded-[14px] bg-fg text-[16px] font-semibold text-bg"
            >
              <GoogleG /> {t('login.google')}
            </a>
          )}
          {cfg.data?.dev_login && (
            <form onSubmit={devLogin} className="surface space-y-3 p-4 text-left">
              <div className="flex items-center gap-1 text-[14px] font-semibold">{t('login.dev')}<InfoTip>{t('login.devHint')}</InfoTip></div>
              <input
                type="email"
                required
                autoComplete="email"
                autoCapitalize="none"
                enterKeyHint="go"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@hypermarket.local"
                className="h-12 w-full rounded-[12px] bg-card-2 px-4 outline-none ring-accent-fill/40 focus:ring-2"
              />
              <PrimaryButton type="submit" disabled={busy || !email} className="w-full">{t('login.dev')}</PrimaryButton>
            </form>
          )}
          {cfg.data && !cfg.data.google && !cfg.data.dev_login && <p className="text-[14px] text-muted">{t('login.noMethod')}</p>}
          {error && <p className="enter text-[14px] font-medium text-danger">{error}</p>}
        </div>
      </motion.div>
    </div>
  );
}

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z" />
    </svg>
  );
}
