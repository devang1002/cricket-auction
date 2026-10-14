import { Platform } from 'react-native';

// Default API Base URLs
// With 'adb reverse tcp:5000 tcp:5000', http://localhost:5000 connects directly
// to the backend on both physical USB-connected Android devices & iOS Simulator.
export const DEFAULT_PROD_HOST = 'https://skysixapi.skyttus.in';
export const DEFAULT_DEV_HOST = 'https://skysixapi.skyttus.in';

export const CONFIG = {
  APP_NAME: 'Cricket Auction',
  APP_VERSION: '1.0.0',
  DEFAULT_API_URL: DEFAULT_PROD_HOST,
  API_TIMEOUT_MS: 15000,
  SIGNALR_HUB_PATH: '/hubs/auction',
  STORAGE_KEYS: {
    AUTH_TOKEN: '@cricket_auction_token',
    AUTH_USER: '@cricket_auction_user',
    APP_THEME: '@cricket_auction_theme',
    API_URL: '@cricket_auction_api_url',
    SOUND_ENABLED: '@cricket_auction_sound',
    HAPTICS_ENABLED: '@cricket_auction_haptics',
  },
  DEFAULT_AUCTION_TIMER_SECONDS: 30,
};
