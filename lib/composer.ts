import type {
  BuildSpec,
  BomLine,
  Connection,
  GeneratedBuild,
  ModuleOutput,
  Part,
  WiringStep,
} from './types';
import { catalog } from './catalog';
import {
  building,
  cropField,
  crusherTrap,
  fieldLayout,
  gateFunnel,
  greenhouse,
  minerRig,
  perimeterWall,
  tierFor,
  turretTower,
  vehicle,
  walker,
  wallLayout,
  wallTurrets,
  windmill,
} from './modules';

export function compose(spec: BuildSpec): GeneratedBuild {
  const outputs: ModuleOutput[] = [];

  switch (spec.type) {
    case 'vehicle':
      outputs.push(vehicle(spec));
      break;
    case 'windmill':
      outputs.push(windmill(spec.size));
      break;
    case 'walker':
      outputs.push(walker(spec.size));
      break;
    case 'miner':
      outputs.push(minerRig(spec.size));
      break;
    case 'turret':
      outputs.push(turretTower(spec));
      break;
    default: {
      outputs.push(spec.type === 'farm' ? cropField(spec.size) : building(spec.size));
      if (spec.type === 'farm' && spec.covered) outputs.push(greenhouse(spec.size));
      if (spec.defenses) {
        const tier = tierFor(spec.raidLevel);
        const material = tier === 1 ? 'wood' : 'concrete';
        const interior =
          spec.type === 'farm'
            ? fieldLayout(spec.size)
            : { fieldW: spec.size === 'small' ? 5 : spec.size === 'large' ? 9 : 7, fieldD: spec.size === 'small' ? 4 : spec.size === 'large' ? 7 : 5 };
        const layout = wallLayout(interior.fieldW, interior.fieldD, spec.raidLevel);
        outputs.push(
          perimeterWall(layout, spec.features.includes('gate'), material, tier === 1 ? 'swing' : 'piston'),
        );
        // drills, turrets, and crushers only once the player can realistically afford them
        if (tier >= 2 && spec.features.includes('moat')) outputs.push(gateFunnel(layout, material));
        if (tier >= 2 && spec.features.includes('turrets')) outputs.push(wallTurrets(layout));
        if (tier === 3 && spec.features.includes('crushers')) outputs.push(crusherTrap(layout));
        const progression =
          tier === 1
            ? [
                `Starter defense for raid level ${spec.raidLevel}: just a wall and a door — only Haybots and Totebots show up this early, and a 7-high wall stops them cold.`,
                'Next upgrade when crops improve: concrete walls, a piston gate, and a drill funnel at the entrance.',
              ]
            : tier === 2
              ? [`At raid level ${spec.raidLevel} you face Haybots/Totebots and Tapebots — no Farmbots, so this defense stays affordable.`]
              : [`Raid level ${spec.raidLevel} raids can spawn Farmbots (level 10, and night 3 of level 9). Consider staying at level 6 crops if you don't need Tapebot battery drops.`];
        outputs.push({ parts: [], notes: progression });
      }
    }
  }

  const parts = outputs.flatMap((o) => o.parts);
  const wiring = outputs.flatMap((o) => o.wiring ?? []);
  const notes = outputs.flatMap((o) => o.notes ?? []);
  return {
    spec,
    parts,
    bom: buildBom(parts),
    wiring,
    connections: flattenConnections(wiring, parts),
    notes,
  };
}

/** Expand fan-in/fan-out wiring steps into individual part-to-part wires for the 3D view. */
function flattenConnections(wiring: WiringStep[], parts: Part[]): Connection[] {
  const ids = new Set(parts.map((p) => p.id).filter(Boolean));
  const out: Connection[] = [];
  wiring.forEach((step, i) => {
    for (const from of step.from) {
      for (const to of step.to) {
        if (ids.has(from) && ids.has(to)) {
          out.push({ from, to, kind: step.kind, step: i + 1 });
        }
      }
    }
  });
  return out;
}

function buildBom(parts: Part[]): BomLine[] {
  const counts = new Map<string, number>();
  for (const p of parts) {
    const entry = catalog[p.catalogId];
    const n = entry.countBlocks
      ? Math.max(1, Math.round(p.size[0]) * Math.round(p.size[1]) * Math.round(p.size[2]))
      : 1;
    counts.set(p.catalogId, (counts.get(p.catalogId) ?? 0) + n);
  }
  return [...counts.entries()]
    .map(([catalogId, count]) => ({ catalogId, name: catalog[catalogId].name, count }))
    .sort((a, b) => b.count - a.count);
}
