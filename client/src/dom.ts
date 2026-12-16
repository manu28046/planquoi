type Kid = Node | string | number | null | undefined | false;
/** Fabrique un élément : h('button.gros', { onclick }, 'Jouer'). Le texte passe toujours par des nœuds texte (pas d'injection HTML). */
export function h<K extends string>(sel: K, props: Record<string, unknown> | null = null, ...kids: (Kid | Kid[])[]): HTMLElement {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) (e as any)[k] = v; else if (k === 'style') e.style.cssText = String(v); else if (k in e && !k.startsWith('aria') && k !== 'list') (e as any)[k] = v; else e.setAttribute(k, v === true ? '' : String(v)); }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) e.append(c instanceof Node ? c : String(c));
  return e;
}
export const fill = (el: Element, ...kids: (Kid | Kid[])[]) => el.replaceChildren(...kids.flat().filter(k => k !== null && k !== undefined && k !== false).map(k => (k instanceof Node ? k : document.createTextNode(String(k)))));
/** Met à jour le contenu seulement si la clé change (évite de reconstruire le HUD à chaque image). */
export function keyed(el: HTMLElement, key: string, make: () => (Kid | Kid[])[]) { if (el.dataset.key === key) return; el.dataset.key = key; fill(el, ...make()); }
