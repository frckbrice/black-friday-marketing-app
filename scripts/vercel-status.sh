#!/usr/bin/env bash

set -Eeuo pipefail
IFS=$'\n\t'

: "${VERCEL_ORG_ID:=}"
: "${VERCEL_TOKEN:=}"
SCOPE_OPT=${VERCEL_ORG_ID:+--scope "$VERCEL_ORG_ID"}
TOKEN_OPT=${VERCEL_TOKEN:+--token "$VERCEL_TOKEN"}

command -v vercel >/dev/null || { echo "vercel CLI not found" >&2; exit 127; }
vercel whoami $TOKEN_OPT >/dev/null 2>&1 || { echo "Not authenticated to Vercel" >&2; exit 1; }

echo "Recent Deployments:"
vercel ls $SCOPE_OPT $TOKEN_OPT

echo ""
echo "Project Information:"
echo "Environment Variables (public only):"
vercel env ls $SCOPE_OPT $TOKEN_OPT 2>/dev/null | awk 'NR==1 || $1 ~ /^NEXT_PUBLIC_/'

echo ""
echo "Build Status:"
if command -v jq >/dev/null; then
  latest_url=$(vercel ls $SCOPE_OPT $TOKEN_OPT --json | jq -r '.[0].url // empty')
  [[ -n "$latest_url" ]] && echo "Latest URL: https://$latest_url"
else
  vercel project ls $SCOPE_OPT $TOKEN_OPT | grep lottery-app | awk '{print "Latest URL: " $2}'
fi
