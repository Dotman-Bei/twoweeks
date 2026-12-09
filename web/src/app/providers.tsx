"use client";

import "@rainbow-me/rainbowkit/styles.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { WagmiProvider } from "wagmi";
import { NetworkProvider } from "@/lib/network";
import { wagmiConfig } from "@/lib/wagmi";

/** The design kit's page scripts are plain files in /assets. They start once React owns the page, so the
 *  markup they touch (the hero's entrance, the menu sheet, the dealt moment) is never rewritten under hydration. */
const KIT_SCRIPTS = ["/assets/system.js", "/assets/motion/motion.js", "/assets/layout/layout.js"];

function KitScripts() {
  useEffect(() => {
    for (const src of KIT_SCRIPTS) {
      if (document.querySelector(`script[src="${src}"]`)) continue;
      const el = document.createElement("script");
      el.type = "module";
      el.src = src;
      document.head.append(el);
    }
  }, []);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <NetworkProvider>
          {children}
          <KitScripts />
        </NetworkProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
