#!/bin/sh
# AI-vs-AI summary for each battle: final losses against history and who held the objectives
for b in "$@"; do
  echo "== $b"; node "$(dirname "$0")/simtest.js" "$b" 2>&1 | grep -E '"lost"|"winner"|lossA|lossB|why|broken|steps' | tr -s ' ' | tr '\n' ' '; echo
done
