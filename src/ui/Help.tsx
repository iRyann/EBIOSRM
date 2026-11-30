import type { StepHelp } from '../core/method';

export function HelpBox(props: { help?: StepHelp; summary: string }) {
  return (
    <aside class="help">
      <p>{props.summary}</p>
      {props.help && props.help.tips.length > 0 && (
        <details>
          <summary>Comment procéder ?</summary>
          <ul>
            {props.help.tips.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </details>
      )}
      {props.help?.reference && <p class="help-ref">📖 {props.help.reference}</p>}
    </aside>
  );
}
