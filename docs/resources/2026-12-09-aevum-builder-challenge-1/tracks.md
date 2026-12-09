# Tracks: Aevum Builder Challenge #1

## Correction to the kickoff's "no separate tracks"

The detail page shows **no tracks section**, and the Tracks tab is hidden (API `show_tracks_tab: false`).
The hackathon record still defines **8 tracks** (API `tracks_count: 8`), and **every one of the 114
submissions carries exactly one of them** (`is_multi_tracks_allowed: false`). So the submit form
asks you to pick a track. Even so:

- **There are no per-track prizes.** Prizes are one leaderboard of $800 / $500 / $200 USDT (`event.md`).
- Nothing on the page or in the API says tracks affect judging. Treat a track as a **category
  label plus a minimum-bar hint**, not a separate prize pool.

Source: `GET https://dorahacks.io/api/v1/hub/hackathons/qday` → `tracks` (read in-page via Chrome,
2026-12-09). Descriptions are verbatim.

| Track (id) | Builds on 2026-12-09 | Minimum bar ("Core Requirements", verbatim) |
|---|---|---|
| Invoice Payments (4725) | 34 | "Smart contract supporting invoice generation, reference tracking, and payment receipt logging." + "Simple user interface or script demonstrating the invoice creation and payment flow end-to-end." |
| Decentralized Payments (4773) | 26 | "Direct smart contract integration for non-custodial tUSD8 settlements, supporting automated multi-party or split-payment routing alongside verifiable on-chain records for cross-border transactions." |
| Native AI Assistants (4775) | 23 | "Automated extraction of payment data across multiple file formats to prepare reviewable single or batch tUSD8 transactions, combined with intelligent on-chain reconciliation that flags discrepancies in plain language and generates accounting-ready exports." |
| Confirmation of Payee (4748) | 14 | "Integration with the ERC-8004 registry." + "A clear sender workflow showing payee identity lookup, validation status, and final tUSD8 transfer execution." |
| Payroll and Vesting (4746) | 6 | "Support for stream creation, real-time withdrawal, and stream cancellation." + "A working contract and interface/script proving tokens stream and settle accurately over time on the Aevum testnet." |
| Open Innovation (4749) | 5 | "Clear demonstration of an end-to-end transaction flow using tUSD8." + "Verifiable smart contracts deployed to the Aevum testnet." |
| Crowdfunding (4747) | 3 | "Configurable funding targets and campaign expiry deadlines." + "Escrow mechanisms handling conditional logic: full refund release or milestone unlock disbursements in tUSD8." |
| Digital Ownership (4774) | 3 | "On-chain tUSD8 payment execution that programmatically handles asset issuance, renewal, and verifiable ownership verification alongside smart-contract-enforced rules for transfer, resale, or refunds." |

## Full track text (verbatim)

### Invoice Payments
**Overview:** Build a business-to-business or merchant billing system powered by tUSD8 on the Aevum testnet.
**What to Build:** A solution where a merchant issues an invoice, the customer settles it in tUSD8 with an on-chain payment reference, and both parties can view the real-time settlement status and a receipt.

### Payroll and Vesting
**Overview:** Build continuous or scheduled cash-flow infrastructure for Web3 organizations and traditional employers.
**What to Build:** Per-second or scheduled tUSD8 streaming contracts for salaries, team vesting, or ecosystem grants.

### Crowdfunding
**Overview:** Create decentralized campaign funding mechanisms with automated accounting and milestone enforcement.
**What to Build:** A crowdfunding platform supporting funding targets, fixed deadlines, automatic refunds if the target is missed, and milestone-based fund releases if the goal is reached.

### Confirmation of Payee
**Overview:** Implement safety verification mechanisms to eliminate misdirected payments and fraudulent transfers.
**What to Build:** A pre-flight verification system built on the ERC-8004 registry that resolves and displays the verified identity or name of a recipient before a transaction is submitted.
> ⚠ The QDay docs say ERC-8004 is a Q1 2027 mainnet item with "Documentation … when it is available".
> One build says "QDay's ERC-8004 registry is still in internal testing". There **is** an unverified
> team-deployed "AgentIdentity" ERC-721 registry on Aevum. See `sponsors/qday-aa-identity-pqc.md` §ERC-8004.

### Decentralized Payments
**Overview:** Enable direct, non-custodial business payments and settlements in tUSD8 through smart contracts, removing reliance on centralized payment intermediaries.
**What to Build:** A non-custodial business payment application that allows organizations to send, receive, and settle tUSD8 directly on-chain, supporting advanced payment flows such as split distributions, marketplace payouts, and cross-border settlement.

### Digital Ownership
**Overview:** Link tUSD8 payment flows directly to the issuance and lifecycle management of digital assets, establishing verifiable proof of ownership on-chain.
**What to Build:** An application that automates the issuance, transfer, or renewal of digital assets—such as event tickets, software licenses, memberships, or access passes—triggered directly by tUSD8 payments.

### Native AI Assistants
**Overview:** Streamline corporate finance operations by deploying AI assistants that automate tUSD8 payment preparation, batch execution, and on-chain transaction reconciliation.
**What to Build:** An intelligent financial assistant that parses invoices or unstructured payment requests to stage single and batch tUSD8 transactions for user approval, coupled with an automated reconciliation engine that matches on-chain settlements against internal accounting records.

### Open Innovation
**Overview:** Build any viable, high-utility business payment tool on Aevum that addresses real-world commerce needs.
**What to Build:** Any production-ready payment application, including commercial escrow, recurring subscription billing, corporate expense approval workflows, point-of-sale checkout systems, or micro-billing infrastructure.

## Minimum bar to qualify (all entries)

From `event.md`, every entry needs:
1. A smart contract **deployed on Aevum testnet (44005)** that moves **tUSD8**. Activity elsewhere doesn't count.
2. A UI or script running one end-to-end flow.
3. A public GitHub repo (mandatory link) and a **demo video link** (mandatory).
4. Evidence of QDay integration ("smart contracts, ERC-8004, QDay dapps"), meaning explorer links and tx hashes.
5. Docs: problem, architecture, core workflows, technologies. Criterion 3 also wants env-var specs, testnet addresses and reproduction steps.
6. A live deployment: a demo URL, prototype, or Docker image.

## The criteria cluster the 7 criteria imply (extractor's reading, not a published rule)

- **Proof cluster (criteria 2 + 3):** reproducible demo, visible tx hashes and explorer links, a README with flowcharts, env vars, addresses and steps.
- **Agentic-safety cluster (criteria 4b + 5a + 7):** agents acting under least-privilege session keys, spend caps, expiry, instant revoke, human approval steps, prompt-injection resistance, on-chain audit trail. Five of the 14 sub-points point here.
- **Product cluster (criteria 1 + 6):** a first-time-user UX with plain-language errors, plus a believable merchant or agent-ops audience and a monetization path.
- **Originality (criterion 4a):** must differ from the 114 public builds. The agent-allowance / spend-cap vault and the exact-amount invoice are already heavily covered (`prior-art.md`).
