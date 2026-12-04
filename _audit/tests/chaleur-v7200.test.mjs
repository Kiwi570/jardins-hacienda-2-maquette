/* v7.20.0 · La chaleur de l'espace (audit du 26 novembre 2026, lot D). Ces contrôles lisent les fichiers et la règle
   des initiales ; l'apparence à l'écran (salut, jauges, vignette, pastilles) est jouée par les parcours « service » et
   « identité client » de l'audit. Aucune règle métier ne change, aucune donnée n'est ajoutée. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initiales } from '../../assets/js/espace-clients.js';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), ACCUEIL = lire('assets/js/espace-vue-accueil.js'), BILAN = lire('assets/js/espace-vue-bilan.js'), PAGE = lire('espace.html');
const BLOC = CSS.slice(CSS.indexOf('v7.20.0 · La chaleur de l\'espace'));

test('les initiales d\'une fiche : deux lettres au plus, tirées du nom tel qu\'il est écrit', () => {
  const l = (n) => initiales(n).lettres;
  assert.equal(l('Aurélie et Marc'), 'AM'); assert.equal(l('Famille Weber'), 'FW'); assert.equal(l('Hugo S.'), 'HS'); assert.equal(l('Claire D.'), 'CD');
  assert.equal(l('Jean-Pierre d\'Ormesson'), 'JO'); assert.equal(l('élodie'), 'É'); assert.equal(l('de la Tour'), 'T');
  /* Sans nom lisible : un point d'interrogation, jamais des lettres inventées. */
  for (const n of ['', null, undefined, 'Sans nom', '06 12 34 56 78']) assert.equal(l(n), '?');
  /* La teinte ne dépend que du nom : la même pour un même nom, entre 1 et 3. */
  for (const n of ['Aurélie et Marc', 'Famille Weber', 'Hugo S.', '']) { const t = initiales(n).teinte; assert.ok([1, 2, 3].includes(t)); assert.equal(initiales(n).teinte, t); }
});

test('les jauges d\'Aujourd\'hui comparent deux nombres du service, jamais une capacité supposée', () => {
  /* Les arrivées : couverts déjà accueillis sur couverts attendus, seulement quand quelqu'un est arrivé. */
  assert.match(ACCUEIL, /p\.accueillies \? jauge\(p\.couvertsAccueillis, p\.couvertsAttendus, `\$\{p\.couvertsAccueillis\} déjà \$\{p\.couvertsAccueillis > 1 \? 'arrivés' : 'arrivé'\}`/);
  /* Les tables : réservations et demandes actives qui ont une table, sur toutes celles du service. */
  assert.match(ACCUEIL, /const aTable = p\.placees \+ p\.aPlacer\.length;/);
  assert.match(ACCUEIL, /jauge\(p\.placees, aTable, p\.aPlacer\.length \? `reste \$\{p\.aPlacer\.length\} à placer` : 'chacun a sa table', !p\.aPlacer\.length\)/);
  /* Le trait est un dessin, masqué à la lecture d'écran ; la note dit la même chose en mots. Rien sans dénominateur. */
  assert.match(ACCUEIL, /total > 0 \? `<i class="esp-niveau\$\{plein \? ' est-pleine' : ''\}" style="--j:\$\{Math\.round\(Math\.min\(1, part \/ total\) \* 100\)\}%" aria-hidden="true"><\/i><small class="esp-niveau__note">\$\{note\}<\/small>` : ''/);
  assert.doesNotMatch(ACCUEIL, /jauge\([^)]*(CAPACITE|capacite|couvertsMax)/);
  /* Le bilan : le trait reprend le taux déjà calculé et déjà écrit, sans autre chiffre. */
  assert.match(BILAN, /x\.taux && x\.valeur != null \? `<i class="esp-niveau esp-niveau--bilan" style="--j:\$\{Math\.round\(Math\.min\(1, Math\.max\(0, x\.taux\.valeur\)\) \* 100\)\}%" aria-hidden="true"><\/i>` : ''/);
  /* Le premier <span> d'une tuile reste son libellé et le premier <b> son chiffre (l'audit les lit ainsi). */
  assert.match(ACCUEIL, /<b>\$\{n\}<\/b> <span>\$\{mot\}<\/span>\$\{jauge\}<\/li>/);
});

test('le salut ouvre la phrase du jour, et la phrase garde tout ce qu\'elle disait', () => {
  assert.match(ACCUEIL, /<p class="esp-bonjour"><b class="esp-bonjour__salut" data-salut>\$\{A\.min >= 18 \* 60 \|\| A\.min < 5 \* 60 \? 'Bonsoir' : 'Bonjour'\}\.<\/b> \$\{e\(maj\(fmt\(A\.iso\)\)\)\}\. \$\{e\(intro\)\}/);
  assert.match(ACCUEIL, /toutes activités confondues/);
  /* Le salut ne fait pas descendre les priorités : il n'ajoute pas de hauteur de ligne. */
  assert.match(BLOC, /\.esp-bonjour__salut \{[^}]*line-height: 1;/);
});

test('quand rien ne presse, c\'est dit en grand ; « Tout a une réponse » garde son sceau vert', () => {
  assert.match(ACCUEIL, /<div class="esp-calme" data-prio-vide><span class="esp-calme__dessin" aria-hidden="true"><\/span><p class="esp-calme__titre">\$\{vide\[0\]\}<\/p><p class="esp-calme__texte">\$\{vide\[1\]\}<\/p><\/div>/);
  assert.match(BLOC, /\.esp-calme__titre \{[^}]*font-family: var\(--police-titres\); font-size: var\(--e-t-h4\)/);
  assert.match(BLOC, /\.esp-vide--fete b \{ display: block; font-family: var\(--police-titres\); font-size: var\(--e-t-h4\)/);
  /* Le moment de calme n'est pas une « fête » : la petite fête part toujours de « Tout a une réponse ». */
  assert.doesNotMatch(ACCUEIL, /esp-calme[^"]*esp-vide--fete/);
});

test('les états vides sont dessinés par la feuille de style ; le texte et ses liens ne bougent pas', () => {
  assert.match(BLOC, /\.esp-vide:not\(\.esp-vide--fete\) \{ position: relative; min-height: 64px; padding: 14px 18px 14px 68px;/);
  for (const d of ['feuille', 'calendrier', 'personnes', 'cloche', 'liste', 'horloge', 'sac']) assert.match(BLOC, new RegExp(`--e-d-${d}: url\\("data:image/svg\\+xml,`), d);
  for (const d of ['calendrier', 'personnes', 'cloche', 'liste', 'horloge', 'sac']) assert.match(BLOC, new RegExp(`\\.esp-vide\\[data-vide="${d}"\\]::after \\{ -webkit-mask-image: var\\(--e-d-${d}\\); mask-image: var\\(--e-d-${d}\\); \\}`), d);
  /* Un dessin demandé par un écran existe dans la feuille de style. */
  const demandes = new Set(); for (const f of ['espace.js', 'espace-vue-accueil.js', 'espace-vue-attente.js', 'espace-vue-clients.js', 'espace-vue-commerce.js', 'espace-vue-propose.js', 'espace-vue-service.js']) for (const m of lire(`assets/js/${f}`).matchAll(/data-vide="(?:\$\{o \? '(\w+)' : '(\w+)'\}|(\w+))"/g)) [m[1], m[2], m[3]].filter(Boolean).forEach((d) => demandes.add(d));
  assert.ok(demandes.size >= 6); for (const d of demandes) assert.ok(BLOC.includes(`.esp-vide[data-vide="${d}"]::after`), `le dessin « ${d} » manque`);
  /* Aucune image venue d'ailleurs : les dessins sont dans la feuille de style. */
  assert.doesNotMatch(BLOC, /url\("https?:/);
});

test('la vignette de la maison : une vraie photo, décorative, à l\'ordinateur seulement', () => {
  const m = PAGE.match(/<div class="esp-maison" data-esp-maison>[\s\S]*?<\/div>/); assert.ok(m, 'la vignette est dans la page');
  assert.match(m[0], /src="\/assets\/images\/vraie\/enseigne-\d+\.webp"/); assert.match(m[0], /alt=""/); assert.match(m[0], /loading="lazy"/); assert.match(m[0], /width="\d+" height="\d+"/);
  assert.match(m[0], /<p class="esp-maison__nom">Les Jardins de l(?:'|&#39;|&#x27;)Hacienda<\/p>/); assert.match(m[0], /<p class="esp-maison__lieu">Moineville<\/p>/);
  /* Masquée par défaut (téléphone, tablette, écran bas) : elle n'apparaît qu'à partir de 1000 px de large et 700 px de haut. */
  assert.match(BLOC, /\.esp-maison \{ display: none; \}\s*@media \(min-width: 1000px\) and \(min-height: 700px\) \{\s*\.esp-maison \{ display: block;/);
});

test('la liste des clients garde ses colonnes et ses repères ; la pastille s\'ajoute devant', () => {
  const V = lire('assets/js/espace-vue-clients.js'), F = lire('assets/js/espace-vue-client.js');
  assert.match(V, /<span class="esp-initiales esp-initiales--\$\{i\.teinte\}" aria-hidden="true">\$\{e\(i\.lettres\)\}<\/span>`\)\(initiales\(c\.nom\)\)\}\s*<button type="button" class="esp-cli__nom esp-client"/);
  assert.match(F, /esp-initiales esp-initiales--grand esp-initiales--\$\{i\.teinte\}" aria-hidden="true">\$\{e\(i\.lettres\)\}<\/span>`\)\(initiales\(f\.nom\)\)\}<h2 id="client-titre">/);
  for (const mot of ['esp-habitue', 'Allergie :', 'esp-source--verifier', 'Prochaine venue', 'Dernière venue']) assert.ok(V.includes(mot), mot);
  assert.match(BLOC, /\.esp-cli \{ grid-template-columns: 40px minmax\(150px, 1\.1fr\) minmax\(130px, \.8fr\) minmax\(0, 1\.6fr\); \}/);
  assert.match(BLOC, /@media \(max-width: 760px\) \{\s*\.esp-cli \{ grid-template-columns: 40px minmax\(0, 1fr\); \}/);
});
