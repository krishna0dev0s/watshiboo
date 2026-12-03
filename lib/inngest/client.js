import { Inngest } from "inngest";

// Inngest v4 defaults to cloud mode: set INNGEST_SIGNING_KEY in production and
// INNGEST_DEV=1 locally (run `npx inngest-cli@latest dev` alongside `npm run dev`).
export const inngest = new Inngest({ id: "watshibo" });
