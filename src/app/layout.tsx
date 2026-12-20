import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Atkinson_Hyperlegible, Great_Vibes } from "next/font/google";
import { ThemeProvider } from "../components/ThemeProvider";
import { SettingsProvider } from "../components/SettingsProvider";
import { APP_NAME, APP_URL } from "../config/appConfig";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const atkinsonLegible = Atkinson_Hyperlegible({
  weight: ["400", "700"],
  variable: "--font-atkinson",
  subsets: ["latin"],
});

const greatVibes = Great_Vibes({
  weight: "400",
  variable: "--font-great-vibes",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  applicationName: APP_NAME,
  title: {
    default: `${APP_NAME} — Active Recall & Flashcard Studio`,
    template: `%s | ${APP_NAME}`,
  },
  description:
    "L'app open source di Active Recall per studiare, memorizzare e ripassare i tuoi appunti con Spaced Repetition (SM-2), Markdown, LaTeX e OCR locale, 100% offline.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
    date: false,
    email: false,
  },
  icons: {
    icon: [
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: `${APP_NAME} — Active Recall & Flashcard Studio`,
    description:
      "Studia i tuoi appunti in modo intelligente con Active Recall, formule KaTeX, OCR locale e ripetizione spaziata SM-2. 100% offline e open source.",
    url: APP_URL,
    siteName: APP_NAME,
    type: "website",
    locale: "it_IT",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: `${APP_NAME} — Active Recall & Spaced Repetition Studio`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_NAME} — Active Recall & Flashcard Studio`,
    description:
      "App open source offline-first di Active Recall e Spaced Repetition (SM-2) con Markdown, LaTeX e OCR locale.",
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Rimossi maximumScale:1 e userScalable:false per conformità WCAG 1.4.4 (Resize text)
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="it"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${atkinsonLegible.variable} ${greatVibes.variable} h-full antialiased`}
    >
      <body className="h-[100dvh] w-full box-border flex flex-col overflow-hidden overscroll-none">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          enableColorScheme
          disableTransitionOnChange
        >
          <SettingsProvider>{children}</SettingsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
