import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { UserFacingError } from "./action-result";

// Signs a generated quiz so the server can later trust the questions and
// correct answers the client sends back, and compute the score itself.

const MAX_AGE_MS = 3 * 60 * 60 * 1000; // a quiz must be submitted within 3 hours

function getSecret() {
  const secret = process.env.QUIZ_SIGNING_SECRET || process.env.CLERK_SECRET_KEY;
  if (!secret) {
    throw new Error("QUIZ_SIGNING_SECRET (or CLERK_SECRET_KEY) must be set");
  }
  return secret;
}

const sign = (payload) =>
  createHmac("sha256", getSecret()).update(payload).digest("base64url");

export function signQuiz(userId, questions, meta = {}) {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: Date.now(), questions, meta })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

/**
 * Returns { questions, meta } from a token made by signQuiz, or throws if the
 * token is forged, stale or someone else's.
 */
export function verifyQuiz(userId, token) {
  if (typeof token !== "string" || token.length > 200_000) {
    throw new Error("Invalid quiz");
  }
  const [payload, signature] = token.split(".");
  if (!payload || !signature) throw new Error("Invalid quiz");

  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    throw new Error("Invalid quiz");
  }

  const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  if (data.uid !== userId) throw new Error("Invalid quiz");
  if (Date.now() - data.iat > MAX_AGE_MS) {
    throw new UserFacingError("This quiz has expired. Please start a new one.");
  }
  if (!Array.isArray(data.questions)) throw new Error("Invalid quiz");
  return { questions: data.questions, meta: data.meta ?? {} };
}
