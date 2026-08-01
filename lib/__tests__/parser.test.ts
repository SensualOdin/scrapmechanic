import { describe, expect, it } from 'vitest';
import { parsePrompt } from '../parser';

describe('parsePrompt', () => {
  it('parses a defended farm', () => {
    const spec = parsePrompt('farm with base defences to defend against the robots');
    expect(spec.type).toBe('farm');
    expect(spec.defenses).toBe(true);
    expect(spec.features).toContain('gate');
  });

  it('parses a truck with bed', () => {
    const spec = parsePrompt('a truck');
    expect(spec.type).toBe('vehicle');
    expect(spec.vehicle).toEqual({ wheels: 4, bed: true });
    expect(spec.defenses).toBe(false);
  });

  it('parses six wheels', () => {
    expect(parsePrompt('big 6 wheel hauler').vehicle?.wheels).toBe(6);
    expect(parsePrompt('six-wheel truck').vehicle?.wheels).toBe(6);
  });

  it('reads raid level and clamps to 1-10', () => {
    expect(parsePrompt('farm with walls for raid level 8').raidLevel).toBe(8);
    expect(parsePrompt('farm defense level 55').raidLevel).toBe(10);
  });

  it('adds crushers at raid level 7+', () => {
    expect(parsePrompt('farm with defenses raid level 7').features).toContain('crushers');
    expect(parsePrompt('farm with defenses raid level 5').features).not.toContain('crushers');
  });

  it('reads size words', () => {
    expect(parsePrompt('small starter farm with walls').size).toBe('small');
    expect(parsePrompt('massive fortress base').size).toBe('large');
  });

  it('falls back to base for unknown prompts', () => {
    expect(parsePrompt('something something').type).toBe('base');
  });

  it('recognizes the creative build types', () => {
    expect(parsePrompt('a windmill for my farm').type).toBe('windmill');
    expect(parsePrompt('four leg walker mech').type).toBe('walker');
    expect(parsePrompt('underground mining rig').type).toBe('miner');
    expect(parsePrompt('mining truck').type).toBe('miner'); // miner outranks vehicle
    expect(parsePrompt('guard tower').type).toBe('turret');
  });

  it('greenhouse marks a farm as covered', () => {
    const spec = parsePrompt('greenhouse with defenses');
    expect(spec.type).toBe('farm');
    expect(spec.covered).toBe(true);
    expect(parsePrompt('farm with defenses').covered).toBeUndefined();
  });

  it('adds the turrets feature from keywords or raid level 6+', () => {
    expect(parsePrompt('farm defended by spudgun turrets').features).toContain('turrets');
    expect(parsePrompt('greenhouse farm with turrets').defenses).toBe(true); // plural alone implies defenses
    expect(parsePrompt('farm with defenses raid level 6').features).toContain('turrets');
    expect(parsePrompt('farm with defenses raid level 4').features).not.toContain('turrets');
  });
});
