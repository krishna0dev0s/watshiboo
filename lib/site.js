// Public base URL, used for metadata, sitemap and robots.
// Set NEXT_PUBLIC_SITE_URL in production (e.g. https://watshibo.vercel.app).
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");

export const SITE_NAME = "WatshiBo";
export const SITE_DESCRIPTION =
  "WatshiBo is a free AI career coach: industry insights, mock interviews with answer feedback, resume analysis and job matching, tailored cover letters and a personalized skill roadmap.";
