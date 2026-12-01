import { getRequest, useSession } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { createHash, timingSafeEqual } from "node:crypto";
import {
  dispatchSchema,
  isPublishedMediaPath,
  normalizePortfolio,
  type PortfolioDoc,
} from "./davis-content";
import { socialAccountSchema } from "./social-accounts";

type GateSession = { unlocked?: boolean };
type PortfolioRow = {
  draft: PortfolioDoc;
  published: PortfolioDoc;
  published_at: string | null;
  updated_at: string;
};
type UploadDavisImageInput = { name: string; mime: string; base64: string };

function sessionConfig() {
  return {
    password: process.env["DAVIS_SESSION_SECRET"]!,
    name: "davis-gate",
    maxAge: 60 * 60 * 12,
    cookie: { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" },
  };
}

function matches(input: string, expected: string): boolean {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

const OWNER_EMAIL = "daviwaithaks22@gmail.com";

async function ownerSignedIn(): Promise<boolean> {
  try {
    const auth = getRequest()?.headers.get("authorization") ?? "";
    if (!auth.startsWith("Bearer ")) return false;
    const token = auth.slice(7);
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!token || !url || !key) return false;
    const client = createClient(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getUser(token);
    const user = data?.user;
    if (error || !user?.email || !user.email_confirmed_at) return false;
    return user.email.toLowerCase() === OWNER_EMAIL;
  } catch {
    return false;
  }
}

async function unlockMethod(): Promise<"password" | "account" | null> {
  const session = await useSession<GateSession>(sessionConfig());
  if (session.data.unlocked === true) return "password";
  if (await ownerSignedIn()) return "account";
  return null;
}

async function isUnlocked(): Promise<boolean> {
  return (await unlockMethod()) !== null;
}

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function readRow(): Promise<PortfolioRow | null> {
  const supabase = await db();
  const { data, error } = await (supabase as any)
    .from("davis_portfolio")
    .select("draft, published, published_at, updated_at")
    .eq("id", "main")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as PortfolioRow | null;
}

export async function getDavisPageData(draft: boolean) {
  const row = await readRow();
  if (!row) return { doc: null as PortfolioDoc | null, isDraft: false };
  if (draft && (await isUnlocked())) {
    return { doc: normalizePortfolio(row.draft), isDraft: true };
  }
  return { doc: normalizePortfolio(row.published), isDraft: false };
}

export async function canServeDavisMedia(path: string): Promise<boolean> {
  const row = await readRow();
  if (!row) return false;
  const published = normalizePortfolio(row.published);
  if (isPublishedMediaPath(published, path)) return true;
  return isUnlocked();
}

export async function getDavisStatus() {
  return { unlocked: await isUnlocked() };
}

export async function loginDavis(password: string) {
  const expected = process.env["DAVIS_ADMIN_PASSWORD"];
  if (!expected) throw new Error("Editor password is not configured");
  if (!password || !matches(password, expected)) return { ok: false as const };
  const session = await useSession<GateSession>(sessionConfig());
  await session.update({ unlocked: true });
  return { ok: true as const };
}

export async function logoutDavis() {
  const session = await useSession<GateSession>(sessionConfig());
  await session.clear();
  return { ok: true as const };
}

export async function getDavisEditorData() {
  const method = await unlockMethod();
  if (!method) return { unlocked: false as const, method: null, draft: null, published: null };
  const row = await readRow();
  return {
    unlocked: true as const,
    method,
    draft: row?.draft ? normalizePortfolio(row.draft) : null,
    published: row?.published ? normalizePortfolio(row.published) : null,
    published_at: row?.published_at ?? null,
  };
}

function sanitize(doc: PortfolioDoc): PortfolioDoc {
  const s = (value: unknown, max = 4000) => String(value ?? "").slice(0, max);
  const normalized = normalizePortfolio(doc);
  return {
    preferred_name: s(normalized.preferred_name, 120).trim(),
    social_accounts: socialAccountSchema.array().max(6).parse(normalized.social_accounts),
    hero_name: s(normalized.hero_name, 120),
    hero_line: s(normalized.hero_line, 600),
    hero_image: s(normalized.hero_image, 500),
    authority: s(normalized.authority, 200),
    about: s(normalized.about, 2000),
    metrics: normalized.metrics.slice(0, 8).map((metric) => ({
      label: s(metric?.label, 80),
      value: s(metric?.value, 100),
    })),
    pillars: normalized.pillars.slice(0, 6).map((pillar) => ({
      title: s(pillar?.title, 120),
      description: s(pillar?.description, 500),
      specialties: s(pillar?.specialties, 300),
    })),
    work: normalized.work.slice(0, 8).map((work) => ({
      title: s(work?.title, 120),
      role: s(work?.role, 80),
      body: s(work?.body, 1200),
      note: s(work?.note, 200),
      problem: s(work?.problem, 700),
      solution: s(work?.solution, 700),
      image: s(work?.image, 500),
      verification_url: s(work?.verification_url, 500),
    })),
    background: normalized.background.slice(0, 12).map((entry) => ({
      label: s(entry?.label, 120),
      body: s(entry?.body, 800),
    })),
    gallery: dispatchSchema.array().max(40).parse(normalized.gallery).map((entry) => ({
      url: entry.url,
      location: entry.location,
      title: entry.title,
      story: entry.story,
      takeaway: entry.takeaway,
    })),
    consultation_heading: s(normalized.consultation_heading, 160),
    consultation_note: s(normalized.consultation_note, 500),
    consultation_options: normalized.consultation_options.slice(0, 8).map((value) => s(value, 100)),
    contact_phone: s(normalized.contact_phone, 40),
    contact_email: s(normalized.contact_email, 120),
    contact_note: s(normalized.contact_note, 400),
  };
}

export async function saveDavisDraftData(doc: PortfolioDoc) {
  if (!(await isUnlocked())) throw new Error("Not signed in");
  const supabase = await db();
  const { error } = await (supabase as any)
    .from("davis_portfolio")
    .update({ draft: sanitize(doc) })
    .eq("id", "main");
  if (error) throw new Error(error.message);
  return { ok: true as const };
}

export async function publishDavisDraftData() {
  if (!(await isUnlocked())) throw new Error("Not signed in");
  const row = await readRow();
  if (!row) throw new Error("Nothing to publish");
  const supabase = await db();
  const { error } = await (supabase as any)
    .from("davis_portfolio")
    .update({ published: row.draft, published_at: new Date().toISOString() })
    .eq("id", "main");
  if (error) throw new Error(error.message);
  return { ok: true as const };
}

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_DAVIS_IMAGE_BYTES = 10 * 1024 * 1024;

export async function uploadDavisImageData(data: UploadDavisImageInput) {
  if (!(await isUnlocked())) throw new Error("Not signed in");
  if (!ALLOWED.has(data.mime)) throw new Error("Only JPG, PNG or WebP images are allowed");
  const bytes = Buffer.from(data.base64, "base64");
  if (bytes.length === 0 || bytes.length > MAX_DAVIS_IMAGE_BYTES || bytes.toString("base64") !== data.base64) {
    throw new Error("Invalid image data or image exceeds 10MB");
  }
  const ext = data.mime === "image/png" ? "png" : data.mime === "image/webp" ? "webp" : "jpg";
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const supabase = await db();
  const { error } = await supabase.storage
    .from("davis-media")
    .upload(path, bytes, { contentType: data.mime, upsert: false });
  if (error) throw new Error(error.message);
  return { url: `/api/public/davis-media/${path}` };
}