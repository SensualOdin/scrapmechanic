import type { BuildSpec, BuildType, BuildSize, Feature } from './types';

const VEHICLE_WORDS = /\b(truck|car|vehicle|rover|buggy|van|hauler)\b/;
const FARM_WORDS = /\b(farm|crop|crops|garden|potato(es)?|carrot|tomato|wheat|greenhouse)\b/;
const BASE_WORDS = /\b(base|house|shelter|fort|fortress|bunker|outpost|home)\b/;
const DEFENSE_WORDS =
  /\b(defen[cs]e|defen[cs]es|defend|protect(ed|ion)?|raid|raids|turret|wall|walls|moat|crusher|crushers|trap|traps|anti[- ]?bot)\b/;

export function parsePrompt(prompt: string): BuildSpec {
  const p = prompt.toLowerCase();

  let type: BuildType = 'base';
  if (VEHICLE_WORDS.test(p)) type = 'vehicle';
  else if (FARM_WORDS.test(p)) type = 'farm';
  else if (BASE_WORDS.test(p)) type = 'base';

  const defenses = type !== 'vehicle' && (DEFENSE_WORDS.test(p) || type === 'base');

  const starter = /\b(starter|beginner|early[- ]?game|cheap|budget)\b/.test(p);

  let raidLevel = starter ? 2 : 5;
  const levelMatch = p.match(/(?:raid\s*)?(?:level|tier|lvl)\s*(\d{1,2})/);
  if (levelMatch) raidLevel = Math.min(10, Math.max(1, parseInt(levelMatch[1], 10)));

  let size: BuildSize = 'medium';
  if (/\b(small|tiny|mini|starter)\b/.test(p)) size = 'small';
  else if (/\b(big|large|huge|massive|mega)\b/.test(p)) size = 'large';

  const features: Feature[] = [];
  if (defenses) {
    features.push('gate');
    if (/\bmoat\b/.test(p) || /\bdrill/.test(p) || raidLevel >= 5) features.push('moat');
    if (/\bcrusher/.test(p) || raidLevel >= 7) features.push('crushers');
  }

  const spec: BuildSpec = { type, defenses, raidLevel, size, features };

  if (type === 'vehicle') {
    const six = /\b(6|six)[- ]?wheel/.test(p);
    const bed = /\b(bed|cargo|flatbed|hauler|dump)\b/.test(p) || /\btruck\b/.test(p);
    spec.vehicle = { wheels: six ? 6 : 4, bed };
  }

  return spec;
}

/** Human-readable summary of what the parser understood. */
export function describeSpec(spec: BuildSpec): string[] {
  const lines: string[] = [];
  if (spec.type === 'vehicle') {
    lines.push(`Vehicle: ${spec.vehicle?.wheels ?? 4}-wheel ${spec.vehicle?.bed ? 'truck with cargo bed' : 'car'}`);
    lines.push(`Size: ${spec.size}`);
    return lines;
  }
  lines.push(spec.type === 'farm' ? 'Farm build' : 'Base build');
  lines.push(`Size: ${spec.size}`);
  if (spec.defenses) {
    lines.push(`Defended for raid level ${spec.raidLevel}${spec.raidLevel >= 7 ? ' (Farmbot-capable raids)' : ' (no Farmbots at this level)'}`);
    lines.push(`Defenses: ${spec.features.join(', ') || 'walls only'}`);
  } else {
    lines.push('No defenses requested');
  }
  return lines;
}
