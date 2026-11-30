import { useState } from 'preact/hooks';
import { newId, nowIso } from '../core/ids';
import { updateStudy, useAppState } from '../core/store';
import type { Comment } from '../core/study';

function fmt(iso: string) {
  try {
    return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
  } catch {
    return iso;
  }
}

/** Fil de commentaires d'un élément (auteur, horodatage, résolution). */
export function CommentThread(props: { targetId: string; stepId?: string }) {
  const study = useAppState((s) => s.current);
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  if (!study) return null;
  const items = study.comments.filter((c) => c.targetId === props.targetId);
  const name = (id: string) => study.participants.find((p) => p.id === id)?.name || 'Anonyme';
  const add = () => {
    if (!text.trim()) return;
    const c: Comment = { id: newId('cmt'), targetId: props.targetId, stepId: props.stepId ?? '', authorId: author, text: text.trim(), createdAt: nowIso(), resolved: false };
    updateStudy((s) => void s.comments.push(c));
    setText('');
  };
  return (
    <div class="thread">
      {items.length === 0 && <p class="muted">Aucun commentaire.</p>}
      {items.map((c) => (
        <div class={'comment' + (c.resolved ? ' comment-resolved' : '')} key={c.id}>
          <div class="comment-meta">
            <b>{name(c.authorId)}</b> · {fmt(c.createdAt)}
            <span class="spacer" />
            <button
              type="button"
              class="btn-link"
              onClick={() =>
                updateStudy((s) => {
                  const x = s.comments.find((y) => y.id === c.id);
                  if (x) x.resolved = !x.resolved;
                })
              }
            >
              {c.resolved ? 'Rouvrir' : 'Résoudre'}
            </button>
            <button type="button" class="btn-link" onClick={() => updateStudy((s) => void (s.comments = s.comments.filter((y) => y.id !== c.id)))}>
              Supprimer
            </button>
          </div>
          <div class="comment-text">{c.text}</div>
        </div>
      ))}
      <div class="thread-add">
        <select class="input" value={author} aria-label="Auteur" onChange={(e) => setAuthor((e.currentTarget as HTMLSelectElement).value)}>
          <option value="">Auteur…</option>
          {study.participants.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name || '(sans nom)'}
            </option>
          ))}
        </select>
        <textarea class="input textarea" rows={2} placeholder="Commentaire, question, point ouvert…" value={text} onInput={(e) => setText((e.currentTarget as HTMLTextAreaElement).value)} />
        <button type="button" class="btn btn-primary btn-small" onClick={add} disabled={!text.trim()}>
          Ajouter
        </button>
      </div>
    </div>
  );
}

export function CommentButton(props: { targetId: string; stepId?: string }) {
  const [open, setOpen] = useState(false);
  const counts = useAppState((s) => {
    const list = s.current?.comments.filter((c) => c.targetId === props.targetId) ?? [];
    return `${list.length}:${list.filter((c) => !c.resolved).length}`;
  });
  const [total, unresolved] = counts.split(':').map(Number) as [number, number];
  return (
    <span class="comment-anchor">
      <button
        type="button"
        class={'btn-icon' + (unresolved ? ' has-open' : '')}
        title={total ? `${total} commentaire(s), ${unresolved} ouvert(s)` : 'Commenter'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        💬{total ? <sup>{total}</sup> : null}
      </button>
      {open && (
        <div class="popover" role="dialog" aria-label="Commentaires">
          <div class="popover-head">
            <b>Commentaires</b>
            <button type="button" class="btn-icon" onClick={() => setOpen(false)} title="Fermer">
              ×
            </button>
          </div>
          <CommentThread targetId={props.targetId} stepId={props.stepId} />
        </div>
      )}
    </span>
  );
}
