import { useEffect, useRef } from "react";
import { useLocation } from "@tanstack/react-router";
import { useSiteSettings } from "@/lib/siteSettings";
import { hideBanner, showAppOpenAd, showBanner } from "@/lib/ads";

/** Calm ad policy: one app-open ad per session, banner only on the home page, never inside lessons. */
export function AdsManager() {
  const { data } = useSiteSettings();
  const enabled = data?.ads_enabled === "1";
  const path = useLocation({ select: (l) => l.pathname });
  const opened = useRef(false);

  useEffect(() => {
    if (!enabled) { void hideBanner(); return; }
    if (!opened.current) { opened.current = true; void showAppOpenAd(); }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    if (path === "/") void showBanner(); else void hideBanner();
  }, [enabled, path]);

  return null;
}
