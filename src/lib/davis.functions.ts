import { createServerFn } from "@tanstack/react-start";
import { isValidDavisImageBase64, type PortfolioDoc } from "./davis-content";
import {
  getDavisEditorData,
  getDavisPageData,
  getDavisStatus,
  loginDavis,
  logoutDavis,
  publishDavisDraftData,
  saveDavisDraftData,
  uploadDavisImageData,
} from "./davis.server";
export type { PortfolioDoc } from "./davis-content";

/** Public page content. Draft is returned only to an unlocked editor session. */
export const getDavisPage = createServerFn({ method: "GET" })
  .validator((data: { draft?: boolean }) => ({ draft: data?.draft === true }))
  .handler(({ data }) => getDavisPageData(data.draft));

export const davisStatus = createServerFn({ method: "GET" }).handler(() => getDavisStatus());

export const davisLogin = createServerFn({ method: "POST" })
  .validator((data: { password: string }) => ({ password: String(data?.password ?? "") }))
  .handler(({ data }) => loginDavis(data.password));

export const davisLogout = createServerFn({ method: "POST" }).handler(() => logoutDavis());

export const getDavisEditorState = createServerFn({ method: "GET" }).handler(() => getDavisEditorData());

export const saveDavisDraft = createServerFn({ method: "POST" })
  .validator((data: { doc: PortfolioDoc }) => data)
  .handler(({ data }) => saveDavisDraftData(data.doc));

export const publishDavisDraft = createServerFn({ method: "POST" }).handler(() => publishDavisDraftData());

export const uploadDavisImage = createServerFn({ method: "POST" })
  .validator((data: { name: string; mime: string; base64: string }) => {
    if (!isValidDavisImageBase64(data?.base64)) {
      throw new Error("Image must be under 10MB");
    }
    return data;
  })
  .handler(({ data }) => uploadDavisImageData(data));
