import type { BuildSpec, BomLine, GeneratedBuild, ModuleOutput, Part } from './types';
import { catalog } from './catalog';
import {
  building,
  cropField,
  crusherTrap,
  drillMoat,
  fieldLayout,
  perimeterWall,
  vehicle,
  wallLayout,
} from './modules';

export function compose(spec: BuildSpec): GeneratedBuild {
  const outputs: ModuleOutput[] = [];

  if (spec.type === 'vehicle') {
    outputs.push(vehicle(spec));
  } else {
    outputs.push(spec.type === 'farm' ? cropField(spec.size) : building(spec.size));
    if (spec.defenses) {
      const interior =
        spec.type === 'farm'
          ? fieldLayout(spec.size)
          : { fieldW: spec.size === 'small' ? 5 : spec.size === 'large' ? 9 : 7, fieldD: spec.size === 'small' ? 4 : spec.size === 'large' ? 7 : 5 };
      const layout = wallLayout(interior.fieldW, interior.fieldD, spec.raidLevel);
      outputs.push(perimeterWall(layout, spec.features.includes('gate')));
      if (spec.features.includes('moat')) outputs.push(drillMoat(layout));
      if (spec.features.includes('crushers')) outputs.push(crusherTrap(layout));
      outputs.push({
        parts: [],
        notes:
          spec.raidLevel <= 6
            ? [`At raid level ${spec.raidLevel} you face Haybots/Totebots${spec.raidLevel >= 4 ? ' and Tapebots' : ''} — no Farmbots, so this defense stays cheap.`]
            : [`Raid level ${spec.raidLevel} raids can spawn Farmbots (level 10, and night 3 of level 9). Consider staying at level 6 crops if you don't need Tapebot battery drops.`],
      });
    }
  }

  const parts = outputs.flatMap((o) => o.parts);
  const wiring = outputs.flatMap((o) => o.wiring ?? []);
  const notes = outputs.flatMap((o) => o.notes ?? []);
  return { spec, parts, bom: buildBom(parts), wiring, notes };
}

function buildBom(parts: Part[]): BomLine[] {
  const counts = new Map<string, number>();
  for (const p of parts) {
    const entry = catalog[p.catalogId];
    const n = entry.countBlocks
      ? Math.round(p.size[0]) * Math.round(p.size[1]) * Math.round(p.size[2])
      : 1;
    counts.set(p.catalogId, (counts.get(p.catalogId) ?? 0) + n);
  }
  return [...counts.entries()]
    .map(([catalogId, count]) => ({ catalogId, name: catalog[catalogId].name, count }))
    .sort((a, b) => b.count - a.count);
}
