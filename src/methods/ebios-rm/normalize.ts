import { newId } from '../../core/ids';
import type { EbiosData } from './schema';

/**
 * Invariants appliqués après chaque modification (dans la même transaction,
 * donc annulables d'un bloc) :
 * - un risque existe pour chaque chemin d'attaque retenu, et disparaît avec lui ;
 * - les références vers des éléments supprimés sont retirées.
 */
export function normalize(d: EbiosData): void {
  const has = <T extends { id: string }>(arr: T[]) => {
    const s = new Set(arr.map((x) => x.id));
    return (id: string) => s.has(id);
  };
  const keep = (list: string[], ok: (id: string) => boolean) => {
    if (list.some((id) => !ok(id))) {
      const filtered = list.filter(ok);
      list.length = 0;
      list.push(...filtered);
    }
  };

  const isMission = has(d.missions);
  const isBv = has(d.businessValues);
  const isFe = has(d.fearedEvents);
  const isGap = has(d.baseline.gaps);
  const isSh = has(d.stakeholders);
  const isAsset = has(d.supportingAssets);

  d.businessValues.forEach((b) => keep(b.missionIds, isMission));
  d.supportingAssets.forEach((a) => keep(a.businessValueIds, isBv));
  d.fearedEvents.forEach((f) => {
    if (f.businessValueId && !isBv(f.businessValueId)) f.businessValueId = '';
  });
  d.srovs.forEach((s) => keep(s.fearedEventIds, isFe));

  const paths = d.strategicScenarios.flatMap((s) => s.paths);
  const isPath = has(paths);
  paths.forEach((p) => {
    keep(p.stakeholderIds, isSh);
    keep(p.fearedEventIds, isFe);
  });
  const isSrov = has(d.srovs);
  d.strategicScenarios.forEach((s) => {
    if (s.srovId && !isSrov(s.srovId)) s.srovId = '';
  });
  d.ecosystemMeasures.forEach((m) => keep(m.pathIds, isPath));
  d.ecosystemMeasures = d.ecosystemMeasures.filter((m) => !m.stakeholderId || isSh(m.stakeholderId));

  d.operationalScenarios = d.operationalScenarios.filter((o) => isPath(o.attackPathId));
  d.operationalScenarios.forEach((o) => {
    const isAction = has(o.actions);
    o.links = o.links.filter((l) => isAction(l.from) && isAction(l.to));
    o.actions.forEach((a) => {
      keep(a.supportingAssetIds, isAsset);
      keep(a.gapIds, isGap);
    });
  });

  // Risques : un par chemin retenu.
  const retained = paths.filter((p) => p.retained);
  const isRetainedPath = has(retained);
  d.risks = d.risks.filter((r) => isRetainedPath(r.attackPathId));
  const used = new Set(d.risks.map((r) => r.code));
  let n = 1;
  for (const p of retained) {
    if (d.risks.some((r) => r.attackPathId === p.id)) continue;
    while (used.has(`R${n}`)) n++;
    used.add(`R${n}`);
    d.risks.push({
      id: newId('risk'),
      attackPathId: p.id,
      code: `R${n}`,
      label: '',
      treatment: '',
      decision: '',
      residualGravity: null,
      residualLikelihood: null,
      residualDescription: '',
      residualVulnerabilities: '',
      aggravatingFactors: '',
      residualManagement: '',
    });
  }
  const isRisk = has(d.risks);
  d.measures.forEach((m) => {
    keep(m.riskIds, isRisk);
    keep(m.gapIds, isGap);
  });
}
