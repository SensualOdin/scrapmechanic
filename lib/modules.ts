import type { BuildSpec, ModuleOutput, Part } from './types';

const part = (
  catalogId: string,
  pos: [number, number, number],
  size: [number, number, number],
  axis?: 'x' | 'y' | 'z',
): Part => ({ catalogId, pos, size, ...(axis ? { axis } : {}) });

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
  const wiring: string[] = [];
  if (withGate) {
    if (gateStyle === 'swing') {
      parts.push(part('wood', [gapX, 0, z0 + d - t], [gapW - 1, 5, 1])); // swing door
      parts.push(part('bearing', [gapX + gapW - 1, 2, z0 + d - t + 0.25], [1, 1, 0.5], 'x'));
      notes.push('Swing gate: one Bearing hinges the wooden door — a single scrapped bearing is all it costs. Lock it by placing a block behind it at night.');
    } else {
      parts.push(part('metal', [gapX, 0, z0 + d - t], [gapW, GATE_WIDTH, 1])); // gate door
      parts.push(part('piston', [gapX, GATE_WIDTH, z0 + d - t], [1, 1, 1]));
      parts.push(part('piston', [gapX + gapW - 1, GATE_WIDTH, z0 + d - t], [1, 1, 1]));
      wiring.push('Gate: wire a Switch inside the wall to both Pistons; pistons lift the metal gate door.');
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
  // two rows of drills across the corridor floor
  for (let dx = 0; dx < GATE_WIDTH; dx++) {
    parts.push(part('drill', [gapX + dx, 0, zOut + 1], [1, 1, 1]));
    parts.push(part('drill', [gapX + dx, 0, zOut + 3], [1, 1, 1]));
  }
  parts.push(part('controller', [gapX - 1, 0, zOut - 1], [1, 1, 1]));
  return {
    parts,
    wiring: [
      `Funnel: wire the ${GATE_WIDTH * 2} corridor Drills to one Controller (loop mode) with a Switch — bots path through the only opening and shred themselves.`,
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
  for (let x = x0 + 1; x < x0 + w; x += 6) {
    parts.push(part('suspension', [x, height, z0], [1, 2, 1]));
    parts.push(part('suspension', [x, height, z0 + d - t], [1, 2, 1]));
  }
  // sensors on outer faces + logic cluster
  for (let x = x0 + 2; x < x0 + w; x += 6) {
    parts.push(part('sensor', [x, 1, z0 - 1], [1, 1, 1]));
    parts.push(part('sensor', [x, 1, z0 + d], [1, 1, 1]));
  }
  parts.push(part('logic', [x0 + 1, 0, z0 + t + 1], [3, 1, 1]));
  parts.push(part('timer', [x0 + 4, 0, z0 + t + 1], [1, 1, 1]));
  return {
    parts,
    wiring: [
      'Crusher: Sensors on the outer wall face detect bots at the base.',
      'Wire Sensors → two NOR gates + one OR gate → Timer → Sport Suspensions.',
      'Trigger drops the hanging slab, crushing bots against the wall lip, then the timer resets it.',
    ],
    notes: ['Crusher layer handles raid level 7+ waves, including Farmbots (1600 HP) that walls alone cannot stop.'],
  };
}

/** Truck/car centered at origin, length along x. */
export function vehicle(spec: BuildSpec): ModuleOutput {
  const v = spec.vehicle ?? { wheels: 4 as const, bed: true };
  const len = spec.size === 'small' ? 8 : spec.size === 'large' ? 12 : 10;
  const wid = 4;
  const x0 = -Math.floor(len / 2);
  const z0 = -Math.floor(wid / 2);
  const chassisY = 2;
  const parts: Part[] = [];
  parts.push(part('beam', [x0, chassisY, z0], [len, 1, wid]));
  // wheels on bearings — pairs at front/rear (+middle for 6-wheel)
  const axles = v.wheels === 6 ? [1, Math.floor(len / 2) - 1, len - 3] : [1, len - 3];
  for (const ax of axles) {
    for (const side of [z0 - 1, z0 + wid]) {
      parts.push(part('bearing', [x0 + ax + 0.5, chassisY, side === z0 - 1 ? side + 0.5 : side - 0.5], [1, 1, 0.5], 'z'));
      parts.push(part('wheel', [x0 + ax, chassisY - 1, side], [2, 2, 1], 'z'));
    }
  }
  // driver seat + cab at front
  parts.push(part('seat', [x0 + 1, chassisY + 1, z0 + 1], [1, 1, 2]));
  parts.push(part('glass', [x0, chassisY + 1, z0], [1, 3, wid])); // windshield
  parts.push(part('metal', [x0, chassisY + 4, z0], [4, 1, wid])); // cab roof
  parts.push(part('metal', [x0 + 3, chassisY + 1, z0], [1, 3, 1])); // cab pillar
  parts.push(part('metal', [x0 + 3, chassisY + 1, z0 + wid - 1], [1, 3, 1]));
  // engine behind cab
  parts.push(part('engine', [x0 + 4, chassisY + 1, z0 + 1], [2, 2, 2]));
  const wiring = ['Wire the Driver Seat to the Gas Engine, and the Engine to all wheel Bearings.'];
  const notes = [
    `${v.wheels} wheels on Bearings; keep weight centered or the chassis will tip under load.`,
  ];
  if (v.bed) {
    const bedX = x0 + 6;
    const bedLen = len - 6;
    parts.push(part('metal', [bedX, chassisY + 1, z0], [bedLen, 2, 1]));
    parts.push(part('metal', [bedX, chassisY + 1, z0 + wid - 1], [bedLen, 2, 1]));
    parts.push(part('metal', [bedX + bedLen - 1, chassisY + 1, z0 + 1], [1, 2, wid - 2]));
    notes.push('Open cargo bed at the rear — tailgate left off for easy loading of chests and crates.');
  }
  return { parts, wiring, notes };
}
