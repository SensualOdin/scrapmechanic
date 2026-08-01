import type { BuildSpec, BuildType, BuildSize, Feature } from './types';

const VEHICLE_WORDS = /\b(truck|car|vehicle|rover|buggy|van|hauler)\b/;
const FARM_WORDS = /\b(farm|crop|crops|garden|potato(es)?|carrot|tomato|wheat|greenhouse)\b/;
const BASE_WORDS = /\b(base|house|shelter|fort|fortress|bunker|outpost|home)\b/;
const WINDMILL_WORDS = /\b(windmill|wind\s?mill|wind\s?turbine|pinwheel)\b/;
const WALKER_WORDS = /\b(walker|mech|spider|strider)\b/;
const MINER_WORDS = /\b(miner|mining|drill\s?rig|excavator|tunneler|underground)\b/;
const TOWER_WORDS = /\b(watch\s?tower|guard\s?tower|turret\s?tower|sentry|tower)\b/;
const DEFENSE_WORDS =
  /\b(defen[cs]e|defen[cs]es|defend(ed|ing)?|protect(ed|ion)?|raid|raids|turrets?|spudguns?|wall|walls|moat|crusher|crushers|trap|traps|anti[- ]?bot)\b/;

export function parsePrompt(prompt: string): BuildSpec {
  const p = prompt.toLowerCase();

  let type: BuildType = 'base';
  if (WINDMILL_WORDS.test(p)) type = 'windmill';
  else if (WALKER_WORDS.test(p)) type = 'walker';
  else if (MINER_WORDS.test(p)) type = 'miner';
  else if (VEHICLE_WORDS.test(p)) type = 'vehicle';
  else if (FARM_WORDS.test(p)) type = 'farm';
  else if (TOWER_WORDS.test(p)) type = 'turret';
  else if (BASE_WORDS.test(p)) type = 'base';

  const standalone = type === 'vehicle' || type === 'windmill' || type === 'walker' || type === 'miner' || type === 'turret';
  const defenses = !standalone && (DEFENSE_WORDS.test(p) || type === 'base');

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
    if (/\b(turrets?|spudguns?|guns?)\b/.test(p) || TOWER_WORDS.test(p) || raidLevel >= 6) {
      features.push('turrets');
    }
  }

  const spec: BuildSpec = { type, defenses, raidLevel, size, features };

  if (type === 'farm' && /\b(greenhouse|covered|glass\s?roof|enclosed|indoor)\b/.test(p)) {
    spec.covered = true;
  }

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
  switch (spec.type) {
    case 'vehicle':
      lines.push(`Vehicle: ${spec.vehicle?.wheels ?? 4}-wheel ${spec.vehicle?.bed ? 'truck with cargo bed' : 'car'}`);
      lines.push(`Size: ${spec.size}`);
      return lines;
    case 'windmill':
      lines.push('Windmill — four-sail kinetic build');
      lines.push(`Size: ${spec.size}`);
      return lines;
    case 'walker':
      lines.push('Walker mech — four legs, controller-driven trot gait');
      lines.push(`Size: ${spec.size}`);
      return lines;
    case 'miner':
      lines.push('Underground mining rig — sticky wheels + twin plasma drills');
      lines.push(`Size: ${spec.size}`);
      return lines;
    case 'turret':
      lines.push('Guard tower — sweeping spudgun battery with a sensor ring');
      lines.push(`Size: ${spec.size}`);
      return lines;
  }
  lines.push(spec.type === 'farm' ? (spec.covered ? 'Greenhouse farm build' : 'Farm build') : 'Base build');
  lines.push(`Size: ${spec.size}`);
  if (spec.defenses) {
    lines.push(`Defended for raid level ${spec.raidLevel}${spec.raidLevel >= 7 ? ' (Farmbot-capable raids)' : ' (no Farmbots at this level)'}`);
    lines.push(`Defenses: ${spec.features.join(', ') || 'walls only'}`);
  } else {
    lines.push('No defenses requested');
  }
  return lines;
}
