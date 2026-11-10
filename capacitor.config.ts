import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Android wrapper for the Kodo web app.
 * The app is server-rendered, so the shell loads the published site.
 */
const config: CapacitorConfig = {
  appId: 'app.lovable.nilex',
  appName: 'Kodo',
  webDir: 'dist',
  server: {
    url: 'https://nurture-network-learn.lovable.app',
    cleartext: false,
  },
  plugins: {
    AdMob: { appId: 'ca-app-pub-9585570559293655~6229180543' },
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
