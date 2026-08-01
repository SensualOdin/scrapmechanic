export type BuildType = 'farm' | 'vehicle' | 'base';
export type BuildSize = 'small' | 'medium' | 'large';
export type Feature = 'moat' | 'crushers' | 'gate';

export interface BuildSpec {
  type: BuildType;
  defenses: boolean;
  raidLevel: number; // 1-10
  size: BuildSize;
  features: Feature[];
  vehicle?: { wheels: 4 | 6; bed: boolean };
}

export type PartShape = 'block' | 'cylinder';

export type PartCategory = 'material' | 'farming' | 'mechanical' | 'logic';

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

export interface Part {
  catalogId: string;
  /** min-corner position in build grid units */
  pos: [number, number, number];
  size: [number, number, number];
  /** cylinder orientation axis; default 'y' (upright) */
  axis?: 'x' | 'y' | 'z';
}

export interface BomLine {
  catalogId: string;
  name: string;
  count: number;
}

export interface ModuleOutput {
  parts: Part[];
  wiring?: string[];
  notes?: string[];
}

export interface GeneratedBuild {
  spec: BuildSpec;
  parts: Part[];
  bom: BomLine[];
  wiring: string[];
  notes: string[];
}
