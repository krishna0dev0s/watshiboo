import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { db } from "@/lib/prisma";

// Keeps the User table in sync with Clerk.
// Setup: Clerk Dashboard → Webhooks → add endpoint https://<your-domain>/api/webhooks/clerk
// subscribed to user.updated and user.deleted, then set CLERK_WEBHOOK_SIGNING_SECRET.
export async function POST(req) {
  let event;
  try {
    // Verifies the Svix signature with CLERK_WEBHOOK_SIGNING_SECRET.
    event = await verifyWebhook(req);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    if (event.type === "user.deleted" && event.data.id) {
      // Cascades to assessments, resume, cover letters and roadmap.
      await db.user.deleteMany({ where: { clerkUserId: event.data.id } });
    }

    if (event.type === "user.updated") {
      const u = event.data;
      const email =
        u.email_addresses?.find((e) => e.id === u.primary_email_address_id)?.email_address ??
        u.email_addresses?.[0]?.email_address;
      const name = [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || null;

      await db.user.updateMany({
        where: { clerkUserId: u.id },
        data: { name, imageUrl: u.image_url, ...(email ? { email } : {}) },
      });
    }

    return new Response("ok");
  } catch (error) {
    console.error("Clerk webhook handling failed:", error?.message);
    // 500 so Clerk retries.
    return new Response("Error", { status: 500 });
  }
}
