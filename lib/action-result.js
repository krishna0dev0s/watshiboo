import "server-only";
import { AIError } from "./ai";

// Next.js replaces the message of errors thrown from server actions with a
// generic one in production. For failures the user should understand (rate
// limits, validation, AI busy), actions return { ok: false, error } instead;
// hooks/use-fetch.js turns that back into a thrown Error on the client.

export class UserFacingError extends Error {
  constructor(message) {
    super(message);
    this.name = "UserFacingError";
  }
}

export async function runAction(fn, fallbackMessage = "Something went wrong. Please try again.") {
  try {
    return await fn();
  } catch (error) {
    const isUserFacing = error instanceof UserFacingError || error instanceof AIError;
    if (!isUserFacing) console.error(fallbackMessage, error);
    return { ok: false, error: isUserFacing ? error.message : fallbackMessage };
  }
}
