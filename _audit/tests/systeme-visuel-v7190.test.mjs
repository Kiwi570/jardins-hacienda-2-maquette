/* v7.19.0 · Le système visuel de l'espace (audit du 3 décembre 2026, R14 et R15). Ces contrôles lisent la feuille de
   style : les valeurs sont écrites une fois, et une règle de l'espace ne réécrit pas une taille, un arrondi ou un blanc
   en dur. L'apparence elle-même est vérifiée à l'écran par l'audit (mesures et parcours). Aucune règle métier ici. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CSS = readFileSync(new URL('../../assets/css/site.css', import.meta.url), 'utf8');
/* Les zones d'impression, et les familles qui gardent leur dessin propre (plan de salle, calendrier, graphiques,
   ardoise, documents imprimés, bandeau de démonstration, barre du bas, connexion). */
const impressions = []; for (const m of CSS.matchAll(/@media[^{]*print[^{]*\{/g)) { let i = m.index + m[0].length, d = 1; while (d && i < CSS.length) { if (CSS[i] === '{') d += 1; if (CSS[i] === '}') d -= 1; i += 1; } impressions.push([m.index, i]); }
const imprime = (pos) => impressions.some(([a, b]) => a <= pos && pos < b);
const HORS = /\.esp-(table|salle|jour\b|jour__|charge|doc\b|doc__|ardoise|nav\b|nav__|plusnav|quoi__touche|scene|metier-tel|sauve|connexion|com-feuille|feuille|rond|frise__(bloc|heures)|tete__)/;
const regles = [...CSS.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].filter((m) => /\.esp[-_a-z]|\.espace/.test(m[1]) && !imprime(m.index)).map((m) => ({ sel: m[1].replace(/\s+/g, ' ').trim(), bloc: m[2] }));
const valeur = (nom) => (CSS.match(new RegExp(`${nom}:\\s*([^;]+);`)) || [])[1];

test('les valeurs du système sont écrites une fois : six tailles, trois arrondis, une surface, une couleur d\'action', () => {
  assert.deepEqual(['petit', 'note', 'corps', 'fort', 'h4', 'h3'].map((t) => valeur(`--e-t-${t}`)), ['13px', '14px', '16px', '18px', '20px', '24px']);
  assert.deepEqual(['champ', 'carte', 'plein'].map((r) => valeur(`--e-r-${r}`)), ['8px', '16px', '999px']);
  assert.equal(valeur('--e-surface'), '#fffdf8'); assert.equal(valeur('--e-action'), 'var(--rouge, #b8322c)');
  /* v7.36.0 : ces valeurs restent écrites une fois dans `:root` (elles sont celles du site) ; le bloc « Clair et net » peut
     en redonner une, une seule fois, pour la page de l'espace. Les tailles de texte et la couleur d'action n'y sont pas redéfinies. */
  const clair = CSS.indexOf('v7.36.0 · '); assert.ok(clair > 0);
  for (const nom of ['--e-t-petit', '--e-t-corps', '--e-r-carte', '--e-surface', '--e-action']) { assert.equal(CSS.slice(0, clair).split(`${nom}:`).length - 1, 1, `${nom} n'est défini qu'une fois avant la v7.36.0`); assert.ok(CSS.slice(clair).split(`${nom}:`).length - 1 <= 1, `${nom} est redéfini au plus une fois pour l'espace`); }
  for (const nom of ['--e-t-petit', '--e-t-corps', '--e-action']) assert.equal(CSS.slice(clair).split(`${nom}:`).length - 1, 0, `${nom} n'est pas redéfini par la v7.36.0`);
  assert.match(CSS, /html\[data-page="espace"\] body \{ font-size: var\(--e-t-corps\); \}/);
});

test('une règle de l\'espace ne réécrit pas une taille de texte en dur (hors familles à dessin propre et titres fluides)', () => {
  const dur = regles.filter((r) => !HORS.test(r.sel)).flatMap((r) => [...r.bloc.matchAll(/font-size:\s*([^;}]+)/g)].map((m) => m[1].trim()).filter((v) => /^[\d.]+(px|rem)$/.test(v) && parseFloat(v) * (v.endsWith('rem') ? 16 : 1) <= 26).map((v) => `${r.sel} { ${v} }`));
  assert.deepEqual(dur, []);
  /* Aucun texte de l'espace sous 12 px, y compris dans les familles à dessin propre. */
  const petits = regles.flatMap((r) => [...r.bloc.matchAll(/font-size:\s*([\d.]+)px/g)].filter((m) => +m[1] < 12).map((m) => `${r.sel} { ${m[1]}px }`));
  assert.deepEqual(petits, []);
});

test('une règle de l\'espace ne réécrit pas un arrondi ni un fond blanc en dur', () => {
  const arrondis = regles.filter((r) => !/\.esp-(table|salle|rond|ardoise)/.test(r.sel)).flatMap((r) => [...r.bloc.matchAll(/border-radius:\s*([\d.]+)px\s*[;}]/g)].filter((m) => (+m[1] >= 3 && +m[1] <= 10) || (+m[1] >= 12 && +m[1] <= 26) || +m[1] >= 900).map((m) => `${r.sel} { ${m[1]}px }`));
  assert.deepEqual(arrondis, []);
  const blancs = regles.filter((r) => !HORS.test(r.sel) || /\.esp-(nav|scene|tete__|sauve)/.test(r.sel)).filter((r) => /\bbackground(-color)?:\s*(#fff|#ffffff|white)\b(?![0-9a-fA-F])/.test(r.bloc)).map((r) => r.sel);
  assert.deepEqual(blancs, []);
});

/* v7.36.0 : ces règles restent écrites telles quelles ; dans l'espace, le bloc « Clair et net » passe par-dessus et donne au
   bouton principal l'encre ou la couleur de la rubrique (`clair-v7360.test.mjs`). Le vert reste un état acquis, jamais une action. */
test('une couleur pour agir : le rouge de la maison ; le vert dit un état acquis, pas une action', () => {
  assert.match(CSS, /\.esp-bouton--ok, html\[data-page="espace"\] \.bouton:not\(\.bouton--contour\) \{ background: var\(--e-action\); border-color: var\(--e-action\); color: #fff; \}/);
  /* Le dernier mot sur le fond du bouton principal est celui du système : plus aucune règle ne le remet en vert après lui. */
  const systeme = CSS.indexOf('v7.19.0 · Le système visuel de l\'espace'); assert.ok(systeme > 0);
  assert.doesNotMatch(CSS.slice(systeme), /\.esp-bouton--ok[^{]*\{[^}]*background:\s*var\(--esp-vert\)/);
  /* Refuser, annuler : une action secondaire, sans seconde couleur d'action. */
  assert.match(CSS.slice(systeme), /\.esp-bouton--non \{ color: var\(--couleur-texte\);/);
  /* Les états acquis gardent le vert. */
  assert.match(CSS, /\.esp-pastille--confirmee \{ background: var\(--esp-vert-clair\); color: var\(--esp-vert\); \}/);
});

test('trois formes pour trois gestes : l\'onglet souligné, la puce rectangulaire, la pilule', () => {
  const S = CSS.slice(CSS.indexOf('v7.19.0 · Le système visuel de l\'espace'));
  assert.match(S, /\.esp-onglet\[aria-selected="true"\], \.esp-rail__onglet\[aria-current\] \{ background: none; color: var\(--couleur-texte\); box-shadow: inset 0 -3px 0 var\(--or-fonce\); \}/);
  assert.match(S, /\.esp-onglets, \.esp-rail \{[^}]*border-radius: 0; background: none;/);
  assert.match(S, /\.esp-filtre, \.esp-metier__bouton \{ border-radius: var\(--e-r-champ\);/); assert.match(S, /\.esp-choix__b \{ border-radius: var\(--e-r-champ\);/);
  assert.match(CSS, /\.esp-bouton \{[^}]*min-height: 44px;[^}]*border-radius: var\(--e-r-plein\);/);
  /* Les cibles tactiles restent à 44 px. */
  for (const sel of ['.esp-onglet', '.esp-filtre', '.esp-choix__b', '.esp-metier__bouton', '.esp-rail__onglet']) assert.match(CSS, new RegExp(`${sel.replace(/[.]/g, '\\.')} \\{[^}]*min-height: 44px;`), sel);
});
