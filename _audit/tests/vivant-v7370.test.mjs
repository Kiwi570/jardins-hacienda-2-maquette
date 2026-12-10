/* v7.37.0 · « Clair et net », plus vivant : plus de couleur, moins de gris, du mouvement. Ces contrôles lisent la feuille de
   style, le gabarit et les modules d'Aujourd'hui : le bloc n'habille que l'espace, il n'ajoute aucune animation nommée (la
   feuille du site public reste identique), tout mouvement est réservé à qui n'a pas demandé moins d'animations, chaque
   priorité porte la rubrique où elle mène. L'apparence elle-même est vérifiée à l'écran par l'audit. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initiales } from '../../assets/js/espace-clients.js';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), PUBLIC = lire('assets/css/site-public.css'), GABARIT = lire('source/pages/espace.mjs'), PAGE = lire('espace.html');
const REGLES = lire('assets/js/espace-accueil.js'), VUE = lire('assets/js/espace-vue-accueil.js');
/* v7.38.0 : le bloc s'arrête où commence celui de la version suivante (« l'espace réorganisé »), contrôlé par `organise-v7380.test.mjs`. La lueur et les teintes des bandes décrites ici restent écrites, mais le bloc suivant passe devant : plus de lueur, bandes en couleur pleine. */
const debut = CSS.indexOf('v7.37.0 · « Clair et net », plus vivant'); const suite = CSS.indexOf('/* =====================================================================================================================\n   v7.38.0 · '); const BLOC = CSS.slice(CSS.indexOf('*/', debut) + 2, suite);
const P = 'html[data-page="espace"]:not(#_)';
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };

test('le bloc existe, après celui de la v7.36.0, et il n\'habille que l\'espace', () => {
  assert.ok(debut > CSS.indexOf('v7.36.0 · « Clair et net »')); assert.ok(suite > debut, 'le bloc v7.38.0 suit celui-ci');
  const sans = BLOC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@starting-style \{[^{}]*\}/g, '').replace(/@media[^{]+\{/g, '');
  const couper = (liste) => { const out = []; let d = 0, c = ''; for (const ch of liste) { if (ch === '(') d += 1; if (ch === ')') d -= 1; if (ch === ',' && d === 0) { out.push(c); c = ''; } else c += ch; } out.push(c); return out.map((x) => x.trim()).filter(Boolean); };
  const selecteurs = [...sans.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => couper(m[1]));
  assert.ok(selecteurs.length > 60, `${selecteurs.length} sélecteurs`);
  assert.deepEqual(selecteurs.filter((s) => !s.startsWith(P)), [], 'chaque sélecteur commence par le préfixe de l\'espace');
  assert.doesNotMatch(BLOC.replace(/\/\*[\s\S]*?\*\//g, ''), /!important/);
  /* Aucune animation nommée nouvelle : la feuille du site public garde les `@keyframes`, elle doit rester identique. */
  assert.doesNotMatch(BLOC, /@keyframes/); assert.ok(!PUBLIC.includes(':not(#_)')); assert.ok(!PUBLIC.includes('esp-vue__ico')); assert.ok(!PUBLIC.includes('v7.37.0'));
});

test('la couleur : une lueur par rubrique, des bandes teintées, l\'icône dans le titre', () => {
  for (const r of ['jour', 'demandes', 'resas', 'carte', 'clients', 'site']) assert.ok(BLOC.includes(`${P} .espace:has(.esp-vue[data-vue="${r}"]:not([hidden])) { --e-lueur: `), r);
  assert.match(BLOC, /\.espace\.est-connecte \{ background-image: radial-gradient\([^;]*var\(--e-lueur, transparent\)/);
  assert.match(BLOC, /:is\(\.esp-bande, \.esp-hero\) \{ background: linear-gradient\(115deg, color-mix\(in oklab, var\(--r-c\) 72%, #fff\) 0%, var\(--e-surface\) 58%\);/);
  /* Le titre de chaque rubrique porte son icône, muette pour les lecteurs d'écran ; pas sur Aujourd'hui (titre masqué) ni sur un écran secondaire. */
  assert.match(GABARIT, /VUES\.map\(\(\[id, nom, , ico\], i\) => html`<section class="esp-vue"/);
  assert.equal((PAGE.match(/<span class="esp-vue__ico" aria-hidden="true"><svg/g) || []).length, 6);
  assert.ok(BLOC.includes(`${P} .esp-vue__ico { display: none; }`));
  assert.ok(BLOC.includes(`${P} .esp-vue:not([data-vue="jour"]):not(.est-sous-ecran) > .esp-vue__tete .esp-vue__ico { display: grid;`));
});

test('Aujourd\'hui : des tuiles colorées selon ce qu\'elles comptent, des raccourcis à la teinte de leur destination', () => {
  assert.ok(VUE.includes('const tuile = (n, mot, alerte = false, teinte = \'\') => `<li${alerte && n ? \' class="est-alerte"\' : \'\'}${teinte ? ` data-teinte="${teinte}"` : \'\'}><b>${n}</b> <span>${mot}</span></li>`;'));
  for (const t of ['false, \'resas\']', 'false, \'couverts\']', 'true, \'demandes\']']) assert.ok(VUE.includes(t), t);
  for (const [teinte, fond, texte] of [['resas', '#e3f0ff', '#0a56bd'], ['couverts', '#e2f6e9', '#0d6b31']]) { assert.ok(BLOC.includes(`li[data-teinte="${teinte}"] { background: ${fond}; }`)); assert.ok(BLOC.includes(`li[data-teinte="${teinte}"] b { color: ${texte}; }`)); assert.ok(contraste(fond, texte) >= 4.5, teinte); }
  /* La tuile des demandes n'est rose que s'il y en a à traiter. */
  assert.ok(BLOC.includes('li[data-teinte="demandes"].est-alerte { background: #ffe6eb; }')); assert.ok(contraste('#ffe6eb', '#b91a41') >= 4.5);
  for (const [sel, fond, texte] of [[':is([data-bilan-ouvrir], [data-briefing], [data-aller-service])', '#e3f0ff', '#0a56bd'], [':is([data-aller="demandes"], [data-com-ouvrir])', '#ffe6eb', '#b91a41'], ['[data-aller="carte"]', '#ffeadb', '#a83a04']]) { assert.ok(BLOC.includes(`.esp-acc__raccourcis .esp-bouton${sel} { background: ${fond}; color: ${texte};`), sel); assert.ok(contraste(fond, texte) >= 4.5, sel); }
});

test('chaque priorité porte la rubrique où elle mène : sa couleur, son icône', () => {
  assert.match(REGLES, /const rubrique = \(c\) => \(\/\^\(placer\|installer\|retard\|table\|remettre\|venue\)-\/\.test\(c\.id\) \|\| c\.genre === 'attente' \|\| c\.genre === 'complet' \? 'resas' : c\.genre === 'evenement' \? 'carte' : c\.genre === 'annonce' \? 'site'/);
  assert.ok(REGLES.includes('concerne: concerne(c), rubrique: rubrique(c), directe:'));
  assert.ok(VUE.includes('data-prio-genre="${e(c.genre)}" data-prio-rubrique="${e(c.rubrique || \'\')}">'));
  /* L'icône est celle de la barre de navigation, reprise telle quelle ; elle est muette, et absente si la priorité ne mène à aucune rubrique. */
  assert.ok(VUE.includes('const icoRubrique = (v) => (v ? `<i class="esp-conseil__ico" aria-hidden="true">${document.querySelector(`.esp-nav__lien[data-esp-vue="${v}"] .esp-ico`)?.innerHTML || \'\'}</i>` : \'\');'));
  for (const r of ['resas', 'demandes', 'carte', 'clients', 'site']) assert.ok(BLOC.includes(`${P} .esp-conseil[data-prio-rubrique="${r}"] { --pc: var(--e-c-${r}); --pg: var(--e-g-${r}); }`), r);
  /* Sans rubrique, la carte reste à l'encre. */
  assert.ok(BLOC.includes(`${P} .esp-conseil { --pc: var(--couleur-texte);`));
  assert.ok(BLOC.includes(`${P} .espace .esp-conseil .esp-bouton--ok { background: var(--pc);`));
});

test('moins de gris : le choix actif à la couleur de la rubrique, les boutons secondaires teintés, cinq couleurs d\'initiales', () => {
  assert.ok(BLOC.includes(`${P} .esp-filtre--tuile[aria-pressed="true"] { background: var(--r);`));
  /* Sous la souris, le choix actif garde sa couleur : le survol blanc ne vaut que pour une tuile non choisie (l'audit avait relevé un texte blanc sur blanc). */
  assert.ok(BLOC.includes(`${P} :is(.esp-filtre--tuile, .esp-bande--agenda .esp-jour):not([aria-pressed="true"]):hover { background: var(--e-surface);`));
  assert.ok(BLOC.includes(`${P} :is(.esp-filtre--tuile, .esp-bande--agenda .esp-jour)[aria-pressed="true"]:hover { background: color-mix(in oklab, var(--r) 88%, #000); }`));
  assert.ok(!BLOC.includes(':is(.esp-filtre--tuile, .esp-bande--agenda .esp-jour):hover { background')); assert.ok(BLOC.includes(`${P} .esp-bande--agenda .esp-jour[aria-pressed="true"] { background: var(--r);`));
  assert.ok(BLOC.includes(`${P} .esp-vue:not([data-vue="jour"]) .esp-bouton:not(.esp-bouton--ok):not(.esp-bouton--discret) { background: var(--r-c); color: color-mix(in oklab, var(--r) 78%, #000); }`));
  const quatre = BLOC.match(/\.esp-initiales--4 \{ background: (#[0-9a-f]{6}) linear-gradient\(160deg, (#[0-9a-f]{6}), (#[0-9a-f]{6})\);/), cinq = BLOC.match(/\.esp-initiales--5 \{ background: (#[0-9a-f]{6}) linear-gradient\(160deg, (#[0-9a-f]{6}), (#[0-9a-f]{6})\);/);
  for (const m of [quatre, cinq]) { assert.ok(m); for (const h of m.slice(1)) assert.ok(contraste(h, '#ffffff') >= 4.5, h); }
  const vues = new Set(); for (const n of ['Adrien D.', 'Adrien M.', 'Alice R.', 'Antoine P.', 'Camille R.', 'Claire D.', 'Famille Weber', 'Hugo S.', 'Aurélie et Marc', 'Rose L.', 'Océane L.', 'Julien M.']) { const t = initiales(n).teinte; assert.ok(t >= 1 && t <= 5); vues.add(t); }
  assert.ok(vues.size >= 4, `${vues.size} teintes sur douze noms`);
});

test('le mouvement : seulement pour qui n\'a pas demandé moins d\'animations, et sans jamais changer un texte', () => {
  const i = BLOC.indexOf('@media (prefers-reduced-motion: no-preference) {'); assert.ok(i > 0);
  const hors = BLOC.slice(0, i).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(hors, /\b(transition|animation|transform):/);
  const dedans = BLOC.slice(i);
  assert.ok(dedans.includes('.esp-bouton:active { transform: scale(.95); }'));
  /* Les survols ne jouent qu'avec une souris : au doigt, un survol reste « collé » (l'audit l'a relevé sur les initiales d'un client, au téléphone). */
  const j = BLOC.indexOf('@media (prefers-reduced-motion: no-preference) and (hover: hover) {'); assert.ok(j > i);
  for (const g of ['.esp-nav__lien:hover .esp-ico { transform: scale(1.14) rotate(-7deg); }', ':is(.esp-filtre--tuile, .esp-bande--agenda .esp-jour):hover { transform: translateY(-3px); }']) { assert.ok(BLOC.slice(j).includes(g), g); assert.ok(!BLOC.slice(0, j).includes(g), g); }
  /* Les initiales d'un client ne changent jamais de taille : 40 px, contrôlés par l'audit. */
  assert.doesNotMatch(BLOC, /\.esp-initiales[^{]*\{[^}]*transform/);
  /* L'entrée des blocs réutilise l'animation `esp-entre`, qui existait ; les chiffres « sautent » par une transition de départ. */
  assert.match(dedans, /> \.esp-vue__corps > :nth-child\(2\) \{ animation: esp-entre \.34s/); assert.match(CSS.slice(0, debut), /@keyframes esp-entre \{/);
  assert.match(dedans, /\.esp-filtre--tuile \.esp-filtre__n\) \{ transition: transform \.5s cubic-bezier\(\.34, 1\.7, \.64, 1\) \.12s; @starting-style \{ transform: scale\(\.55\); \} \}/);
  /* Aucun module ne fait « compter » un chiffre : le nombre écrit est toujours le vrai. */
  assert.ok(!VUE.includes('requestAnimationFrame'));
});
