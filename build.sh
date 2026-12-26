#!/usr/bin/env bash
set -euo pipefail

# NDD is included only in the ChatGPT development preview.
# Cloudflare Pages sets CF_PAGES_BRANCH for each deployment.
if [ "${CF_PAGES_BRANCH:-}" = "chatgpt-development" ]; then
  npm run build:dev
else
  npm run build
fi
