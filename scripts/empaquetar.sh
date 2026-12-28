#!/bin/bash
# Empaqueta la web en un solo HTML (bundle.html) con Parcel y html-inline. Lo usa construir.sh, aquí y en GitHub.
set -e
[ -f package.json ] && [ -f index.html ] || { echo "Ejecútalo desde la raíz del proyecto"; exit 1; }
rm -rf dist bundle.html
pnpm exec parcel build index.html --dist-dir dist --no-source-maps
pnpm exec html-inline dist/index.html > bundle.html
echo "bundle.html: $(du -h bundle.html | cut -f1)"
