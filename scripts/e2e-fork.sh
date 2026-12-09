#!/usr/bin/env bash
# The T7 gate: a fresh Aevum fork, tUSD8 minted to the dev accounts, a fresh deploy, the scripted run.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RPC=http://127.0.0.1:8555
TUSD8=0x456569838f1d43009A91ebA4263147Afd7233483
MASTER_MINTER=0x4d4b7031D35B74215bebe33F6AF6e682Ea99d0b1
OWNER=0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266   # anvil 0
AGENT=0x70997970C51812dc3A010C7d01b50e0d17dc79C8   # anvil 1
LP=0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC      # anvil 2

anvil --fork-url https://rpc-test.qday.info --hardfork shanghai --chain-id 440050 --port 8555 --silent &
ANVIL_PID=$!
cleanup() { kill "$ANVIL_PID" 2>/dev/null || true; }
trap cleanup EXIT

for _ in $(seq 1 60); do
  if cast chain-id --rpc-url "$RPC" >/dev/null 2>&1; then break; fi
  sleep 1
done
[ "$(cast chain-id --rpc-url "$RPC")" = "440050" ] || { echo "fork did not start"; exit 1; }

cast rpc --rpc-url "$RPC" anvil_impersonateAccount "$MASTER_MINTER" >/dev/null
cast rpc --rpc-url "$RPC" anvil_setBalance "$MASTER_MINTER" 0x8AC7230489E80000 >/dev/null
cast send --rpc-url "$RPC" --unlocked --from "$MASTER_MINTER" --legacy "$TUSD8" "configureMinter(address,uint256)" "$MASTER_MINTER" 100000000 >/dev/null
cast send --rpc-url "$RPC" --unlocked --from "$MASTER_MINTER" --legacy "$TUSD8" "mint(address,uint256)" "$OWNER" 5000000 >/dev/null
cast send --rpc-url "$RPC" --unlocked --from "$MASTER_MINTER" --legacy "$TUSD8" "mint(address,uint256)" "$LP" 1000000 >/dev/null

cd "$ROOT/contracts"
OWNER="$OWNER" AGENT="$AGENT" LP="$LP" forge script script/Deploy.s.sol \
  --rpc-url "$RPC" --broadcast --unlocked --sender "$OWNER" --legacy

cd "$ROOT"
RPC_URL="$RPC" CHAIN_ID=440050 pnpm --filter agent e2e
cleanup
trap - EXIT
echo "E2E PASS"
