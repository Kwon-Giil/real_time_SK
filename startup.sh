#!/bin/sh
# Preview contract: static real_time_SK on 0.0.0.0:8080
if curl -sf -o /dev/null --max-time 1 http://127.0.0.1:8080/; then
  exit 0
fi
cd /workspace/real_time_SK || exit 1
python3 -m http.server 8080 --bind 0.0.0.0 > /tmp/realtime-sk-http.log 2>&1 &
