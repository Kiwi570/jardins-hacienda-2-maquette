/* À emporter (v7.5, reprise de la page « À emporter » de la maquette de référence du client) : les incontournables des fêtes
   du chef, leurs prix, le panier (quantités, total, pastille flottante), le jour de retrait du 5 au 31 décembre calculé sur les
   vrais horaires d'ouverture (jours fermés grisés, midi ou soir selon le jour), commande simulée.
   Effet propre : à l'ajout, une pastille s'envole du produit vers la commande.
   v7.5.8 · Les produits en vitrine sous cloches de verre (reprise de la vitrine de la maquette Lemoy) : chaque plat dessiné en
   illustration (pas de photo détourée des produits pour l'instant), la cloche se soulève au survol, s'ouvre au toucher, et
   la vapeur monte des plats chauds. Dessins et cloche : source/gabarits/cloches.svg.
   v7.5.11 · Le tiroir de la commande : à chaque ajout (ou depuis la pastille), la commande s'ouvre dans un panneau à droite
   (dialog modal : Échap, clic à côté, focus gardé dedans puis rendu) ; le plat s'envole de sa cloche jusqu'à sa ligne.
   v7.5.12 · La commande se termine dans le panneau, en trois étapes (commande, retrait, coordonnées) : le formulaire de la
   section « Le retrait » y est déplacé au chargement (sans JavaScript, il reste dans la page).
   v7.5.13 · Nouvelle ouverture : « la ronde des cloches ». Sur une scène sombre et dorée, les plats sous leurs cloches tournent
   lentement en cercle ; celle de devant soulève son verre et dit le nom et le prix ; flèches, clic sur une cloche pour la faire
   venir, clic sur celle de devant pour la retrouver dans la vitrine. Animations réduites : la ronde ne tourne pas seule. */
import { readFileSync, existsSync } from 'node:fs';
import { html, brut } from '../../outils/gabarit.mjs';
import { baseRetraits } from '../gabarits/retraits.mjs';

export const page = { cle: 'a-emporter', fichier: 'a-emporter', theme: 'nuit', imagePartage: 'vraie/plat-cheminee-1280.webp', modules: [] };

const CLOCHES = readFileSync(new URL('../gabarits/cloches.svg', import.meta.url), 'utf8');
const CHAUDS = new Set(['escargots', 'tourte-escargots', 'tourte-grenouilles', 'pate-lorrain']);
const VAPEUR = '<svg class="emp-cloche__vapeur" viewBox="0 56 400 374" aria-hidden="true"><g fill="none" stroke="#fff" stroke-linecap="round" stroke-width="5" filter="url(#pl-flou-l)"><path class="vapeur vapeur--1" d="M168 296C158 276 180 262 170 242C160 222 182 208 174 188"/><path class="vapeur vapeur--2" d="M204 290C194 270 216 256 206 236C196 216 218 202 210 182"/><path class="vapeur vapeur--3" d="M240 298C230 278 252 264 242 244C232 224 254 210 246 190"/></g></svg>';
/* Les plats en image (Grok, détourés par outils/detourer-plats.py) quand ils existent, sinon le dessin. */
const photoPlat = (id) => existsSync(new URL(`../../assets/images/grok/traiteur/${id}-800.webp`, import.meta.url));
const couche = (cls, id) => `<svg class="emp-cloche__${cls}" viewBox="0 56 400 374" aria-hidden="true"><use href="#${id}" width="400" height="430"/></svg>`;

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const euros = (n) => `${String(n).replace('.', ',')}\u00a0€`;

/* Services ouverts un jour donné, d'après donnees/horaires.json : midi (créneau qui commence avant 15 h), soir (à partir de 18 h). */
function services(horaires, iso) {
  const jour = JOURS[new Date(`${iso}T12:00:00Z`).getUTCDay()];
  const creneaux = horaires.adresses[0].semaine[jour] || [];
  return { midi: creneaux.some((c) => c.slice(0, 5) < '15:00'), soir: creneaux.some((c) => c.slice(0, 5) >= '18:00') };
}

function calendrier(c, E) {
  const [a, m] = E.debut.split('-').map(Number);
  const decalage = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7;
  const nbJours = new Date(Date.UTC(a, m, 0)).getUTCDate();
  const d0 = +E.debut.slice(8), d1 = +E.fin.slice(8);
  const cases = [];
  for (let i = 0; i < decalage; i++) cases.push(html`<span class="emp-jour emp-jour--vide" aria-hidden="true"></span>`);
  for (let j = 1; j <= nbJours; j++) {
    const iso = `${a}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
    const s = services(c.donnees.horaires, iso);
    const libelle = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
    if (j < d0 || j > d1) cases.push(html`<span class="emp-jour emp-jour--hors" aria-hidden="true"><span>${j}</span></span>`);
    else if (!s.midi && !s.soir) cases.push(html`<span class="emp-jour emp-jour--ferme" aria-hidden="true" title="${c.s('emporter.ferme')}"><span>${j}</span></span>`);
    else cases.push(html`<label class="emp-jour"><input type="radio" name="jour" value="${iso}" data-libelle="${libelle}" data-midi="${s.midi ? 1 : 0}" data-soir="${s.soir ? 1 : 0}"><span>${j}</span><span class="visuellement-cache">${libelle}</span></label>`);
  }
  return html`<fieldset class="emp-calendrier" data-emp-calendrier data-visuel>
    <legend>${c.t('emporter.jour')} <span class="emp-calendrier__mois">${c.t('emporter.mois')}</span></legend>
    <div class="emp-calendrier__tete" aria-hidden="true">${c.s('emporter.joursSemaine').split(' ').map((n) => html`<span>${n}</span>`)}</div>
    <div class="emp-calendrier__jours">${cases}</div>
  </fieldset>`;
}

/* v7.5.15 · « Le calendrier du retrait » : du 5 au 31 décembre, une case par jour comme un calendrier de l'Avent. Les portes
   s'ouvrent en cascade quand le calendrier arrive à l'écran : derrière, le midi, le soir ou « Fermé », d'après les horaires.
   Un jour ouvert touché devient le jour de retrait de la commande (le même choix que dans le panneau). Sans JavaScript, les
   portes sont ouvertes. */
function avent(c, E) {
  const [a, m] = E.debut.split('-').map(Number);
  const d0 = +E.debut.slice(8), d1 = +E.fin.slice(8);
  const court = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', timeZone: 'UTC' });
  const long = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const cases = [];
  for (let j = d0, i = 0; j <= d1; j++, i++) {
    const iso = `${a}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
    const date = new Date(`${iso}T12:00:00Z`);
    const s = services(c.donnees.horaires, iso);
    const libres = [s.midi && c.s('emporter.midi'), s.soir && c.s('emporter.soir')].filter(Boolean);
    const sem = court.format(date).replace('.', '');
    const tete = html`<span class="avent__date"><span class="avent__sem">${sem}</span><span class="avent__jour">${j}</span></span>`;
    const porte = html`<span class="avent__porte" aria-hidden="true" data-superpose><span class="avent__porte-num">${j}</span></span>`;
    if (!libres.length) cases.push(html`<li class="avent__case est-ferme" style="--i:${i}"><span class="avent__cellule" role="img" aria-label="${c.s('emporter.aventLabelFerme', { jour: long.format(date) })}">${tete}<span class="avent__services"><span class="avent__ferme">${c.t('emporter.aventFerme')}</span></span>${porte}</span></li>`);
    else cases.push(html`<li class="avent__case" style="--i:${i}"><button type="button" class="avent__cellule" data-avent-jour="${iso}" aria-pressed="false"><span class="visuellement-cache">${c.s('emporter.aventLabel', { jour: long.format(date), moments: libres.map((x) => (c.s('emporter.aventLe') + ' ' + x.toLowerCase())).join(' ' + c.s('emporter.aventOu') + ' ') })}. </span>${tete}<span class="avent__services">${libres.map((x) => html`<span class="avent__service">${x}</span>`)}</span><span class="avent__votre">${c.t('emporter.aventVotre')}</span>${porte}</button></li>`);
  }
  return html`<section class="avent" id="calendrier" aria-labelledby="avent-titre" data-avent data-choisi="${c.s('emporter.aventChoisi')}" data-ou="${c.s('emporter.aventOu')}" data-le="${c.s('emporter.aventLe')}">
  <div class="conteneur">
    <div class="avent__tete">
      <div>
        <p class="surtitre">${c.t('emporter.aventSur')}</p>
        <h2 id="avent-titre" class="avent__titre" data-anime="lignes">${c.t('emporter.aventTitre')} <em>${c.t('emporter.aventTitre2')}</em></h2>
      </div>
      <div class="avent__intro">
        <p>${c.t('emporter.aventTexte')}</p>
        <p class="avent__choix" data-avent-choix aria-live="polite">${c.t('emporter.aventAucun')}</p>
        <p><a class="bouton" href="#produits" data-sans-transition>${c.t('emporter.aventSuite')}</a></p>
      </div>
    </div>
    <div class="avent__mur" data-visuel>
      <ol class="avent__cases" data-effet="avent">${cases}</ol>
    </div>
    <p class="avent__note" data-avent-note role="status" hidden></p>
  </div>
</section>`;
}

export default (c) => {
  const E = c.donnees.emporter;
  const textes = { articles: c.s('emporter.articles'), annonce: c.s('emporter.annonce'), moins: c.s('emporter.moins'), plus: c.s('emporter.plus'), retrait: c.s('emporter.retraitResume'), retraitPanier: c.s('emporter.retraitPanier'), retraitAChoisir: c.s('emporter.retraitAChoisir'), midi: c.s('emporter.midi').toLowerCase(), soir: c.s('emporter.soir').toLowerCase(), recap: c.s('emporter.recap'), simule: c.s('emporter.simule'), ajoute: c.s('emporter.ajoute'), ajouter: c.s('emporter.ajouter'), tiroirAjoute: c.s('emporter.tiroirAjoute'), tiroirNombre: c.s('emporter.tiroirNombre'), tiroirNombreUn: c.s('emporter.tiroirNombreUn'), tiroirRetirer: c.s('emporter.tiroirRetirer'), tiroirRetirerTexte: c.s('emporter.tiroirRetirerTexte'), tiroirUnite: c.s('emporter.tiroirUnite'), tiroirKg: c.s('emporter.tiroirKg'),
    /* v7.14.0 : chaque produit porte son offre du catalogue, sa quantité minimale et son pas ; les libellés pour reconstruire une fiche. */
    produits: Object.fromEntries(E.produits.map((p) => [p.id, { nom: p.nom, prix: p.prix, unite: p.unite, vignette: photoPlat(p.id) ? `/assets/images/grok/traiteur/${p.id}-480.webp` : null, offre: `emporter-${p.id}`, min: p.unite === 'kg' ? 0.5 : 1, pas: p.unite === 'kg' ? 0.5 : 1 }])),
    /* v7.14.1 : de quoi redessiner les deux calendriers quand la période des retraits change. */
    calendrier: { ferme: c.s('emporter.ferme'), midi: c.s('emporter.midi'), soir: c.s('emporter.soir'), aventFerme: c.s('emporter.aventFerme'), aventLabel: c.s('emporter.aventLabel'), aventLabelFerme: c.s('emporter.aventLabelFerme'), aventVotre: c.s('emporter.aventVotre'), tiroirRetrait: c.s('emporter.tiroirRetrait'), choisirJour: c.s('emporter.choisirJour') },
    unites: { piece: 'la pièce', kg: 'le kg', formule: 'la formule' }, soulever: c.s('emporter.soulever', { nom: '{nom}' }), ajouterA: c.s('emporter.ajouterA', { nom: '{nom}' }), illustration: c.s('emporter.illustration', { nom: '{nom}' }), poidsDe: c.s('emporter.poidsDe', { nom: '{nom}' }), rondeVoir: c.s('emporter.rondeVoir', { nom: '{nom}' }) };
  const ronde = E.produits.filter((p) => photoPlat(p.id));
  const jourLong = (iso) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
  return html`
<section class="ouv-traiteur" id="debut" aria-labelledby="traiteur-h1" data-ronde>
  <div class="conteneur ouv-traiteur__grille">
    <div class="ouv-traiteur__contenu">
      <p class="surtitre">${c.t('emporter.heroSur')}</p>
      <h1 id="traiteur-h1" class="ouv-traiteur__titre" data-iris-centre>${c.t('emporter.heroTitre')} <em>${c.t('emporter.heroTitre2')}</em></h1>
      <p class="ouv-traiteur__texte">${c.t('emporter.texte')}</p>
      <p class="ouv-traiteur__actions"><a class="bouton" href="#produits" data-action-principale data-sans-transition>${c.t('emporter.action')}</a></p>
      <p class="ouv-traiteur__info" data-info-cle>${c.t('emporter.info')}</p>
    </div>
    <div class="ouv-traiteur__scene" data-ronde-scene>
      <div class="ronde" role="group" aria-roledescription="${c.s('emporter.rondeRole')}" aria-label="${c.s('emporter.rondeLabel')}" data-grok data-superpose data-effet="ronde">
        <span class="mention-ia ronde__mention">${c.t('commun.mentionIa')}</span>
        <span class="ronde__halo" aria-hidden="true"></span>
        <span class="ronde__sol" aria-hidden="true"></span>
        ${ronde.map((p, i) => html`<div class="ronde__cloche${i === 0 ? ' est-devant' : ''}" data-ronde-i="${i}" data-id="${p.id}" data-nom="${p.nom}" data-prix="${euros(p.prix)}${p.unite === 'kg' ? ' ' + c.s('emporter.parKg') : ''}" data-num="${String(E.produits.indexOf(p) + 1).padStart(2, '0')}">
          <div class="emp-cloche ronde__verre">
            ${brut(couche('fond', 'cl-assiette') + couche('ombre', 'cl-pied') + couche('arriere', 'cl-arriere'))}
            <img class="emp-cloche__plat emp-cloche__plat--photo" src="/assets/images/grok/traiteur/${p.id}-800.webp" srcset="/assets/images/grok/traiteur/${p.id}-480.webp 480w, /assets/images/grok/traiteur/${p.id}-800.webp 800w" sizes="(max-width: 860px) 60vw, 24vw" alt="" ${brut(i === 0 ? 'fetchpriority="high"' : 'loading="lazy"')} decoding="async">
            ${brut(couche('dome', 'cl-verre'))}
          </div>
          <button type="button" class="ronde__bouton" data-ronde-bouton aria-label="${c.s('emporter.rondeVoir', { nom: p.nom })}"></button>
        </div>`)}
      </div>
      <p class="ronde__legende" aria-hidden="true"><span class="ronde__num" data-ronde-num></span><span class="ronde__nom" data-ronde-nom></span><span class="ronde__prix" data-ronde-prix></span></p>
      <p class="ronde__commandes"><button type="button" class="ronde__fleche" data-ronde-prec aria-label="${c.s('emporter.rondePrec')}"><span aria-hidden="true">‹</span></button><button type="button" class="ronde__fleche" data-ronde-suiv aria-label="${c.s('emporter.rondeSuiv')}"><span aria-hidden="true">›</span></button></p>
    </div>
  </div>
</section>

<section class="emp-produits emp-vitrine" id="produits" aria-labelledby="produits-titre">
  ${brut(CLOCHES)}
  <div class="conteneur">
    <div class="emp-produits__tete">
      <div>
        <p class="surtitre">${c.t('emporter.produitsSur')}</p>
        <h2 id="produits-titre" data-anime="lignes">${c.t('emporter.produitsTitre')}</h2>
        <p class="emp-vitrine__chapeau">${c.t('emporter.vitrineChapeau')}</p>
      </div>
      <p class="emp-produits__note">${c.t('emporter.allergenes')}</p>
    </div>
    <p class="emp-memoire" data-emp-memoire role="status" tabindex="-1" hidden></p>
    <ul class="emp-produits__grille" data-anime="cascade" data-effet="emporter">
      ${E.produits.map((p, i) => html`<li class="emp-produit" data-produit="${p.id}">
        <div class="emp-cloche" data-emp-cloche data-superpose>
          ${brut(couche('fond', 'cl-assiette') + couche('ombre', 'cl-pied') + couche('arriere', 'cl-arriere'))}
          ${photoPlat(p.id)
            ? html`<img class="emp-cloche__plat emp-cloche__plat--photo" src="/assets/images/grok/traiteur/${p.id}-800.webp" srcset="/assets/images/grok/traiteur/${p.id}-480.webp 480w, /assets/images/grok/traiteur/${p.id}-800.webp 800w" sizes="(max-width: 860px) 46vw, 22vw" alt="${c.s('emporter.illustration', { nom: p.nom })}" loading="lazy" decoding="async">`
            : html`<svg class="emp-cloche__plat" viewBox="0 56 400 374" role="img" aria-label="${c.s('emporter.illustration', { nom: p.nom })}"><use href="#pl-${p.id}" width="400" height="430"/></svg>`}
          ${brut((CHAUDS.has(p.id) ? VAPEUR : '') + couche('dome', 'cl-verre'))}
          ${photoPlat(p.id) ? html`<span class="mention-ia emp-cloche__mention">${c.t('commun.mentionIa')}</span>` : ''}
          <button type="button" class="emp-cloche__verre" aria-pressed="false" aria-label="${c.s('emporter.soulever', { nom: p.nom })}"></button>
        </div>
        <div class="emp-produit__corps">
          <p class="emp-produit__num">N° ${String(i + 1).padStart(2, '0')}</p>
          <h3 class="emp-produit__nom">${p.nom}</h3>
          <p class="emp-produit__meta"><span class="emp-produit__prix">${euros(p.prix)}</span><small data-emp-unite>${p.unite === 'kg' ? c.t('emporter.parKg') : 'la pièce'}</small></p>
          <p class="emp-produit__texte">${p.texte}</p>
          <p class="emp-produit__bas">
            ${p.unite === 'kg' ? html`<label class="emp-produit__poids"><span class="visuellement-cache">${c.s('emporter.poidsDe', { nom: p.nom })}</span><select data-poids>${[0.5, 1, 1.5, 2].map((k) => html`<option value="${k}"${k === 1 ? brut(' selected') : ''}>${String(k).replace('.', ',')} kg</option>`)}</select></label>` : ''}
            <button type="button" class="emp-ajout" data-ajouter="${p.id}" aria-label="${c.s('emporter.ajouterA', { nom: p.nom })}"><span class="emp-ajout__plus" aria-hidden="true"></span><span data-ajouter-texte>${c.t('emporter.ajouter')}</span></button>
          </p>
        </div>
      </li>`)}
    </ul>
  </div>
</section>

${avent(c, E)}

<section class="emp-commande" id="commande" aria-labelledby="commande-titre">
  <div class="conteneur emp-commande__grille">
    <form class="emp-form" id="emp-commande-form" data-emp-form action="#commande" novalidate>
      <div class="emp-form__intro">
        <p class="surtitre">${c.t('emporter.commandeSur')}</p>
        <h2 id="commande-titre" data-anime="lignes">${c.t('emporter.retraitTitre')}</h2>
      </div>
      <div class="emp-form__etape" data-form-etape="retrait">
      <p class="emp-form__texte">${c.t('emporter.retraitTexte')}</p>
      ${calendrier(c, E)}
      <p class="emp-form__note emp-form__sans-retrait" data-emp-sans-retrait role="status" hidden></p>
      <p class="emp-form__erreur" data-erreur="jour" hidden>${c.t('emporter.choisirJour')}</p>
      <fieldset class="emp-form__moment" data-emp-moment>
        <legend>${c.t('emporter.moment')}</legend>
        <label class="puce"><input type="radio" name="moment" value="midi" disabled><span>${c.t('emporter.midi')}</span></label>
        <label class="puce"><input type="radio" name="moment" value="soir" disabled><span>${c.t('emporter.soir')}</span></label>
      </fieldset>
      <p class="emp-form__erreur" data-erreur="moment" hidden>${c.t('emporter.choisirMoment')}</p>
      <p class="emp-form__note" data-emp-creneau-note role="status" hidden></p>
      </div>
      <div class="emp-form__etape" data-form-etape="coordonnees">
      <fieldset class="emp-form__coord">
        <legend>${c.t('emporter.coordonnees')}</legend>
        <label><span>${c.t('emporter.prenom')}</span><input name="prenom" autocomplete="given-name" required></label>
        <label><span>${c.t('emporter.nom')}</span><input name="nom" autocomplete="family-name" required></label>
        <label><span>${c.t('emporter.telephone')}</span><input name="tel" type="tel" autocomplete="tel" required></label>
        <label><span>${c.t('emporter.email')}</span><input name="email" type="email" autocomplete="email"></label>
        <label class="emp-form__remarque"><span>Une remarque <small>facultatif</small></span><textarea name="remarque" rows="2" maxlength="300"></textarea></label>
      </fieldset>
      <div class="emp-form__relecture" data-emp-relecture hidden></div>
      <p class="emp-form__erreur" data-erreur="controle" role="alert" tabindex="-1" hidden></p>
      <p class="emp-form__note">${c.t('emporter.donnees')} ${c.t('emporter.paiement')}</p>
      <p class="emp-form__erreur" data-erreur="panier" hidden>${c.t('emporter.choisirProduit')}</p>
      <button type="submit" class="bouton emp-form__envoyer">${c.t('emporter.valider')}</button>
      </div>
      <div class="emp-form__merci" data-emp-merci role="status" tabindex="-1" hidden></div>
    </form>
    <aside class="emp-panier" data-emp-panier aria-labelledby="panier-titre">
      <h2 id="panier-titre" class="emp-panier__titre">${c.t('emporter.panierTitre')}</h2>
      <p class="emp-panier__vide" data-panier-vide>${c.t('emporter.panierVide')}</p>
      <ul class="emp-panier__lignes" data-panier-lignes></ul>
      <p class="emp-panier__total"><span>${c.t('emporter.total')}</span><strong data-panier-total>0 €</strong></p>
      <p class="emp-panier__retrait" data-panier-retrait>${c.t('emporter.retraitAChoisir')}</p>
    </aside>
  </div>
</section>

<a class="emp-pastille" href="#commande" data-emp-pastille data-sans-transition hidden aria-label="${c.s('emporter.pastille')}"><span class="emp-pastille__nombre" data-pastille-nombre>0</span><span data-pastille-total>0 €</span></a>
<dialog class="emp-tiroir" data-emp-tiroir aria-labelledby="tiroir-titre">
  <div class="emp-tiroir__voile" data-tiroir-fermer aria-hidden="true"></div>
  <div class="emp-tiroir__panneau">
    <div class="emp-tiroir__tete">
      <button type="button" class="emp-tiroir__retour" data-tiroir-retour aria-label="${c.s('emporter.tiroirRetour')}"><span aria-hidden="true">←</span></button>
      <div>
        <h2 id="tiroir-titre" class="emp-tiroir__titre" tabindex="-1" data-tiroir-titre data-panier="${c.s('emporter.panierTitre')}" data-retrait="${c.s('emporter.retraitTitre')}" data-coordonnees="${c.s('emporter.coordonnees')}" data-merci="${c.s('emporter.tiroirMerciTitre')}">${c.t('emporter.panierTitre')}</h2>
        <p class="emp-tiroir__nombre" data-tiroir-nombre></p>
      </div>
      <button type="button" class="emp-tiroir__fermer" data-tiroir-fermer autofocus aria-label="${c.s('emporter.tiroirFermer')}"><span aria-hidden="true">×</span></button>
    </div>
    <ol class="emp-tiroir__fil" aria-label="${c.s('emporter.tiroirEtapes')}">
      <li data-fil="panier"><span>1</span>${c.t('emporter.tiroirFilCommande')}</li>
      <li data-fil="retrait"><span>2</span>${c.t('emporter.tiroirFilRetrait')}</li>
      <li data-fil="coordonnees"><span>3</span>${c.t('emporter.tiroirFilCoordonnees')}</li>
    </ol>
    <p class="emp-tiroir__ajoute" data-tiroir-ajoute role="status" hidden></p>
    <div class="emp-tiroir__defile" data-defilable>
      <div class="emp-tiroir__vue" data-vue="panier">
        <ul class="emp-tiroir__lignes" data-tiroir-lignes></ul>
        <p class="emp-tiroir__vide" data-tiroir-vide hidden>${c.t('emporter.panierVide')}</p>
      </div>
      <div class="emp-tiroir__vue" data-vue="formulaire" data-tiroir-form></div>
    </div>
    <div class="emp-tiroir__pied">
      <p class="emp-tiroir__total"><span>${c.t('emporter.total')}</span><strong data-tiroir-total>0 €</strong></p>
      <p class="emp-tiroir__retrait" data-tiroir-retrait data-defaut="${c.s('emporter.tiroirRetrait', { debut: jourLong(E.debut), fin: jourLong(E.fin) })}">${c.s('emporter.tiroirRetrait', { debut: jourLong(E.debut), fin: jourLong(E.fin) })}</p>
      <a class="bouton emp-tiroir__valider" href="#commande" data-tiroir-valider data-pied="panier" data-sans-transition>${c.t('emporter.tiroirValider')}</a>
      <button type="button" class="bouton emp-tiroir__valider" data-tiroir-suite data-pied="retrait">${c.t('emporter.tiroirSuite')}</button>
      <button type="submit" form="emp-commande-form" class="bouton emp-tiroir__valider" data-pied="coordonnees">${c.t('emporter.valider')}</button>
      <button type="button" class="emp-tiroir__continuer" data-tiroir-fermer data-pied="panier merci">${c.t('emporter.tiroirContinuer')}</button>
    </div>
  </div>
</dialog>
<p class="visuellement-cache" aria-live="polite" data-emp-annonce></p>
<script type="application/json" data-emporter-base>${brut(JSON.stringify({ produits: E.produits.map((p) => ({ id: p.id, nom: p.nom, texte: p.texte, prix: p.prix, unite: p.unite })), ...baseRetraits(c) }).replace(/</g, '\\u003c'))}</script>
<script type="application/json" data-emp-textes>${brut(JSON.stringify(textes).replace(/</g, '\\u003c'))}</script>
`;
};
