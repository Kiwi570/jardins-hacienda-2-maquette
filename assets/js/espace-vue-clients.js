/* La rubrique « Clients » (v7.10.0) : la liste de tous les clients que l'espace connaît, une recherche, et la même
   fiche que partout ailleurs (espace-vue-client.js) quand on touche un nom. La liste vient de espace-clients.js :
   réservations, demandes et notes de la maison. Deux personnes ne sont réunies que par leur téléphone. */
import { fmt, heure, pluriel, typo, ajouter } from './espace-regles.js?v=7';
import { correspond } from './espace-recherche.js?v=7';
import { initiales } from './espace-clients.js?v=7';

const FILTRES = [['tous', 'Tous'], ['venir', 'Attendus bientôt'], ['habitues', 'Habitués'], ['demandes', 'Avec une demande']];

export function creerClients(X) {
  const { root, $, e, A, etat } = X;
  etat.rechercheClients = ''; etat.filtreClients = 'tous';
  const jour = (iso) => (iso === A.iso ? 'aujourd\'hui' : fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' }));
  /* v7.36.0 : ce que l'on sait de la suite, fait par fait, chacun dans une pastille à sa couleur (ce soir, à venir, déjà venu, une demande, à clarifier). */
  const fait = (genre, texte) => `<span class="esp-fait esp-fait--${genre}">${texte}</span>`;

  function lignes() {
    const tous = X.clients(), q = etat.rechercheClients.trim();
    const l = tous.filter((c) => (etat.filtreClients === 'venir' ? c.aVenir > 0 : etat.filtreClients === 'habitues' ? c.habitue : etat.filtreClients === 'demandes' ? c.demandes.length > 0 : true) && (q.length < 2 || correspond(q, c.nom, c.telephone)));
    if (!tous.length) return { n: 0, html: '<p class="esp-vide" data-vide="personnes">Aucun client pour l\'instant. Ils apparaîtront ici avec les premières réservations et les premières demandes.</p>' };
    if (!l.length) return { n: 0, html: `<p class="esp-vide" data-vide="personnes">Aucun client ne correspond${q.length >= 2 ? ` à « ${e(q)} »` : ' à ce filtre'}. <button type="button" class="esp-lien" data-clients-tout>Voir tous les clients</button></p>` };
    return { n: l.length, html: `<ul class="esp-clients">${l.map((c) => `<li class="esp-cli">
        ${((i) => `<span class="esp-initiales esp-initiales--${i.teinte}" aria-hidden="true">${e(i.lettres)}</span>`)(initiales(c.nom))}
        <button type="button" class="esp-cli__nom esp-client" data-client="${e(c.cle)}" aria-haspopup="dialog" aria-label="${e(c.nom)}, ouvrir sa fiche">${e(c.nom)}</button>
        <span class="esp-cli__tel">${c.telephone ? e(c.telephone) : '<span class="esp-cli__sans">Sans téléphone</span>'}</span>
        <span class="esp-cli__marques">${c.habitue ? '<span class="esp-habitue">Habitué</span>' : ''}${c.allergies.length ? `<span class="esp-pastille esp-pastille--a-confirmer">Allergie : ${e(c.allergies.join(', '))}</span>` : ''}${c.exemple ? '<span class="esp-source">Exemple</span>' : ''}${c.semblables.length ? `<span class="esp-source esp-source--verifier">Même nom que ${c.semblables.length > 1 ? `${c.semblables.length} autres fiches` : 'une autre fiche'} : à vérifier</span>` : ''}</span>
        <span class="esp-cli__suite">${[c.aClarifier.length ? fait('alerte', `Attendu ${e(jour(c.aClarifier[0].date))} à ${heure(c.aClarifier[0].heure)}, heure passée : à clarifier`) : '', c.prochaine ? fait(c.prochaine.date === A.iso ? 'jour' : 'venir', `Prochaine venue ${e(jour(c.prochaine.date))} à ${heure(c.prochaine.heure)}${c.prochaine.statut === 'a-confirmer' ? ' (à confirmer)' : ''}`) : c.derniere ? fait('passe', `Dernière venue ${e(jour(c.derniere.date))}`) : '', c.demandes.length ? fait('demande', pluriel(c.demandes.length, 'demande')) : ''].filter(Boolean).join(' ') || 'Pas de réservation dans l\'agenda'}</span>
      </li>`).join('')}</ul>` };
  }
  /* v7.28.0 : le total est dans la bande ; sous elle, le compte ne parle que lorsqu'un filtre ou une recherche réduit la liste. */
  const compte = (n, total) => (n && (etat.filtreClients !== 'tous' || etat.rechercheClients.trim().length >= 2) ? `${pluriel(n, 'client')} sur ${total}` : '');
  function rendre() {
    const r = lignes(), tous = X.clients(), total = tous.length;
    /* v7.28.0 : la bande de la rubrique. Le nombre de clients en titre, la période et le mode d'emploi, la recherche, les
       quatre filtres en tuiles avec leur compte (la fabrique de tuiles est celle d'Offres). L'explication est écrite deux
       fois, dans la bande et dessous : la feuille de style n'en montre qu'une (dessous au téléphone). */
    const nDe = { tous: total, venir: tous.filter((c) => c.aVenir > 0).length, habitues: tous.filter((c) => c.habitue).length, demandes: tous.filter((c) => c.demandes.length > 0).length };
    const aide = total ? `Sur la période affichée, du ${e(fmt(ajouter(A.iso, -7), { day: 'numeric', month: 'long' }))} au ${e(fmt(ajouter(A.iso, 28), { day: 'numeric', month: 'long' }))} : dans l'agenda, les demandes et vos notes. Touchez un nom pour ouvrir sa fiche.` : 'Les clients de vos réservations et de vos demandes.';
    X.corps('clients').innerHTML = typo(`
      <header class="esp-bande esp-bande--clients" data-bande="clients">
        <div class="esp-bande__texte"><p class="esp-bande__titre" data-clients-total>${total ? pluriel(total, 'client') : 'Vos clients'}</p><p class="esp-bande__aide esp-intro">${aide}</p></div>
        <p class="esp-champ esp-clients__champ"><label for="clients-recherche">Retrouver un client</label><input id="clients-recherche" type="search" data-clients-recherche value="${e(etat.rechercheClients)}" placeholder="Un nom ou un numéro de téléphone" autocomplete="off" enterkeyhint="search"></p>
        <div class="esp-filtres esp-filtres--tuiles esp-filtres--clients" role="group" aria-label="Filtrer les clients">${FILTRES.map(([id, nom]) => X.offres.tuile(`data-filtre-clients="${id}" aria-pressed="${id === etat.filtreClients}"`, nom, nDe[id], (n) => (n ? pluriel(n, 'client') : 'aucun client'))).join('')}</div>
      </header>
      <p class="esp-aide esp-intro esp-bande-aide-bas esp-bande-aide-bas--suite" data-bande-suite>${aide}</p>
      <p class="esp-clients__compte" role="status" aria-live="polite" data-clients-compte>${compte(r.n, total)}</p>
      <div data-clients-liste>${r.html}</div>
      <p class="esp-aide">Deux fiches au même nom ne sont jamais réunies d'office : seul un même téléphone (06… ou +33 6…) ou l'identifiant du client les rassemble.${X.ctx().exemples === false ? ' Les notes et allergies d\'une fiche restent pour l\'instant sur cet appareil.' : ''}</p>`);
  }
  /* La frappe ne redessine que la liste : le champ garde son curseur. */
  root.addEventListener('input', (ev) => { const c = ev.target.closest?.('[data-clients-recherche]'); if (!c) return; etat.rechercheClients = c.value; const r = lignes(); $('[data-clients-liste]', root).innerHTML = typo(r.html); $('[data-clients-compte]', root).textContent = compte(r.n, X.clients().length); });
  function clic(t) {
    const f = t.closest('[data-filtre-clients]'); if (f) { etat.filtreClients = f.dataset.filtreClients; X.rendre(); $(`[data-filtre-clients="${etat.filtreClients}"]`, root)?.focus({ preventScroll: true }); return true; }
    if (t.closest('[data-clients-tout]')) { etat.rechercheClients = ''; etat.filtreClients = 'tous'; X.rendre(); $('#clients-recherche', root)?.focus({ preventScroll: true }); return true; }
    return false;
  }
  return { rendre, clic };
}
