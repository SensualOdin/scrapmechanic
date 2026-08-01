# ScrapVision

Type what you want to build in **Scrap Mechanic** — get back a 3D design, parts list, and
logic wiring guide that respects the game's raid, fire, and building mechanics.

Built for the 1.0 "Drilling Thunder" (Chapter 2) era: raid-level-aware defenses, fire-safe
material choices, and the community-proven wall/crusher/moat patterns.

## How it works

```
prompt ──▶ parser ──▶ BuildSpec ──▶ composer ──▶ parts + BOM + wiring + notes ──▶ 3D viewer
```

- **No LLM, no server.** A deterministic parser reads the prompt into a structured
  `BuildSpec`; a template composer assembles proven build modules (crop fields, 7-high
  walls, gates, drill kill-funnels, suspension crusher traps, trucks), scaled to a
  progression tier so starter builds only use starter parts. The whole app is static —
  generation runs in the browser.
- **Game knowledge lives in [lib/modules.ts](lib/modules.ts)** — wall heights, raid-level
  thresholds (Farmbots at 9–10), the NOR/NOR/OR crusher wiring, fire-safe materials.
- **Rendering** is react-three-fiber; parts are merged cuboids so scenes stay tiny.

## Develop

```bash
npm install
npm run dev        # dev server
npx vitest run     # parser + composer unit tests
npm run build      # static production build
```

## Deploy to Vercel

Push this repo to GitHub, then `vercel` (or import the repo at vercel.com/new). No env
vars, no configuration — it's a static Next.js app.

## Roadmap

- **Stage 2 — blueprint.json export.** Map the internal voxel model to real game part
  UUIDs and emit format-4 `blueprint.json` files that drop into the game's Blueprints
  folder. The internal model is already shaped for this.
- Optional LLM prompt parsing behind the same `BuildSpec` interface.
- More modules: spudgun turret towers, greenhouse, mining rigs for the Underground.

## Design doc

See [docs/plans/2026-07-31-visualizer-design.md](docs/plans/2026-07-31-visualizer-design.md).
