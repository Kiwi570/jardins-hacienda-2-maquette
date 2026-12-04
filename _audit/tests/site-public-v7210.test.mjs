/* v7.21.0 · Le site public (audit du 26 novembre 2026, lot E). Ces contrôles lisent les fichiers ; le déroulé des deux
   scènes de l'accueil et la place du rappel sur Réceptions sont vérifiés à l'écran (voir `livraison-v7.21.0.md`) et
   par l'audit des pages. Deux recommandations de l'audit ne sont volontairement pas appliquées : elles sont notées ici
   pour qu'une version suivante ne les applique pas par mégarde. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), ACCUEIL = lire('index.html'), RECEPTIONS = lire('receptions.html'), TEXTES = JSON.parse(lire('donnees/textes/fr.json'));

test('accueil : « La carte de la semaine » garde ses cinq paliers, plus courts ; la valeur est écrite une fois', () => {
  const regles = [...CSS.matchAll(/html\.js:not\(\.calme\) \.dej-scene \{ height: calc\(var\(--dej-(?:carte|bloc)-h, \d+px\) \+ 5 \* var\(--dej-palier, 22svh\)\); \}/g)];
  assert.equal(regles.length, 2, 'les deux règles de hauteur de la scène lisent --dej-palier');
  assert.doesNotMatch(CSS, /5 \* 36svh/);
  /* Les seuils des paliers (dans le script) sont des parts de la course : ils suivent la nouvelle longueur sans changer. */
  assert.match(lire('assets/js/site.js'), /const SEUILS = \[0\.05, 0\.2, 0\.38, 0\.56, 0\.74\];/);
});

test('accueil : « Le Restaurant » reste à l\'écran pendant un écran de défilement au lieu de 1,8', () => {
  assert.match(ACCUEIL, /<section class="feu feu--resto" id="feu"[^>]*data-fx="plein-ecran"[^>]*style="--fx-longueur:200svh"/);
  /* Sur tablette et téléphone, la scène se déroule à plat : rien n'y change. */
  assert.match(CSS, /@media \(max-width: 999px\) \{\s*html\.js:not\(\.calme\):not\(\.secours\) #feu\.feu--resto \{ height: auto; \}/);
});

test('Réceptions : un rappel « Demander une réception » sous les espaces, vers le formulaire de la page', () => {
  const espaces = RECEPTIONS.slice(RECEPTIONS.indexOf('id="espaces"'), RECEPTIONS.indexOf('id="terrasse"'));
  const m = espaces.match(/<a class="lien-fleche domaine__demander" href="#demande" data-sans-transition>([^<]+)<\/a>/); assert.ok(m, 'le rappel est dans la section des espaces');
  assert.equal(m[1], TEXTES.receptions.action);
  assert.match(RECEPTIONS, /id="demande"/);
  /* Les appels qui existaient restent : l'ouverture et la terrasse. */
  assert.ok(RECEPTIONS.split('href="#demande"').length - 1 >= 3);
});

test('décisions à ne pas défaire : les mots du menu, et le rouge des pages sombres', () => {
  /* Choix de Paul, 4 décembre 2026 : le menu garde « Évènements » et « Traiteur ». */
  assert.equal(TEXTES.pages['les-fetes']?.nav ?? Object.values(TEXTES.pages).find((p) => p.nav === 'Évènements')?.nav, 'Évènements');
  assert.ok(Object.values(TEXTES.pages).some((p) => p.nav === 'Traiteur'));
  /* Le rouge plus clair des pages sombres n'est pas un second rouge de trop : sur un fond presque noir, le rouge de la
     maison (#b8322c) n'atteint que 3,2 de contraste pour un texte ; #c9452a atteint 4,0. Il reste propre au thème « nuit ». */
  assert.match(CSS, /html\[data-theme="nuit"\] \{[^}]*--accent: #c9452a; \}/);
});
