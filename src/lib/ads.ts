/**
 * AdMob integration. Ads only run inside the native Android app (Capacitor);
 * on the website every call is a silent no-op. Admin kill switch: site_settings "ads_enabled".
 */
export const ADMOB = {
  appId: "ca-app-pub-9585570559293655~6229180543",
  appOpen: "ca-app-pub-9585570559293655/1984034968",
  banner: "ca-app-pub-9585570559293655/3603017206",
  rewarded: "ca-app-pub-9585570559293655/1656731908",
  interstitial: "ca-app-pub-9585570559293655/6909058585",
  rewardedInterstitial: "ca-app-pub-9585570559293655/8663772197",
  native: "ca-app-pub-9585570559293655/8030568565",
};

let ready: Promise<typeof import("@capacitor-community/admob") | null> | null = null;

async function isNative() {
  if (typeof window === "undefined") return false;
  try {
    const { Capacitor } = await import("@capacitor/core");
    return Capacitor.isNativePlatform();
  } catch { return false; }
}

async function admob() {
  if (!ready) ready = (async () => {
    if (!(await isNative())) return null;
    const mod = await import("@capacitor-community/admob");
    await mod.AdMob.initialize({ initializeForTesting: false });
    return mod;
  })().catch(() => null);
  return ready;
}

export async function showAppOpenAd() {
  const m = await admob(); if (!m) return;
  try {
    const AnyAdMob = m.AdMob as unknown as { prepareInterstitial: (o: { adId: string }) => Promise<unknown>; showInterstitial: () => Promise<unknown> };
    await AnyAdMob.prepareInterstitial({ adId: ADMOB.appOpen });
    await AnyAdMob.showInterstitial();
  } catch { /* ignore */ }
}

export async function showBanner() {
  const m = await admob(); if (!m) return;
  try {
    await m.AdMob.showBanner({ adId: ADMOB.banner, adSize: m.BannerAdSize.ADAPTIVE_BANNER, position: m.BannerAdPosition.BOTTOM_CENTER, margin: 64 });
  } catch { /* ignore */ }
}

export async function hideBanner() {
  const m = await admob(); if (!m) return;
  try { await m.AdMob.removeBanner(); } catch { /* ignore */ }
}

/** Student-chosen rewarded ad. Resolves true when the reward was earned. */
export async function showRewarded(): Promise<boolean> {
  const m = await admob(); if (!m) return false;
  try {
    await m.AdMob.prepareRewardVideoAd({ adId: ADMOB.rewarded });
    const r = await m.AdMob.showRewardVideoAd();
    return !!r;
  } catch { return false; }
}

export async function nativeAdsAvailable() { return !!(await admob()); }
