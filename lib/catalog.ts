import type { CatalogEntry } from './types';

const entries: CatalogEntry[] = [
  { id: 'concrete', name: 'Concrete Block', color: '#8f9296', shape: 'block', countBlocks: true },
  { id: 'metal', name: 'Metal Block', color: '#6e7d8c', shape: 'block', countBlocks: true },
  { id: 'wood', name: 'Wood Block', color: '#a9743f', shape: 'block', countBlocks: true },
  { id: 'beam', name: 'Metal Beam', color: '#4f5a66', shape: 'block', countBlocks: true },
  { id: 'soil', name: 'Soil Plot', color: '#5b4228', shape: 'block', countBlocks: true },
  { id: 'crop', name: 'Planted Crop', color: '#4d9b3a', shape: 'block', countBlocks: true },
  { id: 'water', name: 'Water Container', color: '#3a78b8', shape: 'block', countBlocks: false },
  { id: 'drill', name: 'Drill', color: '#d8722c', shape: 'cylinder', countBlocks: false },
  { id: 'sensor', name: 'Sensor', color: '#e0c23a', shape: 'block', countBlocks: false },
  { id: 'logic', name: 'Logic Gate', color: '#3ac2c9', shape: 'block', countBlocks: false },
  { id: 'timer', name: 'Timer', color: '#9a5bd6', shape: 'block', countBlocks: false },
  { id: 'suspension', name: 'Sport Suspension', color: '#c93a3a', shape: 'block', countBlocks: false },
  { id: 'piston', name: 'Piston', color: '#c98a3a', shape: 'block', countBlocks: false },
  { id: 'controller', name: 'Controller', color: '#3a5fc9', shape: 'block', countBlocks: false },
  { id: 'bearing', name: 'Bearing', color: '#d9d9d9', shape: 'cylinder', countBlocks: false },
  { id: 'wheel', name: 'Big Wheel', color: '#2b2b2b', shape: 'cylinder', countBlocks: false },
  { id: 'engine', name: 'Gas Engine', color: '#b8b23a', shape: 'block', countBlocks: false },
  { id: 'seat', name: 'Driver Seat', color: '#7a3ac9', shape: 'block', countBlocks: false },
  { id: 'glass', name: 'Glass Block', color: '#bcd8e8', shape: 'block', countBlocks: true },
];

export const catalog: Record<string, CatalogEntry> = Object.fromEntries(
  entries.map((e) => [e.id, e]),
);
