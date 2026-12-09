# Event essentials: Aevum Builder Challenge #1 (QDay)

Source unless noted: https://dorahacks.io/hackathon/qday/detail, read 2026-12-09 via Chrome
(`get_page_text`), cross-checked against the page's own API `GET /api/v1/hub/hackathons/qday`
(hackathon id `2442`). Quotes are verbatim.

## Deadline (absolute)

- **Submissions close: 2026-12-11 08:00 UTC** (= 16:00 HKT = 09:00 UTC+1).
  - Body text: "11 Dec, 16:00 HKT (08:00 UTC): Submissions close"
  - Sidebar (rendered in UTC+1): "Deadline 2026/12/11 09:00"
  - API `timeline_end` = `1796976000` = `2026-12-11T08:00:00Z`. **All three agree.**
- Full timeline (verbatim):
  - "16 Nov, 14:00 HKT (06:00 UTC): Registration opens; starter kit released."
  - "16 Nov – 11 Dec: Build period"
  - "11 Dec, 16:00 HKT (08:00 UTC): Submissions close"
  - "12 – 14 Dec: Judging period."
  - "14 Dec: Demo Day: Top 5 finalist presentations"
  - "15 Dec, 14:00 HKT (06:00 UTC): Winner announcements."
- Sidebar (UTC+1): "Pre-registration 2026/11/04 07:00 · Submission 2026/11/16 07:00 · Deadline 2026/12/11 09:00".
- ⚠ One Q&A post (2026-11-30) refers to a "Dec 15 Demo Day", but the page says Demo Day is **14 Dec**. The page wins.

## Prizes

> "A total prize pool of $1,500 paid in USDT:
> 1st Place: $800 USDT
> 2nd Place: $500 USDT
> 3rd Place: $200 USDT"

There is one leaderboard. The hackathon defines 8 tracks (see `tracks.md`), but **no per-track
prizes** are published (API `bonus_description: []`, `bounties_count: 0`). The prize also comes
with a "fast track into the mainnet builder program ahead of QDay's mainnet launch in February"
(Introduction).

## What to build (Introduction, verbatim)

> "Builders are challenged to ship practical stablecoin payment related applications on the Aevum
> testnet (the official testnet for QDay.io) using tUSD8. Participants deliver one end-to-end flow -
> including a smart contract, a simple interface or script, verified source code, and a short demo."

## Eligibility (verbatim)

> - "Who Can Join: Solidity and EVM developers, payment and fintech engineers, Web2 developers exploring Web3, and hackathon veterans."
> - "Team Structure: Solo developers or teams of 2 to 4 members formed prior to the event."
> - "Build Constraints: All code must be developed during the build window. All smart contracts must run on the Aevum testnet with test tokens only (no tokens are issued or promised)."
> - "Compliance: Submission deadlines are firm, and prize distributions are subject to eligibility checks."

**Testnet vs mainnet:** Aevum **testnet** only, test tokens only. The starter-kit README adds
(secondary): "Judging counts activity on Aevum. Contracts, payments and transfers must happen on
Aevum testnet. Settling only on another chain (for example x402 on Base) doesn't count."

**Boilerplate** (starter-kit README, secondary): "The organizers confirmed that boilerplate,
scaffolding and templates are allowed, as long as their license permits the use." This sits
alongside the page's "All code must be developed during the build window." Keep the kit's MIT
LICENSE and credit it.

## Submission format

Page "How to submit" (verbatim):

> **1. Technical Deliverables**
> - "Open Source Codebase: A public GitHub repository link containing your clean, readable code."
> - "Aevum Blockchain Integration: Evidence that your application utilizes the QDay infrastructure (such as smart contracts, ERC-8004, QDay dapps)."
> - "Live Deployment: A functional demo, prototype interface, or access to the packaged Docker image executing the application logic."
>
> **2. Documentation & Presentation**
> - "Video Pitch & Demo: Top 5 projects will be invited to a 3 to 5-minute video call presentation demonstrating the live, operational workflow of the application."
> - "Project Documentation: A brief overview explaining the problem your application solves, its system architecture, the core workflows, and a list of technologies used."
>
> **3. No malicious code**: "No malicious code and no attempts to attack the platform or other participants."

Sidebar "SUBMISSION REQUIREMENTS": "GitHub/Gitlab/Bitbucket Link Required" · "Demo Video Required".
The API agrees: `mandatory_git_repo_link: true`, `mandatory_video_link: true`.
⚠ So a **demo video link is required at submission** (sidebar + API), separate from the Top-5
live video call. One Q&A post (2026-12-03) asks whether the video should be a screen-recorded
walkthrough or a team presentation. No answer was visible.

### DoraHacks submit-form fields (what the BUIDL record carries)

The hackathon has **no custom submission questions** (`is_enabled_submission_form: false`,
`submission_form: []`). The standard DoraHacks BUIDL form applies. Fields seen on submitted BUIDLs
(API `/api/v1/hub/hackathons/2442/buidls`): `name`, `vision` (the one-line description), `image_url`
(logo), `github_url`, `demo_url`, `demo_video_url`, `links[]` (free list: judges see explorer tx
links here), `tech_trees`/`infrastructure_tags`/`other_infrastructures` (e.g. `"layer2:QDay"`),
plus the **track** chosen for this hackathon.
- **One track per BUIDL** (`is_multi_tracks_allowed: false`).
- Bounties enabled but none defined (`is_enable_bounty: true`, `bounties_count: 0`).
- Team: `team_count: 1` shown; a Q&A post (2026-12-05) notes DoraHacks lets you add a teammate
  when submitting, against the "formed prior to the event" rule. No answer was visible.
- Gap: the form wasn't opened, because opening it can create a draft. Exact labels and required
  flags beyond git + video are unverified.

Registration form (already past, verbatim questions): "Please provide your GitHub, GitLab, or
personal portfolio URL." · "Which of the following best describes your primary developer experience
level?" (Hobbyist / Junior 1-2y / Mid 2-4y / Senior 4+y) · "Have you participated in blockchain or AI
hackathons before? If yes, please name the last participation."

Starter-kit "Submitting your project" (secondary, verbatim bullets):
> - "Contract addresses on Aevum testnet (`44005`), with explorer links."
> - "A link to the exact commit you deployed."
> - "A few transaction hashes that show your app working (the receipt page and the activity page show them)."
> - "A short demo video or a live URL."
> "Read the official rules on the DoraHacks challenge page. They win over anything here."

## Judging criteria (verbatim, 7 criteria × 2 sub-points)

**No numeric weights are published.** Not on the page, and not in the API (no weight/score fields;
the API's `weight: 20000` is DoraHacks' listing sort weight, not judging). Treat the 7 criteria as
unweighted.

> **1. User experience and presentation**
> - Intuitive interface and onboarding: A clean, accessible, and responsive design (desktop/mobile) that enables first-time users to complete actions quickly with clear status feedback and plain-language error handling.
> - Compelling narrative and delivery: A concise, confident pitch that clearly articulates the problem statement, user journey, and product value.
>
> **2. Demo clear and well-structured**
> - Reliable end-to-end execution: A well-paced, reproducible walkthrough showing the core flow, agent actions, and edge cases working reliably on testnet.
> - Verifiable on-chain activity: Transparent proof of live execution, including visible transaction hashes, explorer links, and verifiable state changes.
>
> **3. Comprehensive documentation**
> - Turnkey setup and architecture: A clear README with architectural flowcharts, environment variable specifications, testnet addresses, and working step-by-step reproduction instructions.
> - Integration depth and specifications: Detailed documentation explaining how each platform technology is integrated, complete with API examples, known constraints, and future roadmap items.
>
> **4. Innovation and originality**
> - Fresh problem-solving: A distinct, non-derivative approach that goes beyond standard templates, sample tracks, and existing hackathon submissions.
> - Creative agentic mechanics: Novel implementations of autonomous agents, agentic payment primitives, or emerging on-chain business models.
>
> **5. Technical quality and platform integration**
> - Idiomatic platform integration: Deep, correct adoption of native platform tooling, including smart accounts, scoped session keys, spending limits, and identity primitives.
> - Resilience and code excellence: Clean, well-structured, and tested code that robustly handles retries, asynchronous confirmations, edge cases, and smart contract security best practices.
>
> **6. Real-world utility and market potential**
> - Workflow fit and user demand: A practical solution targeting a well-defined audience with genuine demand, designed to slot smoothly into real merchant or automated agent operations.
> - Path to scale and monetization: A viable business model supported by a sensible distribution plan and a realistic roadmap toward production and mainnet adoption.
>
> **7. Safety, trust and controls**
> - Proactive risk parameters: Strict adherence to least-privilege permissions, session expiration, and spend caps to guard against compromised keys, runaway spending, or prompt injection.
> - Auditability and user sovereignty: Clear transaction review and approval steps, instant revocation mechanisms, full user data privacy, and verifiable on-chain audit trails.

Note for idea-forge: criterion 4 explicitly penalizes being derivative of "existing hackathon
submissions". 114 are public (`prior-art.md`). Criterion 5 names "smart accounts, scoped session
keys, spending limits, and identity primitives" as *native platform tooling*. Their live status on
Aevum is in `sponsors/qday-aa-identity-pqc.md`.

## Other page facts

- Tags: AI, Stablecoin, Payments, Post-Quantum. Platform technology: Solidity, Foundry. Virtual.
- Counts on 2026-12-09: 114 builds, 847 hackers.
- Starter guide (verbatim): "Please join our Discord Server and download your starter kit. https://discord.gg/bYPhjmrSfK" (Discord is login-gated: a gap).
- About (verbatim excerpt): "QDay is a post-quantum, EVM-compatible network built for the next generation of decentralized applications, autonomous agents, and programmable payments. … It is EVM-compatible today and designed for sub-second settlement at mainnet, with SDKs, APIs and agent-ready payment capabilities"
- **Announcements tab: empty** (no posts) on 2026-12-09.
- **Q&A tab** (10 most recent shown; "View More" not expanded). All show 0 replies. Topics: faucet
  eligibility blockers (×5, 2026-11-30 → 12-09), adding a teammate, video format, a second build in
  another track, Demo Day camera-off, and KYC for prize eligibility. These are open questions: no
  organizer answers visible. Participant wallet addresses in those posts are deliberately not copied here.
