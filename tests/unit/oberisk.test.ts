import { beforeAll, describe, expect, it } from 'vitest';
import { fromEnvelope, toEnvelope } from '../../src/core/envelope';
import { registerMethods } from '../../src/methods';
import { oberisk } from '../../src/methods/oberisk';
import { cumulativeLikelihood, danger, positionToLevel, riskRows, zoneOf } from '../../src/methods/oberisk/calc';
import { normalize } from '../../src/methods/oberisk/normalize';
import type { OberiskData, OperationalScenario } from '../../src/methods/oberisk/schema';
import type { Study } from '../../src/core/study';

beforeAll(() => registerMethods());

const empty = () => oberisk.createData();

describe('Obérisk — invariants', () => {
  it('crée un événement redouté par critère de sécurité et le retire avec lui', () => {
    const d = empty();
    d.businessAssets.push({ id: 'a1', name: 'Archive', kind: 'information', needs: [{ id: 'n1', criteria: ['I', 'D'], sensitivity: 80 }], owner: '', composite: false, components: '', missionIds: [], notes: '' });
    normalize(d);
    expect(d.fearedEvents.map((f) => f.criterion)).toEqual(['I', 'D']);
    d.businessAssets[0]!.needs[0]!.criteria = ['I'];
    normalize(d);
    expect(d.fearedEvents.map((f) => f.criterion)).toEqual(['I']);
  });

  it('attribue les identifiants R1, R1a, R1b, H1 et un risque par chemin retenu', () => {
    const d = empty();
    d.riskOrigins.push({ id: 'o', label: 'Concurrent', column: 'external', likelihood: 80, justification: '' });
    d.pairs.push({ id: 'p1', code: '', originId: 'o', objective: 'Voler', status: 'retained', justification: '' });
    d.pairs.push({ id: 'p2', code: '', originId: 'o', objective: 'Nuire', status: 'later', justification: '' });
    d.hypotheses.push({ id: 'h', code: '', text: 'x', likelihood: 3, parentId: '', justification: '' });
    for (const id of ['r1', 'r2']) d.routes.push({ id, pairId: 'p1', suffix: '', label: '', direct: false, stakeholderIds: [], hypothesisIds: [], fearedEventIds: [] });
    d.routes.push({ id: 'r3', pairId: 'p2', suffix: '', label: '', direct: true, stakeholderIds: [], hypothesisIds: [], fearedEventIds: [] });
    normalize(d);
    expect(d.pairs.map((p) => p.code)).toEqual(['R1', 'R2']);
    expect(d.routes.map((r) => r.suffix)).toEqual(['a', 'b', 'a']);
    expect(d.hypotheses[0]!.code).toBe('H1');
    expect(d.risks.map((r) => r.routeId)).toEqual(['r1', 'r2']); // R2 est reporté : pas de risque
  });
});

describe('Obérisk — calculs', () => {
  it('ramène les positions aux niveaux 1 à 4', () => {
    expect([0, 24, 25, 60, 99, 100].map(positionToLevel)).toEqual([1, 1, 2, 3, 4, 4]);
  });

  it('classe la dangerosité selon les seuils', () => {
    const t = { watch: 0.2, control: 0.9, danger: 2.5 };
    expect(zoneOf(danger(12, 4), t)).toBe('danger');
    expect(zoneOf(danger(9, 4), t)).toBe('control');
    expect(zoneOf(danger(2, 6), t)).toBe('watch');
  });

  it('cumule la vraisemblance de gauche à droite et ignore les phases inutilisées', () => {
    const sc = {
      model: 'thales5',
      actions: [
        { id: 'a', label: '', phase: 0, note: '' },
        { id: 'b', label: '', phase: 1, note: '' },
        { id: 'c', label: '', phase: 4, note: '' },
      ],
      phases: [4, 3, null, null, 2].map((likelihood) => ({ likelihood, actors: [], existingMeasureIds: [], existingFree: [], proposed: [] })),
    } as unknown as OperationalScenario;
    const r = cumulativeLikelihood(sc);
    expect(r.cumulative).toEqual([4, 3, 3, 3, 2]);
    expect(r.overall).toBe(2);
  });
});

describe('Obérisk — étude d’exemple', () => {
  const study = oberisk.example!();
  const rows = riskRows(study.data);

  it('produit les chemins R1a…R2b avec leurs niveaux', () => {
    expect(rows.map((r) => r.code)).toEqual(['R1a', 'R1b', 'R1c', 'R2a', 'R2b']);
    const r1c = rows.find((r) => r.code === 'R1c')!;
    // Concurrent (V4), hypothèse évidente (V4), scénario V4 → V4 ; impacts sur la fuite R&D placés à 65 et 55 → G3
    expect([r1c.severity, r1c.likelihood, r1c.level]).toEqual([3, 4, 'high']);
    const r1b = rows.find((r) => r.code === 'R1b')!;
    expect(r1b.breakdown.hypotheses).toBe(2);
    expect(r1b.likelihood).toBe(2);
  });

  it('aucune erreur bloquante de complétude', () => {
    expect(oberisk.check(study).filter((i) => i.severity === 'error')).toEqual([]);
  });

  it('aller-retour export / import sans perte', () => {
    const back = fromEnvelope(toEnvelope(study)) as Study<OberiskData>;
    expect(back.data).toEqual(study.data);
  });
});
