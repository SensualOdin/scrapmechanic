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
});
