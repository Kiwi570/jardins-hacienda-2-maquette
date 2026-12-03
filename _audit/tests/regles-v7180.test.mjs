/* v7.18.0 · Des règles qui tiennent. Les six constats de fiabilité reçus le 26 novembre 2026 et reproduits le
   3 décembre (`_exploitation/suivi-constats-metier.md`) : chaque correction a ici son contrôle de non-retour. Aucune
   modification, correction ou annulation ne contourne les règles ; les décisions restent dans les règles communes.
   Données fictives. Le constat A6 (serveur) est contrôlé dans `serveur/tests/`. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { publier } from '../../assets/js/disponibilites.js';
import { appliquer, creerDepot } from '../../assets/js/espace-donnees.js';
import { histoires, resasDuJour } from '../../assets/js/espace-regles.js';
import { reglesAction, reglesAnnulation } from '../../assets/js/espace-garde.js';
import { planDuService, placeDe, cleSalle } from '../../assets/js/espace-salle.js';
import { pourUnPassage, resaDePassage } from '../../assets/js/espace-presence.js';
import { normaliser } from '../../assets/js/espace-demandes.js';
import { dossierDepuisDemande, idDossier, dossierDe, ressources, argsRetenue, etapeDe } from '../../assets/js/espace-receptions.js';
import { refusCommerce, commandeDe, preparation, engagements, disponibilite, resteAProduire, commerceDuClient, quantite } from '../../assets/js/commerce.js';
import { refusOffre } from '../../assets/js/espace-offres.js';
import { cleClient, telephonesPartages, normaliserTelephone } from '../../assets/js/espace-clients.js';

globalThis.document ||= { visibilityState: 'visible' };
const lire = (f) => JSON.parse(readFileSync(new URL(`../../donnees/${f}`, import.meta.url), 'utf8'));
const SALLE = lire('salle.json'), LIEUX = lire('receptions.json'), R = publier(lire('reservation.json'), lire('horaires.json').adresses[0]).reservation;
const AUJ = '2026-11-20' /* un vendredi : midi et soir ouverts */;
const ctx = (hm = '20:00', plus = {}) => ({ R, auj: AUJ, minute: +hm.slice(0, 2) * 60 + +hm.slice(3), maintenant: `${AUJ}T${hm}:00`, site: [], demandes: [], exceptions: [], ...plus });
function agir(S, nom, args, c = ctx()) { const r = reglesAction(c, S, SALLE, nom, args); if (r.refus) return { S, refus: r.refus, note: '' }; let e = appliquer(S, nom, args); for (const s of r.suites) e = appliquer(e, s.nom, s.args); return { S: e, refus: '', note: r.note }; }
const ok = (S, nom, args, c) => { const r = agir(S, nom, args, c); assert.equal(r.refus, '', `${nom} devrait être possible : ${r.refus}`); return r.S; };
const H = Object.fromEntries(histoires(R, AUJ).filter((x) => x.date === AUJ).map((x) => [x.role, x]));
const actives = (c, S, table) => resasDuJour(c, S, AUJ).filter((x) => S.resa?.tables?.[x.id] === table && !['annulee', 'refusee', 'absente'].includes(x.statut));

/* ============================== A1 · l'effectif d'une réception ============================== */
const cRec = ctx('10:00', { scenario: 'test', lieux: LIEUX, venues: {} }), SAMEDI = '2026-12-12', HOR = { preparation: '17:00', arrivee: '19:00', repas: '20:00', fin: '01:00', remise: '02:00' }, ID = idDossier('dem-1');
function receptionConfirmee(invites) {
  const dem = normaliser({ id: 'dem-1', genre: 'reception', cree: '2026-11-18T09:00:00', occasion: 'Un anniversaire', date: SAMEDI, invites: String(invites), espace: 'Salle du restaurant', message: 'Essai.', prenom: 'Nadia', nom: 'K. (exemple)', telephone: '06 11 22 33 44', email: '', source: 'demo' });
  let S = ok({}, 'recCreer', { dossier: dossierDepuisDemande(dem, { cree: cRec.maintenant, lieux: LIEUX }) }, cRec);
  S = ok(S, 'recModifier', { id: ID, champs: { projet: { invitesConfirmes: invites } } }, cRec);
  S = ok(S, 'recProposition', { id: ID, proposition: { titre: 'Essai', presentation: '', lignes: [{ id: 'l1', libelle: 'Menu de groupe', qte: invites, pu: 45, unite: 'par personne', exemple: true }], compris: '', aPreciser: '' }, le: cRec.maintenant }, cRec);
  S = ok(S, 'recPresenter', { id: ID, le: cRec.maintenant }, cRec); S = ok(S, 'recAccordEquipe', { id: ID, le: cRec.maintenant }, cRec);
  return ok(S, 'recRetenir', argsRetenue(cRec, SALLE, dossierDe(S, ID), { type: 'ferme', jour: SAMEDI, horaires: HOR, espaces: ['restaurant'], le: cRec.maintenant }), cRec);
}

test('A1 · l\'effectif d\'une réception dont les espaces sont retenus ne dépasse pas leur capacité, même saisi directement', () => {
  const cap = ressources(LIEUX, SALLE, ['restaurant']).capacite; assert.ok(cap > 30, 'la salle a une capacité renseignée');
  const S = receptionConfirmee(cap - 20);
  const trop = agir(S, 'recModifier', { id: ID, champs: { projet: { invitesConfirmes: cap + 20 } } }, cRec);
  assert.match(trop.refus, new RegExp(`${cap + 20} invités pour une capacité de ${cap}`)); assert.match(trop.refus, /l'effectif n'est pas modifié/); assert.match(trop.refus, /Vérifier et déplacer/);
  assert.equal(dossierDe(trop.S, ID).projet.invitesConfirmes, cap - 20, 'le dossier garde son effectif'); assert.equal(etapeDe(dossierDe(trop.S, ID), {}, cRec.maintenant).id, 'confirmee');
  /* Le même refus par le champ « Invités annoncés » quand aucun effectif n'est confirmé (c'est alors lui qui compte). */
  const annonce = ok(S, 'recModifier', { id: ID, champs: { projet: { invitesConfirmes: 0 } } }, cRec);
  assert.match(agir(annonce, 'recModifier', { id: ID, champs: { projet: { invitesAnnonces: cap + 1 } } }, cRec).refus, /pour une capacité de/);
  /* Dans la capacité, à la capacité exacte, et à la baisse : la saisie reste libre. */
  for (const n of [cap - 5, cap, 10]) assert.equal(dossierDe(ok(S, 'recModifier', { id: ID, champs: { projet: { invitesConfirmes: n } } }, cRec), ID).projet.invitesConfirmes, n);
  /* Les autres champs du dossier ne sont pas concernés. */
  assert.equal(agir(S, 'recModifier', { id: ID, champs: { projet: { contraintes: 'Un fauteuil roulant.' } } }, cRec).refus, '');
});

test('A1 · sans espaces retenus, rien n\'est engagé : l\'effectif se saisit librement, la capacité est contrôlée au moment de retenir', () => {
  const dem = normaliser({ id: 'dem-1', genre: 'reception', cree: '2026-11-18T09:00:00', occasion: 'Un anniversaire', date: SAMEDI, invites: '30', espace: 'Salle du restaurant', message: 'Essai.', prenom: 'Nadia', nom: 'K. (exemple)', telephone: '06 11 22 33 44', email: '', source: 'demo' });
  let S = ok({}, 'recCreer', { dossier: dossierDepuisDemande(dem, { cree: cRec.maintenant, lieux: LIEUX }) }, cRec);
  S = ok(S, 'recModifier', { id: ID, champs: { projet: { invitesConfirmes: 500 } } }, cRec);
  assert.match(agir(S, 'recRetenir', argsRetenue(cRec, SALLE, dossierDe(S, ID), { type: 'option', jour: SAMEDI, horaires: HOR, espaces: ['restaurant'], echeance: '2026-11-27T18:00', le: cRec.maintenant }), cRec).refus, /500 invités pour une capacité de/);
});

/* ============================== A2 · « Ils sont encore à table » ============================== */
function departPuisTableReprise() {
  const a = H.couple, cle = cleSalle(AUJ, 'soir');
  let S = ok({}, 'statut', { id: a.id, statut: 'arrivee' }, ctx('19:30')); S = ok(S, 'placerResa', { id: a.id, table: '6' }, ctx('19:30')); S = ok(S, 'installer', { id: a.id, minute: 19 * 60 + 30 }, ctx('19:30'));
  const parti = ok(ok(S, 'depart', { id: a.id, minute: 20 * 60 + 40, cle, tables: ['6'] }, ctx('20:40')), 'etatTable', { cle, table: '6', etat: '' }, ctx('20:45'));
  assert.ok(pourUnPassage(ctx('20:50'), parti, SALLE, { couverts: 2, service: 'soir' }).places.some((x) => x.id === '6'), 'la table remise prête est proposée');
  const second = resaDePassage({ cle: 'essai-a2', auj: AUJ, minute: 20 * 60 + 50, service: 'soir', couverts: 2, nom: 'Second groupe (exemple)', demande: '', table: '6' });
  return { a, cle, installe: S, parti, repris: ok(parti, 'passage', { resa: second, installer: true, minute: 20 * 60 + 50 }, ctx('20:50')), second };
}

test('A2 · « Ils sont encore à table » ne remet pas un groupe à une table où un autre est installé depuis', () => {
  const { a, parti, repris } = departPuisTableReprise();
  const refus = agir(repris, 'presenceRetirer', { id: a.id, vers: 'installe' }, ctx('21:00')).refus;
  assert.match(refus, /La table 6 est maintenant occupée par Second groupe \(exemple\)/); assert.match(refus, /ne peut plus être corrigé ici/);
  assert.equal(repris.service.presence[a.id].etat, 'parti');
  /* Tant que personne n'a repris la table, la correction d'un départ noté par erreur reste possible. */
  const corrige = ok(parti, 'presenceRetirer', { id: a.id, vers: 'installe' }, ctx('20:46'));
  assert.equal(corrige.service.presence[a.id].etat, 'installe'); assert.equal(placeDe(planDuService(ctx('20:46'), corrige, SALLE, AUJ, 'soir', 20 * 60 + 46), '6').occupant?.id, a.id);
  /* « Pas encore installé » (l'autre sens de la correction) n'est pas concerné. */
  assert.equal(agir(repris, 'presenceRetirer', { id: a.id }, ctx('21:00')).refus, '');
});

/* ============================== A3 · annuler un geste ============================== */
/* Un stockage en mémoire partagé par deux dépôts : deux onglets du même navigateur, chacun avec sa pile d'annulation. */
function deuxOnglets(depart, c = ctx('15:00')) {
  let etat = JSON.parse(JSON.stringify(depart));
  const stockage = { lire: () => JSON.parse(JSON.stringify(etat)), ecrire: (e) => { etat = JSON.parse(JSON.stringify(e)); return true; }, resasSite: () => [], demandesSite: () => [], vider: () => { etat = {}; return true; } };
  const onglet = () => creerDepot(stockage, () => Date.now(), { regle: (nom, args, frais) => reglesAction(c, frais, SALLE, nom, args), annulation: (avant, apres) => reglesAnnulation(c, avant, apres, SALLE) });
  return { un: onglet(), deux: onglet(), etat: () => etat, c };
}

test('A3 · annuler une annulation ne reprend pas une table donnée entre-temps dans un autre onglet', () => {
  const a = H.couple, b = H.allergie; /* 19 h 30 et 20 h 30 : les deux repas se croisent */
  const { un, deux, etat, c } = deuxOnglets(ok({}, 'placerResa', { id: a.id, table: '6' }, ctx('15:00')));
  assert.equal(un.agir('statut', { id: a.id, statut: 'annulee' }), true);
  assert.equal(deux.agir('placerResa', { id: b.id, table: '6' }), true, 'la table d\'une réservation annulée est libre');
  assert.ok(un.annuler(), 'l\'annulation du geste est faite');
  assert.match(un.noteAction(), /La table 6 a été donnée entre-temps : la réservation de Aurélie et Marc est à placer\./);
  const S = etat(), ra = resasDuJour(c, S, AUJ).find((x) => x.id === a.id);
  assert.equal(ra.statut, 'confirmee', 'la réservation est rétablie'); assert.equal(S.resa.tables[a.id], '', 'sans sa table');
  assert.deepEqual(actives(c, S, '6').map((x) => x.id), [b.id], 'une seule réservation sur la table 6');
});

test('A3 · sans action ailleurs, annuler rend exactement l\'état d\'avant, table comprise', () => {
  const a = H.couple, depart = ok({}, 'placerResa', { id: a.id, table: '6' }, ctx('15:00')), { un, etat } = deuxOnglets(depart);
  un.agir('statut', { id: a.id, statut: 'annulee' }); assert.ok(un.annuler()); assert.equal(un.noteAction(), '');
  assert.equal(etat().resa.tables[a.id], '6'); assert.notEqual(etat().resa.statuts?.[a.id], 'annulee');
});

test('A3 · annuler un changement d\'heure ne ramène pas la réservation sur une table prise à l\'ancienne heure', () => {
  const a = H.couple, b = H.allergie; /* a : 19 h 30 ; b : 20 h 30, table 6 */
  const { un, deux, etat, c } = deuxOnglets(ok({}, 'placerResa', { id: b.id, table: '6' }, ctx('15:00')));
  assert.equal(un.agir('modifierResa', { id: b.id, champs: { heure: '21:30' } }), true, un.raisonRefus());   /* b passe à 21 h 30 et garde la table 6 */
  assert.equal(resasDuJour(c, etat(), AUJ).find((x) => x.id === b.id).table, '6');
  assert.equal(deux.agir('placerResa', { id: a.id, table: '6' }), true, deux.raisonRefus());   /* a prend la table 6 de 19 h 30 à 21 h 30 */
  assert.ok(un.annuler()); assert.match(un.noteAction(), /La table 6 a été donnée entre-temps/);
  const S = etat(), rb = resasDuJour(c, S, AUJ).find((x) => x.id === b.id); assert.equal(rb.heure, '20:30', 'l\'heure est rétablie'); assert.equal(S.resa.tables[b.id], '', 'sans la table');
  assert.deepEqual(actives(c, S, '6').map((x) => x.id), [a.id]);
});

test('A3 · annuler un départ ne remet pas le groupe à une table reprise entre-temps ; le geste reste annulable', () => {
  const { a, cle, installe, second } = departPuisTableReprise(), c = ctx('20:55'), { un, deux, etat } = deuxOnglets(installe, c);
  assert.equal(un.agir('depart', { id: a.id, minute: 20 * 60 + 40, cle, tables: ['6'] }), true);
  assert.equal(deux.agir('etatTable', { cle, table: '6', etat: '' }), true); assert.equal(deux.agir('passage', { resa: second, installer: true, minute: 20 * 60 + 50 }), true);
  assert.equal(un.annuler(), false); assert.match(un.raisonRefus(), /^Annulation impossible : la table 6 est maintenant occupée par Second groupe \(exemple\)/);
  assert.equal(etat().service.presence[a.id].etat, 'parti', 'rien n\'a changé'); assert.equal(un.peutAnnuler(), true);
});

test('A3 · annuler la libération d\'espaces de réception est refusé si une réservation a pris une de leurs tables entre-temps', () => {
  const S0 = receptionConfirmee(30), { un, deux, etat } = deuxOnglets(S0, cRec), tables = ressources(LIEUX, SALLE, ['restaurant']).tables;
  assert.equal(un.agir('recLiberer', { id: ID, raison: 'Essai.', le: cRec.maintenant }), true);
  const resa = { id: 'r-essai', date: SAMEDI, service: 'soir', heure: '20:00', couverts: 2, nom: 'Essai (exemple)', statut: 'confirmee', source: 'telephone' };
  assert.equal(deux.agir('ajouterResa', { resa }), true, deux.raisonRefus()); assert.equal(deux.agir('placerResa', { id: 'r-essai', table: tables[0] }), true, deux.raisonRefus());
  assert.equal(un.annuler(), false); assert.match(un.raisonRefus(), /^Annulation impossible : les espaces de « .* » ne peuvent plus être retenus\./);
  assert.notEqual(dossierDe(etat(), ID).retenue?.etat, 'ferme');
});

/* ============================== A4 · les unités d'un produit ============================== */
const LIEUX_EMP = { lignes: [], cadeaux: [25, 50], emporter: [{ id: 'terrine', nom: 'Terrine de campagne (exemple)', texte: '', prix: 12, unite: 'piece' }] }, JOUR = '2026-12-12', LE = '2026-12-01T10:00', OFFRE = 'emporter-terrine';
const demande = (id, lignes, plus = {}) => ({ id, genre: 'traiteur', cree: '2026-12-01T09:00:00', lignes, total: lignes.reduce((n, l) => n + l.total, 0), jour: JOUR, moment: 'soir', prenom: 'Essai', nom: 'Fictif (exemple)', telephone: '06 00 00 00 01', email: '', publication: 0, ...plus });
const ligne = (unite, quantiteL, prix) => ({ offre: OFFRE, nom: 'Terrine de campagne (exemple)', unite, prix, quantite: quantiteL, total: prix * quantiteL });
const com = (S, nom, args) => { const r = refusCommerce(S, nom, args, { auj: '2026-12-01' }); return r ? { S, refus: r } : { S: appliquer(S, nom, args), refus: '' }; };
const valider = (S, d) => com(S, 'cmdValider', { id: d.id, base: commandeDe(d, S, LIEUX_EMP), le: LE });

test('A4 · deux unités d\'une même référence ne s\'additionnent jamais : deux lignes de préparation', () => {
  let S = valider({}, demande('T-a', [ligne('piece', 2, 12)])).S; S = valider(S, demande('T-b', [ligne('kilo', 1.5, 30)])).S;
  const p = preparation(S, { jour: JOUR }), dit = p.produits.map((x) => quantite(x.aPreparer, x.unite));
  assert.deepEqual(dit.sort(), ['1,5 kg', '2 pièces']); assert.ok(p.produits.every((x) => x.melange === true && x.capacite === null), 'la référence est signalée, sans capacité comparée');
  assert.deepEqual(engagements(S, JOUR).unites[OFFRE].sort(), ['kilo', 'piece']);
  /* Le reste à produire d'une commande se lit dans son unité. */
  assert.deepEqual(resteAProduire(S.commerce.commandes['T-b']).map((x) => quantite(x.quantite, x.unite)), ['1,5 kg']);
  /* Une seule unité : rien ne change (une ligne, la somme). */
  let U = valider({}, demande('T-a', [ligne('piece', 2, 12)])).S; U = valider(U, demande('T-c', [ligne('piece', 3, 12)])).S;
  const pu = preparation(U, { jour: JOUR }); assert.equal(pu.produits.length, 1); assert.equal(pu.produits[0].aPreparer, 5); assert.equal(pu.produits[0].melange, undefined);
});

test('A4 · une capacité de production n\'est jamais comparée à deux unités mêlées : la commande n\'est pas validée', () => {
  let S = com({}, 'cmdCapacites', { production: { [OFFRE]: 10 } }).S; S = valider(S, demande('T-a', [ligne('piece', 2, 12)])).S;
  const r = valider(S, demande('T-b', [ligne('kilo', 1.5, 30)]));
  assert.match(r.refus, /comptée dans deux unités pour le .*12 décembre.* \(au kilo et à la pièce\)/); assert.match(r.refus, /ne peut pas être contrôlée/); assert.equal(r.S.commerce.commandes['T-b'], undefined);
  assert.equal(disponibilite(S, { jour: JOUR, moment: 'soir', lignes: [ligne('kilo', 1.5, 30)] }).production[0].melange, true);
  /* Dans la même unité, la capacité se contrôle comme avant ; sans capacité définie, rien n'est refusé. */
  assert.equal(valider(S, demande('T-c', [ligne('piece', 8, 12)])).refus, ''); assert.match(valider(S, demande('T-d', [ligne('piece', 9, 12)])).refus, /il ne reste que 8 pièces/);
  assert.equal(valider(valider({}, demande('T-a', [ligne('piece', 2, 12)])).S, demande('T-b', [ligne('kilo', 1.5, 30)])).refus, '');
});

test('A4 · l\'unité d\'un produit ne change pas sous des commandes en cours, ni sous une capacité comptée dans l\'ancienne unité', () => {
  const base = [{ id: OFFRE, type: 'emporter', nom: 'Terrine de campagne (exemple)', prix: 12, unite: 'piece', vente: { min: 1, pas: 1, delai: 2 }, usages: { site: true } }], changer = (S) => refusOffre(S, 'offre', { id: OFFRE, champs: { unite: 'kilo', prix: 30 }, base });
  const S = valider({}, demande('T-a', [ligne('piece', 2, 12)])).S;
  assert.match(changer(S), /a une commande en cours, comptée « la pièce » \(T-A\) : son unité ne peut pas changer/); assert.match(changer(S), /créez un autre produit/);
  assert.match(changer(com({}, 'cmdCapacites', { production: { [OFFRE]: 10 } }).S), /a une capacité de production comptée « la pièce » \(10 par jour\)/);
  /* Sans commande en cours ni capacité, ou pour un autre champ, l'offre se modifie comme avant. */
  assert.equal(changer({}), ''); assert.equal(refusOffre(S, 'offre', { id: OFFRE, champs: { prix: 13 }, base }), '');
  const retiree = com(com(com(S, 'cmdAvancer', { id: 'T-a', vers: 'preparation', le: LE }).S, 'cmdAvancer', { id: 'T-a', vers: 'prete', le: LE }).S, 'cmdAvancer', { id: 'T-a', vers: 'retiree', le: LE });
  assert.equal(retiree.refus, ''); assert.equal(changer(retiree.S), '', 'une commande remise ne retient plus l\'unité');
});

/* ============================== A5 · un téléphone partagé ============================== */
test('A5 · un numéro que deux clients identifiés partagent ne rattache plus une commande à leurs deux fiches', () => {
  const TEL = '06 00 00 00 01', d = demande('T-a', [ligne('piece', 2, 12)], { prenom: 'Anne', nom: 'Fictive (exemple)', telephone: TEL }), S = valider({}, d).S;
  /* Ce que fait l'écran : il sait par `partagesConnus` quels numéros sont partagés, et le dit à la règle. */
  const partages = telephonesPartages([{ clientId: 'aaa', telephone: TEL }, { clientId: 'bbb', telephone: TEL }]), partage = { telephonePartage: partages.has(normaliserTelephone(TEL)) }; assert.equal(partage.telephonePartage, true);
  const fiche = (clientId, plus = {}) => ({ id: cleClient({ clientId, telephone: TEL, nom: 'x' }), nom: 'Fictif (exemple)', telephone: TEL, email: '', demandes: [], ...plus });
  const de = (c, options) => commerceDuClient(c, [d], S, LIEUX_EMP, options).commandes.map((x) => x.id);
  assert.deepEqual(de(fiche('aaa'), partage), []); assert.deepEqual(de(fiche('bbb'), partage), [], 'ni l\'un ni l\'autre : le numéro ne prouve rien');
  /* Ce qui reste sûr : la demande rangée dans la fiche, l'e-mail, l'association faite à la main. */
  assert.deepEqual(de(fiche('aaa', { demandes: ['T-a'] }), partage), ['T-a']);
  const lie = { ...S, commerce: { ...S.commerce, liens: { 'commande:T-a': fiche('bbb').id } } };
  assert.deepEqual(commerceDuClient(fiche('bbb'), [d], lie, LIEUX_EMP, partage).commandes.map((x) => x.id), ['T-a']); assert.deepEqual(commerceDuClient(fiche('aaa', { demandes: ['T-a'] }), [d], lie, LIEUX_EMP, partage).commandes, []);
  /* La fiche tenue par le seul numéro, et un numéro que personne ne partage : comme avant. */
  assert.deepEqual(de({ id: `t:${normaliserTelephone(TEL)}`, nom: 'x', telephone: TEL, demandes: [] }, partage), ['T-a']);
  assert.deepEqual(de(fiche('aaa'), { telephonePartage: false }), ['T-a']); assert.deepEqual(de(fiche('aaa')), ['T-a']);
  /* La règle ne charge aucun autre module : la page À emporter du site l'utilise. */
  assert.doesNotMatch(readFileSync(new URL('../../assets/js/commerce.js', import.meta.url), 'utf8'), /from '\.\/espace-clients\.js/);
  assert.match(readFileSync(new URL('../../assets/js/espace-vue-commerce.js', import.meta.url), 'utf8'), /telephonePartage: !!X\.ctx\(\)\.partages\?\.has\(normaliserTelephone\(client\?\.telephone\)\)/);
});
