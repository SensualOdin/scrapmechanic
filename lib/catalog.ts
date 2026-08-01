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
    blurb: 'See-through block for windshields and windows. Fragile — keep it away from bots.' },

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
  { id: 'bearing', name: 'Bearing', color: '#d9d9d9', shape: 'cylinder', countBlocks: false, category: 'mechanical',
    blurb: 'The rotating joint — connects wheels to the chassis and powers them from the engine.' },
  { id: 'suspension', name: 'Sport Suspension', color: '#cf4436', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Springy mount. Here it hangs the crusher slab so it can slam down on bots.' },
  { id: 'piston', name: 'Piston', color: '#d8913c', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Extends and retracts on signal — lifts the gate door open and shut.' },
  { id: 'engine', name: 'Gas Engine', color: '#c2b83a', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Burns gas to spin Bearings. Wire it to the Driver Seat and the wheel bearings.' },
  { id: 'seat', name: 'Driver Seat', color: '#8a4ad0', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Where you sit. Controls the engine and steers any bearings wired to it.' },
  { id: 'drill', name: 'Drill', color: '#d8722c', shape: 'cylinder', countBlocks: false, category: 'mechanical',
    blurb: 'Mining drill. In a moat ring, spinning drills shred bots at zero ammo cost.' },
  { id: 'controller', name: 'Controller', color: '#3a5fc9', shape: 'block', countBlocks: false, category: 'mechanical',
    blurb: 'Automates connected parts — set to loop mode to keep the moat drills spinning.' },

  // --- Logic & sensors ---
  { id: 'sensor', name: 'Sensor', color: '#e8cf3a', shape: 'block', countBlocks: false, category: 'logic',
    blurb: 'Detects anything in front of it. These watch the wall base for approaching bots.' },
  { id: 'logic', name: 'Logic Gate', color: '#3ac2c9', shape: 'block', countBlocks: false, category: 'logic',
    blurb: 'AND/OR/NOR switching — two NORs + one OR make the crusher fire and reset itself.' },
  { id: 'timer', name: 'Timer', color: '#9a5bd6', shape: 'block', countBlocks: false, category: 'logic',
    blurb: 'Delays the signal so the crusher slab lifts back up after each slam.' },
];

export const catalog: Record<string, CatalogEntry> = Object.fromEntries(
  entries.map((e) => [e.id, e]),
);

export const CATEGORY_LABELS: Record<PartCategory, string> = {
  material: 'Building material',
  farming: 'Farming',
  mechanical: 'Mechanical',
  logic: 'Logic & sensors',
};
