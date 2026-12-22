import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { AppProvider } from "@/components/AppContext";
import { StudioShell } from "@/components/StudioShell";
import "./globals.css";
import "./poster.css";
import "./personalisation.css";
import "./studio.css";
import "./refinements.css";
import "./motion.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
const favicon = (name: string) => basePath + "/" + name + "?v=2";

export const metadata: Metadata = {
  title: {
    default: "Weiber — Everyday browser tools",
    template: "%s | Weiber",
  },
  description:
    "Edit images, work with PDFs, format data and trim audio in your browser. Your files stay on your device.",
  applicationName: "Weiber",
  icons: {
    icon: [
      { url: favicon("favicon.ico"), type: "image/x-icon", sizes: "16x16 32x32 48x48" },
      { url: favicon("favicon-16.png"), type: "image/png", sizes: "16x16" },
      { url: favicon("favicon-32.png"), type: "image/png", sizes: "32x32" },
      { url: favicon("icon.svg"), type: "image/svg+xml", sizes: "any" },
    ],
    apple: basePath + "/app-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var raw = localStorage.getItem('weiber:prefs:v1');
    var theme = 'light';
    if (raw) {
      var parsed = JSON.parse(raw);
      document.documentElement.toggleAttribute('data-minimal-home', parsed && parsed.minimalHome === true);
      document.documentElement.toggleAttribute('data-compact', parsed && parsed.compact === true);
      document.documentElement.toggleAttribute('data-reduce-motion', parsed && parsed.reduceMotion === true);
      if (parsed && (parsed.theme === 'light' || parsed.theme === 'dark')) {
        theme = parsed.theme;
      } else if (parsed && parsed.theme === 'system' && window.matchMedia) {
        theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
    }
    document.documentElement.dataset.theme = theme;
    var chrome = document.querySelector('meta[name="theme-color"]');
    if (chrome) chrome.content = theme === 'dark' ? '#0b0d10' : '#ffffff';
  } catch (e) {
    document.documentElement.dataset.theme = 'light';
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <meta name="theme-color" content="#ffffff" suppressHydrationWarning />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <AppProvider>
          <StudioShell>{children}</StudioShell>
        </AppProvider>
      </body>
    </html>
  );
}
