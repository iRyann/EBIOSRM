/** Utilitaires SVG partagés par les figures. */

export function wrap(text: string, maxChars: number, maxLines = 3): string[] {
  const words = (text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines);
    cut[maxLines - 1] = cut[maxLines - 1]!.replace(/.{0,1}$/, '…');
    return cut;
  }
  return lines;
}

export function MultilineText(props: { x: number; y: number; lines: string[]; size?: number; anchor?: 'start' | 'middle' | 'end'; weight?: string; fill?: string }) {
  const size = props.size ?? 11;
  const top = props.y - ((props.lines.length - 1) * size * 1.15) / 2;
  return (
    <text x={props.x} y={top} font-size={size} text-anchor={props.anchor ?? 'middle'} dominant-baseline="middle" font-weight={props.weight} fill={props.fill ?? '#1d2433'}>
      {props.lines.map((l, i) => (
        <tspan key={i} x={props.x} dy={i === 0 ? 0 : size * 1.15}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

export function ArrowDefs(props: { id: string; color?: string }) {
  return (
    <defs>
      <marker id={props.id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill={props.color ?? '#55607a'} />
      </marker>
    </defs>
  );
}

export function Empty(props: { width?: number; height?: number; text: string }) {
  const w = props.width ?? 600;
  const h = props.height ?? 120;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label={props.text}>
      <rect x="1" y="1" width={w - 2} height={h - 2} fill="#f7f8fb" stroke="#d6dae3" stroke-dasharray="4 4" rx="8" />
      <text x={w / 2} y={h / 2} text-anchor="middle" dominant-baseline="middle" font-size="13" fill="#6b7489">
        {props.text}
      </text>
    </svg>
  );
}
