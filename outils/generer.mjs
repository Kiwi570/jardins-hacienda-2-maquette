#!/usr/bin/env node
/* Génère les pages HTML à partir des fichiers de données et des gabarits.
   Source unique : donnees/site.json, donnees/textes/<langue>.json, donnees/*.json, source/.
   Les pages produites (index.html, en/index.html…) contiennent tout le texte : lisibles sans JavaScript,
   et lues correctement par les applications de partage. Ne jamais les modifier à la main.
   Usage : node outils/generer.mjs            (depuis la racine du projet) */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync, rmSync } from 'node:fs';
import { partPublique } from './scinder-css.mjs';
import { join, dirname, relative, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { html, brut, fragment, typo, reglages, texteBrut } from './gabarit.mjs';
import { dimensions } from './dimensions.mjs';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lire = (p) => JSON.parse(readFileSync(join(racine, p), 'utf8'));
const erreurs = [];

/* 0. Fichiers cachés : ils peuvent manquer dans la copie de la skill reçue dans une conversation.
   .vercelignore empêche de mettre en ligne l'audit, les sources, les outils et les données :
   recréé s'il manque, complété s'il lui manque une ligne. (Le dossier assets/partage/ est créé
   par outils/images-partage.mjs : son .gitkeep n'est pas nécessaire.) */
const IGNORES = ['_audit', '_suivi', '_exploitation', 'serveur', '_biblio', '_partage', 'assemblages', 'source', 'outils', 'donnees', 'recu', 'plan-images.json', 'grok-consignes.json', 'README.md', 'CHANGELOG.md', '*.zip'];
{
  const f = join(racine, '.vercelignore');
  const norm = (l) => l.trim().replace(/^\//, '').replace(/\/$/, '');
  const avant = existsSync(f) ? readFileSync(f, 'utf8') : null;
  const presentes = new Set((avant || '').split(/\r?\n/).map(norm).filter(Boolean));
  const manquantes = IGNORES.filter((l) => !presentes.has(l));
  if (avant === null) {
    writeFileSync(f, IGNORES.join('\n') + '\n');
    console.log('.vercelignore absent : recréé.');
  } else if (manquantes.length) {
    writeFileSync(f, (avant.trim() ? avant.replace(/\s*$/, '\n') : '') + manquantes.join('\n') + '\n');
    console.log(`.vercelignore complété : ${manquantes.join(', ')}.`);
  }
}

const site = lire('donnees/site.json');
const v = site.version;
const langues = site.langues || ['fr'];
const defaut = langues[0];
/* Forme du voile de transition (grille wouahou, point 3), posée par le gabarit sur [data-voile]. */
const FORMES_VOILE = ['glisse', 'iris', 'vague', 'rideau', 'cloche'];
if (site.formeVoile && !FORMES_VOILE.includes(site.formeVoile)) erreurs.push(`formeVoile « ${site.formeVoile} » inconnue : glisse, iris, vague ou rideau (une autre forme se branche dans assets/js/socle/voile.js, puis s'ajoute à FORMES_VOILE ici et dans le gabarit)`);

/* 1. Textes : mêmes clés dans chaque langue, aucune valeur vide. */
const textes = {};
const aplatir = (o, p = '', s = {}) => {
  for (const [k, val] of Object.entries(o)) {
    const cle = p ? `${p}.${k}` : k;
    if (val && typeof val === 'object' && !Array.isArray(val)) aplatir(val, cle, s); else s[cle] = val;
  }
  return s;
};
for (const l of langues) textes[l] = aplatir(lire(`donnees/textes/${l}.json`));
const toutesCles = new Set(langues.flatMap((l) => Object.keys(textes[l])));
for (const l of langues) {
  for (const k of toutesCles) {
    if (!(k in textes[l])) erreurs.push(`Texte manquant en ${l} : ${k}`);
    else if (textes[l][k] === '' || textes[l][k] == null) erreurs.push(`Texte vide en ${l} : ${k}`);
  }
}

/* 2. Autres données (catalogue, agenda, tarifs…) : donnees/*.json, champs traduits sous la forme { "fr": …, "en": … }. */
const donnees = {};
for (const f of readdirSync(join(racine, 'donnees'))) {
  if (f.endsWith('.json') && f !== 'site.json') donnees[f.replace(/\.json$/, '')] = lire(`donnees/${f}`);
}
/* v7.8.1 : la réservation et les horaires publiés reçoivent les mêmes exceptions (disponibilites.js), calculées une fois ici. */
if (donnees.reservation && donnees.horaires?.adresses?.[0]) {
  const { publier } = await import(pathToFileURL(join(racine, 'assets/js/disponibilites.js')).href);
  const p = publier(donnees.reservation, donnees.horaires.adresses[0]);
  donnees.reservation = p.reservation; donnees.horaires.adresses[0].exceptions = p.exceptions;
}
const localiser = (o, l) => {
  if (Array.isArray(o)) return o.map((x) => localiser(x, l));
  if (o && typeof o === 'object') {
    const cles = Object.keys(o);
    if (cles.length && cles.every((k) => langues.includes(k))) return o[l] ?? o[defaut];
    return Object.fromEntries(cles.map((k) => [k, localiser(o[k], l)]));
  }
  return o;
};

/* 3. Gabarits et pages. */
const imp = (p) => import(pathToFileURL(join(racine, p)).href + '?t=' + Date.now());
const commun = await imp('source/gabarits/commun.mjs');
const partage = existsSync(join(racine, 'source/gabarits/partage.mjs')) ? await imp('source/gabarits/partage.mjs') : null;
const modules = [];
for (const f of readdirSync(join(racine, 'source/pages')).filter((f) => f.endsWith('.mjs')).sort()) {
  const m = await imp(`source/pages/${f}`);
  modules.push({ ...m, meta: { langues, ...m.page } });
}
const pages = Object.fromEntries(modules.map((m) => [m.meta.cle, m.meta]));

const cheminPage = (cle, l) => {
  const p = pages[cle];
  if (!p) { erreurs.push(`Lien vers une page inconnue : ${cle}`); return '/'; }
  const base = l === defaut ? '' : `/${l}`;
  return p.fichier === 'index' ? (base || '/') : `${base}/${p.fichier}`;
};
const fichierPage = (cle, l) => {
  const p = pages[cle];
  return (l === defaut ? '' : `${l}/`) + `${p.fichier}.html`;
};

const largeurs = (nom) => {
  const dossier = join(racine, 'assets/images', dirname(nom));
  if (!existsSync(dossier)) return [];
  const base = nom.split('/').pop();
  return readdirSync(dossier)
    .map((f) => f.match(new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-(\\d+)\\.webp$`)))
    .filter(Boolean).map((m) => +m[1]).sort((a, b) => a - b);
};

function contexte(l, meta) {
  reglages.langue = l;
  const T = textes[l];
  const brutTexte = (cle, vars) => {
    if (!(cle in T)) { erreurs.push(`Clé de texte inconnue (${l}) : ${cle}`); return `[${cle}]`; }
    let s = String(T[cle]);
    if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
    return s;
  };
  const c = {
    l, site, page: meta, v, langues, defaut, pages,
    donnees: localiser(donnees, l),
    /* Texte échappé, typographie appliquée. */
    t: (cle, vars) => html`${brutTexte(cle, vars)}`,
    /* Texte brut sans échappement (pour un attribut construit à la main ou un calcul). */
    s: (cle, vars) => brutTexte(cle, vars),
    /* Fragment HTML de confiance (gras, liens) écrit dans les données. */
    tb: (cle, vars) => fragment(brutTexte(cle, vars)),
    loc: (o) => localiser(o, l),
    url: (cle, ancre = '', params = '') => cheminPage(cle, l) + (params ? `?${params}` : '') + (ancre ? `#${ancre}` : ''),
    abs: (chemin) => site.adresse.replace(/\/$/, '') + chemin,
    asset: (p) => `/assets/${p}?v=${v}`,
    libelle: (cle) => brutTexte(`pages.${cle}.nav`),
    lien(cle, { ancre = '', params = '', texte, classe = '', attrs = '' } = {}) {
      const courant = cle === meta.cle && !ancre && !params;
      return html`<a href="${c.url(cle, ancre, params)}"${classe ? brut(` class="${classe}"`) : ''} data-libelle="${brutTexte(`pages.${cle}.nav`)}"${courant ? brut(' aria-current="page"') : ''}${brut(attrs ? ' ' + attrs : '')}>${texte ?? html`${brutTexte(`pages.${cle}.nav`)}`}</a>`;
    },
    /* Image en plusieurs tailles (assets/images/<nom>-<largeur>.webp), version téléphone (<nom>-mobile-<largeur>.webp),
       cadrage, mention « Illustration générée » pour les images Grok (dossier grok/).
       attrs : attributs en plus sur la figure, par exemple 'data-fx="parallaxe"' ou 'data-anime="rideau"' (effets.js). */
    media({ nom, alt = '', cadrage = '50% 50%', cadrageMobile, sizes = '100vw', priorite = false, classe = '', ratio, legende, attrs = '' } = {}) {
      const tailles = largeurs(nom);
      const mobiles = largeurs(`${nom}-mobile`);
      let src = `/assets/images/${nom}.webp`, dims = null;
      if (tailles.length) {
        const milieu = tailles.find((w) => w >= 1280) || tailles[tailles.length - 1];
        src = `/assets/images/${nom}-${milieu}.webp`;
        dims = dimensions(join(racine, src));
      } else {
        const trouve = ['webp', 'jpg', 'png', 'svg'].map((e) => `assets/images/${nom}.${e}`).find((p) => existsSync(join(racine, p)));
        if (trouve) { src = '/' + trouve; dims = dimensions(join(racine, trouve)); } else erreurs.push(`Image introuvable : ${nom}`);
      }
      const srcset = (n, ws) => ws.map((w) => `/assets/images/${n}-${w}.webp ${w}w`).join(', ');
      const grok = nom.startsWith('grok/') || nom.includes('/grok/');
      const style = `--cadrage:${cadrage}` + (ratio ? `;aspect-ratio:${ratio}` : '') + (cadrageMobile ? `;--cadrage-mobile:${cadrageMobile}` : '');
      return html`<figure class="media ${classe}"${grok ? brut(' data-grok') : ''}${brut(attrs ? ' ' + attrs : '')} style="${style}">
  <picture>${mobiles.length ? html`<source media="(max-width: 760px) and (orientation: portrait)" srcset="${srcset(`${nom}-mobile`, mobiles)}" sizes="${sizes}">` : ''}
    <img src="${src}"${tailles.length ? html` srcset="${srcset(nom, tailles)}" sizes="${sizes}"` : ''} alt="${alt}"${dims ? brut(` width="${dims.largeur}" height="${dims.hauteur}"`) : ''} ${brut(priorite ? 'fetchpriority="high" loading="eager"' : 'loading="lazy"')} decoding="async">
  </picture>${grok ? html`<figcaption class="mention-ia">${brutTexte('commun.mentionIa')}</figcaption>` : ''}${legende ? html`<figcaption class="media-legende">${legende}</figcaption>` : ''}
</figure>`;
    },
  };
  c.alternatives = (cle) => (pages[cle].langues || langues).map((x) => ({ l: x, url: cheminPage(cle, x) }));
  return c;
}

/* 4. Écriture des pages. */
const critiqueCss = readFileSync(join(racine, 'source/critique/critique.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim();
const critiqueJs = readFileSync(join(racine, 'source/critique/critique.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\n\s*/g, '\n').trim();
/* --ouverture-fond (panneau de l'intro) et --menu-fond sont facultatifs : couleur du voile et du fond par défaut. */
const couleurs = `:root{--fond:${site.couleurs.fond};--texte:${site.couleurs.texte};--voile-fond:${site.couleurs.voile}`
  + (site.couleurs.ouverture ? `;--ouverture-fond:${site.couleurs.ouverture}` : '')
  + (site.couleurs.menu ? `;--menu-fond:${site.couleurs.menu}` : '') + '}';

/* Tout est produit en mémoire d'abord : s'il manque un texte ou une image, aucune page n'est écrite. */
const aEcrire = [];
for (const m of modules) {
  for (const l of m.meta.langues) {
    const c = contexte(l, m.meta);
    c.critique = { css: couleurs + critiqueCss, js: critiqueJs };
    const contenu = m.default(c);
    const page = commun.page(c, contenu);
    aEcrire.push([fichierPage(m.meta.cle, l), texteBrut(page).replace(/\n\s*\n/g, '\n')]);
    if (partage && m.meta.partage !== false) aEcrire.push([`_partage/${m.meta.cle}-${l}.html`, texteBrut(partage.page(c))]);
  }
}
if (erreurs.length) {
  console.error('\nÉCHEC de la génération, aucune page écrite :\n- ' + [...new Set(erreurs)].join('\n- '));
  process.exit(1);
}
/* Le mode connecté (v7.9.0) : par défaut, rien. Avec JH_API (par exemple JH_API=/api), chaque page reçoit l'adresse de
   l'API : la page Réserver et l'espace parlent alors au serveur (voir _exploitation/mise-en-service.md). C'est une
   bascule : elle ne se fait jamais toute seule, et jamais sans un serveur qui répond à cette adresse. */
const API = (process.env.JH_API || '').trim(), ENVIRONNEMENT = (process.env.JH_ENV || 'recette').trim();
if (API && !/^(\/[a-z0-9/_-]*|https:\/\/[a-z0-9.-]+(\/[a-z0-9/_-]*)?)$/i.test(API)) { console.error(`JH_API mal formée : ${API}`); process.exit(1); }
const connecter = (f, contenu) => (API && f.endsWith('.html') && !f.startsWith('_partage/') ? String(contenu).replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta name="jh-api" content="${API}">\n<meta name="jh-environnement" content="${ENVIRONNEMENT}">`) : contenu);
if (API) console.log(`\nMODE CONNECTÉ : les pages appelleront l'API « ${API} » (environnement « ${ENVIRONNEMENT} »). À ne publier qu'avec un serveur en service.\n`);
const ecrites = [];
for (const [f, contenu] of aEcrire) {
  mkdirSync(dirname(join(racine, f)), { recursive: true });
  writeFileSync(join(racine, f), connecter(f, contenu));
  if (!f.startsWith('_partage/')) ecrites.push(f);
}

/* 4 bis. v7.22.0 : la feuille de style des pages publiques, tirée de site.css sans les règles propres à l'espace
   (voir outils/scinder-css.mjs). Elle n'est jamais écrite à la main : site.css reste la source. */
{ const source = readFileSync(join(racine, 'assets/css/site.css'), 'utf8'), compte = { gardees: 0, retirees: 0 }, publique = partPublique(source, compte);
  if ((publique.match(/{/g) || []).length !== (publique.match(/}/g) || []).length || compte.retirees < 1000 || compte.gardees < 2000) erreurs.push(`Feuille publique suspecte : ${compte.gardees} règles gardées, ${compte.retirees} retirées`);
  else writeFileSync(join(racine, 'assets/css/site-public.css'), publique); }

/* 5. Numéro de version identique dans tous les import JavaScript du site (?v=N). */
const parcourir = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? (f === 'vendor' ? [] : parcourir(p)) : p.endsWith('.js') ? [p] : [];
});
let modifies = 0;
for (const f of parcourir(join(racine, 'assets/js'))) {
  const avant = readFileSync(f, 'utf8');
  const apres = avant.replace(/((?:import|export)[^'"`;]*?from\s*|import\s*\(\s*|import\s+)(['"])(\.{1,2}\/[^'"]+?\.js)(?:\?v=[^'"]*)?\2/g,
    (_, debut, q, chemin) => `${debut}${q}${chemin}?v=${v}${q}`);
  if (apres !== avant) { writeFileSync(f, apres); modifies++; }
}

if (erreurs.length) {
  console.error('\nÉCHEC de la génération :\n- ' + [...new Set(erreurs)].join('\n- '));
  process.exit(1);
}
console.log(`OK : ${ecrites.length} pages écrites (version ${v}), ${modifies} fichiers JavaScript mis à la version ${v}.`);
console.log(ecrites.map((f) => '  ' + f).join('\n'));
