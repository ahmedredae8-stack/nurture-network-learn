import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, MessageCircle, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type ProjectMessage = { id: string; sender_id: string; body: string; from_admin: boolean; created_at: string };

export function ProjectAdminThread({ projectId, compact = false, asAdmin = false }: { projectId: string; compact?: boolean; asAdmin?: boolean }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(!compact);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const messages = useQuery({
    queryKey: ["project-admin-messages", projectId],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase.from("admin_messages").select("id,sender_id,body,from_admin,created_at").eq("project_id", projectId).order("created_at");
      if (error) throw error;
      return (data ?? []) as ProjectMessage[];
    },
  });

  async function send() {
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) throw new Error("سجّل دخولك أولاً");
      const { error } = await supabase.from("admin_messages").insert({ project_id: projectId, sender_id: data.user.id, body: text.slice(0, 2000), from_admin: asAdmin });
      if (error) throw error;
      setBody("");
      await qc.invalidateQueries({ queryKey: ["project-admin-messages", projectId] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذّر إرسال الرسالة");
    } finally {
      setSending(false);
    }
  }

  if (!open) {
    return <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-xs font-extrabold text-primary"><MessageCircle className="h-4 w-4" /> محادثة المشروع مع الإدارة</button>;
  }

  return (
    <div className="mt-3 rounded-2xl border-2 border-border bg-background p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-extrabold">محادثة خاصة بالمشروع</span>
        {compact && <button onClick={() => setOpen(false)} className="text-[11px] font-bold text-muted-foreground">إغلاق</button>}
      </div>
      <div className="mb-2 max-h-56 space-y-2 overflow-y-auto">
        {messages.isLoading && <Loader2 className="mx-auto h-4 w-4 animate-spin text-primary" />}
        {messages.data?.length === 0 && <p className="py-3 text-center text-xs font-bold text-muted-foreground">لا توجد رسائل بعد.</p>}
        {messages.data?.map((message) => (
          <div key={message.id} className={`flex ${message.from_admin ? "justify-start" : "justify-end"}`}>
            <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs font-bold ${message.from_admin ? "bg-secondary" : "bg-primary text-primary-foreground"}`}>
              <div className="mb-0.5 text-[9px] opacity-70">{message.from_admin ? "الإدارة" : "صاحب المشروع"}</div>
              {message.body}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={body} onChange={(event) => setBody(event.target.value)} onKeyDown={(event) => event.key === "Enter" && void send()} placeholder="اكتب رسالة عن هذا المشروع…" className="min-w-0 flex-1 rounded-xl border-2 border-input bg-card px-3 py-2 text-xs font-bold outline-none focus:border-primary" />
        <button onClick={() => void send()} disabled={sending || !body.trim()} className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50" aria-label="إرسال"><Send className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
