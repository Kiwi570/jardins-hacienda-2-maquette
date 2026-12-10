/* v7.38.0 · L'espace réorganisé. Ces contrôles lisent la feuille de style et deux modules : le bloc n'habille que
   l'espace (le site public n'en reçoit rien), il n'emploie ni `!important` ni animation nommée, les têtes en couleur
   restent lisibles (4,5 pour 1 au moins), les listes sont groupées sans perdre leur filet d'état, la grille
   d'Aujourd'hui est posée, et le point médian d'une réservation ne peut plus commencer une ligne. La mise en page
   elle-même (rien d'écrit un mot par ligne, rien hors de sa carte) est vérifiée à l'écran. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), PUBLIC = lire('assets/css/site-public.css'), ESPACE = lire('assets/js/espace.js'), ACCUEIL = lire('assets/js/espace-vue-accueil.js');
/* v7.39.0 : le bloc s'arrête où commence celui de la version suivante (« les écrans secondaires »), contrôlé par `secondaires-v7390.test.mjs`. */
const debut = CSS.indexOf('v7.38.0 · L\'espace réorganisé'); const suite = CSS.indexOf('/* =====================================================================================================================\n   v7.39.0 · '); const BLOC = CSS.slice(CSS.indexOf('*/', debut) + 2, suite);
const P = 'html[data-page="espace"]:not(#_):not(#__)';
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };

test('le bloc existe, après celui de la v7.37.0, et il n\'habille que l\'espace', () => {
  assert.ok(debut > CSS.indexOf('v7.37.0 · « Clair et net », plus vivant')); assert.ok(suite > debut, 'le bloc v7.39.0 suit celui-ci');
  const sans = BLOC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]+\{/g, '');
  const couper = (liste) => { const out = []; let d = 0, c = ''; for (const ch of liste) { if (ch === '(') d += 1; if (ch === ')') d -= 1; if (ch === ',' && d === 0) { out.push(c); c = ''; } else c += ch; } out.push(c); return out.map((x) => x.trim()).filter(Boolean); };
  const selecteurs = [...sans.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => couper(m[1]));
  assert.ok(selecteurs.length > 90, `${selecteurs.length} sélecteurs`);
  assert.deepEqual(selecteurs.filter((s) => !s.startsWith(P)), [], 'chaque sélecteur commence par le préfixe de l\'espace, à deux identifiants');
  assert.ok(!BLOC.includes('!important')); assert.ok(!/@keyframes|@property/.test(BLOC), 'aucune règle en @ que la feuille du site public garderait');
  assert.ok(!PUBLIC.includes(':not(#__)'), 'la feuille du site public ne reçoit rien de ce bloc');
});

test('le fond est neutre, la lueur a disparu, les boutons sont à plat', () => {
  assert.match(BLOC, /\.espace \{ --fond: #f5f5f7; --couleur-fond: #f5f5f7;/);
  assert.ok(BLOC.includes(`${P} .espace.est-connecte { background-image: none; background-color: #f5f5f7; }`));
  assert.ok(BLOC.includes(`${P} .espace :is(.esp-bouton, .bouton), ${P} .espace :is(.esp-bouton, .bouton):hover { box-shadow: none; }`));
  assert.equal((BLOC.match(/--e-surface:/g) || []).length, 0, 'la surface n\'est pas redéfinie');
});

test('les têtes en couleur : blanc sur la couleur de chaque rubrique, encre sur le jaune du bonjour', () => {
  const tete = `${P} .esp-vue:not([data-vue="jour"]) :is(.esp-bande, .esp-service-tete, .esp-semaine--bilan, .esp-rec-tete)`;
  assert.ok(BLOC.includes(`${tete} { --t: color-mix(in oklab, var(--r) 72%, #1c1712);`), 'la tête prend la couleur de la rubrique (v7.39.0 : le dossier de réception aussi)');
  assert.ok(BLOC.indexOf('@media screen and (min-width: 761px)') > 0 && BLOC.indexOf('@media screen and (min-width: 761px)') < BLOC.indexOf(tete), 'à l\'écran, à partir de 761 px seulement : imprimé, un titre blanc ne se lirait pas');
  assert.ok(!/\.espace :is\(\.esp-carte, \.esp-conseil, \.esp-service\) \{ border: 0/.test(BLOC), 'le bord d\'un pixel des cartes reste (invisible) : le retirer décale chaque écran');
  assert.match(BLOC, /@media print \{[^}]*box-shadow: none; \} \}/);
  for (const r of ['demandes', 'resas', 'carte', 'clients', 'site']) { const m = CSS.match(new RegExp(`--e-c-${r}: (#[0-9a-f]{6})`)); assert.ok(m, r); assert.ok(contraste('#ffffff', m[1]) >= 4.5, `${r} : blanc sur ${m[1]} = ${contraste('#ffffff', m[1]).toFixed(2)}`); }
  /* le dégradé ne fait que foncer la couleur : son point le plus clair est la couleur elle-même */
  assert.match(BLOC, /linear-gradient\(135deg, var\(--r\) 0%, color-mix\(in oklab, var\(--r\) 76%, #1c1712\) 100%\)/);
  for (const jaune of ['#ffe28f', '#ffc02e']) { assert.ok(contraste('#1c1712', jaune) >= 7, `encre sur ${jaune}`); assert.ok(contraste('#9a1035', jaune) >= 4.5, `alerte sur ${jaune} : ${contraste('#9a1035', jaune).toFixed(2)}`); }
  assert.ok(BLOC.includes(`${P} .esp-vue[data-vue="jour"] .esp-hero .esp-hero__resume b.est-alerte { color: #9a1035; }`));
});

test('les listes sont groupées et gardent leur filet d\'état', () => {
  const lignes = ':is(.esp-plat, .esp-cli, .esp-resa, .esp-dem, .esp-ev, .esp-offre, .esp-frise__ligne, .esp-att)';
  assert.ok(BLOC.includes(`${P} .espace ${lignes} { background: var(--e-surface); border: 0; border-radius: 0; margin: 0; box-shadow: var(--e-etat), var(--e-sep); }`));
  assert.ok(BLOC.includes(`${P} .espace ${lignes} + ${lignes} { --e-sep: inset 0 1px 0 var(--e-filet-fin); }`));
  assert.ok(BLOC.includes('{ --e-etat: inset 4px 0 0 var(--or); }') && BLOC.includes('{ --e-etat: inset 4px 0 0 var(--rouge); }'), 'à confirmer en or, en retard en rouge');
});

test('Aujourd\'hui est posé sur une grille ; une réservation tient sur une ligne', () => {
  assert.ok(BLOC.includes(`${P} .esp-acc--trio { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 24px; align-items: start; }`));
  const large = BLOC.slice(BLOC.indexOf('@media (min-width: 1440px)'));
  assert.ok(large.includes(`${P} .esp-acc--trio:has(> .esp-acc__attente) > .esp-acc__attente { grid-column: 1 / span 8; grid-row: span 3; }`));
  assert.ok(BLOC.includes(`${P} .esp-service .esp-resa, ${P} .esp-acc__attente .esp-resa { grid-template-columns: 84px minmax(0, 1fr) auto auto;`));
  assert.ok(BLOC.includes(`${P} .espace :is(.esp-resa__heure, .esp-frise__heure) { white-space: nowrap; }`), 'une heure ne se coupe pas');
});

test('sur une tête en couleur, seuls le nom et le compte changent de couleur : une étiquette garde les siennes', () => {
  const liste = ':is(.esp-filtre__nom, .esp-filtre__n, .esp-filtre__n span, .esp-jour__nom, .esp-jour__n, .esp-jour > b)';
  assert.ok(BLOC.includes(`.esp-bande :is(.esp-filtre--tuile, .esp-jour):not([aria-pressed="true"]) ${liste} { color: #fff; opacity: 1; }`));
  assert.ok(BLOC.includes(`.esp-bande :is(.esp-filtre--tuile, .esp-jour)[aria-pressed="true"] ${liste} { color: var(--t-e); }`));
  assert.ok(!/\.esp-jour\)?(:not\(\[aria-pressed="true"\]\)|\[aria-pressed="true"\]) \* \{/.test(BLOC), 'aucune règle ne repeint tout le contenu d\'un jour (l\'étiquette « Option » a un fond blanc)');
  assert.ok(BLOC.includes('.esp-filtre--tuile.est-zero:not([aria-pressed="true"])::after { color: color-mix(in oklab, #fff 74%, var(--t)); }'), 'le « 0 » d\'une tuile vide reste lisible');
  assert.ok(BLOC.includes('.esp-acc__fil .esp-fil__item {') && !/\) \.esp-fil__item/.test(BLOC), 'la règle du fil de la journée ne touche que le bloc d\'Aujourd\'hui');
});

test('le point médian ne commence jamais une ligne', () => {
  assert.ok(!/<span>· /.test(ESPACE) && !/<span class="esp-resa__(demande|allergie)">· /.test(ESPACE), 'plus de point médian en tête d\'un élément de la réservation');
  assert.ok(ESPACE.includes('<i class="esp-resa__sep"> ·</i></span>'), 'le point s\'accroche à la fin de l\'élément précédent');
  assert.ok((ACCUEIL.match(/\.join\('&nbsp;· '\)/g) || []).length >= 3, 'dans le résumé du bonjour, « En ce moment » et « À savoir », une espace insécable le retient');
  assert.ok(lire('assets/js/espace-vue-service.js').includes(".join('&nbsp;· ')"), 'dans le titre « Les tables » aussi');
});
