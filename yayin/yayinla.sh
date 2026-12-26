#!/usr/bin/env bash
# docs/index.html dosyasını Cloudflare Worker olarak yükler ve alan adını bağlar.
# CLOUDFLARE_API_TOKEN gerekir ("Edit Cloudflare Workers" şablonu yeterli). Anahtarı dosyaya yazma.
set -euo pipefail
cd "$(dirname "$0")/.."
AD=treadquake ALAN=treadquake.enesodev.com BOLGE=enesodev.com API=https://api.cloudflare.com/client/v4
cf() { curl -sS --fail-with-body -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN:?gerekli}" "$@"; }
oku() { python3 -c "import json,sys;d=json.load(sys.stdin)['result'];print(d[0]$1 if d else '')"; }
Z=$(cf "$API/zones?name=$BOLGE")
ZID=$(oku "['id']" <<<"$Z"); HID=$(oku "['account']['id']" <<<"$Z")
[ -n "$ZID" ] || { echo "$BOLGE bu Cloudflare hesabında bulunamadı"; exit 1; }
[ "${1:-}" = kontrol ] && { cf "$API/zones/$ZID/dns_records?name=$ALAN" || true; echo; cf "$API/accounts/$HID/workers/scripts"; exit; }
cf -X PUT "$API/accounts/$HID/workers/scripts/$AD" \
  -F 'metadata={"main_module":"worker.mjs","compatibility_date":"2026-12-01"};type=application/json' \
  -F 'worker.mjs=@yayin/worker.mjs;type=application/javascript+module' \
  -F 'index.html=@docs/index.html;type=text/plain' >/dev/null
cf -X PUT "$API/accounts/$HID/workers/domains" -H 'content-type: application/json' \
  -d "{\"environment\":\"production\",\"hostname\":\"$ALAN\",\"service\":\"$AD\",\"zone_id\":\"$ZID\"}" >/dev/null
echo "Hazır: https://$ALAN"
