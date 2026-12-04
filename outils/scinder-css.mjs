/* v7.22.0 · La feuille de style des pages publiques.
   `assets/css/site.css` reste la seule feuille écrite à la main, et l'espace restaurateur la charge entière.
   Les pages publiques n'ont pas besoin des règles de l'espace (un tiers du fichier) : `partPublique()` rend la même
   feuille sans elles, dans le même ordre, et le générateur l'écrit dans `assets/css/site-public.css`.

   Une règle n'est retirée que si CHACUN de ses sélecteurs vise l'espace : il contient `.esp-`, `[data-esp-…]` ou
   `[data-page="espace"]`, hors de toute négation ou liste (:not, :is, :where, :has). Un sélecteur `.espace` seul reste public : le pied de page du site porte cette classe sur
   les espaces du grand nom (défaut corrigé en v7.16.1) ; `[data-espace]` aussi (le plan de salle du site s'en sert).
   Dans le doute, la règle reste. */

const ESPACE = /\.esp-|\[data-esp-|\[data-page="espace"\]/;

/** Fin d'une chaîne ou d'un commentaire qui commence en `i` ; -1 si `i` n'en ouvre pas. */
function sauter(css, i) {
  if (css.startsWith('/*', i)) { const j = css.indexOf('*/', i + 2); return j < 0 ? css.length : j + 2; }
  const q = css[i];
  if (q === '"' || q === '\'') { let j = i + 1; while (j < css.length && css[j] !== q) j += css[j] === '\\' ? 2 : 1; return j + 1; }
  return -1;
}

/** Les blocs de premier niveau : { tete, corps, entier }. `corps` vaut null pour une déclaration sans accolades (@import). */
function blocs(css) {
  const l = []; let debut = 0, i = 0;
  while (i < css.length) {
    const s = sauter(css, i); if (s >= 0) { i = s; continue; }
    if (css[i] === '{') {
      let prof = 1, j = i + 1;
      while (j < css.length && prof) { const t = sauter(css, j); if (t >= 0) { j = t; continue; } if (css[j] === '{') prof += 1; else if (css[j] === '}') prof -= 1; j += 1; }
      l.push({ tete: css.slice(debut, i), corps: css.slice(i + 1, j - 1), entier: css.slice(debut, j) }); debut = j; i = j; continue;
    }
    if (css[i] === ';') { l.push({ tete: css.slice(debut, i + 1), corps: null, entier: css.slice(debut, i + 1) }); debut = i + 1; }
    i += 1;
  }
  return { l, reste: css.slice(debut) };
}

const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

/** Les sélecteurs d'une règle, séparés par les virgules de premier niveau (pas celles de :is(…) ou :not(…)). */
function selecteurs(tete) {
  const l = []; let prof = 0, cur = '';
  for (const ch of sansCommentaires(tete).trim()) {
    if (ch === '(' || ch === '[') prof += 1; else if (ch === ')' || ch === ']') prof -= 1;
    if (ch === ',' && prof === 0) { l.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) l.push(cur.trim());
  return l;
}

/** Le sélecteur sans le contenu de ses :not(…), :is(…), :where(…) et :has(…) : « .bouton:not(.esp-bouton) » vise des
    éléments publics, « :is(.esp-a, .carte) p » aussi. Seul ce qui est écrit hors de ces parenthèses compte. */
function nu(sel) {
  let o = '', i = 0;
  while (i < sel.length) {
    const m = /^:(not|is|where|has)\(/.exec(sel.slice(i, i + 7));
    if (m) { let prof = 1, j = i + m[0].length; while (j < sel.length && prof) { if (sel[j] === '(') prof += 1; else if (sel[j] === ')') prof -= 1; j += 1; } i = j; continue; }
    o += sel[i]; i += 1;
  }
  return o;
}

export const espaceSeul = (tete) => { const s = selecteurs(tete); return s.length > 0 && s.every((x) => ESPACE.test(nu(x))); };

/** La feuille sans les règles propres à l'espace. `compte` (facultatif) reçoit le nombre de règles gardées et retirées,
    et, s'il porte une liste `selecteurs`, les sélecteurs des règles retirées (pour vérifier qu'aucune page publique n'en a l'usage). */
export function partPublique(css, compte = { gardees: 0, retirees: 0 }) {
  const { l, reste } = blocs(css); let sortie = '';
  for (const b of l) {
    const t = sansCommentaires(b.tete).trim();
    if (b.corps === null) { sortie += b.entier; continue; }
    if (/^@(media|supports|layer|container)\b/.test(t)) { const dedans = partPublique(b.corps, compte); if (sansCommentaires(dedans).trim()) sortie += `${b.tete}{${dedans}}`; continue; }
    if (t.startsWith('@')) { sortie += b.entier; continue; }   /* @keyframes, @font-face, @property, @page : gardés */
    if (espaceSeul(b.tete)) { compte.retirees += 1; compte.selecteurs?.push(...selecteurs(b.tete)); } else { compte.gardees += 1; sortie += b.entier; }
  }
  return sortie + reste;
}
