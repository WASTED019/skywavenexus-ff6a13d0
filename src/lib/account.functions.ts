import { createServerFn } from "@tanstack/react-start";
import { getRequestUrl } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { accountCanSignIn, recoveryTokenSchema } from "@/lib/security-inputs";

/**
 * Server-side sign-in and password-reset helpers.
 *
 * Security rationale: the username -> email lookup (`resolve_login_email`) and the
 * reset-approval check (`customer_can_reset`) used to be callable straight from the
 * browser with the anon key. That let anyone enumerate accounts and harvest real
 * email addresses. EXECUTE on those functions is now revoked for anon/authenticated
 * and they are only reachable through this server boundary, which never returns
 * another person's email to the client.
 */

function serverPublishableClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Supabase is not configured");
  return createClient(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

async function adminClient() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

const identifierSchema = z.object({
  identifier: z.string().trim().min(2).max(255),
});

const signInSchema = identifierSchema.extend({
  password: z.string().min(6).max(128),
});

export const signInWithIdentifier = createServerFn({ method: "POST" })
  .validator((data: unknown) => signInSchema.parse(data))
  .handler(async ({ data }) => {
    const admin = await adminClient();
    const { data: email } = await admin.rpc("resolve_login_email", {
      identifier: data.identifier,
    });

    // Generic failure message: never reveal whether the account exists.
    const failure = { ok: false as const, message: "Invalid username/email or password." };
    if (!email) return failure;

    const anon = serverPublishableClient();
    const { data: signIn, error } = await anon.auth.signInWithPassword({
      email,
      password: data.password,
    });
    if (error || !signIn.session) return failure;

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("is_active, delete_requested")
      .eq("id", signIn.session.user.id)
      .maybeSingle();
    if (profileError || !accountCanSignIn(profile)) {
      await anon.auth.signOut({ scope: "global" });
      return failure;
    }

    const { data: roles } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", signIn.session.user.id);

    const isStaff = (roles ?? []).some((r: { role: string }) =>
      ["admin", "super_admin", "staff", "viewer"].includes(r.role),
    );

    return {
      ok: true as const,
      isStaff,
      access_token: signIn.session.access_token,
      refresh_token: signIn.session.refresh_token,
    };
  });

function createRecoveryToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hashRecoveryToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const requestPasswordResetFn = createServerFn({ method: "POST" })
  .validator((data: unknown) => identifierSchema.parse(data))
  .handler(async ({ data }) => {
    const admin = await adminClient();

    const { data: approved } = await admin.rpc("customer_can_reset", {
      _identifier: data.identifier,
    });

    if (approved) {
      const { data: email } = await admin.rpc("resolve_login_email", {
        identifier: data.identifier,
      });
      if (email) {
        const { data: profile } = await admin
          .from("profiles")
          .select("id")
          .eq("email", email)
          .maybeSingle();

        if (profile?.id) {
          const now = new Date().toISOString();
          const { data: resetRequest } = await admin
            .from("password_reset_requests")
            .select("id")
            .eq("user_id", profile.id)
            .eq("status", "approved")
            .gt("expires_at", now)
            .order("requested_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (resetRequest) {
            const recoveryToken = createRecoveryToken();
            const tokenHash = await hashRecoveryToken(recoveryToken);
            const { error: tokenError } = await admin
              .from("password_reset_requests")
              .update({ recovery_token_hash: tokenHash })
              .eq("id", resetRequest.id)
              .eq("status", "approved")
              .gt("expires_at", now);

            if (!tokenError) {
              const redirectTo = new URL("/reset-password", getRequestUrl().origin);
              redirectTo.searchParams.set("recovery", recoveryToken);
              const anon = serverPublishableClient();
              const { error: emailError } = await anon.auth.resetPasswordForEmail(email, {
                redirectTo: redirectTo.toString(),
              });
              if (emailError) {
                await admin
                  .from("password_reset_requests")
                  .update({ recovery_token_hash: null })
                  .eq("id", resetRequest.id)
                  .eq("recovery_token_hash", tokenHash);
              }
              return { submitted: true as const };
            }
          }
        }
      }
    }

    // Queue a request for Super Admin approval. Throttled inside the RPC.
    await admin.rpc("request_password_reset", { _identifier: data.identifier });
    return { submitted: true as const };
  });

const completePasswordResetSchema = z.object({
  password: z.string().min(8).max(128),
  recoveryToken: recoveryTokenSchema,
});

export const completePasswordResetFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => completePasswordResetSchema.parse(data))
  .handler(async ({ data, context }) => {
    const tokenHash = await hashRecoveryToken(data.recoveryToken);
    const { data: matchingRequest, error: tokenError } = await context.supabase
      .from("password_reset_requests")
      .select("id")
      .eq("user_id", context.userId)
      .eq("status", "approved")
      .gt("expires_at", new Date().toISOString())
      .eq("recovery_token_hash", tokenHash)
      .limit(1)
      .maybeSingle();

    if (tokenError || !matchingRequest) {
      return {
        ok: false as const,
        message: "Open the current password reset link from your email to continue.",
      };
    }

    const { data: approved, error: approvalError } = await context.supabase.rpc(
      "consume_password_reset_approval",
    );
    if (approvalError || !approved) {
      return {
        ok: false as const,
        message: "This reset is no longer approved. Request a new reset link or contact the office.",
      };
    }

    try {
      const admin = await adminClient();
      const { error } = await admin.auth.admin.updateUserById(context.userId, {
        password: data.password,
      });
      if (error) {
        return { ok: false as const, message: "Password update failed. Please request approval again." };
      }
      return { ok: true as const };
    } catch {
      return { ok: false as const, message: "Password update failed. Please request approval again." };
    }
  });
