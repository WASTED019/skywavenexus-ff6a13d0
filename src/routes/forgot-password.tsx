import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { queueVerifiedPasswordResetFn, requestPasswordResetFn } from "@/lib/account.functions";
import { z } from "zod";


export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot Password — SKYWAVE NEXUS" },
      { name: "description", content: "Verify account ownership before submitting a SKYWAVE NEXUS password-reset request." },
      { property: "og:title", content: "Forgot Password — SKYWAVE NEXUS" },
      { property: "og:description", content: "Verify account ownership before submitting a SKYWAVE NEXUS password-reset request." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPassword,
});

const schema = z.object({ identifier: z.string().trim().min(2).max(255) });

function ForgotPassword() {
  const requestReset = useServerFn(requestPasswordResetFn);
  const queueVerifiedReset = useServerFn(queueVerifiedPasswordResetFn);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const verificationStarted = useRef(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("verify-reset") !== "1") return;

    let active = true;
    setVerificationPending(true);

    const finishVerification = (hasSession: boolean) => {
      if (!hasSession || verificationStarted.current) return;
      verificationStarted.current = true;

      window.setTimeout(() => {
        void (async () => {
          try {
            const result = await queueVerifiedReset({ data: {} });
            if (!active) return;
            if (!result.ok) {
              setError("This verification link could not be used. Request a new link or contact the office.");
            } else if (result.state === "queued") {
              setInfo("Your email is verified. The office will review your reset request and email a link if approved.");
            } else {
              setInfo("Your email is verified and a reset is already approved. Check your email for the current link, or contact the office if it expired.");
            }
          } catch {
            if (active) setError("This verification link could not be used. Request a new link or contact the office.");
          } finally {
            try {
              await supabase.auth.signOut({ scope: "local" });
            } catch {
              // The verification request is complete even if local sign-out fails.
            }
            if (active) {
              setVerificationPending(false);
              const cleanUrl = new URL(window.location.href);
              cleanUrl.searchParams.delete("verify-reset");
              window.history.replaceState(window.history.state, "", cleanUrl);
            }
          }
        })();
      }, 0);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      finishVerification(Boolean(session));
    });
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        finishVerification(true);
      } else {
        window.setTimeout(() => {
          if (!active || verificationStarted.current) return;
          setVerificationPending(false);
          setError("This verification link has expired or could not be used. Request a new one.");
        }, 0);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queueVerifiedReset]);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(""); setInfo("");
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse({ identifier: String(fd.get("identifier") || "") });
    if (!parsed.success) { setError("Enter your username or email."); return; }

    setBusy(true);
    try {
      const res = await requestReset({
        data: { identifier: parsed.data.identifier },
      });
      if (res.submitted) {
        setInfo("If the account exists, we’ll email a verification link. Open it to confirm ownership before the office reviews the request.");
      }
    } catch {
      setError("Something went wrong. Please try again later.");
    } finally {
      setBusy(false);
    }
  };


  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <section className="mx-auto w-full max-w-md px-4 py-16">
        <h1 className="text-2xl font-bold">Forgot password</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter your username or email. The office reviews reset requests only after the account email is verified.
        </p>

        {verificationPending && <p role="status" className="mt-4 text-sm text-muted-foreground">Verifying your email and submitting the request…</p>}

        <form method="post" onSubmit={onSubmit} className="mt-6 space-y-4 rounded-2xl border bg-card p-6 shadow-soft">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold">Username or Email</span>
            <input name="identifier" type="text" required maxLength={255} className="w-full rounded-md border px-3 py-2 text-sm" />
          </label>

          {error && <p className="text-xs text-destructive">{error}</p>}
          {info && <p className="text-xs text-green-600">{info}</p>}

          <button disabled={busy} className="w-full rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? "Submitting…" : "Submit reset request"}
          </button>

          <p className="text-center text-sm">
            Remembered it? <Link to="/sign-in" className="font-semibold text-brand-blue hover:underline">Sign In</Link>
          </p>
        </form>
      </section>
      <Footer />
    </div>
  );
}
