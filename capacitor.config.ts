import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pro7autoworks.app',
  appName: 'Pro7 Auto Works',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
