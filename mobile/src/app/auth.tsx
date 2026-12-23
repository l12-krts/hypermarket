import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { completeSignIn } from '@/lib/session';

/** hypermarket://auth. Android opens this link in the app itself; the browser session may have handled it already. */
export default function Auth() {
  const params = useLocalSearchParams<{ code?: string; error?: string }>();
  const [done, setDone] = useState(false);
  useEffect(() => {
    const query = new URLSearchParams(params.code ? { code: params.code } : { error: params.error ?? '' });
    completeSignIn(`hypermarket://auth?${query}`).finally(() => setDone(true));
  }, [params.code, params.error]);
  if (done) return <Redirect href="/" />;
  return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;
}
