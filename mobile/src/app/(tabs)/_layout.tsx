import Animated from 'react-native-reanimated';
import { AppTabs } from '@/ui/AppTabs';
import { canZoom, useStepBack } from '@/ui/Zoom';

export default function TabsLayout() {
  const stepBack = useStepBack();
  if (canZoom) return <AppTabs />;
  return <Animated.View style={[{ flex: 1 }, stepBack]}><AppTabs /></Animated.View>;
}
