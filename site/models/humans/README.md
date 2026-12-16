# Humans

Base bodies (male, female), hairstyles and animations by Quaternius, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/).
Sources: https://quaternius.itch.io/universal-base-characters and https://quaternius.itch.io/universal-animation-library (Standard packs).
Rebuilt by `scripts/build-humans.py`: textures resized, hairstyles copied (Hair_Long, Hair_Buns, Hair_SimpleParted, Hair_Buzzed, Hair_Beard, rigged to the head bone), animation library reduced to the clips the game uses.

`intro.glb` (clips only: WakeUp, WakeUp_Idle, VaneChega, VaneAgacha, VaneAgacha_Idle) is our own work, made by `scripts/blender/intro_anim.py`.

## zombie.glb (movimentos dos infectados)

Origem: Adobe Mixamo, pacote de animações de zumbi, baixado em 08/12/2026 na conta do Lukas. Convertido para o nosso
esqueleto, cortado e ajustado por `scripts/blender/zombie_anim.py` (quedas laterais e tremor do tiro são nossos).
Licença: uso livre de royalties dentro do jogo (termos da Adobe para o Mixamo). Só pode ir embutido no jogo: os arquivos
brutos (FBX) nunca ficam em `public/`, não são redistribuídos nem vendidos como item.
