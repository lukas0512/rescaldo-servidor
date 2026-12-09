#!/bin/bash
# Gera cópias leves (texturas até 512px) para celular em site/m/. O Caddy entrega
# essas cópias quando o navegador é de celular. Usa cache em extra/cache-m.
set -e
cd "$(dirname "$0")/.."
C=extra/cache-m; GT=extra/node_modules/.bin/gltf-transform
find site/art site/models site/textures -type f \( -name '*.jpg' -o -name '*.png' -o -name '*.glb' -o -name '*.hdr' \) | while read -r f; do
  rel=${f#site/}; out="$C/$rel"
  if [ ! -f "$out" ] || [ "$f" -nt "$out" ]; then
    mkdir -p "$(dirname "$out")"
    case "$f" in
      *.glb) "$GT" resize "$f" "$out" --width 512 --height 512 >/dev/null 2>&1 || cp "$f" "$out" ;;
      *.hdr) node extra/hdr-metade.mjs "$f" "$out" 2>/dev/null || cp "$f" "$out" ;;
      *) node extra/reduzir.mjs "$f" "$out" 2>/dev/null || cp "$f" "$out" ;;
    esac
  fi
done
rm -rf site/m && mkdir -p site/m && rsync -a "$C/" site/m/
