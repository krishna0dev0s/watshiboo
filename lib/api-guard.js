import { auth } from "@clerk/nextjs/server";
import { UserFacingError } from "./action-result";

// ---------------------------------------------------------------------------
// Rate limiting
//
// Simple fixed-window limiter kept in memory. It stops a single signed-in user
// from hammering the Gemini-backed endpoints from one server instance.
//
// NOTE: on serverless hosts (Vercel) each instance has its own memory, so this
// is a best-effort guard, not a hard global limit. For a hard limit swap the
// body of `rateLimit` for a shared store such as Upstash Redis
// (@upstash/ratelimit) — the call sites don't need to change.
// ---------------------------------------------------------------------------
const buckets = new Map();
const MAX_BUCKETS = 10_000;

export function rateLimit(key, { limit, windowMs }) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now >= bucket.resetAt) {
    if (buckets.size >= MAX_BUCKETS) {
      // Drop expired buckets so the map can't grow without bound.
      for (const [k, b] of buckets) if (now >= b.resetAt) buckets.delete(k);
      if (buckets.size >= MAX_BUCKETS) buckets.clear();
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }

  if (bucket.count >= limit) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }

  bucket.count += 1;
  return { ok: true, retryAfter: 0 };
}

// Default budgets per signed-in user. AI calls cost money, so keep them tight.
export const LIMITS = {
  ai: { limit: 10, windowMs: 60_000 }, // 10 AI calls per minute
  aiHeavy: { limit: 5, windowMs: 60_000 }, // file uploads / long prompts
  suggest: { limit: 30, windowMs: 60_000 }, // type-ahead suggestions
};

/**
 * For API route handlers. Returns `{ userId }` when the caller is signed in and
 * under their limit, otherwise `{ response }` with a 401 / 429 to return as-is.
 */
export async function guardApi(name, limits = LIMITS.ai) {
  const { userId } = await auth();
  if (!userId) {
    return {
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const { ok, retryAfter } = rateLimit(`${name}:${userId}`, limits);
  if (!ok) {
    return {
      response: Response.json(
        { error: "Too many requests. Please wait a moment and try again." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      ),
    };
  }

  return { userId };
}

/**
 * For server actions. Throws instead of returning a Response.
 */
export function assertWithinLimit(name, userId, limits = LIMITS.ai) {
  const { ok } = rateLimit(`${name}:${userId}`, limits);
  if (!ok) {
    throw new UserFacingError("Too many requests. Please wait a moment and try again.");
  }
}

// ---------------------------------------------------------------------------
// Input limits
// ---------------------------------------------------------------------------

/** Trim a user-supplied string and cap its length before it goes into a prompt. */
export function clampText(value, max) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_RESUME_CHARS = 30_000; // ~ 10 pages of text

/**
 * Pull a PDF out of a multipart request and return its text, or a Response
 * describing why it was rejected.
 */
export async function readPdfUpload(req) {
  let formData;
  try {
    formData = await req.formData();
  } catch {
    return { response: Response.json({ error: "Invalid upload" }, { status: 400 }) };
  }

  const file = formData.get("file");
  if (!file || typeof file === "string") {
    return { response: Response.json({ error: "No file provided" }, { status: 400 }) };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      response: Response.json(
        { error: "File is too large. The limit is 5 MB." },
        { status: 413 }
      ),
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Check the real file signature, not just the client-supplied type/name.
  const isPdf = buffer.subarray(0, 5).toString("latin1") === "%PDF-";
  if (!isPdf) {
    return {
      response: Response.json(
        { error: "Please upload a PDF file." },
        { status: 415 }
      ),
    };
  }

  let text;
  let parser;
  try {
    // pdf-parse v2 API (the v1 `pdfParse(buffer)` default export no longer exists).
    const { PDFParse } = await import("pdf-parse");
    parser = new PDFParse({ data: new Uint8Array(buffer) });
    const result = await parser.getText();
    text = result.text;
  } catch (error) {
    console.error("PDF parsing error:", error?.message);
    return {
      response: Response.json(
        { error: "Could not read that PDF. Try exporting it again." },
        { status: 400 }
      ),
    };
  } finally {
    await parser?.destroy?.().catch(() => {});
  }

  text = (text || "").trim();
  if (!text) {
    return {
      response: Response.json(
        { error: "Could not extract text from resume" },
        { status: 400 }
      ),
    };
  }

  return { text: text.slice(0, MAX_RESUME_CHARS) };
}
