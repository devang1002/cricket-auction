import { Platform } from 'react-native';

// Default Local ASP.NET Core API Base URLs (backend running on port 5000)
// - http://localhost:5000: Default for iOS, Web, and Android with 'adb reverse tcp:5000 tcp:5000'
// - http://10.0.2.2:5000: Standard Android Emulator loopback to host PC
// - http://192.168.1.36:5000: Wi-Fi LAN host IP for physical devices on the same network
export const LOCAL_LOCALHOST_HOST = 'http://localhost:5000';
export const LOCAL_EMULATOR_HOST = 'http://10.0.2.2:5000';
export const LOCAL_LAN_HOST = 'http://192.168.1.36:5000';

export const DEFAULT_PROD_HOST = LOCAL_LOCALHOST_HOST;
export const DEFAULT_DEV_HOST = LOCAL_LOCALHOST_HOST;

export const CONFIG = {
  APP_NAME: 'Cricket Auction',
  APP_VERSION: '1.0.0',
  DEFAULT_API_URL: LOCAL_LOCALHOST_HOST,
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
