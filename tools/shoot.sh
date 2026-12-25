#!/bin/bash
# tools/shoot.sh — renders each ?shot= pose of ASHEN VALE in headless Chrome at 1280x720 and writes JPEGs
# (quality 80, so each stays under the 256 KiB cap) into screenshots/. Also renders the real opening frame
# (?shot=start) to /tmp/ashen-start-check.jpg for a look. Usage: tools/shoot.sh [port]   (needs node + Google Chrome)
# The cover is the big map; the others are the Coast Road at dusk, the ridge road at night and the Windmill.
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${1:-8093}"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP="$(mktemp -d /tmp/ashen-shots.XXXXXX)"
node serve.ts "$PORT" >"$TMP/server.log" 2>&1 &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null || true; rm -rf "$TMP"' EXIT
sleep 1

shoot() {
  local pose="$1" name="$2"
  echo "== $pose -> $name"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1280,720 \
    --virtual-time-budget=6000 --run-all-compositor-stages-before-draw \
    --enable-logging=stderr --v=0 \
    --screenshot="$TMP/$pose.png" "http://localhost:$PORT/?shot=$pose" 2>"$TMP/$pose.log" || true
  grep -iE "uncaught|TypeError|ReferenceError|SyntaxError|CONSOLE" "$TMP/$pose.log" | head -5 || true
  sips -s format jpeg -s formatOptions 80 "$TMP/$pose.png" --out "$TMP/$pose.jpg" >/dev/null
  cp "$TMP/$pose.jpg" "$name"
  ls -l "$name" | awk '{print "   bytes:", $5}'
  sips -g pixelWidth -g pixelHeight "$name" | tail -2 | awk '{print "   ", $1, $2}'
  bytes=$(stat -f %z "$name")
  if [ "$bytes" -gt 262144 ]; then echo "   OVER 256 KiB: $name"; exit 1; fi
}

shoot map screenshots/1-cover-map-route.jpg
shoot vehicle screenshots/2-vehicle-coast.jpg
shoot night screenshots/3-night-headlights.jpg
shoot quest screenshots/4-quest-complete.jpg
shoot start /tmp/ashen-start-check.jpg
