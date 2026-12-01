import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';

/* Composants de saisie contrôlés. Le texte n'est jamais injecté en HTML. */

export function Field(props: { label: string; hint?: string; children: ComponentChildren; wide?: boolean }) {
  return (
    <label class={'field' + (props.wide ? ' field-wide' : '')}>
      <span class="field-label">{props.label}</span>
      {props.children}
      {props.hint && <span class="field-hint">{props.hint}</span>}
    </label>
  );
}

export function TextInput(props: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string; type?: 'text' | 'date' | 'email' }) {
  return (
    <input
      class="input"
      {...({ type: props.type ?? 'text' } as Record<string, string>)}
      value={props.value}
      placeholder={props.placeholder}
      aria-label={props.label}
      onInput={(e) => props.onChange((e.currentTarget as HTMLInputElement).value)}
    />
  );
}

export function TextArea(props: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; label?: string }) {
  return (
    <textarea
      class="input textarea"
      rows={props.rows ?? 3}
      value={props.value}
      placeholder={props.placeholder}
      aria-label={props.label}
      onInput={(e) => props.onChange((e.currentTarget as HTMLTextAreaElement).value)}
    />
  );
}

export function NumberInput(props: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label?: string }) {
  return (
    <input
      class="input input-number"
      type="number"
      value={props.value}
      min={props.min}
      max={props.max}
      step={props.step ?? 1}
      aria-label={props.label}
      onInput={(e) => {
        const v = parseFloat((e.currentTarget as HTMLInputElement).value);
        if (!Number.isNaN(v)) props.onChange(v);
      }}
    />
  );
}

export function Select<T extends string>(props: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[] | Partial<Record<T, string>>;
  label?: string;
  placeholder?: string;
}) {
  const opts = Array.isArray(props.options)
    ? props.options
    : (Object.entries(props.options) as [T, string][]).filter(([value]) => props.placeholder === undefined || value !== '').map(([value, label]) => ({ value, label }));
  return (
    <select class="input" value={props.value} aria-label={props.label} onChange={(e) => props.onChange((e.currentTarget as HTMLSelectElement).value as T)}>
      {props.placeholder !== undefined && <option value="">{props.placeholder}</option>}
      {opts.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Checkbox(props: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label class="checkbox">
      <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange((e.currentTarget as HTMLInputElement).checked)} />
      <span>{props.label}</span>
    </label>
  );
}

export interface LevelOption {
  value: number;
  label: string;
  description?: string;
}

/** Choix d'un niveau sur une échelle (boutons), avec info-bulle de description. */
export function LevelPicker(props: {
  value: number | null;
  onChange: (v: number | null) => void;
  levels: LevelOption[];
  label?: string;
  colors?: (v: number) => string;
  compact?: boolean;
}) {
  const gid = useId();
  return (
    <div class={'levels' + (props.compact ? ' levels-compact' : '')} role="radiogroup" aria-label={props.label}>
      {props.levels.map((l) => {
        const on = props.value === l.value;
        return (
          <button
            type="button"
            key={`${gid}-${l.value}`}
            role="radio"
            aria-checked={on}
            class={'level' + (on ? ' level-on' : '')}
            style={on && props.colors ? { background: props.colors(l.value), borderColor: props.colors(l.value) } : undefined}
            title={l.description ? `${l.value} – ${l.label} : ${l.description}` : `${l.value} – ${l.label}`}
            onClick={() => props.onChange(on ? null : l.value)}
          >
            <b>{l.value}</b>
            {!props.compact && <span>{l.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Sélection multiple sous forme de pastilles. */
export function MultiPick(props: {
  values: string[];
  onChange: (v: string[]) => void;
  options: { value: string; label: string; title?: string }[];
  empty?: string;
  label?: string;
}) {
  if (!props.options.length) return <span class="muted">{props.empty ?? 'Aucun élément disponible.'}</span>;
  return (
    <div class="chips" role="group" aria-label={props.label}>
      {props.options.map((o) => {
        const on = props.values.includes(o.value);
        return (
          <button
            type="button"
            key={o.value}
            class={'chip' + (on ? ' chip-on' : '')}
            aria-pressed={on}
            title={o.title}
            onClick={() => props.onChange(on ? props.values.filter((v) => v !== o.value) : [...props.values, o.value])}
          >
            {on ? '✓ ' : ''}
            {o.label || '(sans nom)'}
          </button>
        );
      })}
    </div>
  );
}

/** Liste de chaînes éditable (ex. événements intermédiaires). */
export function StringList(props: { values: string[]; onChange: (v: string[]) => void; placeholder?: string; addLabel?: string }) {
  return (
    <div class="stringlist">
      {props.values.map((v, i) => (
        <div class="stringlist-row" key={i}>
          <span class="stringlist-n">{i + 1}.</span>
          <input
            class="input"
            value={v}
            placeholder={props.placeholder}
            onInput={(e) => {
              const next = [...props.values];
              next[i] = (e.currentTarget as HTMLInputElement).value;
              props.onChange(next);
            }}
          />
          <button type="button" class="btn-icon" title="Retirer" onClick={() => props.onChange(props.values.filter((_, j) => j !== i))}>
            ×
          </button>
        </div>
      ))}
      <button type="button" class="btn btn-small" onClick={() => props.onChange([...props.values, ''])}>
        + {props.addLabel ?? 'Ajouter'}
      </button>
    </div>
  );
}

export function Badge(props: { children: ComponentChildren; color?: string; title?: string }) {
  return (
    <span class="badge" style={props.color ? { background: props.color } : undefined} title={props.title}>
      {props.children}
    </span>
  );
}

/** Curseur 0-100 (position relative sur un axe), avec libellés d'extrémités. */
export function Slider(props: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; left?: string; right?: string; label?: string }) {
  return (
    <div class="slider">
      {props.left && <span class="muted small">{props.left}</span>}
      <input
        type="range"
        min={props.min ?? 0}
        max={props.max ?? 100}
        step={props.step ?? 1}
        value={props.value}
        aria-label={props.label}
        onInput={(e) => props.onChange(Number((e.currentTarget as HTMLInputElement).value))}
      />
      {props.right && <span class="muted small">{props.right}</span>}
    </div>
  );
}
