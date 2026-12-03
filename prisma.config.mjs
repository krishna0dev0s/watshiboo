// Prisma 7 configuration. Prisma no longer reads .env files on its own, so load
// them here: .env.local first (Next.js convention), then .env.
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // Use a direct (non-pooled) URL here for migrations. Falls back to "" so
    // `prisma generate` still works without a database (CI, fresh clones).
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
});
