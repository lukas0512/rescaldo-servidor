#!/bin/bash
# Coloca o diagnóstico remoto na cópia montada (site/). Roda depois de copiar o dist/.
set -e
cd "$(dirname "$0")/.."
cp extra/diag.js site/diag.js
grep -q 'src="/diag.js"' site/index.html || perl -0pi -e 's#<head>#<head><script src="/diag.js"></script>#' site/index.html
"$(dirname "$0")/mobile.sh"
