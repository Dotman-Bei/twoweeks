#!/bin/bash
# Runs inside the dedicated recording terminal (mintty, title "twoweeks-fork-run"). Neutral prompt, ops clone cwd, cleared screen.
export PATH="/usr/bin:$(cygpath "$USERPROFILE")/.foundry/bin:$PATH"  # /usr/bin first: Windows PATH otherwise resolves "bash" to WSL
PS1='$ '
cd /c/dev/twoweeks-ops || exit 1
clear
sleep 4
printf '$ bash scripts/e2e-fork.sh\n'
bash scripts/e2e-fork.sh
printf '$ '
sleep 8
