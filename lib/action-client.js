// Client-safe counterpart of lib/action-result.js (which is server-only).

/** Throw if a server action returned { ok: false, error }. */
export function unwrapActionResult(result) {
  if (result && typeof result === "object" && result.ok === false) {
    throw new Error(result.error || "Something went wrong. Please try again.");
  }
  return result;
}
