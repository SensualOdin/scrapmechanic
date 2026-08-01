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
    for (const prompt of ['farm with defenses', 'small starter base']) {
      const build = compose(parsePrompt(prompt));
      const walls = build.parts.filter(
        (p) => (p.catalogId === 'concrete' || p.catalogId === 'wood') && p.pos[1] === 0 && p.size[1] >= 5,
      );
      expect(walls.length, prompt).toBeGreaterThan(0);
      expect(Math.max(...walls.map((w) => w.size[1]))).toBeGreaterThanOrEqual(MIN_WALL_HEIGHT);
    }
  });

  it('starter builds stay cheap: wood walls, no drills/pistons/crushers', () => {
    const spec = parsePrompt('small starter base');
    expect(spec.raidLevel).toBeLessThanOrEqual(3);
    const build = compose(spec);
    for (const banned of ['drill', 'piston', 'suspension', 'sensor', 'logic', 'timer', 'concrete']) {
      expect(build.parts.some((p) => p.catalogId === banned), banned).toBe(false);
    }
    expect(build.parts.some((p) => p.catalogId === 'wood')).toBe(true);
  });

  it('mid-tier defense uses a small gate funnel, not a full drill ring', () => {
    const build = compose(parsePrompt('farm with defenses'));
    const drills = build.parts.filter((p) => p.catalogId === 'drill');
    expect(drills.length).toBeGreaterThan(0);
    expect(drills.length).toBeLessThanOrEqual(12);
  });

  it('includes crusher trap and wiring only at raid level 7+', () => {
    const high = compose(parsePrompt('farm with defenses raid level 8'));
    expect(high.parts.some((p) => p.catalogId === 'suspension')).toBe(true);
    expect(high.wiring.map((w) => w.note).join(' ')).toMatch(/NOR/);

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

  it('every wiring endpoint resolves to a real part with a unique id', () => {
    for (const prompt of [
      'raid level 8 farm with crushers moat and turrets',
      '6 wheel truck',
      'walker mech',
      'windmill',
      'guard tower',
      'underground mining rig',
    ]) {
      const build = compose(parsePrompt(prompt));
      const ids = build.parts.map((p) => p.id).filter((id): id is string => !!id);
      expect(new Set(ids).size, `duplicate part ids in "${prompt}"`).toBe(ids.length);
      const idSet = new Set(ids);
      for (const step of build.wiring) {
        for (const id of [...step.from, ...step.to]) {
          expect(idSet.has(id), `"${prompt}" wiring references missing part ${id}`).toBe(true);
        }
      }
      // connections fully cover the wiring fan-in × fan-out
      const expected = build.wiring.reduce((n, w) => n + w.from.length * w.to.length, 0);
      expect(build.connections.length, prompt).toBe(expected);
    }
  });

  it('vehicle wheel bearings mirror spin by side', () => {
    const build = compose(parsePrompt('a truck'));
    const left = build.parts.filter((p) => p.id?.endsWith('-l') && p.catalogId === 'bearing');
    const right = build.parts.filter((p) => p.id?.endsWith('-r') && p.catalogId === 'bearing');
    expect(left.length).toBeGreaterThan(0);
    expect(left.every((p) => p.spin === 'ccw')).toBe(true);
    expect(right.every((p) => p.spin === 'cw')).toBe(true);
  });

  it('walker uses a controller drivetrain with four trot-phased hips', () => {
    const build = compose(parsePrompt('walker mech'));
    const hips = build.parts.filter((p) => p.id?.startsWith('hip-'));
    expect(hips).toHaveLength(4);
    expect(hips.filter((p) => p.spin === 'cw')).toHaveLength(2);
    expect(hips.filter((p) => p.spin === 'ccw')).toHaveLength(2);
    expect(build.parts.some((p) => p.catalogId === 'engine')).toBe(false); // controller IS the drivetrain
    const ctrlStep = build.wiring.find((w) => w.from.includes('walker-ctrl'));
    expect(ctrlStep?.to).toHaveLength(4);
  });

  it('windmill sails hang off one powered bearing', () => {
    const build = compose(parsePrompt('a windmill'));
    const bearing = build.parts.find((p) => p.id === 'mill-bearing');
    expect(bearing?.spin).toBeDefined();
    expect(build.connections).toContainEqual(
      expect.objectContaining({ from: 'mill-engine', to: 'mill-bearing', kind: 'power' }),
    );
  });

  it('greenhouse farms add a glass canopy', () => {
    const covered = compose(parsePrompt('greenhouse farm with defenses'));
    expect(covered.spec.covered).toBe(true);
    expect(covered.parts.some((p) => p.catalogId === 'glass')).toBe(true);

    const open = compose(parsePrompt('farm with defenses'));
    expect(open.parts.some((p) => p.catalogId === 'glass')).toBe(false);
  });

  it('turret feature mounts spudguns on the wall at tier 2+', () => {
    const build = compose(parsePrompt('farm with turret defenses raid level 6'));
    expect(build.parts.filter((p) => p.catalogId === 'spudgun').length).toBeGreaterThan(0);

    const starter = compose(parsePrompt('small starter farm with turret defenses'));
    expect(starter.parts.some((p) => p.catalogId === 'spudgun')).toBe(false);
  });

  it('mining rig rides sticky wheels with counter-rotating plasma drills', () => {
    const build = compose(parsePrompt('underground mining rig'));
    expect(build.parts.filter((p) => p.catalogId === 'stickywheel')).toHaveLength(6);
    const drills = build.parts.filter((p) => p.catalogId === 'plasmadrill');
    expect(drills).toHaveLength(2);
    expect(new Set(drills.map((d) => d.spin)).size).toBe(2); // counter-rotating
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
