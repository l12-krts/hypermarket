import { useRouter } from 'expo-router';
import { useState } from 'react';
import { PRODUCT_FORMATS } from '@/features/wallet/scanFormats';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { setQuery } from '@/lib/searchQuery';
import type { Product } from '@/lib/types';
import { Scanner } from '@/ui/Scanner';
import { toast } from '@/ui/Toast';

type Answer = { status: 'found'; product: Product } | { status: 'searching'; query: string; name: string | null };

/** Scan a pack to see its prices. */
export default function Scan() {
  const { t } = useI18n();
  const router = useRouter();
  const [round, setRound] = useState(0); // a new camera after a failed look-up

  const look = async (code: string) => {
    try {
      const a = await api.get<Answer>(`/products/by-ean/${encodeURIComponent(code)}`);
      router.back();
      if (a.status === 'found') return router.push(`/product/${a.product.id}`);
      setQuery(a.query);
      router.navigate('/search');
      toast(t('scan.notFound'), 'search');
    } catch {
      toast(t('common.error'), 'warning');
      setRound((n) => n + 1);
    }
  };
  return (
    <Scanner
      key={round}
      title={t('scan.product')}
      hint={t('scan.productHint')}
      found={t('scan.lookingUp')}
      formats={PRODUCT_FORMATS}
      onScan={look}
      onClose={() => router.back()}
      onType={() => {
        router.back();
        router.navigate('/search');
      }}
      typeLabel={t('scan.typeName')}
    />
  );
}
