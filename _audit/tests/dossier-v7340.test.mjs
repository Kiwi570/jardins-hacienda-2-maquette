/* v7.34.0 · Le dossier d'une réception : l'essentiel en tête (quatrième écran de « l'essentiel d'une démo », choix de
   Paul du 8 décembre 2026). Ces contrôles lisent les fichiers ; la mise en page est vérifiée à l'écran
   (`livraison-v7.34.0.md`) et par l'audit (parcours « prête à présenter »). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), VUE = lire('assets/js/espace-vue-receptions.js'), REGLES = lire('assets/js/espace-receptions.js'), AUDIT = lire('_audit/parcours-espace.mjs');
/* v7.36.0 : le bloc est borné par le marqueur de la version suivante qui a écrit des styles. */
const BLOC = CSS.slice(CSS.indexOf('v7.34.0 · Le dossier d\'une réception : l\'essentiel en tête'), CSS.indexOf('v7.36.0 · '));
const T = '.esp-vue[data-vue="demandes"] .esp-rec-tete--dossier';
const ech = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const blocDe = (debut) => { const i = BLOC.indexOf(debut); assert.ok(i >= 0, debut); return BLOC.slice(i, BLOC.indexOf('\n}\n', i)); };

test('l\'en-tête du dossier porte ses faits : les invités, les espaces, la proposition qui fait référence', () => {
  assert.match(VUE, /<header class="esp-rec-tete esp-rec-tete--dossier"><h3 class="esp-rec-tete__titre" id="rec-titre" tabindex="-1">/);
  assert.match(VUE, /<dl class="esp-rec-faits" data-rec-faits>\$\{faits\.map\(\(\[quoi, dit\]\) => `<div><dt>\$\{quoi\}<\/dt><dd>\$\{e\(dit\)\}<\/dd><\/div>`\)\.join\(''\)\}<\/dl><\/header>/);
  /* La proposition de référence : l'acceptée, sinon celle qui attend un accord ; aucune, pas de ligne. */
  assert.match(VUE, /ref = k\.acceptee\?\.proposition \|\| k\.attente \|\| null;/);
  assert.match(VUE, /\.\.\.\(ref \? \[\['Proposition', `\$\{euros\(ref\.total \?\? totalProposition\(ref\)\)\} · version \$\{ref\.v\} \$\{k\.acceptee \? 'acceptée' : 'présentée'\}`\]\] : \[\]\)\];/);
});

test('les invités et les espaces sont écrits dans les mots de la carte du dossier', () => {
  /* Les deux expressions de la carte (espace-receptions.js) se retrouvent telles quelles dans l'en-tête. */
  const invites = 'p.invitesConfirmes ? `${pluriel(p.invitesConfirmes, \'invité\')} ${p.invitesConfirmes > 1 ? \'confirmés\' : \'confirmé\'}` : p.invitesAnnonces ? `${pluriel(p.invitesAnnonces, \'invité\')} ${p.invitesAnnonces > 1 ? \'annoncés\' : \'annoncé\'}` : \'Effectif à préciser\'';
  assert.ok(REGLES.includes(invites)); assert.ok(VUE.includes(invites.replaceAll('p.', 'pj.')));
  assert.ok(REGLES.includes('ids.length ? `${nomsEspaces(ctx.lieux, ids).join(\', \')}${d.espaces?.retenus?.length ? \'\' : \' (envisagé)\'}` : \'Espace à choisir\''));
  assert.ok(VUE.includes('idsEsp.length ? `${nomsEspaces(lieux(), idsEsp).join(\', \')}${d.espaces?.retenus?.length ? \'\' : \' (envisagé)\'}` : \'Espace à choisir\''));
  /* Les règles ne sont pas modifiées : l'en-tête lit le dossier, il ne calcule rien de nouveau. */
  assert.doesNotMatch(REGLES, /esp-rec-faits|v7\.34\.0/);
});

test('à partir de 761 px : l\'en-tête prend la bande de la rubrique Demandes', () => {
  const b = blocDe('@media screen and (min-width: 761px) {');
  assert.match(b, new RegExp(`${ech(T)} \\{ padding: 14px clamp\\(18px, 2\\.6vw, 36px\\); border-radius: var\\(--e-r-grand\\); color: var\\(--e-surface\\); background: linear-gradient\\([^;]+\\), var\\(--couleur-texte\\) url\\(/assets/images/vraie/lanternes-1280\\.webp\\) center 42% / cover; \\}`));
  assert.match(b, new RegExp(`${ech(T)} \\.esp-rec-tete__titre \\{ color: inherit; font-size: clamp\\(27px, 2\\.2vw, 32px\\); line-height: 1\\.12; \\}`));
  assert.match(b, new RegExp(`${ech(T)} \\.esp-rec-tete__titre:focus-visible \\{ outline-color: #f3c97a; \\}`));
  assert.match(b, new RegExp(`${ech(T)} \\.esp-rec-tete__sous \\{ color: rgba\\(255, 253, 248, \\.86\\); \\}`));
});

test('à la tablette, les faits sur une ligne ; le point médian ferme un fait, il n\'ouvre jamais une ligne', () => {
  const b = blocDe('@media screen and (min-width: 761px) {');
  assert.match(b, /\.esp-rec-faits \{ display: flex; flex-wrap: wrap; margin: 6px 0 0; \}/);
  assert.match(b, /\.esp-rec-faits > div:not\(:last-child\)::after \{ content: "\\00a0·"; margin-right: 8px; \}/);
  assert.doesNotMatch(b, /::before/);
  /* Les intitulés restent dans la page pour les lecteurs d'écran : masqués, pas retirés. */
  assert.match(b, /\.esp-rec-faits dt \{ position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset\(50%\); white-space: nowrap; \}/);
});

test('à l\'ordinateur, un petit tableau à droite du titre', () => {
  const b = blocDe('@media screen and (min-width: 1280px) {');
  assert.match(b, new RegExp(`${ech(T)} \\{ display: grid; grid-template-columns: minmax\\(0, 1fr\\) minmax\\(0, 380px\\); align-items: center; column-gap: 28px; \\}`));
  assert.match(b, new RegExp(`${ech(T)} \\.esp-rec-faits \\{ display: grid; grid-template-columns: auto minmax\\(0, 1fr\\); gap: 2px 14px; align-items: baseline; grid-column: 2; grid-row: 1 / span 2; margin: 0; \\}`));
  assert.match(b, /\.esp-rec-faits > div:not\(:last-child\)::after \{ content: none; \}/);
  assert.match(b, /\.esp-rec-faits dt \{ position: static; width: auto; height: auto; margin: 0; overflow: visible; clip-path: none; white-space: normal; font-size: var\(--e-t-petit\);/);
});

test('au téléphone et à l\'impression, l\'en-tête reste celui d\'avant', () => {
  /* Hors des règles « à l'écran », le bloc ne fait qu'une chose : ne pas afficher les faits. */
  const hors = BLOC.replace(/@media screen[^{]*\{[\s\S]*?\n\}\n/g, '');
  assert.deepEqual([...hors.matchAll(/\n(\.[^{\n]+) \{ ([^}]*)\}/g)].map((m) => `${m[1]} { ${m[2].trim()} }`), ['.esp-rec-faits { display: none; }']);
  assert.doesNotMatch(BLOC, /@media \(max-width/);
});

test('l\'audit compare l\'en-tête à la carte du dossier, sans rien enregistrer', () => {
  assert.ok(AUDIT.includes('faux(\'Demandes, dossier : les invités et les espaces en tête, dans les mots de sa carte\', !!ds && ds.id === carteDossier.id && ds.faits[\'Invités\'] === carteDossier.faits[\'Invités\'] && ds.faits.Espaces === carteDossier.faits.Espaces && ds.visibles === (taille.w >= 761),'));
  assert.ok(AUDIT.includes('faux(\'Demandes, dossier : l\\\'en-tête en bande à partir de 761 px, les onglets à la suite\','));
  const i = AUDIT.indexOf('/* v7.34.0 : le dossier d\'une réception'), bloc = AUDIT.slice(i, AUDIT.indexOf('/* ===== B. La visite guidée ===== */', i));
  assert.doesNotMatch(bloc, /\.check\(|\.fill\(|\.type\(|data-rec-creer/);
  assert.match(bloc, /await page\.locator\('\[data-rec-dossier\] \[data-rec-retour\]'\)\.click\(\);/);
});

test('le site public ne reçoit rien', () => {
  assert.doesNotMatch(lire('assets/css/site-public.css'), /esp-rec-faits|esp-rec-tete--dossier/);
});
