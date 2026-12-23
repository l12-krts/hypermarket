import { CameraView, useCameraPermissions, type BarcodeType } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '@/lib/i18n';
import { spring } from '@/theme/motion';
import { Button } from './Button';
import { GlassButton } from './Glass';
import { Txt } from './Text';
import { ScreenBar } from './TopBar';

/** The camera with a frame to aim with. Reports the first barcode it reads, once. */
export function Scanner({ title, hint, formats, found, onScan, onClose, onType, typeLabel }: {
  title: string; hint: string; formats: BarcodeType[];
  /** Said in place of the hint after a barcode was read. */
  found?: string;
  onScan(value: string, type: string): void; onClose(): void; onType?(): void; typeLabel?: string;
}) {
  const { t } = useI18n();
  const { bottom } = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [permission, ask] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [hit, setHit] = useState(false);
  const done = useRef(false);
  useEffect(() => { if (permission && !permission.granted && permission.canAskAgain) ask(); }, [permission, ask]);

  const line = useSharedValue(0);
  const snap = useSharedValue(0);
  useEffect(() => { if (!reduced) line.value = withRepeat(withTiming(1, { duration: 1500 }), -1, true); }, [line, reduced]);
  const beam = useAnimatedStyle(() => ({ opacity: 1 - snap.value, transform: [{ translateY: line.value * 140 - 70 }] }));
  const frame = useAnimatedStyle(() => ({
    borderColor: snap.value > 0.5 ? '#4ade80' : '#ffffff',
    transform: [{ scale: 1 - snap.value * 0.06 }],
  }));

  const read = (value: string, type: string) => {
    if (done.current || !value) return;
    done.current = true;
    setHit(true);
    snap.value = withSpring(1, spring(0.3, 0.6));
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onScan(value, type);
  };

  const blocked = permission && !permission.granted;
  return (
    <View style={styles.page}>
      {permission?.granted && (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: formats }}
          onBarcodeScanned={hit ? undefined : (r) => read(r.data, r.type)}
        />
      )}
      <View style={styles.middle} pointerEvents="box-none">
        {!blocked && (
          <Animated.View style={[styles.frame, frame]} pointerEvents="none">
            <Animated.View style={[styles.beam, beam]} />
          </Animated.View>
        )}
        <Txt weight="600" color="#ffffff" accessibilityLiveRegion="polite" style={styles.hint}>
          {hit && found ? found : blocked ? t('scan.permission') : hint}
        </Txt>
        {blocked && !permission.canAskAgain && <Button tone="light" label={t('scan.openSettings')} onPress={() => { Linking.openSettings(); }} />}
      </View>
      <View style={[styles.foot, { paddingBottom: bottom + 20 }]} pointerEvents="box-none">
        {onType && <Button tone="light" icon="keyboard" label={typeLabel ?? ''} onPress={onType} />}
      </View>
      <ScreenBar
        title={title}
        onClose={onClose}
        onDark
        right={permission?.granted && (
          <GlassButton icon="torch" label={t('scan.torch')} onDark color={torch ? '#ffd60a' : '#ffffff'} accessibilityState={{ selected: torch }} onPress={() => setTorch(!torch)} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#0b0c0b' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 26, paddingHorizontal: 32 },
  frame: { width: 280, height: 190, borderRadius: 28, borderCurve: 'continuous', borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  beam: { width: 236, height: 2, borderRadius: 1, backgroundColor: '#4ade80', boxShadow: '0 0 12px 2px rgba(74,222,128,0.7)' },
  hint: { textAlign: 'center' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
});
