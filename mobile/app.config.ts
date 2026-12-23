import type { ExpoConfig } from 'expo/config';

const dev = process.env.APP_VARIANT === 'development';
const id = dev ? 'gr.hypermarket.app.dev' : 'gr.hypermarket.app';

const config: ExpoConfig = {
  name: dev ? 'HyperMarket Dev' : 'HyperMarket',
  slug: 'hypermarket',
  version: '1.0.0',
  scheme: 'hypermarket',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: { bundleIdentifier: id, supportsTablet: false },
  android: {
    package: id,
    adaptiveIcon: { foregroundImage: './assets/android-foreground.png', backgroundColor: '#16a34a' },
  },
  web: { bundler: 'metro', output: 'single' },
  plugins: [
    './plugins/withoutPushEntitlement', // must stay first
    'expo-router',
    ['expo-splash-screen', {
      image: './assets/splash.png', imageWidth: 120, backgroundColor: '#f4f5f2', dark: { backgroundColor: '#0c0d0c' },
    }],
    'expo-secure-store',
    'expo-web-browser',
  ],
};

export default config;
