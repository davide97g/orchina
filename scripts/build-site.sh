#!/usr/bin/env bash
# Builds the landing page into site-dist/: the static page, the live example (Orchina's own view
# bundled with sample data) and the images both use.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf site-dist
mkdir -p site-dist/js site-dist/img
bun build site/demo.ts --outdir site-dist/js --target browser --format esm --minify >/dev/null
cp site/index.html site/demo.html site-dist/
cp -R assets site-dist/assets
cp docs/card.jpg site-dist/img/card.jpg
cp docs/dashboard.jpg site-dist/img/og.jpg
echo "site-dist: $(du -sh site-dist | cut -f1)"
