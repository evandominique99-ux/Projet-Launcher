// Le troc : deux joueurs s'échangent des cosmétiques, avec des jetons (les points de vote) pour
// équilibrer. Chaque cosmétique reçu coûte une taxe en jetons, plus forte quand il est rare : elle
// est payée par celui qui le reçoit, au moment où l'échange se fait.
"use strict";

const crypto = require("crypto");

/** Taxe en jetons par cosmétique reçu, selon sa rareté. */
const TAXE = { commun: 1, rare: 4, epique: 10, legendaire: 25, mythique: 60 };
const MAX_OBJETS = 6; // par côté
const MAX_JETONS = 100000;
const MAX_EN_ATTENTE = 10; // offres envoyées en attente, par joueur
const DUREE_MS = 7 * 24 * 3600 * 1000; // une offre expire au bout de 7 jours

/**
 * outils : { comptes, cosmetiques, voteDe, sauverComptes, sauverVotes, lireJson, ecrireJson,
 *            joueurConnecte, interdit, invalide, urlTexture, urlModele, compteParUuid }
 */
function creer(o) {
  const trocs = o.lireJson("trocs.json", []);
  const sauver = () => o.ecrireJson("trocs.json", trocs);

  /** Peut-on échanger ce cosmétique ? Il faut l'avoir débloqué : les gratuits et ceux de l'équipe ne s'échangent pas. */
  // la cape sur mesure (le gros lot de la loterie) reste à celui qui l'a gagnée ; le drapeau de
  // faction s'échange, mais vierge : le dessin reste à celui qui l'a fait
  // les récompenses de saison et de parrainage restent à ceux qui les ont gagnées
  const echangeable = (c) => !!c && c.acces !== "libre" && c.acces !== "equipe" && c.acces !== "saison" && c.acces !== "parrainage" && c.acces !== "secret" && !c.jackpot;
  const possede = (compte, id) => (compte.debloques || []).includes(id);
  const taxeDe = (ids) => ids.reduce((s, id) => s + (TAXE[o.cosmetiques.get(id)?.rarete || "commun"] || 1), 0);

  const fiche = (id) => {
    const c = o.cosmetiques.get(id);
    if (!c) return { id, nom: id, absent: true };
    return { id, nom: c.nom, type: c.type, rarete: c.rarete || "commun", url: o.urlTexture(c.hash), modele: o.urlModele(c), taxe: TAXE[c.rarete || "commun"] || 1 };
  };
  const inventaire = (compte) => (compte.debloques || []).filter((id) => echangeable(o.cosmetiques.get(id))).map(fiche);

  // les offres trop vieilles passent en « expirée »
  function nettoyer() {
    let change = false;
    for (const t of trocs) {
      if (t.etat === "attente" && Date.now() - t.cree > DUREE_MS) {
        t.etat = "expire";
        t.fini = Date.now();
        change = true;
      }
    }
    // on garde au plus 500 offres terminées
    const finies = trocs.filter((t) => t.etat !== "attente");
    if (finies.length > 500) {
      const aGarder = new Set(finies.sort((a, b) => b.fini - a.fini).slice(0, 500));
      for (let i = trocs.length - 1; i >= 0; i--) if (trocs[i].etat !== "attente" && !aGarder.has(trocs[i])) trocs.splice(i, 1);
      change = true;
    }
    if (change) sauver();
  }

  const pseudoDe = (uuid) => o.compteParUuid(uuid)?.pseudo || "?";
  const vue = (t, moi) => ({
    id: t.id,
    etat: t.etat,
    cree: t.cree,
    fini: t.fini || null,
    expire: t.cree + DUREE_MS,
    envoye: t.de === moi.uuid,
    de: pseudoDe(t.de),
    a: pseudoDe(t.a),
    message: t.message || "",
    donne: t.donne.map(fiche),
    demande: t.demande.map(fiche),
    jetonsDonnes: t.jetonsDonnes,
    jetonsDemandes: t.jetonsDemandes,
    // taxe de chaque côté : celui qui reçoit des cosmétiques la paie
    taxeDe: taxeDe(t.demande),
    taxeA: taxeDe(t.donne),
  });

  const nombre = (x, nom) => {
    const n = Math.floor(Number(x || 0));
    if (!(n >= 0) || n > MAX_JETONS) throw o.invalide(`${nom} : entre 0 et ${MAX_JETONS} jetons.`);
    return n;
  };
  const liste = (x) => [...new Set((Array.isArray(x) ? x : []).map(String))];

  /** Vérifie qu'une offre peut se faire maintenant ; renvoie les deux comptes. */
  function verifier(t) {
    const de = o.compteParUuid(t.de);
    const a = o.compteParUuid(t.a);
    if (!de || !a) throw o.interdit("L'un des deux comptes n'existe plus.");
    for (const id of t.donne) if (!possede(de, id)) throw o.interdit(`${de.pseudo} n'a plus ${fiche(id).nom}.`);
    for (const id of t.demande) if (!possede(a, id)) throw o.interdit(`${a.pseudo} n'a plus ${fiche(id).nom}.`);
    for (const id of t.donne) if (possede(a, id)) throw o.interdit(`${a.pseudo} a déjà ${fiche(id).nom}.`);
    for (const id of t.demande) if (possede(de, id)) throw o.interdit(`${de.pseudo} a déjà ${fiche(id).nom}.`);
    const coutDe = t.jetonsDonnes + taxeDe(t.demande);
    const coutA = t.jetonsDemandes + taxeDe(t.donne);
    const vDe = o.voteDe(de.uuid);
    const vA = o.voteDe(a.uuid);
    // chacun reçoit les jetons de l'autre au même moment : on compte avec
    if (vDe.points + t.jetonsDemandes < coutDe) throw o.interdit(`Pas assez de jetons pour ${de.pseudo} : il en faut ${coutDe}, taxe comprise.`);
    if (vA.points + t.jetonsDonnes < coutA) throw o.interdit(`Pas assez de jetons pour ${a.pseudo} : il en faut ${coutA}, taxe comprise.`);
    return { de, a, vDe, vA, coutDe, coutA };
  }

  function donner(depuis, vers, id) {
    depuis.debloques = (depuis.debloques || []).filter((x) => x !== id);
    const c = o.cosmetiques.get(id);
    if (c && depuis[c.type] === id) delete depuis[c.type];
    vers.debloques = [...new Set([...(vers.debloques || []), id])];
  }

  const moiEtOffre = (req, corps) => {
    const moi = o.joueurConnecte(req);
    nettoyer();
    const t = trocs.find((x) => x.id === String(corps.id || ""));
    if (!t) throw o.interdit("Cette offre n'existe pas.");
    if (t.etat !== "attente") throw o.interdit("Cette offre est déjà terminée.");
    return { moi, t };
  };

  return {
    TAXE,
    routes: {
      // Mon inventaire échangeable, mes jetons, mes offres
      "GET /api/troc": async (req) => {
        const moi = o.joueurConnecte(req);
        nettoyer();
        const miennes = trocs.filter((t) => t.de === moi.uuid || t.a === moi.uuid).sort((a, b) => b.cree - a.cree);
        return {
          jetons: o.voteDe(moi.uuid).points,
          taxe: TAXE,
          maxObjets: MAX_OBJETS,
          inventaire: inventaire(moi),
          offres: miennes.slice(0, 60).map((t) => vue(t, moi)),
        };
      },

      // L'inventaire échangeable d'un autre joueur
      "GET /api/troc/joueur": async (req, corps, url) => {
        const moi = o.joueurConnecte(req);
        const pseudo = String(url.searchParams.get("pseudo") || "").toLowerCase();
        const autre = o.comptes[pseudo];
        if (!autre) throw o.interdit("Aucun joueur ne porte ce pseudo.");
        if (autre.uuid === moi.uuid) throw o.interdit("Choisis un autre joueur que toi.");
        return { pseudo: autre.pseudo, uuid: autre.uuid, inventaire: inventaire(autre), sesIds: (autre.debloques || []) };
      },

      // Proposer un troc
      "POST /api/troc/proposer": async (req, corps) => {
        const moi = o.joueurConnecte(req);
        nettoyer();
        const autre = o.comptes[String(corps.pseudo || "").toLowerCase()];
        if (!autre) throw o.interdit("Aucun joueur ne porte ce pseudo.");
        if (autre.uuid === moi.uuid) throw o.interdit("Tu ne peux pas troquer avec toi-même.");
        const donne = liste(corps.donne);
        const demande = liste(corps.demande);
        const jetonsDonnes = nombre(corps.jetonsDonnes, "Jetons donnés");
        const jetonsDemandes = nombre(corps.jetonsDemandes, "Jetons demandés");
        if (donne.length > MAX_OBJETS || demande.length > MAX_OBJETS) throw o.invalide(`${MAX_OBJETS} cosmétiques au plus de chaque côté.`);
        if (!donne.length && !demande.length) throw o.invalide("Ajoute au moins un cosmétique à l'échange.");
        for (const id of [...donne, ...demande]) if (!echangeable(o.cosmetiques.get(id))) throw o.interdit(`${fiche(id).nom} ne s'échange pas.`);
        if (trocs.filter((t) => t.de === moi.uuid && t.etat === "attente").length >= MAX_EN_ATTENTE) throw o.interdit(`Tu as déjà ${MAX_EN_ATTENTE} offres en attente : attends des réponses ou annules-en.`);
        const t = {
          id: crypto.randomBytes(8).toString("hex"),
          de: moi.uuid,
          a: autre.uuid,
          donne,
          demande,
          jetonsDonnes,
          jetonsDemandes,
          message: String(corps.message || "").slice(0, 140),
          etat: "attente",
          cree: Date.now(),
        };
        verifier(t); // refuse tout de suite ce qui ne pourrait pas se faire
        trocs.push(t);
        sauver();
        console.log(`Troc : ${moi.pseudo} propose un échange à ${autre.pseudo}`);
        if (o.notifier) o.notifier(autre, "troc", "Nouvelle offre de troc", `${moi.pseudo} te propose un échange de cosmétiques.`, "#troc");
        return vue(t, moi);
      },

      // Accepter une offre reçue : l'échange se fait tout de suite
      "POST /api/troc/accepter": async (req, corps) => {
        const { moi, t } = moiEtOffre(req, corps);
        if (t.a !== moi.uuid) throw o.interdit("Seul le joueur qui reçoit l'offre peut l'accepter.");
        const { de, a, vDe, vA, coutDe, coutA } = verifier(t);
        for (const id of t.donne) donner(de, a, id);
        for (const id of t.demande) donner(a, de, id);
        vDe.points += t.jetonsDemandes - coutDe;
        vA.points += t.jetonsDonnes - coutA;
        t.etat = "accepte";
        t.fini = Date.now();
        sauver();
        o.sauverComptes();
        o.sauverVotes();
        console.log(`Troc : ${a.pseudo} accepte l'échange de ${de.pseudo} (taxe ${coutDe - t.jetonsDonnes} + ${coutA - t.jetonsDemandes} jetons)`);
        if (o.notifier) o.notifier(de, "troc", "Troc accepté !", `${a.pseudo} a accepté ton échange.`, "#troc");
        return { ...vue(t, moi), jetons: o.voteDe(moi.uuid).points };
      },

      "POST /api/troc/refuser": async (req, corps) => {
        const { moi, t } = moiEtOffre(req, corps);
        if (t.a !== moi.uuid) throw o.interdit("Seul le joueur qui reçoit l'offre peut la refuser.");
        t.etat = "refuse";
        t.fini = Date.now();
        sauver();
        return vue(t, moi);
      },

      "POST /api/troc/annuler": async (req, corps) => {
        const { moi, t } = moiEtOffre(req, corps);
        if (t.de !== moi.uuid) throw o.interdit("Seul le joueur qui a fait l'offre peut l'annuler.");
        t.etat = "annule";
        t.fini = Date.now();
        sauver();
        return vue(t, moi);
      },
    },
    /** Nombre d'offres reçues en attente (pastille du menu). */
    enAttentePour: (uuid) => trocs.filter((t) => t.a === uuid && t.etat === "attente" && Date.now() - t.cree <= DUREE_MS).length,
    /** Nombre d'échanges faits (acceptés) par ce joueur : succès « commerçant ». */
    faitsPar: (uuid) => trocs.filter((t) => t.etat === "accepte" && (t.de === uuid || t.a === uuid)).length,
  };
}

module.exports = { creer, TAXE };
