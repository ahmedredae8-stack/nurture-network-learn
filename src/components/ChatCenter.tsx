import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ForumFeed } from "@/components/ForumFeed";
import { AvatarBubble } from "@/components/AvatarBubble";
import { toast } from "sonner";
import { Users, User, School, ShieldCheck, Send, Loader2, Search } from "lucide-react";
import { useIsAdmin } from "@/lib/useIsAdmin";

type Tab = "public" | "dm" | "school" | "admin";

type Msg = { id: string; sender_id: string; body: string; created_at: string };
type Mate = { id: string; display_name: string | null; username: string | null; avatar_url: string | null };

/** Chat hub: public forum, one-to-one chat, the automatic school group, and a line to the admins. */
export function ChatCenter() {
  const [tab, setTab] = useState<Tab>("public");
  return (
    <div>
      <div className="grid grid-cols-4 gap-1 bg-secondary p-1 rounded-2xl mb-4 text-[11px] sm:text-xs">
        <Pill active={tab === "public"} onClick={() => setTab("public")} icon={<Users className="w-4 h-4" />} label="عامة" />
        <Pill active={tab === "dm"} onClick={() => setTab("dm")} icon={<User className="w-4 h-4" />} label="خاص" />
        <Pill active={tab === "school"} onClick={() => setTab("school")} icon={<School className="w-4 h-4" />} label="مدرستي" />
        <Pill active={tab === "admin"} onClick={() => setTab("admin")} icon={<ShieldCheck className="w-4 h-4" />} label="الإدارة" />
      </div>

      {tab === "public" && <ForumFeed />}
      {tab === "dm" && <DirectChat />}
      {tab === "school" && <SchoolChat />}
      {tab === "admin" && <AdminChat />}
    </div>
  );
}

function Pill({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button onClick={onClick} className={`flex items-center justify-center gap-1 py-2 rounded-xl font-extrabold transition ${active ? "bg-card text-primary shadow" : "text-muted-foreground"}`}>
      {icon}
      {label}
    </button>
  );
}

function useMe() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setId(data.user?.id ?? null));
  }, []);
  return id;
}

/** Live message thread for one conversation. */
function Thread({ conversationId, emptyText }: { conversationId: string | null; emptyText: string }) {
  const qc = useQueryClient();
  const me = useMe();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const messages = useQuery({
    queryKey: ["chat-messages", conversationId],
    enabled: !!conversationId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("id,sender_id,body,created_at")
        .eq("conversation_id", conversationId!)
        .order("created_at", { ascending: true })
        .limit(300);
      if (error) throw error;
      return (data ?? []) as Msg[];
    },
  });

  const senderIds = useMemo(() => [...new Set((messages.data ?? []).map((m) => m.sender_id))], [messages.data]);
  const people = useQuery({
    queryKey: ["chat-people", senderIds],
    enabled: senderIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from("public_profiles").select("id,display_name,username,avatar_url").in("id", senderIds);
      return new Map((data ?? []).map((p) => [p.id, p as Mate]));
    },
  });

  useEffect(() => {
    if (!conversationId) return;
    const channel = supabase
      .channel(`chat-${conversationId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `conversation_id=eq.${conversationId}` }, () => {
        qc.invalidateQueries({ queryKey: ["chat-messages", conversationId] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, qc]);

  async function send() {
    const text = body.trim();
    if (!text || !conversationId || !me) return;
    setSending(true);
    try {
      const { error } = await supabase.from("chat_messages").insert({ conversation_id: conversationId, sender_id: me, body: text.slice(0, 2000) });
      if (error) throw error;
      setBody("");
      qc.invalidateQueries({ queryKey: ["chat-messages", conversationId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "فشل الإرسال");
    } finally {
      setSending(false);
    }
  }

  if (!conversationId) return <p className="text-sm font-bold text-muted-foreground text-center py-8">{emptyText}</p>;

  return (
    <div className="bg-card border-2 border-border rounded-2xl p-3">
      <div className="max-h-[50vh] overflow-y-auto space-y-3 mb-3">
        {messages.isLoading && <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />}
        {(messages.data ?? []).length === 0 && !messages.isLoading && (
          <p className="text-sm font-bold text-muted-foreground text-center py-6">لا رسائل بعد — ابدأ الكلام 👋</p>
        )}
        {(messages.data ?? []).map((m) => {
          const mine = m.sender_id === me;
          const who = people.data?.get(m.sender_id);
          return (
            <div key={m.id} className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}>
              <AvatarBubble url={who?.avatar_url ?? null} name={who?.display_name ?? "طالب"} size={32} />
              <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm font-bold ${mine ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
                {!mine && <div className="text-[11px] opacity-70 mb-0.5">{who?.display_name ?? "طالب"}</div>}
                {m.body}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="اكتب رسالة…"
          maxLength={2000}
          className="flex-1 px-4 py-3 rounded-xl border-2 border-input bg-background focus:border-primary outline-none font-bold"
        />
        <button onClick={send} disabled={sending} className="p-3 rounded-xl bg-primary text-primary-foreground disabled:opacity-50">
          {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
}

/** One-to-one chat: search a student, open (or create) a private conversation. */
function DirectChat() {
  const me = useMe();
  const [term, setTerm] = useState("");
  const [peer, setPeer] = useState<Mate | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  const results = useQuery({
    queryKey: ["chat-search", term],
    enabled: term.trim().length >= 2,
    queryFn: async () => {
      const { data } = await supabase
        .from("public_profiles")
        .select("id,display_name,username,avatar_url")
        .ilike("display_name", `%${term.trim()}%`)
        .limit(15);
      return (data ?? []).filter((p) => p.id !== me) as Mate[];
    },
  });

  async function open(mate: Mate) {
    if (!me) return;
    setOpening(true);
    setPeer(mate);
    try {
      const { data: mine } = await supabase.from("chat_members").select("conversation_id").eq("user_id", me);
      const ids = (mine ?? []).map((r) => r.conversation_id);
      let found: string | null = null;
      if (ids.length) {
        const { data: shared } = await supabase.from("chat_members").select("conversation_id").eq("user_id", mate.id).in("conversation_id", ids);
        const candidates = (shared ?? []).map((r) => r.conversation_id);
        if (candidates.length) {
          const { data: convs } = await supabase.from("chat_conversations").select("id").eq("kind", "dm").in("id", candidates).limit(1);
          found = convs?.[0]?.id ?? null;
        }
      }
      if (!found) {
        const { data: created, error } = await supabase
          .from("chat_conversations")
          .insert({ kind: "dm", created_by: me, title: mate.display_name })
          .select("id")
          .single();
        if (error) throw error;
        found = created.id;
        const { error: memErr } = await supabase.from("chat_members").insert([
          { conversation_id: found, user_id: me },
          { conversation_id: found, user_id: mate.id },
        ]);
        if (memErr) throw memErr;
      }
      setConversationId(found);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "تعذّر فتح المحادثة");
    } finally {
      setOpening(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 bg-card border-2 border-border rounded-2xl px-3">
        <Search className="w-4 h-4 text-muted-foreground" />
        <input
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setConversationId(null);
            setPeer(null);
          }}
          placeholder="ابحث عن اسم زميل…"
          className="flex-1 py-3 bg-transparent outline-none font-bold"
        />
      </div>

      {!conversationId && (
        <div className="space-y-2">
          {(results.data ?? []).map((m) => (
            <button key={m.id} onClick={() => open(m)} className="w-full flex items-center gap-2 bg-card border-2 border-border rounded-2xl p-3 hover:border-primary text-right">
              <AvatarBubble url={m.avatar_url} name={m.display_name ?? "طالب"} size={36} />
              <span className="font-extrabold">{m.display_name ?? "طالب"}</span>
            </button>
          ))}
          {opening && <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto" />}
        </div>
      )}

      {conversationId && (
        <>
          <div className="font-extrabold text-primary">محادثة مع {peer?.display_name ?? "زميل"}</div>
          <Thread conversationId={conversationId} emptyText="اختر زميلاً للبدء" />
        </>
      )}
      {!conversationId && term.trim().length < 2 && (
        <p className="text-sm font-bold text-muted-foreground text-center py-6">اكتب حرفين على الأقل للبحث عن زميل.</p>
      )}
    </div>
  );
}

/** Automatic group for every student of the same school. */
function SchoolChat() {
  const me = useMe();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "no-school">("loading");

  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    (async () => {
      const { data: profile } = await supabase.from("profiles").select("school_id,school_name").eq("id", me).maybeSingle();
      const schoolId = profile?.school_id ?? null;
      if (!schoolId) {
        if (!cancelled) setState("no-school");
        return;
      }
      let conv: string | null = null;
      const { data: existing } = await supabase.from("chat_conversations").select("id").eq("kind", "school").eq("school_id", schoolId).maybeSingle();
      conv = existing?.id ?? null;
      if (!conv) {
        const { data: created, error } = await supabase
          .from("chat_conversations")
          .insert({ kind: "school", school_id: schoolId, created_by: me, title: profile?.school_name ?? "جروب المدرسة" })
          .select("id")
          .maybeSingle();
        if (error) {
          const { data: retry } = await supabase.from("chat_conversations").select("id").eq("kind", "school").eq("school_id", schoolId).maybeSingle();
          conv = retry?.id ?? null;
        } else conv = created?.id ?? null;
      }
      if (conv) await supabase.from("chat_members").upsert({ conversation_id: conv, user_id: me });
      if (!cancelled) {
        setConversationId(conv);
        setState("ready");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [me]);

  if (state === "loading") return <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto my-8" />;
  if (state === "no-school") return <p className="text-sm font-bold text-muted-foreground text-center py-8">حدّد مدرستك من ملفك الشخصي لتنضم لجروب مدرستك.</p>;
  return <Thread conversationId={conversationId} emptyText="جروب مدرستك" />;
}

/**
 * The line to the platform admins.
 * A student sees their own thread; an admin sees every student thread (inbox)
 * and can answer inside it, so messages really reach the admins.
 */
function AdminChat() {
  const me = useMe();
  const { data: isAdmin } = useIsAdmin();
  if (isAdmin) return <AdminInbox />;
  return <StudentAdminThread me={me} />;
}

function StudentAdminThread({ me }: { me: string | null }) {
  const [conversationId, setConversationId] = useState<string | null>(null);

  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    (async () => {
      const { data: mine } = await supabase.from("chat_members").select("conversation_id").eq("user_id", me);
      const ids = (mine ?? []).map((r) => r.conversation_id);
      let conv: string | null = null;
      if (ids.length) {
        const { data } = await supabase.from("chat_conversations").select("id").eq("kind", "admin").in("id", ids).limit(1);
        conv = data?.[0]?.id ?? null;
      }
      if (!conv) {
        const { data: created } = await supabase
          .from("chat_conversations")
          .insert({ kind: "admin", created_by: me, title: "الإدارة" })
          .select("id")
          .maybeSingle();
        conv = created?.id ?? null;
        if (conv) await supabase.from("chat_members").upsert({ conversation_id: conv, user_id: me });
      }
      if (!cancelled) setConversationId(conv);
    })();
    return () => {
      cancelled = true;
    };
  }, [me]);

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-bold text-muted-foreground">رسالتك تصل لإدارة nilex مباشرة، والرد يظهر هنا.</p>
      <Thread conversationId={conversationId} emptyText="اكتب للإدارة" />
    </div>
  );
}

/** Admin inbox: every student ↔ admin thread, newest first. */
function AdminInbox() {
  const me = useMe();
  const [open, setOpen] = useState<{ id: string; who: string } | null>(null);

  const threads = useQuery({
    queryKey: ["admin-inbox"],
    queryFn: async () => {
      const { data: convs } = await supabase
        .from("chat_conversations")
        .select("id,created_by,created_at")
        .eq("kind", "admin")
        .order("created_at", { ascending: false })
        .limit(200);
      const rows = (convs ?? []) as { id: string; created_by: string | null; created_at: string }[];
      const ids = [...new Set(rows.map((r) => r.created_by).filter(Boolean))] as string[];
      const { data: people } = ids.length
        ? await supabase.from("public_profiles").select("id,display_name,avatar_url").in("id", ids)
        : { data: [] };
      const map = new Map((people ?? []).map((p) => [p.id, p as Mate]));
      return rows.map((r) => ({ ...r, person: r.created_by ? map.get(r.created_by) ?? null : null }));
    },
  });

  async function openThread(conversationId: string, who: string) {
    if (me) await supabase.from("chat_members").upsert({ conversation_id: conversationId, user_id: me });
    setOpen({ id: conversationId, who });
  }

  if (open) {
    return (
      <div className="space-y-2">
        <button onClick={() => setOpen(null)} className="text-xs font-extrabold text-primary">→ رجوع لكل الرسائل</button>
        <div className="font-extrabold">{open.who}</div>
        <Thread conversationId={open.id} emptyText="لا رسائل" />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-bold text-muted-foreground">صندوق رسائل الإدارة — اضغط على أي محادثة للرد.</p>
      {threads.isLoading && <Loader2 className="w-5 h-5 animate-spin text-primary mx-auto my-6" />}
      {threads.data?.length === 0 && <p className="text-sm font-bold text-muted-foreground text-center py-8">لا رسائل من الطلاب بعد.</p>}
      {(threads.data ?? []).map((t) => (
        <button
          key={t.id}
          onClick={() => openThread(t.id, t.person?.display_name ?? "طالب")}
          className="w-full flex items-center gap-2 bg-card border-2 border-border rounded-2xl p-3 hover:border-primary text-right"
        >
          <AvatarBubble url={t.person?.avatar_url ?? null} name={t.person?.display_name ?? "طالب"} size={36} />
          <span className="font-extrabold flex-1">{t.person?.display_name ?? "طالب"}</span>
          <span className="text-[10px] font-bold text-muted-foreground">{new Date(t.created_at).toLocaleDateString("ar-EG")}</span>
        </button>
      ))}
    </div>
  );
}
