# RELIC WARS — character assets

Original assets generated from this project's geometry and animation code. No downloaded third-party artwork or mocap is included. These are stylized articulated rigid meshes, not photorealistic skinned humans.

Rebuild from the repository root with `npm run assets:characters`. Sources: `client/entities/character.ts`, `client/entities/clips.ts`, `scripts/build-characters.ts`. Each class file is approximately 520–550 KiB, loaded on demand. GLBs include geometry, PBR materials and ten animation clips; no external textures or decoders are needed.

Replacement contract for artist-authored assets:

- Self-contained glTF 2.0 binary, at `/models/characters/{vanguard,ranger,arcanist,revenant}.glb`.
- Y up, front towards -Z, meters, feet at Y=0; approximately 1.9 meters tall. Apply transforms before exporting.
- Exact clip names: `idle`, `walk`, `run`, `airborne`, `reload`, `shot`, `Q`, `E`, `R`, `F`.
- In-place animations: root translation is controlled by Rapier, never by clips. All clips should key the same relevant joints to avoid residual poses during crossfades.
- Asset must contain its weapon. Wings are attached separately to the avatar wrapper; a future socket system is required for custom proportions/equipment.
- Skinned meshes can be loaded by GLTFLoader; verify actual rigged replacements in-browser before shipping. This release's assets use articulated node hierarchies.
- Maintain a separate attribution/license record when replacing an original asset. Do not use external dependencies or compressed extensions unless the runtime decoder is added and tested.

Animations are visual only. They do not defer, grant or validate combat damage. Authoritative combat timing and networked skill replication remain separate work.
