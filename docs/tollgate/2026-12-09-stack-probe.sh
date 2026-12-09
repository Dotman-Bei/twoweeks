#!/usr/bin/env bash
# Stack-requirements probe (tollgate §3). Run from Git Bash in the repo root:
#   bash docs/tollgate/2026-12-09-stack-probe.sh            # quick rows S1-S7, S9-S12
#   bash docs/tollgate/2026-12-09-stack-probe.sh --full     # also S8: forge + pnpm + next build in a spaced path
# Prints one "S<n> PASS|FAIL <detail>" line per row. Writes nothing outside "<repo>/.stack probe" (removed at the end).
set -u
ROOT="$(git rev-parse --show-toplevel)"
row() { printf '%s %s %s\n' "$1" "$2" "$3"; }
ok() { if "$@" >/dev/null 2>&1; then echo PASS; else echo FAIL; fi; }

row S1 "$( [ -n "${BASH_VERSION:-}" ] && echo PASS || echo FAIL)" "bash ${BASH_VERSION:-missing}"
NODE_V="$(node -v 2>/dev/null)"; row S2 "$( [[ "$NODE_V" =~ ^v(2[2-9]|[3-9][0-9])\. ]] && echo PASS || echo FAIL)" "node ${NODE_V:-missing} (need >=22)"
PNPM_V="$(pnpm -v 2>/dev/null)"; row S3 "$( [[ "$PNPM_V" =~ ^10\. ]] && echo PASS || echo FAIL)" "pnpm ${PNPM_V:-missing} (need 10.x; packageManager pnpm@10.8.1)"
FV="$(forge --version 2>/dev/null | head -n1)"; row S4 "$(ok forge --version)$( cast --version >/dev/null 2>&1 && anvil --version >/dev/null 2>&1 || echo '-FAIL')" "${FV:-forge missing}"

# S5: anvil with the Shanghai hardfork answers JSON-RPC
anvil --hardfork shanghai --port 8599 --silent >/dev/null 2>&1 &
APID=$!
S5=FAIL
for _ in $(seq 1 20); do
  if [ "$(cast chain-id --rpc-url http://127.0.0.1:8599 2>/dev/null)" = "31337" ]; then S5=PASS; break; fi
  sleep 1
done
kill "$APID" >/dev/null 2>&1
row S5 "$S5" "anvil --hardfork shanghai on :8599"

AEVUM="$(cast chain-id --rpc-url https://rpc-test.qday.info 2>/dev/null)"
row S6 "$( [ "$AEVUM" = "44005" ] && echo PASS || echo FAIL)" "Aevum RPC chain id ${AEVUM:-unreachable} (need 44005)"
row S7 PASS "make $(command -v make >/dev/null 2>&1 && echo present || echo absent) (no plan uses make)"

CHROME=""
for c in "/c/Program Files/Google/Chrome/Application/chrome.exe" "/c/Program Files (x86)/Google/Chrome/Application/chrome.exe" "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" "/c/Program Files/Microsoft/Edge/Application/msedge.exe"; do
  [ -f "$c" ] && CHROME="$c" && break
done
row S9 "$( [ -n "$CHROME" ] && echo PASS || echo FAIL)" "browser for gate.mjs: ${CHROME:-none found}"
SK="$HOME/.claude/skills/design-taste-frontend"
row S10 "$( [ -f "$SK/SKILL.md" ] && [ -f "$SK/scripts/gate.mjs" ] && echo PASS || echo FAIL)" "design-taste-frontend at $SK"
PSV="$(powershell -NoProfile -Command '$PSVersionTable.PSVersion.ToString()' 2>/dev/null | tr -d '\r')"
row S11 "$( [ -n "$PSV" ] && echo PASS || echo FAIL)" "Windows PowerShell ${PSV:-missing} (README gate)"
row S12 "$(ok git ls-remote --exit-code https://github.com/qday-io/aevum-starter-kit HEAD)" "github.com reachable (kit clone, forge-std tarball)"

if [ "${1:-}" = "--full" ]; then
  P="$ROOT/.stack probe"
  rm -rf "$P"; mkdir -p "$P/foundry/src" "$P/next/app"
  printf '[profile.default]\nsrc = "src"\nout = "out"\nsolc_version = "0.8.24"\nevm_version = "shanghai"\n' > "$P/foundry/foundry.toml"
  printf '// SPDX-License-Identifier: MIT\npragma solidity 0.8.24;\ncontract Probe { uint256 public x = 1; }\n' > "$P/foundry/src/Probe.sol"
  F=FAIL; (cd "$P/foundry" && forge build >/dev/null 2>&1) && [ -d "$P/foundry/out/Probe.sol" ] && F=PASS
  printf '{"name":"probe","private":true,"type":"module","dependencies":{"next":"16.4.3","react":"19.2.0","react-dom":"19.2.0"}}\n' > "$P/next/package.json"
  printf 'import type { NextConfig } from "next";\nconst c: NextConfig = { output: "export" };\nexport default c;\n' > "$P/next/next.config.ts"
  printf 'export default function L({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }\n' > "$P/next/app/layout.tsx"
  printf 'export default function P() { return <p>probe</p>; }\n' > "$P/next/app/page.tsx"
  N=FAIL; (cd "$P/next" && pnpm install --ignore-workspace >/dev/null 2>&1 && pnpm exec next build >/dev/null 2>&1) && [ -f "$P/next/out/index.html" ] && N=PASS
  rm -rf "$P"
  R=PASS; [ "$F" = PASS ] && [ "$N" = PASS ] || R=FAIL
  row S8 "$R" "spaced path ($ROOT): forge build $F, pnpm install + next build $N"
fi
