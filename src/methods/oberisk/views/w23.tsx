import { useState } from 'preact/hooks';
import { newId } from '../../../core/ids';
import { EntityList, move, removeById } from '../../../ui/EntityList';
import { Figure } from '../../../ui/Figure';
import { Checkbox, Field, LevelPicker, MultiPick, NumberInput, Select, Slider, TextArea, TextInput } from '../../../ui/fields';
import { OriginsBoard, PairsBoard } from '../boards/w2';
import { EcosystemMap, HypothesesBoard, StrategicBoard, ZONE_COLOR, ZONE_LABEL } from '../boards/w3';
import { danger, effectiveExposure, effectiveReliability, feLabel, feSeverity, positionToLevel, routeCode, routeSeverity, zoneOf } from '../calc';
import { AI_OBJECTIVES, GENERIC_OBJECTIVES, GENERIC_ORIGINS, MINISTRY_ORIGINS, STATE_MODES } from '../defaults';
import { ORIGIN_COLUMN, PAIR_STATUS, QUADRANT } from '../labels';
import type { AttackRoute, EcosystemMeasure, Hypothesis, Pair, RiskOrigin, Stakeholder } from '../schema';
import { LIKELIHOOD_LEVELS, patchById, type P } from './common';

const LIKELIHOOD_BAND = (p: number) => (p < 34 ? 'peu vraisemblable' : p < 67 ? 'moyennement vraisemblable' : 'très vraisemblable');

/* ---------- 2a Sources de risque ---------- */

export function OriginsView({ data, update }: P) {
  const [catalog, setCatalog] = useState<'generic' | 'ministry'>('generic');
  const add = (label = '', column: RiskOrigin['column'] = 'external') =>
    update((d) => void d.riskOrigins.push({ id: newId('sr'), label, column, likelihood: 50, justification: '' }));
  const ext = data.riskOrigins.filter((r) => r.column === 'external').length;
  const int = data.riskOrigins.filter((r) => r.column === 'internal').length;
  return (
    <>
      {data.riskOrigins.length > 0 && (!ext || !int) && (
        <div class="notice notice-info">Une colonne « externe » ou « interne » vide doit interroger la variété des sources de risque identifiées.</div>
      )}
      <p class="board-hint">
        Obérisk évalue la vraisemblance de passage à l’acte de chaque source de risque indépendamment de ses objectifs (simplification assumée par rapport à EBIOS RM). Déplacez les
        notes verticalement.
      </p>
      <Figure title="Sources de risque, suivant la vraisemblance de passage à l’acte">
        <OriginsBoard data={data} onMove={(id, l) => update((d) => patchById(d.riskOrigins, id, (x) => (x.likelihood = Math.round(l))), `drag.${id}`)} />
      </Figure>
      <section class="card">
        <h3>Catalogues</h3>
        <div class="toolbar">
          <Select value={catalog} options={{ generic: 'Sources de risque génériques', ministry: 'Catalogue ministériel 2023 des menaces et aléas (extrait)' }} onChange={setCatalog} />
        </div>
        <div class="chips">
          {(catalog === 'generic' ? GENERIC_ORIGINS : MINISTRY_ORIGINS).map((o) => (
            <button
              type="button"
              key={o}
              class="chip"
              onClick={() => add(o, /employé/.test(o) ? 'internal' : /Virus|Erreur/.test(o) ? 'accidental' : 'external')}
              title="Ajouter cette source de risque"
            >
              + {o}
            </button>
          ))}
        </div>
      </section>
      <EntityList
        stepId="o2a"
        items={data.riskOrigins}
        title={(r, i) => (
          <>
            <b>{r.label || `Source de risque ${i + 1}`}</b>{' '}
            <span class="muted small">
              · {ORIGIN_COLUMN[r.column]}
              {r.column !== 'excluded' ? ` · ${LIKELIHOOD_BAND(r.likelihood)}` : ''}
            </span>
          </>
        )}
        addLabel="Ajouter une source de risque"
        onAdd={() => add()}
        onRemove={(id) => update((d) => removeById(d.riskOrigins, id))}
        onMove={(x, y) => update((d) => move(d.riskOrigins, x, y))}
        render={(r) => {
          const p = (fn: (x: RiskOrigin) => void, key?: string) => update((d) => patchById(d.riskOrigins, r.id, fn), key);
          return (
            <>
              <div class="grid-2">
                <Field label="Source de risque">
                  <TextInput value={r.label} onChange={(v) => p((x) => (x.label = v), `${r.id}.l`)} />
                </Field>
                <Field label="Catégorie">
                  <Select value={r.column} options={ORIGIN_COLUMN} onChange={(v) => p((x) => (x.column = v))} />
                </Field>
              </div>
              {r.column !== 'excluded' && (
                <Field label={`Vraisemblance de passage à l’acte (${LIKELIHOOD_BAND(r.likelihood)}, V${positionToLevel(r.likelihood)})`} hint="Considérer motivation, privilèges, chemins d’attaque plus faciles, succès d’attaque." wide>
                  <Slider value={r.likelihood} left="peu vraisemblable" right="très vraisemblable" onChange={(v) => p((x) => (x.likelihood = v), `${r.id}.v`)} />
                </Field>
              )}
              <Field label={r.column === 'excluded' ? 'Justification de l’exclusion' : 'Justification'} hint="Les raisons sont souvent oubliées : documentez-les." wide>
                <TextArea value={r.justification} rows={2} onChange={(v) => p((x) => (x.justification = v), `${r.id}.j`)} />
              </Field>
            </>
          );
        }}
      />
    </>
  );
}

/* ---------- 2b Couples SR/OV ---------- */

export function PairsView({ data, update }: P) {
  const [catalog, setCatalog] = useState<'generic' | 'ai'>('generic');
  const origins = data.riskOrigins.filter((r) => r.column !== 'excluded');
  const add = (objective = '') =>
    update((d) => void d.pairs.push({ id: newId('pair'), code: '', originId: origins[0]?.id ?? '', objective, status: 'retained', justification: '' }));
  return (
    <>
      <Figure title="Couples {source de risque ; objectif visé}">
        <PairsBoard data={data} />
      </Figure>
      <section class="card">
        <h3>Objectifs visés : catalogues</h3>
        <Select value={catalog} options={{ generic: 'Objectifs visés génériques', ai: 'Objectifs visés propres aux modèles d’IA' }} onChange={setCatalog} />
        <div class="chips">
          {(catalog === 'generic' ? GENERIC_OBJECTIVES : AI_OBJECTIVES).map((o) => (
            <button type="button" key={o} class="chip" onClick={() => add(o)}>
              + {o}
            </button>
          ))}
        </div>
      </section>
      <EntityList
        stepId="o2b"
        items={data.pairs}
        title={(pr) => (
          <>
            <b>{pr.code || '—'}</b> {data.riskOrigins.find((r) => r.id === pr.originId)?.label || 'SR ?'} → {pr.objective || 'OV ?'}{' '}
            <span class="muted small">· {PAIR_STATUS[pr.status]}</span>
          </>
        )}
        addLabel="Ajouter un couple SR/OV"
        onAdd={() => add()}
        onRemove={(id) => update((d) => removeById(d.pairs, id))}
        removeConfirm={() => 'Supprimer ce couple, ses chemins d’attaque, scénarios et risques ?'}
        onMove={(x, y) => update((d) => move(d.pairs, x, y))}
        render={(pr) => {
          const p = (fn: (x: Pair) => void, key?: string) => update((d) => patchById(d.pairs, pr.id, fn), key);
          return (
            <>
              <div class="grid-3">
                <Field label="Source de risque">
                  <Select value={pr.originId} placeholder="— Choisir —" options={data.riskOrigins.map((r) => ({ value: r.id, label: r.label || '(sans nom)' }))} onChange={(v) => p((x) => (x.originId = v))} />
                </Field>
                <Field label="Décision">
                  <Select value={pr.status} options={PAIR_STATUS} onChange={(v) => p((x) => (x.status = v))} />
                </Field>
                <Field label="Identifiant" hint="Proposé automatiquement (R1, R2…) pour la traçabilité jusqu’aux risques.">
                  <TextInput value={pr.code} onChange={(v) => p((x) => (x.code = v), `${pr.id}.c`)} />
                </Field>
              </div>
              <Field label="Objectif visé" wide>
                <TextInput value={pr.objective} onChange={(v) => p((x) => (x.objective = v), `${pr.id}.o`)} />
              </Field>
              <Field label="Justification" hint="En tenant compte des mesures de sécurité existantes et des besoins de sécurité." wide>
                <TextArea value={pr.justification} rows={2} onChange={(v) => p((x) => (x.justification = v), `${pr.id}.j`)} />
              </Field>
            </>
          );
        }}
      />
    </>
  );
}

/* ---------- 3.1 Écosystème ---------- */

export function EcosystemView({ data, update }: P) {
  const [eco, setEco] = useState(data.ecosystems[0]?.id ?? '');
  const [sel, setSel] = useState<string>();
  const current = data.ecosystems.find((e) => e.id === eco) ?? data.ecosystems[0];
  const list = data.stakeholders.filter((s) => s.ecosystemId === current?.id);
  const t = data.scales.threatThresholds;
  return (
    <>
      <datalist id="state-modes">
        {STATE_MODES.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
      <div class="toolbar">
        <span>Cartographie :</span>
        {data.ecosystems.map((e) => (
          <button type="button" key={e.id} class={'btn btn-small' + (e.id === current?.id ? ' btn-primary' : '')} onClick={() => setEco(e.id)}>
            {e.stateMode || 'Sans état'}
          </button>
        ))}
        <button
          type="button"
          class="btn btn-small"
          title="Une cartographie par phase significative du cycle de vie, si l’écosystème est riche"
          onClick={() => {
            const id = newId('eco');
            update((d) => void d.ecosystems.push({ id, stateMode: 'Développement / qualification' }));
            setEco(id);
          }}
        >
          + Cartographie (autre état ou mode)
        </button>
      </div>
      {current && (
        <div class="grid-2">
          <Field label="État ou mode du système pour cette cartographie">
            <input class="input" list="state-modes" value={current.stateMode} onInput={(e) => update((d) => patchById(d.ecosystems, current.id, (x) => (x.stateMode = (e.currentTarget as HTMLInputElement).value)), `${current.id}.sm`)} />
          </Field>
          {data.ecosystems.length > 1 && (
            <div>
              <button
                type="button"
                class="btn btn-small btn-danger"
                onClick={() => confirm('Supprimer cette cartographie ? Ses parties prenantes seront rattachées à la première.') && update((d) => removeById(d.ecosystems, current.id))}
              >
                Supprimer cette cartographie
              </button>
            </div>
          )}
        </div>
      )}
      <p class="board-hint">
        Au centre : exposition forte et fiabilité cyber faible, donc danger. Faites glisser les parties prenantes ; les quadrants servent à regrouper par type (partenaires,
        utilisateurs, fournisseurs…).
      </p>
      <Figure title={`Cartographie de la dangerosité de l’écosystème${current ? ` — ${current.stateMode}` : ''}`}>
        <EcosystemMap
          data={data}
          ecosystemId={current?.id}
          showResidual
          selectedId={sel}
          onSelect={setSel}
          onMove={(id, patch) => update((d) => patchById(d.stakeholders, id, (x) => Object.assign(x, patch)), `drag.${id}`)}
        />
      </Figure>
      <section class="card">
        <h3>Seuils de dangerosité (exposition / fiabilité cyber)</h3>
        <div class="grid-3">
          {(['watch', 'control', 'danger'] as const).map((k) => (
            <Field key={k} label={ZONE_LABEL[k]}>
              <NumberInput value={t[k]} min={0} step={0.1} onChange={(v) => update((d) => void (d.scales.threatThresholds[k] = v), `thr.${k}`)} />
            </Field>
          ))}
        </div>
      </section>
      <EntityList
        stepId="o3a"
        items={list}
        title={(s, i) => {
          const e = effectiveExposure(s);
          const r = effectiveReliability(s);
          const z = zoneOf(danger(e, r), t);
          return (
            <>
              <b>{s.name || `Partie prenante ${i + 1}`}</b>{' '}
              <span class="badge" style={{ background: ZONE_COLOR[z], color: '#fff' }}>
                {ZONE_LABEL[z]}
              </span>
            </>
          );
        }}
        addLabel="Ajouter une partie prenante"
        onAdd={() =>
          update(
            (d) =>
              void d.stakeholders.push({
                id: newId('pp'),
                name: '',
                quadrant: 'tr',
                group: '',
                ecosystemId: current?.id ?? '',
                exposure: 4,
                reliability: 8,
                dependency: null,
                penetration: null,
                maturity: null,
                trust: null,
                residualExposure: null,
                residualReliability: null,
                justification: '',
              }),
          )
        }
        onRemove={(id) => update((d) => removeById(d.stakeholders, id))}
        render={(s) => {
          const p = (fn: (x: Stakeholder) => void, key?: string) => update((d) => patchById(d.stakeholders, s.id, fn), key);
          const anssi = s.dependency != null && s.penetration != null && s.maturity != null && s.trust != null;
          const e = effectiveExposure(s);
          const r = effectiveReliability(s);
          return (
            <>
              <div class="grid-3">
                <Field label="Partie prenante">
                  <TextInput value={s.name} onChange={(v) => p((x) => (x.name = v), `${s.id}.n`)} />
                </Field>
                <Field label="Quadrant (regroupement par type)">
                  <Select value={s.quadrant} options={QUADRANT} onChange={(v) => p((x) => (x.quadrant = v))} />
                </Field>
                <Field label="Cartographie">
                  <Select value={s.ecosystemId} options={data.ecosystems.map((x) => ({ value: x.id, label: x.stateMode || '—' }))} onChange={(v) => p((x) => (x.ecosystemId = v))} />
                </Field>
              </div>
              <div class="grid-2">
                <Field label={`Exposition du système à la partie prenante : ${e}${anssi ? ' (calculée)' : ''}`}>
                  <Slider value={s.exposure} min={1} max={16} step={0.5} left="faible" right="forte" onChange={(v) => p((x) => (x.exposure = v), `${s.id}.e`)} />
                </Field>
                <Field label={`Fiabilité cyber : ${r}${anssi ? ' (calculée)' : ''}`}>
                  <Slider value={s.reliability} min={1} max={16} step={0.5} left="faible" right="forte" onChange={(v) => p((x) => (x.reliability = v), `${s.id}.r`)} />
                </Field>
              </div>
              <details>
                <summary class="small">Aide au placement : critères ANSSI (exposition = dépendance × pénétration ; fiabilité = maturité × confiance)</summary>
                <div class="grid-4">
                  {(['dependency', 'penetration', 'maturity', 'trust'] as const).map((k) => (
                    <Field key={k} label={{ dependency: 'Dépendance', penetration: 'Pénétration', maturity: 'Maturité cyber', trust: 'Confiance' }[k]}>
                      <LevelPicker compact levels={LIKELIHOOD_LEVELS.map((l) => ({ value: l.value, label: String(l.value) }))} value={s[k]} onChange={(v) => p((x) => (x[k] = v))} />
                    </Field>
                  ))}
                </div>
                <p class="muted small">Si les quatre critères sont renseignés, ils fixent la position de la note.</p>
              </details>
              <Field label="Justification" wide>
                <TextArea value={s.justification} rows={2} onChange={(v) => p((x) => (x.justification = v), `${s.id}.j`)} />
              </Field>
            </>
          );
        }}
      />
    </>
  );
}

/* ---------- 3.2 Scénarios stratégiques ---------- */

export function StrategicView({ data, update }: P) {
  const pairs = data.pairs.filter((p) => p.status === 'retained');
  if (!pairs.length) return <div class="empty">Retenez d’abord des couples SR/OV (atelier 2).</div>;
  const feOptions = data.fearedEvents.map((f) => ({ value: f.id, label: `${feLabel(data, f)}${feSeverity(data, f.id) ? ` (G${feSeverity(data, f.id)})` : ''}` }));
  const shOptions = data.stakeholders.map((s) => ({ value: s.id, label: s.name || '(sans nom)' }));
  const hyOptions = data.hypotheses.map((h) => ({ value: h.id, label: `${h.code} ${h.text.slice(0, 50)}` }));
  return (
    <>
      <p class="board-hint">Convention Obérisk : chemins R1a, R1b… ; réserver « a » (ou « d ») à l’attaque directe. Les parties prenantes sont encadrées selon leur zone de danger.</p>
      {pairs.map((pair) => (
        <section class="card" key={pair.id} id={pair.id}>
          <h3>
            {pair.code} — {data.riskOrigins.find((r) => r.id === pair.originId)?.label || 'SR ?'} → {pair.objective || 'OV ?'}
          </h3>
          <Figure title={`Scénario stratégique ${pair.code}`}>
            <StrategicBoard data={data} pair={pair} />
          </Figure>
          <EntityList
            stepId="o3b"
            items={data.routes.filter((r) => r.pairId === pair.id)}
            title={(r) => (
              <>
                <b>{routeCode(data, r)}</b> {r.label} {routeSeverity(data, r) ? <span class="badge">G{routeSeverity(data, r)}</span> : null}
              </>
            )}
            addLabel={`Ajouter un chemin d’attaque à ${pair.code}`}
            onAdd={() =>
              update((d) => {
                const first = !d.routes.some((r) => r.pairId === pair.id);
                d.routes.push({ id: newId('route'), pairId: pair.id, suffix: '', label: first ? 'Attaque directe' : '', direct: first, stakeholderIds: [], hypothesisIds: [], fearedEventIds: [] });
              })
            }
            onRemove={(id) => update((d) => removeById(d.routes, id))}
            render={(r) => {
              const p = (fn: (x: AttackRoute) => void, key?: string) => update((d) => patchById(d.routes, r.id, fn), key);
              return (
                <>
                  <div class="grid-3">
                    <Field label="Libellé du chemin (flèche)">
                      <TextInput value={r.label} onChange={(v) => p((x) => (x.label = v), `${r.id}.l`)} />
                    </Field>
                    <Field label="Suffixe">
                      <TextInput value={r.suffix} onChange={(v) => p((x) => (x.suffix = v.toLowerCase()), `${r.id}.s`)} />
                    </Field>
                    <Checkbox checked={r.direct} onChange={(v) => p((x) => (x.direct = v))} label="Attaque directe (sans partie prenante)" />
                  </div>
                  {!r.direct && (
                    <>
                      <Field label="Parties prenantes utilisées comme vecteur" wide>
                        <MultiPick values={r.stakeholderIds} onChange={(v) => p((x) => (x.stakeholderIds = v))} options={shOptions} empty="Aucune partie prenante (3.1)." />
                      </Field>
                      <Field label="Hypothèses sur l’écosystème" wide>
                        <MultiPick values={r.hypothesisIds} onChange={(v) => p((x) => (x.hypothesisIds = v))} options={hyOptions} empty="Aucune hypothèse (3.3, facultatif)." />
                      </Field>
                    </>
                  )}
                  <Field label="Événements redoutés atteints" wide>
                    <MultiPick values={r.fearedEventIds} onChange={(v) => p((x) => (x.fearedEventIds = v))} options={feOptions} empty="Aucun événement redouté (atelier 1)." />
                  </Field>
                </>
              );
            }}
          />
        </section>
      ))}
    </>
  );
}

/* ---------- 3.3 Hypothèses ---------- */

export function HypothesesView({ data, update }: P) {
  return (
    <>
      <p class="board-hint">
        Extension Obérisk (facultative) : une hypothèse formalise un événement intermédiaire sur l’écosystème et sa vraisemblance. Forme conseillée : « &lt;attaquant&gt; a
        &lt;action&gt; sur &lt;partie prenante&gt; lui permettant de &lt;capacité&gt; ».
      </p>
      <Figure title="Hypothèses sur l’écosystème">
        <HypothesesBoard data={data} onMove={(id, l) => update((d) => patchById(d.hypotheses, id, (x) => (x.likelihood = l)), `drag.${id}`)} />
      </Figure>
      <EntityList
        stepId="o3c"
        items={data.hypotheses}
        title={(h) => (
          <>
            <b>{h.code}</b> {h.text.slice(0, 90)} {h.likelihood ? <span class="badge">V{h.likelihood}</span> : null}
          </>
        )}
        addLabel="Ajouter une hypothèse"
        onAdd={() => update((d) => void d.hypotheses.push({ id: newId('hyp'), code: '', text: '', likelihood: 2, parentId: '', justification: '' }))}
        onRemove={(id) => update((d) => removeById(d.hypotheses, id))}
        render={(h) => {
          const p = (fn: (x: Hypothesis) => void, key?: string) => update((d) => patchById(d.hypotheses, h.id, fn), key);
          return (
            <>
              <Field label="Hypothèse" wide>
                <TextArea value={h.text} rows={2} placeholder="Ex. Un État étranger a corrompu un développeur du prestataire pour insérer un code malveillant, non détecté lors des tests" onChange={(v) => p((x) => (x.text = v), `${h.id}.t`)} />
              </Field>
              <div class="grid-3">
                <Field label="Vraisemblance">
                  <LevelPicker levels={[
                    { value: 1, label: 'Tirée par les cheveux' },
                    { value: 2, label: 'Crédible' },
                    { value: 3, label: 'Très crédible' },
                    { value: 4, label: 'Évidente' },
                  ]} value={h.likelihood} onChange={(v) => p((x) => (x.likelihood = v))} />
                </Field>
                <Field label="Identifiant">
                  <TextInput value={h.code} onChange={(v) => p((x) => (x.code = v), `${h.id}.c`)} />
                </Field>
                <Field label="Précise l’hypothèse (Hxy)">
                  <Select value={h.parentId} placeholder="—" options={data.hypotheses.filter((x) => x.id !== h.id).map((x) => ({ value: x.id, label: x.code }))} onChange={(v) => p((x) => (x.parentId = v))} />
                </Field>
              </div>
              <Field label="Justification" wide>
                <TextArea value={h.justification} rows={2} onChange={(v) => p((x) => (x.justification = v), `${h.id}.j`)} />
              </Field>
            </>
          );
        }}
      />
    </>
  );
}

/* ---------- 3.4 Socle de sécurité de l'écosystème ---------- */

export function EcosystemMeasuresView({ data, update }: P) {
  return (
    <>
      <p class="board-hint">Propositions de mesures applicables aux parties prenantes, à confirmer lors de l’atelier 5. Les flèches montrent l’effet attendu sur la cartographie.</p>
      <EntityList
        stepId="o3d"
        items={data.ecosystemMeasures}
        title={(m, i) => (
          <>
            <b>{m.label || `Mesure ${i + 1}`}</b>{' '}
            <span class="muted small">· {m.stakeholderIds.map((id) => data.stakeholders.find((s) => s.id === id)?.name).join(', ')}</span>
          </>
        )}
        addLabel="Ajouter une mesure sur l’écosystème"
        onAdd={() => update((d) => void d.ecosystemMeasures.push({ id: newId('meco'), label: '', stakeholderIds: [], hypothesisIds: [] }))}
        onRemove={(id) => update((d) => removeById(d.ecosystemMeasures, id))}
        render={(m) => {
          const p = (fn: (x: EcosystemMeasure) => void, key?: string) => update((d) => patchById(d.ecosystemMeasures, m.id, fn), key);
          return (
            <>
              <Field label="Mesure" wide>
                <TextInput value={m.label} onChange={(v) => p((x) => (x.label = v), `${m.id}.l`)} />
              </Field>
              <Field label="Parties prenantes" wide>
                <MultiPick values={m.stakeholderIds} onChange={(v) => p((x) => (x.stakeholderIds = v))} options={data.stakeholders.map((s) => ({ value: s.id, label: s.name }))} />
              </Field>
              <Field label="Hypothèses justifiant la mesure" wide>
                <MultiPick values={m.hypothesisIds} onChange={(v) => p((x) => (x.hypothesisIds = v))} options={data.hypotheses.map((h) => ({ value: h.id, label: h.code }))} empty="Aucune hypothèse." />
              </Field>
            </>
          );
        }}
      />
      <section class="card">
        <h3>Effet attendu des mesures sur les parties prenantes</h3>
        <p class="muted small">Position visée après application des mesures (flèche grise sur la cartographie). Laisser vide si inchangée.</p>
        <table class="table">
          <thead>
            <tr>
              <th>Partie prenante</th>
              <th>Exposition : actuelle → visée</th>
              <th>Fiabilité cyber : actuelle → visée</th>
            </tr>
          </thead>
          <tbody>
            {data.stakeholders
              .filter((s) => data.ecosystemMeasures.some((m) => m.stakeholderIds.includes(s.id)))
              .map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>
                    {effectiveExposure(s)} →{' '}
                    <input
                      class="input input-number"
                      type="number"
                      min={1}
                      max={16}
                      step={0.5}
                      value={s.residualExposure ?? ''}
                      onInput={(e) => {
                        const v = (e.currentTarget as HTMLInputElement).value;
                        update((d) => patchById(d.stakeholders, s.id, (x) => (x.residualExposure = v === '' ? null : Math.min(16, Math.max(1, Number(v))))), `${s.id}.re`);
                      }}
                    />
                  </td>
                  <td>
                    {effectiveReliability(s)} →{' '}
                    <input
                      class="input input-number"
                      type="number"
                      min={1}
                      max={16}
                      step={0.5}
                      value={s.residualReliability ?? ''}
                      onInput={(e) => {
                        const v = (e.currentTarget as HTMLInputElement).value;
                        update((d) => patchById(d.stakeholders, s.id, (x) => (x.residualReliability = v === '' ? null : Math.min(16, Math.max(1, Number(v))))), `${s.id}.rr`);
                      }}
                    />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </section>
      {data.ecosystems.map((e) => (
        <Figure key={e.id} title={`Effet des mesures — ${e.stateMode}`}>
          <EcosystemMap data={data} ecosystemId={e.id} showResidual />
        </Figure>
      ))}
    </>
  );
}
