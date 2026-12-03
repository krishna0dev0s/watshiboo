import { SITE_URL } from "@/lib/site";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Signed-in app pages and APIs have nothing useful for search engines.
      disallow: [
        "/api/",
        "/dashboard",
        "/resume",
        "/ai-cover-letter",
        "/interview",
        "/leetcode",
        "/onboarding",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
