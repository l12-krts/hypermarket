import { useResults } from '@/features/search/Results';
import { useI18n } from '@/lib/i18n';
import { Screen } from '@/ui/Screen';

/** The search field is in the tab bar. On iPhone it is the system's own: see index.ios.tsx. */
export default function Search() {
  const { t } = useI18n();
  const { head, rows } = useResults();
  return <Screen title={t('tab.search')} rows={rows}>{head}</Screen>;
}
