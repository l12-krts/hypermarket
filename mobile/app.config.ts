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
  ios: {
    bundleIdentifier: id,
    supportsTablet: false,
    icon: { light: './assets/icon.png', dark: './assets/icon-dark.png', tinted: './assets/icon-tinted.png' },
  },
  android: {
    package: id,
    adaptiveIcon: { foregroundImage: './assets/android-foreground.png', backgroundColor: '#16a34a' },
  },
  web: { bundler: 'metro', output: 'single' },
  plugins: [
    './plugins/withoutPushEntitlement', // must stay first
    'expo-router',
    ['expo-splash-screen', {
      image: './assets/splash.png', imageWidth: 120, backgroundColor: '#f2f3f0', dark: { backgroundColor: '#0b0c0b' },
    }],
    'expo-secure-store',
    'expo-web-browser',
    ['expo-camera', {
      cameraPermission: 'Η κάμερα διαβάζει τα barcode των προϊόντων και των καρτών σου.', microphonePermission: false, recordAudioAndroid: false,
    }],
    'expo-notifications',
    'expo-background-task',
  ],
};

export default config;
