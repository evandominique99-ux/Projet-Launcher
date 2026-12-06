// Le support du site : la bulle « Brume » (site/support.js) répond seule aux questions courantes ;
// quand elle ne sait pas, le joueur écrit à l'équipe. Ces demandes sont gardées ici, l'équipe y
// répond depuis le panneau (onglet Support), et le joueur voit la réponse dans la bulle (et reçoit
// une notification s'il a un compte).
//
//   POST /api/support/demande   { sujet, message, contact?, questions? }   connecté ou non
//   GET  /api/support/mes-demandes                                         connecté
//   POST /api/support/ajouter   { id, message }                            connecté, sa demande
//   GET  /api/panneau/support                                              équipe
//   POST /api/panneau/support/repondre { id, texte }                       équipe
//   POST /api/panneau/support/statut   { id, statut }                      équipe
"use strict";

const crypto = require("crypto");

const SUJETS = {
  compte: "Compte et connexion",
  launcher: "Launcher et jeu",
  jetons: "Jetons, coffres, cosmétiques",
  market: "Market et marchand",
  paiement: "Paiement et soutien",
  signalement: "Signaler un joueur",
  autre: "Autre chose",
};
const STATUTS = ["ouverte", "repondue", "fermee"];
const MESSAGE_MAX = 2000;
const GARDEES = 2000; // les plus anciennes demandes fermées partent au-delà

function creer(o) {
  const { comptes, compteParUuid, joueurConnecte, lireJson, ecrireJson, invalide, introuvable, interdit, ipDe, tropDEssais, progression, sauverComptes, equipe, noter } = o;

  const demandes = lireJson("support.json", []);
  const sauver = () => {
    if (demandes.length > GARDEES) {
      const fermees = demandes.filter((d) => d.statut === "fermee");
      const enTrop = new Set(fermees.slice(0, demandes.length - GARDEES).map((d) => d.id));
      demandes.splice(0, demandes.length, ...demandes.filter((d) => !enTrop.has(d.id)));
    }
    ecrireJson("support.json", demandes);
  };

  /** Le joueur connecté, ou null (la bulle marche aussi sans compte). */
  const connecteOuRien = (req) => {
    try {
      return joueurConnecte(req);
    } catch {
      return null;
    }
  };
  const texte = (v, max) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim().slice(0, max) : "");
  const vueJoueur = (d) => ({
    id: d.id,
    quand: d.quand,
    sujet: d.sujet,
    nomSujet: SUJETS[d.sujet] || SUJETS.autre,
    statut: d.statut,
    fils: d.fils.map((m) => ({ quand: m.quand, equipe: !!m.equipe, qui: m.equipe ? "L'équipe SparnaCraft" : m.qui, texte: m.texte })),
  });
  const trouver = (id) => {
    const d = typeof id === "string" ? demandes.find((x) => x.id === id) : null;
    if (!d) throw introuvable("Cette demande n'existe pas.");
    return d;
  };

  /** Prévient toute l'équipe (staff et admins) d'une demande à traiter : notification qui mène au panneau. */
  const prevenirEquipe = (d, titre, message) => {
    const qui = d.pseudo || "un visiteur";
    for (const c of Object.values(comptes)) {
      if (!c || !c.role || c.uuid === d.uuid) continue;
      progression.notifier(c, "support-equipe", titre, `${SUJETS[d.sujet] || SUJETS.autre} · ${qui} : ${message.length > 120 ? message.slice(0, 117) + "…" : message}`, "#panneau?onglet=support");
    }
    sauverComptes();
  };
  const ouvertes = () => demandes.filter((d) => d.statut === "ouverte").length;

  const routes = {
    "POST /api/support/demande": async (req, corps) => {
      const moi = connecteOuRien(req);
      const sujet = Object.hasOwn(SUJETS, corps.sujet) ? corps.sujet : "autre";
      const message = texte(corps.message, MESSAGE_MAX);
      if (message.length < 10) throw invalide("Explique ton problème en quelques mots (10 caractères au moins).");
      const contact = texte(corps.contact, 120);
      if (!moi && contact.length < 3) throw invalide("Sans compte, laisse un moyen de te répondre : ton pseudo Discord ou ton e-mail.");
      // les dernières questions posées à Brume, pour que l'équipe comprenne d'où vient la demande
      const questions = (Array.isArray(corps.questions) ? corps.questions : []).map((q) => texte(q, 200)).filter(Boolean).slice(-6);
      // 4 demandes valides par heure et par adresse (et par compte), contre les abus
      if (tropDEssais(ipDe(req), "support", 4, 3600 * 1000) || (moi && tropDEssais(moi.uuid, "support-compte", 4, 3600 * 1000))) {
        throw interdit("Tu as déjà envoyé plusieurs demandes : l'équipe va te répondre, réessaie dans une heure.");
      }
      const d = {
        id: crypto.randomBytes(6).toString("hex"),
        quand: Date.now(),
        uuid: moi ? moi.uuid : null,
        pseudo: moi ? moi.pseudo : null,
        contact: contact || null,
        sujet,
        statut: "ouverte",
        questions,
        fils: [{ quand: Date.now(), equipe: false, qui: moi ? moi.pseudo : "Visiteur", texte: message }],
      };
      demandes.push(d);
      sauver();
      prevenirEquipe(d, "Nouvelle demande de support", message);
      return { id: d.id, demande: vueJoueur(d) };
    },

    "GET /api/support/mes-demandes": async (req) => {
      const moi = joueurConnecte(req);
      return { demandes: demandes.filter((d) => d.uuid === moi.uuid).slice(-20).reverse().map(vueJoueur) };
    },

    "POST /api/support/ajouter": async (req, corps) => {
      const moi = joueurConnecte(req);
      const d = trouver(corps.id);
      if (d.uuid !== moi.uuid) throw introuvable("Cette demande n'existe pas.");
      if (tropDEssais(moi.uuid, "support-ajout", 10, 3600 * 1000)) throw interdit("Attends un peu avant d'écrire à nouveau.");
      const message = texte(corps.message, MESSAGE_MAX);
      if (message.length < 2) throw invalide("Ton message est vide.");
      d.fils.push({ quand: Date.now(), equipe: false, qui: moi.pseudo, texte: message });
      d.statut = "ouverte";
      sauver();
      prevenirEquipe(d, "Le joueur a répondu au support", message);
      return { demande: vueJoueur(d) };
    },

    // ───── l'équipe, depuis le panneau ─────
    "GET /api/panneau/support": async (req) => {
      equipe(req);
      const liste = demandes
        .slice()
        .reverse()
        .map((d) => ({ ...vueJoueur(d), pseudo: d.pseudo, contact: d.contact, questions: d.questions || [] }));
      return { sujets: SUJETS, ouvertes: liste.filter((d) => d.statut === "ouverte").length, demandes: liste.slice(0, 300) };
    },

    "POST /api/panneau/support/repondre": async (req, corps) => {
      const qui = equipe(req);
      const d = trouver(corps.id);
      const reponse = texte(corps.texte, MESSAGE_MAX);
      if (reponse.length < 2) throw invalide("La réponse est vide.");
      d.fils.push({ quand: Date.now(), equipe: true, qui: qui.pseudo, texte: reponse });
      d.statut = "repondue";
      sauver();
      noter(qui, "support-reponse", d.pseudo || d.contact || "visiteur", { id: d.id });
      const joueur = d.uuid ? compteParUuid(d.uuid) : null;
      if (joueur) {
        progression.notifier(joueur, "support", "L'équipe t'a répondu", reponse.length > 140 ? reponse.slice(0, 137) + "…" : reponse, "#support");
        sauverComptes();
      }
      return { demande: vueJoueur(d) };
    },

    "POST /api/panneau/support/statut": async (req, corps) => {
      const qui = equipe(req);
      const d = trouver(corps.id);
      if (!STATUTS.includes(corps.statut)) throw invalide("Statut inconnu.");
      d.statut = corps.statut;
      sauver();
      noter(qui, "support-statut", d.pseudo || d.contact || "visiteur", { id: d.id, statut: d.statut });
      return { demande: vueJoueur(d) };
    },
  };

  return { routes, SUJETS, ouvertes };
}

module.exports = { creer, SUJETS };
