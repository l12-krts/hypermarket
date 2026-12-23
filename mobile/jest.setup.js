jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
process.env.EXPO_PUBLIC_API_URL = 'https://api.test/';

const mockSecure = new Map();
jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK: 1,
  getItemAsync: jest.fn(async (k) => mockSecure.get(k) ?? null),
  setItemAsync: jest.fn(async (k, v) => void mockSecure.set(k, v)),
  deleteItemAsync: jest.fn(async (k) => void mockSecure.delete(k)),
}));

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-symbols', () => ({ SymbolView: () => null }));
jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: jest.fn(async () => ''), setNotificationHandler: jest.fn(), setNotificationChannelAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })), useLastNotificationResponse: () => null, clearLastNotificationResponse: jest.fn(),
  AndroidImportance: { DEFAULT: 3 },
}));
jest.mock('expo-background-task', () => ({ registerTaskAsync: jest.fn(), unregisterTaskAsync: jest.fn(), BackgroundTaskResult: { Success: 1, Failed: 2 } }));
jest.mock('expo-task-manager', () => ({ defineTask: jest.fn(), isTaskRegisteredAsync: jest.fn(async () => false) }));
