/* v7.40.0 · Les petits défauts connus. Ces contrôles lisent la feuille de style et trois modules : la tête en couleur
   vaut au téléphone, sans cesser d'être limitée à l'écran ; le double clic sur un bouton d'envoi est gardé, sans
   jamais ignorer un clic simple ; un mot et le point médian qui le suit restent ensemble sans que le texte lu change ;
   la carte « À faire d'abord » connaît sa rubrique ; les étapes de la barre de consignes sont lisibles sur fond blanc.
   Le garde lui-même est vérifié dans un navigateur (compte rendu : `_exploitation/livraison-v7.40.0.md`). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const CSS = lire('assets/css/site.css'), PUBLIC = lire('assets/css/site-public.css'), ESPACE = lire('assets/js/espace.js'), DEMANDES = lire('assets/js/espace-vue-demandes.js'), ACCUEIL = lire('assets/js/espace-vue-accueil.js');
const d38 = CSS.indexOf('v7.38.0 · L\'espace réorganisé'), d39 = CSS.indexOf('v7.39.0 · Les écrans secondaires'), debut = CSS.indexOf('v7.40.0 · Les petits défauts connus');
/* v7.41.0 : le bloc s'arrête où commence celui de la version suivante, contrôlé par `derniers-v7410.test.mjs`. */
const suite = CSS.indexOf('/* =====================================================================================================================\n   v7.41.0 · ');
const BLOC = CSS.slice(CSS.indexOf('*/', debut) + 2, suite), B38 = CSS.slice(CSS.indexOf('*/', d38) + 2, d39);
const P = 'html[data-page="espace"]:not(#_):not(#__)';
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };

test('le bloc existe, après celui de la v7.39.0, et il n\'habille que l\'espace', () => {
  assert.ok(debut > d39 && d39 > d38); assert.ok(suite > debut, 'le bloc v7.41.0 suit celui-ci');
  const sans = BLOC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]+\{/g, '');
  const couper = (liste) => { const out = []; let d = 0, c = ''; for (const ch of liste) { if (ch === '(') d += 1; if (ch === ')') d -= 1; if (ch === ',' && d === 0) { out.push(c); c = ''; } else c += ch; } out.push(c); return out.map((x) => x.trim()).filter(Boolean); };
  const selecteurs = [...sans.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => couper(m[1]));
  assert.ok(selecteurs.length >= 12, `${selecteurs.length} sélecteurs`);
  assert.deepEqual(selecteurs.filter((s) => !s.startsWith(P)), []);
  assert.ok(!BLOC.includes('!important')); assert.ok(!/@keyframes|@property/.test(BLOC));
  assert.ok(!PUBLIC.includes(':not(#__)'));
});

test('la tête en couleur vaut au téléphone, à l\'écran seulement', () => {
  assert.ok(B38.includes('@media screen {') && !B38.includes('@media screen and (min-width: 761px)'), 'plus de seuil à 761 px');
  assert.ok(B38.indexOf('@media screen {') < B38.indexOf(':is(.esp-bande, .esp-service-tete, .esp-semaine--bilan, .esp-rec-tete) { --t:'), 'toujours dans un média « screen » : imprimé, un titre blanc ne se lirait pas');
  assert.match(BLOC, /@media screen and \(max-width: 760px\) \{\s*html\[data-page="espace"\]:not\(#_\):not\(#__\) \.esp-vue:not\(\[data-vue="jour"\]\) :is\(\.esp-service-tete, \.esp-semaine--bilan, \.esp-rec-tete\) \{ padding: 14px 16px; \}/, 'au téléphone, ces têtes n\'avaient pas de marge intérieure');
});

test('le double clic sur un bouton d\'envoi est gardé, un clic simple ne l\'est jamais', () => {
  assert.ok(ESPACE.includes("root.addEventListener('submit', (ev) => { envoi = { form: ev.target, t: performance.now() }; }, true);"), 'l\'envoi est noté en phase de capture');
  assert.ok(ESPACE.includes("document.addEventListener('click', (ev) => { if (ev.detail >= 2 && envoi.form && performance.now() - envoi.t < 700 && !(envoi.form.isConnected && envoi.form.contains(ev.target))) { ev.preventDefault(); ev.stopPropagation(); } }, true);"), 'seul le second clic d\'un double clic (detail >= 2), dans les 700 ms, hors du formulaire envoyé');
});

test('un mot et le point médian qui le suit restent ensemble, sans changer le texte lu', () => {
  const m = DEMANDES.match(/const lier = \(h\) => h\.replace\(\/\(\\S\+\) · \/g, '<span class="esp-nb">\$1 ·<\/span> '\);/); assert.ok(m, 'la fonction existe');
  const lier = (h) => h.replace(/(\S+) · /g, '<span class="esp-nb">$1 ·</span> ');
  const brut = 'Réception · Anniversaire · 40 invités · Printemps 2027';
  assert.equal(lier(brut).replace(/<[^>]+>/g, ''), brut, 'le texte lu est identique');
  assert.equal((lier(brut).match(/class="esp-nb"/g) || []).length, 3);
  assert.ok(DEMANDES.includes('<span class="esp-dem__titre">${lier(`${e(g.nom)} · ${e(d.titre)}`)}</span>'));
  assert.ok(BLOC.includes(`${P} .espace .esp-nb { white-space: nowrap; }`));
});

test('« À faire d\'abord » connaît sa rubrique ; les étapes des consignes sont lisibles sur fond blanc', () => {
  assert.ok(ACCUEIL.includes('data-dabord="${e(c.id)}" data-prio-rubrique="${e(c.rubrique || \'\')}"'));
  assert.ok(BLOC.includes(`${P} .espace .esp-acc__dabord .esp-bouton--ok { background: var(--pc, var(--e-bouton)); }`));
  assert.ok(BLOC.includes(`${P} .espace .esp-scene__coche { border-color: #8e8e93; }`)); assert.ok(contraste('#8e8e93', '#ffffff') >= 3, 'le cercle d\'une étape : 3 pour 1 au moins');
  assert.ok(contraste('#ffffff', '#1f7a4d') >= 4.5, 'la coche blanche sur son vert');
  assert.ok(BLOC.includes('li.est-faite > span:last-child { color: var(--couleur-texte-doux); }'), 'une étape faite n\'est plus écrite en beige clair');
});
