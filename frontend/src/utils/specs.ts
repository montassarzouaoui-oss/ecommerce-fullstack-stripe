// How the chosen specifications are written in the address and sent to the API:
// "RAM:16 Go|RAM:8 Go|Stockage:1 To".
import type { Spec } from '../types';

export type Selection = Record<string, string[]>;

export function parseSpecs(text: string): Selection {
  const selection: Selection = {};
  for (const entry of text.split('|')) {
    const separator = entry.indexOf(':');
    if (separator <= 0 || separator === entry.length - 1) continue;
    const name = entry.slice(0, separator);
    (selection[name] ??= []).push(entry.slice(separator + 1));
  }
  return selection;
}

export const writeSpecs = (selection: Selection): string =>
  Object.entries(selection)
    .flatMap(([name, values]) => values.map((value) => `${name}:${value}`))
    .join('|');

// The few details worth showing on a product card, in this order.
const HIGHLIGHTS = [
  'Contenu',
  'Offre',
  'Valeur',
  'Durée',
  'Processeur',
  'RAM',
  'Stockage',
  'Mémoire vidéo',
  'Écran',
  'Définition',
  'Fréquence',
  'Connexion',
  'Puissance',
];

export const highlights = (specs: Spec[]): string =>
  HIGHLIGHTS.flatMap((name) => specs.filter((spec) => spec.name === name))
    .slice(0, 3)
    .map((spec) => spec.value)
    .join(' · ');
