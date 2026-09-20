import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Plus, Search, Trash2, School as SchoolIcon } from "lucide-react";

const inp = "w-full px-3 py-2 rounded-xl border-2 border-input bg-background font-bold text-sm";

type Row = { id: string; name: string };

/** Admin management of governorates → districts → schools. */
export function SchoolsPanel() {
  const qc = useQueryClient();
  const [govId, setGovId] = useState("");
  const [distId, setDistId] = useState("");
  const [term, setTerm] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const govs = useQuery({
    queryKey: ["governorates"],
    staleTime: 600_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("governorates").select("id,name").order("name");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const dists = useQuery({
    queryKey: ["districts", govId],
    enabled: !!govId,
    queryFn: async () => {
      const { data, error } = await supabase.from("districts").select("id,name").eq("governorate_id", govId).order("name");
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const schools = useQuery({
    queryKey: ["admin-schools", distId, term],
    enabled: !!distId,
    queryFn: async () => {
      let q = supabase.from("schools").select("id,name").eq("district_id", distId).order("name").limit(200);
      if (term.trim().length >= 2) q = q.ilike("name", `%${term.trim()}%`);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  async function add() {
    if (!distId) return toast.error("اختر المركز أولاً");
    if (name.trim().length < 3) return toast.error("اسم المدرسة قصير");
    setBusy(true);
    const { error } = await supabase.from("schools").insert({ district_id: distId, name: name.trim() });
    setBusy(false);
    if (error) return toast.error("المدرسة موجودة بالفعل أو تعذّرت الإضافة");
    setName("");
    qc.invalidateQueries({ queryKey: ["admin-schools"] });
    toast.success("تمت الإضافة");
  }

  async function del(id: string) {
    const { error } = await supabase.from("schools").delete().eq("id", id);
    if (error) return toast.error("تعذّر الحذف");
    qc.invalidateQueries({ queryKey: ["admin-schools"] });
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <select value={govId} onChange={(e) => { setGovId(e.target.value); setDistId(""); }} className={inp}>
          <option value="">المحافظة</option>
          {(govs.data ?? []).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select value={distId} onChange={(e) => setDistId(e.target.value)} className={inp}>
          <option value="">المركز / الإدارة</option>
          {(dists.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>

      <div className="flex items-center gap-2 border-2 border-input rounded-xl px-3 bg-background">
        <Search className="w-4 h-4 text-muted-foreground" />
        <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="ابحث عن مدرسة…" className="flex-1 py-2 bg-transparent outline-none font-bold text-sm" />
      </div>

      <div className="flex items-center gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسم مدرسة جديدة" className={inp} />
        <button onClick={add} disabled={busy} className="p-2.5 rounded-xl bg-primary text-primary-foreground shrink-0">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
        </button>
      </div>

      {!distId && <p className="text-xs font-bold text-muted-foreground text-center py-6">اختر المحافظة ثم المركز لعرض المدارس.</p>}
      {distId && (
        <div className="space-y-2">
          {schools.isLoading && <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />}
          {(schools.data ?? []).map((s) => (
            <div key={s.id} className="flex items-center gap-2 bg-card border-2 border-border rounded-xl p-2.5">
              <SchoolIcon className="w-4 h-4 text-primary" />
              <span className="flex-1 font-bold text-sm">{s.name}</span>
              <button onClick={() => del(s.id)} className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {!schools.isLoading && (schools.data ?? []).length === 0 && (
            <p className="text-xs font-bold text-muted-foreground text-center py-4">لا مدارس مسجّلة هنا بعد.</p>
          )}
        </div>
      )}
    </div>
  );
}
