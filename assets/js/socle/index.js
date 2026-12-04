/* Socle commun à toutes les maquettes. Usage dans assets/js/site.js :

   import { demarrer } from './socle/index.js?v=7';
   demarrer({
     preparer() { ... },   // effets du projet : ScrollTrigger, SplitText, boucles (états de départ posés ici)
     jouer() { return gsap.timeline()... },   // intro complète, moins de 3 s
     etatFinal() { ... },  // état final des éléments animés par le projet (retour, calme, secours)
     arrivee() { ... },    // animations d'arrivée après le voile (facultatif)
     pret: [promesse],     // attentes en plus avant l'ouverture (shaders, scènes)
   });

   Ordre : mesures, défilement, en-tête et menu, mode calme, transitions, boucles, formulaires,
   puis bibliothèque d'effets (effets.js : data-anime="lignes|mots|lettres|cascade|rideau", data-fx, data-survol),
   puis préparation du projet, scènes remises dans l'ordre de la page (ScrollTrigger.sort puis refresh), puis ouverture (intro, voile, retour, calme ou secours). */
import { html, etat } from './etat.js?v=7';
import { initMesures, rafraichir } from './mesures.js?v=7';
import { initDefilement } from './defilement.js?v=7';
import { initEntete } from './entete.js?v=7';
import { initCalme } from './calme.js?v=7';
import { initTransitions } from './transitions.js?v=7';
import { initBoucles } from './boucles.js?v=7';
import { initFormulaires } from './formulaires.js?v=7';
import { initLecture } from './lecture.js?v=7';
import { initCompteurs } from './compteurs.js?v=7';
import { initCurseur } from './curseur.js?v=7';
import { initEffets } from './effets.js?v=7';
import { ouvrir } from './ouverture.js?v=7';

export { etat, rafraichir };
export { boucle } from './boucles.js?v=7';
export { aller, bloquerDefilement, debloquerDefilement } from './defilement.js?v=7';
export { allerAncre, partir } from './transitions.js?v=7';
export { quand, emettre } from './etat.js?v=7';
export { suivre, lacher } from './gouttiere.js?v=7';
export { versObjet } from './vers-objet.js?v=7';
export { revelerMaintenant } from './apparitions.js?v=7';
export { centreOuverture, forme as formeVoile, ouvrirTrou } from './voile.js?v=7';

/* v7.23.0 · Le démarrage rend la main au navigateur.
   Avant : tout le démarrage tenait dans une seule tâche (485 ms au profil d'un téléphone ralenti quatre fois), pendant
   laquelle la page ne répondait à rien. Maintenant, entre deux étapes, `souffler()` laisse passer une tâche du navigateur
   (un toucher, un défilement, une image) dès que le démarrage l'occupe depuis plus de `budget` millisecondes.
   Deux garde-fous : l'ordre des étapes ne change pas ; et l'on ne rend la main que si un panneau couvre l'écran (l'intro
   ou le voile d'arrivée), pour que rien ne s'affiche à moitié prêt. Sans panneau (retour arrière, mode calme, secours),
   le démarrage reste d'un seul tenant, comme avant. */
const canal = typeof MessageChannel === 'function' ? new MessageChannel() : null, enAttente = [];
if (canal) canal.port1.onmessage = () => { const suite = enAttente.shift(); if (suite) suite(); };
const tacheSuivante = () => (globalThis.scheduler && typeof globalThis.scheduler.yield === 'function' ? globalThis.scheduler.yield()
  : new Promise((suite) => { if (canal) { enAttente.push(suite); canal.port2.postMessage(0); } else setTimeout(suite, 0); }));
let decoupe = false, dernierSouffle = 0;
const couvre = (sel) => { const el = document.querySelector(sel); if (!el) return false; const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden'; };
export async function souffler(budget = 24) {
  if (!decoupe || performance.now() - dernierSouffle < budget) return;
  await tacheSuivante(); dernierSouffle = performance.now();
}

export async function demarrer(o = {}) {
  /* Le JavaScript prend la main : le délai de secours ne se déclenchera plus. */
  if (!html.classList.contains('secours')) html.classList.add('demarre');
  decoupe = !etat.calme && !html.classList.contains('secours') && (couvre('.ouverture-panneau') || couvre('[data-voile]')); dernierSouffle = performance.now();
  const etapes = [initMesures, initDefilement, initEntete, initCalme, initTransitions, initBoucles,
    initFormulaires, initLecture, initCompteurs, initCurseur];
  for (const f of etapes) { try { f(); } catch (err) { console.error('[socle]', f.name, err); } await souffler(); }
  if (window.gsap && window.ScrollTrigger) window.gsap.registerPlugin(window.ScrollTrigger);
  if (window.gsap && window.SplitText) window.gsap.registerPlugin(window.SplitText);
  await souffler();
  /* Effets prêts (shaders compilés, textures envoyées) avant l'ouverture, avec le même délai maximal que le reste. */
  let effetsPrets = null;
  try { effetsPrets = initEffets(); } catch (err) { console.error('[socle] effets', err); }
  if (effetsPrets) o = { ...o, pret: [...(o.pret || []), effetsPrets] };
  await souffler();
  /* `preparer` peut être asynchrone (le projet y appelle `souffler()` entre ses scènes) : on l'attend avant de ranger les scènes. */
  try { if (o.preparer) await o.preparer(); } catch (err) { console.error('[socle] preparer', err); }
  await souffler();
  /* Scènes remises dans l'ordre de la page, puis recalculées : une scène épinglée créée avant une autre placée
     plus haut (effets du socle avant ceux du projet, ou fonctions du projet dans le désordre) démarrerait
     sinon trop tôt, de toute la longueur de l'épinglage du dessus (2 000 px sur agence-ae). */
  if (window.ScrollTrigger && window.ScrollTrigger.getAll().length) {
    try { window.ScrollTrigger.sort(); window.ScrollTrigger.refresh(); } catch (err) { console.error('[socle] ordre des scènes', err); }
  }
  decoupe = false;   /* l'ouverture suit : plus aucune pause à partir d'ici */
  /* ScrollTrigger garde une boucle vide tant qu'il est actif : en mode calme, sans scène, on l'arrête. */
  if (etat.calme && window.ScrollTrigger && !window.ScrollTrigger.getAll().length) window.ScrollTrigger.disable();
  await ouvrir(o);
  return etat;
}
