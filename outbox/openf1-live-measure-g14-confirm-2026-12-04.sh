#!/usr/bin/env bash
# Independent of the harness (plain git only): why does `git add -u` break the realistic case (a NEW sample file) but not S2 of the workflow proof (a file whose name already exists in the base)?
set -e
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null GIT_CONFIG_NOSYSTEM=1
T=$(mktemp -d); cd "$T"
git init -q --bare -b main remote.git
git clone -q remote.git seed
( cd seed && mkdir outbox && echo base > outbox/openf1-live-sample-D1.json && git add -A && git -c user.name=x -c user.email=x@x commit -qm base && git push -q origin HEAD:main )
git clone -q --depth 1 -b main "file://$T/remote.git" runner
cd runner
echo '{"run":"runner"}' > outbox/openf1-live-sample-D1.json   # S2: the name the base already has
echo '{"run":"runner"}' > outbox/openf1-live-sample-D2.json   # S3 / the real workflow: a name the base does not have
for n in D1 D2; do
  if git ls-files --error-unmatch "outbox/openf1-live-sample-$n.json" >/dev/null 2>&1; then echo "$n: tracked in the base"; else echo "$n: untracked (a new file)"; fi
done
git add -u -- outbox;     echo "staged by 'git add -u -- outbox':      $(git diff --cached --name-only | tr '\n' ' ')"
git reset -q
git add --all -- outbox;  echo "staged by 'git add --all -- outbox':   $(git diff --cached --name-only | tr '\n' ' ')"
