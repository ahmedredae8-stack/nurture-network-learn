import { useState } from "react";
import { toast } from "sonner";
import { useSaveSetting, useSiteSettings } from "@/lib/siteSettings";
import { ADMOB } from "@/lib/ads";

export function AdsPanel() {
  const { data } = useSiteSettings();
  const save = useSaveSetting();
  const [busy, setBusy] = useState(false);
  const on = data?.ads_enabled === "1";
  async function toggle() {
    setBusy(true);
    try { await save("ads_enabled", on ? "0" : "1"); toast.success(on ? "أُوقفت الإعلانات فورًا" : "فُعّلت الإعلانات"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "فشل الحفظ"); }
    finally { setBusy(false); }
  }
  return <div className="space-y-4">
    <div className="rounded-2xl border-2 border-border bg-card p-4 flex items-center justify-between gap-3">
      <div>
        <div className="font-extrabold">الإعلانات {on ? "مفعّلة" : "متوقفة"}</div>
        <p className="text-xs font-bold text-muted-foreground mt-1">تعمل داخل تطبيق الأندرويد فقط: إعلان واحد عند الفتح، وبانر هادئ في الرئيسية، وإعلان بمكافأة يختاره الطالب لاسترجاع قلب. لا إعلانات داخل الدروس.</p>
      </div>
      <button disabled={busy} onClick={() => void toggle()} className={`shrink-0 rounded-2xl px-4 py-2 font-extrabold ${on ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}>{on ? "إيقاف الآن" : "تشغيل"}</button>
    </div>
    <div className="rounded-2xl bg-secondary p-3 text-[11px] font-bold leading-6 break-all" dir="ltr">
      {Object.entries(ADMOB).map(([k, v]) => <div key={k}>{k}: {v}</div>)}
      <div>app-ads.txt: /app-ads.txt</div>
    </div>
  </div>;
}
