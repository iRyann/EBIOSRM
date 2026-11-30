import { newId } from '../../../core/ids';
import type { StepViewProps } from '../../../core/method';
import { EntityList, move, removeById } from '../../../ui/EntityList';
import { Figure } from '../../../ui/Figure';
import { Checkbox, Field, LevelPicker, MultiPick, NumberInput, Select, TextArea, TextInput } from '../../../ui/fields';
import { ParticipantsEditor } from '../../../ui/Participants';
import { Kiviat } from '../figures/Kiviat';
import { ASSET_KIND, CRITERIA, FRAMEWORK_STATUS, FRAMEWORK_TYPE, IMPACTS, NATURE, RACI_LABEL } from '../labels';
import type { EbiosData, ImpactCategory, Raci, SecurityCriterion } from '../schema';
import { bvName, gravityColor, levels, patchById } from './common';

type P = StepViewProps<EbiosData>;
const WORKSHOPS = ['1', '2', '3', '4', '5'];

/* ---------- 1.A Cadre de l'étude ---------- */

export function FramingView({ study, data, update, updateStudy }: P) {
  const f = data.framing;
  const set = (k: 'studyObject' | 'objectives' | 'scopeIn' | 'scopeOut' | 'hypotheses' | 'constraints' | 'planning' | 'riskOwnerId') => (v: string) =>
    update((d) => void (d.framing[k] = v), `framing.${k}`);
  const toggleRaci = (ws: string, pid: string, r: Raci) =>
    update((d) => {
      const byWs = (d.framing.raci[ws] ??= {});
      const cur = byWs[pid] ?? [];
      byWs[pid] = cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r];
    });
  return (
    <>
      <section class="card">
        <h3>Objet et objectifs</h3>
        <div class="grid-2">
          <Field label="Objet de l’étude" hint="Système, produit, service ou organisation étudié.">
            <TextArea value={f.studyObject} onChange={set('studyObject')} />
          </Field>
          <Field label="Objectifs de l’étude" hint="Ex. homologation, mise en place d’un processus de management du risque, certification produit.">
            <TextArea value={f.objectives} onChange={set('objectives')} />
          </Field>
          <Field label="Périmètre inclus">
            <TextArea value={f.scopeIn} onChange={set('scopeIn')} />
          </Field>
          <Field label="Hors périmètre">
            <TextArea value={f.scopeOut} onChange={set('scopeOut')} />
          </Field>
          <Field label="Hypothèses">
            <TextArea value={f.hypotheses} onChange={set('hypotheses')} />
          </Field>
          <Field label="Contraintes">
            <TextArea value={f.constraints} onChange={set('constraints')} />
          </Field>
        </div>
      </section>
      <section class="card">
        <h3>Participants</h3>
        <ParticipantsEditor study={study} updateStudy={updateStudy as never} />
      </section>
      <section class="card">
        <h3>Rôles et responsabilités (RACI)</h3>
        {study.participants.length === 0 ? (
          <p class="muted">Ajoutez des participants pour renseigner la matrice.</p>
        ) : (
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Participant</th>
                  {WORKSHOPS.map((w) => (
                    <th key={w}>Atelier {w}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {study.participants.map((p) => (
                  <tr key={p.id}>
                    <td>
                      {p.name || '(sans nom)'}
                      <div class="muted small">{p.role}</div>
                    </td>
                    {WORKSHOPS.map((w) => (
                      <td key={w} class="raci-cell">
                        {(['R', 'A', 'C', 'I'] as Raci[]).map((r) => {
                          const on = f.raci[w]?.[p.id]?.includes(r);
                          return (
                            <button type="button" key={r} class={'raci' + (on ? ' raci-on' : '')} aria-pressed={!!on} title={RACI_LABEL[r]} onClick={() => toggleRaci(w, p.id, r)}>
                              {r}
                            </button>
                          );
                        })}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Field label="Personne qui accepte les risques résiduels" hint="À identifier dès le cadrage (guide p. 19).">
          <Select
            value={f.riskOwnerId}
            onChange={set('riskOwnerId')}
            placeholder="— Choisir —"
            options={study.participants.map((p) => ({ value: p.id, label: p.name || '(sans nom)' }))}
          />
        </Field>
      </section>
      <section class="card">
        <h3>Cadre temporel</h3>
        <div class="grid-3">
          <Field label="Cycle stratégique (mois)" hint="Communément 36 mois en homologation.">
            <NumberInput value={f.strategicCycleMonths} min={1} onChange={(v) => update((d) => void (d.framing.strategicCycleMonths = v), 'framing.sc')} />
          </Field>
          <Field label="Cycle opérationnel (mois)" hint="Communément 12 mois en homologation.">
            <NumberInput value={f.operationalCycleMonths} min={1} onChange={(v) => update((d) => void (d.framing.operationalCycleMonths = v), 'framing.oc')} />
          </Field>
          <Field label="Planning des ateliers">
            <TextArea value={f.planning} onChange={set('planning')} rows={2} />
          </Field>
        </div>
      </section>
    </>
  );
}

/* ---------- 1.B Périmètre métier et technique ---------- */

export function PerimeterView({ data, update }: P) {
  const needLevels = levels(data.scales.securityNeed);
  return (
    <>
      <h3 class="section-title">Missions</h3>
      <EntityList
        stepId="1b"
        items={data.missions}
        title={(m, i) => <b>{m.name || `Mission ${i + 1}`}</b>}
        addLabel="Ajouter une mission"
        onAdd={() => update((d) => void d.missions.push({ id: newId('mis'), name: '', description: '' }))}
        onRemove={(id) => update((d) => removeById(d.missions, id))}
        onMove={(a, b) => update((d) => move(d.missions, a, b))}
        render={(m) => (
          <div class="grid-2">
            <Field label="Mission" hint="Finalité, raison d’être de l’objet étudié.">
              <TextInput value={m.name} onChange={(v) => update((d) => patchById(d.missions, m.id, (x) => (x.name = v)), `${m.id}.name`)} />
            </Field>
            <Field label="Description">
              <TextArea value={m.description} rows={2} onChange={(v) => update((d) => patchById(d.missions, m.id, (x) => (x.description = v)), `${m.id}.desc`)} />
            </Field>
          </div>
        )}
      />
      <h3 class="section-title">Valeurs métier</h3>
      <EntityList
        stepId="1b"
        items={data.businessValues}
        title={(b, i) => (
          <>
            <b>{b.name || `Valeur métier ${i + 1}`}</b> <span class="muted">· {NATURE[b.nature]}</span>
          </>
        )}
        addLabel="Ajouter une valeur métier"
        onAdd={() =>
          update((d) => void d.businessValues.push({ id: newId('vm'), name: '', nature: 'process', description: '', missionIds: [], owner: '', needs: {}, notes: '' }))
        }
        onRemove={(id) => update((d) => removeById(d.businessValues, id))}
        removeConfirm={() => 'Supprimer cette valeur métier ? Les événements redoutés associés seront détachés.'}
        onMove={(a, b) => update((d) => move(d.businessValues, a, b))}
        render={(b) => {
          const p = (fn: (x: (typeof data.businessValues)[number]) => void, key?: string) => update((d) => patchById(d.businessValues, b.id, fn), key);
          return (
            <>
              <div class="grid-3">
                <Field label="Dénomination">
                  <TextInput value={b.name} onChange={(v) => p((x) => (x.name = v), `${b.id}.name`)} />
                </Field>
                <Field label="Nature">
                  <Select value={b.nature} options={NATURE} onChange={(v) => p((x) => (x.nature = v))} />
                </Field>
                <Field label="Propriétaire" hint="Interne ou externe.">
                  <TextInput value={b.owner} onChange={(v) => p((x) => (x.owner = v), `${b.id}.owner`)} />
                </Field>
              </div>
              <Field label="Description" wide>
                <TextArea value={b.description} onChange={(v) => p((x) => (x.description = v), `${b.id}.desc`)} />
              </Field>
              <Field label="Missions concernées" wide>
                <MultiPick
                  values={b.missionIds}
                  onChange={(v) => p((x) => (x.missionIds = v))}
                  options={data.missions.map((m) => ({ value: m.id, label: m.name }))}
                  empty="Aucune mission saisie."
                />
              </Field>
              <div class="needs">
                <span class="field-label">Besoins de sécurité (facultatif)</span>
                {(Object.keys(CRITERIA) as SecurityCriterion[]).map((c) => (
                  <div class="need" key={c}>
                    <span>{CRITERIA[c]}</span>
                    <LevelPicker compact levels={needLevels} value={b.needs[c] ?? null} onChange={(v) => p((x) => (x.needs[c] = v))} label={CRITERIA[c]} />
                  </div>
                ))}
              </div>
            </>
          );
        }}
      />
      <h3 class="section-title">Biens supports</h3>
      <EntityList
        stepId="1b"
        items={data.supportingAssets}
        title={(a, i) => (
          <>
            <b>{a.name || `Bien support ${i + 1}`}</b> <span class="muted">· {ASSET_KIND[a.kind]}</span>
          </>
        )}
        addLabel="Ajouter un bien support"
        onAdd={() =>
          update((d) =>
            void d.supportingAssets.push({ id: newId('bs'), name: '', kind: 'digital', description: '', owner: '', ownerExternal: false, businessValueIds: [], notes: '' }),
          )
        }
        onRemove={(id) => update((d) => removeById(d.supportingAssets, id))}
        onMove={(a, b) => update((d) => move(d.supportingAssets, a, b))}
        render={(a) => {
          const p = (fn: (x: (typeof data.supportingAssets)[number]) => void, key?: string) => update((d) => patchById(d.supportingAssets, a.id, fn), key);
          return (
            <>
              <div class="grid-3">
                <Field label="Dénomination">
                  <TextInput value={a.name} onChange={(v) => p((x) => (x.name = v), `${a.id}.name`)} />
                </Field>
                <Field label="Nature">
                  <Select value={a.kind} options={ASSET_KIND} onChange={(v) => p((x) => (x.kind = v))} />
                </Field>
                <Field label="Propriétaire">
                  <TextInput value={a.owner} onChange={(v) => p((x) => (x.owner = v), `${a.id}.owner`)} />
                </Field>
              </div>
              <Checkbox
                checked={a.ownerExternal}
                onChange={(v) => p((x) => (x.ownerExternal = v))}
                label="Propriétaire externe (si sa sécurité ne dépend pas de l’objet étudié, c’est plutôt une partie prenante)"
              />
              <Field label="Description" wide>
                <TextArea value={a.description} rows={2} onChange={(v) => p((x) => (x.description = v), `${a.id}.desc`)} />
              </Field>
              <Field label="Valeurs métier supportées" wide>
                <MultiPick
                  values={a.businessValueIds}
                  onChange={(v) => p((x) => (x.businessValueIds = v))}
                  options={data.businessValues.map((b) => ({ value: b.id, label: b.name }))}
                  empty="Aucune valeur métier saisie."
                />
              </Field>
            </>
          );
        }}
      />
    </>
  );
}

/* ---------- 1.C Événements redoutés ---------- */

export function FearedEventsView({ data, update }: P) {
  const gl = levels(data.scales.gravity);
  if (!data.businessValues.length) return <div class="empty">Saisissez d’abord les valeurs métier (étape 1.B).</div>;
  return (
    <>
      {data.businessValues.map((bv) => {
        const list = data.fearedEvents.filter((f) => f.businessValueId === bv.id);
        return (
          <div key={bv.id}>
            <h3 class="section-title">{bvName(data, bv.id)}</h3>
            <EntityList
              stepId="1c"
              items={list}
              title={(f, i) => (
                <>
                  <b>{f.label || `Événement redouté ${i + 1}`}</b>
                  {f.gravity != null && (
                    <span class="badge" style={{ background: gravityColor(f.gravity) }}>
                      G{f.gravity}
                    </span>
                  )}
                </>
              )}
              addLabel="Ajouter un événement redouté"
              onAdd={() =>
                update((d) =>
                  void d.fearedEvents.push({
                    id: newId('er'),
                    businessValueId: bv.id,
                    label: '',
                    criteria: [],
                    impacts: [],
                    impactDetail: '',
                    threshold: '',
                    gravity: null,
                    justification: '',
                  }),
                )
              }
              onRemove={(id) => update((d) => removeById(d.fearedEvents, id))}
              render={(f) => {
                const p = (fn: (x: (typeof data.fearedEvents)[number]) => void, key?: string) => update((d) => patchById(d.fearedEvents, f.id, fn), key);
                return (
                  <>
                    <Field label="Événement redouté" hint="Expression courte ou scénario permettant de comprendre le préjudice." wide>
                      <TextInput value={f.label} onChange={(v) => p((x) => (x.label = v), `${f.id}.label`)} />
                    </Field>
                    <div class="grid-2">
                      <Field label="Critère de sécurité atteint">
                        <MultiPick
                          values={f.criteria}
                          onChange={(v) => p((x) => (x.criteria = v as SecurityCriterion[]))}
                          options={(Object.keys(CRITERIA) as SecurityCriterion[]).map((c) => ({ value: c, label: CRITERIA[c] }))}
                        />
                      </Field>
                      {f.criteria.includes('D') && (
                        <Field label="Seuil de dégradation" hint="Ex. indisponibilité supérieure à 2 heures.">
                          <TextInput value={f.threshold} onChange={(v) => p((x) => (x.threshold = v), `${f.id}.thr`)} />
                        </Field>
                      )}
                    </div>
                    <Field label="Impacts" wide>
                      <MultiPick
                        values={f.impacts}
                        onChange={(v) => p((x) => (x.impacts = v as ImpactCategory[]))}
                        options={(Object.keys(IMPACTS) as ImpactCategory[]).map((c) => ({ value: c, label: IMPACTS[c] }))}
                      />
                    </Field>
                    <Field label="Détail des impacts (internes, externes, directs, indirects)" wide>
                      <TextArea value={f.impactDetail} rows={2} onChange={(v) => p((x) => (x.impactDetail = v), `${f.id}.imp`)} />
                    </Field>
                    <Field label="Gravité" wide>
                      <LevelPicker levels={gl} value={f.gravity} onChange={(v) => p((x) => (x.gravity = v))} colors={gravityColor} label="Gravité" />
                    </Field>
                    <Field label="Justification de la gravité" hint="Conserver la justification de l’impact le plus grave (p. 27)." wide>
                      <TextArea value={f.justification} rows={2} onChange={(v) => p((x) => (x.justification = v), `${f.id}.just`)} />
                    </Field>
                  </>
                );
              }}
            />
          </div>
        );
      })}
    </>
  );
}

/* ---------- 1.D Socle de sécurité ---------- */

export function BaselineView({ data, update }: P) {
  const b = data.baseline;
  const gl = levels(data.scales.gravity);
  const vl = levels(data.scales.likelihood);
  return (
    <>
      <h3 class="section-title">Référentiels applicables</h3>
      <EntityList
        stepId="1d"
        items={b.frameworks}
        title={(f, i) => (
          <>
            <b>{f.name || `Référentiel ${i + 1}`}</b> <span class={`status status-${f.status}`}>{FRAMEWORK_STATUS[f.status]}</span>
          </>
        )}
        addLabel="Ajouter un référentiel"
        onAdd={() => update((d) => void d.baseline.frameworks.push({ id: newId('ref'), type: 'hygiene', name: '', status: 'unknown', coverage: null, notes: '' }))}
        onRemove={(id) => update((d) => removeById(d.baseline.frameworks, id))}
        onMove={(x, y) => update((d) => move(d.baseline.frameworks, x, y))}
        render={(f) => {
          const p = (fn: (x: (typeof b.frameworks)[number]) => void, key?: string) => update((d) => patchById(d.baseline.frameworks, f.id, fn), key);
          return (
            <div class="grid-4">
              <Field label="Type">
                <Select value={f.type} options={FRAMEWORK_TYPE} onChange={(v) => p((x) => (x.type = v))} />
              </Field>
              <Field label="Nom du référentiel" hint="Ex. Guide d’hygiène informatique de l’ANSSI, PSSI, ISO 27001…">
                <TextInput value={f.name} onChange={(v) => p((x) => (x.name = v), `${f.id}.name`)} />
              </Field>
              <Field label="État d’application">
                <Select value={f.status} options={FRAMEWORK_STATUS} onChange={(v) => p((x) => (x.status = v))} />
              </Field>
              <Field label="Taux d’application (%)" hint="Facultatif, pour le radar.">
                <input
                  class="input input-number"
                  type="number"
                  min={0}
                  max={100}
                  value={f.coverage ?? ''}
                  onInput={(e) => {
                    const raw = (e.currentTarget as HTMLInputElement).value;
                    p((x) => (x.coverage = raw === '' ? null : Math.max(0, Math.min(100, Number(raw)))), `${f.id}.cov`);
                  }}
                />
              </Field>
            </div>
          );
        }}
      />
      <Figure title="Couverture du socle de sécurité">
        <Kiviat frameworks={b.frameworks} />
      </Figure>
      <h3 class="section-title">Écarts</h3>
      <EntityList
        stepId="1d"
        items={b.gaps}
        title={(g, i) => <b>{g.requirement || g.description || `Écart ${i + 1}`}</b>}
        addLabel="Ajouter un écart"
        onAdd={() =>
          update((d) =>
            void d.baseline.gaps.push({ id: newId('gap'), frameworkId: '', requirement: '', description: '', justification: '', unintentionalRisk: false, gravity: null, likelihood: null }),
          )
        }
        onRemove={(id) => update((d) => removeById(d.baseline.gaps, id))}
        render={(g) => {
          const p = (fn: (x: (typeof b.gaps)[number]) => void, key?: string) => update((d) => patchById(d.baseline.gaps, g.id, fn), key);
          return (
            <>
              <div class="grid-2">
                <Field label="Référentiel">
                  <Select value={g.frameworkId} placeholder="—" options={b.frameworks.map((f) => ({ value: f.id, label: f.name || '(sans nom)' }))} onChange={(v) => p((x) => (x.frameworkId = v))} />
                </Field>
                <Field label="Exigence / règle" hint="Ex. Règle 37 : définir et appliquer une politique de sauvegarde.">
                  <TextInput value={g.requirement} onChange={(v) => p((x) => (x.requirement = v), `${g.id}.req`)} />
                </Field>
                <Field label="Écart constaté">
                  <TextArea value={g.description} rows={2} onChange={(v) => p((x) => (x.description = v), `${g.id}.desc`)} />
                </Field>
                <Field label="Justification / cause">
                  <TextArea value={g.justification} rows={2} onChange={(v) => p((x) => (x.justification = v), `${g.id}.just`)} />
                </Field>
              </div>
              <Checkbox
                checked={g.unintentionalRisk}
                onChange={(v) => p((x) => (x.unintentionalRisk = v))}
                label="L’écart fait émerger un risque non intentionnel (estimé en mode express et reporté sur la cartographie des risques)"
              />
              {g.unintentionalRisk && (
                <div class="grid-2">
                  <Field label="Gravité">
                    <LevelPicker compact levels={gl} value={g.gravity} onChange={(v) => p((x) => (x.gravity = v))} colors={gravityColor} />
                  </Field>
                  <Field label="Vraisemblance (express)">
                    <LevelPicker compact levels={vl} value={g.likelihood} onChange={(v) => p((x) => (x.likelihood = v))} />
                  </Field>
                </div>
              )}
            </>
          );
        }}
      />
      <section class="card">
        <h3>Décision sur la poursuite de l’étude</h3>
        <Select
          value={b.decision}
          placeholder="— À décider —"
          options={{
            continue: 'Poursuivre en considérant les non-conformités (les scénarios exploiteront les fragilités du socle)',
            reinforce_first: 'Écarts trop significatifs : renforcer le socle avant de poursuivre',
          }}
          onChange={(v) => update((d) => void (d.baseline.decision = v))}
        />
        <Field label="Justification de la décision" wide>
          <TextArea value={b.decisionJustification} onChange={(v) => update((d) => void (d.baseline.decisionJustification = v), 'baseline.dj')} />
        </Field>
      </section>
    </>
  );
}
