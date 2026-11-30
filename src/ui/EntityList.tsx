import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { CommentButton } from './Comments';

/**
 * Liste d'entités éditables en cartes : ajout, suppression confirmée,
 * réordonnancement, repli, commentaires par entité.
 */
export function EntityList<T extends { id: string }>(props: {
  items: T[];
  title: (item: T, index: number) => ComponentChildren;
  render: (item: T, index: number) => ComponentChildren;
  onAdd?: () => void;
  addLabel?: string;
  onRemove?: (id: string) => void;
  onMove?: (from: number, to: number) => void;
  removeConfirm?: (item: T) => string;
  empty?: ComponentChildren;
  stepId?: string;
  aside?: (item: T) => ComponentChildren;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  return (
    <div class="entity-list">
      {props.items.length > 3 && (
        <div class="entity-tools">
          <button type="button" class="btn-link small" onClick={() => setCollapsed(Object.fromEntries(props.items.map((i) => [i.id, true])))}>
            Tout replier
          </button>
          <button type="button" class="btn-link small" onClick={() => setCollapsed({})}>
            Tout déplier
          </button>
        </div>
      )}
      {props.items.length === 0 && <div class="empty">{props.empty ?? 'Aucun élément pour l’instant.'}</div>}
      {props.items.map((item, i) => {
        const closed = collapsed[item.id];
        return (
          <section class="card entity" id={item.id} key={item.id}>
            <header class="entity-head">
              <button
                type="button"
                class="btn-icon"
                aria-expanded={!closed}
                title={closed ? 'Déplier' : 'Replier'}
                onClick={() => setCollapsed({ ...collapsed, [item.id]: !closed })}
              >
                {closed ? '▸' : '▾'}
              </button>
              <div class="entity-title">{props.title(item, i)}</div>
              {props.aside?.(item)}
              <CommentButton targetId={item.id} stepId={props.stepId} />
              {props.onMove && (
                <>
                  <button type="button" class="btn-icon" title="Monter" disabled={i === 0} onClick={() => props.onMove!(i, i - 1)}>
                    ↑
                  </button>
                  <button type="button" class="btn-icon" title="Descendre" disabled={i === props.items.length - 1} onClick={() => props.onMove!(i, i + 1)}>
                    ↓
                  </button>
                </>
              )}
              {props.onRemove && (
                <button
                  type="button"
                  class="btn-icon btn-danger"
                  title="Supprimer"
                  onClick={() => {
                    const msg = props.removeConfirm?.(item) ?? 'Supprimer cet élément ? (Annulable avec Ctrl+Z)';
                    if (confirm(msg)) props.onRemove!(item.id);
                  }}
                >
                  🗑
                </button>
              )}
            </header>
            {!closed && <div class="entity-body">{props.render(item, i)}</div>}
          </section>
        );
      })}
      {props.onAdd && (
        <button type="button" class="btn btn-add" onClick={props.onAdd}>
          + {props.addLabel ?? 'Ajouter'}
        </button>
      )}
    </div>
  );
}

export function move<T>(arr: T[], from: number, to: number): void {
  if (to < 0 || to >= arr.length) return;
  const [x] = arr.splice(from, 1);
  arr.splice(to, 0, x as T);
}

export function removeById<T extends { id: string }>(arr: T[], id: string): void {
  const i = arr.findIndex((x) => x.id === id);
  if (i >= 0) arr.splice(i, 1);
}
