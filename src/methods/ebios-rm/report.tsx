import type { ReportContext, ReportSection } from '../../core/method';
import { Kiviat } from './figures/Kiviat';
import { RiskMatrix } from '../../figures/RiskMatrix';
import { StrategicGraph } from './figures/StrategicGraph';
import { AttackGraph } from './figures/AttackGraph';
import {
  allPaths,
  fearedEventCoverage,
  pathGravity,
  propagateLikelihood,
  relevance,
  residualThreat,
  riskLabel,
  riskRows,
  scenarioGravity,
  scenarioLikelihood,
  threatScore,
  threatZone,
} from './calc';
import {
  ASSET_KIND,
  CRITERIA,
  FRAMEWORK_STATUS,
  FRAMEWORK_TYPE,
  IMPACTS,
  MEASURE_CATEGORY,
  MEASURE_ORIGIN,
  MEASURE_STATUS,
  NATURE,
  RACI_LABEL,
  RISK_COLORS,
  SROV_STATUS,
  TREATMENT,
} from './labels';
import type { EbiosData, Measure, Raci, ScaleLevel } from './schema';
import { bvName, levelLabel, scenarioTitle, srovLabel } from './views/common';
import { SrovMap } from './views/at2';
import { ThreatMap, ZONE_LABEL } from './views/at3';
import { opTitle } from './views/at4';
import { LevelBadge, matrixItems, unintentionalItems } from './views/at5';

type C = ReportContext<EbiosData>;

const Para = ({ text }: { text: string }) => (text.trim() ? <p class="pre">{text}</p> : <p class="muted">Non renseigné.</p>);
const fmt = (n: number) => (Math.round(n * 100) / 100).toLocaleString('fr-FR');
const COST = ['—', '+', '++', '+++'];

function ScaleTable({ title, scale, prefix = '' }: { title: string; scale: ScaleLevel[]; prefix?: string }) {
  return (
    <>
      <h4>{title}</h4>
      <table class="table">
        <tbody>
          {[...scale].reverse().map((l) => (
            <tr key={l.value}>
              <th style={{ width: '22%' }}>
                {prefix}
                {l.value} – {l.label}
              </th>
              <td>{l.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Synthesis({ data, study, participantName }: C) {
  const rows = riskRows(data);
  const top = [...rows].sort((a, b) => (b.gravity ?? 0) * (b.likelihood ?? 0) - (a.gravity ?? 0) * (a.likelihood ?? 0));
  const unacceptable = rows.filter((r) => r.residualLevel === 'high');
  const prio = data.measures.filter((m) => m.priority === 'P1' && m.status !== 'done');
  return (
    <>
      <p>
        L’étude porte sur : <b>{data.framing.studyObject || study.title}</b>. Elle a identifié <b>{rows.length}</b> scénario(s) de risque à partir de{' '}
        <b>{data.srovs.filter((s) => s.status === 'priority').length}</b> couple(s) source de risque / objectif visé retenu(s), et définit <b>{data.measures.length}</b> mesure(s) dans le
        plan de traitement du risque.
      </p>
      <div class="grid-2">
        <figure class="figure">
          <figcaption>Risque initial</figcaption>
          <RiskMatrix items={[...matrixItems(rows, false), ...unintentionalItems(data)]} scales={data.scales} />
        </figure>
        <figure class="figure">
          <figcaption>Risque résiduel</figcaption>
          <RiskMatrix items={matrixItems(rows, true)} scales={data.scales} />
        </figure>
      </div>
      <h4>Principaux risques</h4>
      <table class="table">
        <thead>
          <tr>
            <th>Réf.</th>
            <th>Risque</th>
            <th>Initial</th>
            <th>Résiduel</th>
            <th>Traitement</th>
          </tr>
        </thead>
        <tbody>
          {top.map((r) => (
            <tr key={r.risk.id}>
              <td>{r.risk.code}</td>
              <td>{riskLabel(r)}</td>
              <td>
                <LevelBadge level={r.level} data={data} /> G{r.gravity ?? '?'} V{r.likelihood ?? '?'}
              </td>
              <td>
                <LevelBadge level={r.residualLevel} data={data} /> G{r.residualGravity ?? '?'} V{r.residualLikelihood ?? '?'}
              </td>
              <td>{TREATMENT[r.risk.treatment]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {unacceptable.length > 0 && (
        <p class="notice notice-warn">
          {unacceptable.length} risque(s) résiduel(s) de niveau élevé ({unacceptable.map((r) => r.risk.code).join(', ')}) nécessitent une décision explicite.
        </p>
      )}
      {prio.length > 0 && (
        <>
          <h4>Mesures prioritaires (P1) restant à réaliser</h4>
          <ul>
            {prio.map((m) => (
              <li key={m.id}>
                {m.label} — {m.owner || 'responsable à désigner'}
                {m.dueDate ? `, échéance ${m.dueDate}` : ''}
              </li>
            ))}
          </ul>
        </>
      )}
      <div class="signature avoid-break">
        <p>
          Décision d’acceptation des risques résiduels — <b>{participantName(data.framing.riskOwnerId) || 'autorité à désigner'}</b>
        </p>
        <p>Date : ____________________ Signature : ______________________________</p>
      </div>
    </>
  );
}

function Framing({ data, study, participantName }: C) {
  const f = data.framing;
  return (
    <>
      <h4>Objet et objectifs</h4>
      <Para text={f.studyObject} />
      <Para text={f.objectives} />
      <div class="grid-2">
        <div>
          <h4>Périmètre</h4>
          <Para text={f.scopeIn} />
        </div>
        <div>
          <h4>Hors périmètre</h4>
          <Para text={f.scopeOut} />
        </div>
        <div>
          <h4>Hypothèses</h4>
          <Para text={f.hypotheses} />
        </div>
        <div>
          <h4>Contraintes</h4>
          <Para text={f.constraints} />
        </div>
      </div>
      <h4>Participants et rôles</h4>
      <table class="table">
        <thead>
          <tr>
            <th>Participant</th>
            <th>Fonction</th>
            {['1', '2', '3', '4', '5'].map((w) => (
              <th key={w}>A{w}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {study.participants.map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td>
                {p.role}
                {p.organization ? ` (${p.organization})` : ''}
              </td>
              {['1', '2', '3', '4', '5'].map((w) => (
                <td key={w} title={(f.raci[w]?.[p.id] ?? []).map((r) => RACI_LABEL[r as Raci]).join(', ')}>
                  {(f.raci[w]?.[p.id] ?? []).join('')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Personne qui accepte les risques résiduels : <b>{participantName(f.riskOwnerId) || 'non désignée'}</b>. Cycle stratégique : {f.strategicCycleMonths} mois ; cycle opérationnel :{' '}
        {f.operationalCycleMonths} mois.
      </p>
      {f.planning.trim() && (
        <>
          <h4>Planning</h4>
          <Para text={f.planning} />
        </>
      )}
    </>
  );
}

function Scales({ data }: C) {
  const s = data.scales;
  return (
    <>
      <ScaleTable title="Échelle de gravité" scale={s.gravity} prefix="G" />
      <ScaleTable title="Échelle de vraisemblance" scale={s.likelihood} prefix="V" />
      <h4>Acceptation du risque</h4>
      <table class="table">
        <tbody>
          {(['low', 'medium', 'high'] as const).map((k) => (
            <tr key={k}>
              <th style={{ background: RISK_COLORS[k], width: '15%' }}>{s.acceptance[k].label}</th>
              <td style={{ width: '22%' }}>{s.acceptance[k].acceptability}</td>
              <td>{s.acceptance[k].actions}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p class="small muted">
        Dangerosité des parties prenantes = (Dépendance × Pénétration) / (Maturité cyber × Confiance). Seuils : veille {fmt(s.threatThresholds.watch)}, contrôle{' '}
        {fmt(s.threatThresholds.control)}, danger {fmt(s.threatThresholds.danger)}.
      </p>
    </>
  );
}

function Workshop1({ data }: C) {
  const b = data.baseline;
  return (
    <>
      <h4>Missions</h4>
      <ul>
        {data.missions.map((m) => (
          <li key={m.id}>
            <b>{m.name}</b>
            {m.description ? ` — ${m.description}` : ''}
          </li>
        ))}
      </ul>
      <h4>Valeurs métier et biens supports</h4>
      <table class="table">
        <thead>
          <tr>
            <th>Valeur métier</th>
            <th>Nature</th>
            <th>Propriétaire</th>
            <th>Besoins</th>
            <th>Biens supports (propriétaire)</th>
          </tr>
        </thead>
        <tbody>
          {data.businessValues.map((v) => (
            <tr key={v.id}>
              <td>
                <b>{v.name}</b>
                <div class="small">{v.description}</div>
              </td>
              <td>{NATURE[v.nature]}</td>
              <td>{v.owner}</td>
              <td class="small">
                {Object.entries(v.needs)
                  .filter(([, n]) => n != null)
                  .map(([c, n]) => `${CRITERIA[c as keyof typeof CRITERIA]} : ${levelLabel(data.scales.securityNeed, n)}`)
                  .join(' ; ')}
              </td>
              <td class="small">
                {data.supportingAssets
                  .filter((a) => a.businessValueIds.includes(v.id))
                  .map((a) => `${a.name} [${ASSET_KIND[a.kind]}] (${a.owner || '?'}${a.ownerExternal ? ', externe' : ''})`)
                  .join(' ; ')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h4>Événements redoutés</h4>
      <table class="table">
        <thead>
          <tr>
            <th>Valeur métier</th>
            <th>Événement redouté</th>
            <th>Impacts</th>
            <th>Gravité</th>
          </tr>
        </thead>
        <tbody>
          {data.fearedEvents.map((f) => (
            <tr key={f.id}>
              <td>{bvName(data, f.businessValueId)}</td>
              <td>
                {f.label}
                {f.criteria.length ? <div class="small">{f.criteria.map((c) => CRITERIA[c]).join(', ')}</div> : null}
                {f.threshold ? <div class="small">Seuil : {f.threshold}</div> : null}
              </td>
              <td class="small">
                {f.impacts.map((i) => IMPACTS[i]).join(' ; ')}
                {f.impactDetail ? <div>{f.impactDetail}</div> : null}
              </td>
              <td>
                <b>{f.gravity ?? '—'}</b>
                {f.justification ? <div class="small">{f.justification}</div> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h4>Socle de sécurité</h4>
      <table class="table">
        <thead>
          <tr>
            <th>Type</th>
            <th>Référentiel</th>
            <th>État d’application</th>
            <th>Écarts et justification</th>
          </tr>
        </thead>
        <tbody>
          {b.frameworks.map((f) => (
            <tr key={f.id}>
              <td>{FRAMEWORK_TYPE[f.type]}</td>
              <td>{f.name}</td>
              <td>
                {FRAMEWORK_STATUS[f.status]}
                {f.coverage != null ? ` (${f.coverage} %)` : ''}
              </td>
              <td class="small">
                {b.gaps
                  .filter((g) => g.frameworkId === f.id)
                  .map((g) => (
                    <div key={g.id}>
                      <b>{g.requirement}</b> : {g.description} {g.justification ? `— ${g.justification}` : ''}
                    </div>
                  ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {b.frameworks.length >= 3 && <Kiviat frameworks={b.frameworks} />}
      <p>
        Décision :{' '}
        <b>
          {b.decision === 'continue' ? 'poursuite de l’étude en considérant les non-conformités' : b.decision === 'reinforce_first' ? 'renforcement du socle avant poursuite' : 'non prise'}
        </b>
        . {b.decisionJustification}
      </p>
    </>
  );
}

function Workshop2({ data }: C) {
  return (
    <>
      <table class="table">
        <thead>
          <tr>
            <th>Source de risque</th>
            <th>Objectif visé</th>
            <th>Motivation</th>
            <th>Ressources</th>
            <th>Activité</th>
            <th>Pertinence</th>
            <th>Décision</th>
          </tr>
        </thead>
        <tbody>
          {data.srovs.map((s) => (
            <tr key={s.id}>
              <td>{s.source}</td>
              <td>
                {s.objective}
                {s.justification ? <div class="small">{s.justification}</div> : null}
              </td>
              <td>{levelLabel(data.scales.motivation, s.motivation)}</td>
              <td>{levelLabel(data.scales.resources, s.resources)}</td>
              <td>{levelLabel(data.scales.activity, s.activity)}</td>
              <td>
                <b>{levelLabel(data.scales.relevance, relevance(s, data.scales))}</b>
              </td>
              <td>{SROV_STATUS[s.status]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <SrovMap data={data} />
      <h4>Croisement objectifs visés / événements redoutés</h4>
      <ul>
        {data.srovs
          .filter((s) => s.status === 'priority')
          .map((s) => (
            <li key={s.id}>
              <b>{srovLabel(data, s.id)}</b> :{' '}
              {s.fearedEventIds.map((id) => data.fearedEvents.find((f) => f.id === id)?.label).join(' ; ') || 'aucun ER associé'}
            </li>
          ))}
      </ul>
    </>
  );
}

function Workshop3({ data }: C) {
  return (
    <>
      <h4>Cartographie de dangerosité de l’écosystème</h4>
      <table class="table">
        <thead>
          <tr>
            <th>Partie prenante</th>
            <th>Catégorie</th>
            <th>D</th>
            <th>P</th>
            <th>M</th>
            <th>C</th>
            <th>Dangerosité</th>
            <th>Critique</th>
          </tr>
        </thead>
        <tbody>
          {data.stakeholders.map((s) => {
            const t = threatScore(s);
            return (
              <tr key={s.id}>
                <td>
                  {s.name}
                  {s.justification ? <div class="small">{s.justification}</div> : null}
                </td>
                <td>{s.category}</td>
                <td>{s.dependency ?? '—'}</td>
                <td>{s.penetration ?? '—'}</td>
                <td>{s.maturity ?? '—'}</td>
                <td>{s.trust ?? '—'}</td>
                <td>{t ? `${fmt(t.threat)} (${ZONE_LABEL[threatZone(t.threat, data.scales.threatThresholds)]})` : '—'}</td>
                <td>
                  {s.critical == null ? '—' : s.critical ? 'Oui' : 'Non'}
                  {s.criticalJustification ? <div class="small">{s.criticalJustification}</div> : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ThreatMap data={data} />
      <h4>Scénarios stratégiques</h4>
      {data.strategicScenarios.map((sc, i) => {
        const g = scenarioGravity(data, sc);
        return (
          <div key={sc.id} class="avoid-break">
            <h5>
              {scenarioTitle(data, sc, i)} — gravité {levelLabel(data.scales.gravity, g, 'G')}
            </h5>
            {sc.description && <Para text={sc.description} />}
            <ol>
              {sc.paths.map((p) => (
                <li key={p.id}>
                  {p.label || 'Chemin sans libellé'} (G{pathGravity(data, sc, p) ?? '?'}){p.retained ? '' : ' — non retenu'}
                </li>
              ))}
            </ol>
            <StrategicGraph data={data} scenario={sc} />
          </div>
        );
      })}
      <h4>Mesures de sécurité sur l’écosystème</h4>
      <table class="table">
        <thead>
          <tr>
            <th>Partie prenante</th>
            <th>Mesure</th>
            <th>Mise en œuvre</th>
            <th>Dangerosité initiale → résiduelle</th>
          </tr>
        </thead>
        <tbody>
          {data.ecosystemMeasures.map((m) => {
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
            return (
              <tr key={m.id}>
                <td>{sh?.name}</td>
                <td>{m.description}</td>
                <td>{m.implemented ? 'Oui' : 'Prévue'}</td>
                <td>
                  {before ? fmt(before.threat) : '—'} → {after ? fmt(after.threat) : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {data.ecosystemMeasures.some((m) => m.implemented) && (
        <>
          <h5>Dangerosité résiduelle (mesures mises en œuvre)</h5>
          <ThreatMap data={data} residual />
          <p class="small muted">
            {data.stakeholders
              .map((s) => ({ s, r: residualThreat(data, s) }))
              .filter((x) => x.r)
              .map((x) => `${x.s.name} : ${fmt(x.r!.threat)}`)
              .join(' · ')}
          </p>
        </>
      )}
    </>
  );
}

function Workshop4({ data }: C) {
  return (
    <>
      {data.operationalScenarios.map((o) => {
        const r = propagateLikelihood(o);
        return (
          <div key={o.id} class="avoid-break">
            <h5>
              {opTitle(data, o)} — vraisemblance {levelLabel(data.scales.likelihood, scenarioLikelihood(o), 'V')}
              {o.method === 'express' ? ' (méthode expresse)' : ''}
            </h5>
            {o.description && <Para text={o.description} />}
            {o.method === 'elementary' && <AttackGraph scenario={o} result={r} scales={data.scales} />}
            {o.actions.length > 0 && (
              <table class="table small">
                <thead>
                  <tr>
                    <th>Phase</th>
                    <th>Action élémentaire</th>
                    <th>Biens supports</th>
                    <th>V. élém.</th>
                  </tr>
                </thead>
                <tbody>
                  {o.phases.flatMap((ph) =>
                    o.actions
                      .filter((a) => a.phaseId === ph.id)
                      .map((a) => (
                        <tr key={a.id} class={r.bestActions.has(a.id) ? 'row-best' : ''}>
                          <td>{ph.label}</td>
                          <td>
                            {a.label}
                            {a.techniques.length ? <span class="muted"> [{a.techniques.join(', ')}]</span> : null}
                          </td>
                          <td>{a.supportingAssetIds.map((id) => data.supportingAssets.find((s) => s.id === id)?.name).join(', ')}</td>
                          <td>{a.likelihood ?? '—'}</td>
                        </tr>
                      )),
                  )}
                </tbody>
              </table>
            )}
            {o.justification && (
              <p>
                <b>Justification :</b> {o.justification}
              </p>
            )}
          </div>
        );
      })}
      <h4>Synthèse des vraisemblances</h4>
      <table class="table">
        <tbody>
          {data.operationalScenarios.map((o) => (
            <tr key={o.id}>
              <td>{opTitle(data, o)}</td>
              <td>{levelLabel(data.scales.likelihood, scenarioLikelihood(o), 'V')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Workshop5({ data }: C) {
  const rows = riskRows(data);
  const cov = fearedEventCoverage(data);
  const byCat = (Object.keys(MEASURE_CATEGORY) as Measure['category'][]).map((c) => ({ c, list: data.measures.filter((m) => m.category === c) }));
  return (
    <>
      <h4>Évaluation des risques</h4>
      <table class="table">
        <thead>
          <tr>
            <th>Réf.</th>
            <th>Scénario de risque</th>
            <th>G</th>
            <th>V</th>
            <th>Niveau</th>
            <th>Traitement et décision</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.risk.id}>
              <td>{r.risk.code}</td>
              <td>{riskLabel(r)}</td>
              <td>{r.gravity ?? '—'}</td>
              <td>{r.likelihood ?? '—'}</td>
              <td>
                <LevelBadge level={r.level} data={data} />
              </td>
              <td>
                {TREATMENT[r.risk.treatment]}
                {r.risk.decision ? <div class="small">{r.risk.decision}</div> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <RiskMatrix items={[...matrixItems(rows, false), ...unintentionalItems(data)]} scales={data.scales} />
      <h4>Couverture des événements redoutés</h4>
      <table class="table small">
        <tbody>
          {data.fearedEvents.map((f) => (
            <tr key={f.id}>
              <td>{f.label}</td>
              <td>G{f.gravity ?? '?'}</td>
              <td>{(cov.get(f.id) ?? []).map((id) => data.risks.find((r) => r.id === id)?.code).join(', ') || 'Non couvert'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h4>Plan de traitement du risque</h4>
      {byCat
        .filter((x) => x.list.length)
        .map(({ c, list }) => (
          <div key={c}>
            <h5>{MEASURE_CATEGORY[c]}</h5>
            <table class="table small">
              <thead>
                <tr>
                  <th>Mesure</th>
                  <th>Risques</th>
                  <th>Responsable</th>
                  <th>Freins et difficultés</th>
                  <th>Coût</th>
                  <th>Échéance</th>
                  <th>Statut</th>
                  <th>Prio.</th>
                </tr>
              </thead>
              <tbody>
                {list.map((m) => (
                  <tr key={m.id}>
                    <td>
                      {m.label}
                      <div class="muted">{MEASURE_ORIGIN[m.origin]}</div>
                    </td>
                    <td>{m.riskIds.map((id) => data.risks.find((r) => r.id === id)?.code).join(', ')}</td>
                    <td>{m.owner}</td>
                    <td>{m.obstacles}</td>
                    <td>
                      {COST[m.cost]} {m.effort}
                    </td>
                    <td>{m.dueDate}</td>
                    <td>{MEASURE_STATUS[m.status]}</td>
                    <td>{m.priority}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      <h4>Risques résiduels</h4>
      {rows.map((r) => (
        <div class="rr-card avoid-break" key={r.risk.id}>
          <h5>
            RR — {r.risk.code} : {riskLabel(r)}
          </h5>
          {r.risk.residualDescription && <Para text={r.risk.residualDescription} />}
          {r.risk.residualVulnerabilities && (
            <p>
              <b>Vulnérabilités résiduelles :</b> {r.risk.residualVulnerabilities}
            </p>
          )}
          {r.risk.aggravatingFactors && (
            <p>
              <b>Facteurs aggravants :</b> {r.risk.aggravatingFactors}
            </p>
          )}
          <p>
            <b>Mesures :</b>{' '}
            {data.measures
              .filter((m) => m.riskIds.includes(r.risk.id))
              .map((m) => m.label)
              .join(' ; ') || 'aucune'}
          </p>
          <p>
            Initial : G{r.gravity ?? '?'} × V{r.likelihood ?? '?'} = <LevelBadge level={r.level} data={data} /> — Résiduel : G{r.residualGravity ?? '?'} × V{r.residualLikelihood ?? '?'} ={' '}
            <LevelBadge level={r.residualLevel} data={data} />
          </p>
          {r.risk.residualManagement && (
            <p>
              <b>Gestion du risque résiduel :</b> {r.risk.residualManagement}
            </p>
          )}
        </div>
      ))}
      <RiskMatrix items={matrixItems(rows, true)} scales={data.scales} />
      <h4>Cadre de suivi des risques</h4>
      <table class="table small">
        <thead>
          <tr>
            <th>Indicateur</th>
            <th>Cible</th>
            <th>Fréquence</th>
            <th>Responsable</th>
          </tr>
        </thead>
        <tbody>
          {data.monitoring.indicators.map((i) => (
            <tr key={i.id}>
              <td>{i.label}</td>
              <td>{i.target}</td>
              <td>{i.frequency}</td>
              <td>{i.owner}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Comité de pilotage (tous les {data.monitoring.committeeFrequencyMonths} mois) : {data.monitoring.committee || 'non défini'}.
      </p>
      {data.monitoring.continuousImprovement && <Para text={data.monitoring.continuousImprovement} />}
      <h4>Surveillance</h4>
      <p>
        Mise à jour selon le cycle stratégique ({data.framing.strategicCycleMonths} mois) et le cycle opérationnel ({data.framing.operationalCycleMonths} mois), et sur déclencheur :
      </p>
      <ul>
        {data.monitoring.triggers.map((t) => (
          <li key={t.id}>
            {t.label} {t.owner ? `— ${t.owner}` : ''}
          </li>
        ))}
      </ul>
      {data.srovs.some((s) => s.status === 'secondary') && (
        <p>
          SR/OV secondaires sous surveillance : {data.srovs.filter((s) => s.status === 'secondary').map((s) => srovLabel(data, s.id)).join(' ; ')}.
        </p>
      )}
    </>
  );
}

function Traceability({ data }: C) {
  const rows = riskRows(data);
  return (
    <table class="table small">
      <thead>
        <tr>
          <th>Risque</th>
          <th>SR/OV</th>
          <th>Événements redoutés / valeurs métier</th>
          <th>Parties prenantes</th>
          <th>Biens supports ciblés</th>
          <th>Mesures</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const fes = (r.path.fearedEventIds.length ? r.path.fearedEventIds : (r.srov?.fearedEventIds ?? [])).map((id) => data.fearedEvents.find((f) => f.id === id)).filter(Boolean);
          const assets = new Set((r.operational?.actions ?? []).flatMap((a) => a.supportingAssetIds));
          return (
            <tr key={r.risk.id}>
              <td>{r.risk.code}</td>
              <td>{r.srov ? srovLabel(data, r.srov.id) : ''}</td>
              <td>{fes.map((f) => `${f!.label} (${bvName(data, f!.businessValueId)})`).join(' ; ')}</td>
              <td>{r.path.stakeholderIds.map((id) => data.stakeholders.find((s) => s.id === id)?.name).join(', ')}</td>
              <td>{[...assets].map((id) => data.supportingAssets.find((s) => s.id === id)?.name).join(', ')}</td>
              <td>
                {data.measures
                  .filter((m) => m.riskIds.includes(r.risk.id))
                  .map((m) => m.label)
                  .join(' ; ')}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export const reportSections: ReportSection<EbiosData>[] = [
  { id: 'synthese', title: 'Synthèse', render: (c) => <Synthesis {...c} /> },
  { id: 'cadre', title: 'Cadre de l’étude', render: (c) => <Framing {...c} /> },
  { id: 'echelles', title: 'Échelles de cotation et critères d’acceptation', render: (c) => <Scales {...c} /> },
  { id: 'a1', title: 'Atelier 1 — Cadrage et socle de sécurité', workshopId: 'w1', render: (c) => <Workshop1 {...c} /> },
  { id: 'a2', title: 'Atelier 2 — Sources de risque', workshopId: 'w2', render: (c) => <Workshop2 {...c} /> },
  { id: 'a3', title: 'Atelier 3 — Scénarios stratégiques', workshopId: 'w3', render: (c) => <Workshop3 {...c} /> },
  { id: 'a4', title: 'Atelier 4 — Scénarios opérationnels', workshopId: 'w4', render: (c) => <Workshop4 {...c} /> },
  { id: 'a5', title: 'Atelier 5 — Traitement du risque', workshopId: 'w5', render: (c) => <Workshop5 {...c} /> },
  { id: 'trace', title: 'Annexe — Traçabilité des risques', render: (c) => <Traceability {...c} /> },
];

export { allPaths };
