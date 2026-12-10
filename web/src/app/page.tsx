import type { Metadata } from "next";
import { BoundedAgent } from "@/components/landing/BoundedAgent";
import { Guarantee } from "@/components/landing/Guarantee";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Proof } from "@/components/landing/Proof";
import { repoUrl } from "@/lib/env";

const MAIN_ACTION = "Open the app";
const TITLE = "TwoWeeks: salary streams with escrowed notice pay";
const DESCRIPTION =
  "Per-second tUSD8 salary streams on QDay Aevum testnet. Firing a worker only starts a notice period whose pay is escrowed the day the job starts.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: { type: "website", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image" },
};

/** The landing page: the hero, how a stream works, the guarantee, the bounded agent, the proof, then the dealt close and footer. */
export default function Home() {
  return (
    <>
      <main id="top">
        <Hero />
        <HowItWorks />
        <Guarantee />
        <BoundedAgent />
        <Proof />
      </main>

      <footer className="footer closing" id="contact" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta close--type">
            <div className="section-head">
              <h2 id="close-h">Read every stream without a wallet</h2>
              <p className="t-lead">Connect the worker&rsquo;s wallet only to draw the notice pay.</p>
            </div>
            <a className="btn btn--primary btn--xl btn--wide" href="/app">
              {MAIN_ACTION}
              <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
                <path className="m-arrow__stem" d="M1 6h8" />
                <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
              </svg>
            </a>
          </div>
          <div className="closing__links">
            <div className="grid">
              <div className="span-6 stack-4">
                <a className="nav__logo" href="#top">
                  <span className="mark" data-mark="ring" aria-hidden="true" />
                  TwoWeeks
                </a>
                <p className="footer__lede">Salary streams with notice pay.</p>
              </div>
              <div className="span-3 start-7 footer__col">
                <h3>Pages</h3>
                <ul>
                  <li><a href="/app">App</a></li>
                  <li><a href={repoUrl} target="_blank" rel="noreferrer">Source</a></li>
                </ul>
              </div>
              <div className="span-3 start-10 footer__col">
                <h3>On this page</h3>
                <ul>
                  <li><a href="#how">How it works</a></li>
                  <li><a href="#guarantee">The guarantee</a></li>
                  <li><a href="#agent">The AI agent</a></li>
                  <li><a href="#proof">Proof on Aevum</a></li>
                </ul>
              </div>
            </div>
            <div className="footer__legal">
              <span>&copy; 2026 TwoWeeks</span>
              <div className="socials" />
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
