#!/bin/bash
# Measures total page weight (all assets referenced by index.html)
# Outputs: page_weight : <value> KB

set -euo pipefail
cd "$(dirname "$0")/.."

total=0
while IFS= read -r f; do
  if [ -f "$f" ]; then
    size=$(wc -c < "$f")
    total=$((total + size))
  fi
done <<'FILES'
index.html
css/normalize.css
css/styles.css
js/script.js
fonts/GT-Pressura-Mono-Regular.woff2
images/bench.webm
images/bench.mp4
images/desk.jpg
images/library.jpg
images/dresser.jpg
FILES

kb=$(echo "scale=1; $total / 1024" | bc)
echo "page_weight : $kb KB"
