/* v7.24.0 · Le nouvel habillage de l'espace (demande de Paul du 5 décembre 2026). Ces contrôles lisent les fichiers et la
   règle des arrivées ; la mise en page (barre latérale, bandeau, priorités en tête, téléphone) est vérifiée à l'écran
   (voir `livraison-v7.24.0.md`) et par les parcours d'audit. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arriveesParDemiHeure } from '../../assets/js/espace-accueil.js';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), VUE = lire('assets/js/espace-vue-accueil.js'), PAGE = lire('espace.html'), ESPACE = lire('assets/js/espace.js'), AUDIT = lire('_audit/parcours-espace.mjs');
/* Le bloc de la v7.24.0 (et de son correctif v7.24.1), jusqu'au bloc de la version suivante. */
const DEBUT = CSS.indexOf('v7.24.0 · Le nouvel habillage de l\'espace'), SUITE = CSS.indexOf('v7.25.0 · La rubrique Demandes dans le nouvel habillage'), BLOC = CSS.slice(DEBUT, SUITE > DEBUT ? SUITE : undefined);

test('les arrivées par demi-heure : les couverts des réservations tenues, creux compris, sans rien inventer', () => {
  const l = arriveesParDemiHeure([{ heure: '19:00', couverts: 2 }, { heure: '20:00', couverts: 4 }, { heure: '20:15', couverts: 6 }, { heure: '20:30', couverts: '6' }]);
  assert.deepEqual(l, [{ heure: '19:00', couverts: 2, groupes: 1 }, { heure: '19:30', couverts: 0, groupes: 0 }, { heure: '20:00', couverts: 10, groupes: 2 }, { heure: '20:30', couverts: 6, groupes: 1 }]);
  /* Le total du dessin est le total des couverts attendus. */
  assert.equal(l.reduce((s, x) => s + x.couverts, 0), 18);
  assert.deepEqual(arriveesParDemiHeure([]), []); assert.deepEqual(arriveesParDemiHeure(null), []);
  /* Une heure illisible est écartée ; douze tranches au plus. */
  assert.deepEqual(arriveesParDemiHeure([{ heure: 'vers 20 h', couverts: 3 }]), []);
  assert.equal(arriveesParDemiHeure([{ heure: '08:00', couverts: 1 }, { heure: '23:30', couverts: 1 }]).length, 12);
});

test('le bandeau d\'Aujourd\'hui : la date, le salut, une phrase, les chiffres du jour sous deux formes qui disent les mêmes nombres', () => {
  assert.match(VUE, /const bandeau = \(raccourcis\) => `<header class="esp-hero esp-bonjour\$\{metier && !raccourcis \? ' esp-hero--coin' : ''\}" data-hero>/);
  assert.match(VUE, /<p class="esp-hero__date">\$\{e\(maj\(fmt\(A\.iso\)\)\)\}<\/p>/);
  /* Les chiffres viennent du service et des demandes : les mêmes nombres que le reste de l'écran. Sans service, il reste les demandes. */
  assert.match(VUE, /const chiffres = \[\.\.\.\(p \? \[\[p\.confirmees \+ p\.accueillies, [^\]]*\], \[p\.couvertsAttendus, [^\]]*\]\] : \[\]\),\s*\.\.\.\(p \|\| nbDem \? \[\[nbDem, `\$\{nbDem > 1 \? 'demandes' : 'demande'\} à traiter, toutes activités confondues`, true, 'demandes'\]\] : \[\]\)\];/);
  /* Une seule liste alimente les trois tuiles et la phrase : elles ne peuvent pas diverger. */
  assert.match(VUE, /<ul class="esp-hero__chiffres" data-hero-chiffres>\$\{chiffres\.map\(\(c\) => tuile\(\.\.\.c\)\)\.join\(''\)\}<\/ul>\s*<p class="esp-hero__resume" data-hero-resume>\$\{chiffres\.map\(/);
  assert.match(BLOC, /\.esp-hero__resume \{ display: none;/);
  const serre = BLOC.slice(BLOC.indexOf('@media (max-width: 1279px) {'));
  assert.match(serre.slice(0, serre.indexOf('\n}\n')), /\.esp-hero__chiffres \{ display: none; \}\s*\.esp-hero__resume \{ display: block; \}/);
  /* La phrase compte les priorités de la vue, ou dit qu'il n'y en a pas. */
  assert.match(VUE, /const nbPrio = prioritesVues\(a, vue\)\.length;/); assert.match(VUE, /: 'Rien ne presse\.'\}`;/);
  /* « Voir comme » n'est plus dans la ligne du titre ; connecté, il n'existe pas (comme avant). */
  assert.match(VUE, /if \(o\) o\.innerHTML = ''; \}/); assert.match(VUE, /const metier = connecte\(\) \? '' : \(`<div class="esp-metier esp-metier--ordi" role="group" aria-labelledby="t-metier">/);
  /* La photo du bandeau est une vraie photo de la maison, servie par le site. */
  assert.match(BLOC, /url\(\/assets\/images\/vraie\/salle-baies-1280\.webp\)/); assert.match(BLOC, /url\(\/assets\/images\/vraie\/salle-baies-640\.webp\)/);
  for (const f of ['salle-baies-1280.webp', 'salle-baies-640.webp']) assert.ok(readFileSync(new URL(`../../assets/images/vraie/${f}`, import.meta.url)).length > 10000, f);
  /* Sur la photo, chaque bouton porte son fond sombre : le texte clair ne dépend pas du coin de l'image. */
  for (const sel of ['.esp-hero .esp-acc__raccourcis .esp-bouton', '.esp-hero .esp-metier__choix', '.esp-hero .esp-metier-tel > summary', '.esp-hero__chiffres li'])
    assert.match(BLOC, new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{[^}]*background: rgba\\(28, 23, 18, \\.(5|6)\\d?\\)`), sel);
});

test('l\'audit attend le changement de page à la sortie de l\'aperçu (course mesurée, identique en v7.23.0)', () => {
  assert.match(AUDIT, /await ap\.locator\('\[data-apercu-quitter\]'\)\.click\(\); await ap\.waitForURL\(\(u\) => !\/apercu=1\/\.test\(String\(u\)\), \{ timeout: 8000, waitUntil: 'load' \}\);/);
});

test('le site public ne reçoit rien du nouvel habillage', () => {
  const PUB = lire('assets/css/site-public.css');
  assert.doesNotMatch(PUB, /--e-barre-l|--e-r-grand|espace__cadre \{ width: auto|esp-hero|esp-arrivees/);
});

test('le titre de la rubrique reste dans la page, masqué à l\'œil sur Aujourd\'hui, et revient en repère sur un écran secondaire', () => {
  assert.match(ESPACE, /const t = \$\('\.esp-vue\[data-vue="jour"\] > \.esp-vue__tete', root\); if \(t\) t\.classList\.toggle\('visuellement-cache', !t\.parentElement\.classList\.contains\('est-sous-ecran'\)\);/);
  /* v7.37.0 : devant le nom, l'icône de la rubrique (muette). */
  assert.match(PAGE, /<div class="esp-vue__tete"><h2 class="esp-vue__titre" id="vue-jour" tabindex="-1"><span class="esp-vue__ico" aria-hidden="true"><svg[\s\S]*?<\/svg><\/span>Aujourd(?:'|&#39;|&#x27;)hui<\/h2>/);
  /* Pas de masquage par la feuille de style : la classe du socle fait foi (l'audit la connaît). */
  assert.doesNotMatch(BLOC, /\.esp-vue\[data-vue="jour"\] > \.esp-vue__tete \{/);
});

test('à l\'ordinateur : la barre latérale sombre, le contenu sur la largeur, les priorités en tête', () => {
  assert.match(PAGE, /<nav class="esp-nav" aria-label="Rubriques de l(?:'|&#39;|&#x27;)espace">\s*<p class="esp-nav__marque" aria-hidden="true">Votre <em>espace<\/em><span>Les Jardins de l(?:'|&#39;|&#x27;)Hacienda<\/span><\/p>/);
  const ordi = BLOC.slice(BLOC.indexOf('@media screen and (min-width: 1000px) {'), BLOC.indexOf('/* Les demandes en attente sont une carte à part entière'));
  assert.match(ordi, /\.espace\.est-connecte \.esp-nav \{ position: fixed; inset: 0 auto 0 0;[^}]*width: var\(--e-barre-l\);[^}]*background: var\(--couleur-texte\); color: var\(--couleur-fond\); overflow-y: auto; \}/);
  assert.match(ordi, /\[data-page="espace"\] \.espace\.est-connecte > \.espace__cadre \{ width: auto; max-width: none; margin: 0; padding-left: calc\(var\(--e-barre-l\) \+ clamp\(20px, 2.4vw, 48px\)\);/);
  /* Les priorités sur toute la largeur quand la vue les met en tête ; en colonne à côté du temps fort sinon. Aucune règle `order` : l'écran suit l'ordre écrit. */
  assert.match(ordi, /\.esp-acc > \.esp-acc__priorites, \.esp-acc > \.esp-acc__priorites\.esp-carte \{ flex: 1 1 360px;/);
  assert.match(ordi, /\.esp-acc > \.esp-acc__priorites:first-child \{ flex-basis: 100%; \}/);
  assert.match(ordi, /\.esp-acc > \.esp-acc__service \{ flex: 2 1 560px; \}/);
  assert.doesNotMatch(ordi, /\.esp-acc > [^{]*\{[^}]*\border: -?\d/);
  /* Le message du bas se centre sur le contenu ; l'audit vérifie qu'il ne croise pas la barre (au téléphone comme à l'ordinateur). */
  assert.match(ordi, /\.espace\.est-connecte \.esp-toast \{ left: calc\(50% \+ var\(--e-barre-l\) \/ 2\); \}/);
  assert.match(AUDIT, /surNav: fixe && t\.bottom > n\.top \+ 1 && t\.top < n\.bottom - 1 && t\.right > n\.left \+ 1 && t\.left < n\.right - 1/);
  /* Écran peu haut : l'action d'une priorité suit son texte, pour rester sur le premier écran (contrôlé par l'audit à 1366 × 768). */
  assert.match(BLOC, /@media screen and \(min-width: 1000px\) and \(max-height: 800px\) \{[^@]*\.esp-acc__priorites \.esp-conseil__actions \{ margin-top: 0; \}/);
  assert.match(AUDIT, /l'action de la première priorité finit à \$\{Math\.round\(h\.bouton\)\} px : elle n'est pas dans le premier écran \(\$\{h\.ecran\} px\)`, lieu\); \} \}/);
  /* Hors connexion (écran d'entrée), rien de tout cela ne s'applique : chaque règle d'habillage exige `.est-connecte`. */
  for (const m of ordi.matchAll(/^\s*([^{}\n]*\.esp-(?:nav|tete|outils|quoi|menu)[^{}\n]*)\{/gm)) if (!/esp-nav__marque/.test(m[1])) assert.match(m[1], /\.espace\.est-connecte/, m[1]);
  /* Chaque vue garde son ordre (« ce choix change l'ordre, les raccourcis et le détail ») : à l'ordinateur la Direction lit ses priorités d'abord,
     comme l'Accueil ; la Salle et la Cuisine gardent le temps fort d'abord. Sur un écran étroit, l'ordre d'avant. */
  assert.match(VUE, /const ORDRE = \{ direction: \['service', 'priorites', 'fil', 'taches', 'commerce', 'site'\], accueil: \['priorites', 'service', 'commerce', 'fil', 'taches', 'site'\], salle: \['service', 'priorites', 'fil', 'taches'\], cuisine: \['service', 'priorites', 'commerce', 'fil', 'taches'\] \};/);
  assert.match(VUE, /const ORDRE_LARGE = \{ \.\.\.ORDRE, direction: \['priorites', 'service', 'fil', 'taches', 'commerce', 'site'\] \};/);
  assert.match(VUE, /const blocs = \(etroit\(\) \? ORDRE : ORDRE_LARGE\)\[vue\]\.map\(/);
  /* Les blocs sont écrits dans cet ordre : la touche Tab suit l'écran. Les demandes en attente se rangent après le temps fort quand il suit les priorités. */
  assert.match(VUE, /return \[\.\.\.corps\.slice\(0, iP\), prio, \.\.\.\(blocs\[iP \+ 1\]\?\.\[0\] === 'service' \? \[suite\[0\], att, \.\.\.suite\.slice\(1\)\] : \[att, \.\.\.suite\]\)\]; \};/);
  assert.match(VUE, /corps\[0\], raccourcis, \.\.\.corps\.slice\(1\)\] : ordi\(\)\)\.join\(''\)/);
  /* Sur la photo et sur la barre sombre, l'anneau de focus est clair ; à l'impression, le bandeau redevient sombre sur blanc. */
  assert.match(BLOC, /\.esp-hero\.esp-bonjour :focus-visible, \.esp-hero\.esp-bonjour summary:focus-visible \{ outline-color: #f3c97a; \}/);
  assert.match(BLOC, /\.espace\.est-connecte \.esp-nav :focus-visible \{ outline: 3px solid #f3c97a; outline-offset: 2px; \}/);
  assert.match(BLOC, /@media print \{\s*\.esp-hero \{ background: none; color: var\(--couleur-texte\);/);
  /* Le seuil « écran étroit » de la vue suit : en dessous de 1000 px, la première priorité est rappelée en tête. */
  assert.match(VUE, /matchMedia\('\(max-width: 999px\)'\)\.matches/);
});

test('les demandes en attente sont un bloc voisin des priorités, et le temps fort dessine ses arrivées', () => {
  assert.match(VUE, /`<section class="esp-carte esp-acc__attente" aria-labelledby="t-attente" data-acc-attente><h4 id="t-attente">/);
  assert.match(VUE, /<p class="esp-calme__texte">\$\{vide\[1\]\}<\/p><\/div>`\}<\/section>\$\{demandes\}`;/);
  assert.match(VUE, /<div class="esp-arrivees" data-arrivees><p class="esp-arrivees__titre">Arrivées par demi-heure <span class="visuellement-cache">/);
  /* Le dessin est masqué à la lecture d'écran ; la phrase cachée à l'œil dit les mêmes nombres. */
  assert.match(VUE, /<ol class="esp-arrivees__barres" aria-hidden="true">/);
  /* Dans la colonne étroite, une demande et une réservation à confirmer s'empilent ; entre 761 et 999 px le bloc prend la largeur. */
  assert.match(BLOC, /\.esp-acc > \.esp-acc__attente \.esp-resa \{ grid-template-columns: 62px minmax\(0, 1fr\);/);
  assert.match(BLOC, /@media \(min-width: 761px\) and \(max-width: 999px\) \{ \.esp-acc > \.esp-acc__attente \{ grid-column: 1 \/ -1; \} \}/);
});

test('sous 1280 px le bandeau se resserre ; au téléphone, « Voir comme » se loge dans le coin et la phrase laisse le premier écran', () => {
  const serre = BLOC.slice(BLOC.indexOf('@media (max-width: 1279px) {')); const b = serre.slice(0, serre.indexOf('\n}\n'));
  assert.match(b, /\.esp-hero \.esp-metier--ordi \{ display: none; \}\s*\.esp-hero \.esp-metier-tel \{ display: block; \}/);
  assert.match(BLOC, /\.esp-hero \.esp-metier-tel \{ display: none; \}/);
  /* Le panneau du menu replié reste dans l'écran et se lit sur fond clair (défaut vu à l'écran pendant la v7.24.0). */
  assert.match(BLOC, /\.esp-hero \.esp-metier-tel__panneau \{ right: auto; left: 0; \}/);
  assert.match(BLOC, /\.esp-hero \.esp-metier-tel__panneau \.esp-metier__bouton \{ color: var\(--couleur-texte\); \}/);
  assert.match(BLOC, /@media \(max-width: 999px\) \{\s*\.esp-hero--coin \.esp-hero__bas \{ position: absolute;[^}]*\}\s*\.esp-hero--coin \.esp-metier-tel__panneau \{ right: 0; left: auto; \}/);
  const tel = BLOC.slice(BLOC.lastIndexOf('@media (max-width: 760px) {'));
  assert.match(tel, /\.esp-hero__phrase \{ display: none; \}/);
  /* L'audit garde les seuils du téléphone : premier bloc à 420 px au plus, service dans le premier écran. */
  assert.match(AUDIT, /if \(h\.haut > 420\) R\.echec/); assert.match(AUDIT, /if \(h\.service > h\.ecran - 150\) R\.echec/);
});
