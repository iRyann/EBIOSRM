import { useState } from 'preact/hooks';
import { newId } from '../../../core/ids';
import { pickFile } from '../../../core/download';
import { EntityList, move, removeById } from '../../../ui/EntityList';
import { Figure } from '../../../ui/Figure';
import { Checkbox, Field, MultiPick, Select, Slider, StringList, TextArea, TextInput } from '../../../ui/fields';
import { AssetsBoard, BaselineBoard, FearedEventsBoard, SupportingAssetsBoard } from '../boards/w1';
import { feLabel, feSeverity, positionToLevel } from '../calc';
import { STANDARDS } from '../defaults';
import { COMPLIANCE, CRITERIA, MEASURE_TYPE, SA_CATEGORY, SA_STATUS } from '../labels';
import type { BaselineMeasure, BusinessAsset, Criterion, Impact, SupportingAsset } from '../schema';
import { patchById, type P } from './common';

const CRITERIA_KEYS = Object.keys(CRITERIA) as Criterion[];

/* ---------- 1.1 Cadre de l'étude ---------- */

export function FramingView({ data, update }: P) {
  const f = data.framing;
  const s = data.scope;
  const setScope = (k: keyof typeof s) => (v: string) => update((d) => void (d.scope[k] = v), `scope.${k}`);
  return (
    <>
      <section class="card">
        <h3>Objectif(s) et cadre de l’étude</h3>
        <p class="muted small">Généralement 2 ou 3 objectifs au plus.</p>
        <StringList values={f.objectives} onChange={(v) => update((d) => void (d.framing.objectives = v), 'fr.obj')} placeholder="Ex. Identifier les exigences de sécurité de la solution" addLabel="Ajouter un objectif" />
      </section>
      <section class="card">
        <h3>Missions / activités opérationnelles</h3>
        <p class="muted small">2 ou 3 missions au plus ; au-delà, abstraire et garder le détail dans les valeurs métier.</p>
        <EntityList
          items={f.missions}
          title={(m, i) => <b>{m.label || `Mission ${i + 1}`}</b>}
          addLabel="Ajouter une mission"
          onAdd={() => update((d) => void d.framing.missions.push({ id: newId('mis'), label: '' }))}
          onRemove={(id) => update((d) => removeById(d.framing.missions, id))}
          render={(m) => <TextInput value={m.label} onChange={(v) => update((d) => patchById(d.framing.missions, m.id, (x) => (x.label = v)), `${m.id}.l`)} />}
        />
      </section>
      <section class="card">
        <h3>Itérations</h3>
        <div class="grid-2">
          <Field label="Cycle stratégique">
            <TextInput value={f.strategicCycle} onChange={(v) => update((d) => void (d.framing.strategicCycle = v), 'fr.sc')} />
          </Field>
          <Field label="Cycle opérationnel">
            <TextInput value={f.operationalCycle} onChange={(v) => update((d) => void (d.framing.operationalCycle = v), 'fr.oc')} />
          </Field>
        </div>
      </section>
      <section class="card">
        <h3>Référentiels de sécurité</h3>
        <p class="muted small">Normes applicables, éventuellement avec limitations.</p>
        <div class="chips">
          {[...new Set([...STANDARDS, ...f.standards])].map((st) => (
            <Checkbox
              key={st}
              label={st}
              checked={f.standards.includes(st)}
              onChange={(on) => update((d) => void (d.framing.standards = on ? [...d.framing.standards, st] : d.framing.standards.filter((x) => x !== st)))}
            />
          ))}
        </div>
        <Field label="Autres sources (politiques, réglementations…)" wide>
          <StringList values={f.otherStandards} onChange={(v) => update((d) => void (d.framing.otherStandards = v), 'fr.os')} addLabel="Ajouter une source" />
        </Field>
      </section>
      <section class="card">
        <h3>Identification du document</h3>
        <div class="grid-2">
          <Field label="Identification">
            <TextArea value={s.identification} onChange={setScope('identification')} rows={2} />
          </Field>
          <Field label="Contexte">
            <TextArea value={s.context} onChange={setScope('context')} rows={2} />
          </Field>
          <Field label="Objet du document">
            <TextArea value={s.purpose} onChange={setScope('purpose')} rows={2} />
          </Field>
          <Field label="Structuration du document">
            <TextArea value={s.overview} onChange={setScope('overview')} rows={2} />
          </Field>
          <Field label="Documents applicables">
            <TextArea value={s.applicableDocuments} onChange={setScope('applicableDocuments')} rows={2} />
          </Field>
          <Field label="Documents de référence">
            <TextArea value={s.referencedDocuments} onChange={setScope('referencedDocuments')} rows={2} />
          </Field>
        </div>
      </section>
      <section class="card">
        <h3>Abréviations, sigles et acronymes</h3>
        <EntityList
          items={f.abbreviations}
          title={(a) => <b>{a.term || 'Sigle'}</b>}
          addLabel="Ajouter une abréviation"
          onAdd={() => update((d) => void d.framing.abbreviations.push({ id: newId('abr'), term: '', meaning: '' }))}
          onRemove={(id) => update((d) => removeById(d.framing.abbreviations, id))}
          render={(a) => (
            <div class="grid-2">
              <Field label="Sigle">
                <TextInput value={a.term} onChange={(v) => update((d) => patchById(d.framing.abbreviations, a.id, (x) => (x.term = v)), `${a.id}.t`)} />
              </Field>
              <Field label="Signification">
                <TextInput value={a.meaning} onChange={(v) => update((d) => patchById(d.framing.abbreviations, a.id, (x) => (x.meaning = v)), `${a.id}.m`)} />
              </Field>
            </div>
          )}
        />
      </section>
    </>
  );
}

/* ---------- 2a Valeurs métier et besoins de sécurité ---------- */

export function AssetsView({ data, update }: P) {
  const [sel, setSel] = useState<string>();
  const newAsset = (kind: BusinessAsset['kind']): BusinessAsset => ({
    id: newId('vm'),
    name: '',
    kind,
    needs: [{ id: newId('need'), criteria: kind === 'function' ? ['D', 'I'] : ['C'], sensitivity: 50 }],
    owner: '',
    composite: false,
    components: '',
    missionIds: [],
    notes: '',
  });
  return (
    <>
      <div class={'notice ' + (data.businessAssets.length > 10 ? 'notice-warn' : 'notice-info')}>
        {data.businessAssets.length} valeur(s) métier : l’ANSSI recommande 10 au plus par itération (regrouper au besoin en valeurs composites). Chaque critère de sécurité donnera
        un événement redouté. Déplacez les notes sur l’axe : plus à droite, besoin plus élevé.
      </div>
      <Figure title="Valeurs métier, leurs dépositaires et besoins de sécurité">
        <AssetsBoard
          data={data}
          selectedId={sel}
          onSelect={setSel}
          onMoveNeed={(aid, nid, s) => update((d) => patchById(d.businessAssets, aid, (a) => patchById(a.needs, nid, (n) => (n.sensitivity = Math.round(s)))), `drag.${nid}`)}
        />
      </Figure>
      <Field label="Dépositaire commun à toutes les valeurs métier (facultatif)">
        <TextInput value={data.framing.commonOwner} onChange={(v) => update((d) => void (d.framing.commonOwner = v), 'fr.owner')} />
      </Field>
      <div class="toolbar">
        <button type="button" class="btn btn-small" onClick={() => update((d) => void d.businessAssets.push(newAsset('function')))}>
          + Fonction / processus / service
        </button>
        <button type="button" class="btn btn-small" onClick={() => update((d) => void d.businessAssets.push(newAsset('information')))}>
          + Information / donnée / savoir-faire
        </button>
      </div>
      <EntityList
        stepId="o1b"
        items={data.businessAssets}
        title={(a, i) => (
          <>
            <b>{a.name || `Valeur métier ${i + 1}`}</b>{' '}
            <span class="muted small">
              {a.kind === 'function' ? 'fonction' : 'information'} · {a.needs.map((n) => n.criteria.join('')).join(' / ') || 'aucun besoin'}
            </span>
          </>
        )}
        onRemove={(id) => update((d) => removeById(d.businessAssets, id))}
        removeConfirm={() => 'Supprimer cette valeur métier et ses événements redoutés ?'}
        onMove={(x, y) => update((d) => move(d.businessAssets, x, y))}
        render={(a) => {
          const p = (fn: (x: BusinessAsset) => void, key?: string) => update((d) => patchById(d.businessAssets, a.id, fn), key);
          return (
            <>
              <div class="grid-3">
                <Field label="Valeur métier">
                  <TextInput value={a.name} onChange={(v) => p((x) => (x.name = v), `${a.id}.n`)} />
                </Field>
                <Field label="Nature">
                  <Select value={a.kind} options={{ function: 'Fonction / processus / service', information: 'Information / donnée / savoir-faire' }} onChange={(v) => p((x) => (x.kind = v))} />
                </Field>
                <Field label="Dépositaire">
                  <TextInput value={a.owner} placeholder={data.framing.commonOwner} onChange={(v) => p((x) => (x.owner = v), `${a.id}.o`)} />
                </Field>
              </div>
              <Field label="Missions concernées" wide>
                <MultiPick values={a.missionIds} onChange={(v) => p((x) => (x.missionIds = v))} options={data.framing.missions.map((m) => ({ value: m.id, label: m.label }))} empty="Aucune mission (1.1)." />
              </Field>
              <span class="field-label">Besoins de sécurité</span>
              <p class="muted small">
                Une note par niveau de sensibilité : si les critères n’ont pas la même sensibilité, ajoutez une seconde note. Éviter les besoins redondants : les porter sur l’actif
                au cycle de vie le plus long.
              </p>
              {a.needs.map((n, k) => (
                <div class="need-row" key={n.id}>
                  <MultiPick
                    values={n.criteria}
                    onChange={(v) => p((x) => patchById(x.needs, n.id, (y) => (y.criteria = v as Criterion[])))}
                    options={CRITERIA_KEYS.map((c) => ({ value: c, label: `${c} · ${CRITERIA[c]}` }))}
                  />
                  <Slider value={n.sensitivity} left="faible" right="élevé" label="Sensibilité" onChange={(v) => p((x) => patchById(x.needs, n.id, (y) => (y.sensitivity = v)), `${n.id}.s`)} />
                  <button type="button" class="btn-icon btn-danger" title="Retirer cette note" disabled={a.needs.length === 1 && k === 0} onClick={() => p((x) => removeById(x.needs, n.id))}>
                    ×
                  </button>
                </div>
              ))}
              <button type="button" class="btn btn-small" onClick={() => p((x) => void x.needs.push({ id: newId('need'), criteria: [], sensitivity: 50 }))}>
                + Besoin avec une autre sensibilité
              </button>
              <Checkbox checked={a.composite} onChange={(v) => p((x) => (x.composite = v))} label="Valeur métier composite (regroupement)" />
              {a.composite && (
                <Field label="Contenu du regroupement" wide>
                  <TextArea value={a.components} rows={2} onChange={(v) => p((x) => (x.components = v), `${a.id}.c`)} />
                </Field>
              )}
            </>
          );
        }}
      />
    </>
  );
}

/* ---------- 2b Événements redoutés et impacts ---------- */

export function FearedEventsView({ data, update }: P) {
  const feOptions = data.fearedEvents.map((f) => ({ value: f.id, label: feLabel(data, f) }));
  return (
    <>
      <p class="board-hint">Un événement redouté est créé automatiquement pour chaque besoin de sécurité. Déplacez les impacts sur l’axe de sévérité (vert : mineur, rouge : critique).</p>
      <Figure title="Événements redoutés, impacts et sévérité">
        <FearedEventsBoard data={data} onMoveImpact={(id, s) => update((d) => patchById(d.impacts, id, (x) => (x.severity = Math.round(s))), `drag.${id}`)} />
      </Figure>
      <section class="card">
        <h3>Événements redoutés</h3>
        <table class="table">
          <thead>
            <tr>
              <th>Événement redouté</th>
              <th>Libellé (facultatif)</th>
              <th>Sévérité</th>
            </tr>
          </thead>
          <tbody>
            {data.fearedEvents.map((f) => (
              <tr key={f.id} id={f.id}>
                <td>
                  ¬{f.criterion} {data.businessAssets.find((a) => a.id === f.assetId)?.name}
                </td>
                <td>
                  <input
                    class="input"
                    value={f.label}
                    placeholder={`Perte de ${CRITERIA[f.criterion].toLowerCase()} …`}
                    onInput={(e) => update((d) => patchById(d.fearedEvents, f.id, (x) => (x.label = (e.currentTarget as HTMLInputElement).value)), `${f.id}.l`)}
                  />
                </td>
                <td>{feSeverity(data, f.id) ? `G${feSeverity(data, f.id)}` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <h3 class="section-title">Impacts</h3>
      <EntityList
        stepId="o1c"
        items={data.impacts}
        title={(im, i) => (
          <>
            <b>{im.label || `Impact ${i + 1}`}</b> <span class="badge">G{positionToLevel(im.severity)}</span>
          </>
        )}
        addLabel="Ajouter un impact"
        onAdd={() => update((d) => void d.impacts.push({ id: newId('imp'), label: '', severity: 50, fearedEventIds: [] }))}
        onRemove={(id) => update((d) => removeById(d.impacts, id))}
        render={(im) => {
          const p = (fn: (x: Impact) => void, key?: string) => update((d) => patchById(d.impacts, im.id, fn), key);
          return (
            <>
              <Field label="Impact" hint="Considérer impacts internes, externes, directs et indirects." wide>
                <TextInput value={im.label} onChange={(v) => p((x) => (x.label = v), `${im.id}.l`)} />
              </Field>
              <Field label={`Sévérité (G${positionToLevel(im.severity)})`} wide>
                <Slider value={im.severity} left="faible" right="élevé" onChange={(v) => p((x) => (x.severity = v), `${im.id}.s`)} />
              </Field>
              <Field label="Événements redoutés concernés" hint="Un impact partagé améliore la lisibilité." wide>
                <MultiPick values={im.fearedEventIds} onChange={(v) => p((x) => (x.fearedEventIds = v))} options={feOptions} empty="Aucun événement redouté (étape précédente)." />
              </Field>
            </>
          );
        }}
      />
    </>
  );
}

/* ---------- 4 Architecture et biens supports ---------- */

export function SupportingAssetsView({ data, update }: P) {
  const loadImage = async () => {
    const f = await pickFile('image/png,image/jpeg,image/svg+xml,image/webp');
    if (!f) return;
    if (f.size > 3_000_000) {
      alert('Image trop volumineuse (3 Mo maximum).');
      return;
    }
    const url = await new Promise<string>((res) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.readAsDataURL(f);
    });
    update((d) => void (d.framing.architectureImage = url));
  };
  return (
    <>
      <p class="board-hint">Conseil Obérisk : traiter les biens supports après les événements redoutés ; ils serviront surtout à l’atelier 4.</p>
      <div class="toolbar">
        <button type="button" class="btn btn-small" onClick={loadImage}>
          🖼 {data.framing.architectureImage ? 'Remplacer' : 'Ajouter'} le schéma d’architecture
        </button>
        {data.framing.architectureImage && (
          <button type="button" class="btn btn-small btn-danger" onClick={() => update((d) => void (d.framing.architectureImage = ''))}>
            Retirer le schéma
          </button>
        )}
      </div>
      <Figure title="Architecture et biens supports">
        <SupportingAssetsBoard data={data} />
      </Figure>
      <EntityList
        stepId="o1d"
        items={data.supportingAssets}
        title={(s, i) => (
          <>
            <b>{s.name || `Bien support ${i + 1}`}</b> <span class="muted small">· {SA_STATUS[s.status]}</span>
          </>
        )}
        addLabel="Ajouter un bien support"
        onAdd={() => update((d) => void d.supportingAssets.push({ id: newId('bs'), name: '', category: 'it', status: 'asset', group: '', notes: '' }))}
        onRemove={(id) => update((d) => removeById(d.supportingAssets, id))}
        onMove={(x, y) => update((d) => move(d.supportingAssets, x, y))}
        render={(s) => {
          const p = (fn: (x: SupportingAsset) => void, key?: string) => update((d) => patchById(d.supportingAssets, s.id, fn), key);
          return (
            <div class="grid-4">
              <Field label="Bien support">
                <TextInput value={s.name} onChange={(v) => p((x) => (x.name = v), `${s.id}.n`)} />
              </Field>
              <Field label="Catégorie">
                <Select value={s.category} options={SA_CATEGORY} onChange={(v) => p((x) => (x.category = v))} />
              </Field>
              <Field label="Périmètre" hint="Un élément dont la sécurité ne dépend pas de l’objet étudié relève de l’écosystème.">
                <Select value={s.status} options={SA_STATUS} onChange={(v) => p((x) => (x.status = v))} />
              </Field>
              <Field label="Groupe (facultatif)">
                <TextInput value={s.group} onChange={(v) => p((x) => (x.group = v), `${s.id}.g`)} />
              </Field>
            </div>
          );
        }}
      />
    </>
  );
}

/* ---------- 5 Socle de sécurité ---------- */

export function BaselineView({ data, update }: P) {
  return (
    <>
      <p class="board-hint">Penser à exploiter les fragilités recensées (mesures partiellement ou non implémentées) dans les scénarios de l’atelier 4.</p>
      <Figure title="Socle de sécurité — analyse de conformité">
        <BaselineBoard data={data} />
      </Figure>
      <EntityList
        stepId="o1e"
        items={data.baselineMeasures}
        title={(m, i) => (
          <>
            <b>{m.label || `Mesure ${i + 1}`}</b> <span class="muted small">· {MEASURE_TYPE[m.type].replace('Mesures ', '')} · {COMPLIANCE[m.compliance]}</span>
          </>
        )}
        addLabel="Ajouter une mesure du socle"
        onAdd={() => update((d) => void d.baselineMeasures.push({ id: newId('bm'), label: '', type: 'technical', compliance: 'full', supportingAssetIds: [] }))}
        onRemove={(id) => update((d) => removeById(d.baselineMeasures, id))}
        onMove={(x, y) => update((d) => move(d.baselineMeasures, x, y))}
        render={(m) => {
          const p = (fn: (x: BaselineMeasure) => void, key?: string) => update((d) => patchById(d.baselineMeasures, m.id, fn), key);
          return (
            <>
              <div class="grid-3">
                <Field label="Mesure">
                  <TextInput value={m.label} onChange={(v) => p((x) => (x.label = v), `${m.id}.l`)} />
                </Field>
                <Field label="Type">
                  <Select value={m.type} options={MEASURE_TYPE} onChange={(v) => p((x) => (x.type = v))} />
                </Field>
                <Field label="Conformité">
                  <Select value={m.compliance} options={COMPLIANCE} onChange={(v) => p((x) => (x.compliance = v))} />
                </Field>
              </div>
              <Field label="Biens supports concernés (socle par bien support)" wide>
                <MultiPick values={m.supportingAssetIds} onChange={(v) => p((x) => (x.supportingAssetIds = v))} options={data.supportingAssets.map((s) => ({ value: s.id, label: s.name }))} empty="Aucun bien support." />
              </Field>
            </>
          );
        }}
      />
      {data.baselineMeasures.some((m) => m.supportingAssetIds.length) && (
        <section class="card">
          <h3>Mesures existantes par bien support</h3>
          <table class="table">
            <tbody>
              {data.supportingAssets
                .filter((s) => data.baselineMeasures.some((m) => m.supportingAssetIds.includes(s.id)))
                .map((s) => (
                  <tr key={s.id}>
                    <th>{s.name}</th>
                    <td>
                      {data.baselineMeasures
                        .filter((m) => m.supportingAssetIds.includes(s.id))
                        .map((m) => m.label)
                        .join(' ; ')}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
