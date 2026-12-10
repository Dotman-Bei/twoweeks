"use client";

import { ConnectButton, RainbowKitProvider, darkTheme } from "@rainbow-me/rainbowkit";
import { usePathname } from "next/navigation";
import { networks, repoUrl } from "@/lib/env";
import { useNetwork } from "@/lib/network";

const MAIN_ACTION = "Get my notice pay now";
/** On the landing page the nav button matches the hero's call to action. */
const LANDING_ACTION = "Open the app";

const theme = darkTheme({ accentColor: "#c9a45a", accentColorForeground: "#0c0a08", borderRadius: "none", overlayBlur: "none" });

/** Connect the wallet straight to the network picked in the header, not always the first one. The provider sits
 *  here, around the button, so it adds no wrapper above the page shell. */
function Wallet() {
  const { net } = useNetwork();
  return (
    <RainbowKitProvider initialChain={net.chain} locale="en-US" theme={theme} appInfo={{ appName: "TwoWeeks" }}>
      <WalletButton />
    </RainbowKitProvider>
  );
}

/** The wallet button in the system's own secondary button. RainbowKit supplies the state and the modals. */
function WalletButton() {
  return (
    <ConnectButton.Custom>
      {({ account, chain, openAccountModal, openChainModal, openConnectModal, mounted }) => {
        const connected = mounted && account && chain;
        const wrong = Boolean(connected && chain.unsupported);
        const label = !connected ? "Connect wallet" : wrong ? "Switch network" : account.displayName;
        const open = !connected ? openConnectModal : wrong ? openChainModal : openAccountModal;
        return (
          <button type="button" className="btn btn--secondary" onClick={open} aria-label={connected && !wrong ? `Wallet ${account.displayName}` : undefined}>
            {label}
          </button>
        );
      }}
    </ConnectButton.Custom>
  );
}

/** One button per network, shown only when the build offers more than one. */
function NetworkSwitch() {
  const { net, select, switchingTo, switchError } = useNetwork();
  if (networks.length < 2) return null;
  return (
    <div className="nav__networks" role="group" aria-label="Network">
      {networks.map((n) => (
        <button
          key={n.key}
          type="button"
          className="btn btn--secondary"
          aria-pressed={n.key === net.key}
          disabled={Boolean(switchingTo)}
          title={`${n.chain.name} · chain ${n.chain.id}`}
          onClick={() => select(n.key)}
        >
          {n.label}
        </button>
      ))}
      {switchingTo ? <span className="sr-only" role="status">Confirm the switch to {switchingTo.chain.name} in your wallet.</span> : null}
      {switchError ? <span className="sr-only" role="alert">{switchError}</span> : null}
    </div>
  );
}

export function Header() {
  const pathname = usePathname() ?? "/";
  // The static export also serves the page as /app.html; treat it as /app so the client matches the prerender.
  const onApp = pathname === "/app" || pathname === "/app.html" || pathname.startsWith("/app/");
  const current = (here: boolean) => (here ? ("page" as const) : undefined);
  return (
    <header className="nav nav--centre">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">Skip to content</a>
        <a className="nav__logo" href="#top">
          <span className="mark" data-mark="ring" aria-hidden="true" />
          TwoWeeks
        </a>
        <nav className="nav__links" aria-label="Main">
          <div className="nav__item">
            <a className="nav__link" href="/" aria-current={current(pathname === "/")}>TwoWeeks</a>
          </div>
          <div className="nav__item">
            <a className="nav__link" href="/app" aria-current={current(onApp)}>App</a>
          </div>
        </nav>
        <div className="nav__actions">
          <NetworkSwitch />
          <a className="nav__link" href={repoUrl} target="_blank" rel="noreferrer">Source</a>
          <Wallet />
          <a className="btn btn--primary" href={onApp ? "#worker" : "/app#worker"}>{onApp ? MAIN_ACTION : LANDING_ACTION}</a>
        </div>
        <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </header>
  );
}
