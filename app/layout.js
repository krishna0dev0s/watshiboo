import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import Header from "@/components/header";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/ui/themes";
import { Toaster } from "@/components/ui/sonner";
import PixelBlastBg from "@/components/PixelBlastBg";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} – AI Career Coach`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "AI career coach",
    "mock interview",
    "resume analyzer",
    "ATS resume",
    "cover letter generator",
    "salary insights India",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} – AI Career Coach`,
    description: SITE_DESCRIPTION,
    url: "/",
    images: [{ url: "/image.png", alt: SITE_NAME }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} – AI Career Coach`,
    description: SITE_DESCRIPTION,
    images: ["/image.png"],
  },
};

export const viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        {/* Clerk 7: the provider lives inside <body>. */}
        <ClerkProvider appearance={{ theme: dark }} afterSignOutUrl="/">
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-background focus:px-4 focus:py-2"
            >
              Skip to content
            </a>

            <PixelBlastBg />

            <div className="relative z-0">
              <div className="fixed top-0 left-0 right-0 z-50 bg-background/30 backdrop-blur-[6px] shadow-lg border-b border-white/10">
                <Header />
              </div>
              <main id="main-content" className="min-h-screen">
                {children}
              </main>
              <footer className="text-center py-4 text-sm text-muted-foreground relative z-10">
                made with ❤️ by krishna gupta
              </footer>
            </div>
            <Toaster position="top-center" expand richColors closeButton />
          </ThemeProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
