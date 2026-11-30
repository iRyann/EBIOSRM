import { newId } from '../../../core/ids';
import type { StepViewProps } from '../../../core/method';
import { EntityList, move, removeById } from '../../../ui/EntityList';
import { Figure } from '../../../ui/Figure';
import { Checkbox, Field, LevelPicker, MultiPick, NumberInput, Select, StringList, TextArea, TextInput } from '../../../ui/fields';
import { maxThreat, pathGravity, residualThreat, scenarioGravity, threatScore, threatZone, type ThreatScore, type ThreatZone } from '../calc';
import { STAKEHOLDER_CATEGORIES } from '../defaults';
import { RadialMap } from '../figures/RadialMap';
import { StrategicGraph } from '../figures/StrategicGraph';
import type { AttackPath, EbiosData, EcosystemMeasure, Stakeholder } from '../schema';
import { gravityColor, levelLabel, levels, patchById, scenarioTitle, srovLabel } from './common';

type P = StepViewProps<EbiosData>;

export const ZONE_LABEL: Record<ThreatZone, string> = { out: 'Hors zone', watch: 'Zone de veille', control: 'Zone de contrôle', danger: 'Zone de danger' };
export const ZONE_COLOR: Record<ThreatZone, string> = { out: '#8a93a8', watch: '#00a7a2', control: '#d4b800', danger: '#e3394a' };

const fmt = (n: number) => (Math.round(n * 100) / 100).toLocaleString('fr-FR');

export function ThreatMap({ data, residual = false }: { data: EbiosData; residual?: boolean }) {
  const t = data.scales.threatThresholds;
  const display = Math.max(Math.ceil(t.danger * 2), Math.min(maxThreat(data.scales), 6));
  const closeness = (v: number) => Math.min(v / display, 1);
  return (
    <RadialMap
      ariaLabel={residual ? 'Cartographie de dangerosité résiduelle' : 'Cartographie de dangerosité de l’écosystème'}
      center="Objet de l’étude"
      rings={[
        { closeness: closeness(t.watch), color: ZONE_COLOR.watch, label: `Veille (${fmt(t.watch)})` },
        { closeness: closeness(t.control), color: ZONE_COLOR.control, label: `Contrôle (${fmt(t.control)})` },
        { closeness: closeness(t.danger), color: ZONE_COLOR.danger, label: `Danger (${fmt(t.danger)})` },
      ]}
      points={data.stakeholders.flatMap((s) => {
        const sc = residual ? residualThreat(data, s) : threatScore(s);
        if (!sc) return [];
        const z = threatZone(sc.threat, t);
        return [
          {
            id: s.id,
            label: s.name || 'PP ?',
            sector: s.category || (s.internal ? 'Interne' : 'Autres'),
            closeness: closeness(sc.threat),
            color: ZONE_COLOR[z],
            filled: s.critical === true,
            bold: s.critical === true,
            title: `${s.name}\nExposition ${sc.exposure} · Fiabilité ${sc.reliability} · Dangerosité ${fmt(sc.threat)}\n${ZONE_LABEL[z]}${s.critical ? ' · partie prenante critique' : ''}`,
          },
        ];
      })}
      legend={[
        { color: '#1d2433', label: 'Plein : partie prenante critique' },
        { color: ZONE_COLOR.danger, label: 'Zone de danger' },
        { color: ZONE_COLOR.control, label: 'Zone de contrôle' },
        { color: ZONE_COLOR.watch, label: 'Zone de veille' },
      ]}
    />
  );
}

export function ThreatBadge({ score, data }: { score: ThreatScore | null; data: EbiosData }) {
  if (!score) return <span class="badge">Dangerosité non calculée</span>;
  const z = threatZone(score.threat, data.scales.threatThresholds);
  return (
    <span class="badge" style={{ background: ZONE_COLOR[z], color: '#fff' }} title={`Exposition ${score.exposure}, fiabilité cyber ${score.reliability}`}>
      {fmt(score.threat)} · {ZONE_LABEL[z]}
    </span>
  );
}

/* ---------- 3.A Cartographie de dangerosité ---------- */

export function EcosystemView({ data, update }: P) {
  const sc = data.scales;
  const t = sc.threatThresholds;
  return (
    <>
      <datalist id="pp-categories">
        {STAKEHOLDER_CATEGORIES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <EntityList
        stepId="3a"
        items={data.stakeholders}
        title={(s, i) => (
          <>
            <b>{s.name || `Partie prenante ${i + 1}`}</b> <span class="muted">· {s.category || '—'}</span>
            <ThreatBadge score={threatScore(s)} data={data} />
            {s.critical === true && <span class="badge badge-dark">PPC</span>}
          </>
        )}
        addLabel="Ajouter une partie prenante"
        onAdd={() =>
          update((d) =>
            void d.stakeholders.push({
              id: newId('pp'),
              name: '',
              category: '',
              internal: false,
              dependency: null,
              penetration: null,
              maturity: null,
              trust: null,
              justification: '',
              critical: null,
              criticalJustification: '',
            }),
          )
        }
        onRemove={(id) => update((d) => removeById(d.stakeholders, id))}
        onMove={(a, b) => update((d) => move(d.stakeholders, a, b))}
        render={(s) => {
          const p = (fn: (x: Stakeholder) => void, key?: string) => update((d) => patchById(d.stakeholders, s.id, fn), key);
          const score = threatScore(s);
          const zone = score ? threatZone(score.threat, t) : null;
          return (
            <>
              <div class="grid-3">
                <Field label="Partie prenante">
                  <TextInput value={s.name} onChange={(v) => p((x) => (x.name = v), `${s.id}.name`)} />
                </Field>
                <Field label="Catégorie">
                  <input class="input" list="pp-categories" value={s.category} onInput={(e) => p((x) => (x.category = (e.currentTarget as HTMLInputElement).value), `${s.id}.cat`)} />
                </Field>
                <Checkbox checked={s.internal} onChange={(v) => p((x) => (x.internal = v))} label="Partie prenante interne" />
              </div>
              <div class="grid-2">
                <fieldset class="group">
                  <legend>Exposition {score ? `= ${score.exposure}` : ''}</legend>
                  <Field label="Dépendance">
                    <LevelPicker compact levels={levels(sc.dependency)} value={s.dependency} onChange={(v) => p((x) => (x.dependency = v))} />
                  </Field>
                  <Field label="Pénétration">
                    <LevelPicker compact levels={levels(sc.penetration)} value={s.penetration} onChange={(v) => p((x) => (x.penetration = v))} />
                  </Field>
                </fieldset>
                <fieldset class="group">
                  <legend>Fiabilité cyber {score ? `= ${score.reliability}` : ''}</legend>
                  <Field label="Maturité cyber">
                    <LevelPicker compact levels={levels(sc.maturity)} value={s.maturity} onChange={(v) => p((x) => (x.maturity = v))} />
                  </Field>
                  <Field label="Confiance">
                    <LevelPicker compact levels={levels(sc.trust)} value={s.trust} onChange={(v) => p((x) => (x.trust = v))} />
                  </Field>
                </fieldset>
              </div>
              <Field label="Justification des cotations" hint="Privilégier des critères objectifs et opposables (p. 44-45)." wide>
                <TextArea value={s.justification} rows={2} onChange={(v) => p((x) => (x.justification = v), `${s.id}.just`)} />
              </Field>
              <div class="grid-2">
                <Field label="Partie prenante critique ?" hint={zone ? `Suggestion d’après la zone : ${zone === 'danger' || zone === 'control' ? 'à examiner' : 'non critique'}.` : undefined}>
                  <Select
                    value={s.critical == null ? '' : s.critical ? 'yes' : 'no'}
                    placeholder="— À décider —"
                    options={{ yes: 'Oui, retenue comme critique', no: 'Non retenue' }}
                    onChange={(v) => p((x) => (x.critical = v === '' ? null : v === 'yes'))}
                  />
                </Field>
                <Field label="Justification de la décision" hint="La décision peut s’écarter des zones (p. 47).">
                  <TextArea value={s.criticalJustification} rows={2} onChange={(v) => p((x) => (x.criticalJustification = v), `${s.id}.cj`)} />
                </Field>
              </div>
            </>
          );
        }}
      />
      <section class="card">
        <h3>Seuils de dangerosité</h3>
        <div class="grid-3">
          {(['watch', 'control', 'danger'] as const).map((k) => (
            <Field key={k} label={ZONE_LABEL[k]}>
              <NumberInput value={t[k]} step={0.1} min={0} onChange={(v) => update((d) => void (d.scales.threatThresholds[k] = v), `thr.${k}`)} />
            </Field>
          ))}
        </div>
      </section>
      <Figure title="Cartographie de dangerosité de l’écosystème" caption="Dangerosité = (Dépendance × Pénétration) / (Maturité cyber × Confiance). Plus une partie prenante est proche du centre, plus elle est dangereuse.">
        <ThreatMap data={data} />
      </Figure>
    </>
  );
}

/* ---------- 3.B Scénarios stratégiques ---------- */

const newPath = (feIds: string[] = []): AttackPath => ({
  id: newId('path'),
  label: '',
  description: '',
  stakeholderIds: [],
  intermediateEvents: [],
  fearedEventIds: feIds,
  retained: true,
});

export function StrategicView({ data, update }: P) {
  const srovOptions = data.srovs.map((s) => ({ value: s.id, label: `${s.status === 'priority' ? '★ ' : ''}${srovLabel(data, s.id)}` }));
  const ppOptions = [...data.stakeholders]
    .sort((a, b) => Number(b.critical === true) - Number(a.critical === true))
    .map((s) => ({ value: s.id, label: `${s.critical ? '★ ' : ''}${s.name || 'PP sans nom'}` }));
  const uncovered = data.srovs.filter((s) => s.status === 'priority' && !data.strategicScenarios.some((sc) => sc.srovId === s.id));
  return (
    <>
      {uncovered.length > 0 && (
        <div class="notice notice-info">
          SR/OV retenus sans scénario stratégique :{' '}
          {uncovered.map((s) => (
            <button
              type="button"
              key={s.id}
              class="btn btn-small"
              onClick={() =>
                update((d) => void d.strategicScenarios.push({ id: newId('ss'), srovId: s.id, title: '', description: '', paths: [newPath(s.fearedEventIds)] }))
              }
            >
              + {srovLabel(data, s.id)}
            </button>
          ))}
        </div>
      )}
      <EntityList
        stepId="3b"
        items={data.strategicScenarios}
        title={(sc, i) => {
          const g = scenarioGravity(data, sc);
          return (
            <>
              <b>{scenarioTitle(data, sc, i)}</b>
              {g != null && (
                <span class="badge" style={{ background: gravityColor(g) }}>
                  {levelLabel(data.scales.gravity, g, 'G')}
                </span>
              )}
              <span class="muted">· {sc.paths.length} chemin(s)</span>
            </>
          );
        }}
        addLabel="Ajouter un scénario stratégique"
        onAdd={() => update((d) => void d.strategicScenarios.push({ id: newId('ss'), srovId: '', title: '', description: '', paths: [] }))}
        onRemove={(id) => update((d) => removeById(d.strategicScenarios, id))}
        removeConfirm={() => 'Supprimer ce scénario stratégique, ses chemins d’attaque et les scénarios opérationnels et risques associés ?'}
        onMove={(a, b) => update((d) => move(d.strategicScenarios, a, b))}
        render={(sc) => {
          const p = (fn: (x: (typeof data.strategicScenarios)[number]) => void, key?: string) => update((d) => patchById(d.strategicScenarios, sc.id, fn), key);
          const srov = data.srovs.find((s) => s.id === sc.srovId);
          const feOptions = data.fearedEvents.map((f) => ({
            value: f.id,
            label: `${f.gravity != null ? 'G' + f.gravity + ' · ' : ''}${f.label || 'ER sans libellé'}${srov?.fearedEventIds.includes(f.id) ? ' ★' : ''}`,
          }));
          return (
            <>
              <div class="grid-2">
                <Field label="Couple SR/OV">
                  <Select value={sc.srovId} placeholder="— Choisir —" options={srovOptions} onChange={(v) => p((x) => (x.srovId = v))} />
                </Field>
                <Field label="Intitulé du scénario">
                  <TextInput value={sc.title} placeholder="Ex. Un concurrent vole des travaux de R&D" onChange={(v) => p((x) => (x.title = v), `${sc.id}.t`)} />
                </Field>
              </div>
              <Field label="Description" wide>
                <TextArea value={sc.description} rows={2} onChange={(v) => p((x) => (x.description = v), `${sc.id}.d`)} />
              </Field>
              <h4>Chemins d’attaque</h4>
              <p class="muted small">Généralement 1 à 3 chemins par couple SR/OV : attaque directe, par rebond, sur les parties prenantes… Éviter les scénarios trop détaillés.</p>
              <EntityList
                stepId="3b"
                items={sc.paths}
                title={(path, i) => {
                  const g = pathGravity(data, sc, path);
                  return (
                    <>
                      <b>
                        Chemin {i + 1}
                        {path.label ? ` — ${path.label}` : ''}
                      </b>
                      {g != null && (
                        <span class="badge" style={{ background: gravityColor(g) }}>
                          G{g}
                        </span>
                      )}
                      {!path.retained && <span class="badge">Non retenu</span>}
                    </>
                  );
                }}
                addLabel="Ajouter un chemin d’attaque"
                onAdd={() => p((x) => void x.paths.push(newPath(srov?.fearedEventIds ?? [])))}
                onRemove={(id) => p((x) => removeById(x.paths, id))}
                onMove={(a, b) => p((x) => move(x.paths, a, b))}
                render={(path) => {
                  const pp = (fn: (x: AttackPath) => void, key?: string) => p((x) => patchById(x.paths, path.id, fn), key);
                  return (
                    <>
                      <Field label="Chemin d’attaque" hint="Ex. en créant un canal d’exfiltration passant par le prestataire informatique." wide>
                        <TextInput value={path.label} onChange={(v) => pp((x) => (x.label = v), `${path.id}.l`)} />
                      </Field>
                      <Field label="Parties prenantes impliquées (★ = critique)" wide>
                        <MultiPick values={path.stakeholderIds} onChange={(v) => pp((x) => (x.stakeholderIds = v))} options={ppOptions} empty="Aucune partie prenante (attaque directe) — voir 3.A." />
                      </Field>
                      <Field label="Événements intermédiaires (sur l’écosystème)" wide>
                        <StringList
                          values={path.intermediateEvents}
                          onChange={(v) => pp((x) => (x.intermediateEvents = v))}
                          placeholder="Ex. compromission de l’outil de maintenance du fournisseur"
                          addLabel="Ajouter un événement intermédiaire"
                        />
                      </Field>
                      <Field label="Événements redoutés atteints (★ = associé au SR/OV)" wide>
                        <MultiPick values={path.fearedEventIds} onChange={(v) => pp((x) => (x.fearedEventIds = v))} options={feOptions} />
                      </Field>
                      <Checkbox checked={path.retained} onChange={(v) => pp((x) => (x.retained = v))} label="Chemin retenu pour la suite (scénario opérationnel et risque)" />
                    </>
                  );
                }}
              />
              <Figure title={`Schéma — ${sc.title || srovLabel(data, sc.srovId)}`}>
                <StrategicGraph data={data} scenario={sc} />
              </Figure>
            </>
          );
        }}
      />
    </>
  );
}

/* ---------- 3.C Mesures sur l'écosystème ---------- */

export function EcosystemMeasuresView({ data, update }: P) {
  const sc = data.scales;
  const pathOptions = data.strategicScenarios.flatMap((s, i) =>
    s.paths.map((p, j) => ({ value: p.id, label: `${scenarioTitle(data, s, i)} · chemin ${j + 1}${p.label ? ' — ' + p.label : ''}` })),
  );
  return (
    <>
      <EntityList
        stepId="3c"
        items={data.ecosystemMeasures}
        title={(m, i) => {
          const sh = data.stakeholders.find((s) => s.id === m.stakeholderId);
          return (
            <>
              <b>{m.description ? m.description.slice(0, 80) : `Mesure ${i + 1}`}</b> <span class="muted">· {sh?.name ?? 'PP ?'}</span>
              {m.implemented ? <span class="badge badge-ok">Mise en œuvre</span> : <span class="badge">Prévue</span>}
            </>
          );
        }}
        addLabel="Ajouter une mesure sur l’écosystème"
        onAdd={() =>
          update((d) =>
            void d.ecosystemMeasures.push({
              id: newId('meco'),
              stakeholderId: d.stakeholders.find((s) => s.critical)?.id ?? '',
              pathIds: [],
              description: '',
              implemented: false,
              residual: { dependency: null, penetration: null, maturity: null, trust: null },
              measureId: '',
            }),
          )
        }
        onRemove={(id) => update((d) => removeById(d.ecosystemMeasures, id))}
        render={(m) => {
          const p = (fn: (x: EcosystemMeasure) => void, key?: string) => update((d) => patchById(d.ecosystemMeasures, m.id, fn), key);
          const sh = data.stakeholders.find((s) => s.id === m.stakeholderId);
          const before = sh ? threatScore(sh) : null;
          const after = sh
            ? threatScore({
                dependency: m.residual.dependency ?? sh.dependency,
                penetration: m.residual.penetration ?? sh.penetration,
                maturity: m.residual.maturity ?? sh.maturity,
                trust: m.residual.trust ?? sh.trust,
              })
            : null;
          const inPlan = data.measures.some((x) => x.id === m.measureId);
          return (
            <>
              <div class="grid-2">
                <Field label="Partie prenante">
                  <Select
                    value={m.stakeholderId}
                    placeholder="— Choisir —"
                    options={data.stakeholders.map((s) => ({ value: s.id, label: `${s.critical ? '★ ' : ''}${s.name || 'PP sans nom'}` }))}
                    onChange={(v) => p((x) => (x.stakeholderId = v))}
                  />
                </Field>
                <Field label="Chemins d’attaque concernés">
                  <MultiPick values={m.pathIds} onChange={(v) => p((x) => (x.pathIds = v))} options={pathOptions} empty="Aucun chemin d’attaque (3.B)." />
                </Field>
              </div>
              <Field label="Mesure de sécurité" hint="Réduire la dépendance, la pénétration, accroître la maturité ou la confiance…" wide>
                <TextArea value={m.description} rows={2} onChange={(v) => p((x) => (x.description = v), `${m.id}.d`)} />
              </Field>
              {sh && (
                <fieldset class="group">
                  <legend>Effet attendu sur les critères (laisser vide si inchangé)</legend>
                  <div class="grid-4">
                    {(['dependency', 'penetration', 'maturity', 'trust'] as const).map((k) => (
                      <Field key={k} label={{ dependency: 'Dépendance', penetration: 'Pénétration', maturity: 'Maturité', trust: 'Confiance' }[k] + ` (actuel : ${sh[k] ?? '—'})`}>
                        <LevelPicker compact levels={levels(sc[k])} value={m.residual[k]} onChange={(v) => p((x) => (x.residual[k] = v))} />
                      </Field>
                    ))}
                  </div>
                  <p>
                    Dangerosité initiale <ThreatBadge score={before} data={data} /> → résiduelle <ThreatBadge score={after} data={data} />
                  </p>
                </fieldset>
              )}
              <Checkbox
                checked={m.implemented}
                onChange={(v) => p((x) => (x.implemented = v))}
                label="Mesure effectivement mise en œuvre (seules ces mesures réduisent la dangerosité pour la suite de l’analyse, note 26 p. 53)"
              />
              <div>
                {inPlan ? (
                  <span class="ok">✓ Reportée dans le plan de traitement du risque.</span>
                ) : (
                  <button
                    type="button"
                    class="btn btn-small"
                    onClick={() =>
                      update((d) => {
                        const id = newId('mes');
                        d.measures.push({
                          id,
                          label: m.description || `Mesure sur ${sh?.name ?? 'partie prenante'}`,
                          category: 'governance',
                          origin: 'ecosystem',
                          riskIds: d.risks.filter((r) => m.pathIds.includes(r.attackPathId)).map((r) => r.id),
                          gapIds: [],
                          owner: '',
                          obstacles: '',
                          cost: 0,
                          effort: '',
                          dueDate: '',
                          status: m.implemented ? 'done' : 'todo',
                          priority: '',
                          notes: '',
                        });
                        patchById(d.ecosystemMeasures, m.id, (x) => (x.measureId = id));
                      })
                    }
                  >
                    Reporter dans le plan de traitement du risque
                  </button>
                )}
              </div>
            </>
          );
        }}
      />
      <div class="grid-2">
        <Figure title="Dangerosité initiale">
          <ThreatMap data={data} />
        </Figure>
        <Figure title="Dangerosité résiduelle (mesures mises en œuvre)">
          <ThreatMap data={data} residual />
        </Figure>
      </div>
    </>
  );
}
