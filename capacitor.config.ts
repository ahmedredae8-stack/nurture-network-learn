import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Android wrapper for the Kodo web app.
 * The shell loads the published site hosted on Vercel.
 */
const config: CapacitorConfig = {
  appId: 'app.lovable.nilex',
  appName: 'Kodo',
  webDir: 'dist',
  server: {
    url: 'https://kodo1.vercel.app',
    cleartext: false,
    allowNavigation: ['kodo1.vercel.app', '*.vercel.app'],
  },
  plugins: {
    AdMob: { appId: 'ca-app-pub-9585570559293655~6229180543' },
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
