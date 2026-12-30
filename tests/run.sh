#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p build
pids=()
for t in audio range e2e flow scopes edge practice review piano haptics theme training cues landscape; do
 node "$t.cjs" >"build/$t.log" 2>&1 &
 pids+=($!)
done
failed=0
for pid in "${pids[@]}"; do
 wait "$pid" || failed=1
done
cat build/*.log
test "$failed" -eq 0
