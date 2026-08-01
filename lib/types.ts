export type BuildType =
  | 'farm'
  | 'vehicle'
  | 'base'
  | 'windmill'
  | 'walker'
  | 'turret'
  | 'miner';
export type BuildSize = 'small' | 'medium' | 'large';
export type Feature = 'moat' | 'crushers' | 'gate' | 'turrets';

export interface BuildSpec {
  type: BuildType;
  defenses: boolean;
  raidLevel: number; // 1-10
  size: BuildSize;
  features: Feature[];
  /** farm only — glass greenhouse roof over the crops */
  covered?: boolean;
  vehicle?: { wheels: 4 | 6; bed: boolean };
}

export type PartShape = 'block' | 'cylinder';

export type PartCategory = 'material' | 'farming' | 'mechanical' | 'logic' | 'storage';

export interface CatalogEntry {
  id: string;
  name: string;
  color: string;
  shape: PartShape;
  /** true when BOM counts individual blocks (sx*sy*sz), false for single components */
  countBlocks: boolean;
  category: PartCategory;
  /** one-line description shown when the part is clicked in the viewer */
  blurb: string;
}

/** Rotation direction looking down the part's axis from the positive side. */
export type Spin = 'cw' | 'ccw';

export interface Part {
  catalogId: string;
  /** min-corner position in build grid units */
  pos: [number, number, number];
  size: [number, number, number];
  /** cylinder orientation axis; default 'y' (upright) */
  axis?: 'x' | 'y' | 'z';
  /** stable reference so wiring steps can point at this exact part */
  id?: string;
  /** rotation direction for bearings/drills/sawblades — drawn as an arrow in the viewer */
  spin?: Spin;
}

/**
 * Wire color families, matching how the in-game Connect Tool color-codes lines:
 * power (engine → bearing), logic (sensor → gate → timer), control (seat/switch → device).
 */
export type ConnectionKind = 'power' | 'logic' | 'control';

/** One Connect-Tool drag: from one part to one part. Derived from WiringSteps. */
export interface Connection {
  from: string; // part id
  to: string; // part id
  kind: ConnectionKind;
  /** 1-based number of the wiring step this connection belongs to */
  step: number;
}

/** One numbered instruction in the wiring guide; fans in (many → one) or out (one → many). */
export interface WiringStep {
  from: string[]; // part ids
  to: string[]; // part ids
  kind: ConnectionKind;
  note: string;
}

export interface BomLine {
  catalogId: string;
  name: string;
  count: number;
}

export interface ModuleOutput {
  parts: Part[];
  wiring?: WiringStep[];
  notes?: string[];
}

export interface GeneratedBuild {
  spec: BuildSpec;
  parts: Part[];
  bom: BomLine[];
  wiring: WiringStep[];
  /** flattened wire list for the 3D connect-tool view */
  connections: Connection[];
  notes: string[];
}
