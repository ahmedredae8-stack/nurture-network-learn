import icon from "@/assets/nilo-icon.png";
import { useBrandImage } from "@/lib/siteSettings";

/** Nilo brand mark — the bird face icon, used across the app chrome. */
export function NilexLogo({ className = "h-10", withText = true }: { className?: string; withText?: boolean }) {
  const src = useBrandImage("logo", icon);
  return (
    <span translate="no" className={`notranslate inline-flex items-center gap-2 ${className}`}>
      <img
        src={src}
        alt="nilex"
        className="h-full w-auto aspect-square rounded-2xl object-cover shadow-sm select-none"
        draggable={false}
      />
      {withText && (
        <span className="text-xl font-extrabold tracking-tight text-primary lowercase leading-none">nilex</span>
      )}
    </span>
  );
}
