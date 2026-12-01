import type { RiskLevel } from '../../figures/RiskMatrix';
import { KILL_CHAINS } from './defaults';
import type { AttackRoute, FearedEvent, OberiskData, OperationalScenario, Pair, Risk, Stakeholder } from './schema';

/** Ramène une position continue (0-100) à un niveau 1-4. */
export function positionToLevel(p: number): number {
  return Math.min(4, Math.floor(p / 25) + 1);
}

export function feLabel(d: OberiskData, fe: FearedEvent): string {
  if (fe.label) return fe.label;
  const a = d.businessAssets.find((x) => x.id === fe.assetId);
  return `¬${fe.criterion} ${a?.name || 'valeur métier'}`;
}

/** Sévérité d'un ER : l'impact le plus haut placé sur l'axe de sévérité. */
export function feSeverityPosition(d: OberiskData, feId: string): number | null {
  const pos = d.impacts.filter((i) => i.fearedEventIds.includes(feId)).map((i) => i.severity);
  return pos.length ? Math.max(...pos) : null;
}

export function feSeverity(d: OberiskData, feId: string): number | null {
  const p = feSeverityPosition(d, feId);
  return p == null ? null : positionToLevel(p);
}

export function pairOf(d: OberiskData, route: AttackRoute): Pair | undefined {
  return d.pairs.find((p) => p.id === route.pairId);
}

export function routeCode(d: OberiskData, route: AttackRoute): string {
  return `${pairOf(d, route)?.code || 'R?'}${route.suffix}`;
}

export function routeSeverity(d: OberiskData, route: AttackRoute): number | null {
  const s = route.fearedEventIds.map((id) => feSeverity(d, id)).filter((x): x is number => x != null);
  return s.length ? Math.max(...s) : null;
}

/* ---------- Écosystème ---------- */

export function effectiveExposure(s: Stakeholder): number {
  return s.dependency != null && s.penetration != null ? s.dependency * s.penetration : s.exposure;
}

export function effectiveReliability(s: Stakeholder): number {
  return s.maturity != null && s.trust != null ? s.maturity * s.trust : s.reliability;
}

export function danger(exposure: number, reliability: number): number {
  return exposure / reliability;
}

export type Zone = 'out' | 'watch' | 'control' | 'danger';

export function zoneOf(value: number, t: { watch: number; control: number; danger: number }): Zone {
  if (value >= t.danger) return 'danger';
  if (value >= t.control) return 'control';
  if (value >= t.watch) return 'watch';
  return 'out';
}

export function stakeholderZone(d: OberiskData, s: Stakeholder, residual = false): Zone {
  const e = residual && s.residualExposure != null ? s.residualExposure : effectiveExposure(s);
  const r = residual && s.residualReliability != null ? s.residualReliability : effectiveReliability(s);
  return zoneOf(danger(e, r), d.scales.threatThresholds);
}

/* ---------- Vraisemblance ---------- */

export function phaseLabels(sc: Pick<OperationalScenario, 'model'>): readonly string[] {
  return KILL_CHAINS[sc.model];
}

/**
 * Vraisemblance cumulée de gauche à droite de la kill chain : à chaque phase,
 * le niveau cumulé est le minimum des phases franchies. Les phases sans action
 * ni cotation sont ignorées (ex. pas de mouvement latéral nécessaire).
 */
export function cumulativeLikelihood(sc: OperationalScenario): { cumulative: (number | null)[]; overall: number | null } {
  const labels = phaseLabels(sc);
  const cumulative: (number | null)[] = [];
  let cur: number | null | undefined = undefined;
  let broken = false;
  labels.forEach((_, i) => {
    const ph = sc.phases[i];
    const used = (ph?.likelihood ?? null) != null || sc.actions.some((a) => a.phase === i);
    if (!used) {
      cumulative.push(cur ?? null);
      return;
    }
    const v = ph?.likelihood ?? null;
    if (v == null) broken = true;
    cur = broken ? null : cur === undefined ? v : Math.min(cur!, v!);
    cumulative.push(cur);
  });
  return { cumulative, overall: broken || cur === undefined ? null : cur };
}

export function operationalLikelihood(sc: OperationalScenario): number | null {
  return sc.likelihoodOverride ?? cumulativeLikelihood(sc).overall;
}

export function hypothesesLikelihood(d: OberiskData, route: AttackRoute): number | null {
  const v = route.hypothesisIds.map((id) => d.hypotheses.find((h) => h.id === id)?.likelihood ?? null).filter((x): x is number => x != null);
  return v.length ? Math.min(...v) : null;
}

export function originLikelihood(d: OberiskData, route: AttackRoute): number | null {
  const o = d.riskOrigins.find((r) => r.id === pairOf(d, route)?.originId);
  return o ? positionToLevel(o.likelihood) : null;
}

export interface LikelihoodBreakdown {
  origin: number | null;
  hypotheses: number | null;
  operational: number | null;
  suggested: number | null;
}

/**
 * Vraisemblance d'un scénario de risque (guide Obérisk § 3.5) : elle tient
 * compte de la vraisemblance de passage à l'acte de la source de risque,
 * de celle des hypothèses sur l'écosystème et de celle du scénario
 * opérationnel. Proposition : le minimum des éléments disponibles.
 */
export function likelihoodBreakdown(d: OberiskData, route: AttackRoute): LikelihoodBreakdown {
  const op = d.operationalScenarios.find((o) => o.routeId === route.id);
  const origin = originLikelihood(d, route);
  const hypotheses = hypothesesLikelihood(d, route);
  const operational = op ? operationalLikelihood(op) : null;
  const known = [origin, hypotheses, operational].filter((x): x is number => x != null);
  return { origin, hypotheses, operational, suggested: operational == null ? null : Math.min(...known) };
}

export function riskLevel(d: OberiskData, g: number | null, v: number | null): RiskLevel | null {
  if (g == null || v == null) return null;
  return d.scales.riskMatrix[g - 1]?.[v - 1] ?? null;
}

export interface RiskRow {
  risk: Risk;
  route: AttackRoute;
  pair?: Pair;
  code: string;
  residualCode: string;
  severity: number | null;
  likelihood: number | null;
  level: RiskLevel | null;
  residualSeverity: number | null;
  residualLikelihood: number | null;
  residualLevel: RiskLevel | null;
  breakdown: LikelihoodBreakdown;
}

export function riskRows(d: OberiskData): RiskRow[] {
  const rows: RiskRow[] = [];
  for (const risk of d.risks) {
    const route = d.routes.find((r) => r.id === risk.routeId);
    if (!route) continue;
    const code = routeCode(d, route);
    const severity = routeSeverity(d, route);
    const breakdown = likelihoodBreakdown(d, route);
    const likelihood = risk.likelihoodOverride ?? breakdown.suggested;
    const accepted = risk.treatment === 'accept';
    const residualSeverity = risk.residualSeverity ?? severity;
    const residualLikelihood = risk.residualLikelihood ?? likelihood;
    rows.push({
      risk,
      route,
      pair: pairOf(d, route),
      code,
      residualCode: accepted ? code : risk.residualCode || `R${code}`,
      severity,
      likelihood,
      level: riskLevel(d, severity, likelihood),
      residualSeverity,
      residualLikelihood,
      residualLevel: riskLevel(d, residualSeverity, residualLikelihood),
      breakdown,
    });
  }
  return rows.sort((a, b) => a.code.localeCompare(b.code, 'fr', { numeric: true }));
}
