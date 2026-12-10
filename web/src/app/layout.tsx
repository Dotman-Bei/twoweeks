import type { Metadata, Viewport } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { Providers } from "./providers";

/* tokens.css and globals.css are written into the head after the kit's stylesheets: the dealt :root block has to win over
   the kit's defaults, and Next would put an imported stylesheet before them. */
const appCss = ["tokens.css", "globals.css"].map((f) => readFileSync(join(process.cwd(), "src", "app", f), "utf8")).join("\n");

const DESCRIPTION = "Per-second tUSD8 salary streams where firing only starts an escrowed notice period.";

export const metadata: Metadata = {
  title: { default: "TwoWeeks: salary streams with notice pay for workers", template: "%s · TwoWeeks" },
  description: DESCRIPTION,
  icons: { icon: [{ url: "/assets/favicon.svg", type: "image/svg+xml" }] },
  openGraph: { type: "website", title: "TwoWeeks: salary streams with notice pay for workers", description: DESCRIPTION},
  twitter: { card: "summary_large_image" },
  other: { "site-kind": "software", "page-type": "software" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0c0a08" };

/* The hero's entrance and the dealt moment wait for the kit's scripts (providers.tsx starts them): these two lines
   are the kit's own head lines, set before the first paint. */
const HEAD_LINES =
  "document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700);" +
  "document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500);";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-type="software" data-radius="sharp" data-ground="sage" data-buttons="solid" data-motion suppressHydrationWarning>
      <head>
        <meta property="og:image" content="/share.jpg" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@400..700&family=Funnel+Sans:wght@400..600&family=DM+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/assets/system.css" />
        <link rel="stylesheet" href="/assets/ui/cards.css" />
        <link rel="stylesheet" href="/assets/motion/motion.css" />
        <link rel="stylesheet" href="/assets/layout/layout.css" />
        <link rel="stylesheet" href="/assets/ui/base.css" />
        <link rel="stylesheet" href="/assets/ui/window/fragment.css" />
        <link rel="stylesheet" href="/assets/diagrams/diagram.css" />
        <style dangerouslySetInnerHTML={{ __html: appCss }} />
        <script dangerouslySetInnerHTML={{ __html: HEAD_LINES }} />
        <link rel="modulepreload" href="/assets/moments/moments.js" />
        <link rel="modulepreload" href="/assets/moments/lib.js" />
        <link rel="modulepreload" href="/assets/moments/line-carries-colour/moment.js" />
        <link rel="modulepreload" href="/assets/moments/iris-opens/moment.js" />
      </head>
      <body suppressHydrationWarning>
        {/* type: software. deal: hero centred, nav centre (nav-cards re-dealt: two pages, no menu panel), footer columns,
            close type, rhythm surface-pairs, buttons solid, mark ring, palette warm-black-gold, pairing funnel, radius sharp.
            moments: line-carries-colour in #worker of /app (the section that changes ground); iris-opens in #how of / (liquid-type
            was dealt first and needs a statement section of its own, which the landing plan cuts, so it was dealt again with --fits section).
            landing (/): hero collage (--has ui: the worker's own card in one frame), the one effect grain-gradient as the hero frame's
            still ground (the page's dealt effect), one moment, no other section but the dealt close-type and footer-columns.
            re-deals on the consistency report: footer statement -> footer columns and rhythm dark-band -> surface-pairs, because the
            statement footer on a dark page drew the close button a third way (same-action). */}
        <Providers>
          <Header />
          {children}
        </Providers>
      </body>
    </html>
  );
}
