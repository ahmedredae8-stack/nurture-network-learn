import { useSiteSettings } from "@/lib/siteSettings";

/** Kodo brand mark — a text wordmark or an animated SVG set by the admin. */
export function NilexLogo({ className = "h-10" }: { className?: string; withText?: boolean }) {
  const { data } = useSiteSettings();
  const mode = data?.logo_mode ?? "text";
  const svg = data?.logo_svg;
  const text = data?.logo_text || "kodo";

  if (mode === "svg" && svg) {
    return (
      <span translate="no" className={`notranslate inline-flex items-center ${className}`}>
        <object data={svg} type="image/svg+xml" aria-label={text} className="h-full w-auto pointer-events-none" />
      </span>
    );
  }
  return (
    <span translate="no" className={`notranslate inline-flex items-center ${className}`}>
      <span className="text-2xl sm:text-3xl font-black tracking-tight text-primary lowercase leading-none">{text}</span>
    </span>
  );
}
