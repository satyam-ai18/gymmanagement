# Forge Gym 3D Models (`/public/models`)

Drop `.glb` / Draco-compressed `.glb` models here to replace the procedural placeholder 3D objects on any floor:

- `floor-0-barbell.glb` (Hero / RF)
- `floor-1-core.glb` (Manifesto / L04)
- `floor-2-plates.glb` (Programs & Modules / L02)
- `floor-3-kettlebells.glb` (Trainers & Stats / L01)
- `floor-4-dome.glb` (Plans & Multi-Gym / GR)
- `floor-5-knot.glb` (Launch & Contact / FL)

`ForgeSceneCanvas.tsx` uses `GLTFLoader` + `DRACOLoader` to load matching `.glb` files when present and falls back cleanly to the procedural wireframe + metallic Three.js meshes when absent.
