/* v7.17.0 · L'organisation des écrans. Cette version ne change aucune règle : ces contrôles lisent les fichiers pour
   garder les décisions d'organisation ; la vérification à l'écran est dans les parcours de l'audit. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), PAGE = lire('source/pages/espace.mjs'), ESPACE = lire('assets/js/espace.js'), ACCUEIL = lire('assets/js/espace-vue-accueil.js');
const REC = lire('assets/js/espace-vue-receptions.js'), COM = lire('assets/js/espace-vue-commerce.js'), DEM = lire('assets/js/espace-vue-demandes.js'), SALLE = lire('assets/js/espace-vue-salle.js');

test('la ligne du titre d\'un écran est souple et garde une place pour les outils de l\'écran', () => {
  /* v7.37.0 : le titre porte l'icône de la rubrique, muette pour les lecteurs d'écran. */
  assert.match(PAGE, /class="esp-vue__tete"><h2 class="esp-vue__titre"[^>]*><span class="esp-vue__ico" aria-hidden="true">\$\{brut\(ico\)\}<\/span>\$\{nom\}<\/h2><div class="esp-vue__outils" data-esp-outils-vue="\$\{id\}"><\/div>/);
  assert.match(CSS, /\.esp-vue__tete \{ display: flex; flex-wrap: wrap;/);
  assert.doesNotMatch(CSS, /\.esp-metier(--ordi|-tel) \{[^}]*position: absolute/, '« Voir comme » n\'est pas fixé à un endroit de la page');
});

test('« Voir comme » : replié, il dit le rôle choisi ; l\'explication reste accessible dans les deux formes', () => {
  assert.match(ACCUEIL, /<summary><span class="esp-metier-tel__mot">Voir comme<\/span> <b>\$\{VUES_METIER\.find\(\(\[id\]\) => id === vue\)\[1\]\}<\/b><\/summary>/);
  assert.equal((ACCUEIL.match(/\$\{aideMetier\}/g) || []).length, 2, 'la phrase « pas les droits » figure dans la forme ordinateur et dans la forme repliée');
  assert.match(ACCUEIL, /ce choix change l'ordre, les raccourcis et le détail, pas les droits/);
});

test('Aujourd\'hui : rien n\'est replié ni raccourci ; « À faire d\'abord » actionne le bouton de la liste', () => {
  assert.doesNotMatch(ACCUEIL, /<details class="esp-acc__detail"/, 'le détail du temps fort n\'est pas replié');
  assert.doesNotMatch(CSS, /\.esp-bonjour[^{]*\{[^}]*display: none/, 'la phrase du jour n\'est masquée à aucune largeur');
  assert.match(ACCUEIL, /data-dabord-faire="\$\{e\(c\.id\)\}"/);
  assert.match(ACCUEIL, /closest\('\[data-dabord-faire\]'\)[\s\S]{0,260}querySelector\('\[data-faire-priorite\], \[data-faire-conseil\]'\)\?\.click\(\)/, 'une seule action, un seul chemin');
  assert.doesNotMatch(ACCUEIL.slice(ACCUEIL.indexOf('function dabord('), ACCUEIL.indexOf('function zonePriorites(')), /data-conseil=|data-faire-(priorite|conseil)=/, 'le rappel ne double pas les repères de la liste');
});

test('les rôles gardent leur ordre de blocs et leurs raccourcis (v7.15.0)', () => {
  assert.match(ACCUEIL, /const ORDRE = \{ direction: \['service', 'priorites', 'fil', 'taches', 'commerce', 'site'\], accueil: \['priorites', 'service', 'commerce', 'fil', 'taches', 'site'\], salle: \['service', 'priorites', 'fil', 'taches'\], cuisine: \['service', 'priorites', 'commerce', 'fil', 'taches'\] \};/);
});

test('dossier de réception : une bande d\'état, les quatre repères et leur détail', () => {
  for (const repere of ['Avancement', 'Espaces', 'Proposition', 'Préparation']) assert.ok(REC.includes(`repere('${repere}',`), `repère « ${repere} »`);
  for (const attribut of ['data-rec-etape=', 'data-rec-retenue=', 'data-rec-commerce=', 'data-rec-commerce-ligne=']) assert.ok(REC.includes(attribut), attribut);
  assert.match(REC, /detail\('Espaces', \[espacesDit\]\)\}\$\{detail\('Proposition', k\.lignes\.map\(\(l\) => l\.detail\)\)\}\$\{detail\('Préparation', \[prepaDit\]\)\}/, 'le détail de chaque repère reste disponible');
  assert.match(CSS, /\.esp-rec-bande__etats \{ flex: 1 1 0; display: flex; flex-wrap: wrap;/, 'disposition souple');
});

test('Demandes : trois onglets nommés, qui ouvrent les écrans existants par le chemin existant', () => {
  const acces = COM.slice(COM.indexOf('function acces('), COM.indexOf('/** Le bloc « Traiteur et cadeaux »'));
  for (const libelle of ['Demandes reçues', 'Préparation et retraits', 'Cartes cadeaux émises']) assert.ok(acces.includes(libelle), libelle);
  assert.ok(acces.includes('data-com-ouvrir="preparation"') && acces.includes('data-com-ouvrir="cartes"') && acces.includes('data-com-retour="liste"'));
  assert.match(DEM, /\$\{X\.accesCommerce \? X\.accesCommerce\('demandes'\) : ''\}/, 'les onglets sont visibles quel que soit le filtre');
  assert.match(CSS, /\.esp-rail \{ display: flex; flex-wrap: wrap;/);
});

test('un écran secondaire prend le grand titre ; la rubrique devient un repère', () => {
  assert.match(ESPACE, /classList\.toggle\('est-sous-ecran', !!\$\('\.esp-vue__corps :is\(\.esp-rec-retour, \.esp-retour\)', v\)\)/);
  assert.match(CSS, /\.esp-vue\.est-sous-ecran \.esp-vue__titre \{[^}]*font-size: var\(--e-t-petit\);/);   /* v7.19.0 : la taille vient du système (13 px) */
});

test('téléphone : la barre du bas porte les noms de l\'ordinateur ; « Agenda » n\'est plus en double dans « Plus »', () => {
  assert.match(PAGE, /\['jour', 'Aujourd\\'hui', 'Aujourd\\'hui',/);
  assert.match(PAGE, /data-esp-service data-esp-vue="resas">[\s\S]{0,120}<span class="esp-court">Agenda<\/span>/);
  assert.match(PAGE, /!\['jour', 'demandes', 'resas'\]\.includes\(id\)/);
  const bas = ESPACE.indexOf("if (t.closest('[data-esp-service]') && etat.vue !== 'resas' && !etat.agendaVu && etat.jour === A.iso)");
  assert.ok(bas > 0 && bas < ESPACE.indexOf("const nav = t.closest('[data-esp-vue]')"), 'première ouverture de la session : le service du moment ; ensuite la navigation ordinaire, qui garde le jour et l\'onglet');
  assert.match(ESPACE, /if \(v === 'resas'\) etat\.agendaVu = true;/);
});

test('plan de salle : sur un écran étroit, la liste suit le plan quand tout le monde est placé, et n\'est jamais retirée', () => {
  assert.match(SALLE, /const listeApres = !!tous\.length && !p\.aPlacer\.length && typeof matchMedia === 'function' && matchMedia\('\(max-width: 760px\)'\)\.matches;/);
  assert.match(SALLE, /\$\{listeApres \? '' : listeResas\}/);
  assert.match(SALLE, /\$\{listeApres \? `<h4 class="esp-salle__apres" id="t-salle-resas">Déplacer une réservation<\/h4>\$\{listeResas\}` : ''\}/);
});
