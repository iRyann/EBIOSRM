import type {
  AttackPath,
  EbiosData,
  OperationalScenario,
  Risk,
  RiskLevel,
  Scales,
  Srov,
  Stakeholder,
  StrategicScenario,
} from './schema';

/* ---------- Atelier 2 : pertinence SR/OV ---------- */

/**
 * Pertinence calculée à partir de la motivation, des ressources et de
 * l'activité (moyenne des critères cotés, ramenée sur l'échelle de
 * pertinence). Le guide ne prescrit pas de formule : cette proposition
 * reproduit les cotations de l'exemple p. 39 et reste surchargeable.
 */
export function computedRelevance(s: Pick<Srov, 'motivation' | 'resources' | 'activity'>, scales: Scales): number | null {
  const vals = [s.motivation, s.resources, s.activity].filter((v): v is number => v != null);
  if (!vals.length) return null;
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length; // 1..4
  const n = scales.relevance.length; // 3 par défaut
  const maxIn = Math.max(...scales.motivation.map((l) => l.value), 4);
  // Découpage régulier de [1, maxIn] en n classes.
  const step = (maxIn - 1) / n;
  const idx = Math.min(n - 1, Math.floor((mean - 1) / step + 1e-9));
  return scales.relevance[idx]?.value ?? null;
}

export function relevance(s: Srov, scales: Scales): number | null {
  return s.relevanceOverride ?? computedRelevance(s, scales);
}

export function isRetained(s: Srov): boolean {
  return s.status === 'priority';
}

/* ---------- Atelier 3 : dangerosité des parties prenantes ---------- */

export interface ThreatScore {
  exposure: number;
  reliability: number;
  threat: number;
}

type ThreatCriteria = Pick<Stakeholder, 'dependency' | 'penetration' | 'maturity' | 'trust'>;

/** Dangerosité = (Dépendance × Pénétration) / (Maturité cyber × Confiance). */
export function threatScore(s: ThreatCriteria): ThreatScore | null {
  const { dependency: d, penetration: p, maturity: m, trust: c } = s;
  if (d == null || p == null || m == null || c == null || m * c === 0) return null;
  return { exposure: d * p, reliability: m * c, threat: (d * p) / (m * c) };
}

export type ThreatZone = 'out' | 'watch' | 'control' | 'danger';

export function threatZone(threat: number, t: Scales['threatThresholds']): ThreatZone {
  if (threat >= t.danger) return 'danger';
  if (threat >= t.control) return 'control';
  if (threat >= t.watch) return 'watch';
  return 'out';
}

/** Critères résiduels : seules les mesures effectivement mises en œuvre comptent (note 26 p. 53). */
export function residualThreat(data: EbiosData, s: Stakeholder): ThreatScore | null {
  const crit: ThreatCriteria = { dependency: s.dependency, penetration: s.penetration, maturity: s.maturity, trust: s.trust };
  for (const m of data.ecosystemMeasures) {
    if (m.stakeholderId !== s.id || !m.implemented) continue;
    for (const k of ['dependency', 'penetration', 'maturity', 'trust'] as const) {
      const v = m.residual[k];
      if (v != null) crit[k] = v;
    }
  }
  return threatScore(crit);
}

/** Valeur théorique maximale de dangerosité, pour l'échelle des cartographies. */
export function maxThreat(scales: Scales): number {
  const top = (a: { value: number }[]) => Math.max(...a.map((l) => l.value));
  const bottom = (a: { value: number }[]) => Math.min(...a.map((l) => l.value));
  return (top(scales.dependency) * top(scales.penetration)) / (bottom(scales.maturity) * bottom(scales.trust));
}

/* ---------- Gravité ---------- */

export function maxGravity(data: EbiosData, fearedEventIds: string[]): number | null {
  let g: number | null = null;
  for (const id of fearedEventIds) {
    const fe = data.fearedEvents.find((f) => f.id === id);
    if (fe?.gravity != null && (g == null || fe.gravity > g)) g = fe.gravity;
  }
  return g;
}

/** Gravité d'un chemin : ER du chemin, à défaut ER associés au SR/OV (p. 49). */
export function pathGravity(data: EbiosData, scenario: StrategicScenario, path: AttackPath): number | null {
  const own = maxGravity(data, path.fearedEventIds);
  if (own != null) return own;
  const srov = data.srovs.find((s) => s.id === scenario.srovId);
  return srov ? maxGravity(data, srov.fearedEventIds) : null;
}

export function scenarioGravity(data: EbiosData, scenario: StrategicScenario): number | null {
  let g: number | null = null;
  for (const p of scenario.paths) {
    const pg = pathGravity(data, scenario, p);
    if (pg != null && (g == null || pg > g)) g = pg;
  }
  if (g == null) {
    const srov = data.srovs.find((s) => s.id === scenario.srovId);
    g = srov ? maxGravity(data, srov.fearedEventIds) : null;
  }
  return g;
}

/* ---------- Atelier 4 : vraisemblance ---------- */

export interface LikelihoodResult {
  /** Vraisemblance cumulée de chaque action (null si incomplète). */
  values: Map<string, number | null>;
  /** Vraisemblance globale du mode opératoire de moindre effort. */
  global: number | null;
  /** Actions et liens du mode opératoire de moindre effort. */
  bestActions: Set<string>;
  bestLinks: Set<string>;
  hasCycle: boolean;
}

/**
 * Propagation des vraisemblances élémentaires dans le graphe d'attaque :
 * - le long d'une séquence, la vraisemblance cumulée est le minimum (maillon le plus difficile) ;
 * - à l'entrée d'une action « OU », on retient la meilleure option pour l'attaquant (maximum) ;
 * - à l'entrée d'une action « ET », toutes les branches sont nécessaires (minimum).
 * La vraisemblance globale est le maximum sur les actions finales (mode opératoire de moindre effort).
 */
export function propagateLikelihood(sc: Pick<OperationalScenario, 'actions' | 'links'>): LikelihoodResult {
  const byId = new Map(sc.actions.map((a) => [a.id, a]));
  const links = sc.links.filter((l) => byId.has(l.from) && byId.has(l.to) && l.from !== l.to);
  const incoming = new Map<string, typeof links>();
  const outgoing = new Map<string, number>();
  for (const l of links) {
    incoming.set(l.to, [...(incoming.get(l.to) ?? []), l]);
    outgoing.set(l.from, (outgoing.get(l.from) ?? 0) + 1);
  }
  const values = new Map<string, number | null>();
  const visiting = new Set<string>();
  let hasCycle = false;

  const visit = (id: string): number | null => {
    if (values.has(id)) return values.get(id)!;
    if (visiting.has(id)) {
      hasCycle = true;
      return null;
    }
    visiting.add(id);
    const a = byId.get(id)!;
    const ins = (incoming.get(id) ?? []).map((l) => visit(l.from));
    let upstream: number | null;
    if (!ins.length) upstream = Number.POSITIVE_INFINITY;
    else if (a.join === 'and') upstream = ins.some((v) => v == null) ? null : Math.min(...(ins as number[]));
    else {
      const known = ins.filter((v): v is number => v != null);
      upstream = known.length ? Math.max(...known) : null;
    }
    const v = upstream == null || a.likelihood == null ? null : Math.min(upstream, a.likelihood);
    visiting.delete(id);
    values.set(id, v);
    return v;
  };
  sc.actions.forEach((a) => visit(a.id));

  const finals = sc.actions.filter((a) => !outgoing.get(a.id));
  let global: number | null = null;
  let bestFinal: string | undefined;
  for (const f of finals) {
    const v = values.get(f.id) ?? null;
    if (v != null && (global == null || v > global)) {
      global = v;
      bestFinal = f.id;
    }
  }

  const bestActions = new Set<string>();
  const bestLinks = new Set<string>();
  const trace = (id: string) => {
    if (bestActions.has(id)) return;
    bestActions.add(id);
    const ins = incoming.get(id) ?? [];
    if (!ins.length) return;
    const a = byId.get(id)!;
    if (a.join === 'and') {
      ins.forEach((l) => {
        bestLinks.add(l.id);
        trace(l.from);
      });
    } else {
      let best: (typeof ins)[number] | undefined;
      for (const l of ins) {
        const v = values.get(l.from) ?? null;
        if (v != null && (!best || v > (values.get(best.from) ?? -1))) best = l;
      }
      if (best) {
        bestLinks.add(best.id);
        trace(best.from);
      }
    }
  };
  if (bestFinal) trace(bestFinal);

  return { values, global, bestActions, bestLinks, hasCycle };
}

/** Vraisemblance retenue d'un scénario opérationnel. */
export function scenarioLikelihood(sc: OperationalScenario): number | null {
  if (sc.likelihoodOverride != null) return sc.likelihoodOverride;
  if (sc.method === 'express') return sc.expressLikelihood;
  return propagateLikelihood(sc).global;
}

/* ---------- Atelier 5 : risques ---------- */

export function riskLevel(gravity: number | null, likelihood: number | null, scales: Scales): RiskLevel | null {
  if (gravity == null || likelihood == null) return null;
  return scales.riskMatrix[gravity - 1]?.[likelihood - 1] ?? null;
}

export interface PathRef {
  scenario: StrategicScenario;
  path: AttackPath;
}

export function allPaths(data: EbiosData): PathRef[] {
  return data.strategicScenarios.flatMap((scenario) => scenario.paths.map((path) => ({ scenario, path })));
}

export function findPath(data: EbiosData, pathId: string): PathRef | undefined {
  return allPaths(data).find((r) => r.path.id === pathId);
}

export interface RiskRow {
  risk: Risk;
  scenario: StrategicScenario;
  path: AttackPath;
  srov?: Srov;
  operational?: OperationalScenario;
  gravity: number | null;
  likelihood: number | null;
  level: RiskLevel | null;
  residualGravity: number | null;
  residualLikelihood: number | null;
  residualLevel: RiskLevel | null;
}

/**
 * Un scénario de risque = un chemin d'attaque retenu et son scénario
 * opérationnel (p. 10). Sans atelier 4, la pertinence du SR/OV peut servir
 * d'indicateur de vraisemblance (p. 49) : elle n'est utilisée que si
 * `fallbackToRelevance` est vrai.
 */
export function riskRows(data: EbiosData, fallbackToRelevance = false): RiskRow[] {
  const rows: RiskRow[] = [];
  for (const risk of data.risks) {
    const ref = findPath(data, risk.attackPathId);
    if (!ref) continue;
    const srov = data.srovs.find((s) => s.id === ref.scenario.srovId);
    const operational = data.operationalScenarios.find((o) => o.attackPathId === ref.path.id);
    const gravity = pathGravity(data, ref.scenario, ref.path);
    let likelihood = operational ? scenarioLikelihood(operational) : null;
    if (likelihood == null && fallbackToRelevance && srov) likelihood = relevance(srov, data.scales);
    const residualGravity = risk.residualGravity ?? gravity;
    const residualLikelihood = risk.residualLikelihood ?? likelihood;
    rows.push({
      risk,
      scenario: ref.scenario,
      path: ref.path,
      srov,
      operational,
      gravity,
      likelihood,
      level: riskLevel(gravity, likelihood, data.scales),
      residualGravity,
      residualLikelihood,
      residualLevel: riskLevel(residualGravity, residualLikelihood, data.scales),
    });
  }
  return rows;
}

export function riskLabel(row: Pick<RiskRow, 'risk' | 'path' | 'srov'>): string {
  if (row.risk.label) return row.risk.label;
  const base = row.path.label || 'Chemin d’attaque sans libellé';
  return row.srov?.source ? `${row.srov.source} — ${base}` : base;
}

/** Couverture des ER par les scénarios de risque (matrice p. 73). */
export function fearedEventCoverage(data: EbiosData): Map<string, string[]> {
  const cov = new Map<string, string[]>(data.fearedEvents.map((f) => [f.id, []]));
  for (const row of riskRows(data)) {
    const feIds = row.path.fearedEventIds.length ? row.path.fearedEventIds : (row.srov?.fearedEventIds ?? []);
    for (const fe of feIds) cov.get(fe)?.push(row.risk.id);
  }
  return cov;
}
