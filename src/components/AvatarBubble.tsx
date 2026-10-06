import { useEffect, useState } from "react";
import { AVATARS, resolveAvatar } from "@/lib/avatars";

export function AvatarBubble({
  id,
  size = 48,
  ring = false,
}: {
  id: string | null | undefined;
  size?: number;
  ring?: boolean;
}) {
  const a = resolveAvatar(id);
  const [src, setSrc] = useState(a.src);
  useEffect(() => setSrc(a.src), [a.src]);
  return (
    <div
      translate="no"
      className={`notranslate rounded-full overflow-hidden shrink-0 grid place-items-center ${ring ? "ring-4 ring-primary/40" : ""}`}
      style={{ width: size, height: size, background: a.bg }}
      aria-label={a.label}
    >
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        className="w-full h-full object-cover"
        draggable={false}
        onError={() => { if (src !== AVATARS[2].src) setSrc(AVATARS[2].src); }}
      />
    </div>
  );
}
