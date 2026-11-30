import type { StepViewProps } from '../../../core/method';
import { Field, TextArea, TextInput } from '../../../ui/fields';
import { defaultScales } from '../defaults';
import { RISK_COLORS } from '../labels';
import type { EbiosData, RiskLevel, Scales } from '../schema';

type ScaleKey = Exclude<keyof Scales, 'threatThresholds' | 'riskMatrix' | 'acceptance'>;

const SCALE_TITLES: Record<ScaleKey, string> = {
  gravity: 'Gravité (atelier 1)',
  likelihood: 'Vraisemblance globale (atelier 4)',
  elementaryLikelihood: 'Vraisemblance élémentaire des actions (atelier 4)',
  motivation: 'Motivation des sources de risque (atelier 2)',
  resources: 'Ressources des sources de risque (atelier 2)',
  activity: 'Activité des sources de risque (atelier 2)',
  relevance: 'Pertinence des couples SR/OV (atelier 2)',
  securityNeed: 'Besoins de sécurité (atelier 1)',
  dependency: 'Dépendance (atelier 3)',
  penetration: 'Pénétration (atelier 3)',
  maturity: 'Maturité cyber (atelier 3)',
  trust: 'Confiance (atelier 3)',
};

const NEXT: Record<RiskLevel, RiskLevel> = { low: 'medium', medium: 'high', high: 'low' };

export function ScalesView({ data, update }: StepViewProps<EbiosData>) {
  const sc = data.scales;
  return (
    <>
      <div class="notice notice-info">
        Les échelles sont pré-remplies avec celles du guide ANSSI. Adaptez les libellés et descriptions au contexte de l’organisation : elles sont reprises dans le rapport.{' '}
        <button
          type="button"
          class="btn btn-small"
          onClick={() => confirm('Rétablir toutes les échelles du guide ?') && update((d) => void (d.scales = defaultScales()))}
        >
          Rétablir les échelles du guide
        </button>
      </div>
      <section class="card">
        <h3>Matrice des niveaux de risque</h3>
        <p class="muted small">Cliquez une case pour changer son niveau (faible → moyen → élevé).</p>
        <table class="table matrix-editor">
          <tbody>
            {[...sc.gravity].reverse().map((g) => {
              const gi = g.value - 1;
              return (
                <tr key={g.value}>
                  <th>
                    G{g.value} {g.label}
                  </th>
                  {sc.likelihood.map((v, vi) => {
                    const lvl = sc.riskMatrix[gi]?.[vi] ?? 'low';
                    return (
                      <td key={v.value}>
                        <button
                          type="button"
                          class="matrix-cell"
                          style={{ background: RISK_COLORS[lvl] }}
                          onClick={() =>
                            update((d) => {
                              const row = (d.scales.riskMatrix[gi] ??= []);
                              row[vi] = NEXT[lvl];
                            })
                          }
                        >
                          {sc.acceptance[lvl].label}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            <tr>
              <th />
              {sc.likelihood.map((v) => (
                <th key={v.value}>
                  V{v.value} {v.label}
                </th>
              ))}
            </tr>
          </tbody>
        </table>
      </section>
      {(Object.keys(SCALE_TITLES) as ScaleKey[]).map((k) => (
        <details class="card" key={k}>
          <summary>
            <b>{SCALE_TITLES[k]}</b> <span class="muted">— {sc[k].map((l) => l.label).join(' / ')}</span>
          </summary>
          {sc[k].map((l, i) => (
            <div class="grid-scale" key={l.value}>
              <b class="scale-value">{l.value}</b>
              <Field label="Libellé">
                <TextInput value={l.label} onChange={(v) => update((d) => void (d.scales[k][i]!.label = v), `sc.${k}.${i}.l`)} />
              </Field>
              <Field label="Description">
                <TextArea value={l.description} rows={2} onChange={(v) => update((d) => void (d.scales[k][i]!.description = v), `sc.${k}.${i}.d`)} />
              </Field>
            </div>
          ))}
        </details>
      ))}
    </>
  );
}
