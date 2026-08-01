import type { BuildSpec, ConnectionKind, ModuleOutput, Part, Spin, WiringStep } from './types';

interface PartOpts {
  axis?: 'x' | 'y' | 'z';
  id?: string;
  spin?: Spin;
}

const part = (
  catalogId: string,
  pos: [number, number, number],
  size: [number, number, number],
  opts?: PartOpts,
): Part => ({ catalogId, pos, size, ...opts });

const wire = (
  kind: ConnectionKind,
  from: string | string[],
  to: string | string[],
  note: string,
): WiringStep => ({
  kind,
  from: Array.isArray(from) ? from : [from],
  to: Array.isArray(to) ? to : [to],
  note,
});

/** Community-proven minimum wall height against Totebots/Haybots. */
export const MIN_WALL_HEIGHT = 7;

/**
 * Progression tier — keeps designs achievable for where the player actually is.
 * 1 = starter (raid level ≤3), 2 = established (4–6), 3 = endgame (7+).
 */
export function tierFor(raidLevel: number): 1 | 2 | 3 {
  return raidLevel <= 3 ? 1 : raidLevel <= 6 ? 2 : 3;
}

export interface FieldLayout {
  rows: number;
  cols: number;
  fieldW: number;
  fieldD: number;
}

export function fieldLayout(size: BuildSpec['size']): FieldLayout {
  const [rows, cols] = size === 'small' ? [2, 2] : size === 'large' ? [4, 5] : [3, 3];
  // 2x2 plots with 1-block walkways between them
  return { rows, cols, fieldW: cols * 2 + (cols - 1), fieldD: rows * 2 + (rows - 1) };
}

/** Raised 2x2 soil plots with crops, centered at origin. */
export function cropField(size: BuildSpec['size']): ModuleOutput {
  const { rows, cols, fieldW, fieldD } = fieldLayout(size);
  const parts: Part[] = [];
  const x0 = -Math.floor(fieldW / 2);
  const z0 = -Math.floor(fieldD / 2);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = x0 + c * 3;
      const z = z0 + r * 3;
      parts.push(part('soil', [x, 0, z], [2, 1, 2]));
      parts.push(part('crop', [x, 1, z], [2, 1, 2]));
    }
  }
  parts.push(part('water', [x0 + fieldW + 1, 0, z0], [1, 1, 2]));
  return {
    parts,
    notes: [
      `${rows * cols} crop plots — raid level scales with crop quality and quantity, so plant only what you can defend.`,
      'Keep a Water Container nearby; crops need watering after planting.',
    ],
  };
}

/** Glass greenhouse roof on metal posts over the crop field. */
export function greenhouse(size: BuildSpec['size']): ModuleOutput {
  const { fieldW, fieldD } = fieldLayout(size);
  const x0 = -Math.floor(fieldW / 2) - 1;
  const z0 = -Math.floor(fieldD / 2) - 1;
  const w = fieldW + 2;
  const d = fieldD + 2;
  const roofY = 4;
  const parts: Part[] = [
    // corner posts
    part('metal', [x0, 0, z0], [1, roofY, 1]),
    part('metal', [x0 + w - 1, 0, z0], [1, roofY, 1]),
    part('metal', [x0, 0, z0 + d - 1], [1, roofY, 1]),
    part('metal', [x0 + w - 1, 0, z0 + d - 1], [1, roofY, 1]),
    // glass canopy
    part('glass', [x0, roofY, z0], [w, 1, d]),
  ];
  return {
    parts,
    notes: [
      'Greenhouse canopy: glass roof on metal posts. Crops still get light, and flaming Tapebot ricochets can\'t land in your field.',
      'Leave the sides open — bots path at ground level, and the perimeter wall is what actually stops them.',
    ],
  };
}

/** Simple shed/building for base builds, centered at origin. */
export function building(size: BuildSpec['size']): ModuleOutput {
  const [w, d, h] = size === 'small' ? [5, 4, 4] : size === 'large' ? [9, 7, 5] : [7, 5, 4];
  const x0 = -Math.floor(w / 2);
  const z0 = -Math.floor(d / 2);
  const parts: Part[] = [];
  // walls (metal — the 1.0 fire system burns wood)
  parts.push(part('metal', [x0, 0, z0], [w, h, 1])); // north
  parts.push(part('metal', [x0, 0, z0 + d - 1], [Math.floor((w - 2) / 2), h, 1])); // south, door gap
  parts.push(part('metal', [x0 + Math.floor((w - 2) / 2) + 2, 0, z0 + d - 1], [w - Math.floor((w - 2) / 2) - 2, h, 1]));
  parts.push(part('metal', [x0, 0, z0 + 1], [1, h, d - 2])); // west
  parts.push(part('metal', [x0 + w - 1, 0, z0 + 1], [1, h, d - 2])); // east
  parts.push(part('glass', [x0 + 1, 2, z0], [2, 1, 1])); // window
  parts.push(part('metal', [x0, h, z0], [w, 1, d])); // roof
  return {
    parts,
    notes: ['Building shell is metal — the 1.0 fire system can burn wooden structures during raids.'],
  };
}

export interface WallLayout {
  x0: number;
  z0: number;
  w: number;
  d: number;
  height: number;
  thickness: number;
}

export function wallLayout(interiorW: number, interiorD: number, raidLevel: number): WallLayout {
  const margin = 4;
  const thickness = raidLevel >= 7 ? 2 : 1;
  const height = raidLevel >= 7 ? MIN_WALL_HEIGHT + 1 : MIN_WALL_HEIGHT;
  const w = interiorW + margin * 2 + thickness * 2;
  const d = interiorD + margin * 2 + thickness * 2;
  return { x0: -Math.floor(w / 2), z0: -Math.floor(d / 2), w, d, height, thickness };
}

const GATE_WIDTH = 4;

export type WallMaterial = 'wood' | 'concrete';
export type GateStyle = 'swing' | 'piston';

/** Perimeter wall with a gate opening centered on the south side. */
export function perimeterWall(
  layout: WallLayout,
  withGate: boolean,
  material: WallMaterial,
  gateStyle: GateStyle,
): ModuleOutput {
  const { x0, z0, w, d, height, thickness } = layout;
  const t = thickness;
  const parts: Part[] = [];
  parts.push(part(material, [x0, 0, z0], [w, height, t])); // north
  parts.push(part(material, [x0, 0, z0 + t], [t, height, d - 2 * t])); // west
  parts.push(part(material, [x0 + w - t, 0, z0 + t], [t, height, d - 2 * t])); // east
  // south with optional gate opening
  const gapW = withGate ? GATE_WIDTH : 0;
  const gapX = x0 + Math.floor((w - gapW) / 2);
  parts.push(part(material, [x0, 0, z0 + d - t], [gapX - x0, height, t]));
  parts.push(part(material, [gapX + gapW, 0, z0 + d - t], [x0 + w - gapX - gapW, height, t]));
  const notes = [
    `Perimeter wall is ${height} blocks high — 7+ is the proven minimum bots cannot climb or leap.`,
  ];
  if (material === 'wood') {
    notes.push('Wood is what you can afford early — upgrade to concrete before raid level 4: Tapebots and the 1.0 fire system wreck wooden walls.');
  } else {
    notes.push('Concrete resists both melee bots and the 1.0 fire system.');
  }
  if (t > 1) notes.push('Double-thick walls for raid level 7+: Farmbots hit for 35 and break thin walls.');
  const wiring: WiringStep[] = [];
  if (withGate) {
    if (gateStyle === 'swing') {
      // door hinged on a single vertical-axis bearing — swings like a real gate
      parts.push(part('wood', [gapX, 0, z0 + d - t], [gapW - 1, 5, 1])); // swing door
      parts.push(
        part('bearing', [gapX + gapW - 1, 2, z0 + d - t], [1, 1, 1], {
          axis: 'y',
          id: 'gate-hinge',
          spin: 'ccw',
        }),
      );
      notes.push('Swing gate: one vertical Bearing hinges the wooden door — the arrow shows its opening swing (inward). Lock it with a block behind it at night.');
    } else {
      parts.push(part('metal', [gapX, 0, z0 + d - t], [gapW, GATE_WIDTH, 1], { id: 'gate-door' })); // gate door
      parts.push(part('piston', [gapX, GATE_WIDTH, z0 + d - t], [1, 1, 1], { id: 'gate-piston-l' }));
      parts.push(part('piston', [gapX + gapW - 1, GATE_WIDTH, z0 + d - t], [1, 1, 1], { id: 'gate-piston-r' }));
      parts.push(part('switch', [gapX - 1, 1, z0 + d - t - 1], [1, 1, 1], { id: 'gate-switch' }));
      wiring.push(
        wire('control', 'gate-switch', ['gate-piston-l', 'gate-piston-r'],
          'Gate switch (inside the wall, by the opening) → both Pistons. Flip it and the pistons hoist the metal gate door.'),
      );
    }
  }
  return { parts, notes, wiring };
}

/**
 * Kill funnel outside the gate — the community meta: leave one way in and line
 * it with a handful of drills, instead of an expensive full-perimeter ring.
 */
export function gateFunnel(layout: WallLayout, material: WallMaterial): ModuleOutput {
  const { x0, z0, w, d, height } = layout;
  const gapX = x0 + Math.floor((w - GATE_WIDTH) / 2);
  const zOut = z0 + d; // just outside the south wall
  const funnelLen = 5;
  const wallH = Math.min(height, 5);
  const parts: Part[] = [];
  // corridor walls flanking the gate approach
  parts.push(part(material, [gapX - 1, 0, zOut], [1, wallH, funnelLen]));
  parts.push(part(material, [gapX + GATE_WIDTH, 0, zOut], [1, wallH, funnelLen]));
  // two rows of drills across the corridor floor — neighbours counter-rotate so
  // bots get pulled inward instead of shoved off the row
  const drillIds: string[] = [];
  for (let dx = 0; dx < GATE_WIDTH; dx++) {
    for (const [row, zRow] of [[0, zOut + 1], [1, zOut + 3]] as const) {
      const id = `funnel-drill-${row}-${dx}`;
      drillIds.push(id);
      parts.push(
        part('drill', [gapX + dx, 0, zRow], [1, 1, 1], {
          id,
          spin: dx % 2 === 0 ? 'cw' : 'ccw',
        }),
      );
    }
  }
  parts.push(part('controller', [gapX - 1, 0, zOut - 1], [1, 1, 1], { id: 'funnel-ctrl' }));
  parts.push(part('switch', [gapX - 1, 1, zOut - 1], [1, 1, 1], { id: 'funnel-switch' }));
  return {
    parts,
    wiring: [
      wire('control', 'funnel-switch', ['funnel-ctrl'],
        'Funnel switch → Controller. Leave it on during raid nights; off while you come and go.'),
      wire('power', 'funnel-ctrl', drillIds,
        `Controller (loop mode) → all ${drillIds.length} corridor Drills. Arrows show each drill's spin — neighbours counter-rotate to drag bots into the row.`),
    ],
    notes: [
      'The kill funnel is the cheap meta: bots path toward your crops through the one gap you leave, so a handful of drills does the work of a full moat.',
    ],
  };
}

/** Suspension-hung crusher slab above the wall (the community NOR/NOR/OR auto-crusher). */
export function crusherTrap(layout: WallLayout): ModuleOutput {
  const { x0, z0, w, d, height, thickness } = layout;
  const parts: Part[] = [];
  const slabY = height + 2;
  const t = thickness;
  // hanging slabs over each wall face
  parts.push(part('concrete', [x0 - 1, slabY, z0 - 1], [w + 2, 1, t + 1]));
  parts.push(part('concrete', [x0 - 1, slabY, z0 + d - t], [w + 2, 1, t + 1]));
  parts.push(part('concrete', [x0 - 1, slabY, z0 + t], [t + 1, 1, d - 2 * t]));
  parts.push(part('concrete', [x0 + w - t, slabY, z0 + t], [t + 1, 1, d - 2 * t]));
  // suspensions between wall top and slab, every ~6 blocks along north/south
  const suspensionIds: string[] = [];
  let si = 0;
  for (let x = x0 + 1; x < x0 + w; x += 6) {
    for (const z of [z0, z0 + d - t]) {
      const id = `crush-susp-${si++}`;
      suspensionIds.push(id);
      parts.push(part('suspension', [x, height, z], [1, 2, 1], { id }));
    }
  }
  // sensors on outer faces watching the wall base
  const sensorIds: string[] = [];
  let ni = 0;
  for (let x = x0 + 2; x < x0 + w; x += 6) {
    for (const z of [z0 - 1, z0 + d]) {
      const id = `crush-sensor-${ni++}`;
      sensorIds.push(id);
      parts.push(part('sensor', [x, 1, z], [1, 1, 1], { id }));
    }
  }
  // logic cabin: OR collector + NOR/NOR latch + timer, in a neat row inside the wall
  parts.push(part('logic', [x0 + t + 1, 0, z0 + t + 1], [1, 1, 1], { id: 'crush-or' }));
  parts.push(part('logic', [x0 + t + 2, 0, z0 + t + 1], [1, 1, 1], { id: 'crush-nor-a' }));
  parts.push(part('logic', [x0 + t + 3, 0, z0 + t + 1], [1, 1, 1], { id: 'crush-nor-b' }));
  parts.push(part('timer', [x0 + t + 4, 0, z0 + t + 1], [1, 1, 1], { id: 'crush-timer' }));
  return {
    parts,
    wiring: [
      wire('logic', sensorIds, 'crush-or',
        `Every Sensor (${sensorIds.length} total, both faces) → the OR gate. One sensor tripping anywhere fires the whole crusher.`),
      wire('logic', 'crush-or', 'crush-nor-a',
        'OR gate → first NOR. The OR collects every sensor into one signal.'),
      wire('logic', 'crush-nor-a', 'crush-nor-b',
        'NOR → NOR — the two NORs latch the pulse so the slab commits to a full slam.'),
      wire('logic', 'crush-nor-b', 'crush-timer',
        'Second NOR → Timer. Set the timer to ~2s: slam, dwell, release.'),
      wire('logic', 'crush-timer', suspensionIds,
        'Timer → every Sport Suspension. On signal they compress, dropping the hanging slab on whatever is at the wall base — then re-extend to reset.'),
    ],
    notes: ['Crusher layer handles raid level 7+ waves, including Farmbots (1600 HP) that walls alone cannot stop.'],
  };
}

/** Spudgun turrets on the gate-side wall corners, fed by base sensors. */
export function wallTurrets(layout: WallLayout): ModuleOutput {
  const { x0, z0, w, d, height, thickness } = layout;
  const zWall = z0 + d - thickness;
  const parts: Part[] = [];
  const gunIds: string[] = [];
  const sensorIds: string[] = [];
  const corners: Array<[number, Spin]> = [
    [x0, 'cw'],
    [x0 + w - 1, 'ccw'],
  ];
  corners.forEach(([x, spin], i) => {
    const bearingId = `wt-bearing-${i}`;
    const gunId = `wt-gun-${i}`;
    const sensorId = `wt-sensor-${i}`;
    gunIds.push(gunId);
    sensorIds.push(sensorId);
    parts.push(part('bearing', [x, height, zWall], [1, 0.5, 1], { axis: 'y', id: bearingId, spin }));
    parts.push(part('spudgun', [x, height + 0.5, zWall], [1, 1, 1], { id: gunId }));
    parts.push(part('sensor', [x, 2, z0 + d], [1, 1, 0.5], { id: sensorId }));
  });
  parts.push(part('logic', [x0 + thickness, 0, zWall - 2], [1, 1, 1], { id: 'wt-or' }));
  parts.push(part('chest', [x0 + thickness + 1, 0, zWall - 2], [1, 1, 1], { id: 'wt-chest' }));
  return {
    parts,
    wiring: [
      wire('logic', sensorIds, 'wt-or',
        'Both corner Sensors → OR gate. Either sensor seeing a bot arms the guns.'),
      wire('logic', 'wt-or', gunIds,
        'OR gate → both Mounted Spudguns — they hose the wall approach while the bots are still walking in.'),
      wire('control', 'wt-chest', gunIds,
        'Ammo chest → both guns. Keep it stocked with potatoes; each gun eats one spud per shot.'),
    ],
    notes: [
      'Corner spudgun turrets sit on vertical bearings — the arrows show their sweep direction. Angle them to cross fire over the gate approach.',
    ],
  };
}

/** Truck/car centered at origin, length along x. Front is the -x end. */
export function vehicle(spec: BuildSpec): ModuleOutput {
  const v = spec.vehicle ?? { wheels: 4 as const, bed: true };
  const len = spec.size === 'small' ? 8 : spec.size === 'large' ? 12 : 10;
  const wid = 4;
  const x0 = -Math.floor(len / 2);
  const z0 = -Math.floor(wid / 2);
  const chassisY = 2;
  const parts: Part[] = [];
  parts.push(part('beam', [x0, chassisY, z0], [len, 1, wid]));
  // wheels on bearings — pairs at front/rear (+middle for 6-wheel).
  // Bearings straddle the chassis side and the wheel hub; left/right arrows
  // mirror because the bearings face opposite ways (the in-game right-click flip).
  const axles = v.wheels === 6 ? [1, Math.floor(len / 2) - 1, len - 3] : [1, len - 3];
  const bearingIds: string[] = [];
  axles.forEach((ax, ai) => {
    for (const left of [true, false]) {
      const id = `wheel-bearing-${ai}-${left ? 'l' : 'r'}`;
      bearingIds.push(id);
      parts.push(
        part('bearing', [x0 + ax + 0.5, chassisY - 0.5, left ? z0 - 0.25 : z0 + wid - 0.25], [1, 1, 0.5], {
          axis: 'z',
          id,
          spin: left ? 'ccw' : 'cw',
        }),
      );
      parts.push(part('wheel', [x0 + ax, chassisY - 1, left ? z0 - 1 : z0 + wid], [2, 2, 1], { axis: 'z' }));
    }
  });
  // driver seat + cab at front
  parts.push(part('seat', [x0 + 1, chassisY + 1, z0 + 1], [1, 1, 2], { id: 'seat' }));
  parts.push(part('glass', [x0, chassisY + 1, z0], [1, 3, wid])); // windshield
  parts.push(part('metal', [x0, chassisY + 4, z0], [4, 1, wid])); // cab roof
  parts.push(part('metal', [x0 + 3, chassisY + 1, z0], [1, 3, 1])); // cab pillar
  parts.push(part('metal', [x0 + 3, chassisY + 1, z0 + wid - 1], [1, 3, 1]));
  // headlights under the windshield line
  parts.push(part('headlight', [x0 - 0.5, chassisY + 1, z0 + 0.25], [0.5, 0.5, 0.5], { id: 'lamp-l' }));
  parts.push(part('headlight', [x0 - 0.5, chassisY + 1, z0 + wid - 0.75], [0.5, 0.5, 0.5], { id: 'lamp-r' }));
  // engine behind cab
  parts.push(part('engine', [x0 + 4, chassisY + 1, z0 + 1], [2, 2, 2], { id: 'engine' }));
  const wiring: WiringStep[] = [
    wire('control', 'seat', ['engine'],
      'Driver Seat → Gas Engine. The seat\'s W/S becomes throttle and reverse.'),
    wire('power', 'engine', bearingIds,
      `Gas Engine → all ${bearingIds.length} wheel Bearings. Arrows show forward drive — left and right sides mirror; if a wheel fights the others, right-click its connect point in game to flip it.`),
    wire('control', 'seat', ['lamp-l', 'lamp-r'],
      'Seat → both Headlights. Toggle them from the seat\'s interact buttons after dark.'),
  ];
  const notes = [
    `${v.wheels} wheels on Bearings; keep weight centered or the chassis will tip under load.`,
  ];
  if (v.bed) {
    const bedX = x0 + 6;
    const bedLen = len - 6;
    parts.push(part('metal', [bedX, chassisY + 1, z0], [bedLen, 2, 1]));
    parts.push(part('metal', [bedX, chassisY + 1, z0 + wid - 1], [bedLen, 2, 1]));
    parts.push(part('metal', [bedX + bedLen - 1, chassisY + 1, z0 + 1], [1, 2, wid - 2]));
    parts.push(part('chest', [bedX, chassisY + 1, z0 + 1], [1, 1, 2], { id: 'bed-chest' }));
    notes.push('Open cargo bed at the rear with a bolted chest — tailgate left off for easy loading.');
  }
  return { parts, wiring, notes };
}

/** Classic four-sail windmill — a kinetic sculpture for the farm skyline. */
export function windmill(size: BuildSpec['size']): ModuleOutput {
  const h = size === 'small' ? 10 : size === 'large' ? 16 : 13;
  const sail = size === 'small' ? 5 : size === 'large' ? 9 : 7;
  const parts: Part[] = [
    part('metal', [-2, 0, -2], [4, 1, 4]), // base skirt
    part('beam', [-1, 1, -1], [2, h - 1, 2]), // tower
    part('metal', [-1, h, -1], [2, 2, 2]), // head
    // hub bearing on the head's front face — the whole sail cross hangs off this one joint
    part('bearing', [-0.5, h + 0.5, 1], [1, 1, 0.5], { axis: 'z', id: 'mill-bearing', spin: 'cw' }),
    // four wooden sails in a + around the hub
    part('wood', [-1, h + 1, 1.5], [2, sail, 0.5]), // up
    part('wood', [-1, h + 1 - sail, 1.5], [2, sail, 0.5]), // down
    part('wood', [-1 - sail, h, 1.5], [sail, 2, 0.5]), // left
    part('wood', [1, h, 1.5], [sail, 2, 0.5]), // right
    part('eengine', [-0.5, h + 0.5, -2], [1, 1, 1], { id: 'mill-engine' }),
    part('switch', [2, 0, -0.5], [1, 1, 1], { id: 'mill-switch' }),
  ];
  return {
    parts,
    wiring: [
      wire('control', 'mill-switch', ['mill-engine'],
        'Base switch → Electric Engine. One flip starts the sails; batteries last ages at low gear.'),
      wire('power', 'mill-engine', ['mill-bearing'],
        'Electric Engine → hub Bearing. The arrow shows the sail spin — right-click the connect point in game to run it the other way.'),
    ],
    notes: [
      'Pure skyline candy: one bearing, one engine, four sails. Set the engine to gear 1 for a lazy, stately turn.',
      'Sails are wood — if this stands inside a raid zone, swap them to metal so a fire arrow can\'t torch the whole cross.',
      'Bonus: bolt a Sawblade to each sail tip and the windmill doubles as a slow-motion bot blender.',
    ],
  };
}

/** Four-leg walker mech — controller-driven trot gait, seat on top. */
export function walker(size: BuildSpec['size']): ModuleOutput {
  const scale = size === 'small' ? 0 : size === 'large' ? 2 : 1;
  const legH = 3 + scale; // leg column height
  const bodyY = legH + 1;
  const parts: Part[] = [
    part('beam', [-3, bodyY, -2], [6, 2, 4]), // body
    part('metal', [-4, bodyY + 1, -1], [1, 1, 2]), // head
    part('headlight', [-4.5, bodyY + 1.25, -0.75], [0.5, 0.5, 0.5], { id: 'walker-lamp-l' }),
    part('headlight', [-4.5, bodyY + 1.25, 0.25], [0.5, 0.5, 0.5], { id: 'walker-lamp-r' }),
    part('seat', [-3, bodyY + 2, -1], [1, 1, 2], { id: 'walker-seat' }),
    part('controller', [1, bodyY + 2, -0.5], [1, 1, 1], { id: 'walker-ctrl' }),
  ];
  // four legs: hip bearing (axis z) straddling body side + leg column + foot
  const hips: Array<{ id: string; x: number; left: boolean; spin: Spin }> = [
    { id: 'hip-fl', x: -3, left: true, spin: 'cw' },
    { id: 'hip-rr', x: 2, left: false, spin: 'cw' },
    { id: 'hip-fr', x: -3, left: false, spin: 'ccw' },
    { id: 'hip-rl', x: 2, left: true, spin: 'ccw' },
  ];
  for (const { id, x, left, spin } of hips) {
    const zLeg = left ? -3 : 2;
    const zBearing = left ? -2.25 : 1.75;
    parts.push(part('bearing', [x, bodyY - 0.25, zBearing], [1, 1, 0.5], { axis: 'z', id, spin }));
    parts.push(part('beam', [x, 1, zLeg], [1, legH, 1])); // leg column
    parts.push(part('metal', [x - 0.5, 0, zLeg - 0.5], [2, 1, 2])); // foot pad
  }
  return {
    parts,
    wiring: [
      wire('control', 'walker-seat', ['walker-ctrl'],
        'Seat → Controller. No engine — the controller IS the drivetrain on a walker.'),
      wire('power', 'walker-ctrl', hips.map((h) => h.id),
        'Controller → all four hip Bearings. Record 4 angle frames, each leg offset 90°. The arrows show the trot: diagonal legs (front-left + rear-right) share a phase, so two feet always hold the ground.'),
      wire('control', 'walker-seat', ['walker-lamp-l', 'walker-lamp-r'],
        'Seat → eye Headlights — because a mech with glowing eyes is 80% of the reason to build one.'),
    ],
    notes: [
      'Walkers trade speed for drama. This trot gait is the stable starter — diagonal pairs move together, like a horse.',
      'Wide foot pads keep it from face-planting on slopes; widen them further if you add armor up top.',
      'Upgrade path: swap the hip bearings for double-jointed knee+hip pairs on the controller for a proper high-step.',
    ],
  };
}

/** Free-standing guard tower: sweeping spudgun turrets + sensor ring. */
export function turretTower(spec: BuildSpec): ModuleOutput {
  const h = spec.size === 'small' ? 8 : spec.size === 'large' ? 12 : 10;
  const parts: Part[] = [
    part('concrete', [-1, 0, -1], [3, h, 3]), // shaft
    part('concrete', [-2, h, -2], [5, 1, 5]), // platform
    // parapet
    part('concrete', [-2, h + 1, -2], [5, 1, 1]),
    part('concrete', [-2, h + 1, 2], [5, 1, 1]),
    part('concrete', [-2, h + 1, -1], [1, 1, 3]),
    part('concrete', [2, h + 1, -1], [1, 1, 3]),
    part('logic', [0, h + 1, 0], [1, 1, 1], { id: 'tower-or' }),
    part('eengine', [0, h + 1, 1], [1, 1, 1], { id: 'tower-engine' }),
    part('chest', [1, h + 1, 0], [1, 1, 1], { id: 'tower-chest' }),
    part('switch', [2, 1, 0], [0.5, 1, 1], { id: 'tower-switch' }),
  ];
  // four corner turrets on vertical bearings — alternate sweep directions
  const gunIds: string[] = [];
  const bearingIds: string[] = [];
  const corners: Array<[number, number]> = [[-2, -2], [2, -2], [2, 2], [-2, 2]];
  corners.forEach(([x, z], i) => {
    const bearingId = `tower-bearing-${i}`;
    const gunId = `tower-gun-${i}`;
    bearingIds.push(bearingId);
    gunIds.push(gunId);
    parts.push(part('bearing', [x, h + 2, z], [1, 0.5, 1], { axis: 'y', id: bearingId, spin: i % 2 === 0 ? 'cw' : 'ccw' }));
    parts.push(part('spudgun', [x, h + 2.5, z], [1, 1, 1], { id: gunId }));
  });
  // sensor ring, one per face
  const sensorIds = ['tower-sensor-n', 'tower-sensor-s', 'tower-sensor-w', 'tower-sensor-e'];
  parts.push(part('sensor', [0, h + 1, -2.5], [1, 1, 0.5], { id: 'tower-sensor-n' }));
  parts.push(part('sensor', [0, h + 1, 3], [1, 1, 0.5], { id: 'tower-sensor-s' }));
  parts.push(part('sensor', [-2.5, h + 1, 0], [0.5, 1, 1], { id: 'tower-sensor-w' }));
  parts.push(part('sensor', [3, h + 1, 0], [0.5, 1, 1], { id: 'tower-sensor-e' }));
  return {
    parts,
    wiring: [
      wire('logic', sensorIds, 'tower-or',
        'All four face Sensors → OR gate. Any bot in sight of any face trips the tower.'),
      wire('logic', 'tower-or', gunIds,
        'OR gate → all four Mounted Spudguns — the whole battery opens up at once.'),
      wire('control', 'tower-switch', ['tower-engine'],
        'Ground-level switch → Electric Engine. Arm the sweep when you head out; kill it to save battery.'),
      wire('power', 'tower-engine', bearingIds,
        'Engine → the four corner Bearings. Arrows show the sweep — adjacent guns counter-rotate so their arcs interlock with no dead angle.'),
      wire('control', 'tower-chest', gunIds,
        'Potato chest → every gun. A full chest is ~250 shots; restock after each raid.'),
    ],
    notes: [
      'A free-standing tower covers the approaches your walls can\'t see — plant it 10–15 blocks outside the gate.',
      'Concrete shaft: Tapebots will shoot the tower itself, and concrete shrugs it off.',
      'The sweep is showmanship + coverage. For a fixed kill lane, skip the engine and bolt the guns straight to the parapet.',
    ],
  };
}

/** Underground mining rig — sticky wheels, twin plasma drills, ore chest, floodlights. */
export function minerRig(size: BuildSpec['size']): ModuleOutput {
  const len = size === 'small' ? 8 : size === 'large' ? 12 : 10;
  const wid = 4;
  const x0 = -Math.floor(len / 2);
  const z0 = -Math.floor(wid / 2);
  const chassisY = 2;
  const parts: Part[] = [part('beam', [x0, chassisY, z0], [len, 1, wid])];
  // six sticky wheels — grip lets the rig drive down shaft walls
  const axles = [1, Math.floor(len / 2) - 1, len - 3];
  const wheelBearingIds: string[] = [];
  axles.forEach((ax, ai) => {
    for (const left of [true, false]) {
      const id = `rig-wb-${ai}-${left ? 'l' : 'r'}`;
      wheelBearingIds.push(id);
      parts.push(
        part('bearing', [x0 + ax + 0.5, chassisY - 0.5, left ? z0 - 0.25 : z0 + wid - 0.25], [1, 1, 0.5], {
          axis: 'z',
          id,
          spin: left ? 'ccw' : 'cw',
        }),
      );
      parts.push(part('stickywheel', [x0 + ax, chassisY - 1, left ? z0 - 1 : z0 + wid], [2, 2, 1], { axis: 'z' }));
    }
  });
  // twin plasma drills on the nose, counter-rotating
  parts.push(part('bearing', [x0 - 0.25, chassisY, z0 + 0.5], [0.5, 1, 1], { axis: 'x', id: 'rig-db-l', spin: 'cw' }));
  parts.push(part('bearing', [x0 - 0.25, chassisY, z0 + 2.5], [0.5, 1, 1], { axis: 'x', id: 'rig-db-r', spin: 'ccw' }));
  parts.push(part('plasmadrill', [x0 - 2, chassisY - 0.25, z0 + 0.25], [2, 1.5, 1.5], { axis: 'x', id: 'rig-drill-l', spin: 'cw' }));
  parts.push(part('plasmadrill', [x0 - 2, chassisY - 0.25, z0 + 2.25], [2, 1.5, 1.5], { axis: 'x', id: 'rig-drill-r', spin: 'ccw' }));
  // open cab: seat, roll-cage roof, floodlights
  parts.push(part('seat', [x0 + 1, chassisY + 1, z0 + 1], [1, 1, 2], { id: 'rig-seat' }));
  parts.push(part('metal', [x0 + 0.5, chassisY + 3, z0], [3, 0.5, wid])); // roll cage roof
  parts.push(part('metal', [x0 + 3, chassisY + 1, z0], [0.5, 2, 0.5])); // cage posts
  parts.push(part('metal', [x0 + 3, chassisY + 1, z0 + wid - 0.5], [0.5, 2, 0.5]));
  parts.push(part('headlight', [x0 + 0.5, chassisY + 2.5, z0 + 0.25], [0.75, 0.5, 0.5], { id: 'rig-lamp-l' }));
  parts.push(part('headlight', [x0 + 0.5, chassisY + 2.5, z0 + wid - 0.75], [0.75, 0.5, 0.5], { id: 'rig-lamp-r' }));
  // drivetrain + ore hopper
  parts.push(part('eengine', [x0 + 4, chassisY + 1, z0 + 1], [2, 1, 2], { id: 'rig-engine' }));
  parts.push(part('chest', [x0 + len - 3, chassisY + 1, z0 + 1], [2, 2, 2], { id: 'rig-chest' }));
  return {
    parts,
    wiring: [
      wire('control', 'rig-seat', ['rig-engine'],
        'Seat → Electric Engine. Electric over gas underground: no fumes, instant reverse for backing out of cuts.'),
      wire('power', 'rig-engine', wheelBearingIds,
        'Engine → all six wheel Bearings. Sticky wheels grip everything — the arrows show forward drive, and yes, "forward" can be straight down a shaft wall.'),
      wire('power', 'rig-engine', ['rig-db-l', 'rig-db-r'],
        'Engine → both drill Bearings. The plasma drills counter-rotate (see arrows) so the nose doesn\'t torque-steer while cutting.'),
      wire('control', 'rig-seat', ['rig-lamp-l', 'rig-lamp-r'],
        'Seat → floodlights. The 1.0 Underground is pitch black — lights on before you drop in.'),
    ],
    notes: [
      'Drive it straight at the rock face: twin Plasma Drills clear a vehicle-width tunnel as fast as you can creep forward.',
      'Sticky wheels mean shafts don\'t need ramps — crest the edge slowly and the rig just drives down the wall.',
      'The rear chest is your ore hopper. When it\'s full, so is your trip — head for the Ore Crusher.',
    ],
  };
}
