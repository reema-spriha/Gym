/**
 * Capacitor configuration for packaging REEMA GYM as an installable Android APK.
 * Install Capacitor packages when generating the native Android project:
 *   npm install @capacitor/core @capacitor/cli @capacitor/android
 *   npx cap add android && npm run build && npx cap sync android
 */
interface ReemaCapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  server?: {
    androidScheme?: string;
  };
  android?: {
    backgroundColor?: string;
    allowMixedContent?: boolean;
    captureInput?: boolean;
    webContentsDebuggingEnabled?: boolean;
  };
  plugins?: Record<string, Record<string, unknown>>;
}

const config: ReemaCapacitorConfig = {
  appId: 'com.reemagym.management',
  appName: 'REEMA GYM',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0B0B0D',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#0B0B0D',
      showSpinner: false,
      androidSplashResourceName: 'splash',
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0B0B0D',
    },
  },
};

export default config;
