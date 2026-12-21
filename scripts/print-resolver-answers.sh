#!/usr/bin/env bash
# Prints what this machine's resolver answers for each host named on the command line, then the resolver
# configuration it answered from. Read-only. It exits 0 whatever the resolver says (a host with no answer is
# printed as "no answer", with getent's own exit code), so it cannot fail a job under `bash -e` or under
# `bash -eo pipefail`.
#
# Called by two steps of the "Browser runtime tests (Playwright)" job in .github/workflows/smoke-and-verify.yml,
# one before and one after the browser tests: F10 has failed with "Permission was denied for this request to
# access the `loopback` address space" on the request to api.github.com while raw.githubusercontent.com, fetched
# by the same page in the same load, was not blocked. Part 17 of
# docs/CC-CMD-2026-12-03-layer1-layer3-masked-reds.md armed this read, part 18 has the census.
#
# usage: bash scripts/print-resolver-answers.sh HOST [HOST ...]

if [ "$#" -eq 0 ]; then
  echo "usage: print-resolver-answers.sh HOST [HOST ...]"
  exit 0
fi

for h in "$@"; do
  if R=$(getent ahosts "$h"); then
    echo "$h ->$(echo "$R" | awk '!seen[$1]++ {printf " %s", $1}')"
  else
    echo "$h -> no answer (getent exit $?)"
  fi
done

echo "/etc/hosts lines naming github or workers.dev: $(grep -c -i -E 'github|workers\.dev' /etc/hosts)"
grep -E '^(nameserver|search|options)' /etc/resolv.conf || echo "/etc/resolv.conf: no nameserver, search or options line"

if command -v resolvectl >/dev/null; then
  Q=$(resolvectl query "$1" 2>&1) || echo "resolvectl query $1: exit $?"
  echo "$Q" | head -8
else
  echo "resolvectl: not installed"
fi

exit 0
