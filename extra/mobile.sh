#!/bin/bash
# Cópias leves para celular em site/m/. O Caddy entrega os céus .hdr leves no celular.
# Se o build do jogo já trouxe site/m (cópias da Engenharia), só acrescenta os céus
# .hdr que faltam, sem tocar no resto. Senão, gera tudo (texturas até 512px).
# Usa cache em extra/cache-m.
set -e
cd "$(dirname "$0")/.."
C=extra/cache-m; GT=extra/node_modules/.bin/gltf-transform
if [ -d site/m ]; then
  TIPOS=(-name '*.hdr'); MODO=acrescentar
else
  TIPOS=(-name '*.jpg' -o -name '*.png' -o -name '*.glb' -o -name '*.hdr'); MODO=tudo
fi
find site/art site/models site/textures -type f \( "${TIPOS[@]}" \) | while read -r f; do
  rel=${f#site/}; out="$C/$rel"
  if [ ! -f "$out" ] || [ "$f" -nt "$out" ]; then
    mkdir -p "$(dirname "$out")"
    case "$f" in
      *.glb) "$GT" resize "$f" "$out" --width 512 --height 512 >/dev/null 2>&1 || cp "$f" "$out" ;;
      *.hdr) node extra/hdr-metade.mjs "$f" "$out" 2>/dev/null || cp "$f" "$out" ;;
      *) node extra/reduzir.mjs "$f" "$out" 2>/dev/null || cp "$f" "$out" ;;
    esac
  fi
  if [ "$MODO" = acrescentar ] && [ ! -f "site/m/$rel" ]; then
    mkdir -p "$(dirname "site/m/$rel")"; cp "$out" "site/m/$rel"
  fi
done
if [ "$MODO" = tudo ]; then mkdir -p site/m && rsync -a "$C/" site/m/; fi
