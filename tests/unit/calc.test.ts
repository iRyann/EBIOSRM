import { describe, expect, it } from 'vitest';
import { computedRelevance, propagateLikelihood, riskLevel, threatScore, threatZone } from '../../src/methods/ebios-rm/calc';
import { defaultScales } from '../../src/methods/ebios-rm/defaults';
import type { ElementaryAction } from '../../src/methods/ebios-rm/schema';

const scales = defaultScales();

describe('pertinence SR/OV', () => {
  // Cotations de l'exemple du guide v1.5, p. 39 (Faible=1, Modérée=2, Significative=3, Importante=4).
  it.each([
    ['Activiste / saboter', 3, 2, 2, 2],
    ['Concurrent / voler', 4, 3, 4, 3],
    ['Activiste / divulguer', 2, 1, 1, 1],
    ['Cybercriminel / altérer', 1, 2, 2, 1],
  ])('%s', (_l, motivation, resources, activity, expected) => {
    expect(computedRelevance({ motivation, resources, activity }, scales)).toBe(expected);
  });

  it('retourne null sans cotation', () => {
    expect(computedRelevance({ motivation: null, resources: null, activity: null }, scales)).toBeNull();
  });
});

describe('dangerosité des parties prenantes', () => {
  it('applique (D×P)/(M×C)', () => {
    expect(threatScore({ dependency: 3, penetration: 3, maturity: 2, trust: 2 })).toEqual({ exposure: 9, reliability: 4, threat: 2.25 });
    expect(threatScore({ dependency: 3, penetration: null, maturity: 2, trust: 2 })).toBeNull();
  });
  it('classe selon les seuils de l’exemple (0,2 / 0,9 / 2,5)', () => {
    const t = scales.threatThresholds;
    expect(threatZone(0.1, t)).toBe('out');
    expect(threatZone(0.5, t)).toBe('watch');
    expect(threatZone(2.25, t)).toBe('control');
    expect(threatZone(3, t)).toBe('danger');
  });
});

const act = (id: string, likelihood: number | null, join: 'or' | 'and' = 'or'): ElementaryAction => ({
  id,
  label: id,
  phaseId: '',
  description: '',
  supportingAssetIds: [],
  likelihood,
  join,
  techniques: [],
  gapIds: [],
});
const link = (from: string, to: string) => ({ id: `${from}-${to}`, from, to });

describe('vraisemblance d’un scénario opérationnel', () => {
  it('prend le minimum le long d’une séquence', () => {
    const r = propagateLikelihood({ actions: [act('a', 4), act('b', 2), act('c', 3)], links: [link('a', 'b'), link('b', 'c')] });
    expect(r.global).toBe(2);
    expect([...r.bestActions].sort()).toEqual(['a', 'b', 'c']);
  });

  it('retient la meilleure alternative sur un OU (moindre effort)', () => {
    const r = propagateLikelihood({
      actions: [act('a1', 1), act('a2', 3), act('b', 4)],
      links: [link('a1', 'b'), link('a2', 'b')],
    });
    expect(r.global).toBe(3);
    expect(r.bestActions.has('a2')).toBe(true);
    expect(r.bestActions.has('a1')).toBe(false);
  });

  it('exige toutes les branches sur un ET', () => {
    const r = propagateLikelihood({
      actions: [act('a1', 1), act('a2', 3), act('b', 4, 'and')],
      links: [link('a1', 'b'), link('a2', 'b')],
    });
    expect(r.global).toBe(1);
    expect(r.bestActions.size).toBe(3);
  });

  it('prend le maximum entre plusieurs objectifs finaux', () => {
    const r = propagateLikelihood({ actions: [act('a', 2), act('b', 4)], links: [] });
    expect(r.global).toBe(4);
  });

  it('reste indéterminé si une action du chemin n’est pas cotée', () => {
    expect(propagateLikelihood({ actions: [act('a', 3), act('b', null)], links: [link('a', 'b')] }).global).toBeNull();
  });

  it('détecte les cycles sans boucler', () => {
    const r = propagateLikelihood({ actions: [act('a', 3), act('b', 3)], links: [link('a', 'b'), link('b', 'a')] });
    expect(r.hasCycle).toBe(true);
  });
});

describe('niveau de risque', () => {
  it('lit la matrice gravité × vraisemblance', () => {
    expect(riskLevel(4, 4, scales)).toBe('high');
    expect(riskLevel(1, 1, scales)).toBe('low');
    expect(riskLevel(null, 2, scales)).toBeNull();
  });
});
