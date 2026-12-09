# Third-party notices

TwoWeeks is MIT licensed (see [LICENSE](LICENSE)).

## Based on Aevum Starter Kit (MIT, PQA Labs)

This repository is forked from [qday-io/aevum-starter-kit](https://github.com/qday-io/aevum-starter-kit)
at commit `e87bcff10fbaffcc920df658b2fdf79b4586b277` (MIT, © 2026 PQA Labs). Kept from the kit:
`packages/aevum` (chain config, ABIs, EIP-3009 helpers, chunked log reader), `tools/check-shanghai.mjs`,
`contracts/src/mocks/MockUSD8.sol`, `contracts/test/Signing.sol`, and the web app's wallet and network plumbing.

## Solidity libraries (installed by pnpm into `contracts/node_modules`, not copied)

| Project | Version | License | Source |
|---|---|---|---|
| forge-std | commit 3b20d60d14b343ee4f908cb8079495c07f5e8981 | MIT or Apache-2.0 | https://github.com/foundry-rs/forge-std |
| OpenZeppelin Contracts | 5.1.0 | MIT | https://github.com/OpenZeppelin/openzeppelin-contracts |

JavaScript dependencies carry their own licenses; run `pnpm licenses list` in the repo root to list them.

## Design system

The web app's visual system (`web/public/assets/`: `system.css`, `system.js`, motion files, icons and
photographs the pages use) comes from [design-taste-frontend / taste-skill](https://github.com/Leonxlnx/taste-skill) (MIT).
Only these generated runtime files are in this repo; the skill itself is not.
