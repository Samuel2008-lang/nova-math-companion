#!/usr/bin/env bash
set -euo pipefail

# NDD is included only in the development previews (ChatGPT and Claude branches).
# Cloudflare Pages sets CF_PAGES_BRANCH for each deployment.
case "${CF_PAGES_BRANCH:-}" in
  chatgpt-development|claude-development) npm run build:dev ;;
  *) npm run build ;;
esac
