import { beforeAll, describe, expect, it } from 'vitest';
import { fromEnvelope, ImportError, toEnvelope } from '../../src/core/envelope';
import { riskRows } from '../../src/methods/ebios-rm/calc';
import { ebiosRm } from '../../src/methods/ebios-rm';
import { registerMethods } from '../../src/methods';
import type { EbiosData } from '../../src/methods/ebios-rm/schema';
import type { Study } from '../../src/core/study';

beforeAll(() => registerMethods());

describe('étude d’exemple (cas fil rouge du guide v1.5)', () => {
  const study = ebiosRm.example!();
  const rows = riskRows(study.data);
  const byCode = Object.fromEntries(rows.map((r) => [r.risk.code, r]));

  it('produit les 5 scénarios de risque du guide avec leurs cotations (p. 67 et 72)', () => {
    expect(rows.map((r) => r.risk.code)).toEqual(['R1', 'R2', 'R3', 'R4', 'R5']);
    const gv = (c: string) => [byCode[c]!.gravity, byCode[c]!.likelihood];
    expect(gv('R1')).toEqual([3, 3]);
    expect(gv('R2')).toEqual([3, 2]);
    expect(gv('R3')).toEqual([3, 4]);
    expect(gv('R4')).toEqual([4, 2]);
    expect(gv('R5')).toEqual([4, 1]);
  });

  it('ne déclenche aucune erreur bloquante de complétude', () => {
    expect(ebiosRm.check(study).filter((i) => i.severity === 'error')).toEqual([]);
  });
});

describe('format de fichier', () => {
  it('aller-retour export / import sans perte', () => {
    const s = ebiosRm.example!();
    const back = fromEnvelope(toEnvelope(s)) as Study<EbiosData>;
    expect(back.data).toEqual(s.data);
    expect(back.id).toBe(s.id);
  });

  it('import en copie : nouvel identifiant', () => {
    const s = ebiosRm.example!();
    expect(fromEnvelope(toEnvelope(s), { asCopy: true }).id).not.toBe(s.id);
  });

  it('complète un fichier partiel avec les valeurs par défaut', () => {
    const s = ebiosRm.example!();
    const env = JSON.parse(toEnvelope(s));
    env.study.data = { missions: [{ id: 'm1', name: 'Mission' }] };
    const back = fromEnvelope(JSON.stringify(env)) as Study<EbiosData>;
    expect(back.data.missions[0]!.description).toBe('');
    expect(back.data.scales.gravity).toHaveLength(4);
    expect(back.data.measures).toEqual([]);
  });

  it('rejette les fichiers invalides avec un message lisible', () => {
    expect(() => fromEnvelope('pas du json')).toThrow(ImportError);
    expect(() => fromEnvelope('{"a":1}')).toThrow(/format/);
    const env = JSON.parse(toEnvelope(ebiosRm.example!()));
    env.formatVersion = 99;
    expect(() => fromEnvelope(JSON.stringify(env))).toThrow(/plus récente/);
    env.formatVersion = 1;
    env.study.methodId = 'inconnue';
    expect(() => fromEnvelope(JSON.stringify(env))).toThrow(/Méthode inconnue/);
  });

  it('nettoie les références orphelines à l’import', () => {
    const env = JSON.parse(toEnvelope(ebiosRm.example!()));
    env.study.data.srovs[0].fearedEventIds.push('er_inexistant');
    const back = fromEnvelope(JSON.stringify(env)) as Study<EbiosData>;
    expect(back.data.srovs[0]!.fearedEventIds).not.toContain('er_inexistant');
  });
});
