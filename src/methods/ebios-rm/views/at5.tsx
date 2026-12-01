import { newId } from '../../../core/ids';
import type { StepViewProps } from '../../../core/method';
import { EntityList, move, removeById } from '../../../ui/EntityList';
import { Figure } from '../../../ui/Figure';
import { Field, LevelPicker, MultiPick, NumberInput, Select, TextArea, TextInput } from '../../../ui/fields';
import { fearedEventCoverage, riskLabel, riskRows, type RiskRow } from '../calc';
import { RiskMatrix, type MatrixItem } from '../../../figures/RiskMatrix';
import { MEASURE_CATEGORY, MEASURE_ORIGIN, MEASURE_STATUS, RISK_COLORS, TREATMENT } from '../labels';
import type { EbiosData, Measure, RiskLevel } from '../schema';
import { bvName, gravityColor, levelLabel, levels, patchById, srovLabel } from './common';

type P = StepViewProps<EbiosData>;

export function LevelBadge({ level, data }: { level: RiskLevel | null; data: EbiosData }) {
  if (!level) return <span class="badge">Non évalué</span>;
  return (
    <span class="badge" style={{ background: RISK_COLORS[level] }}>
      {data.scales.acceptance[level].label}
    </span>
  );
}

/** Risques non intentionnels issus des écarts du socle (note 35 p. 71). */
export function unintentionalItems(data: EbiosData): MatrixItem[] {
  return data.baseline.gaps
    .filter((g) => g.unintentionalRisk)
    .map((g, i) => ({ code: `S${i + 1}`, gravity: g.gravity, likelihood: g.likelihood, title: `Écart du socle : ${g.requirement || g.description}` }));
}

export function matrixItems(rows: RiskRow[], residual: boolean): MatrixItem[] {
  return rows.map((r) => ({
    code: r.risk.code,
    gravity: residual ? r.residualGravity : r.gravity,
    likelihood: residual ? r.residualLikelihood : r.likelihood,
    title: `${r.risk.code} : ${riskLabel(r)}`,
  }));
}

/* ---------- 5.A Évaluation des risques ---------- */

export function RiskEvaluationView({ data, update }: P) {
  const rows = riskRows(data);
  const coverage = fearedEventCoverage(data);
  const unint = unintentionalItems(data);
  return (
    <>
      {rows.length === 0 && <div class="empty">Aucun scénario de risque : retenez des chemins d’attaque (3.B) et évaluez leur vraisemblance (4.B).</div>}
      {rows.length > 0 && (
        <section class="card">
          <h3>Scénarios de risque</h3>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Réf.</th>
                  <th>Libellé du risque</th>
                  <th>SR/OV</th>
                  <th>Gravité</th>
                  <th>Vraisemblance</th>
                  <th>Niveau</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.risk.id} id={r.risk.id}>
                    <td>
                      <b>{r.risk.code}</b>
                    </td>
                    <td>
                      <input
                        class="input"
                        value={r.risk.label}
                        placeholder={riskLabel({ ...r, risk: { ...r.risk, label: '' } })}
                        onInput={(e) => update((d) => patchById(d.risks, r.risk.id, (x) => (x.label = (e.currentTarget as HTMLInputElement).value)), `${r.risk.id}.l`)}
                      />
                    </td>
                    <td class="small">{r.srov ? srovLabel(data, r.srov.id) : '—'}</td>
                    <td>{r.gravity != null ? <span class="badge" style={{ background: gravityColor(r.gravity) }}>G{r.gravity}</span> : '—'}</td>
                    <td>{r.likelihood != null ? `V${r.likelihood}` : <span class="muted">à évaluer (4.B)</span>}</td>
                    <td>
                      <LevelBadge level={r.level} data={data} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <Figure title="Cartographie du risque initial" caption={unint.length ? 'S1, S2… : risques non intentionnels issus des écarts du socle de sécurité.' : undefined}>
        <RiskMatrix items={[...matrixItems(rows, false), ...unint]} scales={data.scales} />
      </Figure>
      <section class="card">
        <h3>Couverture des événements redoutés</h3>
        <p class="muted small">Un ER de gravité importante non couvert par un scénario de risque est un angle mort : envisager une itération des ateliers 2 à 4 (p. 73).</p>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Valeur métier</th>
                <th>Événement redouté</th>
                <th>Gravité</th>
                <th>Scénarios de risque</th>
              </tr>
            </thead>
            <tbody>
              {data.fearedEvents.map((f) => {
                const list = coverage.get(f.id) ?? [];
                return (
                  <tr key={f.id} class={list.length ? '' : 'row-warn'}>
                    <td>{bvName(data, f.businessValueId)}</td>
                    <td>{f.label || '—'}</td>
                    <td>{f.gravity != null ? `G${f.gravity}` : '—'}</td>
                    <td>{list.length ? list.map((id) => data.risks.find((r) => r.id === id)?.code).join(', ') : <b>Non couvert</b>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      {rows.length > 0 && (
        <section class="card">
          <h3>Vue par source de risque et objectif visé</h3>
          {data.srovs
            .filter((s) => rows.some((r) => r.srov?.id === s.id))
            .map((s) => (
              <div key={s.id} class="srov-group">
                <b>{srovLabel(data, s.id)}</b>
                <ul>
                  {rows
                    .filter((r) => r.srov?.id === s.id)
                    .map((r) => (
                      <li key={r.risk.id}>
                        {r.risk.code} — {riskLabel(r)} <LevelBadge level={r.level} data={data} />
                      </li>
                    ))}
                </ul>
              </div>
            ))}
        </section>
      )}
    </>
  );
}

/* ---------- 5.B Stratégie de traitement ---------- */

export function TreatmentStrategyView({ data, update }: P) {
  const rows = riskRows(data);
  const acc = data.scales.acceptance;
  return (
    <>
      <section class="card">
        <h3>Classes d’acceptation du risque</h3>
        <table class="table">
          <thead>
            <tr>
              <th>Niveau</th>
              <th>Acceptabilité</th>
              <th>Décisions et actions</th>
            </tr>
          </thead>
          <tbody>
            {(['low', 'medium', 'high'] as const).map((k) => (
              <tr key={k}>
                <td style={{ background: RISK_COLORS[k] }}>
                  <TextInput value={acc[k].label} onChange={(v) => update((d) => void (d.scales.acceptance[k].label = v), `acc.${k}.l`)} />
                </td>
                <td>
                  <TextInput value={acc[k].acceptability} onChange={(v) => update((d) => void (d.scales.acceptance[k].acceptability = v), `acc.${k}.a`)} />
                </td>
                <td>
                  <TextArea value={acc[k].actions} rows={2} onChange={(v) => update((d) => void (d.scales.acceptance[k].actions = v), `acc.${k}.x`)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p class="muted small">La correspondance gravité × vraisemblance → niveau se règle dans Étude › Échelles de cotation.</p>
      </section>
      <EntityList
        stepId="5b"
        items={rows.map((r) => ({ ...r, id: r.risk.id }))}
        empty="Aucun scénario de risque (5.A)."
        title={(r) => (
          <>
            <b>
              {r.risk.code} — {riskLabel(r)}
            </b>
            <LevelBadge level={r.level} data={data} />
            {r.level && <span class="muted small">{acc[r.level].acceptability}</span>}
          </>
        )}
        render={(r) => (
          <div class="grid-2">
            <Field label="Option de traitement">
              <Select value={r.risk.treatment} options={TREATMENT} onChange={(v) => update((d) => patchById(d.risks, r.risk.id, (x) => (x.treatment = v)))} />
            </Field>
            <Field label="Décision et niveau de sécurité à atteindre">
              <TextArea value={r.risk.decision} rows={2} onChange={(v) => update((d) => patchById(d.risks, r.risk.id, (x) => (x.decision = v)), `${r.risk.id}.dec`)} />
            </Field>
          </div>
        )}
      />
    </>
  );
}

/* ---------- 5.C Plan de traitement du risque ---------- */

export const newMeasure = (origin: Measure['origin'] = 'treatment'): Measure => ({
  id: newId('mes'),
  label: '',
  category: 'protection',
  origin,
  riskIds: [],
  gapIds: [],
  owner: '',
  obstacles: '',
  cost: 0,
  effort: '',
  dueDate: '',
  status: 'todo',
  priority: '',
  notes: '',
});

const COST = ['—', '+', '++', '+++'];

export function TreatmentPlanView({ data, update }: P) {
  const rows = riskRows(data);
  const riskOptions = rows.map((r) => ({ value: r.risk.id, label: r.risk.code, title: riskLabel(r) }));
  const gapOptions = data.baseline.gaps.map((g) => ({ value: g.id, label: g.requirement || g.description || 'Écart' }));
  const uncoveredGaps = data.baseline.gaps.filter((g) => !data.measures.some((m) => m.gapIds.includes(g.id)));
  const needsMeasure = rows.filter((r) => (r.level === 'high' || r.level === 'medium') && !data.measures.some((m) => m.riskIds.includes(r.risk.id)));
  const counts = (Object.keys(MEASURE_STATUS) as Measure['status'][]).map((s) => ({ s, n: data.measures.filter((m) => m.status === s).length }));
  return (
    <>
      {(needsMeasure.length > 0 || uncoveredGaps.length > 0) && (
        <div class="notice notice-info">
          {needsMeasure.length > 0 && <div>Risques moyens ou élevés sans mesure : {needsMeasure.map((r) => r.risk.code).join(', ')}.</div>}
          {uncoveredGaps.length > 0 && (
            <div>
              {uncoveredGaps.length} écart(s) du socle sans mesure.{' '}
              <button
                type="button"
                class="btn btn-small"
                onClick={() =>
                  update((d) =>
                    uncoveredGaps.forEach((g) => d.measures.push({ ...newMeasure('baseline'), label: `Résorber l’écart : ${g.requirement || g.description}`, gapIds: [g.id], category: 'protection' })),
                  )
                }
              >
                Créer une mesure par écart
              </button>
            </div>
          )}
        </div>
      )}
      <p class="muted">
        Avancement : {counts.map((c) => `${MEASURE_STATUS[c.s]} ${c.n}`).join(' · ')}
      </p>
      {(Object.keys(MEASURE_CATEGORY) as Measure['category'][]).map((cat) => (
        <div key={cat}>
          <h3 class="section-title">{MEASURE_CATEGORY[cat]}</h3>
          <EntityList
            stepId="5c"
            items={data.measures.filter((m) => m.category === cat)}
            empty="Aucune mesure dans cette catégorie."
            title={(m, i) => (
              <>
                <b>{m.label || `Mesure ${i + 1}`}</b>
                <span class={`status status-m-${m.status}`}>{MEASURE_STATUS[m.status]}</span>
                {m.priority && <span class="badge">{m.priority}</span>}
                <span class="muted small">{m.riskIds.map((id) => data.risks.find((r) => r.id === id)?.code).join(', ')}</span>
              </>
            )}
            addLabel={`Ajouter une mesure de ${MEASURE_CATEGORY[cat].toLowerCase()}`}
            onAdd={() => update((d) => void d.measures.push({ ...newMeasure(), category: cat }))}
            onRemove={(id) => update((d) => removeById(d.measures, id))}
            onMove={(a, b) => {
              const ids = data.measures.filter((m) => m.category === cat).map((m) => m.id);
              update((d) => {
                const from = d.measures.findIndex((m) => m.id === ids[a]);
                const to = d.measures.findIndex((m) => m.id === ids[b]);
                move(d.measures, from, to);
              });
            }}
            render={(m) => {
              const p = (fn: (x: Measure) => void, key?: string) => update((d) => patchById(d.measures, m.id, fn), key);
              return (
                <>
                  <Field label="Mesure de sécurité" wide>
                    <TextArea value={m.label} rows={2} onChange={(v) => p((x) => (x.label = v), `${m.id}.l`)} />
                  </Field>
                  <div class="grid-4">
                    <Field label="Catégorie">
                      <Select value={m.category} options={MEASURE_CATEGORY} onChange={(v) => p((x) => (x.category = v))} />
                    </Field>
                    <Field label="Origine">
                      <Select value={m.origin} options={MEASURE_ORIGIN} onChange={(v) => p((x) => (x.origin = v))} />
                    </Field>
                    <Field label="Responsable">
                      <TextInput value={m.owner} onChange={(v) => p((x) => (x.owner = v), `${m.id}.o`)} />
                    </Field>
                    <Field label="Statut">
                      <Select value={m.status} options={MEASURE_STATUS} onChange={(v) => p((x) => (x.status = v))} />
                    </Field>
                    <Field label="Coût / complexité">
                      <Select value={String(m.cost) as '0'} options={COST.map((c, i) => ({ value: String(i) as '0', label: c }))} onChange={(v) => p((x) => (x.cost = Number(v)))} />
                    </Field>
                    <Field label="Charge estimée" hint="Ex. 10 j/h">
                      <TextInput value={m.effort} onChange={(v) => p((x) => (x.effort = v), `${m.id}.e`)} />
                    </Field>
                    <Field label="Échéance">
                      <TextInput type="date" value={m.dueDate} onChange={(v) => p((x) => (x.dueDate = v))} />
                    </Field>
                    <Field label="Priorité">
                      <Select value={m.priority} options={{ '': '—', P1: 'P1', P2: 'P2', P3: 'P3' }} onChange={(v) => p((x) => (x.priority = v))} />
                    </Field>
                  </div>
                  <Field label="Freins et difficultés de mise en œuvre" wide>
                    <TextArea value={m.obstacles} rows={2} onChange={(v) => p((x) => (x.obstacles = v), `${m.id}.ob`)} />
                  </Field>
                  <Field label="Scénarios de risque traités" wide>
                    <MultiPick values={m.riskIds} onChange={(v) => p((x) => (x.riskIds = v))} options={riskOptions} empty="Aucun scénario de risque." />
                  </Field>
                  <Field label="Écarts du socle résorbés" wide>
                    <MultiPick values={m.gapIds} onChange={(v) => p((x) => (x.gapIds = v))} options={gapOptions} empty="Aucun écart." />
                  </Field>
                </>
              );
            }}
          />
        </div>
      ))}
    </>
  );
}

/* ---------- 5.D Risques résiduels ---------- */

export function ResidualRisksView({ data, update }: P) {
  const rows = riskRows(data);
  return (
    <>
      <div class="grid-2">
        <Figure title="Cartographie du risque initial">
          <RiskMatrix items={[...matrixItems(rows, false), ...unintentionalItems(data)]} scales={data.scales} />
        </Figure>
        <Figure title="Cartographie du risque résiduel">
          <RiskMatrix items={matrixItems(rows, true)} scales={data.scales} />
        </Figure>
      </div>
      <EntityList
        stepId="5d"
        items={rows.map((r) => ({ ...r, id: r.risk.id }))}
        empty="Aucun scénario de risque (5.A)."
        title={(r) => (
          <>
            <b>
              RR — {r.risk.code} — {riskLabel(r)}
            </b>
            <LevelBadge level={r.level} data={data} /> → <LevelBadge level={r.residualLevel} data={data} />
          </>
        )}
        render={(r) => {
          const p = (fn: (x: (typeof data.risks)[number]) => void, key?: string) => update((d) => patchById(d.risks, r.risk.id, fn), key);
          const measures = data.measures.filter((m) => m.riskIds.includes(r.risk.id));
          const fes = r.path.fearedEventIds.length ? r.path.fearedEventIds : (r.srov?.fearedEventIds ?? []);
          return (
            <>
              <Field label="Description sommaire du risque résiduel (dont impacts à craindre)" wide>
                <TextArea value={r.risk.residualDescription} rows={2} onChange={(v) => p((x) => (x.residualDescription = v), `${r.risk.id}.rd`)} />
              </Field>
              <div class="grid-2">
                <Field label="Vulnérabilités résiduelles exploitables">
                  <TextArea value={r.risk.residualVulnerabilities} rows={2} onChange={(v) => p((x) => (x.residualVulnerabilities = v), `${r.risk.id}.rv`)} />
                </Field>
                <Field label="Autres causes ou facteurs aggravants">
                  <TextArea value={r.risk.aggravatingFactors} rows={2} onChange={(v) => p((x) => (x.aggravatingFactors = v), `${r.risk.id}.ra`)} />
                </Field>
              </div>
              <div class="grid-2">
                <div>
                  <span class="field-label">Événements redoutés concernés</span>
                  <ul>
                    {fes.map((id) => (
                      <li key={id}>{data.fearedEvents.find((f) => f.id === id)?.label || '—'}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <span class="field-label">Mesures de traitement (plan de traitement)</span>
                  <ul>
                    {measures.length ? (
                      measures.map((m) => (
                        <li key={m.id}>
                          {m.label || 'Mesure sans libellé'} <span class="muted">({MEASURE_STATUS[m.status]})</span>
                        </li>
                      ))
                    ) : (
                      <li class="muted">Aucune mesure associée (5.C).</li>
                    )}
                  </ul>
                </div>
              </div>
              <div class="grid-2">
                <Field label={`Gravité résiduelle (initiale : ${r.gravity != null ? 'G' + r.gravity : '—'})`}>
                  <LevelPicker compact levels={levels(data.scales.gravity)} value={r.residualGravity} colors={gravityColor} onChange={(v) => p((x) => (x.residualGravity = v === r.gravity ? null : v))} />
                </Field>
                <Field label={`Vraisemblance résiduelle (initiale : ${r.likelihood != null ? 'V' + r.likelihood : '—'})`}>
                  <LevelPicker compact levels={levels(data.scales.likelihood)} value={r.residualLikelihood} onChange={(v) => p((x) => (x.residualLikelihood = v === r.likelihood ? null : v))} />
                </Field>
              </div>
              <Field label="Gestion du risque résiduel (mesures particulières de suivi et de contrôle)" wide>
                <TextArea value={r.risk.residualManagement} rows={2} onChange={(v) => p((x) => (x.residualManagement = v), `${r.risk.id}.rm`)} />
              </Field>
            </>
          );
        }}
      />
    </>
  );
}

/* ---------- 5.E Cadre de suivi ---------- */

const INDICATOR_EXAMPLES = [
  'Les comités de pilotage / de suivi SSI ont lieu aux échéances prévues',
  'Les participants souhaités étaient tous présents',
  'Pourcentage de mesures « À lancer » passées « En cours » ou « Terminé »',
  'Budget consommé par les différentes mesures',
  'Nombre de jours-hommes consommés par les différentes mesures',
  'Nombre ou pourcentage d’écarts du socle réduits',
];

export function FollowUpView({ data, update }: P) {
  const m = data.monitoring;
  const done = data.measures.filter((x) => x.status === 'done').length;
  const gapsDone = data.baseline.gaps.filter((g) => data.measures.some((x) => x.gapIds.includes(g.id) && x.status === 'done')).length;
  return (
    <>
      <section class="card">
        <h3>Indicateurs calculés</h3>
        <ul>
          <li>
            Mesures terminées : {done} / {data.measures.length}
            {data.measures.length ? ` (${Math.round((100 * done) / data.measures.length)} %)` : ''}
          </li>
          <li>
            Écarts du socle résorbés : {gapsDone} / {data.baseline.gaps.length}
          </li>
        </ul>
      </section>
      <h3 class="section-title">Indicateurs de pilotage</h3>
      <EntityList
        stepId="5e"
        items={m.indicators}
        title={(x, i) => <b>{x.label || `Indicateur ${i + 1}`}</b>}
        addLabel="Ajouter un indicateur"
        onAdd={() => update((d) => void d.monitoring.indicators.push({ id: newId('ind'), label: '', target: '', frequency: '', owner: '' }))}
        onRemove={(id) => update((d) => removeById(d.monitoring.indicators, id))}
        onMove={(a, b) => update((d) => move(d.monitoring.indicators, a, b))}
        render={(x) => {
          const p = (k: 'label' | 'target' | 'frequency' | 'owner') => (v: string) => update((d) => patchById(d.monitoring.indicators, x.id, (y) => (y[k] = v)), `${x.id}.${k}`);
          return (
            <div class="grid-4">
              <Field label="Indicateur">
                <TextInput value={x.label} onChange={p('label')} />
              </Field>
              <Field label="Cible">
                <TextInput value={x.target} onChange={p('target')} />
              </Field>
              <Field label="Fréquence">
                <TextInput value={x.frequency} onChange={p('frequency')} />
              </Field>
              <Field label="Responsable">
                <TextInput value={x.owner} onChange={p('owner')} />
              </Field>
            </div>
          );
        }}
      />
      {m.indicators.length === 0 && (
        <button
          type="button"
          class="btn btn-small"
          onClick={() => update((d) => INDICATOR_EXAMPLES.forEach((label) => d.monitoring.indicators.push({ id: newId('ind'), label, target: '', frequency: '', owner: '' })))}
        >
          Pré-remplir avec les exemples du guide (p. 81)
        </button>
      )}
      <section class="card">
        <h3>Gouvernance du suivi</h3>
        <div class="grid-2">
          <Field label="Comité de pilotage (composition, rôles)">
            <TextArea value={m.committee} onChange={(v) => update((d) => void (d.monitoring.committee = v), 'mon.com')} />
          </Field>
          <Field label="Fréquence du comité (mois)" hint="Recommandé : 6 mois en montée en puissance, 12 mois en rythme de croisière.">
            <NumberInput value={m.committeeFrequencyMonths} min={1} onChange={(v) => update((d) => void (d.monitoring.committeeFrequencyMonths = v), 'mon.freq')} />
          </Field>
        </div>
        <Field label="Processus d’amélioration continue" wide>
          <TextArea value={m.continuousImprovement} onChange={(v) => update((d) => void (d.monitoring.continuousImprovement = v), 'mon.ci')} />
        </Field>
      </section>
    </>
  );
}

/* ---------- 5.F Surveillance ---------- */

const TRIGGER_EXAMPLES = [
  ['Évolution de la réglementation applicable', 'Service juridique'],
  ['Nouvelle vulnérabilité sur un bien support', 'Service informatique'],
  ['Émergence d’une nouvelle menace ou d’un nouveau mode opératoire', 'RSSI'],
  ['Évolution significative de l’écosystème ou de l’objet de l’étude', 'Responsable de l’étude'],
  ['Incident de sécurité significatif', 'RSSI'],
];

export function SurveillanceView({ data, update }: P) {
  const watched = data.srovs.filter((s) => s.status === 'secondary');
  return (
    <>
      <section class="card">
        <h3>Cycles de mise à jour</h3>
        <p>
          Cycle stratégique : <b>{data.framing.strategicCycleMonths} mois</b> (revue de l’ensemble de l’étude, en particulier des scénarios stratégiques).
          <br />
          Cycle opérationnel : <b>{data.framing.operationalCycleMonths} mois</b> (revue des scénarios opérationnels au regard des incidents, vulnérabilités et modes opératoires).
        </p>
        <p class="muted small">Durées définies en 1.A.</p>
      </section>
      <section class="card">
        <h3>Couples SR/OV secondaires sous surveillance</h3>
        {watched.length ? (
          <ul>
            {watched.map((s) => (
              <li key={s.id}>{srovLabel(data, s.id)}</li>
            ))}
          </ul>
        ) : (
          <p class="muted">Aucun couple SR/OV marqué « secondaire » en 2.C.</p>
        )}
      </section>
      <h3 class="section-title">Déclencheurs d’une mise à jour</h3>
      <EntityList
        stepId="5f"
        items={data.monitoring.triggers}
        title={(t, i) => <b>{t.label || `Déclencheur ${i + 1}`}</b>}
        addLabel="Ajouter un déclencheur"
        onAdd={() => update((d) => void d.monitoring.triggers.push({ id: newId('trg'), label: '', owner: '' }))}
        onRemove={(id) => update((d) => removeById(d.monitoring.triggers, id))}
        render={(t) => (
          <div class="grid-2">
            <Field label="Événement déclencheur">
              <TextInput value={t.label} onChange={(v) => update((d) => patchById(d.monitoring.triggers, t.id, (x) => (x.label = v)), `${t.id}.l`)} />
            </Field>
            <Field label="Qui assure la veille ?">
              <TextInput value={t.owner} onChange={(v) => update((d) => patchById(d.monitoring.triggers, t.id, (x) => (x.owner = v)), `${t.id}.o`)} />
            </Field>
          </div>
        )}
      />
      {data.monitoring.triggers.length === 0 && (
        <button type="button" class="btn btn-small" onClick={() => update((d) => TRIGGER_EXAMPLES.forEach(([label, owner]) => d.monitoring.triggers.push({ id: newId('trg'), label: label!, owner: owner! })))}>
          Pré-remplir avec des exemples (p. 82)
        </button>
      )}
    </>
  );
}

export { levelLabel };
