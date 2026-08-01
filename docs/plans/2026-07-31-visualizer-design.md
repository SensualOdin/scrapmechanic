# Scrap Mechanic Build Visualizer — Design

**Date:** 2026-07-31
**Status:** Approved (visualizer-only MVP; blueprint.json export deferred until concept is proven)

## What it is

A web app where a Scrap Mechanic player types what they want to build ("farm with base
defenses", "a truck with a cargo bed") and gets back a 3D visualization of a design that
adheres to the game's building mechanics, plus a parts list (bill of materials), logic
wiring guide, and build notes.

Context: Scrap Mechanic left early access July 24, 2026 (1.0 "Drilling Thunder" / Chapter 2).
No text-to-design tool exists in the community — only image-to-pixel-art converters.

## Scope decisions

- **Visualizer only.** No blueprint.json export in the MVP — that is stage 2, gated on
  proving demand for stage 1.
- **No LLM API.** A deterministic keyword parser turns the prompt into a structured
  `BuildSpec`. Free to host, zero keys, never hallucinates invalid builds. The parser is
  behind an interface so an LLM can later emit the same `BuildSpec` shape.
- **Web app on Vercel.** Next.js 15 (App Router) + TypeScript + Tailwind. All generation
  runs client-side; the app is effectively static — no server costs.

## Architecture

```
prompt text ──▶ parser ──▶ BuildSpec ──▶ composer ──▶ GeneratedBuild
                                            │             ├─ parts[] (voxel model)
                              module library┘             ├─ bom (aggregated counts)
                                                          ├─ wiring steps
                                                          └─ build notes
GeneratedBuild ──▶ <Viewer3D> (react-three-fiber, instanced meshes)
               ──▶ side panels (spec summary, BOM, wiring, notes)
```

### BuildSpec (the contract)

```ts
type BuildType = 'farm' | 'vehicle' | 'base'
interface BuildSpec {
  type: BuildType
  defenses: boolean
  raidLevel: number        // 1–10; drives defense sizing (level ≤6 avoids Farmbots)
  size: 'small' | 'medium' | 'large'
  features: Set<'moat' | 'crushers' | 'gate'>
  vehicle?: { wheels: 4 | 6; bed: boolean }
}
```

### Module library (game-mechanics knowledge lives here)

Each module is a pure function returning `{ parts, bom, wiring?, notes? }`:

- **cropField** — raised soil plots sized to raid-level economics
- **perimeterWall** — concrete, ≥7 blocks high (community-proven minimum vs. Totebots/Haybots)
- **crusherTrap** — suspension-hung concrete slab over the wall; sensors + timer through
  2 NOR + 1 OR gates (the documented auto-crusher wiring)
- **drillMoat** — trench ringed with drills, ramp + pusher variant noted in build notes
- **gate** — piston-driven door segment
- **truck** — chassis, bearings + wheels, engine block, driver seat, cab, optional bed

Raid-level awareness: level ≤6 sizes for Haybots/Totebots (cheaper walls, no Farmbot
countermeasures); level 7+ adds the crusher layer and heavier walls, and notes Farmbot
spawn behavior at levels 9–10.

### Rendering

react-three-fiber + drei OrbitControls. Parts render as instanced boxes grouped by
material/color (wheels as cylinders). Build sizes stay in the low thousands of parts, well
within instancing headroom. Grid + soft lighting; Scrap-Mechanic-ish color palette.

### Error handling

Unrecognized prompts fall back to a sensible default (base) and the spec summary panel
shows exactly what was understood, so the user can correct with keywords or preset chips.
Parser never throws; composer is total over all valid BuildSpecs.

### Testing

Vitest unit tests for the parser (prompt → spec) and composer invariants (wall height ≥7,
BOM matches emitted parts, defense modules present iff `defenses`, no overlapping parts in
smoke cases).

## Stage 2 (later, not in this repo yet)

blueprint.json export: map internal parts to real game part UUIDs, emit format-4 JSON that
drops into the Blueprints folder. The internal voxel model is already shaped to make this
mapping possible.
