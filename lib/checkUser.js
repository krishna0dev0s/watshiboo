import "server-only";
import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "./prisma";

// Ensures a DB row exists for the signed-in Clerk user. Wrapped in React
// `cache` so it runs at most once per request, however many components call it.
export const checkUser = cache(async () => {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return null;

    const existing = await db.user.findUnique({
      where: { clerkUserId: clerkUser.id },
    });
    if (existing) return existing;

    const name =
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
      clerkUser.username ||
      null;
    const email =
      clerkUser.primaryEmailAddress?.emailAddress ??
      clerkUser.emailAddresses?.[0]?.emailAddress;
    if (!email) return null;

    // upsert: two parallel first requests must not race into a unique-key error.
    return await db.user.upsert({
      where: { clerkUserId: clerkUser.id },
      update: {},
      create: {
        clerkUserId: clerkUser.id,
        name,
        imageUrl: clerkUser.imageUrl,
        email,
      },
    });
  } catch (error) {
    unstable_rethrow(error); // let Next.js dynamic-rendering signals through
    console.error("Error in checkUser:", error?.message);
    return null;
  }
});
