# Forge Gym 3D Models (`/public/models`)

Drop `.glb` / Draco-compressed `.glb` models here to replace the procedural PBR gym objects on any floor:

- `floor-0-barbell.glb` (RF // Home)
- `floor-1-rack.glb` (L04 // Manifesto)
- `floor-2-kettlebells.glb` (L02 // Modules)
- `floor-3-plates.glb` (L01 // Scale)
- `floor-4-bench.glb` (GR // Onboarding)
- `floor-5-barbell-pro.glb` (FL // Launch)

`ForgeSceneCanvas.tsx` uses `GLTFLoader` + `DRACOLoader` to load matching `.glb` files when present and falls back cleanly to the procedural PBR Three.js gym equipment when absent.
