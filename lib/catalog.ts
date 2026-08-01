import type { CatalogEntry, PartCategory } from './types';

const entries: CatalogEntry[] = [
  // --- Materials (color-coded to the in-game look) ---
  { id: 'concrete', name: 'Concrete Block', color: '#b0b4b8', shape: 'block', countBlocks: true, category: 'material',
    blurb: 'Tier-3 building material — highest durability, fireproof. The go-to for raid walls.' },
  { id: 'metal', name: 'Metal Block', color: '#7d8fa3', shape: 'block', countBlocks: true, category: 'material',
    blurb: 'Scrap metal — strong and fireproof. Salvage it from wrecks around the map.' },
  { id: 'wood', name: 'Wood Block', color: '#c08a4a', shape: 'block', countBlocks: true, category: 'material',
    blurb: 'Cheap starter material — but the 1.0 fire system burns it. Avoid for defenses.' },
  { id: 'beam', name: 'Metal Beam', color: '#55616e', shape: 'block', countBlocks: true, category: 'material',
    blurb: 'Structural beam — the standard chassis and frame piece for vehicles.' },
  { id: 'glass', name: 'Glass Block', color: '#a8d4e8', shape: 'block', countBlocks: true, category: 'material',
    blurb: 'See-through block for windshields, windows, and greenhouse roofs. Fragile — keep it away from bots.' },

  // --- Farming ---
  { id: 'soil', name: 'Soil Plot', color: '#6b4a2a', shape: 'block', countBlocks: true, category: 'farming',
    blurb: 'Tilled soil for planting. Raise plots so Haybots have to climb to reach crops.' },
  { id: 'crop', name: 'Planted Crop', color: '#57a83c', shape: 'block', countBlocks: true, category: 'farming',
    blurb: 'Growing produce. Higher-tier crops and bigger harvests pull stronger raids.' },
  { id: 'water', name: 'Water Container', color: '#3a78b8', shape: 'block', countBlocks: false, category: 'farming',
    blurb: 'Water storage for crops — and for putting out fires since 1.0.' },

  // --- Mechanical ---
  { id: 'wheel', name: 'Big Wheel', color: '#2e2e30', shape: 'cylinder', countBlocks: false, category: 'mechanical',
    blurb: 'Large off-road tire. Mounts on a Bearing; bigger tires clear rougher terrain.' },
  { id: 'stickywheel', name: 'Sticky Wheel', color: '#3d5c3a', shape: 'cylinder', countBlocks: false, category: 'mechanical',
    blurb: 'New in 1.0 — grips any surface. A sticky-wheel rig can drive straight down a mine shaft wall.' },
  { id: 'bearing', name: 'Bearing', color: '#d9d9d9', shape: 'cylinder', countBlocks: false, category: 'mechanical',
    blurb: 'The rotating joint. The arrow shows its spin direction — flip it by right-clicking the connect point in game.' },
  { id: 'suspension', name: 'Sport Suspension', color: '#cf4436', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Springy mount. Here it hangs the crusher slab so it can slam down on bots.' },
  { id: 'piston', name: 'Piston', color: '#d8913c', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Extends and retracts on signal — lifts the gate door open and shut.' },
  { id: 'engine', name: 'Gas Engine', color: '#c2b83a', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Burns gas to spin Bearings. Wire it to the Driver Seat and the wheel bearings.' },
  { id: 'eengine', name: 'Electric Engine', color: '#4aa3c9', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Battery-powered engine — steady torque, no fuel smoke. Ideal for stationary machines.' },
  { id: 'seat', name: 'Driver Seat', color: '#8a4ad0', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Where you sit. Controls the engine and steers any bearings wired to it.' },
  { id: 'drill', name: 'Drill', color: '#d8722c', shape: 'cylinder', countBlocks: false, category: 'mechanical',
    blurb: 'Mining drill. In a kill funnel, spinning drills shred bots at zero ammo cost.' },
  { id: 'plasmadrill', name: 'Plasma Drill', color: '#c95ce8', shape: 'cylinder', countBlocks: false, category: 'mechanical',
    blurb: 'Endgame 1.0 drill — superheated tip chews through Underground rock far faster than steel.' },
  { id: 'sawblade', name: 'Sawblade', color: '#9aa3ad', shape: 'cylinder', countBlocks: false, category: 'mechanical',
    blurb: 'Spinning blade. Classic farm-defense pick — cheaper than drills and just as mean.' },
  { id: 'spudgun', name: 'Mounted Spudgun', color: '#b8763a', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Turret-mounted potato cannon. Fires when it gets a logic signal — feed it from a chest of spuds.' },
  { id: 'controller', name: 'Controller', color: '#3a5fc9', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Sequences connected parts through saved angles — the heart of walkers and auto-machines.' },
  { id: 'headlight', name: 'Headlight', color: '#f2e9c4', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Off-road light. Essential in the 1.0 Underground where it is pitch dark.' },

  // --- Logic & sensors ---
  { id: 'switch', name: 'Switch', color: '#cf5b5b', shape: 'block', countBlocks: false, category: 'logic',
    blurb: 'Manual on/off lever — the master control you flip when you park up or man the walls.' },
  { id: 'sensor', name: 'Sensor', color: '#e8cf3a', shape: 'block', countBlocks: false, category: 'logic',
    blurb: 'Detects anything in front of it. These watch the wall base for approaching bots.' },
  { id: 'logic', name: 'Logic Gate', color: '#3ac2c9', shape: 'block', countBlocks: false, category: 'logic',
    blurb: 'AND/OR/NOR switching — the building block of every automatic defense circuit.' },
  { id: 'timer', name: 'Timer', color: '#9a5bd6', shape: 'block', countBlocks: false, category: 'logic',
    blurb: 'Delays the signal so the crusher slab lifts back up after each slam.' },

  // --- Storage ---
  { id: 'chest', name: 'Chest', color: '#8a6d3f', shape: 'block', countBlocks: false, category: 'storage',
    blurb: 'Storage crate. Wire it to spudguns as an ammo feed, or bolt it to a truck bed for hauling.' },
];

export const catalog: Record<string, CatalogEntry> = Object.fromEntries(
  entries.map((e) => [e.id, e]),
);

export const CATEGORY_LABELS: Record<PartCategory, string> = {
  material: 'Building material',
  farming: 'Farming',
  mechanical: 'Mechanical',
  logic: 'Logic & sensors',
  storage: 'Storage',
};

/** Parts that visibly rotate — the viewer draws a spin arrow when `spin` is set. */
export const SPINNING_PARTS = new Set(['bearing', 'drill', 'plasmadrill', 'sawblade']);

/** Wire colors per connection kind — echoes the in-game Connect Tool color coding. */
export const WIRE_COLORS: Record<import('./types').ConnectionKind, string> = {
  power: '#fbbf24',
  logic: '#22d3ee',
  control: '#f472b6',
};

export const WIRE_LABELS: Record<import('./types').ConnectionKind, string> = {
  power: 'Power (engine → bearing)',
  logic: 'Logic (sensor → gate → timer)',
  control: 'Control (seat / switch → device)',
};
