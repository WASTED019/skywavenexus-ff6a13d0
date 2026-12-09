import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useLiveServiceLines } from "@/lib/cms";
import { publicServiceLineViews } from "@/lib/service-lines";
import { useSubmitServiceRequest } from "@/lib/requests";
import { whatsappLink } from "@/lib/whatsapp";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { z } from "zod";

const searchSchema = z.object({
  division: z.string().optional(),
  service: z.string().optional(),
});

export const Route = createFileRoute("/request")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({
    meta: [
      { title: "Request a Service — SKYWAVE NEXUS" },
      { name: "description", content: "Tell us what you need. SKYWAVE NEXUS will follow up with a quotation by phone, WhatsApp or email." },
      { property: "og:title", content: "Request a Service — SKYWAVE NEXUS" },
      { property: "og:description", content: "Tell us what you need. SKYWAVE NEXUS will follow up with a quotation." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://skywavenexus.lovable.app/request" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "canonical", href: "https://skywavenexus.lovable.app/request" },
    ],
  }),
  component: RequestPage,
});

const clientTypes = ["Individual","Farmer","SME","Company","School","Hotel","Processor","Cyber café","Institution","Other"];
const counties = ["Nyeri","Nairobi","Kiambu","Murang'a","Kirinyaga","Embu","Meru","Laikipia","Nakuru","Mombasa","Kisumu","Other"];

function RequestPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const submitRequest = useSubmitServiceRequest();
  const [submitted, setSubmitted] = useState<{ ref: string } | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [busy, setBusy] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setIsSignedIn(!!data.session));
  }, []);

  const [divisionId, setDivisionId] = useState<string>(search.division || "");
  const [serviceId, setServiceId] = useState<string>(search.service || "");

  const live = useLiveServiceLines();
  const lines = useMemo(() => publicServiceLineViews(live), [live]);
  const serviceOptions = useMemo(() => lines.flatMap((line) => line.services.map((service) => ({
    key: JSON.stringify([line.id, service.id]),
    line,
    service,
  }))), [lines]);
  const selectedService = useMemo(
    () => serviceOptions.find((option) => option.line.id === divisionId && option.service.id === serviceId),
    [serviceOptions, divisionId, serviceId],
  );
  const division = selectedService?.line;
  const service = selectedService?.service;

  const [errors, setErrors] = useState<Record<string, string>>({});

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError("");
    const fd = new FormData(e.currentTarget);
    const text = (name: string) => {
      const value = fd.get(name);
      return typeof value === "string" ? value : "";
    };
    setErrors({});

    const divisionDetails: Record<string, string> = {};
    for (const [k, v] of fd.entries()) {
      if (k.startsWith("dd_") && typeof v === "string" && v.trim()) {
        divisionDetails[k.replace(/^dd_/, "")] = v;
      }
    }

    const upload = fd.get("upload");
    const file = upload instanceof File && upload.size > 0 ? upload : null;

    const div = division;
    const svc = service;
    if (!div || !svc) { setErrors({ divisionId: div ? "" : "Select a service line", serviceId: "Select a service" }); return; }

    setBusy(true);
    try {
      const created = await submitRequest({
        fullName: text("fullName"),
        phone: text("phone"),
        whatsapp: text("whatsapp"),
        email: text("email"),
        county: text("county"),
        town: text("town"),
        clientType: text("clientType"),
        divisionId,
        divisionName: div.title,
        serviceId,
        serviceName: svc.name,
        description: text("description"),
        urgency: text("urgency") as "Low" | "Medium" | "High",
        followUpMethod: text("followUpMethod") as "WhatsApp" | "Phone call" | "Email" | "",
        followUpDate: text("followUpDate"),
        divisionDetails,
        file,
      });
      setSubmitted({ ref: created.ref });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to submit. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <section className="mx-auto max-w-2xl px-4 py-16 text-center">
          <CheckCircle2 className="mx-auto size-14 text-brand-green" />
          <h1 className="mt-4 text-2xl font-bold">Request received</h1>
          <p className="mt-3 text-muted-foreground">
            Your request has been received. SKYWAVE NEXUS Integrated Solutions will review your details and contact you with a quotation or next steps.
          </p>
          <div className="mt-6 rounded-xl border bg-secondary p-4 text-sm">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Reference Number</div>
            <div className="text-lg font-bold text-brand-navy">{submitted.ref}</div>
            <div className="mt-2 text-xs text-muted-foreground">Keep this reference to check status on the Track page.</div>
          </div>
          {!isSignedIn && (
            <div className="mt-6 rounded-xl border border-brand-blue/30 bg-brand-blue/5 p-4 text-left text-sm">
              <div className="font-semibold text-brand-navy">Tip: create an account for easier follow-up</div>
              <p className="mt-1 text-muted-foreground">
                You don't need an account to submit a request — our team will follow up using the contact number and any additional details you provided. If you'd like to track this request, receive updates, and message us back in one place, create a free account.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/sign-up" className="rounded-md bg-brand-blue px-4 py-2 text-xs font-semibold text-white">Create account</Link>
                <Link to="/sign-in" className="rounded-md border px-4 py-2 text-xs font-semibold">Sign in</Link>
              </div>
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href={whatsappLink(`Hello SKYWAVE NEXUS, my request reference is ${submitted.ref}.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md bg-brand-green px-5 py-3 text-sm font-semibold text-brand-navy">
              <MessageCircle className="size-4" /> WhatsApp Us
            </a>
            <Link to="/track" className="rounded-md border px-5 py-3 text-sm font-semibold">Track Request</Link>
            <Link to="/" className="rounded-md border px-5 py-3 text-sm font-semibold">Return to Homepage</Link>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <section className="bg-hero-gradient text-white">
        <div className="mx-auto max-w-5xl px-4 py-12">
          <h1 className="text-3xl font-bold sm:text-4xl">Request a Service</h1>
          <p className="mt-2 text-white/85">Fill in the form and our team will follow up with a quotation.</p>
        </div>
      </section>

      <form onSubmit={onSubmit} className="mx-auto w-full max-w-5xl space-y-6 px-4 py-12">
        <fieldset className="rounded-2xl border bg-card p-6 shadow-soft">
          <legend className="px-2 text-sm font-semibold text-brand-blue">Start with the essentials</legend>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Your name">
              <input name="fullName" className="input" maxLength={100} autoComplete="name" required />
            </Field>
            <Field label="Contact number">
              <input name="phone" type="tel" className="input" maxLength={20} autoComplete="tel" required />
            </Field>
            <Field label="Service" error={errors.serviceId}>
              <select
                name="selectedService"
                value={selectedService?.key ?? ""}
                onChange={(e) => {
                  const option = serviceOptions.find((item) => item.key === e.target.value);
                  const nextDivision = option?.line.id ?? "";
                  const nextService = option?.service.id ?? "";
                  setDivisionId(nextDivision);
                  setServiceId(nextService);
                  navigate({ to: "/request", search: { division: nextDivision || undefined, service: nextService || undefined } });
                }}
                className="input"
                required
              >
                <option value="">Select a service</option>
                {lines.map((line) => (
                  <optgroup key={line.id} label={line.title}>
                    {line.services.map((item) => (
                      <option key={`${line.id}:${item.id}`} value={JSON.stringify([line.id, item.id])}>{item.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            {service && (
              <p className="self-end rounded-lg bg-secondary p-3 text-sm">
                <strong>{service.name}:</strong> {service.explanation}
              </p>
            )}
          </div>
          <Field label="Short description">
            <textarea name="description" rows={3} className="input" maxLength={1000} required />
          </Field>
          <p className="mt-3 text-xs text-muted-foreground">We'll use the contact details you share to follow up about this request.</p>
        </fieldset>

        <details className="rounded-2xl border bg-card p-6 shadow-soft">
          <summary className="cursor-pointer text-sm font-semibold text-brand-blue">Additional details (optional)</summary>
          <div className="mt-5 space-y-6">
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Email address (optional)"><input name="email" type="email" className="input" maxLength={255} autoComplete="email" /></Field>
              <Field label="WhatsApp number, if different (optional)"><input name="whatsapp" type="tel" className="input" maxLength={20} /></Field>
              <Field label="County (optional)">
                <select name="county" className="input" defaultValue="">
                  <option value="">Select county</option>
                  {counties.map((county) => <option key={county} value={county}>{county}</option>)}
                </select>
              </Field>
              <Field label="Town / location (optional)"><input name="town" className="input" maxLength={100} autoComplete="address-level2" /></Field>
              <Field label="Type of client (optional)">
                <select name="clientType" className="input" defaultValue="">
                  <option value="">Select type</option>
                  {clientTypes.map((clientType) => <option key={clientType} value={clientType}>{clientType}</option>)}
                </select>
              </Field>
              <Field label="Urgency (optional)">
                <select name="urgency" className="input" defaultValue="Medium">
                  <option>Low</option><option>Medium</option><option>High</option>
                </select>
              </Field>
              <Field label="Preferred follow-up (optional)">
                <select name="followUpMethod" className="input" defaultValue="">
                  <option value="">No preference</option><option>WhatsApp</option><option>Phone call</option><option>Email</option>
                </select>
              </Field>
              <Field label="Preferred follow-up date (optional)"><input name="followUpDate" type="date" className="input" /></Field>
            </div>

            {(divisionId === "food-safety" || divisionId === "value-addition") && (
              <DynamicSection title="Food Industry details (optional)">
                <Field label="Type of food business"><input name="dd_foodBusinessType" className="input" /></Field>
                <Field label="Product handled"><input name="dd_product" className="input" /></Field>
                <Field label="Existing permits or certification?"><input name="dd_permits" className="input" placeholder="Yes / No / Which" /></Field>
                <Field label="Number of staff to be trained"><input name="dd_staffCount" type="number" min={0} className="input" /></Field>
                <Field label="What do you need?">
                  <select name="dd_needType" className="input">
                    <option value="">Select</option><option>Documents</option><option>Training</option><option>Audit</option><option>Full setup</option>
                  </select>
                </Field>
                <Field label="Existing SOPs or records?"><input name="dd_existingSops" className="input" placeholder="Yes / No / Partially" /></Field>
              </DynamicSection>
            )}
            {divisionId === "isp-connectivity" && (
              <DynamicSection title="Connectivity details (optional)">
                <Field label="Exact location or landmark"><input name="dd_location" className="input" /></Field>
                <Field label="Number of users / devices"><input name="dd_users" type="number" min={0} className="input" /></Field>
                <Field label="Current internet provider (if any)"><input name="dd_currentISP" className="input" /></Field>
                <Field label="Main problem">
                  <select name="dd_mainProblem" className="input">
                    <option value="">Select</option>
                    <option>Slow internet</option><option>No coverage</option><option>Router issue</option>
                    <option>Hotspot setup</option><option>Printer issue</option><option>CCTV/network setup</option><option>Other</option>
                  </select>
                </Field>
                <Field label="Reliable power available?"><input name="dd_power" className="input" placeholder="Yes / No" /></Field>
                <Field label="Need a site survey?"><input name="dd_siteSurvey" className="input" placeholder="Yes / No" /></Field>
              </DynamicSection>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground/80" htmlFor="request-upload">Attachment (optional)</label>
              <input
                id="request-upload"
                name="upload"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.doc,.docx,.xls,.xlsx"
                className="block w-full text-sm"
              />
              <p className="mt-2 text-xs text-muted-foreground">Images, PDF, or Office docs only. Max 10 MB.</p>
            </div>
          </div>
        </details>

        {submitError && <p className="text-sm text-destructive">{submitError}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={busy}>
            {busy ? "Submitting…" : "Submit Request"}
          </Button>
          <a href={whatsappLink()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md border px-6 py-3 text-sm font-semibold">
            <MessageCircle className="size-4" /> Or chat on WhatsApp
          </a>
        </div>
      </form>

      <Footer />

      <style>{`.input{ width:100%; border:1px solid var(--color-border); background:var(--color-background); border-radius:0.5rem; padding:0.6rem 0.75rem; font-size:0.9rem; outline:none; transition:border-color .15s, box-shadow .15s; } .input:focus{ border-color:var(--color-ring); box-shadow:0 0 0 3px color-mix(in oklab, var(--color-ring) 25%, transparent); }`}</style>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-foreground/80">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-destructive">{error}</span>}
    </label>
  );
}

function DynamicSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-2xl border bg-card p-6 shadow-soft">
      <legend className="px-2 text-sm font-semibold text-brand-blue">{title}</legend>
      <div className="grid gap-5 md:grid-cols-2">{children}</div>
    </fieldset>
  );
}
