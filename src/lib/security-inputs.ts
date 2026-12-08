import { z } from "zod";

const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        id: z.string().min(1).max(128).optional(),
        role: z.enum(["user", "assistant"]),
        parts: z.array(z.unknown()).max(80),
      }),
    )
    .min(1)
    .max(40),
});

export const recoveryTokenSchema = z.string().regex(/^[a-f0-9]{64}$/i);

export type SafeChatMessage = {
  id: string;
  role: "user" | "assistant";
  parts: Array<{ type: "text"; text: string }>;
};

export function modelSafeChatMessages(messages: SafeChatMessage[]): SafeChatMessage[] {
  return messages.filter((message) => message.role === "user");
}

export function accountCanSignIn(
  profile: { is_active: boolean; delete_requested: boolean } | null,
): boolean {
  return profile?.is_active === true && profile.delete_requested === false;
}

export function canSubmitPasswordResetRequest(
  user: {
    id: string;
    email?: string | null;
    email_confirmed_at?: string | null;
  } | null,
  expectedUserId: string,
  profile: { is_active: boolean; delete_requested: boolean } | null,
): boolean {
  return Boolean(
    user &&
    user.id === expectedUserId &&
    user.email?.trim() &&
    user.email_confirmed_at &&
    accountCanSignIn(profile),
  );
}

export function parseChatMessages(input: unknown): SafeChatMessage[] | null {
  const parsed = chatRequestSchema.safeParse(input);
  if (!parsed.success || parsed.data.messages.at(-1)?.role !== "user") return null;

  const messages = parsed.data.messages.flatMap((message, index) => {
    const text = message.parts
      .flatMap((part) => {
        if (typeof part !== "object" || part === null || Array.isArray(part)) return [];
        const candidate = part as Record<string, unknown>;
        return candidate.type === "text" && typeof candidate.text === "string"
          ? [candidate.text]
          : [];
      })
      .join("")
      .slice(0, 6_000);

    if (!text.trim()) return [];
    return [{
      id: message.id ?? `message-${index}`,
      role: message.role,
      parts: [{ type: "text" as const, text }],
    }];
  });

  if (messages.length === 0 || messages.at(-1)?.role !== "user") return null;
  return messages;
}

export function isRecoveryToken(value: string): boolean {
  return recoveryTokenSchema.safeParse(value).success;
}