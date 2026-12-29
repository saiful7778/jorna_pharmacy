import { env as runtimeEnv } from "cloudflare:workers";

import { getWorkerEnv } from "./worker-env";

// Subresource fetches are skipped: only documents/API calls are worth counting.
const SUBRESOURCE = new Set([
  "script",
  "style",
  "image",
  "font",
  "manifest",
  "audio",
  "video",
  "track",
  "embed",
  "object",
  "iframe",
]);

export async function isRateLimited(req: Request): Promise<boolean> {
  const dest = req.headers.get("sec-fetch-dest");
  if (dest && SUBRESOURCE.has(dest)) return false;

  // Fail open without a client IP so all visitors never share one counter.
  const ip = req.headers.get("cf-connecting-ip");
  if (!ip) return false;

  // `pnpm build` prerenders every page through the local preview server, all
  // from loopback, which would exhaust a single bucket. Cloudflare always
  // overwrites cf-connecting-ip at the edge, so this cannot be spoofed.
  if (ip === "127.0.0.1" || ip === "::1") return false;

  const rateLimiter = getWorkerEnv()?.RATE_LIMITER ?? runtimeEnv.RATE_LIMITER;
  const { success } = await rateLimiter.limit({ key: ip });
  return !success;
}
