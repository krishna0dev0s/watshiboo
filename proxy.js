import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isProtectedPage = createRouteMatcher([
  '/dashboard(.*)',
  '/resume(.*)',
  '/ai-cover-letter(.*)',
  '/onboarding(.*)',
  '/interview(.*)',
  '/leetcode(.*)',
]);

const isApiRoute = createRouteMatcher(['/api(.*)']);

// These are called by other services and verify their own signatures:
// Inngest (INNGEST_SIGNING_KEY) and Clerk webhooks (CLERK_WEBHOOK_SIGNING_SECRET).
const isPublicApiRoute = createRouteMatcher(['/api/inngest(.*)', '/api/webhooks(.*)']);

export default clerkMiddleware(async (auth, req) => {
  const { userId, redirectToSignIn } = await auth();

  if (!userId) {
    if (isApiRoute(req) && !isPublicApiRoute(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (isProtectedPage(req)) {
      return redirectToSignIn();
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
