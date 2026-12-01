import { useState } from 'preact/hooks';
import { newId } from '../../../core/ids';
import { EntityList, removeById } from '../../../ui/EntityList';
import { Figure } from '../../../ui/Figure';
import { Checkbox, Field, LevelPicker, MultiPick, Select, StringList, TextArea, TextInput } from '../../../ui/fields';
import { RiskMatrix, RISK_COLORS, type RiskLevel } from '../../../figures/RiskMatrix';
import { KillChainBoard, TreatmentBoard } from '../boards/w45';
import { SEVERITY_COLOR } from '../boards/w3';
import { cumulativeLikelihood, operationalLikelihood, phaseLabels, riskRows, routeCode, routeSeverity, type RiskRow } from '../calc';
import { STATE_MODES } from '../defaults';
import { ACTION_KIND, TREATMENT } from '../labels';
import type { OberiskData, OperationalScenario, Risk, TreatmentAction } from '../schema';
import { LIKELIHOOD_LEVELS, patchById, type P } from './common';

export function LevelBadge({ data, level }: { data: OberiskData; level: RiskLevel | null }) {
  if (!level) return <span class="badge">non évalué</span>;
  return (
    <span class="badge" style={{ background: RISK_COLORS[level] }}>
      {data.scales.acceptance[level].label}
    </span>
  );
}

export const HEATMAP_HINTS = { tr: 'Modification du risque ?', tl: 'Partage du risque ?', bl: 'Acceptation du risque ?', br: 'Modification du risque ?' };

export function matrixItems(rows: RiskRow[], residual: boolean) {
  return rows.map((r) => ({
    code: residual ? r.residualCode : r.code,
    gravity: residual ? r.residualSeverity : r.severity,
    likelihood: residual ? r.residualLikelihood : r.likelihood,
    title: residual ? r.risk.residualDescription || r.risk.description : r.risk.description,
  }));
}

/* ---------- 4 Scénarios opérationnels ---------- */

function OperationalEditor({ data, sc, update }: { data: OberiskData; sc: OperationalScenario; update: P['update'] }) {
  const [sel, setSel] = useState<string>();
  const labels = phaseLabels(sc);
  const { cumulative } = cumulativeLikelihood(sc);
  const p = (fn: (x: OperationalScenario) => void, key?: string) => update((d) => patchById(d.operationalScenarios, sc.id, fn), key);
  const action = sc.actions.find((a) => a.id === sel);
  const route = data.routes.find((r) => r.id === sc.routeId);
  return (
    <>
      <div class="grid-3">
        <Field label="Kill chain">
          <Select
            value={sc.model}
            options={{ thales5: '5 phases (reconnaissance externe → exploitation)', anssi4: '4 phases ANSSI (Connaître, Rentrer, Trouver, Exploiter)' }}
            onChange={(v) => p((x) => (x.model = v))}
          />
        </Field>
        <Field label="État ou mode du système au début de l’attaque">
          <input class="input" list="state-modes" value={sc.stateMode} onInput={(e) => p((x) => (x.stateMode = (e.currentTarget as HTMLInputElement).value), `${sc.id}.sm`)} />
        </Field>
        <div>
          <span class="field-label">Hypothèses rappelées</span>
          <p class="small">
            {route?.hypothesisIds.map((id) => {
              const h = data.hypotheses.find((x) => x.id === id);
              return h ? `${h.code} (V${h.likelihood ?? '?'}) ` : '';
            }) || '—'}
          </p>
        </div>
      </div>
      <Figure title={`Scénario opérationnel ${route ? routeCode(data, route) : ''}`}>
        <KillChainBoard data={data} scenario={sc} selectedId={sel} onSelect={setSel} />
      </Figure>
      <div class="phase-grid" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(170px, 1fr))` }}>
        {labels.map((l, i) => {
          const ph = sc.phases[i];
          if (!ph) return null;
          const pp = (fn: (x: NonNullable<typeof ph>) => void, key?: string) => p((x) => fn(x.phases[i]!), key);
          return (
            <div class="phase-col" key={l}>
              <b>{l}</b>
              <Field label={`Vraisemblance${cumulative[i] != null ? ` (cumulée V${cumulative[i]})` : ''}`}>
                <LevelPicker compact levels={LIKELIHOOD_LEVELS} value={ph.likelihood} onChange={(v) => pp((x) => (x.likelihood = v))} />
              </Field>
              <Field label="Acteurs de la menace">
                <StringList values={ph.actors} onChange={(v) => pp((x) => (x.actors = v), `${sc.id}.a${i}`)} placeholder="Ex. maliciel, personnel corrompu" addLabel="Acteur" />
              </Field>
              <Field label="Mesures en place (socle)">
                <MultiPick values={ph.existingMeasureIds} onChange={(v) => pp((x) => (x.existingMeasureIds = v))} options={data.baselineMeasures.map((m) => ({ value: m.id, label: m.label }))} empty="Socle vide (1.5)." />
                <StringList values={ph.existingFree} onChange={(v) => pp((x) => (x.existingFree = v), `${sc.id}.e${i}`)} addLabel="Autre mesure" />
              </Field>
              <Field label="Actions élémentaires">
                {sc.actions
                  .filter((a) => a.phase === i)
                  .map((a) => (
                    <button type="button" key={a.id} class={'chip' + (a.id === sel ? ' chip-on' : '')} onClick={() => setSel(a.id)}>
                      {a.label || 'Action'}
                    </button>
                  ))}
                <button
                  type="button"
                  class="btn btn-small"
                  onClick={() => {
                    const id = newId('ae');
                    p((x) => {
                      x.actions.push({ id, label: '', phase: i, note: '' });
                      const prev = x.actions.find((a) => a.id === sel);
                      if (prev && prev.phase < i) x.links.push({ id: newId('lnk'), from: prev.id, to: id });
                    });
                    setSel(id);
                  }}
                >
                  + Action
                </button>
              </Field>
              <Field label="Mesures supplémentaires proposées">
                <StringList values={ph.proposed} onChange={(v) => pp((x) => (x.proposed = v), `${sc.id}.p${i}`)} addLabel="Proposer" />
              </Field>
            </div>
          );
        })}
      </div>
      {action && (
        <section class="card card-inner">
          <h4>Action élémentaire sélectionnée</h4>
          <div class="grid-2">
            <Field label="Libellé">
              <TextInput value={action.label} onChange={(v) => p((x) => patchById(x.actions, action.id, (a) => (a.label = v)), `${action.id}.l`)} />
            </Field>
            <Field label="Phase">
              <Select value={String(action.phase) as '0'} options={labels.map((l, i) => ({ value: String(i) as '0', label: l }))} onChange={(v) => p((x) => patchById(x.actions, action.id, (a) => (a.phase = Number(v))))} />
            </Field>
          </div>
          <Field label="Précédée par (sous-chemins, modes opératoires alternatifs)" wide>
            <MultiPick
              values={sc.links.filter((l) => l.to === action.id).map((l) => l.from)}
              options={sc.actions.filter((a) => a.id !== action.id).map((a) => ({ value: a.id, label: a.label || 'Action' }))}
              onChange={(v) =>
                p((x) => {
                  x.links = x.links.filter((l) => l.to !== action.id || v.includes(l.from));
                  for (const from of v) if (!x.links.some((l) => l.from === from && l.to === action.id)) x.links.push({ id: newId('lnk'), from, to: action.id });
                })
              }
            />
          </Field>
          <Field label="Note (probabilité de succès, difficulté technique, biens supports ciblés…)" wide>
            <TextArea value={action.note} rows={2} onChange={(v) => p((x) => patchById(x.actions, action.id, (a) => (a.note = v)), `${action.id}.n`)} />
          </Field>
          <button
            type="button"
            class="btn btn-small btn-danger"
            onClick={() => {
              p((x) => {
                removeById(x.actions, action.id);
                x.links = x.links.filter((l) => l.from !== action.id && l.to !== action.id);
              });
              setSel(undefined);
            }}
          >
            Supprimer l’action
          </button>
        </section>
      )}
      <div class="grid-2">
        <Field label={`Vraisemblance du scénario (calculée : ${cumulativeLikelihood(sc).overall ? 'V' + cumulativeLikelihood(sc).overall : '—'})`} hint="Cliquer un niveau pour la surcharger.">
          <LevelPicker levels={LIKELIHOOD_LEVELS} value={operationalLikelihood(sc)} onChange={(v) => p((x) => (x.likelihoodOverride = v === cumulativeLikelihood(sc).overall ? null : v))} />
        </Field>
        <Field label="Justification">
          <TextArea value={sc.justification} rows={2} onChange={(v) => p((x) => (x.justification = v), `${sc.id}.j`)} />
        </Field>
      </div>
    </>
  );
}

export function OperationalView({ data, update }: P) {
  const active = data.routes.filter((r) => data.pairs.find((p) => p.id === r.pairId)?.status === 'retained');
  const missing = active.filter((r) => !data.operationalScenarios.some((o) => o.routeId === r.id));
  return (
    <>
      <datalist id="state-modes">
        {STATE_MODES.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
      <p class="board-hint">
        La vraisemblance est évaluée globalement par phase, puis cumulée de gauche à droite. Notez les mesures supplémentaires dès qu’elles viennent à l’esprit : elles seront
        triées à l’atelier 5.
      </p>
      {missing.length > 0 && (
        <div class="notice notice-info">
          Chemins sans scénario opérationnel : {missing.map((r) => routeCode(data, r)).join(', ')}.{' '}
          <button
            type="button"
            class="btn btn-small"
            onClick={() =>
              update((d) =>
                missing.forEach((r) =>
                  d.operationalScenarios.push({ id: newId('so'), routeId: r.id, model: 'thales5', stateMode: 'Emploi opérationnel (y c. maintenance)', phases: [], actions: [], links: [], likelihoodOverride: null, justification: '' }),
                ),
              )
            }
          >
            Créer les scénarios
          </button>
        </div>
      )}
      <EntityList
        stepId="o4"
        items={[...data.operationalScenarios].sort((a, b) => {
          const ra = data.routes.find((r) => r.id === a.routeId);
          const rb = data.routes.find((r) => r.id === b.routeId);
          return (ra ? routeCode(data, ra) : '').localeCompare(rb ? routeCode(data, rb) : '', 'fr', { numeric: true });
        })}
        empty="Aucun scénario opérationnel : définissez d’abord des chemins d’attaque (atelier 3)."
        title={(o) => {
          const r = data.routes.find((x) => x.id === o.routeId);
          const v = operationalLikelihood(o);
          return (
            <>
              <b style={{ color: SEVERITY_COLOR[r ? (routeSeverity(data, r) ?? 0) : 0] }}>{r ? routeCode(data, r) : '?'}</b> {r?.label} {v ? <span class="badge">V{v}</span> : null}
            </>
          );
        }}
        onRemove={(id) => update((d) => removeById(d.operationalScenarios, id))}
        render={(o) => <OperationalEditor data={data} sc={o} update={update} />}
      />
    </>
  );
}

/* ---------- 5.1 Registre des risques initiaux ---------- */

function ScalesBox({ data }: { data: OberiskData }) {
  const s = data.scales;
  return (
    <section class="card">
      <h3>Échelles de risque</h3>
      <div class="grid-3">
        <table class="table small">
          <thead>
            <tr>
              <th>Sévérité / gravité</th>
            </tr>
          </thead>
          <tbody>
            {[...s.severity].map((l) => (
              <tr key={l.value}>
                <td style={{ background: SEVERITY_COLOR[l.value], color: '#fff' }}>
                  G{l.value} · {l.label}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <table class="table small">
          <thead>
            <tr>
              <th>Vraisemblance</th>
            </tr>
          </thead>
          <tbody>
            {s.likelihood.map((l) => (
              <tr key={l.value}>
                <td title={l.description}>
                  V{l.value} · {l.label}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <table class="table small">
          <thead>
            <tr>
              <th>Niveau de risque</th>
              <th>Acceptabilité</th>
            </tr>
          </thead>
          <tbody>
            {(['low', 'medium', 'high'] as const).map((k) => (
              <tr key={k}>
                <td style={{ background: RISK_COLORS[k] }}>{s.acceptance[k].label}</td>
                <td>{s.acceptance[k].acceptability}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function InitialRegistryView({ data, update }: P) {
  const rows = riskRows(data);
  return (
    <>
      <p class="board-hint">
        Inclure dans la description : source de risque, hypothèse éventuelle, chemin d’attaque sur les biens supports critiques, objectif visé, sévérité des impacts, mesures existantes
        qui gênent l’attaque. Une description de moins de trois lignes est sans doute incomplète.
      </p>
      {rows.length === 0 && <div class="empty">Aucun scénario de risque : créez des chemins d’attaque pour des couples retenus (atelier 3).</div>}
      <EntityList
        stepId="o5a"
        items={rows.map((r) => ({ ...r, id: r.risk.id }))}
        title={(r) => (
          <>
            <b style={{ color: SEVERITY_COLOR[r.severity ?? 0] }}>{r.code}</b> {r.route.label} <span class="badge">G{r.severity ?? '?'}</span>
            <span class="badge">V{r.likelihood ?? '?'}</span> <LevelBadge data={data} level={r.level} />
          </>
        )}
        render={(r) => {
          const p = (fn: (x: Risk) => void, key?: string) => update((d) => patchById(d.risks, r.risk.id, fn), key);
          const b = r.breakdown;
          return (
            <>
              <Field label="Description du scénario de risque" wide>
                <TextArea value={r.risk.description} rows={3} onChange={(v) => p((x) => (x.description = v), `${r.risk.id}.d`)} />
              </Field>
              <div class="grid-2">
                <Field label="Responsable">
                  <TextInput value={r.risk.owner} onChange={(v) => p((x) => (x.owner = v), `${r.risk.id}.o`)} />
                </Field>
                <Field label="Commentaires">
                  <TextInput value={r.risk.comments} onChange={(v) => p((x) => (x.comments = v), `${r.risk.id}.c`)} />
                </Field>
              </div>
              <p class="small">
                Vraisemblance proposée : <b>{b.suggested ? `V${b.suggested}` : '—'}</b> = minimum de : passage à l’acte de la source de risque (V{b.origin ?? '?'}), hypothèses sur
                l’écosystème ({b.hypotheses ? `V${b.hypotheses}` : 'aucune'}), scénario opérationnel ({b.operational ? `V${b.operational}` : 'non évalué'}).
              </p>
              <Field label="Vraisemblance retenue" hint="Cliquer un autre niveau pour surcharger la proposition.">
                <LevelPicker levels={LIKELIHOOD_LEVELS} value={r.likelihood} onChange={(v) => p((x) => (x.likelihoodOverride = v === b.suggested ? null : v))} />
              </Field>
            </>
          );
        }}
      />
      <ScalesBox data={data} />
    </>
  );
}

/* ---------- 5.2 Synthèse des risques (cartographies) ---------- */

export function RiskMapsView({ data }: P) {
  const rows = riskRows(data);
  return (
    <div class="grid-2">
      <Figure title="Synthèse des risques initiaux">
        <RiskMatrix items={matrixItems(rows, false)} scales={{ gravity: data.scales.severity, likelihood: data.scales.likelihood, riskMatrix: data.scales.riskMatrix }} gravityLabel="SÉVÉRITÉ" hints={HEATMAP_HINTS} />
      </Figure>
      <Figure title="Risques résiduels">
        <RiskMatrix items={matrixItems(rows, true)} scales={{ gravity: data.scales.severity, likelihood: data.scales.likelihood, riskMatrix: data.scales.riskMatrix }} gravityLabel="SÉVÉRITÉ" />
      </Figure>
    </div>
  );
}

/* ---------- 5.3 Traitement des risques ---------- */

export function TreatmentView({ data, update }: P) {
  const rows = riskRows(data);
  const riskOptions = rows.map((r) => ({ value: r.risk.id, label: r.code }));
  const proposals = [
    ...data.ecosystemMeasures.map((m) => ({ label: m.label, origin: 'ecosystem' as const, riskIds: rows.filter((r) => r.route.stakeholderIds.some((s) => m.stakeholderIds.includes(s))).map((r) => r.risk.id) })),
    ...data.operationalScenarios.flatMap((o) => {
      const risk = rows.find((r) => r.route.id === o.routeId);
      return o.phases.flatMap((ph) => ph.proposed.filter(Boolean).map((label) => ({ label, origin: 'operational' as const, riskIds: risk ? [risk.risk.id] : [] })));
    }),
  ].filter((x) => x.label && !data.treatmentActions.some((a) => a.label === x.label));
  return (
    <>
      <p class="board-hint">Options de traitement de l’ISO 27005. Regroupez les risques traités par les mêmes mesures : chaque mesure n’apparaît qu’une fois.</p>
      <Figure title="Traitement des risques">
        <TreatmentBoard data={data} rows={rows} />
      </Figure>
      <section class="card">
        <h3>Option de traitement par risque</h3>
        <table class="table">
          <tbody>
            {rows.map((r) => (
              <tr key={r.risk.id}>
                <td>
                  <b>{r.code}</b> <LevelBadge data={data} level={r.level} />
                </td>
                <td class="small">{r.risk.description.slice(0, 140) || r.route.label}</td>
                <td>
                  <Select value={r.risk.treatment} options={TREATMENT} onChange={(v) => update((d) => patchById(d.risks, r.risk.id, (x) => (x.treatment = v)))} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {proposals.length > 0 && (
        <div class="notice notice-info">
          {proposals.length} mesure(s) proposée(s) aux ateliers 3 et 4 ne figurent pas encore au traitement.{' '}
          <button
            type="button"
            class="btn btn-small"
            onClick={() => update((d) => proposals.forEach((x) => d.treatmentActions.push({ id: newId('ta'), label: x.label, kind: 'measure', dueDate: '', riskIds: x.riskIds, origin: x.origin })))}
          >
            Les reprendre (puis supprimer celles non retenues)
          </button>
        </div>
      )}
      <EntityList
        stepId="o5c"
        items={data.treatmentActions}
        title={(a, i) => (
          <>
            <b>{a.label || `Action ${i + 1}`}</b> <span class="muted small">· {ACTION_KIND[a.kind]} · {a.riskIds.map((id) => rows.find((r) => r.risk.id === id)?.code).join(', ')}</span>
          </>
        )}
        addLabel="Ajouter une mesure ou une action"
        onAdd={() => update((d) => void d.treatmentActions.push({ id: newId('ta'), label: '', kind: 'measure', dueDate: '', riskIds: [], origin: 'new' }))}
        onRemove={(id) => update((d) => removeById(d.treatmentActions, id))}
        render={(a) => {
          const p = (fn: (x: TreatmentAction) => void, key?: string) => update((d) => patchById(d.treatmentActions, a.id, fn), key);
          return (
            <>
              <div class="grid-3">
                <Field label="Libellé">
                  <TextInput value={a.label} onChange={(v) => p((x) => (x.label = v), `${a.id}.l`)} />
                </Field>
                <Field label="Nature">
                  <Select value={a.kind} options={ACTION_KIND} onChange={(v) => p((x) => (x.kind = v))} />
                </Field>
                <Field label="Échéance">
                  <TextInput type="date" value={a.dueDate} onChange={(v) => p((x) => (x.dueDate = v))} />
                </Field>
              </div>
              <Field label="Risques traités" wide>
                <MultiPick values={a.riskIds} onChange={(v) => p((x) => (x.riskIds = v))} options={riskOptions} />
              </Field>
            </>
          );
        }}
      />
    </>
  );
}

/* ---------- 5.4 Registre des risques résiduels ---------- */

export function ResidualRegistryView({ data, update }: P) {
  const rows = riskRows(data);
  return (
    <>
      <p class="board-hint">Renommer (RRx) et reformuler les risques après traitement, sauf en cas d’acceptation, pour refléter les options retenues.</p>
      <EntityList
        stepId="o5d"
        items={rows.map((r) => ({ ...r, id: r.risk.id }))}
        empty="Aucun scénario de risque."
        title={(r) => (
          <>
            <b>{r.residualCode}</b> <span class="muted small">(initial {r.code}, {TREATMENT[r.risk.treatment]})</span> <LevelBadge data={data} level={r.residualLevel} />
          </>
        )}
        render={(r) => {
          const p = (fn: (x: Risk) => void, key?: string) => update((d) => patchById(d.risks, r.risk.id, fn), key);
          return (
            <>
              <Field label="Description du risque résiduel" hint="Inclure les mesures de sécurité retenues et les vulnérabilités résiduelles." wide>
                <TextArea value={r.risk.residualDescription} rows={3} placeholder={r.risk.description} onChange={(v) => p((x) => (x.residualDescription = v), `${r.risk.id}.rd`)} />
              </Field>
              <div class="grid-3">
                <Field label="Identifiant">
                  <TextInput value={r.risk.residualCode} placeholder={r.residualCode} onChange={(v) => p((x) => (x.residualCode = v), `${r.risk.id}.rc`)} />
                </Field>
                <Field label="Responsable">
                  <TextInput value={r.risk.residualOwner} placeholder={r.risk.owner} onChange={(v) => p((x) => (x.residualOwner = v), `${r.risk.id}.ro`)} />
                </Field>
                <Field label="Commentaires">
                  <TextInput value={r.risk.residualComments} onChange={(v) => p((x) => (x.residualComments = v), `${r.risk.id}.rx`)} />
                </Field>
              </div>
              <div class="grid-2">
                <Field label={`Sévérité résiduelle (initiale G${r.severity ?? '?'})`}>
                  <LevelPicker compact levels={LIKELIHOOD_LEVELS.map((l) => ({ ...l, label: 'G' + l.value }))} value={r.residualSeverity} onChange={(v) => p((x) => (x.residualSeverity = v === r.severity ? null : v))} />
                </Field>
                <Field label={`Vraisemblance résiduelle (initiale V${r.likelihood ?? '?'})`}>
                  <LevelPicker compact levels={LIKELIHOOD_LEVELS} value={r.residualLikelihood} onChange={(v) => p((x) => (x.residualLikelihood = v === r.likelihood ? null : v))} />
                </Field>
              </div>
            </>
          );
        }}
      />
    </>
  );
}

/* ---------- Synthèse de l'étude ---------- */

export function SynthesisView({ data, update }: P) {
  const s = data.synthesis;
  const set = (k: 'w1' | 'w2' | 'w3' | 'w4' | 'w5' | 'conclusion') => (v: string) => update((d) => void (d.synthesis[k] = v), `syn.${k}`);
  return (
    <>
      <p class="board-hint">Conseil : rédiger un paragraphe à la clôture de chaque atelier.</p>
      {(['w1', 'w2', 'w3', 'w4', 'w5'] as const).map((k, i) => (
        <Field key={k} label={`Atelier ${i + 1}`} wide>
          <TextArea value={s[k]} rows={3} onChange={set(k)} />
        </Field>
      ))}
      <Field label="Synthèse générale et conclusion" wide>
        <TextArea value={s.conclusion} rows={4} onChange={set('conclusion')} />
      </Field>
      <Checkbox
        checked={s.showParticipants}
        onChange={(v) => update((d) => void (d.synthesis.showParticipants = v))}
        label="Afficher la liste nominative des participants dans le rapport (vérifier d’abord l’accord des personnes, notamment des tiers)"
      />
    </>
  );
}
