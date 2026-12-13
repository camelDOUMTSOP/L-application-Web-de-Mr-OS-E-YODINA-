import { createContext } from 'react';

/** Une balise à placer dans <head> (rendue en chaîne côté serveur, créée dans le DOM côté client). */
export interface HeadTag {
  tag: 'meta' | 'link' | 'script';
  attrs: Record<string, string>;
  /** Contenu texte (JSON-LD). */
  text?: string;
}

export interface HeadData {
  /** Langue du document (`<html lang>`). */
  lang: string;
  title: string;
  tags: HeadTag[];
}

/**
 * Pendant le pré-rendu, l'entrée serveur fournit un collecteur ; `Seo` y dépose les données.
 * Côté client le contexte est `null` : `Seo` met à jour `document.head` dans un effet.
 */
export interface HeadCollector {
  current: HeadData | null;
}
export const HeadCollectorContext = createContext<HeadCollector | null>(null);

/** Attribut qui marque les balises gérées par `Seo` (pour les remplacer à la navigation). */
export const HEAD_MARKER = 'data-seo';

const escapeAttr = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeText = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Sérialise le contenu de <head> géré par Seo (serveur / pré-rendu). */
export function serializeHead(head: HeadData): string {
  const out = [`<title>${escapeText(head.title)}</title>`];
  for (const t of head.tags) {
    const attrs = Object.entries(t.attrs)
      .map(([k, v]) => ` ${k}="${escapeAttr(v)}"`)
      .join('');
    if (t.tag === 'script') {
      // Les données JSON-LD ne doivent jamais pouvoir fermer la balise.
      const body = (t.text ?? '').replace(/</g, '\\u003c');
      out.push(`<script${attrs} ${HEAD_MARKER}>${body}</script>`);
    } else {
      out.push(`<${t.tag}${attrs} ${HEAD_MARKER}>`);
    }
  }
  return out.join('\n    ');
}

/** Applique les données au document courant (client uniquement). */
export function applyHead(head: HeadData): void {
  document.documentElement.lang = head.lang;
  document.title = head.title;
  document.head.querySelectorAll(`[${HEAD_MARKER}]`).forEach((el) => {
    if (el.tagName !== 'TITLE') el.remove();
  });
  for (const t of head.tags) {
    const el = document.createElement(t.tag);
    for (const [k, v] of Object.entries(t.attrs)) el.setAttribute(k, v);
    if (t.text) el.textContent = t.text;
    el.setAttribute(HEAD_MARKER, '');
    document.head.appendChild(el);
  }
}
