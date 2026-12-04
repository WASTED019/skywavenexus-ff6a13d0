import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useEffect, useMemo, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { divisions } from "@/data/divisions";
import { compressImage } from "@/lib/image-compress";
import { iconFor, SERVICE_ICON_NAMES } from "@/lib/service-lines";
import { hasMin, can, roleLabel, type Role, rank } from "@/lib/permissions";
import { SocialAccountsEditor } from "@/components/SocialAccountsEditor";
import { readSocialSettings, writeSocialSettings, type SocialAccount } from "@/lib/social-accounts";
import { Button } from "@/components/ui/button";
import { approvePasswordResetAndSendEmailFn } from "@/lib/account.functions";
import { History, Undo2 } from "lucide-react";

const STATUSES = ["New","Reviewed","Contacted","Quotation Sent","Quote Accepted","In Progress","Completed","Rejected / Not suitable"] as const;
const PRIORITIES = ["Low","Medium","High","Urgent"] as const;
const QUOTE_STATUSES = ["Not sent","Drafted","Sent","Accepted","Declined"] as const;
const FOLLOWUP_STATUSES = ["None","Scheduled","Done","Overdue"] as const;
const ASSIGNABLE_ROLES = ["super_admin","admin","staff","viewer","customer"] as const;

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin Dashboard — SKYWAVE NEXUS" }, { name: "description", content: "Manage SKYWAVE NEXUS website content, member accounts and service requests." }, { property: "og:title", content: "Admin Dashboard — SKYWAVE NEXUS" }, { property: "og:description", content: "SKYWAVE NEXUS content and account management." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminPage,
});

type Req = Record<string, unknown> & {
  id: string; ref: string; created_at: string; full_name: string; phone: string;
  whatsapp: string | null; email: string; county: string; town: string;
  client_type: string | null; division_id: string; division_name: string;
  service_id: string; service_name: string; description: string; urgency: string;
  follow_up_method: string | null; follow_up_date: string | null;
  status: string; admin_feedback: string | null; internal_notes: string | null;
  division_details: Record<string, string> | null; user_id: string | null;
  priority: string | null; assigned_staff: string | null;
  quote_status: string | null; follow_up_status: string | null;
  quote_amount?: number | null; quote_currency?: string | null; quote_accepted_at?: string | null;
};

type UserRow = {
  id: string; username: string | null; full_name: string | null;
  email: string | null; is_active: boolean; delete_requested: boolean; roles: string[];
};

type Tab = "dashboard"|"requests"|"leads"|"homepage"|"service_lines"|"showcase"|"blog"|"media"|"careers_privacy"|"settings"|"members"|"users"|"resets"|"activity";

function AdminPage() {
  const navigate = useNavigate();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [tab, setTab] = useState<Tab>("dashboard");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { if (!cancelled) navigate({ to: "/sign-in" }); return; }
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
      const list = (roles ?? []).map((r) => r.role as Role);
      const best = list.reduce<Role>((acc, r) => (rank(r) > rank(acc) ? r : acc), null);
      if (cancelled) return;
      if (!can(best, "view_admin")) { await supabase.auth.signOut(); navigate({ to: "/sign-in" }); return; }
      setRole(best);
      setAuthed(true);
    })();
    return () => { cancelled = true; };
  }, [navigate]);

  if (authed === null) return null;

  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: "dashboard", label: "Dashboard", show: true },
    { id: "requests", label: "Requests", show: can(role, "manage_requests") },
    { id: "leads", label: "Chat Leads", show: true },
    { id: "homepage", label: "Homepage", show: can(role, "edit_content") },
    { id: "service_lines", label: "Service Lines", show: can(role, "edit_content") },
    { id: "showcase", label: "Selected Work", show: can(role, "edit_content") },
    { id: "blog", label: "Blog", show: can(role, "edit_content") },
    { id: "media", label: "Media", show: can(role, "edit_content") },
    { id: "careers_privacy", label: "Careers & Privacy", show: can(role, "edit_content") },
    { id: "settings", label: "Settings", show: can(role, "edit_content") },
    { id: "members", label: "Members", show: hasMin(role, "admin") },
    { id: "users", label: "Users & Roles", show: can(role, "manage_users") },
    { id: "resets", label: "Password Resets", show: can(role, "manage_resets") },
    { id: "activity", label: "Activity Log", show: can(role, "view_activity") },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <section className="mx-auto w-full max-w-7xl px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
            <p className="text-xs text-muted-foreground">Signed in as {roleLabel(role)}</p>
          </div>
          <div className="flex items-center gap-2">
            <a href="/davis/admin" target="_blank" rel="noreferrer" title="Personal portfolio editor" className="rounded-md px-3 py-2 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground">Portfolio editor ↗</a>
            <button onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/sign-in" }); }} className="rounded-md border px-3 py-2 text-sm">Sign out</button>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-5 border-b">
          <div className="flex flex-wrap gap-1">
            {tabs.filter(t => t.show).map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`rounded-t-md px-3 py-2 text-sm font-medium ${tab===t.id ? "bg-brand-blue text-white" : "text-muted-foreground hover:bg-secondary"}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          {tab === "dashboard" && <DashboardPanel />}
          {tab === "requests" && <RequestsPanel role={role} />}
          {tab === "leads" && <ChatLeadsPanel role={role} />}
          {tab === "homepage" && <HomepagePanel role={role} />}
          {tab === "service_lines" && <ServiceLinesPanel />}
          {tab === "showcase" && <ShowcasePanel role={role} />}
          {tab === "blog" && <BlogPanel role={role} />}
          {tab === "media" && <MediaPanel role={role} />}
          {tab === "careers_privacy" && <CareersPrivacyPanel role={role} />}
          {tab === "settings" && <SettingsPanel />}
          {tab === "users" && <UsersPanel />}
          {tab === "members" && <MembersPanel />}
          {tab === "resets" && <ResetsPanel />}
          {tab === "activity" && <ActivityPanel />}
        </div>
      </section>
      <Footer />
    </div>
  );
}

/* ===================== DASHBOARD ===================== */
function DashboardPanel() {
  const [stats, setStats] = useState({ requests: 0, pendingResets: 0, slides: 0, activeSlides: 0, media: 0 });
  useEffect(() => {
    (async () => {
      const [r, pr, sl, slA, md] = await Promise.all([
        supabase.from("service_requests").select("id", { count: "exact", head: true }),
        supabase.from("password_reset_requests").select("id", { count: "exact", head: true }).eq("status","pending"),
        supabase.from("homepage_slides").select("id", { count: "exact", head: true }),
        supabase.from("homepage_slides").select("id", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("media_assets").select("id", { count: "exact", head: true }),
      ]);
      setStats({ requests: r.count ?? 0, pendingResets: pr.count ?? 0, slides: sl.count ?? 0, activeSlides: slA.count ?? 0, media: md.count ?? 0 });
    })();
  }, []);
  const Card = ({ k, v, sub }: { k: string; v: number; sub?: string }) => (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{k}</div>
      <div className="mt-1 text-2xl font-bold text-brand-navy">{v}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card k="Total Requests" v={stats.requests} />
      <Card k="Pending Resets" v={stats.pendingResets} />
      <Card k="Slides" v={stats.slides} sub={`${stats.activeSlides} active on homepage`} />
      <Card k="Media Assets" v={stats.media} />
    </div>
  );
}

/* ===================== REQUESTS ===================== */
function RequestsPanel({ role }: { role: Role }) {
  const [list, setList] = useState<Req[]>([]);
  const [active, setActive] = useState<Req | null>(null);
  const [staff, setStaff] = useState<UserRow[]>([]);
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fDiv, setFDiv] = useState("");

  const refresh = useCallback(async () => {
    const { data } = await supabase.from("service_requests").select("*").order("created_at", { ascending: false });
    setList((data ?? []) as Req[]);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    (async () => {
      const [{ data: profs }, { data: roleRows }] = await Promise.all([
        supabase.from("profiles").select("id, username, full_name, email, is_active, delete_requested"),
        supabase.from("user_roles").select("user_id, role"),
      ]);
      const map = new Map<string, string[]>();
      for (const r of (roleRows ?? []) as { user_id: string; role: string }[]) {
        const a = map.get(r.user_id) ?? []; a.push(r.role); map.set(r.user_id, a);
      }
      const all = ((profs ?? []) as Omit<UserRow,"roles">[]).map((p) => ({ ...p, roles: map.get(p.id) ?? [] }));
      setStaff(all.filter(u => u.roles.some(r => ["staff","admin","super_admin"].includes(r))));
    })();
  }, []);

  const filtered = useMemo(() => list.filter((r) => {
    if (fStatus && r.status !== fStatus) return false;
    if (fDiv && r.division_id !== fDiv) return false;
    if (q && !`${r.ref} ${r.full_name} ${r.phone} ${r.email}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }), [list, q, fStatus, fDiv]);

  const update = async (id: string, payload: Record<string, unknown>) => {
    const { error } = await supabase.rpc("update_request_meta", { _id: id, _payload: payload as any });
    if (error) { alert(error.message); return; }
    await refresh();
    if (active && active.id === id) setActive((a) => a ? { ...a, ...payload } as Req : a);
  };

  return (
    <>
      <div className="grid gap-3 md:grid-cols-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="rounded-md border px-3 py-2 text-sm" />
        <select value={fDiv} onChange={(e) => setFDiv(e.target.value)} className="rounded-md border px-3 py-2 text-sm">
          <option value="">All service lines</option>
          {divisions.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
        </select>
        <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="rounded-md border px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl border bg-card shadow-soft">
        <table className="min-w-full text-sm">
          <thead className="bg-secondary text-left text-xs uppercase tracking-wider">
            <tr>{["Ref","Date","Client","Service","Priority","Status","Quote","Action"].map(h => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (<tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">No requests.</td></tr>)}
            {filtered.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="px-3 py-2 font-mono text-xs">{r.ref}</td>
                <td className="px-3 py-2 text-xs">{new Date(r.created_at).toLocaleDateString()}</td>
                <td className="px-3 py-2">{r.full_name}</td>
                <td className="px-3 py-2 text-xs">{r.service_name}</td>
                <td className="px-3 py-2 text-xs">{r.priority || "—"}</td>
                <td className="px-3 py-2 text-xs">{r.status}</td>
                <td className="px-3 py-2 text-xs">{r.quote_status || "—"}</td>
                <td className="px-3 py-2"><button onClick={() => setActive(r)} className="rounded-md bg-brand-blue px-3 py-1 text-xs font-semibold text-white">View</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setActive(null)}>
          <div onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-card p-6 shadow-elegant">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">{active.ref}</div>
                <h3 className="text-lg font-bold">{active.full_name}</h3>
                <div className="text-xs">{active.email} · {active.phone}</div>
              </div>
              <button onClick={() => setActive(null)} className="rounded-md border px-2 py-1 text-xs">Close</button>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm">{active.description}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Field label="Status">
                <select defaultValue={active.status} onBlur={(e) => update(active.id, { status: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm">
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Priority">
                <select defaultValue={active.priority || ""} onBlur={(e) => update(active.id, { priority: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm">
                  <option value="">—</option>
                  {PRIORITIES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Quote amount (KES)">
                <input key={active.id + String(active.quote_amount ?? "")} type="number" min={0} step="0.01" defaultValue={active.quote_amount ?? ""}
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (v === String(active.quote_amount ?? "")) return;
                    if (v && !(Number(v) >= 0)) return;
                    update(active.id, v ? { quote_amount: v, quote_status: "Sent" } : { quote_amount: "" });
                  }}
                  className="w-full rounded-md border px-3 py-2 text-sm" placeholder="Client can accept once set" />
                {active.quote_accepted_at && <span className="mt-1 block text-xs font-semibold text-brand-green">Accepted by client {new Date(active.quote_accepted_at).toLocaleString()}</span>}
              </Field>
              <Field label="Quote Status">
                <select defaultValue={active.quote_status || ""} onBlur={(e) => update(active.id, { quote_status: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm">
                  <option value="">—</option>
                  {QUOTE_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Follow-up Status">
                <select defaultValue={active.follow_up_status || ""} onBlur={(e) => update(active.id, { follow_up_status: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm">
                  <option value="">—</option>
                  {FOLLOWUP_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Assigned Staff">
                <select defaultValue={active.assigned_staff || ""} onBlur={(e) => update(active.id, { assigned_staff: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm">
                  <option value="">— Unassigned —</option>
                  {staff.map((u) => <option key={u.id} value={u.id}>{u.full_name || u.username || u.email}</option>)}
                </select>
              </Field>
              <Field label="Admin feedback (visible to customer)" full>
                <textarea defaultValue={active.admin_feedback || ""} onBlur={(e) => update(active.id, { admin_feedback: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" rows={3} />
              </Field>
              <Field label="Internal notes (admin only)" full>
                <textarea defaultValue={active.internal_notes || ""} onBlur={(e) => update(active.id, { internal_notes: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" rows={3} />
              </Field>
            </div>
            {!can(role, "manage_requests") && <p className="mt-3 text-xs text-destructive">You do not have permission to edit.</p>}
          </div>
        </div>
      )}
    </>
  );
}

function Field({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block ${full ? "sm:col-span-2" : ""}`}>
      <span className="mb-1 block text-xs font-semibold">{label}</span>
      {children}
    </label>
  );
}

type CmsContentType = "service_line" | "portfolio_item" | "blog_post" | "site_settings";
type CmsVersion = { id: string; content_key: string; payload: Record<string, unknown>; action: string; created_at: string };

function SavedVersionHistory({ contentType, contentKey, onRestore }: {
  contentType: CmsContentType;
  contentKey: string;
  onRestore: (payload: Record<string, unknown>) => void;
}) {
  const [versions, setVersions] = useState<CmsVersion[] | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const toggle = async () => {
    if (open) { setOpen(false); return; }
    setOpen(true);
    if (versions !== null) return;
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from("cms_content_versions")
      .select("id, content_key, payload, action, created_at")
      .eq("content_type", contentType)
      .eq("content_key", contentKey)
      .order("created_at", { ascending: false })
      .limit(12);
    setLoading(false);
    if (queryError) {
      setError("Saved versions could not be loaded.");
      setVersions([]);
      return;
    }
    setVersions(((data ?? []) as unknown as CmsVersion[]));
  };

  const actionLabels: Record<string, string> = {
    existing: "Starting restore point",
    created: "Saved when created",
    before_update: "Before an edit",
    before_delete: "Before deletion",
  };

  return (
    <div className="min-w-0">
      <Button type="button" variant="outline" size="sm" onClick={toggle} aria-expanded={open}>
        <History className="size-4" /> Saved versions
      </Button>
      {open && (
        <div className="mt-3 border-t pt-3">
          {loading && <p className="text-xs text-muted-foreground">Loading versions…</p>}
          {error && <p className="text-xs text-destructive">{error}</p>}
          {versions?.length === 0 && !loading && !error && <p className="text-xs text-muted-foreground">No saved versions yet.</p>}
          {versions && versions.length > 0 && (
            <ul className="divide-y">
              {versions.map((version) => {
                const title = String(version.payload["title"] ?? version.payload["slug"] ?? version.payload["id"] ?? contentKey);
                return (
                  <li key={version.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="min-w-0 text-xs">
                      <strong className="block truncate">{title}</strong>
                      <span className="text-muted-foreground">{new Date(version.created_at).toLocaleString()} · {actionLabels[version.action] ?? "Saved version"}</span>
                    </span>
                    <Button type="button" variant="outline" size="sm" onClick={() => onRestore(version.payload)}>Load into form</Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/* ===================== HOMEPAGE ===================== */
type Slide = { id: string; image_url: string|null; title: string|null; subtitle: string|null; button_text: string|null; button_link: string|null; display_order: number; is_active: boolean };
type HC = { id: string; hero_title: string|null; hero_subtitle: string|null; hero_body: string|null; button_text: string|null; button_link: string|null; sections?: Record<string, any> | null };

function HomepagePanel({ role }: { role: Role }) {
  const [hc, setHc] = useState<HC | null>(null);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [newSlideKey, setNewSlideKey] = useState(0);
  const [versions, setVersions] = useState<Array<{ id: string; created_at: string; payload: HC }>>([]);
  const [msg, setMsg] = useState("");

  const reload = useCallback(async () => {
    const { data: c } = await supabase.from("homepage_content").select("*").eq("id","hero").maybeSingle();
    setHc(c as HC);
    const { data: s } = await supabase.from("homepage_slides").select("*").order("display_order");
    setSlides((s ?? []) as Slide[]);
    const { data: v } = await supabase.from("homepage_content_versions").select("id, created_at, payload").order("created_at", { ascending: false }).limit(10);
    setVersions((v ?? []) as Array<{ id: string; created_at: string; payload: HC }>);
  }, []);
  useEffect(() => { reload(); }, [reload]);

  const saveContent = async () => {
    if (!hc) return;
    const { error } = await supabase.rpc("update_homepage_content", { _payload: hc as any });
    setMsg(error ? error.message : "Saved.");
    if (!error) await reload();
  };

  const upsertSlide = async (s: Partial<Slide>) => {
    const { error } = await supabase.rpc("upsert_slide", { _payload: s as any });
    setMsg(error ? error.message : "Slide saved.");
    if (!error) await reload();
  };
  const deleteSlide = async (id: string) => {
    if (!confirm("Delete this slide?")) return;
    const { error } = await supabase.rpc("delete_slide", { _id: id });
    setMsg(error ? error.message : "Deleted.");
    if (!error) await reload();
  };
  const restore = async (payload: HC) => {
    setHc(payload);
    setMsg("Restored — click Save to apply.");
  };

  if (!hc) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const activeCount = slides.filter(s => s.is_active).length;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border bg-card p-6 shadow-soft">
        <h2 className="text-lg font-bold">Hero</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Field label="Hero title"><input value={hc.hero_title || ""} onChange={(e) => setHc({ ...hc, hero_title: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
          <Field label="Subtitle"><input value={hc.hero_subtitle || ""} onChange={(e) => setHc({ ...hc, hero_subtitle: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
          <Field label="Body" full><textarea value={hc.hero_body || ""} onChange={(e) => setHc({ ...hc, hero_body: e.target.value })} rows={3} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
          <Field label="Button text"><input value={hc.button_text || ""} onChange={(e) => setHc({ ...hc, button_text: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
          <Field label="Button link"><input value={hc.button_link || ""} onChange={(e) => setHc({ ...hc, button_link: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button onClick={saveContent} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Save</button>
          {msg && <span className="text-xs text-muted-foreground">{msg}</span>}
        </div>
        {versions.length > 0 && (
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-semibold">Restore previous version</summary>
            <ul className="mt-2 space-y-1 text-xs">
              {versions.map((v) => (
                <li key={v.id} className="flex items-center justify-between border-t py-2">
                  <span>{new Date(v.created_at).toLocaleString()} · {v.payload.hero_title?.slice(0,40)}</span>
                  <button onClick={() => restore(v.payload)} className="rounded-md border px-2 py-1">Restore</button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section className="rounded-2xl border bg-card p-6 shadow-soft">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Slideshow</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${activeCount > 0 ? "bg-brand-green/20 text-brand-navy" : "bg-muted text-muted-foreground"}`}>
            {activeCount} active · {slides.length} total {activeCount > 5 ? "(max 5 will show)" : ""}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Active slides play as the background of the homepage hero. Toggle <strong>Active</strong> and click Save.</p>
        <div className="mt-4 flex flex-wrap items-end gap-3 rounded-xl border bg-secondary/40 p-4">
          <Field label="Seconds per image">
            <input
              type="number"
              min={2}
              max={60}
              value={Math.round((Number(hc.sections?.slide_interval_ms) || 6000) / 1000)}
              onChange={(e) => setHc({ ...hc, sections: { ...(hc.sections || {}), slide_interval_ms: Math.max(2, Math.min(60, Number(e.target.value) || 6)) * 1000 } })}
              className="w-28 rounded-md border px-3 py-2 text-sm"
            />
          </Field>
          <button onClick={saveContent} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">Save timing</button>
        </div>
        <div className="mt-4 space-y-4">
          {slides.map((s) => (
            <SlideEditor key={s.id} slide={s} onSave={upsertSlide} onDelete={() => deleteSlide(s.id)} canDelete={can(role, "delete_content")} />
          ))}
          <SlideEditor
            key={`new-${newSlideKey}`}
            slide={{ id: "", image_url: "", title: "", subtitle: "", button_text: "", button_link: "", display_order: slides.length, is_active: true }}
            onSave={async (s) => { await upsertSlide({ ...s, id: undefined }); setNewSlideKey((k) => k + 1); }}
            canDelete={false}
            isNew
          />
        </div>
      </section>
    </div>
  );
}

function SlideEditor({ slide, onSave, onDelete, canDelete, isNew }: { slide: Slide; onSave: (s: Partial<Slide>) => void; onDelete?: () => void; canDelete: boolean; isNew?: boolean }) {
  const [s, setS] = useState(slide);
  return (
    <div className="rounded-xl border p-4">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Image" full><ImageField value={s.image_url || ""} onChange={(v) => setS({ ...s, image_url: v })} /></Field>
        <Field label="Title"><input value={s.title || ""} onChange={(e) => setS({ ...s, title: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Subtitle"><input value={s.subtitle || ""} onChange={(e) => setS({ ...s, subtitle: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Button text"><input value={s.button_text || ""} onChange={(e) => setS({ ...s, button_text: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Button link"><input value={s.button_link || ""} onChange={(e) => setS({ ...s, button_link: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Order"><input type="number" value={s.display_order} onChange={(e) => setS({ ...s, display_order: parseInt(e.target.value) || 0 })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.is_active} onChange={(e) => setS({ ...s, is_active: e.target.checked })} /> Active</label>
        <button onClick={() => onSave(s)} className="rounded-md bg-brand-blue px-3 py-1 text-xs font-semibold text-white">{isNew ? "Add slide" : "Save"}</button>
        {canDelete && onDelete && <button onClick={onDelete} className="rounded-md border border-destructive px-3 py-1 text-xs text-destructive">Delete</button>}
      </div>
    </div>
  );
}

/* ===================== IMAGE FIELD (URL + Media Picker + Inline Upload) ===================== */
function ImageField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [picking, setPicking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true); setMsg("");
    try {
      const compressed = await compressImage(file);
      const path = `${Date.now()}-${compressed.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error: upErr } = await supabase.storage.from("site-media").upload(path, compressed, { contentType: compressed.type, upsert: false });
      if (upErr) { setMsg(upErr.message); return; }
      const { data: urlData } = supabase.storage.from("site-media").getPublicUrl(path);
      const { error } = await supabase.rpc("register_media", { _payload: {
        storage_path: path, public_url: urlData.publicUrl, title: file.name, alt_text: file.name,
        mime_type: compressed.type, size_bytes: String(compressed.size),
      } as any });
      if (error) { setMsg(error.message); return; }
      onChange(urlData.publicUrl);
    } finally {
      setUploading(false); e.target.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Image URL — paste, pick or upload" className="min-w-[200px] flex-1 rounded-md border px-3 py-2 text-sm" />
        <button type="button" onClick={() => setPicking(true)} className="rounded-md border px-3 py-2 text-xs font-semibold">Pick from Media</button>
        <label className="cursor-pointer rounded-md border px-3 py-2 text-xs font-semibold">
          {uploading ? "Uploading…" : "Upload"}
          <input type="file" accept="image/*" onChange={onUpload} disabled={uploading} className="hidden" />
        </label>
        {value && <button type="button" onClick={() => onChange("")} className="rounded-md border border-destructive px-3 py-2 text-xs text-destructive">Clear</button>}
      </div>
      {msg && <p className="text-xs text-destructive">{msg}</p>}
      {value && (
        <img src={value} alt="" className="h-24 w-40 rounded-md border object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = "0.3"; }} />
      )}
      {picking && <MediaPickerModal onClose={() => setPicking(false)} onPick={(url) => { onChange(url); setPicking(false); }} />}
    </div>
  );
}

function MediaPickerModal({ onClose, onPick }: { onClose: () => void; onPick: (url: string) => void }) {
  const [list, setList] = useState<Media[]>([]);
  const [q, setQ] = useState("");
  useEffect(() => {
    supabase.from("media_assets").select("*").order("created_at", { ascending: false })
      .then(({ data }) => setList((data ?? []) as Media[]));
  }, []);
  const filtered = list.filter(m => !q || `${m.title||""} ${m.alt_text||""} ${m.storage_path}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[85vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-card shadow-elegant">
        <div className="flex items-center justify-between border-b p-4">
          <h3 className="text-lg font-bold">Pick an image</h3>
          <button onClick={onClose} className="rounded-md border px-2 py-1 text-xs">Close</button>
        </div>
        <div className="border-b p-3">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search media…" className="w-full rounded-md border px-3 py-2 text-sm" />
        </div>
        <div className="grid max-h-[60vh] gap-3 overflow-y-auto p-4 sm:grid-cols-3 md:grid-cols-4">
          {filtered.map((m) => (
            <button key={m.id} type="button" onClick={() => onPick(m.public_url)} className="group overflow-hidden rounded-md border bg-card text-left hover:border-brand-blue">
              <img src={m.public_url} alt={m.alt_text || ""} className="aspect-square w-full object-cover" />
              <div className="truncate p-2 text-xs">{m.title || m.storage_path}</div>
            </button>
          ))}
          {filtered.length === 0 && <p className="col-span-full text-center text-sm text-muted-foreground">No media yet. Upload via the Media tab or the Upload button above.</p>}
        </div>
      </div>
    </div>
  );
}

/* ===================== SERVICE LINES ===================== */
type SL = { slug: string; title: string; short_desc: string|null; full_desc: string|null; services: Array<{ name: string; explanation?: string }>; button_link: string|null; image_url: string|null; display_order: number; is_active?: boolean; icon?: string|null; updated_at?: string };
function ServiceLinesPanel() {
  const [list, setList] = useState<SL[]>([]);
  const [msg, setMsg] = useState("");
  const [adding, setAdding] = useState(false);
  const reload = async () => {
    const { data } = await supabase.from("service_lines").select("*").order("display_order");
    setList(((data ?? []) as unknown) as SL[]);
  };
  useEffect(() => { reload(); }, []);
  const save = async (sl: SL, originalSlug?: string): Promise<boolean> => {
    if (originalSlug && originalSlug !== sl.slug) {
      const { error: rErr } = await supabase.rpc("rename_service_line", { _old_slug: originalSlug, _new_slug: sl.slug } as any);
      if (rErr) { setMsg(rErr.message); return false; }
    }
    const { error } = await supabase.rpc("upsert_service_line", { _payload: sl as any });
    setMsg(error ? error.message : "Saved — live on the site now.");
    if (!error) { setAdding(false); await reload(); return true; }
    return false;
  };
  const remove = async (slug: string) => {
    if (!confirm(`Delete service line "${slug}"? This cannot be undone.`)) return;
    const { error } = await supabase.rpc("delete_service_line", { _slug: slug } as any);
    setMsg(error ? error.message : "Deleted.");
    if (!error) reload();
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">Service Lines</h2>
        <div className="flex gap-2">
          <button onClick={() => setAdding(true)} className="rounded-md bg-brand-blue px-3 py-1.5 text-xs font-semibold text-white">+ New service line</button>
          <a href="/divisions" target="_blank" rel="noopener noreferrer" className="rounded-md border px-3 py-1.5 text-xs font-semibold text-brand-blue hover:bg-brand-blue/5">View on site ↗</a>
        </div>
      </div>
      {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
      {adding && (
        <SLEditor
          key="new"
          isNew
          sl={{ slug: "", title: "", short_desc: "", full_desc: "", services: [], button_link: "", image_url: "", display_order: list.length, is_active: true, icon: "wifi" }}
          onSaveRow={(row) => save(row)}
          onCancel={() => setAdding(false)}
        />
      )}
      {list.map((sl) => (
        <SLEditor key={`${sl.slug}-${sl.updated_at ?? ""}`} sl={sl} onSaveRow={(row) => save(row, sl.slug)} onDelete={() => remove(sl.slug)} />
      ))}
    </div>
  );
}

function SLEditor({ sl: initial, onSaveRow, onDelete, onCancel, isNew }: { sl: SL; onSaveRow: (s: SL) => Promise<boolean>; onDelete?: () => void; onCancel?: () => void; isNew?: boolean }) {
  const [sl, setSl] = useState<SL>(initial);
  const [saved, setSaved] = useState<SL>(initial);
  const onChange = (next: SL) => setSl(next);
  const [servicesText, setServicesText] = useState((initial.services || []).map(s => s.name).join("\n"));
  const [savedServicesText, setSavedServicesText] = useState((initial.services || []).map(s => s.name).join("\n"));
  const [notice, setNotice] = useState("");
  const dirty = JSON.stringify([sl, servicesText]) !== JSON.stringify([saved, savedServicesText]);
  const undoChanges = () => { setSl(saved); setServicesText(savedServicesText); setNotice(""); };
  const restoreVersion = (payload: Record<string, unknown>) => {
    const restored = payload as unknown as SL;
    setSl(restored);
    setServicesText((restored.services ?? []).map((service) => service.name).join("\n"));
    setNotice("Saved version loaded. Click Save to apply it.");
  };
  const save = async () => {
    if (await onSaveRow(sl)) {
      setSaved(sl);
      setSavedServicesText(servicesText);
      setNotice("");
    }
  };
  return (
    <section className="rounded-2xl border bg-card p-6 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-bold">{sl.title || (isNew ? "New service line" : sl.slug)}
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${sl.is_active === false ? "bg-destructive/10 text-destructive" : "bg-secondary"}`}>{sl.is_active === false ? "Hidden" : "Live"}</span>
        </h3>
        {onDelete && <button onClick={onDelete} className="rounded-md border border-destructive px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/5">Delete</button>}
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Field label="Title"><input value={sl.title} onChange={(e) => onChange({ ...sl, title: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="URL id (slug)"><input value={sl.slug} onChange={(e) => onChange({ ...sl, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} placeholder="e.g. energy-systems" className="w-full rounded-md border px-3 py-2 text-sm font-mono" /></Field>
        <Field label="Display order"><input type="number" value={sl.display_order} onChange={(e) => onChange({ ...sl, display_order: Number(e.target.value) || 0 })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Visible on site">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={sl.is_active !== false} onChange={(e) => onChange({ ...sl, is_active: e.target.checked })} /> Show this service line publicly</label>
        </Field>
        <Field label="Icon (shown when there is no image)">
          <div className="flex items-center gap-2">
            {(() => { const I = iconFor(sl.slug, sl.icon); return <I className="size-5 text-brand-blue" />; })()}
            <select value={sl.icon || ""} onChange={(e) => onChange({ ...sl, icon: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm">
              <option value="">Default</option>
              {SERVICE_ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </Field>
        <Field label="Button link"><input value={sl.button_link || ""} onChange={(e) => onChange({ ...sl, button_link: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Image" full><ImageField value={sl.image_url || ""} onChange={(v) => onChange({ ...sl, image_url: v })} /></Field>
        <Field label="Short description" full><textarea value={sl.short_desc || ""} onChange={(e) => onChange({ ...sl, short_desc: e.target.value })} rows={2} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Full description" full><textarea value={sl.full_desc || ""} onChange={(e) => onChange({ ...sl, full_desc: e.target.value })} rows={4} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Services (one per line)" full>
          <textarea value={servicesText} onChange={(e) => { setServicesText(e.target.value); onChange({ ...sl, services: e.target.value.split("\n").filter(Boolean).map(name => ({ name })) }); }} rows={6} className="w-full rounded-md border px-3 py-2 text-sm font-mono" />
        </Field>
      </div>
      <div className="mt-3 flex gap-2">
        <button onClick={save} disabled={!sl.slug || !sl.title} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{isNew ? "Create" : "Save"}</button>
        {onCancel && <button onClick={onCancel} className="rounded-md border px-4 py-2 text-sm font-semibold">Cancel</button>}
      </div>
      {!isNew && (
        <div className="mt-4 border-t pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={undoChanges} disabled={!dirty}><Undo2 className="size-4" /> Undo unsaved</Button>
            <SavedVersionHistory contentType="service_line" contentKey={initial.slug} onRestore={restoreVersion} />
          </div>
          {notice && <p className="mt-2 text-xs text-muted-foreground">{notice}</p>}
        </div>
      )}
    </section>
  );
}

/* ===================== MEDIA ===================== */
type Media = { id: string; storage_path: string; public_url: string; title: string|null; alt_text: string|null; category: string|null; created_at: string; size_bytes: number|null };
function MediaPanel({ role }: { role: Role }) {
  const [list, setList] = useState<Media[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const reload = async () => {
    const { data } = await supabase.from("media_assets").select("*").order("created_at", { ascending: false });
    setList((data ?? []) as Media[]);
  };
  useEffect(() => { reload(); }, []);

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setBusy(true); setMsg("");
    try {
      const compressed = await compressImage(file);
      const path = `${Date.now()}-${compressed.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error: upErr } = await supabase.storage.from("site-media").upload(path, compressed, { contentType: compressed.type, upsert: false });
      if (upErr) { setMsg(upErr.message); return; }
      const { data: urlData } = supabase.storage.from("site-media").getPublicUrl(path);
      const { error } = await supabase.rpc("register_media", { _payload: {
        storage_path: path, public_url: urlData.publicUrl, title: file.name, alt_text: file.name,
        mime_type: compressed.type, size_bytes: String(compressed.size),
      } as any });
      if (error) { setMsg(error.message); return; }
      setMsg("Uploaded."); reload();
    } finally {
      setBusy(false); e.target.value = "";
    }
  };

  const del = async (id: string) => {
    if (!confirm("Delete media?")) return;
    const { error } = await supabase.rpc("delete_media", { _id: id });
    setMsg(error ? error.message : "Deleted."); if (!error) reload();
  };

  return (
    <div>
      <div className="rounded-2xl border bg-card p-4 shadow-soft">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">
          <input type="file" accept="image/*" onChange={onUpload} disabled={busy} className="hidden" />
          {busy ? "Uploading…" : "Upload image"}
        </label>
        {msg && <span className="ml-3 text-xs text-muted-foreground">{msg}</span>}
        <p className="mt-2 text-xs text-muted-foreground">Images are auto-compressed to max 1920px JPEG.</p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {list.map((m) => (
          <div key={m.id} className="rounded-xl border bg-card p-3 shadow-soft">
            <img src={m.public_url} alt={m.alt_text || ""} className="aspect-square w-full rounded-md object-cover" />
            <div className="mt-2 truncate text-xs font-semibold">{m.title || m.storage_path}</div>
            <div className="text-[10px] text-muted-foreground">{m.size_bytes ? Math.round(m.size_bytes/1024) + "KB" : ""}</div>
            <div className="mt-2 flex gap-1">
              <CopyUrlButton url={m.public_url} />
              {can(role, "delete_content") && <button onClick={() => del(m.id)} className="rounded-md border border-destructive px-2 py-1 text-xs text-destructive">Delete</button>}
            </div>
          </div>
        ))}
        {list.length === 0 && <p className="col-span-full text-sm text-muted-foreground">No media yet.</p>}
      </div>
    </div>
  );
}

function CopyUrlButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement("textarea");
        ta.value = url; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        document.execCommand("copy"); document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt("Copy URL:", url);
    }
  };
  return (
    <button type="button" onClick={copy} className="flex-1 rounded-md border px-2 py-1 text-xs">
      {copied ? "Copied!" : "Copy URL"}
    </button>
  );
}

/* ===================== SETTINGS ===================== */
type Settings = { id: string; phone: string|null; whatsapp: string|null; email: string|null; location: string|null; logo_url: string|null; footer_text: string|null; social_links: Record<string,string>; footer_links: Array<{label:string;href:string}> };
function SettingsPanel() {
  const [s, setS] = useState<Settings | null>(null);
  const [saved, setSaved] = useState<Settings | null>(null);
  const [msg, setMsg] = useState("");
  const [socialAccounts, setSocialAccounts] = useState<SocialAccount[]>([]);
  const [savedSocialAccounts, setSavedSocialAccounts] = useState<SocialAccount[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => { (async () => {
    const { data } = await supabase.from("site_settings").select("*").eq("id","global").maybeSingle();
    const d = (data ?? null) as unknown as Settings | null;
    setS(d);
    setSaved(d);
    if (d) {
      const accounts = readSocialSettings(d.social_links ?? {});
      setSocialAccounts(accounts);
      setSavedSocialAccounts(accounts);
    }
  })(); }, []);

  if (!s) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const dirty = !!saved && JSON.stringify({ ...s, socialAccounts }) !== JSON.stringify({ ...saved, socialAccounts: savedSocialAccounts });
  const undoChanges = () => {
    if (!saved) return;
    setS(saved);
    setSocialAccounts(savedSocialAccounts);
    setMsg("");
  };
  const restoreVersion = (payload: Record<string, unknown>) => {
    const restored = payload as unknown as Settings;
    setS(restored);
    setSocialAccounts(readSocialSettings(restored.social_links ?? {}));
    setMsg("Saved version loaded. Click Save to apply it.");
  };

  const save = async () => {
    setSaving(true); setMsg("");
    try {
      const social = writeSocialSettings(s.social_links ?? {}, socialAccounts);
      const { error } = await supabase.rpc("update_site_settings", { _payload: { ...s, social_links: social } as any });
      if (error) throw error;
      const updated = { ...s, social_links: social };
      const accounts = readSocialSettings(social);
      setS(updated);
      setSaved(updated);
      setSocialAccounts(accounts);
      setSavedSocialAccounts(accounts);
      window.dispatchEvent(new Event("site-settings-updated"));
      setMsg("Saved.");
    } catch (error) { setMsg(error instanceof Error ? error.message : "Could not save settings. Check social URLs."); }
    finally { setSaving(false); }
  };

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-soft">
      <h2 className="text-lg font-bold">Website Settings</h2>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <Field label="Phone"><input value={s.phone || ""} onChange={(e) => setS({ ...s, phone: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="WhatsApp"><input value={s.whatsapp || ""} onChange={(e) => setS({ ...s, whatsapp: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Email"><input value={s.email || ""} onChange={(e) => setS({ ...s, email: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Location"><input value={s.location || ""} onChange={(e) => setS({ ...s, location: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Logo" full><ImageField value={s.logo_url || ""} onChange={(v) => setS({ ...s, logo_url: v })} /></Field>
        <Field label="Footer text" full><textarea value={s.footer_text || ""} onChange={(e) => setS({ ...s, footer_text: e.target.value })} rows={2} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
      </div>
      <h3 className="mb-3 mt-6 text-sm font-semibold">Social accounts</h3>
      <SocialAccountsEditor accounts={socialAccounts} onChange={setSocialAccounts} />
      <div className="mt-4 flex items-center gap-3">
        <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
        <Button type="button" variant="outline" onClick={undoChanges} disabled={!dirty || saving}><Undo2 className="size-4" /> Undo unsaved</Button>
        {msg && <span className="text-xs">{msg}</span>}
      </div>
      <div className="mt-4 border-t pt-3">
        <SavedVersionHistory contentType="site_settings" contentKey="global" onRestore={restoreVersion} />
      </div>
    </section>
  );
}

/* ===================== USERS ===================== */
function UsersPanel() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string|null>(null);
  const [msg, setMsg] = useState("");

  const reload = async () => {
    const [{ data: profs }, { data: roleRows }] = await Promise.all([
      supabase.from("profiles").select("id, username, full_name, email, is_active, delete_requested").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    const map = new Map<string,string[]>();
    for (const r of (roleRows ?? []) as { user_id: string; role: string }[]) {
      const a = map.get(r.user_id) ?? []; a.push(r.role); map.set(r.user_id, a);
    }
    setUsers(((profs ?? []) as Omit<UserRow,"roles">[]).map((p) => ({ ...p, roles: map.get(p.id) ?? [] })));
  };
  useEffect(() => { reload(); }, []);

  const setRoleFor = async (target: UserRow, role: string) => {
    setMsg(""); setBusy(target.id);
    const { error } = await supabase.rpc("set_user_role", { _target: target.id, _role: role as any });
    setBusy(null);
    setMsg(error ? error.message : `${target.username || target.email} → ${role}`);
    if (!error) reload();
  };

  const filtered = users.filter(u => !q || `${u.username||""} ${u.full_name||""} ${u.email||""}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="rounded-md border px-3 py-2 text-sm" />
        {msg && <span className="text-xs">{msg}</span>}
      </div>
      <div className="mt-3 overflow-x-auto rounded-2xl border bg-card shadow-soft">
        <table className="min-w-full text-sm">
          <thead className="bg-secondary text-left text-xs uppercase tracking-wider">
            <tr>{["User","Email","Current role","Change role"].map(h => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
          </thead>
          <tbody>
            {filtered.map((u) => {
              const best = u.roles.reduce<Role>((acc, r) => (rank(r) > rank(acc) ? (r as Role) : acc), null);
              return (
                <tr key={u.id} className="border-t">
                  <td className="px-3 py-2">{u.username || u.full_name || "—"}</td>
                  <td className="px-3 py-2 text-xs">{u.email || "—"}</td>
                  <td className="px-3 py-2 text-xs"><span className="rounded-full bg-secondary px-2 py-0.5">{roleLabel(best)}</span></td>
                  <td className="px-3 py-2">
                    <select defaultValue={best || ""} onChange={(e) => setRoleFor(u, e.target.value)} disabled={busy === u.id} className="rounded-md border px-2 py-1 text-xs">
                      <option value="" disabled>—</option>
                      {ASSIGNABLE_ROLES.map(r => <option key={r} value={r}>{roleLabel(r as Role)}</option>)}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">The system refuses to demote the last super admin.</p>
    </div>
  );
}

/* ===================== MEMBERS DIRECTORY ===================== */
type MemberRow = {
  id: string; full_name: string | null; username: string | null; email: string | null;
  phone: string | null; whatsapp: string | null; is_active: boolean; created_at: string; roles: string[];
};

function MembersPanel() {
  const [rows, setRows] = useState<MemberRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      const [{ data: profs, error }, { data: roleRows }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, username, email, phone, whatsapp, is_active, created_at").order("created_at", { ascending: false }),
        supabase.from("user_roles").select("user_id, role"),
      ]);
      if (error) setErr(error.message);
      const map = new Map<string, string[]>();
      for (const r of (roleRows ?? []) as { user_id: string; role: string }[]) {
        const a = map.get(r.user_id) ?? []; a.push(r.role); map.set(r.user_id, a);
      }
      setRows(((profs ?? []) as Omit<MemberRow, "roles">[]).map((p) => ({ ...p, roles: map.get(p.id) ?? [] })));
      setLoading(false);
    })();
  }, []);

  const term = q.trim().toLowerCase();
  const filtered = rows.filter((m) => !term || `${m.full_name || ""} ${m.username || ""} ${m.email || ""}`.toLowerCase().includes(term));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email…" className="w-full max-w-sm rounded-md border px-3 py-2 text-sm" />
        <span className="text-xs text-muted-foreground">{filtered.length} of {rows.length} members</span>
      </div>
      {err && <p className="mt-2 text-xs text-destructive">{err}</p>}
      <div className="mt-3 overflow-x-auto rounded-2xl border bg-card shadow-soft">
        <table className="min-w-full text-sm">
          <thead className="bg-secondary text-left text-xs uppercase tracking-wider">
            <tr>{["Name","Email","Phone / WhatsApp","Role","Signed up","Status"].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">Loading…</td></tr>}
            {!loading && filtered.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">No members found.</td></tr>}
            {filtered.map((m) => {
              const best = m.roles.reduce<Role>((acc, r) => (rank(r) > rank(acc) ? (r as Role) : acc), null);
              return (
                <tr key={m.id} className="border-t">
                  <td className="px-3 py-2">{m.full_name || m.username || "—"}</td>
                  <td className="px-3 py-2 text-xs">{m.email || "—"}</td>
                  <td className="px-3 py-2 text-xs">{m.phone || "—"}{m.whatsapp ? ` / ${m.whatsapp}` : ""}</td>
                  <td className="px-3 py-2 text-xs"><span className="rounded-full bg-secondary px-2 py-0.5">{roleLabel(best)}</span></td>
                  <td className="px-3 py-2 text-xs">{new Date(m.created_at).toLocaleDateString()}</td>
                  <td className="px-3 py-2 text-xs">
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${m.is_active ? "bg-secondary" : "bg-destructive/10 text-destructive"}`}>{m.is_active ? "Active" : "Inactive"}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ===================== PASSWORD RESETS ===================== */
type Reset = { id: string; identifier: string; email: string|null; status: string; reason: string|null; requested_at: string; expires_at: string };
function ResetsPanel() {
  const [list, setList] = useState<Reset[]>([]);
  const [msg, setMsg] = useState("");
  const approveAndSend = useServerFn(approvePasswordResetAndSendEmailFn);

  const reload = async () => {
    const { data } = await supabase.from("password_reset_requests").select("*").order("requested_at", { ascending: false });
    setList((data ?? []) as Reset[]);
  };
  useEffect(() => { reload(); }, []);

  const approve = async (id: string) => {
    try {
      const result = await approveAndSend({ data: { id } });
      setMsg(result.message);
      if (result.ok) await reload();
    } catch {
      setMsg("The reset request could not be processed. Please try again.");
    }
  };
  const reject = async (id: string) => {
    const reason = prompt("Reason (optional):") || "";
    const { error } = await supabase.rpc("reject_password_reset", { _id: id, _reason: reason });
    setMsg(error ? error.message : "Rejected.");
    if (!error) reload();
  };

  return (
    <div>
      {msg && <p className="text-xs">{msg}</p>}
      <div className="mt-3 overflow-x-auto rounded-2xl border bg-card shadow-soft">
        <table className="min-w-full text-sm">
          <thead className="bg-secondary text-left text-xs uppercase tracking-wider">
            <tr>{["Requested","Identifier","Status","Expires","Action"].map(h => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
          </thead>
          <tbody>
            {list.length === 0 && (<tr><td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">No reset requests.</td></tr>)}
            {list.map((r) => {
              const expired = new Date(r.expires_at) < new Date();
              return (
                <tr key={r.id} className="border-t">
                  <td className="px-3 py-2 text-xs">{new Date(r.requested_at).toLocaleString()}</td>
                  <td className="px-3 py-2">{r.identifier}</td>
                  <td className="px-3 py-2 text-xs">{r.status}{expired && r.status === "pending" ? " (expired)" : ""}</td>
                  <td className="px-3 py-2 text-xs">{new Date(r.expires_at).toLocaleString()}</td>
                  <td className="px-3 py-2">
                    {(r.status === "pending" || r.status === "approved") && !expired ? (
                      <div className="flex gap-1">
                        <button onClick={() => approve(r.id)} className="rounded-md bg-brand-blue px-3 py-1 text-xs font-semibold text-white">
                          {r.status === "pending" ? "Approve & email link" : "Resend reset link"}
                        </button>
                        {r.status === "pending" && <button onClick={() => reject(r.id)} className="rounded-md border border-destructive px-3 py-1 text-xs text-destructive">Reject</button>}
                      </div>
                    ) : <span className="text-xs text-muted-foreground">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ===================== ACTIVITY LOG ===================== */
type Log = { id: string; actor_id: string|null; action: string; entity_type: string|null; entity_id: string|null; created_at: string; old_value: unknown; new_value: unknown };
function ActivityPanel() {
  const [list, setList] = useState<Log[]>([]);
  useEffect(() => { (async () => {
    const { data } = await supabase.from("admin_activity_log").select("*").order("created_at", { ascending: false }).limit(200);
    setList((data ?? []) as Log[]);
  })(); }, []);
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card shadow-soft">
      <table className="min-w-full text-sm">
        <thead className="bg-secondary text-left text-xs uppercase tracking-wider">
          <tr>{["When","Action","Entity","Actor"].map(h => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
        </thead>
        <tbody>
          {list.length === 0 && (<tr><td colSpan={4} className="px-3 py-8 text-center text-muted-foreground">No activity yet.</td></tr>)}
          {list.map((l) => (
            <tr key={l.id} className="border-t">
              <td className="px-3 py-2 text-xs">{new Date(l.created_at).toLocaleString()}</td>
              <td className="px-3 py-2 text-xs">{l.action}</td>
              <td className="px-3 py-2 text-xs">{l.entity_type}{l.entity_id ? ` · ${l.entity_id.slice(0, 8)}` : ""}</td>
              <td className="px-3 py-2 text-xs font-mono">{l.actor_id?.slice(0, 8) || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ===================== SHOWCASE (Selected Work) ===================== */
type ShowcaseRow = { id: string; title: string; division_id: string; division_name: string; description: string|null; location: string|null; outcome: string|null; image_url: string|null; display_order: number; is_active: boolean; updated_at?: string };
function ShowcasePanel({ role }: { role: Role }) {
  const [list, setList] = useState<ShowcaseRow[]>([]);
  const [newKey, setNewKey] = useState(0);
  const [msg, setMsg] = useState("");
  const reload = useCallback(async () => {
    const { data } = await supabase.from("showcase_items").select("*").order("display_order");
    setList((data ?? []) as ShowcaseRow[]);
  }, []);
  useEffect(() => { reload(); }, [reload]);
  const save = async (s: Partial<ShowcaseRow>): Promise<boolean> => {
    const { error } = await supabase.rpc("upsert_showcase_item", { _payload: s as any });
    setMsg(error ? error.message : "Saved."); if (!error) { await reload(); return true; }
    return false;
  };
  const del = async (id: string) => {
    if (!confirm("Delete this item?")) return;
    const { error } = await supabase.rpc("delete_showcase_item", { _id: id });
    setMsg(error ? error.message : "Deleted."); if (!error) reload();
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">Selected Work (Showcase)</h2>
        <a href="/skywave-nexus?preview=1" target="_blank" rel="noopener noreferrer" className="rounded-md border px-3 py-1.5 text-xs font-semibold text-brand-blue hover:bg-brand-blue/5">Preview drafts on site ↗</a>
      </div>
      {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
      {list.map((s) => (
        <ShowcaseEditor key={`${s.id}-${s.updated_at ?? ""}`} item={s} onSave={save} onDelete={() => del(s.id)} canDelete={can(role, "delete_content")} />
      ))}
      <ShowcaseEditor
        key={`new-${newKey}`}
        item={{ id: "", title: "", division_id: "food-safety", division_name: "Food Safety & Compliance Solutions", description: "", location: "", outcome: "", image_url: "", display_order: list.length, is_active: true }}
        onSave={async (s) => { const ok = await save({ ...s, id: undefined }); if (ok) setNewKey((k) => k+1); return ok; }}
        canDelete={false}
        isNew
      />
    </div>
  );
}

function ShowcaseEditor({ item, onSave, onDelete, canDelete, isNew }: { item: ShowcaseRow; onSave: (s: Partial<ShowcaseRow>) => Promise<boolean>; onDelete?: () => void; canDelete: boolean; isNew?: boolean }) {
  const [s, setS] = useState(item);
  const [saved, setSaved] = useState(item);
  const [notice, setNotice] = useState("");
  const dirty = JSON.stringify(s) !== JSON.stringify(saved);
  const restoreVersion = (payload: Record<string, unknown>) => {
    setS(payload as unknown as ShowcaseRow);
    setNotice("Saved version loaded. Click Save to apply it.");
  };
  const save = async () => {
    if (await onSave(s)) { setSaved(s); setNotice(""); }
  };
  return (
    <section className="rounded-2xl border bg-card p-6 shadow-soft">
      <h3 className="text-lg font-bold">{isNew ? "Add new item" : s.title}</h3>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Field label="Title"><input value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Service line">
          <select value={s.division_id} onChange={(e) => {
            const opt = divisions.find(d => d.id === e.target.value);
            setS({ ...s, division_id: e.target.value, division_name: opt?.title || s.division_name });
          }} className="w-full rounded-md border px-3 py-2 text-sm">
            {divisions.map(d => <option key={d.id} value={d.id}>{d.title}</option>)}
          </select>
        </Field>
        <Field label="Location"><input value={s.location || ""} onChange={(e) => setS({ ...s, location: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Order"><input type="number" value={s.display_order} onChange={(e) => setS({ ...s, display_order: parseInt(e.target.value)||0 })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Image" full><ImageField value={s.image_url || ""} onChange={(v) => setS({ ...s, image_url: v })} /></Field>
        <Field label="Description" full><textarea value={s.description || ""} onChange={(e) => setS({ ...s, description: e.target.value })} rows={3} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Outcome" full><textarea value={s.outcome || ""} onChange={(e) => setS({ ...s, outcome: e.target.value })} rows={2} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.is_active} onChange={(e) => setS({ ...s, is_active: e.target.checked })} /> Active (shown on site)</label>
        <button onClick={save} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">{isNew ? "Add item" : "Save"}</button>
        {canDelete && onDelete && <button onClick={onDelete} className="rounded-md border border-destructive px-3 py-1 text-xs text-destructive">Delete</button>}
      </div>
      {!isNew && (
        <div className="mt-4 border-t pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => { setS(saved); setNotice(""); }} disabled={!dirty}><Undo2 className="size-4" /> Undo unsaved</Button>
            <SavedVersionHistory contentType="portfolio_item" contentKey={item.id} onRestore={restoreVersion} />
          </div>
          {notice && <p className="mt-2 text-xs text-muted-foreground">{notice}</p>}
        </div>
      )}
    </section>
  );
}

/* ===================== BLOG ===================== */
type BlogRow = { id: string; slug: string; title: string; category: string|null; summary: string|null; body: string|null; image_url: string|null; published_at: string; is_published: boolean; display_order: number; updated_at?: string };
function BlogPanel({ role }: { role: Role }) {
  const [list, setList] = useState<BlogRow[]>([]);
  const [newKey, setNewKey] = useState(0);
  const [msg, setMsg] = useState("");
  const reload = useCallback(async () => {
    const { data } = await supabase.from("blog_posts").select("*").order("published_at", { ascending: false });
    setList((data ?? []) as BlogRow[]);
  }, []);
  useEffect(() => { reload(); }, [reload]);
  const save = async (p: Partial<BlogRow>): Promise<boolean> => {
    const { error } = await supabase.rpc("upsert_blog_post", { _payload: p as any });
    setMsg(error ? error.message : "Saved."); if (!error) { await reload(); return true; }
    return false;
  };
  const del = async (id: string) => {
    if (!confirm("Delete this post?")) return;
    const { error } = await supabase.rpc("delete_blog_post", { _id: id });
    setMsg(error ? error.message : "Deleted."); if (!error) reload();
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">Blog Posts</h2>
        <a href="/blog?preview=1" target="_blank" rel="noopener noreferrer" className="rounded-md border px-3 py-1.5 text-xs font-semibold text-brand-blue hover:bg-brand-blue/5">Preview drafts on site ↗</a>
      </div>
      {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
      {list.map((p) => (
        <BlogEditor key={`${p.id}-${p.updated_at ?? ""}`} post={p} onSave={save} onDelete={() => del(p.id)} canDelete={can(role, "delete_content")} />
      ))}
      <BlogEditor
        key={`new-${newKey}`}
        post={{ id: "", slug: "", title: "", category: "", summary: "", body: "", image_url: "", published_at: new Date().toISOString().slice(0,10), is_published: true, display_order: 0 }}
        onSave={async (p) => { const ok = await save({ ...p, id: undefined }); if (ok) setNewKey((k) => k+1); return ok; }}
        canDelete={false}
        isNew
      />
    </div>
  );
}

function BlogEditor({ post, onSave, onDelete, canDelete, isNew }: { post: BlogRow; onSave: (p: Partial<BlogRow>) => Promise<boolean>; onDelete?: () => void; canDelete: boolean; isNew?: boolean }) {
  const [p, setP] = useState(post);
  const [saved, setSaved] = useState(post);
  const [notice, setNotice] = useState("");
  const dirty = JSON.stringify(p) !== JSON.stringify(saved);
  const restoreVersion = (payload: Record<string, unknown>) => {
    setP(payload as unknown as BlogRow);
    setNotice("Saved version loaded. Click Save to apply it.");
  };
  const save = async () => {
    if (await onSave(p)) { setSaved(p); setNotice(""); }
  };
  return (
    <section className="rounded-2xl border bg-card p-6 shadow-soft">
      <h3 className="text-lg font-bold">{isNew ? "Add new post" : p.title}</h3>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Field label="Title"><input value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Slug (URL id)"><input value={p.slug} onChange={(e) => setP({ ...p, slug: e.target.value })} placeholder="auto-generated if blank" className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Category"><input value={p.category || ""} onChange={(e) => setP({ ...p, category: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Published date"><input type="date" value={p.published_at?.slice(0,10) || ""} onChange={(e) => setP({ ...p, published_at: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Cover image" full><ImageField value={p.image_url || ""} onChange={(v) => setP({ ...p, image_url: v })} /></Field>
        <Field label="Summary" full><textarea value={p.summary || ""} onChange={(e) => setP({ ...p, summary: e.target.value })} rows={2} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Body" full><textarea value={p.body || ""} onChange={(e) => setP({ ...p, body: e.target.value })} rows={8} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.is_published} onChange={(e) => setP({ ...p, is_published: e.target.checked })} /> Published</label>
        <button onClick={save} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">{isNew ? "Add post" : "Save"}</button>
        {canDelete && onDelete && <button onClick={onDelete} className="rounded-md border border-destructive px-3 py-1 text-xs text-destructive">Delete</button>}
      </div>
      {!isNew && (
        <div className="mt-4 border-t pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => { setP(saved); setNotice(""); }} disabled={!dirty}><Undo2 className="size-4" /> Undo unsaved</Button>
            <SavedVersionHistory contentType="blog_post" contentKey={post.id} onRestore={restoreVersion} />
          </div>
          {notice && <p className="mt-2 text-xs text-muted-foreground">{notice}</p>}
        </div>
      )}
    </section>
  );
}

/* ===================== CHAT LEADS ===================== */
type ChatLead = {
  id: string; name: string|null; phone: string|null; email: string|null;
  division_of_interest: string|null; description: string|null; scale_context: string|null;
  location: string|null; timeline: string|null; created_at: string;
};
function ChatLeadsPanel({ role }: { role: Role }) {
  const [list, setList] = useState<ChatLead[]>([]);
  const [msg, setMsg] = useState("");
  const reload = useCallback(async () => {
    const { data, error } = await supabase.from("chatbot_leads").select("*").order("created_at", { ascending: false });
    if (error) setMsg(error.message);
    setList(((data ?? []) as unknown) as ChatLead[]);
  }, []);
  useEffect(() => { reload(); }, [reload]);
  const del = async (id: string) => {
    if (!confirm("Delete this lead?")) return;
    const { error } = await supabase.from("chatbot_leads").delete().eq("id", id);
    setMsg(error ? error.message : "Deleted."); if (!error) reload();
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{list.length} lead{list.length === 1 ? "" : "s"} captured by the website assistant.</p>
        <button onClick={reload} className="rounded-md border px-3 py-1 text-xs">Refresh</button>
      </div>
      {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
      {list.length === 0 && <p className="text-sm text-muted-foreground">No chat leads yet.</p>}
      {list.map((l) => (
        <section key={l.id} className="rounded-2xl border bg-card p-5 shadow-soft">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold">{l.name || "Unnamed visitor"}</h3>
              <p className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString()}</p>
            </div>
            {can(role, "delete_content") && (
              <button onClick={() => del(l.id)} className="rounded-md border border-destructive px-3 py-1 text-xs text-destructive">Delete</button>
            )}
          </div>
          <dl className="mt-3 grid gap-2 text-sm md:grid-cols-2">
            <div><dt className="text-xs text-muted-foreground">Phone</dt><dd>{l.phone || "—"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Email</dt><dd>{l.email || "—"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Service line</dt><dd>{l.division_of_interest || "—"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Location</dt><dd>{l.location || "—"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Timeline</dt><dd>{l.timeline || "—"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Scale / context</dt><dd>{l.scale_context || "—"}</dd></div>
            <div className="md:col-span-2"><dt className="text-xs text-muted-foreground">What they need</dt><dd className="whitespace-pre-wrap">{l.description || "—"}</dd></div>
          </dl>
          {l.phone && (
            <a href={`https://wa.me/${l.phone.replace(/\D/g, "").replace(/^0/, "254")}`} target="_blank" rel="noreferrer"
              className="mt-3 inline-block rounded-md bg-brand-blue px-3 py-1.5 text-xs font-semibold text-white">WhatsApp this lead</a>
          )}
        </section>
      ))}
    </div>
  );
}

/* ===================== CAREERS & PRIVACY ===================== */
type SitePageRow = { slug: string; title: string; body: string | null; image_url: string | null; is_active: boolean };
type CareerRow = { id: string; title: string; location: string | null; job_type: string | null; description: string | null; image_url: string | null; display_order: number; is_active: boolean };

const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Attachment"] as const;

function SitePageEditor({ page, label, pageLink, onSave }: { page: SitePageRow; label: string; pageLink: string; onSave: (p: SitePageRow) => Promise<void> }) {
  const [p, setP] = useState<SitePageRow>(page);
  const [saving, setSaving] = useState(false);
  return (
    <section className="rounded-2xl border bg-card p-6 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">{label}</h3>
        <a href={pageLink} target="_blank" rel="noopener noreferrer" className="rounded-md border px-3 py-1.5 text-xs font-semibold text-brand-blue hover:bg-brand-blue/5">View page ↗</a>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Field label="Page title"><input value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Header image"><ImageField value={p.image_url || ""} onChange={(v) => setP({ ...p, image_url: v })} /></Field>
        <Field label="Body (blank line starts a new paragraph or section heading)" full>
          <textarea value={p.body || ""} onChange={(e) => setP({ ...p, body: e.target.value })} rows={12} className="w-full rounded-md border px-3 py-2 text-sm" />
        </Field>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.is_active} onChange={(e) => setP({ ...p, is_active: e.target.checked })} /> Visible on site</label>
        <button
          onClick={async () => { setSaving(true); await onSave(p); setSaving(false); }}
          className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white"
        >{saving ? "Saving…" : "Save"}</button>
      </div>
    </section>
  );
}

function CareerEditor({ post, onSave, onDelete, canDelete, isNew }: { post: CareerRow; onSave: (p: Partial<CareerRow>) => Promise<void>; onDelete?: () => void; canDelete: boolean; isNew?: boolean }) {
  const [p, setP] = useState<CareerRow>(post);
  return (
    <section className="rounded-2xl border bg-card p-6 shadow-soft">
      <h3 className="text-lg font-bold">{isNew ? "Add new position" : p.title}</h3>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Field label="Position title"><input value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Location">
          <input value={p.location || ""} onChange={(e) => setP({ ...p, location: e.target.value })} placeholder="e.g. Nyange, Nyeri" className="w-full rounded-md border px-3 py-2 text-sm" />
        </Field>
        <Field label="Employment type">
          <select value={p.job_type || ""} onChange={(e) => setP({ ...p, job_type: e.target.value })} className="w-full rounded-md border px-3 py-2 text-sm">
            <option value="">— Select —</option>
            {JOB_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Order"><input type="number" value={p.display_order} onChange={(e) => setP({ ...p, display_order: parseInt(e.target.value) || 0 })} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
        <Field label="Photo (optional)" full><ImageField value={p.image_url || ""} onChange={(v) => setP({ ...p, image_url: v })} /></Field>
        <Field label="Description" full><textarea value={p.description || ""} onChange={(e) => setP({ ...p, description: e.target.value })} rows={5} className="w-full rounded-md border px-3 py-2 text-sm" /></Field>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.is_active} onChange={(e) => setP({ ...p, is_active: e.target.checked })} /> Listed on site</label>
        <button onClick={() => onSave(p)} className="rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white">{isNew ? "Add position" : "Save"}</button>
        {canDelete && onDelete && <button onClick={onDelete} className="rounded-md border border-destructive px-3 py-1 text-xs text-destructive">Delete</button>}
      </div>
    </section>
  );
}

function CareersPrivacyPanel({ role }: { role: Role }) {
  const [careers, setCareers] = useState<SitePageRow | null>(null);
  const [privacy, setPrivacy] = useState<SitePageRow | null>(null);
  const [posts, setPosts] = useState<CareerRow[]>([]);
  const [newKey, setNewKey] = useState(0);
  const [msg, setMsg] = useState("");

  const reload = useCallback(async () => {
    const [{ data: pages }, { data: rows }] = await Promise.all([
      supabase.from("site_pages").select("*"),
      supabase.from("careers_posts").select("*").order("display_order"),
    ]);
    const list = ((pages ?? []) as unknown as SitePageRow[]);
    setCareers(list.find((x) => x.slug === "careers") ?? { slug: "careers", title: "", body: "", image_url: null, is_active: true });
    setPrivacy(list.find((x) => x.slug === "privacy") ?? { slug: "privacy", title: "", body: "", image_url: null, is_active: true });
    setPosts(((rows ?? []) as unknown) as CareerRow[]);
  }, []);
  useEffect(() => { reload(); }, [reload]);

  const savePage = async (p: SitePageRow) => {
    const { error } = await supabase.rpc("upsert_site_page", { _payload: p as any });
    setMsg(error ? error.message : "Saved."); if (!error) reload();
  };
  const savePost = async (p: Partial<CareerRow>) => {
    const { error } = await supabase.rpc("upsert_career_post", { _payload: p as any });
    setMsg(error ? error.message : "Saved."); if (!error) reload();
  };
  const delPost = async (id: string) => {
    if (!confirm("Delete this position?")) return;
    const { error } = await supabase.rpc("delete_career_post", { _id: id });
    setMsg(error ? error.message : "Deleted."); if (!error) reload();
  };

  if (!careers || !privacy) return <p className="text-sm text-muted-foreground">Loading…</p>;

  return (
    <div className="space-y-6">
      {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">Careers &amp; Privacy content</h2>
        <a href="/careers" target="_blank" rel="noopener noreferrer" className="rounded-md border px-3 py-1.5 text-xs font-semibold text-brand-blue hover:bg-brand-blue/5">Preview careers page ↗</a>
      </div>
      <SitePageEditor page={careers} label="Careers page (intro, positions intro, general application note)" pageLink="/careers" onSave={savePage} />
      <SitePageEditor page={privacy} label="Privacy Policy text" pageLink="/privacy" onSave={savePage} />

      <h2 className="pt-2 text-base font-bold">Open positions</h2>
      {posts.length === 0 && <p className="text-sm text-muted-foreground">No positions yet — the careers page shows a general-application note instead.</p>}
      {posts.map((p) => (
        <CareerEditor key={p.id} post={p} onSave={savePost} onDelete={() => delPost(p.id)} canDelete={can(role, "delete_content")} />
      ))}
      <CareerEditor
        key={`new-${newKey}`}
        post={{ id: "", title: "", location: "", job_type: "", description: "", image_url: null, display_order: posts.length, is_active: true }}
        onSave={async (p) => { await savePost({ ...p, id: undefined }); setNewKey((k) => k + 1); }}
        canDelete={false}
        isNew
      />
      <p className="text-xs text-muted-foreground">Photos shown in “Our work on the ground” on the careers page come from the Media library (most recent first).</p>
    </div>
  );
}
