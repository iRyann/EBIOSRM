import type { Issue } from '../../core/method';
import type { Study } from '../../core/study';
import { feLabel, operationalLikelihood, riskRows, routeCode } from './calc';
import type { OberiskData } from './schema';

/** Contrôles de complétude et conseils du guide de l'animateur Obérisk. */
export function check(study: Study<OberiskData>): Issue[] {
  const d = study.data;
  const out: Issue[] = [];
  const add = (stepId: string, severity: Issue['severity'], message: string, targetId?: string) => out.push({ ruleId: `${stepId}.${out.length}`, stepId, severity, message, targetId });

  // Atelier 1
  if (!d.framing.objectives.filter(Boolean).length) add('o1a', 'error', 'Aucun objectif d’étude.');
  if (d.framing.objectives.length > 3) add('o1a', 'info', 'Plus de 3 objectifs : en général 2 ou 3 suffisent.');
  if (!d.framing.missions.length) add('o1a', 'error', 'Aucune mission.');
  if (d.framing.missions.length > 3) add('o1a', 'info', 'Plus de 3 missions : envisager de les abstraire.');
  if (!study.participants.length) add('o1a', 'warning', 'Aucun participant (Étude › Informations et participants).');
  if (!d.framing.standards.length && !d.framing.otherStandards.filter(Boolean).length) add('o1a', 'warning', 'Aucun référentiel de sécurité sélectionné.');
  if (!d.businessAssets.length) add('o1b', 'error', 'Aucune valeur métier.');
  if (d.businessAssets.length > 10) add('o1b', 'warning', `${d.businessAssets.length} valeurs métier : l’ANSSI recommande 10 au plus (regrouper).`);
  for (const a of d.businessAssets) {
    if (!a.needs.some((n) => n.criteria.length)) add('o1b', 'error', `Valeur métier « ${a.name || '?'} » sans besoin de sécurité.`, a.id);
    if (a.kind === 'function' && a.needs.some((n) => n.criteria.includes('C') || n.criteria.includes('P')))
      add('o1b', 'info', `« ${a.name || '?'} » : besoin de confidentialité ou de vie privée sur une fonction, cas rare à vérifier.`, a.id);
  }
  for (const f of d.fearedEvents) if (!d.impacts.some((i) => i.fearedEventIds.includes(f.id))) add('o1c', 'error', `Événement redouté « ${feLabel(d, f)} » sans impact.`, f.id);
  if (!d.supportingAssets.length) add('o1d', 'warning', 'Aucun bien support (utile pour l’atelier 4).');
  for (const s of d.supportingAssets) if (s.status === 'undetermined') add('o1d', 'info', `« ${s.name || '?'} » : bien support ou partie prenante, décision en attente.`, s.id);
  if (!d.baselineMeasures.length) add('o1e', 'warning', 'Socle de sécurité vide.');

  // Atelier 2
  if (!d.riskOrigins.length) add('o2a', 'error', 'Aucune source de risque.');
  const cols = new Set(d.riskOrigins.map((r) => r.column));
  if (d.riskOrigins.length && (!cols.has('external') || !cols.has('internal'))) add('o2a', 'warning', 'Colonne « externe » ou « interne » vide : vérifier la variété des sources de risque.');
  for (const r of d.riskOrigins) if (!r.justification.trim()) add('o2a', 'warning', `Source de risque « ${r.label || '?'} » non justifiée.`, r.id);
  const retained = d.pairs.filter((p) => p.status === 'retained');
  if (!retained.length) add('o2b', 'error', 'Aucun couple SR/OV retenu.');
  for (const p of d.pairs) {
    if (!p.originId) add('o2b', 'error', `Couple ${p.code || '?'} sans source de risque.`, p.id);
    if (!p.objective.trim()) add('o2b', 'error', `Couple ${p.code || '?'} sans objectif visé.`, p.id);
    if (p.status === 'excluded' && !p.justification.trim()) add('o2b', 'warning', `Couple exclu « ${p.objective || '?'} » : justifier l’exclusion.`, p.id);
  }

  // Atelier 3
  if (!d.stakeholders.length) add('o3a', 'warning', 'Aucune partie prenante dans l’écosystème.');
  for (const p of retained) if (!d.routes.some((r) => r.pairId === p.id)) add('o3b', 'error', `Couple ${p.code} sans chemin d’attaque.`, p.id);
  for (const r of d.routes) {
    if (!r.fearedEventIds.length) add('o3b', 'error', `Chemin ${routeCode(d, r)} sans événement redouté (sévérité inconnue).`, r.pairId);
    if (!r.direct && !r.stakeholderIds.length) add('o3b', 'warning', `Chemin ${routeCode(d, r)} indirect sans partie prenante.`, r.pairId);
    if (r.stakeholderIds.length && !r.hypothesisIds.length) add('o3b', 'info', `Chemin ${routeCode(d, r)} : une hypothèse sur l’écosystème aiderait à évaluer la vraisemblance.`, r.pairId);
  }
  for (const h of d.hypotheses) if (h.likelihood == null) add('o3c', 'error', `Hypothèse ${h.code} non cotée.`, h.id);

  // Atelier 4
  const active = d.routes.filter((r) => retained.some((p) => p.id === r.pairId));
  for (const r of active) {
    const o = d.operationalScenarios.find((x) => x.routeId === r.id);
    if (!o) add('o4', 'error', `Chemin ${routeCode(d, r)} sans scénario opérationnel.`);
    else {
      if (!o.actions.length) add('o4', 'warning', `Scénario ${routeCode(d, r)} sans action élémentaire.`, o.id);
      if (operationalLikelihood(o) == null) add('o4', 'error', `Scénario ${routeCode(d, r)} : vraisemblance incomplète.`, o.id);
    }
  }

  // Atelier 5
  for (const row of riskRows(d)) {
    if (row.risk.description.trim().length < 120) add('o5a', 'warning', `Risque ${row.code} : description probablement incomplète (moins de trois lignes).`, row.risk.id);
    if (!row.risk.owner.trim()) add('o5a', 'warning', `Risque ${row.code} sans responsable.`, row.risk.id);
    if (!row.risk.treatment) add('o5c', 'error', `Risque ${row.code} : option de traitement non choisie.`);
    if (row.risk.treatment && row.risk.treatment !== 'accept' && !d.treatmentActions.some((a) => a.riskIds.includes(row.risk.id)))
      add('o5c', 'error', `Risque ${row.code} (${row.risk.treatment === 'modify' ? 'modifié' : row.risk.treatment === 'avoid' ? 'refusé' : 'partagé'}) sans mesure ni action.`);
    if (row.risk.treatment && row.risk.treatment !== 'accept' && !row.risk.residualDescription.trim()) add('o5d', 'warning', `Risque résiduel ${row.residualCode} à reformuler.`, row.risk.id);
  }
  if (!d.synthesis.conclusion.trim()) add('o5e', 'info', 'Synthèse générale non rédigée.');
  return out;
}
