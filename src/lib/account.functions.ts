import { createServerFn } from "@tanstack/react-start";
import { getRequestUrl } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  accountCanSignIn,
  canSubmitPasswordResetRequest,
  recoveryTokenSchema,
} from "@/lib/security-inputs";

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
    try {
      const admin = await adminClient();
      const { data: email, error: lookupError } = await admin.rpc("resolve_login_email", {
        identifier: data.identifier,
      });

      if (!lookupError && email) {
        const redirectTo = new URL("/forgot-password?verify-reset=1", getRequestUrl().origin);
        const { error } = await serverPublishableClient().auth.signInWithOtp({
          email,
          options: {
            shouldCreateUser: false,
            emailRedirectTo: redirectTo.toString(),
          },
        });
        if (error) console.error("[password-reset] verification email could not be sent");
      }
    } catch {
      console.error("[password-reset] verification request failed");
    }

    // Keep the response generic; an account is not queued until its owner verifies email.
    return { submitted: true as const };
  });

export const queueVerifiedPasswordResetFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => z.object({}).strict().parse(data))
  .handler(async ({ context }) => {
    const { data: authData, error: authError } = await context.supabase.auth.getUser();
    const user = authData.user;
    const { data: profile, error: profileError } = await context.supabase
      .from("profiles")
      .select("is_active, delete_requested")
      .eq("id", context.userId)
      .maybeSingle();

    if (
      authError ||
      profileError ||
      !user?.email ||
      !canSubmitPasswordResetRequest(user, context.userId, profile)
    ) {
      return { ok: false as const };
    }

    const admin = await adminClient();
    const { data: alreadyApproved, error: approvalError } = await admin.rpc("customer_can_reset", {
      _identifier: user.email,
    });
    if (approvalError) return { ok: false as const };
    if (alreadyApproved) return { ok: true as const, state: "approved" as const };

    const { error: requestError } = await admin.rpc("request_password_reset", {
      _identifier: user.email,
    });
    if (requestError) return { ok: false as const };

    return { ok: true as const, state: "queued" as const };
  });

const approvePasswordResetSchema = z.object({ id: z.string().uuid() });

export const approvePasswordResetAndSendEmailFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((data: unknown) => approvePasswordResetSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { data: isSuperAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "super_admin",
    });
    if (roleError || !isSuperAdmin) {
      return { ok: false as const, message: "Only super admins can approve password resets." };
    }

    const admin = await adminClient();
    const { data: currentRequest, error: requestError } = await admin
      .from("password_reset_requests")
      .select("id,user_id,email,status,expires_at")
      .eq("id", data.id)
      .maybeSingle();
    if (requestError || !currentRequest || !currentRequest.user_id || !currentRequest.email) {
      return { ok: false as const, message: "This reset request could not be processed." };
    }
    if (currentRequest.user_id === context.userId) {
      return { ok: false as const, message: "You cannot approve your own password reset." };
    }
    if (Date.parse(currentRequest.expires_at) <= Date.now()) {
      return { ok: false as const, message: "This reset request has expired." };
    }
    if (currentRequest.status !== "pending" && currentRequest.status !== "approved") {
      return { ok: false as const, message: "This reset request is no longer available." };
    }

    if (currentRequest.status === "pending") {
      const { error: approvalError } = await context.supabase.rpc("approve_password_reset", {
        _id: data.id,
      });
      if (approvalError) {
        return { ok: false as const, message: "This reset request could not be approved." };
      }
    }

    const now = new Date().toISOString();
    const { data: approvedRequest, error: approvedError } = await admin
      .from("password_reset_requests")
      .select("id,email")
      .eq("id", data.id)
      .eq("status", "approved")
      .gt("expires_at", now)
      .maybeSingle();
    if (approvedError || !approvedRequest?.email) {
      return { ok: false as const, message: "The approved request is no longer available." };
    }

    const recoveryToken = createRecoveryToken();
    const tokenHash = await hashRecoveryToken(recoveryToken);
    const { data: updatedRequest, error: tokenError } = await admin
      .from("password_reset_requests")
      .update({ recovery_token_hash: tokenHash })
      .eq("id", approvedRequest.id)
      .eq("status", "approved")
      .gt("expires_at", now)
      .select("id")
      .maybeSingle();
    if (tokenError || !updatedRequest) {
      return { ok: false as const, message: "A reset link could not be prepared." };
    }

    const redirectTo = new URL("/reset-password", getRequestUrl().origin);
    redirectTo.searchParams.set("recovery", recoveryToken);
    const { error: emailError } = await serverPublishableClient().auth.resetPasswordForEmail(
      approvedRequest.email,
      { redirectTo: redirectTo.toString() },
    );
    if (emailError) {
      await admin
        .from("password_reset_requests")
        .update({ recovery_token_hash: null })
        .eq("id", approvedRequest.id)
        .eq("recovery_token_hash", tokenHash);
      return {
        ok: false as const,
        message: "The request is approved, but its email could not be sent. Please try again.",
      };
    }

    return { ok: true as const, message: "Approved. The reset link was sent to the account email." };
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
