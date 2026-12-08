import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { createServiceRequest } from "./requests.functions";
import { serviceRequestSchema, type ServiceRequestInput as RequestInput } from "./requests-schema";

export type ServiceRequestInput = RequestInput & { file?: File | null };

export type CreatedRequest = {
  id: string;
  ref: string;
};

function makeRef() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `SWN-${s}`;
}

function validateFile(file: File) {
  const MAX_BYTES = 10 * 1024 * 1024;
  const ALLOWED_MIME = new Set([
    "image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ]);
  const ALLOWED_EXT = /\.(png|jpe?g|webp|gif|pdf|docx?|xlsx?)$/i;
  if (file.size > MAX_BYTES) throw new Error("Attachment is larger than the 10 MB limit.");
  const mimeOk = !file.type || ALLOWED_MIME.has(file.type);
  if (!mimeOk || !ALLOWED_EXT.test(file.name)) {
    throw new Error("Unsupported file type. Allowed: images, PDF, Word, Excel.");
  }
}

export function useSubmitServiceRequest() {
  const createRequest = useServerFn(createServiceRequest);
  return async (input: ServiceRequestInput): Promise<CreatedRequest> => {
    const { file: selectedFile = null, ...requestData } = input;
    const parsed = serviceRequestSchema.parse(requestData);
    const file = selectedFile && selectedFile.size > 0 ? selectedFile : null;
    if (file) validateFile(file);

    const row = await createRequest({ data: parsed });

    // Upload file (optional). Failure here should not block the request.
    if (file) {
    const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${row.id}/${Date.now()}_${safeName}`;
      const { error: upErr } = await supabase.storage.from("request-uploads").upload(path, file, {
        contentType: file.type || undefined,
        upsert: false,
      });
      if (!upErr) {
        await supabase.from("request_files").insert({
          request_id: row.id,
          storage_path: path,
          original_name: file.name,
          mime_type: file.type || null,
          size_bytes: file.size,
        });
      }
    } catch {
      // swallow — request itself succeeded
    }
  }

    return row;
  };
}
