import * as WebBrowser from 'expo-web-browser';
import { usePreventZoomTransitionDismissal, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { flyerMode } from '@/features/deals/flyerMode';
import { ZoomPage } from '@/features/deals/ZoomPage';
import { useI18n } from '@/lib/i18n';
import { useFlyers } from '@/lib/queries';
import { Button } from '@/ui/Button';
import { Txt } from '@/ui/Text';
import { ScreenBar } from '@/ui/TopBar';
import { useClose, ZoomScreen } from '@/ui/Zoom';

const DARK = '#101210';

export default function FlyerPage() {
  const [zoomed, setZoomed] = useState(false);
  usePreventZoomTransitionDismissal(zoomed ? undefined : { unstable_dismissalBoundsRect: { maxY: 5000 } });
  return <ZoomScreen drag={zoomed ? 'none' : 'all'} background={DARK}><Viewer zoomed={zoomed} setZoomed={setZoomed} /></ZoomScreen>;
}

function Viewer({ zoomed, setZoomed }: { zoomed: boolean; setZoomed(on: boolean): void }) {
  const { t } = useI18n();
  const close = useClose();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const now = useFlyers(false).data;
  const old = useFlyers(true).data;
  const f = now?.find((x) => x.id === id) ?? old?.find((x) => x.id === id);
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  if (!f) return <ScreenBar title="" onClose={close} onDark />;

  const mode = flyerMode(f);
  const pages = mode === 'pages' ? f.pages : [f.pages[0] ?? f.cover].filter((x) => x !== null && x !== undefined);
  const foot = bottom + 72;
  const area = height - top - 62 - foot;
  const link = f.pdf_url ?? f.url;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ marginTop: top + 62, height: area }}>
        {mode === 'web' ? <WebView source={{ uri: f.embed_url! }} style={{ flex: 1, backgroundColor: DARK }} /> : (
          <FlatList
            horizontal
            pagingEnabled
            scrollEnabled={!zoomed}
            data={pages}
            keyExtractor={(src) => src}
            renderItem={({ item, index }) => (
              <ZoomPage src={item} height={area} zoomed={zoomed} onZoom={setZoomed} label={`${f.title}, ${index + 1} / ${pages.length}`} />
            )}
            getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
            initialNumToRender={1}
            windowSize={3}
            showsHorizontalScrollIndicator={false}
            onScroll={(e) => setPage(Math.min(pages.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / width))))}
            scrollEventThrottle={32}
          />
        )}
      </View>
      <View style={[styles.foot, { height: foot, paddingBottom: bottom }]}>
        <Txt color="#ffffff" weight="600" style={{ flex: 1 }}>{mode === 'pages' ? `${page + 1} / ${pages.length}` : ''}</Txt>
        <Button tone="light" icon="open" label={f.pdf_url ? t('flyers.pdf') : t('flyers.open')} onPress={() => { WebBrowser.openBrowserAsync(link); }} />
      </View>
      <ScreenBar title={f.chain_name} onClose={close} onDark />
    </View>
  );
}

const styles = StyleSheet.create({
  foot: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
});
