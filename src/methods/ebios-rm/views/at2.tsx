import { newId } from '../../../core/ids';
import type { StepViewProps } from '../../../core/method';
import { EntityList, move, removeById } from '../../../ui/EntityList';
import { Figure } from '../../../ui/Figure';
import { Field, LevelPicker, MultiPick, Select, TextArea, TextInput } from '../../../ui/fields';
import { computedRelevance, relevance } from '../calc';
import { OBJECTIVE_EXAMPLES, SOURCE_CATEGORIES } from '../defaults';
import { RadialMap } from '../figures/RadialMap';
import { SROV_STATUS } from '../labels';
import type { EbiosData, Srov } from '../schema';
import { bvName, gravityColor, levelLabel, levels, patchById } from './common';

type P = StepViewProps<EbiosData>;

const newSrov = (source = '', objective = ''): Srov => ({
  id: newId('srov'),
  source,
  sourceCategory: '',
  objective,
  motivation: null,
  resources: null,
  activity: null,
  relevanceOverride: null,
  status: 'candidate',
  justification: '',
  fearedEventIds: [],
});

const STATUS_COLOR: Record<Srov['status'], string> = { candidate: '#8a93a8', priority: '#6d2163', secondary: '#d08c00', rejected: '#b9bfcc' };

export function SrovMap({ data }: { data: EbiosData }) {
  const n = data.scales.relevance.length;
  return (
    <RadialMap
      ariaLabel="Cartographie des sources de risque"
      center="Objet de l’étude"
      rings={data.scales.relevance.slice(1).map((l, i) => ({ closeness: (i + 1) / n, color: '#6d2163', label: `Pertinence ${l.label.toLowerCase()}` }))}
      points={data.srovs.map((s) => {
        const r = relevance(s, data.scales);
        return {
          id: s.id,
          label: s.objective || 'OV ?',
          sector: s.sourceCategory || s.source || 'Autres',
          closeness: r == null ? 0.05 : (r - 0.5) / n,
          color: STATUS_COLOR[s.status],
          filled: s.status === 'priority',
          bold: s.status === 'priority',
          title: `${s.source} / ${s.objective}\nPertinence : ${levelLabel(data.scales.relevance, r)}\n${SROV_STATUS[s.status]}`,
        };
      })}
      legend={[
        { color: STATUS_COLOR.priority, label: 'Retenu (prioritaire)' },
        { color: STATUS_COLOR.secondary, label: 'Secondaire' },
        { color: STATUS_COLOR.candidate, label: 'À évaluer' },
        { color: STATUS_COLOR.rejected, label: 'Non retenu' },
      ]}
    />
  );
}

/* ---------- 2.A Identifier les SR/OV ---------- */

export function SrovIdentifyView({ data, update }: P) {
  return (
    <>
      <datalist id="sr-categories">
        {SOURCE_CATEGORIES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="ov-examples">
        {OBJECTIVE_EXAMPLES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <EntityList
        stepId="2a"
        items={data.srovs}
        title={(s, i) => (
          <>
            <b>{s.source || `Source de risque ${i + 1}`}</b> <span class="muted">→ {s.objective || 'objectif visé à préciser'}</span>
          </>
        )}
        addLabel="Ajouter un couple SR/OV"
        onAdd={() => update((d) => void d.srovs.push(newSrov()))}
        onRemove={(id) => update((d) => removeById(d.srovs, id))}
        onMove={(a, b) => update((d) => move(d.srovs, a, b))}
        render={(s) => {
          const p = (fn: (x: Srov) => void, key?: string) => update((d) => patchById(d.srovs, s.id, fn), key);
          return (
            <div class="grid-3">
              <Field label="Source de risque" hint="Profil d’attaquant (qui ?).">
                <TextInput value={s.source} onChange={(v) => p((x) => (x.source = v), `${s.id}.src`)} />
              </Field>
              <Field label="Catégorie" hint="Sert à regrouper sur la cartographie.">
                <input class="input" list="sr-categories" value={s.sourceCategory} onInput={(e) => p((x) => (x.sourceCategory = (e.currentTarget as HTMLInputElement).value), `${s.id}.cat`)} />
              </Field>
              <Field label="Objectif visé" hint="Effet recherché (dans quel but ?).">
                <input class="input" list="ov-examples" value={s.objective} onInput={(e) => p((x) => (x.objective = (e.currentTarget as HTMLInputElement).value), `${s.id}.ov`)} />
              </Field>
            </div>
          );
        }}
      />
    </>
  );
}

/* ---------- 2.B Évaluer la pertinence ---------- */

export function SrovRelevanceView({ data, update }: P) {
  const sc = data.scales;
  return (
    <>
      <EntityList
        stepId="2b"
        items={data.srovs}
        empty="Identifiez d’abord des couples SR/OV (étape 2.A)."
        title={(s) => {
          const r = relevance(s, sc);
          return (
            <>
              <b>{s.source || 'SR ?'}</b> <span class="muted">→ {s.objective || 'OV ?'}</span>
              <span class="badge">Pertinence : {levelLabel(sc.relevance, r)}</span>
            </>
          );
        }}
        render={(s) => {
          const p = (fn: (x: Srov) => void, key?: string) => update((d) => patchById(d.srovs, s.id, fn), key);
          const computed = computedRelevance(s, sc);
          return (
            <>
              <div class="grid-3">
                <Field label="Motivation">
                  <LevelPicker compact levels={levels(sc.motivation)} value={s.motivation} onChange={(v) => p((x) => (x.motivation = v))} />
                </Field>
                <Field label="Ressources">
                  <LevelPicker compact levels={levels(sc.resources)} value={s.resources} onChange={(v) => p((x) => (x.resources = v))} />
                </Field>
                <Field label="Activité">
                  <LevelPicker compact levels={levels(sc.activity)} value={s.activity} onChange={(v) => p((x) => (x.activity = v))} />
                </Field>
              </div>
              <div class="grid-2">
                <Field label="Pertinence retenue" hint={`Calculée : ${levelLabel(sc.relevance, computed)}. Cliquez un niveau pour la surcharger.`}>
                  <LevelPicker levels={levels(sc.relevance)} value={s.relevanceOverride ?? computed} onChange={(v) => p((x) => (x.relevanceOverride = v === computed ? null : v))} />
                </Field>
                <Field label="Justification" hint="Éléments de veille, retours d’expérience… (p. 39-40).">
                  <TextArea value={s.justification} rows={2} onChange={(v) => p((x) => (x.justification = v), `${s.id}.just`)} />
                </Field>
              </div>
            </>
          );
        }}
      />
      <Figure title="Cartographie des sources de risque" caption="Plus un objectif visé est proche du centre, plus le couple SR/OV est pertinent. Secteurs : catégories de sources de risque.">
        <SrovMap data={data} />
      </Figure>
    </>
  );
}

/* ---------- 2.C Sélectionner les SR/OV et croiser avec les ER ---------- */

export function SrovSelectView({ data, update }: P) {
  const feOptions = data.fearedEvents.map((f) => ({
    value: f.id,
    label: `${f.gravity != null ? 'G' + f.gravity + ' · ' : ''}${f.label || 'ER sans libellé'}`,
    title: bvName(data, f.businessValueId),
  }));
  const linked = new Set(data.srovs.filter((s) => s.status === 'priority').flatMap((s) => s.fearedEventIds));
  const orphanFe = data.fearedEvents.filter((f) => !linked.has(f.id));
  const retained = data.srovs.filter((s) => s.status === 'priority').length;
  return (
    <>
      <div class={'notice ' + (retained >= 3 && retained <= 6 ? 'notice-ok' : 'notice-info')}>
        {retained} couple(s) SR/OV retenu(s). Le guide indique que 3 à 6 couples constituent généralement une base suffisante, davantage pour les systèmes complexes.
      </div>
      <EntityList
        stepId="2c"
        items={data.srovs}
        empty="Identifiez d’abord des couples SR/OV (étape 2.A)."
        title={(s) => (
          <>
            <b>{s.source || 'SR ?'}</b> <span class="muted">→ {s.objective || 'OV ?'}</span>
            <span class="badge" style={{ background: STATUS_COLOR[s.status], color: '#fff' }}>
              {SROV_STATUS[s.status]}
            </span>
            <span class="badge">Pertinence : {levelLabel(data.scales.relevance, relevance(s, data.scales))}</span>
          </>
        )}
        render={(s) => {
          const p = (fn: (x: Srov) => void) => update((d) => patchById(d.srovs, s.id, fn));
          return (
            <>
              <Field label="Décision">
                <Select value={s.status} options={SROV_STATUS} onChange={(v) => p((x) => (x.status = v))} />
              </Field>
              <Field label="Événements redoutés visés (croisement OV/ER)" hint="L’OV hérite de la gravité des ER associés (p. 40)." wide>
                <MultiPick values={s.fearedEventIds} onChange={(v) => p((x) => (x.fearedEventIds = v))} options={feOptions} empty="Aucun événement redouté saisi (étape 1.C)." />
              </Field>
            </>
          );
        }}
      />
      <section class="card">
        <h3>Contrôle de couverture des événements redoutés</h3>
        {orphanFe.length === 0 ? (
          <p class="ok">Chaque événement redouté est relié à au moins un couple SR/OV retenu.</p>
        ) : (
          <>
            <p>Événements redoutés non reliés à un SR/OV retenu (angle mort potentiel) :</p>
            <ul>
              {orphanFe.map((f) => (
                <li key={f.id}>
                  {f.gravity != null && (
                    <span class="badge" style={{ background: gravityColor(f.gravity) }}>
                      G{f.gravity}
                    </span>
                  )}{' '}
                  {f.label || 'ER sans libellé'} <span class="muted">({bvName(data, f.businessValueId)})</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
