import { newId } from '../../core/ids';
import { KILL_CHAINS } from './defaults';
import type { OberiskData } from './schema';

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

/**
 * Invariants Obérisk, réappliqués après chaque modification :
 * - un événement redouté par besoin de sécurité de chaque valeur métier ;
 * - identifiants de traçabilité R1, R1a, H1… attribués automatiquement ;
 * - un risque par chemin d'attaque d'un couple retenu ;
 * - références orphelines retirées.
 */
export function normalize(d: OberiskData): void {
  const has = (arr: { id: string }[]) => {
    const s = new Set(arr.map((x) => x.id));
    return (x: string) => s.has(x);
  };
  const keep = (list: string[], ok: (x: string) => boolean) => {
    const f = list.filter(ok);
    if (f.length !== list.length) list.splice(0, list.length, ...f);
  };

  // Événements redoutés dérivés des besoins de sécurité.
  const wanted = new Set<string>();
  for (const a of d.businessAssets) for (const n of a.needs) for (const c of n.criteria) wanted.add(`${a.id}|${c}`);
  d.fearedEvents = d.fearedEvents.filter((f) => wanted.has(`${f.assetId}|${f.criterion}`));
  for (const key of wanted) {
    const [assetId, criterion] = key.split('|') as [string, OberiskData['fearedEvents'][number]['criterion']];
    if (!d.fearedEvents.some((f) => f.assetId === assetId && f.criterion === criterion)) d.fearedEvents.push({ id: newId('er'), assetId, criterion, label: '' });
  }
  // Ordre stable : valeur métier puis critère.
  const order = new Map(d.businessAssets.map((a, i) => [a.id, i]));
  d.fearedEvents.sort((x, y) => (order.get(x.assetId) ?? 0) - (order.get(y.assetId) ?? 0) || 'CIDPT'.indexOf(x.criterion) - 'CIDPT'.indexOf(y.criterion));

  const isFe = has(d.fearedEvents);
  const isMission = has(d.framing.missions);
  d.businessAssets.forEach((a) => keep(a.missionIds, isMission));
  d.impacts.forEach((i) => keep(i.fearedEventIds, isFe));
  const isSa = has(d.supportingAssets);
  d.baselineMeasures.forEach((m) => keep(m.supportingAssetIds, isSa));

  // Couples SR/OV : codes R1, R2… pour les couples retenus (maintenant ou plus tard).
  const isOrigin = has(d.riskOrigins);
  d.pairs.forEach((p) => {
    if (p.originId && !isOrigin(p.originId)) p.originId = '';
  });
  const usedCodes = new Set(d.pairs.map((p) => p.code).filter(Boolean));
  let n = 1;
  for (const p of d.pairs) {
    if (p.code || p.status === 'excluded') continue;
    while (usedCodes.has(`R${n}`)) n++;
    p.code = `R${n}`;
    usedCodes.add(p.code);
  }

  // Hypothèses : codes H1, H2…
  const usedH = new Set(d.hypotheses.map((h) => h.code).filter(Boolean));
  let h = 1;
  for (const x of d.hypotheses) {
    if (x.code) continue;
    while (usedH.has(`H${h}`)) h++;
    x.code = `H${h}`;
    usedH.add(x.code);
  }
  const isHyp = has(d.hypotheses);
  d.hypotheses.forEach((x) => {
    if (x.parentId && !isHyp(x.parentId)) x.parentId = '';
  });

  // Écosystèmes et parties prenantes.
  if (!d.ecosystems.length) d.ecosystems.push({ id: newId('eco'), stateMode: 'Emploi opérationnel (y c. maintenance)' });
  const isEco = has(d.ecosystems);
  d.stakeholders.forEach((s) => {
    if (!s.ecosystemId || !isEco(s.ecosystemId)) s.ecosystemId = d.ecosystems[0]!.id;
  });
  const isSh = has(d.stakeholders);
  d.ecosystemMeasures.forEach((m) => {
    keep(m.stakeholderIds, isSh);
    keep(m.hypothesisIds, isHyp);
  });

  // Chemins d'attaque : rattachés à un couple existant, suffixes a, b, c…
  const isPair = has(d.pairs);
  d.routes = d.routes.filter((r) => isPair(r.pairId));
  for (const p of d.pairs) {
    const routes = d.routes.filter((r) => r.pairId === p.id);
    const used = new Set(routes.map((r) => r.suffix).filter(Boolean));
    for (const r of routes) {
      if (r.suffix) continue;
      const l = [...LETTERS].find((c) => !used.has(c)) ?? 'z';
      r.suffix = l;
      used.add(l);
    }
  }
  d.routes.forEach((r) => {
    keep(r.stakeholderIds, isSh);
    keep(r.hypothesisIds, isHyp);
    keep(r.fearedEventIds, isFe);
  });

  // Scénarios opérationnels : phases alignées sur le modèle de kill chain.
  const isRoute = has(d.routes);
  d.operationalScenarios = d.operationalScenarios.filter((o) => isRoute(o.routeId));
  const isBm = has(d.baselineMeasures);
  for (const o of d.operationalScenarios) {
    const len = KILL_CHAINS[o.model].length;
    while (o.phases.length < len) o.phases.push({ likelihood: null, actors: [], existingMeasureIds: [], existingFree: [], proposed: [] });
    if (o.phases.length > len) o.phases.splice(len);
    o.phases.forEach((p) => keep(p.existingMeasureIds, isBm));
    o.actions.forEach((a) => (a.phase = Math.min(Math.max(a.phase, 0), len - 1)));
    const isAction = has(o.actions);
    o.links = o.links.filter((l) => isAction(l.from) && isAction(l.to) && l.from !== l.to);
  }

  // Risques : un par chemin d'attaque d'un couple retenu maintenant.
  const active = d.routes.filter((r) => d.pairs.find((p) => p.id === r.pairId)?.status === 'retained');
  const isActive = has(active);
  d.risks = d.risks.filter((r) => isActive(r.routeId));
  for (const r of active) {
    if (d.risks.some((x) => x.routeId === r.id)) continue;
    d.risks.push({
      id: newId('risk'),
      routeId: r.id,
      description: '',
      owner: '',
      comments: '',
      likelihoodOverride: null,
      treatment: '',
      residualCode: '',
      residualDescription: '',
      residualOwner: '',
      residualComments: '',
      residualSeverity: null,
      residualLikelihood: null,
    });
  }
  const isRisk = has(d.risks);
  d.treatmentActions.forEach((a) => keep(a.riskIds, isRisk));
}
