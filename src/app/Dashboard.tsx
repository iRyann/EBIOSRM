import type { Issue, MethodPlugin } from '../core/method';
import type { Study } from '../core/study';
import { stepStatus } from './StudyShell';
import { href } from './router';

const SEV = { error: 'À compléter', warning: 'À vérifier', info: 'Suggestion' } as const;

export function IssueList({ issues, studyId, max }: { issues: Issue[]; studyId: string; max?: number }) {
  const shown = max ? issues.slice(0, max) : issues;
  return (
    <ul class="issues">
      {shown.map((i, k) => (
        <li key={k} class={`issue issue-${i.severity}`}>
          <span class="issue-sev">{SEV[i.severity]}</span>
          <a href={href({ studyId, page: i.stepId, anchor: i.targetId })}>{i.message}</a>
        </li>
      ))}
      {max && issues.length > max && <li class="muted">… et {issues.length - max} autre(s).</li>}
    </ul>
  );
}

export function Dashboard({ study, method, issues }: { study: Study; method: MethodPlugin<any>; issues: Issue[] }) {
  const profile = method.profiles.find((p) => p.id === study.profileId);
  const workshops = method.workshops.filter((w) => !profile || profile.workshopIds.includes(w.id));
  const steps = workshops.flatMap((w) => w.steps);
  const done = steps.filter((s) => stepStatus(method, s, study.data, issues) === 'done').length;
  const pct = steps.length ? Math.round((100 * done) / steps.length) : 0;
  const relevant = issues.filter((i) => steps.some((s) => s.id === i.stepId));
  const order = { error: 0, warning: 1, info: 2 } as const;
  const sorted = [...relevant].sort((a, b) => order[a.severity] - order[b.severity]);
  return (
    <>
      <header class="page-head">
        <h2>Tableau de bord</h2>
      </header>
      <section class="card">
        <p>
          <b>{study.title}</b> — {study.organization || 'organisation non renseignée'} · version {study.version}
          <br />
          <span class="muted">
            {method.label} · objectif : {profile?.label ?? '—'} · {study.participants.length} participant(s) · {study.sessions.length} séance(s)
          </span>
        </p>
        <div class="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div class="progress-bar" style={{ width: `${pct}%` }} />
        </div>
        <p class="muted small">
          {done} étape(s) complète(s) sur {steps.length} ({pct} %).
        </p>
      </section>
      <div class="ws-cards">
        {workshops.map((w) => {
          const st = w.steps.map((s) => stepStatus(method, s, study.data, issues));
          const n = st.filter((x) => x === 'done').length;
          const errs = issues.filter((i) => i.severity === 'error' && w.steps.some((s) => s.id === i.stepId)).length;
          return (
            <a key={w.id} class="card ws-card" href={href({ studyId: study.id, page: w.id })} style={{ borderTopColor: w.color }}>
              <div class="ws-card-num" style={{ color: w.color }}>
                Atelier {w.code}
              </div>
              <b>{w.title}</b>
              <div class="progress progress-small">
                <div class="progress-bar" style={{ width: `${(100 * n) / w.steps.length}%`, background: w.color }} />
              </div>
              <span class="muted small">
                {n}/{w.steps.length} étapes · {errs} point(s) à compléter · {{ draft: 'brouillon', review: 'en revue', validated: 'validé' }[study.workshopStates[w.id] ?? 'draft']}
              </span>
            </a>
          );
        })}
      </div>
      <section class="card">
        <h3>Points d’attention ({sorted.length})</h3>
        {sorted.length ? <IssueList issues={sorted} studyId={study.id} max={40} /> : <p class="ok">Aucun point d’attention : l’étude est complète au regard des contrôles.</p>}
      </section>
    </>
  );
}
