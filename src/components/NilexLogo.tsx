import { useSiteSettings } from "@/lib/siteSettings";

const DEFAULT_LOGO = "/brand/kodo-logo.svg";

/** Kodo brand mark — the animated KODO SVG by default, or the admin's text/SVG choice. */
export function NilexLogo({ className = "h-10" }: { className?: string; withText?: boolean }) {
  const { data } = useSiteSettings();
  const mode = data?.logo_mode ?? "svg";
  const text = data?.logo_text || "kodo";

  if (mode === "text") {
    return (
      <span translate="no" className={`notranslate inline-flex items-center ${className}`}>
        <span className="text-2xl sm:text-3xl font-black tracking-tight text-primary lowercase leading-none">{text}</span>
      </span>
    );
  }
  const src = data?.logo_svg || DEFAULT_LOGO;
  return (
    <span translate="no" className={`notranslate inline-flex items-center ${className}`}>
      <img
        src={src}
        alt="KODO"
        className="h-full w-auto select-none"
        draggable={false}
        onError={(e) => { if (!e.currentTarget.src.endsWith(DEFAULT_LOGO)) e.currentTarget.src = DEFAULT_LOGO; }}
      />
    </span>
  );
}
