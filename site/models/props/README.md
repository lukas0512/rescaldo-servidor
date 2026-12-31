# Objetos feitos para o Ashfall

| Arquivo | Origem | Licença |
|---|---|---|
| `supply-crate.glb` | `scripts/blender/supply_crate.py` | Original do projeto, sem material de terceiros |
| `facade-kit.glb`, `facade-kit.layout.json` | `scripts/blender/facade_kit.py` | Original do projeto, sem material de terceiros |

O material `kit_brick` do kit é provisório: no jogo ele é trocado pelo tijolo da fábrica (Poly Haven, CC0, registrado em `public/art/provenance.json`).

- `rock-outcrop.glb` (scripts/blender/rock_outcrop.py): modelo original, sem texturas próprias; o jogo aplica `aerial_rocks_02` (Poly Haven, CC0).
- `facade-kit.lights.json`: quais janelas acendem à noite (gerado por facade_kit.py).
- `interior-kit.glb`, `interior-kit.sizes.json` (scripts/blender/interior_kit.py): móveis, escada e entulho. Original do projeto, sem material de terceiros.
- `consumables.glb` (scripts/blender/consumables.py): cantil, ração e garrafa, com os gestos "drink" e "eat". Original do projeto, sem material de terceiros.
- `carrinho.glb` (1024 px) e `carrinho-cel.glb` (512 px, celular) (scripts/blender/carrinho.py): carrinho de supermercado, 4 rodas em nós separados (`roda_te`, `roda_td`, `roda_fe`, `roda_fd`). Original do projeto; a textura de ferrugem é gerada por código, sem download nem material de terceiros.
