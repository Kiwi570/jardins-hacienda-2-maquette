/* v7.36.0 · « Clair et net » : la nouvelle allure de l'espace. Ces contrôles lisent la feuille de style et le module de
   la liste des clients : le bloc n'habille que l'espace (le site public n'en reçoit rien), il n'emploie pas `!important`,
   ses couleurs sont lisibles (4,5 pour 1 au moins), il n'y a pas de violet, les photos des vignettes existent, les
   documents imprimés gardent l'identité de la maison. L'apparence elle-même est vérifiée à l'écran par l'audit. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), PUBLIC = lire('assets/css/site-public.css'), V = lire('assets/js/espace-vue-clients.js');
/* Le bloc : ce qui suit son commentaire d'en-tête, jusqu'à la fin de la feuille. */
/* v7.37.0 : le bloc s'arrête où commence celui de la version suivante (« plus vivant »), écrit de la même façon et contrôlé par `vivant-v7370.test.mjs`. */
const debut = CSS.indexOf('v7.36.0 · « Clair et net »'); const suite = CSS.indexOf('/* =====================================================================================================================\n   v7.37.0 · '); const BLOC = CSS.slice(CSS.indexOf('*/', debut) + 2, suite);
const P = 'html[data-page="espace"]:not(#_)';
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const valeur = (nom) => (BLOC.match(new RegExp(`${nom}:\\s*([^;]+);`)) || [])[1];

test('le bloc existe et il n\'habille que l\'espace', () => {
  assert.ok(debut > 0); assert.ok(suite > debut);
  const sans = BLOC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]+\{/g, '');
  /* Une liste de sélecteurs se coupe aux virgules du premier niveau, pas à celles d'un `:is(…)`. */
  const couper = (liste) => { const out = []; let d = 0, c = ''; for (const ch of liste) { if (ch === '(') d += 1; if (ch === ')') d -= 1; if (ch === ',' && d === 0) { out.push(c); c = ''; } else c += ch; } out.push(c); return out.map((x) => x.trim()).filter(Boolean); };
  const selecteurs = [...sans.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => couper(m[1]));
  assert.ok(selecteurs.length > 130, `${selecteurs.length} sélecteurs`);
  assert.deepEqual(selecteurs.filter((s) => !s.startsWith(P)), [], 'chaque sélecteur commence par le préfixe de l\'espace');
  assert.doesNotMatch(BLOC.replace(/\/\*[\s\S]*?\*\//g, ''), /!important/);
  /* La feuille du site public est fabriquée sans les règles de l'espace : elle ne reçoit rien de ce bloc. */
  assert.ok(!PUBLIC.includes(':not(#_)')); assert.ok(!PUBLIC.includes('v7.36.0')); assert.ok(!PUBLIC.includes('--e-c-jour'));
});

test('les valeurs sont redéfinies sur l\'espace seulement : fond gris très clair, cartes blanches, titres en Manrope', () => {
  assert.match(BLOC, new RegExp(`${P.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\.espace \\{\\s*--fond: #f4f2ee; --couleur-fond: #f4f2ee;`));
  assert.equal(valeur('--e-surface'), '#ffffff'); assert.equal(valeur('--police-titres'), '\'Manrope\', \'Manrope Fallback\', system-ui, sans-serif');
  assert.deepEqual(['champ', 'carte', 'grand', 'icone'].map((r) => valeur(`--e-r-${r}`)), ['12px', '20px', '28px', '9px']);
  /* Les valeurs du site (dans `:root`) ne bougent pas : crème, Fraunces, le rouge de la maison. */
  const avant = CSS.slice(0, debut);
  assert.match(avant, /--creme: #f6f1e7;/); assert.match(avant, /--police-titres: 'Fraunces', 'Fraunces Fallback', Georgia, serif;/); assert.match(avant, /--rouge: #b8322c;/);
});

test('une couleur par rubrique, lisible en texte et en bouton ; pas de violet', () => {
  const rubriques = ['jour', 'demandes', 'resas', 'carte', 'clients', 'site'], c = Object.fromEntries(rubriques.map((r) => [r, valeur(`--e-c-${r}`)]));
  for (const r of rubriques) { assert.match(c[r], /^#[0-9a-f]{6}$/); assert.ok(contraste(c[r], '#ffffff') >= 4.5, `${r} sur blanc`); assert.ok(contraste(c[r], '#f4f2ee') >= 4.5, `${r} sur le fond`); assert.match(BLOC, new RegExp(`\\.esp-vue\\[data-vue="${r}"\\], \\.esp-nav__lien\\[data-esp-vue="${r}"\\]\\) \\{ --r: var\\(--e-c-${r}\\); --g: var\\(--e-g-${r}\\);`)); }
  assert.equal(new Set(Object.values(c)).size, 6);
  /* Le bouton principal : à l'encre sur Aujourd'hui et dans les fenêtres, à la couleur de la rubrique ailleurs. */
  assert.match(BLOC, /--e-bouton: var\(--couleur-texte\);/); assert.match(BLOC, /\.esp-vue:not\(\[data-vue="jour"\]\) \{ --e-bouton: var\(--r\);/);
  /* Aucune couleur du bloc n'est un violet (teinte entre 250° et 330°, dès qu'elle est un peu saturée). */
  const teinte = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < .12) return null; const t = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (t * 60 + 360) % 360; };
  const violets = [...new Set(BLOC.match(/#[0-9a-f]{6}\b/gi))].filter((h) => { const t = teinte(h.toLowerCase()); return t !== null && t > 250 && t < 330; });
  assert.deepEqual(violets, []);
});

test('les pastilles, les initiales et la barre du téléphone restent lisibles', () => {
  for (const [nom, fond, texte] of [['ce soir', '#fff0cc', '#7d5000'], ['à venir', '#e3f0ff', '#0a56bd'], ['une demande', '#ffe6eb', '#b91a41']]) { assert.ok(BLOC.includes(`background: ${fond}; color: ${texte};`), nom); assert.ok(contraste(fond, texte) >= 4.5, nom); }
  /* Les initiales : du blanc sur un dégradé dont les deux bouts, et la couleur de secours, tiennent 4,5 pour 1. */
  const initiales = [...BLOC.matchAll(/\.esp-initiales(?:--\d)? \{ background: (#[0-9a-f]{6}) linear-gradient\(160deg, (#[0-9a-f]{6}), (#[0-9a-f]{6})\);/g)];
  assert.equal(initiales.length, 3); for (const m of initiales) for (const h of m.slice(1)) assert.ok(contraste(h, '#ffffff') >= 4.5, h);
  /* L'onglet actif de la barre du bas : la couleur de la rubrique, foncée, sur sa teinte claire. */
  assert.match(BLOC, /@media \(max-width: 999px\) \{[\s\S]*?\.esp-nav__lien\[aria-current\] \{ background: var\(--r-c, var\(--e-gris\)\); color: color-mix\(in oklab, var\(--r, var\(--couleur-texte\)\) 82%, #000\); \}/);
});

test('v7.37.0 : plus de vignette photo dans les bandes (choix de Paul du 10 décembre : la couleur fait le travail)', () => {
  assert.ok(!BLOC.includes('--e-photo')); assert.doesNotMatch(BLOC, /url\(\/assets\/images\//); assert.doesNotMatch(BLOC, /min-height: 820px/);
  /* Plus aucune règle du bloc n'élargit la marge droite d'une bande : la carte garde toute sa largeur, à toutes les tailles d'écran. */
  assert.doesNotMatch(BLOC, /padding-right: (calc|2\d\dpx)/);
});

test('les documents remis ou imprimés, l\'ardoise et les aperçus du site gardent l\'identité de la maison', () => {
  assert.match(BLOC, /:is\(\.esp-doc, \.esp-feuille, \.esp-billet, \.esp-com-feuille, \.esp-ardoise, \[class\*="annonce-site"\], \[class\*="offres-site"\]\) \{ --police-titres: 'Fraunces', 'Fraunces Fallback', Georgia, serif; --rouge: #b8322c; --or: #e9a23b; --or-fonce: #9a5a12; \}/);
  assert.match(BLOC, /:not\(:is\(\.esp-doc, \.esp-feuille, \.esp-billet, \.esp-com-feuille, \.esp-ardoise\) \*\) \{ font-weight: 800;/);
  assert.match(BLOC, /@media print \{[^@]*box-shadow: none;/);
});

test('la liste des clients écrit la suite fait par fait, sans rien changer aux mots', () => {
  assert.match(V, /const fait = \(genre, texte\) => `<span class="esp-fait esp-fait--\$\{genre\}">\$\{texte\}<\/span>`;/);
  for (const g of ['fait(\'alerte\', `Attendu ', 'fait(c.prochaine.date === A.iso ? \'jour\' : \'venir\', `Prochaine venue ', 'fait(\'passe\', `Dernière venue ', 'fait(\'demande\', pluriel(c.demandes.length, \'demande\'))']) assert.ok(V.includes(g), g);
  assert.ok(V.includes('|| \'Pas de réservation dans l\\\'agenda\'}</span>'));
  /* Plus de point médian entre les faits : une pastille ne peut pas commencer une ligne par un point. */
  assert.ok(!V.includes('.filter(Boolean).join(\' · \') || \'Pas de réservation'));
  for (const g of ['jour', 'venir', 'demande', 'alerte']) assert.ok(BLOC.includes(`.esp-fait--${g}`), g);
});
