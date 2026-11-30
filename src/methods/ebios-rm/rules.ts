import type { Issue } from '../../core/method';
import type { Study } from '../../core/study';
import { allPaths, riskRows, scenarioLikelihood, threatScore } from './calc';
import type { EbiosData } from './schema';

/**
 * Règles de complétude et de cohérence, dérivées des « données de sortie »
 * de chaque atelier du guide v1.5. Elles alimentent la progression,
 * le tableau de bord et les points d'attention du rapport.
 */
export function check(study: Study<EbiosData>): Issue[] {
  const d = study.data;
  const out: Issue[] = [];
  const add = (stepId: string, severity: Issue['severity'], message: string, targetId?: string, ruleId = `${stepId}.${out.length}`) =>
    out.push({ ruleId, stepId, severity, message, targetId });

  // 1.A
  if (!d.framing.objectives.trim()) add('1a', 'error', 'Objectifs de l’étude non renseignés.');
  if (!study.participants.length) add('1a', 'error', 'Aucun participant identifié.');
  if (!d.framing.riskOwnerId) add('1a', 'error', 'Personne qui accepte les risques résiduels non désignée.');
  if (!d.framing.hypotheses.trim() && !d.framing.constraints.trim()) add('1a', 'info', 'Aucune hypothèse ni contrainte formalisée.');

  // 1.B
  if (!d.missions.length) add('1b', 'error', 'Aucune mission recensée.');
  if (!d.businessValues.length) add('1b', 'error', 'Aucune valeur métier recensée.');
  if (d.businessValues.length > 10) add('1b', 'info', `${d.businessValues.length} valeurs métier : 5 à 10 suffisent généralement.`);
  for (const b of d.businessValues) {
    if (!b.owner.trim()) add('1b', 'warning', `Valeur métier « ${b.name || 'sans nom'} » sans propriétaire.`, b.id);
    if (!d.supportingAssets.some((a) => a.businessValueIds.includes(b.id))) add('1b', 'warning', `Valeur métier « ${b.name || 'sans nom'} » sans bien support.`, b.id);
  }

  // 1.C
  if (!d.fearedEvents.length) add('1c', 'error', 'Aucun événement redouté.');
  for (const b of d.businessValues) {
    if (!d.fearedEvents.some((f) => f.businessValueId === b.id)) add('1c', 'warning', `Aucun événement redouté pour « ${b.name || 'sans nom'} ».`, b.id);
  }
  for (const f of d.fearedEvents) {
    if (f.gravity == null) add('1c', 'error', `ER « ${f.label || 'sans libellé'} » sans gravité.`, f.id);
    else if (!f.justification.trim()) add('1c', 'warning', `ER « ${f.label || 'sans libellé'} » : gravité non justifiée.`, f.id);
  }

  // 1.D
  if (!d.baseline.frameworks.length) add('1d', 'error', 'Aucun référentiel du socle de sécurité.');
  for (const f of d.baseline.frameworks) if (f.status === 'unknown') add('1d', 'warning', `Référentiel « ${f.name || 'sans nom'} » non évalué.`, f.id);
  for (const g of d.baseline.gaps) if (!g.justification.trim()) add('1d', 'warning', `Écart « ${g.requirement || g.description || '?'} » non justifié.`, g.id);
  if (!d.baseline.decision) add('1d', 'error', 'Décision de poursuite de l’étude non prise.');

  // 2
  if (!d.srovs.length) add('2a', 'error', 'Aucun couple SR/OV.');
  for (const s of d.srovs) {
    if (s.motivation == null || s.resources == null || s.activity == null) add('2b', 'error', `SR/OV « ${s.source || '?'} / ${s.objective || '?'} » : cotation incomplète.`, s.id);
    else if (!s.justification.trim()) add('2b', 'warning', `SR/OV « ${s.source || '?'} » : cotation non justifiée.`, s.id);
    if (s.status === 'candidate') add('2c', 'error', `SR/OV « ${s.source || '?'} / ${s.objective || '?'} » : décision non prise.`, s.id);
    if (s.status === 'priority' && !s.fearedEventIds.length) add('2c', 'error', `SR/OV retenu « ${s.source || '?'} » sans événement redouté associé.`, s.id);
  }
  const retained = d.srovs.filter((s) => s.status === 'priority');
  if (d.srovs.length && !retained.length) add('2c', 'error', 'Aucun couple SR/OV retenu.');
  const linkedFe = new Set(retained.flatMap((s) => s.fearedEventIds));
  for (const f of d.fearedEvents) if (!linkedFe.has(f.id)) add('2c', 'warning', `ER « ${f.label || '?'} » relié à aucun SR/OV retenu.`, f.id);

  // 3.A
  if (!d.stakeholders.length) add('3a', 'error', 'Aucune partie prenante de l’écosystème.');
  for (const s of d.stakeholders) {
    if (!threatScore(s)) add('3a', 'error', `Partie prenante « ${s.name || '?'} » : cotation incomplète.`, s.id);
    if (s.critical == null) add('3a', 'warning', `Partie prenante « ${s.name || '?'} » : statut critique non décidé.`, s.id);
    if (!s.justification.trim()) add('3a', 'info', `Partie prenante « ${s.name || '?'} » : cotation non justifiée.`, s.id);
  }

  // 3.B
  for (const s of retained) if (!d.strategicScenarios.some((x) => x.srovId === s.id)) add('3b', 'error', `SR/OV retenu « ${s.source || '?'} / ${s.objective || '?'} » sans scénario stratégique.`, s.id);
  for (const sc of d.strategicScenarios) {
    if (!sc.srovId) add('3b', 'error', `Scénario « ${sc.title || '?'} » non rattaché à un SR/OV.`, sc.id);
    if (!sc.paths.length) add('3b', 'error', `Scénario « ${sc.title || '?'} » sans chemin d’attaque.`, sc.id);
    if (sc.paths.length > 3) add('3b', 'info', `Scénario « ${sc.title || '?'} » : ${sc.paths.length} chemins (1 à 3 suffisent généralement).`, sc.id);
    for (const p of sc.paths) if (!p.label.trim()) add('3b', 'warning', 'Chemin d’attaque sans libellé.', sc.id);
  }

  // 3.C
  const critical = d.stakeholders.filter((s) => s.critical);
  for (const s of critical) if (!d.ecosystemMeasures.some((m) => m.stakeholderId === s.id)) add('3c', 'info', `Partie prenante critique « ${s.name || '?'} » sans mesure sur l’écosystème.`, s.id);

  // 4
  const retainedPaths = allPaths(d).filter((r) => r.path.retained);
  const opByPath = new Map(d.operationalScenarios.map((o) => [o.attackPathId, o]));
  if (retainedPaths.length && !d.operationalScenarios.length) add('4a', 'error', 'Aucun scénario opérationnel.');
  for (const r of retainedPaths) if (!opByPath.has(r.path.id)) add('4a', 'info', `Chemin « ${r.path.label || '?'} » sans scénario opérationnel.`, r.scenario.id);
  for (const o of d.operationalScenarios) {
    if (o.method === 'elementary' && !o.actions.length) add('4a', 'error', 'Scénario opérationnel sans action élémentaire.', o.id);
    if (o.method === 'elementary' && o.actions.length && !o.actions.some((a) => a.supportingAssetIds.length)) add('4a', 'warning', 'Scénario opérationnel sans bien support identifié.', o.id);
    if (scenarioLikelihood(o) == null) add('4b', 'error', 'Scénario opérationnel sans vraisemblance.', o.id);
    else if (!o.justification.trim()) add('4b', 'warning', 'Vraisemblance non justifiée.', o.id);
  }

  // 5
  const rows = riskRows(d);
  for (const r of rows) {
    if (r.level == null) add('5a', 'warning', `Risque ${r.risk.code} non évalué (gravité ou vraisemblance manquante).`, r.risk.id);
    if (!r.risk.treatment) add('5b', 'error', `Risque ${r.risk.code} : option de traitement non choisie.`, r.risk.id);
    if ((r.level === 'high' || r.level === 'medium') && !d.measures.some((m) => m.riskIds.includes(r.risk.id)))
      add('5c', 'error', `Risque ${r.risk.code} (${d.scales.acceptance[r.level].label.toLowerCase()}) sans mesure de traitement.`, r.risk.id);
    if (r.residualLevel === 'high') add('5d', 'warning', `Risque ${r.risk.code} : niveau résiduel élevé, décision d’acceptation à formaliser.`, r.risk.id);
  }
  if (rows.length && !d.measures.length) add('5c', 'error', 'Plan de traitement du risque vide.');
  for (const m of d.measures) {
    if (!m.owner.trim()) add('5c', 'warning', `Mesure « ${m.label.slice(0, 40) || '?'} » sans responsable.`, m.id);
    if (!m.dueDate) add('5c', 'warning', `Mesure « ${m.label.slice(0, 40) || '?'} » sans échéance.`, m.id);
  }
  if (rows.length && !d.monitoring.indicators.length) add('5e', 'error', 'Aucun indicateur de pilotage.');
  if (rows.length && !d.monitoring.committee.trim()) add('5e', 'warning', 'Comité de pilotage non défini.');
  if (rows.length && !d.monitoring.triggers.length) add('5f', 'warning', 'Aucun déclencheur de mise à jour.');

  return out;
}
