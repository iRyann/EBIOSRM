import { useState } from 'preact/hooks';
import { newId } from '../../../core/ids';
import type { StepViewProps } from '../../../core/method';
import { EntityList, move, removeById } from '../../../ui/EntityList';
import { Figure } from '../../../ui/Figure';
import { Field, LevelPicker, MultiPick, Select, TextArea, TextInput } from '../../../ui/fields';
import { allPaths, pathGravity, propagateLikelihood, relevance, scenarioLikelihood } from '../calc';
import { CTRE_PHASES } from '../defaults';
import { AttackGraph, LIKELIHOOD_COLORS } from '../figures/AttackGraph';
import type { EbiosData, ElementaryAction, OperationalScenario } from '../schema';
import { gravityColor, levelLabel, levels, patchById, scenarioTitle, srovLabel } from './common';

type P = StepViewProps<EbiosData>;

export function opTitle(d: EbiosData, o: OperationalScenario): string {
  const ref = allPaths(d).find((r) => r.path.id === o.attackPathId);
  if (!ref) return 'Scénario opérationnel';
  const i = d.strategicScenarios.indexOf(ref.scenario);
  const j = ref.scenario.paths.indexOf(ref.path);
  return `${scenarioTitle(d, ref.scenario, i)} · chemin ${j + 1}${ref.path.label ? ' — ' + ref.path.label : ''}`;
}

function newOperational(attackPathId: string): OperationalScenario {
  return {
    id: newId('so'),
    attackPathId,
    description: '',
    method: 'elementary',
    expressLikelihood: null,
    likelihoodOverride: null,
    justification: '',
    phases: CTRE_PHASES.map((p) => ({ ...p })),
    actions: [],
    links: [],
  };
}

function ActionEditor(props: { data: EbiosData; sc: OperationalScenario; action: ElementaryAction; patch: (fn: (o: OperationalScenario) => void, key?: string) => void }) {
  const { data, sc, action: a, patch } = props;
  const pa = (fn: (x: ElementaryAction) => void, key?: string) => patch((o) => patchById(o.actions, a.id, fn), key);
  const preds = sc.links.filter((l) => l.to === a.id).map((l) => l.from);
  return (
    <div class="card card-inner">
      <h4>Action sélectionnée</h4>
      <Field label="Libellé" wide>
        <TextInput value={a.label} onChange={(v) => pa((x) => (x.label = v), `${a.id}.l`)} />
      </Field>
      <div class="grid-2">
        <Field label="Phase">
          <Select value={a.phaseId} options={sc.phases.map((p) => ({ value: p.id, label: p.label }))} onChange={(v) => pa((x) => (x.phaseId = v))} />
        </Field>
        <Field label="Vraisemblance élémentaire">
          <LevelPicker compact levels={levels(data.scales.elementaryLikelihood)} value={a.likelihood} onChange={(v) => pa((x) => (x.likelihood = v))} colors={(v) => LIKELIHOOD_COLORS[v] ?? '#ddd'} />
        </Field>
      </div>
      <Field label="Précédée par" hint="Actions dont celle-ci est la suite." wide>
        <MultiPick
          values={preds}
          options={sc.actions.filter((x) => x.id !== a.id).map((x) => ({ value: x.id, label: x.label || '(sans libellé)' }))}
          onChange={(v) =>
            patch((o) => {
              o.links = o.links.filter((l) => l.to !== a.id || v.includes(l.from));
              for (const from of v) if (!o.links.some((l) => l.from === from && l.to === a.id)) o.links.push({ id: newId('lnk'), from, to: a.id });
            })
          }
        />
      </Field>
      {preds.length > 1 && (
        <Field label="Combinaison des actions précédentes">
          <Select value={a.join} options={{ or: 'OU — l’une suffit', and: 'ET — toutes sont nécessaires' }} onChange={(v) => pa((x) => (x.join = v))} />
        </Field>
      )}
      <Field label="Biens supports ciblés" hint="Les biens supports qui apparaissent dans les scénarios opérationnels sont critiques." wide>
        <MultiPick values={a.supportingAssetIds} onChange={(v) => pa((x) => (x.supportingAssetIds = v))} options={data.supportingAssets.map((s) => ({ value: s.id, label: s.name }))} empty="Aucun bien support (1.B)." />
      </Field>
      <Field label="Écarts du socle exploités" wide>
        <MultiPick values={a.gapIds} onChange={(v) => pa((x) => (x.gapIds = v))} options={data.baseline.gaps.map((g) => ({ value: g.id, label: g.requirement || g.description || 'Écart' }))} empty="Aucun écart (1.D)." />
      </Field>
      <div class="grid-2">
        <Field label="Techniques (ex. MITRE ATT&CK)" hint="Séparées par des virgules, ex. T1566, T1078.">
          <TextInput value={a.techniques.join(', ')} onChange={(v) => pa((x) => (x.techniques = v.split(',').map((t) => t.trim()).filter(Boolean)), `${a.id}.tech`)} />
        </Field>
        <Field label="Description / justification">
          <TextArea value={a.description} rows={2} onChange={(v) => pa((x) => (x.description = v), `${a.id}.d`)} />
        </Field>
      </div>
    </div>
  );
}

function OperationalEditor({ data, sc, update }: { data: EbiosData; sc: OperationalScenario; update: P['update'] }) {
  const [selected, setSelected] = useState<string | undefined>(sc.actions[0]?.id);
  const patch = (fn: (o: OperationalScenario) => void, key?: string) => update((d) => patchById(d.operationalScenarios, sc.id, fn), key);
  const result = propagateLikelihood(sc);
  const sel = sc.actions.find((a) => a.id === selected);
  const addAction = (phaseId: string) => {
    const id = newId('ae');
    patch((o) => {
      o.actions.push({ id, label: '', phaseId, description: '', supportingAssetIds: [], likelihood: null, join: 'or', techniques: [], gapIds: [] });
      if (sel && phaseId !== sel.phaseId) o.links.push({ id: newId('lnk'), from: sel.id, to: id });
    });
    setSelected(id);
  };
  return (
    <>
      <Field label="Description du mode opératoire" wide>
        <TextArea value={sc.description} rows={2} onChange={(v) => patch((o) => (o.description = v), `${sc.id}.d`)} />
      </Field>
      <div class="toolbar">
        <span>Ajouter une action :</span>
        {sc.phases.map((ph) => (
          <button type="button" key={ph.id} class="btn btn-small" onClick={() => addAction(ph.id)}>
            + {ph.label}
          </button>
        ))}
        {sel && (
          <button
            type="button"
            class="btn btn-small btn-danger"
            onClick={() => {
              if (!confirm('Supprimer l’action sélectionnée ?')) return;
              patch((o) => {
                removeById(o.actions, sel.id);
                o.links = o.links.filter((l) => l.from !== sel.id && l.to !== sel.id);
              });
              setSelected(undefined);
            }}
          >
            Supprimer l’action sélectionnée
          </button>
        )}
      </div>
      <p class="muted small">Cliquez sur une action pour la modifier. Une nouvelle action ajoutée dans une autre phase est reliée à l’action sélectionnée. En rouge : mode opératoire de moindre effort.</p>
      <Figure title={`Graphe d’attaque — ${opTitle(data, sc)}`}>
        <AttackGraph scenario={sc} result={result} scales={data.scales} selectedId={selected} onSelect={setSelected} />
      </Figure>
      {result.hasCycle && <div class="notice notice-warn">Le graphe contient un cycle : vérifiez les enchaînements.</div>}
      {sel && <ActionEditor data={data} sc={sc} action={sel} patch={patch} />}
      <details class="card">
        <summary>Phases du modèle d’attaque ({sc.phases.map((p) => p.label).join(' → ')})</summary>
        <p class="muted small">Le guide utilise Connaître / Rentrer / Trouver / Exploiter ; tout autre modèle (ex. cyber kill chain) peut être utilisé.</p>
        {sc.phases.map((ph, i) => (
          <div class="stringlist-row" key={ph.id}>
            <input class="input" value={ph.label} onInput={(e) => patch((o) => void (o.phases[i]!.label = (e.currentTarget as HTMLInputElement).value), `${sc.id}.ph${i}`)} />
            <button type="button" class="btn-icon" disabled={i === 0} onClick={() => patch((o) => move(o.phases, i, i - 1))}>
              ↑
            </button>
            <button
              type="button"
              class="btn-icon"
              title="Retirer la phase"
              disabled={sc.actions.some((a) => a.phaseId === ph.id)}
              onClick={() => patch((o) => removeById(o.phases, ph.id))}
            >
              ×
            </button>
          </div>
        ))}
        <button type="button" class="btn btn-small" onClick={() => patch((o) => void o.phases.push({ id: newId('ph'), label: 'Nouvelle phase' }))}>
          + Ajouter une phase
        </button>
      </details>
    </>
  );
}

/* ---------- 4.A Élaborer les scénarios opérationnels ---------- */

export function OperationalView({ data, update }: P) {
  const retained = allPaths(data).filter((r) => r.path.retained);
  const missing = retained.filter((r) => !data.operationalScenarios.some((o) => o.attackPathId === r.path.id));
  return (
    <>
      {missing.length > 0 && (
        <div class="notice notice-info">
          {missing.length} chemin(s) d’attaque retenu(s) sans scénario opérationnel.{' '}
          <button type="button" class="btn btn-small" onClick={() => update((d) => missing.forEach((r) => d.operationalScenarios.push(newOperational(r.path.id))))}>
            Créer les scénarios manquants
          </button>
          <span class="muted small"> Il n’est pas nécessaire de détailler tous les chemins d’un même scénario stratégique (note 29).</span>
        </div>
      )}
      <EntityList
        stepId="4a"
        items={data.operationalScenarios}
        empty="Aucun scénario opérationnel. Retenez des chemins d’attaque en 3.B puis créez les scénarios."
        title={(o) => {
          const v = scenarioLikelihood(o);
          return (
            <>
              <b>{opTitle(data, o)}</b>
              <span class="badge" style={{ background: LIKELIHOOD_COLORS[v ?? 0] }}>
                {levelLabel(data.scales.likelihood, v, 'V')}
              </span>
            </>
          );
        }}
        onRemove={(id) => update((d) => removeById(d.operationalScenarios, id))}
        render={(o) => <OperationalEditor data={data} sc={o} update={update} />}
      />
    </>
  );
}

/* ---------- 4.B Évaluer la vraisemblance ---------- */

export function LikelihoodView({ data, update }: P) {
  const vl = levels(data.scales.likelihood);
  return (
    <>
      <EntityList
        stepId="4b"
        items={data.operationalScenarios}
        empty="Aucun scénario opérationnel (4.A)."
        title={(o) => {
          const v = scenarioLikelihood(o);
          return (
            <>
              <b>{opTitle(data, o)}</b>
              <span class="badge" style={{ background: LIKELIHOOD_COLORS[v ?? 0] }}>
                {levelLabel(data.scales.likelihood, v, 'V')}
              </span>
            </>
          );
        }}
        render={(o) => {
          const p = (fn: (x: OperationalScenario) => void, key?: string) => update((d) => patchById(d.operationalScenarios, o.id, fn), key);
          const computed = o.method === 'express' ? o.expressLikelihood : propagateLikelihood(o).global;
          const ref = allPaths(data).find((r) => r.path.id === o.attackPathId);
          const srov = data.srovs.find((s) => s.id === ref?.scenario.srovId);
          const rel = srov ? relevance(srov, data.scales) : null;
          const final = scenarioLikelihood(o);
          const g = ref ? pathGravity(data, ref.scenario, ref.path) : null;
          return (
            <>
              <p class="muted small">
                {srov ? srovLabel(data, srov.id) : ''} · gravité{' '}
                {g != null && (
                  <span class="badge" style={{ background: gravityColor(g) }}>
                    G{g}
                  </span>
                )}
              </p>
              <Field label="Méthode d’évaluation">
                <Select
                  value={o.method}
                  options={{
                    elementary: 'Par actions élémentaires (vraisemblance globale = mode opératoire de moindre effort)',
                    express: 'Expresse : estimation directe de la vraisemblance globale',
                  }}
                  onChange={(v) => p((x) => (x.method = v))}
                />
              </Field>
              {o.method === 'express' ? (
                <Field label="Vraisemblance globale (express)" wide>
                  <LevelPicker levels={vl} value={o.expressLikelihood} onChange={(v) => p((x) => (x.expressLikelihood = v))} />
                </Field>
              ) : (
                <p>
                  Vraisemblance calculée à partir des actions élémentaires : <b>{levelLabel(data.scales.likelihood, computed, 'V')}</b>
                  {computed == null && <span class="muted"> (des actions du chemin ne sont pas cotées)</span>}
                </p>
              )}
              <Field label="Vraisemblance retenue" hint="Laisser la valeur calculée, ou cliquer un autre niveau pour la surcharger (justification requise)." wide>
                <LevelPicker levels={vl} value={final} onChange={(v) => p((x) => (x.likelihoodOverride = v === computed ? null : v))} />
              </Field>
              <Field label="Justification" hint="Facteurs aggravants, vulnérabilités observées, capacités de détection et de réaction…" wide>
                <TextArea value={o.justification} rows={3} onChange={(v) => p((x) => (x.justification = v), `${o.id}.j`)} />
              </Field>
              {final != null && rel != null && Math.abs(final / data.scales.likelihood.length - rel / data.scales.relevance.length) > 0.5 && (
                <div class="notice notice-warn">
                  Écart notable entre la vraisemblance (V{final}) et la pertinence du couple SR/OV ({levelLabel(data.scales.relevance, rel)}) : vérifier la cohérence (p. 65).
                </div>
              )}
            </>
          );
        }}
      />
      <section class="card">
        <h3>Synthèse</h3>
        <table class="table">
          <thead>
            <tr>
              <th>Chemin d’attaque stratégique (scénario opérationnel associé)</th>
              <th>Vraisemblance globale</th>
            </tr>
          </thead>
          <tbody>
            {data.operationalScenarios.map((o) => (
              <tr key={o.id}>
                <td>{opTitle(data, o)}</td>
                <td>{levelLabel(data.scales.likelihood, scenarioLikelihood(o), 'V')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
