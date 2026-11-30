import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { downloadBlob, downloadText, safeFilename } from '../core/download';

/** Cadre de figure avec export SVG et PNG (rendu local, sans dépendance). */
export function Figure(props: { title: string; children: ComponentChildren; caption?: string; id?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const svgText = () => {
    const svg = ref.current?.querySelector('svg');
    if (!svg) return null;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = 'text{font-family:Segoe UI,Helvetica,Arial,sans-serif}';
    clone.insertBefore(style, clone.firstChild);
    return { text: new XMLSerializer().serializeToString(clone), svg };
  };
  const exportSvg = () => {
    const s = svgText();
    if (s) downloadText(`${safeFilename(props.title)}.svg`, s.text, 'image/svg+xml');
  };
  const exportPng = () => {
    const s = svgText();
    if (!s) return;
    const vb = s.svg.viewBox.baseVal;
    const w = vb?.width || s.svg.clientWidth || 800;
    const h = vb?.height || s.svg.clientHeight || 600;
    const scale = 2;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w * scale;
      c.height = h * scale;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => b && downloadBlob(`${safeFilename(props.title)}.png`, b), 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.text);
  };
  return (
    <figure class="figure" id={props.id}>
      <div class="figure-head">
        <figcaption>{props.title}</figcaption>
        <span class="spacer" />
        <button type="button" class="btn btn-small no-print" onClick={exportSvg} title="Exporter en SVG">
          SVG
        </button>
        <button type="button" class="btn btn-small no-print" onClick={exportPng} title="Exporter en PNG">
          PNG
        </button>
      </div>
      <div class="figure-body" ref={ref}>
        {props.children}
      </div>
      {props.caption && <p class="figure-caption">{props.caption}</p>}
    </figure>
  );
}
