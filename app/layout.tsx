import type { Metadata, Viewport } from "next";
import { Space_Grotesk, DM_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { DownloadProvider } from "../components/DownloadProvider";
import { GlobalEffects } from "../components/GlobalEffects";
import { SiteNav, SiteFooter } from "../components/SiteNav";
import Script from "next/script";

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
});

const sans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://jody-verse.vercel.app"),
  title: {
    default: "Jody-verse — Manga, Novels & Lore",
    template: "%s · Jody-verse",
  },
  description:
    "The official home of Spectral Rift, Urithi, Katikati and Tales of the 47. Read new chapters, follow the squad and explore the Jody-verse.",
  openGraph: {
    title: "Jody-verse — Manga, Novels & Lore",
    description: "Read Spectral Rift, Urithi, Katikati and Tales of the 47.",
    url: "https://jody-verse.vercel.app",
    siteName: "Jody-verse",
    images: [
      {
        url: "/opengraph-image.jpg",
        width: 1200,
        height: 630,
        alt: "Jody-verse",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Jody-verse — Manga, Novels & Lore",
    description: "Read Spectral Rift, Urithi, Katikati and Tales of the 47.",
    images: ["/opengraph-image.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${serif.variable}`}>
      <body className="min-h-screen bg-ink text-paper font-sans antialiased">
        <DownloadProvider>
          <GlobalEffects />
          <SiteNav />
          {children}
          <SiteFooter />
        </DownloadProvider>

        <Script id="register-sw" strategy="afterInteractive">
          {`
            if ('serviceWorker' in navigator) {
              window.addEventListener('load', function() {
                navigator.serviceWorker.register('/sw.js').then(function(registration) {
                  console.log('ServiceWorker ready: ', registration.scope);
                }, function(err) {
                  console.error('ServiceWorker boot error: ', err);
                });
              });
            }
          `}
        </Script>
      </body>
    </html>
  );
}
