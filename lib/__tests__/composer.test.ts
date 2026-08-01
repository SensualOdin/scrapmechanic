import { describe, expect, it } from 'vitest';
import { compose } from '../composer';
import { parsePrompt } from '../parser';
import { MIN_WALL_HEIGHT } from '../modules';
import { catalog } from '../catalog';

describe('compose', () => {
  it('every part references a real catalog entry', () => {
    for (const prompt of ['farm with defenses', 'a truck', 'big base level 8', 'small farm']) {
      for (const p of compose(parsePrompt(prompt)).parts) {
        expect(catalog[p.catalogId], `unknown part ${p.catalogId}`).toBeDefined();
      }
    }
  });

  it('defended builds have walls at least 7 high', () => {
    const build = compose(parsePrompt('farm with defenses'));
    const walls = build.parts.filter((p) => p.catalogId === 'concrete' && p.pos[1] === 0);
    expect(walls.length).toBeGreaterThan(0);
    for (const w of walls) expect(w.size[1]).toBeGreaterThanOrEqual(MIN_WALL_HEIGHT);
  });

  it('includes crusher trap and wiring only at raid level 7+', () => {
    const high = compose(parsePrompt('farm with defenses raid level 8'));
    expect(high.parts.some((p) => p.catalogId === 'suspension')).toBe(true);
    expect(high.wiring.join(' ')).toMatch(/NOR/);

    const low = compose(parsePrompt('farm with defenses raid level 5'));
    expect(low.parts.some((p) => p.catalogId === 'suspension')).toBe(false);
  });

  it('vehicle has wheels matching spec and no defenses', () => {
    const build = compose(parsePrompt('6 wheel truck'));
    expect(build.parts.filter((p) => p.catalogId === 'wheel')).toHaveLength(6);
    expect(build.parts.some((p) => p.catalogId === 'concrete')).toBe(false);
  });

  it('BOM counts blocks by volume and components by unit', () => {
    const build = compose(parsePrompt('a truck'));
    const wheels = build.bom.find((l) => l.catalogId === 'wheel');
    expect(wheels?.count).toBe(4);
    const beams = build.bom.find((l) => l.catalogId === 'beam');
    expect(beams && beams.count).toBeGreaterThan(4); // counted by volume
  });

  it('farm crops sit above their soil plots', () => {
    const build = compose(parsePrompt('small farm'));
    const soil = build.parts.filter((p) => p.catalogId === 'soil');
    const crops = build.parts.filter((p) => p.catalogId === 'crop');
    expect(soil.length).toBe(crops.length);
    for (const c of crops) {
      expect(soil.some((s) => s.pos[0] === c.pos[0] && s.pos[2] === c.pos[2] && s.pos[1] === c.pos[1] - 1)).toBe(true);
    }
  });
});
