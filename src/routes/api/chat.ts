import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, stepCountIs, tool, type UIMessage } from "ai";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import { createLovableAiGatewayProvider, getLovableAiGatewayRunId } from "@/lib/ai-gateway.server";
import { ASSISTANT_SYSTEM_PROMPT } from "@/lib/assistant-knowledge";
import { modelSafeChatMessages, parseChatMessages } from "@/lib/security-inputs";

const clip = (value: string | null | undefined, max: number) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authorization = request.headers.get("authorization");
        if (!authorization?.startsWith("Bearer ")) {
          return new Response("Sign in to use chat.", {
            status: 401,
            headers: { "Cache-Control": "no-store" },
          });
        }

        const token = authorization.slice("Bearer ".length).trim();
        const supabaseUrl = process.env["SUPABASE_URL"];
        const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!token || !supabaseUrl || !publishableKey) {
          return new Response("Sign in to use chat.", {
            status: token ? 503 : 401,
            headers: { "Cache-Control": "no-store" },
          });
        }

        const authClient = createClient(supabaseUrl, publishableKey, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
        });
        const { data: authData, error: authError } = await authClient.auth.getClaims(token);
        if (authError || !authData?.claims?.sub) {
          return new Response("Sign in to use chat.", {
            status: 401,
            headers: { "Cache-Control": "no-store" },
          });
        }

        const declaredSize = Number(request.headers.get("content-length") ?? "0");
        if (Number.isFinite(declaredSize) && declaredSize > 24_000) {
          return new Response("Message too large.", { status: 413 });
        }

        let bodyText: string;
        try {
          bodyText = await request.text();
        } catch {
          return new Response("Messages are required", { status: 400 });
        }
        if (new TextEncoder().encode(bodyText).byteLength > 24_000) {
          return new Response("Message too large.", { status: 413 });
        }

        let body: unknown;
        try {
          body = JSON.parse(bodyText);
        } catch {
          return new Response("Messages are required", { status: 400 });
        }
        const messages = parseChatMessages(body);
        if (!messages) {
          return new Response("Invalid chat messages", { status: 400 });
        }

        const key = process.env["LOVABLE_API_KEY"];
        if (!key) return new Response("AI assistant is not configured", { status: 500 });

        const visitorIp = request.headers.get("cf-connecting-ip")?.trim();
        if (!visitorIp) {
          return new Response("Chat is temporarily unavailable.", {
            status: 503,
            headers: { "Cache-Control": "no-store" },
          });
        }

        const hmacKey = await crypto.subtle.importKey(
          "raw",
          new TextEncoder().encode(key),
          { name: "HMAC", hash: "SHA-256" },
          false,
          ["sign"],
        );
        const visitorDigest = await crypto.subtle.sign(
          "HMAC",
          hmacKey,
          new TextEncoder().encode(visitorIp),
        );
        const visitorHash = Array.from(new Uint8Array(visitorDigest), (byte) =>
          byte.toString(16).padStart(2, "0"),
        ).join("");

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: quotaRows, error: quotaError } = await supabaseAdmin.rpc(
          "consume_public_chat_slot",
          { _visitor_hash: visitorHash },
        );
        const quota = quotaRows?.[0];
        if (quotaError || !quota) {
          console.error("[chat-rate-limit] usage check failed");
          return new Response("Chat is temporarily unavailable.", {
            status: 503,
            headers: { "Cache-Control": "no-store" },
          });
        }
        if (!quota.allowed) {
          return new Response("Hourly chat limit reached. Please try again later.", {
            status: 429,
            headers: {
              "Cache-Control": "no-store",
              "Retry-After": String(quota.retry_after_seconds),
            },
          });
        }

        const initialRunId = getLovableAiGatewayRunId(request);
        const gateway = createLovableAiGatewayProvider(key, initialRunId);

        const saveLead = tool({
          description:
            "Save the visitor's enquiry so the SKYWAVE NEXUS team can follow up. Call once you have at least a name, phone number and a description of what they need.",
          inputSchema: z.object({
            name: z.string().nullable(),
            phone: z.string().nullable(),
            email: z.string().nullable(),
            division_of_interest: z.string().nullable(),
            description: z.string().nullable(),
            scale_context: z.string().nullable(),
            location: z.string().nullable(),
            timeline: z.string().nullable(),
          }),
          execute: async (input) => {
            try {
              const { error } = await supabaseAdmin.from("chatbot_leads").insert({
                name: clip(input.name, 120),
                phone: clip(input.phone, 40),
                email: clip(input.email, 160),
                division_of_interest: clip(input.division_of_interest, 80),
                description: clip(input.description, 4000),
                scale_context: clip(input.scale_context, 2000),
                location: clip(input.location, 200),
                timeline: clip(input.timeline, 200),
              });
              if (error) {
                console.error("[chatbot_leads] insert failed", error);
                return { saved: false };
              }
              return { saved: true };
            } catch (error) {
              console.error("[chatbot_leads] insert threw", error);
              return { saved: false };
            }
          },
        });

        const result = streamText({
          model: gateway("google/gemini-3.6-flash"),
          system: ASSISTANT_SYSTEM_PROMPT,
          messages: await convertToModelMessages(modelSafeChatMessages(messages) as UIMessage[]),
          tools: { save_lead: saveLead },
          stopWhen: stepCountIs(50),
        });

        return result.toUIMessageStreamResponse({
          originalMessages: messages as UIMessage[],
        });
      },
    },
  },
});
