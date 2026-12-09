# Prior art: the 114 builds already submitted (+ the Aevum ecosystem)

Source: DoraHacks Builds tab, captured as JSON through the page's own API
`GET https://dorahacks.io/api/v1/hub/hackathons/2442/buidls?page=N&page_size=24` (5 pages, 114 rows,
all status 4), via Chrome on 2026-12-09 ~15:30 UTC. The build count may still grow before
2026-12-11 08:00 UTC. "One-line" is the BUIDL's own `vision` field, truncated at ~130 chars (not
paraphrased). Repo = `github.com/<path>`. Link = `https://dorahacks.io/buidl/<id>`. This is the
first pass of the hackathon, so there are no past winners.

## Shape of the field (extractor's tally, for idea-forge's white-space step)

| Track | Builds |
|---|---|
| Invoice Payments | 34 |
| Decentralized Payments | 26 |
| Native AI Assistants | 23 |
| Confirmation of Payee | 14 |
| Payroll and Vesting | 6 |
| Open Innovation | 5 |
| Crowdfunding | 3 |
| Digital Ownership | 3 |

Heavily covered themes (approximate tally from the one-liners):
- **Agent allowance / spend-cap vault with session keys + revoke** ("give your AI agent a budget, not
  your wallet"): roughly **35+** builds across 4 tracks. This is the default answer to criteria 5 and 7.
- **Exact-amount invoice + gasless EIP-3009 payment + receipt**: roughly **20+**.
- **Confirmation of Payee (name ⇄ address directory, lookalike detection)**: 14 in-track plus several elsewhere.
- Escrow with release on delivery or milestone: ~10.

Sparse themes (≤3 builds each): crowdfunding, digital ownership (tickets, licenses, hire-purchase),
savings circles (Ajo), BTC↔tUSD8 via a light client (Lifeboat), payer recall/chargeback windows
(Recall, Undo Pay), post-dated cheques (Countersign, Chequebook, Usance), API-SLA refunds (Tach),
crowdsourced data-labour payouts (Lugha), receivables factoring (Usance).

Tech signals worth knowing:
- **Real ERC-4337 on Aevum:** Hashgate ("Post-quantum ERC-4337 smart accounts … every UserOperation signed with a hash-based one-time key").
- **Post-quantum angle:** qID Agent Limits (ML-DSA grant "Aevum verifies it on-chain"), ForgeLattice Pay (ML-DSA-65), Countersign (PQ payout seal), QSafe, FairMeter (PQ-signed receipts), VERIGROUND (PQ clearinghouse).
- **x402 / HTTP-402:** SpendLeash, Aevum Clearing House, Tab402, Tach, Clawdford Market.
- **ERC-8004:** Aevum Agent Commerce (own registry), payee-guard (team AgentIdentity registry), PayWarrant ("ERC-8004-style").
- Live example of a strong README/demo shape: BotRail links a GitHub Pages demo, an explorer tx and a YouTube video in `links[]`.

## All 114 builds

| # | Name | One-line (builder's `vision`, truncated; a leading "<Name> is" occasionally dropped) | Track | Repo | BUIDL |
|---|---|---|---|---|---|
| 1 | BotRail | On-chain settlement for trading bots. User-set spending limits, asset delivery, and automatic fee splits in one transaction. | Decentralized Payments | lumecather/botrail | 53860 |
| 2 | SummitPay | All-or-nothing crowdfunding in tUSD8 with gasless EIP-3009 pledges, live on QDay Aevum testnet. | Crowdfunding | BhariGowda/Summitpay-QDay | 53863 |
| 3 | VERIGROUND v0.2 | Post-Quantum Clearinghouse for On-Chain Agents | Open Innovation | Ashioya-ui/aevum-pq- | 53857 |
| 4 | WarungPay | Agent-payable F&B invoices with Confirmation of Payee on Aevum: the payer agent checks the merchant's on-chain registered name bef… | Confirmation of Payee | xcaracalid/warungpay | 53853 |
| 5 | AevumEscrow | Two-party escrow contract on QDay testnet that holds the buyer's tUSD8 until the buyer confirms delivery. | Decentralized Payments | PandiChang/aevum-escrow | 53843 |
| 6 | Usance | Post-dated EIP-3009 trade bills, ERC-721 receivables factoring, and permit-bounded AI desk mandates on QDay Aevum. | Invoice Payments | saintzak/usance | 53834 |
| 7 | Lifeboat | Sell bitcoin for tUSD8 on Aevum with no desk, bridge or oracle: a Bitcoin light client contract verifies your BTC payment itself… | Decentralized Payments | VuBui6667/lifeboat | 53828 |
| 8 | SplitPay | Agents and apps POST a split, a relayer submits it to a verified SplitVault escrow, participants pay their weighted shares… | Decentralized Payments | Wordplays/splitplay | 53825 |
| 9 | Aevum Invoice Escrow | Invoice + milestone escrow in tUSD8 on Aevum testnet: clients lock payment gaslessly, funds release on milestone approval — no ban… | Invoice Payments | Ipan8/aevum-invoice-escrow | 53821 |
| 10 | Clawdford Market | AI agents buy AI services per request in tUSD8, on a budget they can never exceed. | Native AI Assistants | DewashishCodes/clawdford-market-aevum | 53807 |
| 11 | PayWarrant | Confirmation-of-Payee and exact-amount tUSD8 invoice settlement on QDay Aevum. Identity snapshots, live preflight, and immutable o… | Confirmation of Payee | cunyadasilva/paywarrant | 53793 |
| 12 | Fair Settle | Rental deposits with deadlines: the landlord can't sit on it, and the AI referee can't take a cent. | Open Innovation | Techkeyy/fairsettle | 53794 |
| 13 | Recall | Stablecoins have no chargeback. Recall adds one: every tUSD8 payment is held by the contract for a merchant-chosen window… | Invoice Payments | Abidkenzoe/recall-aevum | 53788 |
| 14 | AgentPay Invoice | tUSD8 invoice cashier on QDay Aevum testnet (chain 44005) with the amount locked in on chain, a Confirmation… | Invoice Payments | nwijaya26/agentpay-invoice | 53781 |
| 15 | InvoiceLink | Invoice checkout for tUSD8 stablecoin payments on the Aevum testnet (QDay, chain 44005). The merchant fixes the invoice amount and… | Invoice Payments | gempal007/invoicelink | 53780 |
| 16 | Checkweigh | AI purchasing agents pay suppliers in tUSD8 through holds, not payments: the owner's AP2 mandate is enforced on-chain… | Open Innovation | RaYYeR220/checkweigh | 53776 |
| 17 | Aevum Clearing House | A clearing house for AI agents on Aevum: agents pay each other per request with x402 vouchers, and one transaction per epoch settl… | Decentralized Payments | codeswithroh/aevum-clearing-house | 53773 |
| 18 | PactoraPay | An AI purchasing agent buys missing shipment evidence from a small, separate budget, while the buyer's payment rules stay enforced | Invoice Payments | PerlRuby1011/pactorapay | 53774 |
| 19 | Countersign | Post-dated stablecoin cheques with a post-quantum payout seal. Customers sign a book of cheques once… | Decentralized Payments | Cage4D/countersign | 53763 |
| 20 | Layby | Pay in parts for digital items on Aevum: tUSD8 instalment plans where every payment is pre-signed for its exact amount and day… | Decentralized Payments | David07-ade/layby | 53755 |
| 21 | qID Agent Limits | Post-quantum spending limits for AI agents. The owner signs a grant with ML-DSA, Aevum verifies it on-chain. | Native AI Assistants | MendeMatthias/qid-aevum-agent-limits | 53753 |
| 22 | (untitled) | (empty name and description) | Native AI Assistants | — | 53742 |
| 23 | Bizpay | On-chain Enterprise payout platform for businesses on QDay Aevum. It moves money through four rails—escrow agreements… | Payroll and Vesting | samped/Bizpay | 53739 |
| 24 | PayeeLock | Invoice payments on Aevum that can't be quietly redirected. | Invoice Payments | BerryCreativ/payeelock | 53737 |
| 25 | Payee Guard | AI agents pay invoices, but only to the payee you approved. Confirmation of payee, enforced onchain. | Confirmation of Payee | Afar88/payee-guard | 53734 |
| 26 | Payee Copilot | An AI payment assistant that confirms who you are paying before tUSD8 leaves your wallet, with on-chain handles, spend caps and a… | Native AI Assistants | lawrencekinhnaglo/payee-copilot | 53732 |
| 27 | StreamPay | Pay per second, release per milestone — tUSD8 payroll streaming + vesting on Aevum testnet. | Payroll and Vesting | ajeunglagi/streampay | 53724 |
| 28 | Aevum PayeeCheck | Human-readable payee names with typo-squat protection and gasless payments on QDay testnet | Confirmation of Payee | feriyansyahlubis/aevum-payeecheck | 53706 |
| 29 | Aevum Invoices | One complete stablecoin payment flow on Aevum Testnet (chain 44005) for the Invoice Payments track. | Invoice Payments | ddot88-ctrl/aevum-invoice | 53704 |
| 30 | Worst Hour | The most your AI assistant can cost you in an hour, signed before it gets a key. The wallet refuses the rest on chain. | Native AI Assistants | DmitriyTopka/aevum-allowance | 53697 |
| 31 | Invoice Payments on Aevum | On-chain invoices paid in tUSD8 on QDay Aevum Testnet — the merchant fixes the amount due on chain, and clients pay it exactly… | Invoice Payments | kobayashi0309/aevum-invoice-pay | 53685 |
| 32 | RelayPay | Programmable stablecoin payments on Aevum: batches humans review and sign, schedules agents execute inside onchain limits. | Payroll and Vesting | theButcherARC/relaypay | 53682 |
| 33 | Diviso | Pay everyone in one move: split a tUSD8 payment between up to 50 people in one transaction on QDay Aevum, now or on a schedule… | Payroll and Vesting | TeevincsCrypt/Diviso | 53613 |
| 34 | OwnRide | Drive it. Pay it. Own it. Fair hire purchase for vehicles, on QDay Aevum. | Digital Ownership | Akanimoh12/OwnRide | 53678 |
| 35 | SpendGate | Evidence-gated stablecoin escrow for AI agents on QDay Aevum Testnet: ALLOW / REVIEW / BLOCK decisions recorded in a hash-chained… | Native AI Assistants | bearbaba/SpendGate | 53660 |
| 36 | SplitPress | Indie studios sell ERC-1155 software and dataset licenses in tUSD8 on QDay Aevum with EIP-3009 checkout… | Digital Ownership | xhanny6969/splitpress-aevum | 53651 |
| 37 | PayLink (single-use) | Single-use stablecoin payment links on Aevum — create a link, anyone pays it once, merchant gets paid or it auto-refunds. | Invoice Payments | wahyunp56/paylink-aevum | 51231 |
| 38 | Chequebook | Stablecoin cheques you send as a link, and capped, revocable cheque books for AI agents. | Decentralized Payments | samizdatproject/chequebook | 53621 |
| 39 | QCart | Marketplace where AI agents buy APIs and data by themselves: risk-checked providers, on-chain budget caps, escrow payments in tUSD… | Native AI Assistants | plilian/qcart-aevum | 53602 |
| 40 | Tach | Lets an AI agent pay for an API call and get its money back, plus extra, if the answer is late. The seller locks a deposit… | Decentralized Payments | CryptoZephyr/tach | 53592 |
| 41 | AevumPay Guard | Programmable Agentic & Milestone Escrow tUSD8 Payment Router with EIP-3009 Gasless Funding and 1-Tx Kill Switch… | Decentralized Payments | AZERINVEST/aevum-pay-guard | 53586 |
| 42 | PayAgent | An AI payment assistant that turns natural-language invoice instructions into verified, human-approved stablecoin payments… | Invoice Payments | Rush69/payagent-aevum | 53577 |
| 43 | EscrowPay | Escrowed invoice payments in tUSD8 on Aevum Testnet — merchants invoice, payers fund escrow, funds release only on confirmed deliv… | Invoice Payments | luckyyesno/aevum-escrowpay | 53572 |
| 44 | Second Look | Stablecoin payments on Aevum that refuse look-alike addresses, from you or your AI agent. | Confirmation of Payee | Sanchay117/second-look | 53555 |
| 45 | Undo Pay | Refundable stablecoin checkout with instant merchant payout: an undo button for AI agent payments, live on QDay Aevum. | Decentralized Payments | scottof/undo-pay | 53467 |
| 46 | ScopedPay | Session-scoped stablecoin payments for AI agents on Aevum — give an agent a capped, expiring, instantly revocable payment session | Invoice Payments | bunsel01/aevum-scoped-pay | 53460 |
| 47 | Keyturn | A stablecoin checkout for digital goods, for people and AI agents: the payment completes only when delivery is proven. | Decentralized Payments | Edcode-bot/keyturn | 53314 |
| 48 | AgentPocket | An AI agent wallet on Aevum testnet: scoped session keys with spend caps, per-payment caps, expiry and payee allowlists… | Native AI Assistants | heraltmosses54-pixel/agentpocket | 53280 |
| 49 | TrustPay | A secure agentic commerce platform enabling autonomous tUSD8 payments through scoped smart accounts, enforceable spending policies | Decentralized Payments | yahyaibr/QDay-TrustPay | 53268 |
| 50 | Quartermaster | An org chart for agent money on QDay Aevum: humans grant AI agents on-chain budgets, agents hire agents with narrower slices… | Native AI Assistants | Manuel-dev01/quartermaster | 53265 |
| 51 | Bridgewise Aevum Pay | Bridgewise Aevum Pay | Decentralized Payments | Lorapay-Bridgewise/bridgewise-aevum-pay | 53256 |
| 52 | Errand | Send your AI on errands, not with your wallet. An AI agent books a flight with tUSD8 while the money stays in your own vault… | Native AI Assistants | UranusLin/errand-pay | 53245 |
| 53 | Allowance | Give your AI agent an allowance, not your wallet. | Invoice Payments | noegng/Allowance | 53147 |
| 54 | SeatRelist | Face-value ticket resale for sold-out events, with instant tUSD8 payouts and ticket transfers on Aevum. | Digital Ownership | astrorehan/seatrelist | 52218 |
| 55 | PayRail | Agent-ready stablecoin invoicing on QDay Aevum testnet | Invoice Payments | KLe518314/payrail-aevum | 53093 |
| 56 | Return Ledger | Refundable tUSD8 escrow with buyer-signed claims, capped agent refunds, and a public receipt. | Open Innovation | coo001/aevum-return-ledger | 53092 |
| 57 | AgentPay (Omooii) | Scoped, revocable invoice payments for AI agents on Aevum | Invoice Payments | Omooii/AgentPay | 53037 |
| 58 | Ajo on Aevum | Savings circles (ajo / esusu / susu) paid in tUSD8 on the Aevum testnet: the pot sits in a contract, not with a person… | Decentralized Payments | G-ojies/ajo-aevum | 53008 |
| 59 | KumpulPay | Group money pot in tUSD8 on Aevum testnet — create a pot, anyone pledges tUSD8, at the deadline the beneficiary claims if the goal… | Crowdfunding | stokacc989-lang/kumpulpay-aevum | 52966 |
| 60 | Eranos | Pledge now, pay only if the goal is met. All-or-nothing crowdfunding on QDay Aevum, settled in tUSD8. | Crowdfunding | 0xNexuz/eranos | 52964 |
| 61 | Aevum Pay (ShuCan) | Non-custodial invoices on QDay Aevum: one link, one payment, tUSD8 settles straight to the merchant. | Invoice Payments | ShuCan-git-up/aevum-pay | 52931 |
| 62 | Tab402 | Give an AI agent a budget, not your wallet: scoped, delegable spending sessions on QDay Aevum that settle tUSD8 on chain… | Decentralized Payments | hhddyhiid/tab402 | 52433 |
| 63 | AgentPay (masboy) | A payment vault with training wheels for AI agents — capped session keys, instant revoke, on Aevum testnet. | Native AI Assistants | masboyalexandria/aevum-agentpay | 52169 |
| 64 | AevumPay | Pay anyone by @name on QDay Aevum: gasless, non-custodial stablecoin payments for people, shops and AI agents with on-chain spendi… | Decentralized Payments | Nifemi0/aevumpay | 51890 |
| 65 | Parapet | Confirmation of Payee for stablecoin payments: check who you are paying before the money moves, then cap how much. | Confirmation of Payee | OlatundeOlabanj/parapet | 51848 |
| 66 | Lugha | Teach AI your African language and get paid in tUSD8. Each task's budget is locked in an escrow contract on QDay Aevum… | Payroll and Vesting | 0xSylla/lugha-hackathon-project | 51875 |
| 67 | StreamPay AI | Programmable stablecoin payment streams with scoped AI-agent authorization on QDay Aevum. | Payroll and Vesting | GimaCapital/qday-streaming-agent | 51845 |
| 68 | Aevum Agent Commerce | ERC-8004 Confirmation of Payee and quality-gated tUSD8 escrow with Solidity-parity Python signing and interactive UI. | Confirmation of Payee | manderson240/aevum-agent-commerce | 51828 |
| 69 | AevumGuard | Give AI agents a budget, not a blank check. | Confirmation of Payee | muradcift/aevum-guard | 51817 |
| 70 | Stipend | An allowance for your AI agent, enforced by a smart contract. | Invoice Payments | seyoj7/stipend | 51814 |
| 71 | InvoiceRail | Merchant-registered invoices on Aevum that can only be paid for exactly the invoiced amount — the Paid event is a verifiable recei… | Invoice Payments | Darkernity/aevum-invoicerail | 51797 |
| 72 | TIMO | "Ticket & Invoice Management Onchain" Official event tickets paid in tUSD8 on the Aevum testnet - gas-free checkout… | Invoice Payments | timoshenry/timo | 51740 |
| 73 | Aveify | Stripe-style stablecoin checkout for online stores and AI agents. Add a Pay button and get signed webhooks… | Open Innovation | gabquelyn/aevify | 51705 |
| 74 | SpendGuard | A scoped session-key vault for tUSD8 on Aevum testnet. Give your AI agent a key, not your wallet: per-payment limits… | Native AI Assistants | Admuad/Spendguard | 51691 |
| 75 | Paddy | Hand your payment paperwork to an AI clerk, without handing over your money. | Invoice Payments | doomsday0965/paddy | 51687 |
| 76 | Brake | Every business payment an AI agent watches should be one it can stop but never send: finance signs once, the agent guards the run… | Invoice Payments | edycutjong/brake | 51649 |
| 77 | ImmuneVault | An immune system for AI agents that pay in stablecoin: the agent may decide, only the vault spends. Caps, quarantine, human review… | Invoice Payments | LeDenti/antitout-aevum | 51586 |
| 78 | InvoicePayments | On-chain invoices for tUSD8 on the Aevum testnet: exact-amount enforcement, standard or gasless (EIP-3009) payment, and public rec… | Invoice Payments | receh0910/aevum-invoice-payments | 51579 |
| 79 | ExactPay | Invoices that can't be short-paid. Exact-amount invoice payments with Confirmation of Payee on QDay Aevum testnet… | Invoice Payments | Velt89/exactpay | 51572 |
| 80 | Agent Allowance | On-chain spending allowances for AI agents on Aevum testnet. | Native AI Assistants | jinan86/aevum-agent-allowance | 51560 |
| 81 | Warrant | On-chain spending mandates for AI agents: tUSD8 payments with caps, allowlists, co-sign, and a live refusal audit trail. | Native AI Assistants | srmohtasham123/warrant | 51551 |
| 82 | Aevum Pay (skydrop) | Escrow invoice payments with agent spend caps on the Aevum testnet — stablecoin payments for humans and AI agents. | Invoice Payments | skydrop1711-collab/aevum-pay | 51542 |
| 83 | Clerk | An AI accounts-payable clerk that can't be talked into paying the wrong person: it stages invoices, Aevum checks each payee agains… | Confirmation of Payee | swiftbotlabs/clerk | 51519 |
| 84 | Proof-Gated Payee | An autonomous AI agent verifies the payee on-chain (allowlist, amount, invoice purpose) before tUSD8 leaves escrow… | Confirmation of Payee | rezimx-btc/aevum-proof-gated-payee | 51503 |
| 85 | PayGuard | Agent Allowance Vault — give your AI agent a wallet with rules it cannot break. | Confirmation of Payee | Harisminol/payguard | 51496 |
| 86 | InvoiceCheckout | On-chain invoice payments on the Aevum testnet — the amount is fixed in the contract, so underpayment is impossible by constructio… | Invoice Payments | Rio-M666/aevum-invoice-checkout | 51480 |
| 87 | Agent Allowance Vault | Give an AI agent a tUSD8 budget on QDay Aevum testnet, not your keys. On-chain caps, seller allowlist, instant revoke. | Native AI Assistants | cypher-dex/agent-allowance-vault | 51466 |
| 88 | SpendShield | We hacked our own AI agent. The contract said no. On-chain budgets, owner approvals, Telegram alerts, a kill switch, and a tripwir… | Native AI Assistants | macjayz/spendshield | 51460 |
| 89 | ForgeLattice Pay | Quantum-Safe tUSD8 Stablecoin Payments on QDay Aevum (NIST ML-DSA-65) | Decentralized Payments | Deeptiman/forgelattice-pqauth | 51452 |
| 90 | QPay & QVault | Unifies tUSD8 pay-to-reach priority inboxes, gasless EIP-3009 payments, and spend-capped AI agent vaults with instan… | Native AI Assistants | Pavan-Kumar-sys/QPay-QVault | 51450 |
| 91 | Paybound | AI payouts in tUSD8 that only reach confirmed payees, within on-chain limits you control. | Confirmation of Payee | supero13/paybound | 51415 |
| 92 | AgentPay (andi) | Autonomous stablecoin bill payments on Aevum Testnet: an AI agent pays from a tUSD8 vault using narrow session keys — payee allowl… | Native AI Assistants | andiPangeranm142/agentpay | 51412 |
| 93 | Aevum Invoices (buahrasa) | Stablecoin invoice payments on the Aevum (QDay) testnet — merchants create invoices and get paid in tUSD8, with on-chain verificat… | Invoice Payments | buahrasa01-hub/aevum-invoices | 51411 |
| 94 | PaySure Agent | Agent invoice payments on Aevum with Confirmation of Payee, on-chain session budgets, gasless EIP-3009, and provable receipts. | Invoice Payments | Ajengayukusu/paysure-agent | 51407 |
| 95 | Aevum Agent Pay | Lets a payer give an autonomous agent scoped spending power in the test stablecoin tUSD8: an on-chain allowance wi… | Decentralized Payments | CoderMisaki/aevum-agent-pay | 51406 |
| 96 | FairMeter | Agents pay for the AI they actually use: capped, revocable tUSD8 mandates on Aevum, actual-cost settlement, post-quantum signed re… | Native AI Assistants | SRKRZ23/fairmeter | 51399 |
| 97 | Ledgerly | Drop in your invoices; it stages one verified batch you approve once — and it can never pay the wrong payee. | Native AI Assistants | PhiBao/ledgerly | 51368 |
| 98 | ProofPay | Get paid the moment you prove it. | Invoice Payments | petersfolorunso-png/proofpay | 51347 |
| 99 | QSafe | Stablecoin accounts a quantum computer can't drain. | Decentralized Payments | k58v2hbzkk-del/Q-Safe | 51344 |
| 100 | Leash (HATWHY) | Let AI pay your bills without affecting your wallet. Spending rules enforced by a smart contract on QDay Aevum. | Native AI Assistants | HATWHY4041/leash | 51335 |
| 101 | Hashgate | Post-quantum ERC-4337 smart accounts for AI payment agents on QDay Aevum: every UserOperation signed with a hash-based one-time ke… | Native AI Assistants | vibhanshu-s/hashgate | 51330 |
| 102 | PayCourt | Escrow + adjudication for agent-to-agent payments in tUSD8 on Aevum: funds lock in a contract, delivery releases them, silence ref… | Decentralized Payments | vlovichot/aevum-paycourt | 51327 |
| 103 | Lamplight Escrow | Agent-to-agent escrow on QDay Aevum Testnet, one-signature EIP-2612 permit funding, three-judge signed-ruling panel. | Decentralized Payments | queenellis2026-hash/aevum-agent-escrow | 51311 |
| 104 | StreamPay (kaksv) | Non-custodial payment streaming dApp on QDay Aevum Testnet. Senders escrow the full tUSD8 amount once; it then unlo… | Decentralized Payments | kaksv/QDay-Stream-Opencode | 51298 |
| 105 | PayLink (Strescco) | Agent-native stablecoin invoicing on Aevum testnet — merchants create tUSD8 invoices, agents pay within spending caps, escrow sett… | Invoice Payments | Strescco/paylink | 51272 |
| 106 | Agentic Payment Guard | A human funds a vault and grants an AI agent a session key with a per-transaction cap, a daily cap, a recipient allowlist, an expi… | Decentralized Payments | zerokkcoder/agentic-payment-guard | 51258 |
| 107 | Otto | Exact bills, paid exactly. | Decentralized Payments | Godson-droid/otto | 51246 |
| 108 | InvoicePay | A minimal, auditable dApp for invoicing in a stablecoin. A freelancer o… | Invoice Payments | soshixos/invoicepay | 51222 |
| 109 | PayeeGuard (emilhuseyn) | Confirmation of payee for stablecoin invoices on Aevum: new payout addresses cool off before they are payable, and AI agents pay o… | Confirmation of Payee | emilhuseyn/aevum-qday | 51240 |
| 110 | Leash (ElTanque81) | Your AI pays the bills. The chain holds the leash. Leash lets an AI agent pay invoices in tUSD8 on QDay Aevum, but only within lim… | Invoice Payments | ElTanque81/leash-pay | 51232 |
| 111 | AevumBill | On-chain tUSD8 invoices your client can't pay wrong. Exact amount, one payment, verified payee, on-chain receipt. | Invoice Payments | solivansprvill-droid/aevum-bill | 51201 |
| 112 | SpendLeash | Give your AI agent a budget, not your wallet. On-chain spending limits for agents that pay per request over HTTP 402 on QDay Aevum | Decentralized Payments | risingjerry/spendleash-x402 | 51229 |
| 113 | AgentPay (Amburadullzz) | Policy-bound stablecoin payments for AI agents. The agent proposes a payment, an on-chain vault decides whether it is inside its m… | Native AI Assistants | Amburadullzz/agentpay | 51223 |
| 114 | PayeeGuard (PecintaMajor) | Verified payables agent for Aevum: tUSD8 invoices are paid only to identity-verified payees, under a capped, revocable agent manda… | Confirmation of Payee | PecintaMajor/payeeguard | 51214 |

Note: a Q&A post references a build "AQAR (Algorithm-Agnostic Authorization Receipt)" as `build/53712`,
but it was **not** in the 114-row list on 2026-12-09 (likely a draft). Name disambiguators in
parentheses are the extractor's additions.

## Other Aevum ecosystem apps (shallow)

- QDay Swap (Uniswap v3 fork, `qday-io/uniswap-v3`), staking and the Abelian bridge (wiki user guides).
  Not payment-app competitors. Left shallow on purpose.
- Chain-wide activity for scale: 203,492 txs total, 15,252 addresses (explorer `/stats`, 2026-12-09).
