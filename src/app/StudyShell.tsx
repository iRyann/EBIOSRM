import { useEffect, useMemo } from 'preact/hooks';
import { downloadText, safeFilename, toCsv } from '../core/download';
import { toEnvelope } from '../core/envelope';
import type { Issue, MethodPlugin, StepDef, WorkshopDef } from '../core/method';
import { getMethod } from '../core/registry';
import { redo, undo, updateData, updateStudy, useAppState } from '../core/store';
import type { Study } from '../core/study';
import { CommentThread } from '../ui/Comments';
import { HelpBox } from '../ui/Help';
import { Dashboard, IssueList } from './Dashboard';
import { ReportView } from './ReportView';
import { CommentsPage, InfoPage, SessionsPage } from './StudyPages';
import { href, navigate, type Route } from './router';

export type StepStatus = 'todo' | 'partial' | 'done';

export function stepStatus(method: MethodPlugin<any>, step: StepDef<any>, data: unknown, issues: Issue[]): StepStatus {
  if (!step.isStarted(data)) return 'todo';
  return issues.some((i) => i.stepId === step.id && i.severity === 'error') ? 'partial' : 'done';
}

const STATUS_ICON: Record<StepStatus, string> = { todo: '○', partial: '◐', done: '●' };
const STATUS_TITLE: Record<StepStatus, string> = { todo: 'Non commencé', partial: 'En cours (éléments manquants)', done: 'Complet' };
const WS_STATE = { draft: 'Brouillon', review: 'En revue', validated: 'Validé' } as const;

function inProfile(method: MethodPlugin<any>, study: Study, w: WorkshopDef<any>) {
  const p = method.profiles.find((x) => x.id === study.profileId);
  return !p || p.workshopIds.includes(w.id);
}

function SaveIndicator() {
  const s = useAppState((x) => x.saveStatus);
  const label = { idle: '', pending: 'Enregistrement…', saved: '✓ Enregistré localement', error: '⚠ Échec de l’enregistrement local' }[s];
  return <span class={`save save-${s}`}>{label}</span>;
}

function exportJson(study: Study) {
  downloadText(`${safeFilename(`${study.organization} ${study.title} v${study.version}`)}.json`, toEnvelope(study));
}

export function StudyShell({ study, route }: { study: Study; route: Route }) {
  const method = getMethod(study.methodId)!;
  const canUndo = useAppState((s) => s.canUndo);
  const canRedo = useAppState((s) => s.canRedo);
  const issues = useMemo(() => method.check(study), [study]);
  const page = route.page ?? 'dashboard';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
        e.preventDefault();
        redo();
      } else if (k === 's') {
        e.preventDefault();
        exportJson(study);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [study]);

  useEffect(() => {
    if (!route.anchor) {
      document.querySelector('.content')?.scrollTo(0, 0);
      return;
    }
    const el = document.getElementById(route.anchor);
    if (el) {
      el.scrollIntoView({ block: 'center' });
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 1600);
    }
  }, [page, route.anchor]);

  if (page === 'report') return <ReportView study={study} method={method} />;

  const allSteps = method.workshops.flatMap((w) => w.steps.map((s) => ({ w, s })));
  const stepRef = allSteps.find((x) => x.s.id === page);
  const workshop = method.workshops.find((w) => w.id === page);
  const setting = method.settings?.find((x) => `settings-${x.id}` === page);
  const link = (p: string) => href({ studyId: study.id, page: p });

  let content;
  if (stepRef) {
    const { w, s } = stepRef;
    const idx = allSteps.indexOf(stepRef);
    const prev = allSteps[idx - 1];
    const next = allSteps[idx + 1];
    const stepIssues = issues.filter((i) => i.stepId === s.id);
    content = (
      <>
        <header class="page-head" style={{ borderColor: w.color }}>
          <div>
            <div class="eyebrow" style={{ color: w.color }}>
              Atelier {w.code} — {w.title}
            </div>
            <h2>
              {s.code} {s.title}
            </h2>
          </div>
        </header>
        <HelpBox help={s.help} summary={s.summary} />
        <s.View
          study={study}
          data={study.data}
          update={(r, key) => updateData(r, key)}
          updateStudy={(r, key) => updateStudy(r as (s: Study) => void, key)}
        />
        {stepIssues.length > 0 && (
          <section class="card">
            <h3>Points d’attention ({stepIssues.length})</h3>
            <IssueList issues={stepIssues} studyId={study.id} />
          </section>
        )}
        <details class="card">
          <summary>Commentaires sur l’étape</summary>
          <CommentThread targetId={`step:${s.id}`} stepId={s.id} />
        </details>
        <nav class="pager">
          {prev ? (
            <a class="btn" href={link(prev.s.id)}>
              ← {prev.s.code} {prev.s.title}
            </a>
          ) : (
            <span />
          )}
          {next && (
            <a class="btn btn-primary" href={link(next.s.id)}>
              {next.s.code} {next.s.title} →
            </a>
          )}
        </nav>
      </>
    );
  } else if (workshop) {
    const state = study.workshopStates[workshop.id] ?? 'draft';
    content = (
      <>
        <header class="page-head" style={{ borderColor: workshop.color }}>
          <h2>
            Atelier {workshop.code} — {workshop.title}
          </h2>
        </header>
        {!inProfile(method, study, workshop) && <div class="notice notice-info">Cet atelier n’est pas prévu par l’objectif de l’étude retenu ; il reste accessible.</div>}
        <section class="card">
          <p>{workshop.objective}</p>
          <div class="grid-3">
            <div>
              <h4>Participants</h4>
              <ul>
                {workshop.participants.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Données d’entrée</h4>
              <ul>
                {workshop.inputs.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Données de sortie</h4>
              <ul>
                {workshop.outputs.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          </div>
          {workshop.duration && <p class="muted">Durée indicative : {workshop.duration}.</p>}
          <label class="field">
            <span class="field-label">État de l’atelier</span>
            <select
              class="input"
              value={state}
              onChange={(e) => {
                const v = (e.currentTarget as HTMLSelectElement).value as keyof typeof WS_STATE;
                updateStudy((s) => void (s.workshopStates[workshop.id] = v));
              }}
            >
              {Object.entries(WS_STATE).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </section>
        <section class="card">
          <h3>Étapes</h3>
          <ol class="steps">
            {workshop.steps.map((s) => {
              const st = stepStatus(method, s, study.data, issues);
              return (
                <li key={s.id}>
                  <a href={link(s.id)}>
                    <span class={`st st-${st}`} title={STATUS_TITLE[st]}>
                      {STATUS_ICON[st]}
                    </span>{' '}
                    <b>{s.code}</b> {s.title}
                  </a>
                  <div class="muted small">{s.summary}</div>
                </li>
              );
            })}
          </ol>
        </section>
      </>
    );
  } else if (setting) {
    content = (
      <>
        <header class="page-head">
          <h2>{setting.title}</h2>
        </header>
        <setting.View study={study} data={study.data} update={(r, key) => updateData(r, key)} updateStudy={(r, key) => updateStudy(r as (s: Study) => void, key)} />
      </>
    );
  } else if (page === 'info') content = <InfoPage study={study} method={method} />;
  else if (page === 'sessions') content = <SessionsPage study={study} method={method} />;
  else if (page === 'comments') content = <CommentsPage study={study} method={method} />;
  else content = <Dashboard study={study} method={method} issues={issues} />;

  const csv = method.csvTables?.(study) ?? [];
  return (
    <div class="shell">
      <header class="topbar">
        <a class="brand" href="#/" title="Retour à l’accueil">
          ◆ Risk Studio
        </a>
        <span class="topbar-title" title={study.title}>
          {study.title} <span class="muted">· {method.shortLabel}</span>
        </span>
        <SaveIndicator />
        <span class="spacer" />
        <button type="button" class="btn btn-small" onClick={undo} disabled={!canUndo} title="Annuler (Ctrl+Z)">
          ↶
        </button>
        <button type="button" class="btn btn-small" onClick={redo} disabled={!canRedo} title="Rétablir (Ctrl+Y)">
          ↷
        </button>
        <button type="button" class="btn btn-small" onClick={() => exportJson(study)} title="Exporter l’étude en fichier JSON (Ctrl+S)">
          💾 Exporter
        </button>
        {csv.length > 0 && (
          <details class="menu">
            <summary class="btn btn-small">CSV ▾</summary>
            <div class="menu-list">
              {csv.map((t) => (
                <button type="button" key={t.id} class="btn-link" onClick={() => downloadText(`${safeFilename(study.title)}_${t.id}.csv`, toCsv(t.header, t.rows), 'text/csv')}>
                  {t.label}
                </button>
              ))}
            </div>
          </details>
        )}
        <a class="btn btn-small btn-primary" href={link('report')}>
          📄 Rapport
        </a>
      </header>
      <div class="body">
        <nav class="sidebar" aria-label="Navigation de l’étude">
          <div class="nav-group">
            <div class="nav-title">Étude</div>
            <a class={page === 'dashboard' ? 'active' : ''} href={link('dashboard')}>
              Tableau de bord
            </a>
            <a class={page === 'info' ? 'active' : ''} href={link('info')}>
              Informations et participants
            </a>
            <a class={page === 'sessions' ? 'active' : ''} href={link('sessions')}>
              Séances de travail
            </a>
            <a class={page === 'comments' ? 'active' : ''} href={link('comments')}>
              Commentaires ({study.comments.filter((c) => !c.resolved).length})
            </a>
            {method.settings?.map((x) => (
              <a key={x.id} class={page === `settings-${x.id}` ? 'active' : ''} href={link(`settings-${x.id}`)}>
                {x.title}
              </a>
            ))}
          </div>
          {method.workshops.map((w) => {
            const included = inProfile(method, study, w);
            const st = study.workshopStates[w.id];
            return (
              <div class={'nav-group' + (included ? '' : ' nav-out')} key={w.id} style={{ '--ws': w.color } as never}>
                <a class={'nav-title nav-ws' + (page === w.id ? ' active' : '')} href={link(w.id)}>
                  <span class="ws-num">{w.code}</span> {w.title}
                  {st === 'validated' && <span title="Validé"> ✓</span>}
                </a>
                {w.steps.map((s) => {
                  const ss = stepStatus(method, s, study.data, issues);
                  return (
                    <a key={s.id} class={page === s.id ? 'active' : ''} href={link(s.id)}>
                      <span class={`st st-${ss}`} title={STATUS_TITLE[ss]}>
                        {STATUS_ICON[ss]}
                      </span>{' '}
                      {s.code} {s.title}
                    </a>
                  );
                })}
              </div>
            );
          })}
        </nav>
        <main class="content">{content}</main>
      </div>
    </div>
  );
}

export { navigate };
