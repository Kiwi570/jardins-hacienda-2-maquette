/* v7.19.1 · La densité (audit du 3 décembre 2026, R16). Ces contrôles lisent les fichiers ; le comportement à l'écran
   (clic, touche Entrée, focus, annulation) est joué par les parcours « la carte en main » et « offres » de l'audit.
   Rien n'est retiré : ce qui sert rarement s'ouvre à la demande. Aucune règle métier ne change. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), CARTE = lire('assets/js/espace-vue-carte.js'), OFFRES = lire('assets/js/espace-vue-offres.js');

test('la carte : les flèches d\'ordre s\'ouvrent par rubrique, elles ne sont plus sur chaque plat', () => {
  assert.match(CARTE, /function lignePlat\(p, i, tous, ordre = false\)/);
  assert.match(CARTE, /\$\{!ordre \? '' : `<span class="esp-plat__ordre" role="group"/);
  assert.match(CARTE, /lignePlat\(p, i, tous, etat\.ordreCarte === r\.id\)/);
  /* Une rubrique d'un seul plat n'a rien à ordonner ; le bouton dit son état et son nom lu commence par son texte. */
  assert.match(CARTE, /r\.plats\.filter\(\(p\) => !p\.masque\)\.length > 1 \? `<button type="button" class="esp-bouton esp-bouton--discret" data-ordre-rubrique=/);
  assert.match(CARTE, /aria-expanded="\$\{etat\.ordreCarte === r\.id\}" aria-label="\$\{etat\.ordreCarte === r\.id \? 'Terminer l\\'ordre' : 'Changer l\\'ordre'\} des plats, \$\{e\(r\.titre\)\}"/);
  /* Ouvrir porte le focus sur la première flèche utilisable ; refermer le rend au bouton. */
  assert.match(CARTE, /etat\.ordreCarte = etat\.ordreCarte === id \? null : id; X\.rendre\(\); \(etat\.ordreCarte \? \$\(`#rub-\$\{CSS\.escape\(id\)\} \[data-ordre\]:not\(\[disabled\]\)`, root\) : \$\(`\[data-ordre-rubrique=/);
  /* L'action d'ordre elle-même n'a pas changé. */
  assert.match(CARTE, /agir\('ordrePlat', \{ cle, sens, base: D\.carte \}/);
});

test('le catalogue, sous « Tout », se lit par genre ; un filtre garde la liste simple', () => {
  assert.match(OFFRES, /f === 'tout' && vus\.length/);
  assert.match(OFFRES, /FILTRES\.slice\(1\)\.map\(\(\[k, nom\]\) => \{ const l = vus\.filter\(\(x\) => x\.type === k\);/);
  assert.match(OFFRES, /<section class="esp-offres-groupe" aria-labelledby="offres-g-\$\{k\}" data-offres-groupe="\$\{k\}"><h3 class="esp-offres-groupe__titre" id="offres-g-\$\{k\}">/);
  /* Une offre d'un genre inconnu des filtres n'est jamais perdue. */
  assert.match(OFFRES, /const reste = vus\.filter\(\(x\) => !FILTRES\.some\(\(\[k\]\) => k === x\.type\)\)/);
  /* Les lignes et leurs actions sont celles d'avant. */
  assert.match(OFFRES, /data-offre-editer="\$\{e\(x\.id\)\}" aria-expanded="\$\{ouvert\}">Modifier<\/button><button type="button" class="esp-bouton esp-bouton--discret" data-offre-archiver=/);
});

test('une ligne de lecture a une largeur, écrite une fois', () => {
  assert.equal((CSS.match(/--e-ligne:\s*([^;]+);/) || [])[1], '58ch'); assert.equal(CSS.split('--e-ligne:').length - 1, 1);
  assert.match(CSS, /\.esp-aide, \.esp-intro, \.esp-vide, \.esp-note-demo, \.esp-bonjour \{ max-width: var\(--e-ligne\); \}/);
  assert.match(CSS, /\.esp-plat__desc, \.esp-offre__detail,[^{]*\{ max-width: var\(--e-ligne\); \}/);
  assert.doesNotMatch(CSS.slice(CSS.indexOf('v7.19.0 · Le système visuel de l\'espace')), /max-width:\s*\d+ch/);
});
