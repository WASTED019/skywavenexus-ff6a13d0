import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { serviceRequestSchema } from "./requests-schema";

const REF_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function makeRequestRef() {
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += REF_CHARS[Math.floor(Math.random() * REF_CHARS.length)] ?? "2";
  }
  return `SWN-${suffix}`;
}

export const createServiceRequest = createServerFn({ method: "POST" })
  .validator((input: unknown) => serviceRequestSchema.parse(input))
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"];
    const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !publishableKey) throw new Error("Request submission is unavailable right now.");

    const authorization = getRequestHeader("authorization");
    const bearerToken = authorization?.match(/^Bearer\s+([^\s]+)$/i)?.[1] ?? null;
    const supabase = createClient<Database>(url, publishableKey, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          headers.set("apikey", publishableKey);
          if (bearerToken) headers.set("Authorization", `Bearer ${bearerToken}`);
          else if (publishableKey.startsWith("sb_")) headers.delete("Authorization");
          return fetch(input, { ...(init ?? {}), headers });
        },
      },
    });

    let userId: string | null = null;
    if (bearerToken) {
      const { data: authData, error: authError } = await supabase.auth.getUser(bearerToken);
      if (authError || !authData.user) throw new Error("Your sign-in has expired. Please sign in again.");
      userId = authData.user.id;
    }

    let ref = makeRequestRef();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const id = crypto.randomUUID();
      const { error } = await supabase.from("service_requests").insert({
        id,
        ref,
        user_id: userId,
        full_name: data.fullName,
        phone: data.phone,
        whatsapp: data.whatsapp || null,
        email: data.email,
        county: data.county,
        town: data.town,
        client_type: data.clientType || null,
        division_id: data.divisionId,
        division_name: data.divisionName,
        service_id: data.serviceId,
        service_name: data.serviceName,
        description: data.description,
        urgency: data.urgency,
        follow_up_method: data.followUpMethod || null,
        follow_up_date: data.followUpDate || null,
        division_details: data.divisionDetails,
      });

      if (!error) return { id, ref };
      if (error.code === "23505") {
        ref = makeRequestRef();
        continue;
      }
      console.error("Service request insert failed", error.code);
      throw new Error("We couldn't submit your request. Please try again.");
    }

    throw new Error("We couldn't submit your request. Please try again.");
  });