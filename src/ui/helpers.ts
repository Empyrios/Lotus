export function esc(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number | boolean | undefined> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (k === 'className') el.className = String(v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  const isStatRow = typeof attrs['className'] === 'string' && attrs['className'].includes('stat-row');
  for (const c of children) {
    if (typeof c === 'string') {
      if (isStatRow) {
        const sp = document.createElement('span');
        sp.textContent = c;
        el.appendChild(sp);
      } else {
        el.appendChild(document.createTextNode(c));
      }
    } else {
      el.appendChild(c);
    }
  }
  return el;
}

export function bar(pct: number, cls: string): HTMLElement {
  const clamped = Math.max(0, Math.min(100, pct));
  const fill = h('div', { className: `bar-fill ${cls}` });
  fill.style.width = `${clamped}%`;
  return h('div', { className: 'bar-wrap' }, [fill]);
}
