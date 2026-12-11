// La progression des joueurs : ce qui donne envie de revenir chaque jour.
// - Coffres : gagnés à la loterie (ou en récompense), 5 raretés ; un coffre se déverrouille avec le
//   temps (plus il est rare, plus c'est long), un seul à la fois, puis s'ouvre sur un cosmétique.
// - Saisons : chaque mois, des points de saison (temps de jeu, votes, succès, coffres) ; le 1er du
//   mois suivant, le podium reçoit un cosmétique de saison (1er, 2e, 3e : trois pièces différentes).
// - Succès : des dizaines d'objectifs, avec jetons et coffres en récompense.
// - Parrainage : un nouveau joueur indique qui l'a invité ; quand il a joué 2 h, les deux sont
//   récompensés, et le parrain gagne des paliers (coffres et cosmétiques exclusifs).
// - Fil d'activité (site) et notifications (launcher).
// Données : dans chaque compte (coffres, succes, stats, mois, notifs, parrain…) ; activite.json et
// saisons.json pour ce qui est commun à tous.
"use strict";

const crypto = require("crypto");

const RARETES = ["commun", "rare", "epique", "legendaire", "mythique"];
const NOMS_RARETE = { commun: "commun", rare: "rare", epique: "épique", legendaire: "légendaire", mythique: "mythique" };

/** Les coffres : durée de déverrouillage (minutes) et jetons en plus à l'ouverture. */
const COFFRES = {
  commun: { minutes: 30, bonus: 2, compensation: 5 },
  rare: { minutes: 2 * 60, bonus: 5, compensation: 12 },
  epique: { minutes: 6 * 60, bonus: 12, compensation: 30 },
  legendaire: { minutes: 12 * 60, bonus: 30, compensation: 70 },
  mythique: { minutes: 24 * 60, bonus: 80, compensation: 160 },
};
const EMPLACEMENTS = 4;
/** Le nombre de succès qu'on peut épingler sur son profil. */
const VITRINE = 3;
const MINUTES_PAR_JETON = 10; // accélérer : 1 jeton par tranche de 10 minutes restantes

/** Les récompenses de saison : 1er, 2e, 3e (des cosmétiques de outils/prestige.js). */
const PODIUM = ["aureole-champion", "ailes-vice-champion", "cape-podium"];

/** Les récompenses qui ne sont pas des cosmétiques (saisons, loterie, panneau de l'équipe). */
const AVANTAGES = {
  emplacement: { nom: "Emplacement de coffre", icone: "📦", desc: "Un emplacement de coffre en plus, pour toujours." },
  express: { nom: "Ouverture express", icone: "⚡", desc: "Tes coffres se déverrouillent deux fois plus vite pendant ce temps." },
  tours: { nom: "Tours de loterie", icone: "🗝️", desc: "Des tours de loterie en plus du tour gratuit de chaque jour." },
};
/** Les emplacements de coffres gagnés en plus des 4 de base, au plus. */
const EMPLACEMENTS_BONUS_MAX = 4;
/** Les types de récompenses. */
const TYPES_RECOMPENSE = ["cosmetique", "jetons", "coffre", "tours", "emplacement", "express"];

/** Le parrainage. */
const PARRAINAGE = {
  heures: 2, // temps de jeu du filleul pour valider
  jours: 7, // délai pour déclarer son parrain après l'inscription
  filleul: { coffre: "epique", jetons: 30 },
  parrain: { coffre: "epique", jetons: 50 },
  paliers: [
    { n: 1, coffre: "legendaire", jetons: 50 },
    { n: 3, cosmetique: "cape-mentor" },
    { n: 5, coffre: "mythique", jetons: 150 },
    { n: 10, cosmetique: "couronne-lierre" },
  ],
};

/** Récompense et points de saison de chaque palier de succès. */
const PALIERS = {
  bronze: { jetons: 5, points: 5 },
  argent: { jetons: 15, coffre: "commun", points: 10 },
  or: { jetons: 40, coffre: "rare", points: 20 },
  platine: { jetons: 100, coffre: "epique", points: 40 },
  legendaire: { jetons: 250, coffre: "legendaire", points: 80 },
};

/** Le jour (fuseau de Paris) d'une date, et le mois « 2026-11 ». */
const jourDe = (t) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
const moisDe = (t) => jourDe(t).slice(0, 7);
const heureParis = () => Number(new Date().toLocaleString("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }));
function moisPrecedent(m) {
  const [a, n] = m.split("-").map(Number);
  return n === 1 ? `${a - 1}-12` : `${a}-${String(n - 1).padStart(2, "0")}`;
}
/** Le début du mois suivant (minuit à Paris, à peu près : 1er du mois à 00 h UTC+1). */
function finDuMois() {
  const [a, n] = moisDe(Date.now()).split("-").map(Number);
  return Date.UTC(n === 12 ? a + 1 : a, n === 12 ? 0 : n, 1) - 3600 * 1000;
}

// ───────────────────────── Les succès ─────────────────────────

const CATEGORIES = [
  { id: "debuts", nom: "Premiers pas" },
  { id: "jeu", nom: "Temps de jeu" },
  { id: "assiduite", nom: "Assiduité" },
  { id: "votes", nom: "Votes" },
  { id: "collection", nom: "Collection" },
  { id: "coffres", nom: "Coffres et loterie" },
  { id: "social", nom: "Social" },
  { id: "saisons", nom: "Saisons" },
  { id: "parrainage", nom: "Parrainage" },
  { id: "secrets", nom: "Secrets du site" },
];

/**
 * Les easter eggs cachés sur le site (site/secrets.js les déclenche). Chacun se valide une fois par
 * compte et donne sa récompense en plus de celle de son succès. Trois donnent un coffre. Trouver
 * tous les secrets donne la casquette à hélice. Les indices s'affichent dans l'onglet Succès.
 */
const SECRETS = [
  { id: "konami", nom: "Code de triche", palier: "or", indice: "Les anciens joueurs connaissent un code de dix touches… ↑ ↑ ↓ ↓ ?", recompense: { coffre: "legendaire", cosmetique: "lunettes-8bit", force: true } },
  { id: "etoile", nom: "Fais un vœu", palier: "argent", indice: "Lève les yeux : de temps en temps, quelque chose file dans le ciel du site.", recompense: { coffre: "epique", cosmetique: "cape-etoile-filante", force: true } },
  { id: "oeuf", nom: "L'œuf mécanique", palier: "or", indice: "Le wiki cache un objet qui n'existe pas dans Create. Cherche ce qu'on cache à Pâques.", recompense: { coffre: "mythique", force: true } },
  { id: "lune", nom: "Décrocher la lune", palier: "argent", indice: "Elle a l'air si proche… et si tu insistais un peu ?", recompense: { cosmetique: "petite-lune", jetons: 30 } },
  { id: "logo", nom: "Mécanicien curieux", palier: "bronze", indice: "Les engrenages du logo adorent qu'on les fasse tourner. Beaucoup.", recompense: { jetons: 50 } },
  { id: "brume", nom: "Dans la brume", palier: "bronze", indice: "Écris, n'importe où sur le site, le mot qui en fait toute l'ambiance.", recompense: { jetons: 40 } },
  { id: "perdu", nom: "Égaré", palier: "bronze", indice: "Va là où aucun lien ne mène.", recompense: { jetons: 20 } },
];
const RECOMPENSE_TOUS = { cosmetique: "helice-chasseur" };

/** Une série de succès sur une même valeur : un succès par seuil, de plus en plus prestigieux. */
function serie(cat, cle, base, seuils, paliers, nom, desc) {
  return seuils.map((but, i) => ({ id: `${base}-${but}`, cat, cle, but, palier: paliers[i], nom: nom(but, i), desc: desc(but) }));
}
const h = (n) => (n === 1 ? "1 heure" : `${n} heures`);
const SUCCES = [
  // premiers pas
  { id: "bienvenue", cat: "debuts", cle: "compte", but: 1, palier: "bronze", nom: "Bienvenue à bord", desc: "Créer ton compte SparnaCraft." },
  { id: "premiere-partie", cat: "debuts", cle: "parties", but: 1, palier: "bronze", nom: "Première aventure", desc: "Lancer ta première partie depuis le launcher." },
  { id: "skin-perso", cat: "debuts", cle: "skin", but: 1, palier: "bronze", nom: "Une tête bien à moi", desc: "Mettre ton propre skin." },
  { id: "bien-habille", cat: "debuts", cle: "porte", but: 1, palier: "bronze", nom: "Sur son trente-et-un", desc: "Porter un cosmétique (cape, chapeau, masque ou sac à dos)." },
  { id: "premier-vote", cat: "debuts", cle: "votes", but: 1, palier: "bronze", nom: "Ma voix compte", desc: "Voter pour le serveur une première fois." },
  { id: "premier-ami", cat: "debuts", cle: "amis", but: 1, palier: "bronze", nom: "Pas tout seul", desc: "Avoir un premier ami." },
  { id: "premiere-loterie", cat: "debuts", cle: "loterie", but: 1, palier: "bronze", nom: "Coup de chance", desc: "Tourner la loterie une première fois." },
  { id: "premier-coffre", cat: "debuts", cle: "coffres", but: 1, palier: "bronze", nom: "Ce qu'il y a dedans", desc: "Ouvrir ton premier coffre." },
  // temps de jeu
  ...serie("jeu", "heures", "jeu", [1, 5, 10, 25, 50, 100, 250, 500], ["bronze", "bronze", "argent", "argent", "or", "or", "platine", "legendaire"],
    (n, i) => ["Petit joueur", "On s'installe", "Habitué", "Pilier du serveur", "Vétéran", "Légende vivante", "Ça devient sérieux", "Plus de vie à côté"][i], (n) => `Jouer ${h(n)} sur le serveur.`),
  // assiduité : la série de jours joués d'affilée (record)
  ...serie("assiduite", "serie", "serie", [3, 7, 14, 30, 60, 100], ["bronze", "argent", "argent", "or", "platine", "legendaire"],
    (n, i) => ["Trois jours de suite", "Une semaine sans faute", "Deux semaines de feu", "Un mois entier", "Inarrêtable", "Cent jours"][i], (n) => `Jouer ${n} jours d'affilée.`),
  // votes
  ...serie("votes", "votes", "votes", [10, 50, 100, 250, 500], ["bronze", "argent", "or", "platine", "legendaire"],
    (n, i) => ["Électeur", "Militant", "Ambassadeur", "Porte-voix", "La voix du peuple"][i], (n) => `Voter ${n} fois pour le serveur.`),
  { id: "votes-mois-30", cat: "votes", cle: "votesMois", but: 30, palier: "or", nom: "Fidèle du mois", desc: "Voter 30 fois dans le même mois." },
  // collection
  ...serie("collection", "cosmetiques", "cosmetiques", [5, 10, 25, 50, 100], ["bronze", "argent", "or", "platine", "legendaire"],
    (n, i) => ["Collectionneur", "Garde-robe", "Dressing", "Musée", "Le grand vestiaire"][i], (n) => `Obtenir ${n} cosmétiques.`),
  { id: "un-legendaire", cat: "collection", cle: "legendaires", but: 1, palier: "or", nom: "Légendaire !", desc: "Obtenir un cosmétique légendaire." },
  { id: "un-mythique", cat: "collection", cle: "mythiques", but: 1, palier: "platine", nom: "Mythique !", desc: "Obtenir un cosmétique mythique." },
  ...serie("collection", "collection", "valeur", [100, 500], ["argent", "platine"], (n, i) => ["Belle collection", "Collection de prestige"][i], (n) => `Atteindre ${n} points de valeur de collection.`),
  { id: "gros-lot", cat: "collection", cle: "grosLot", but: 1, palier: "legendaire", nom: "Le gros lot", desc: "Gagner la Toile du créateur à la loterie.", secret: true },
  // coffres et loterie
  ...serie("coffres", "coffres", "coffres", [5, 25, 100], ["argent", "or", "platine"], (n, i) => ["Chasseur de trésors", "Pilleur de coffres", "Le roi des coffres"][i], (n) => `Ouvrir ${n} coffres.`),
  { id: "coffre-mythique", cat: "coffres", cle: "coffresMythiques", but: 1, palier: "platine", nom: "La lueur mythique", desc: "Ouvrir un coffre mythique." },
  ...serie("coffres", "loterie", "loterie", [10, 50, 100], ["bronze", "argent", "or"], (n, i) => ["Habitué du casino", "Joueur invétéré", "La roue tourne"][i], (n) => `Tourner la loterie ${n} fois.`),
  // social
  ...serie("social", "amis", "amis", [3, 5, 10, 25], ["bronze", "argent", "or", "platine"], (n, i) => ["Petite bande", "Groupe d'amis", "Populaire", "Star du serveur"][i], (n) => `Avoir ${n} amis.`),
  ...serie("social", "trocs", "trocs", [1, 10, 50], ["bronze", "argent", "or"], (n, i) => ["Marché conclu", "Commerçant", "Grand négociant"][i], (n) => (n === 1 ? "Réussir un premier troc." : `Réussir ${n} trocs.`)),
  // saisons
  { id: "saison-podium", cat: "saisons", cle: "podiums", but: 1, palier: "or", nom: "Sur le podium", desc: "Finir une saison dans le top 3." },
  { id: "saison-champion", cat: "saisons", cle: "champion", but: 1, palier: "legendaire", nom: "Champion de saison", desc: "Finir une saison à la première place." },
  { id: "saison-podiums-3", cat: "saisons", cle: "podiums", but: 3, palier: "platine", nom: "Abonné au podium", desc: "Finir 3 saisons dans le top 3." },
  // parrainage
  ...serie("parrainage", "filleuls", "parrain", [1, 3, 5, 10], ["argent", "or", "platine", "legendaire"], (n, i) => ["Recruteur", "Mentor", "Rassembleur", "Bâtisseur de communauté"][i], (n) => (n === 1 ? "Parrainer un joueur qui joue 2 heures." : `Parrainer ${n} joueurs qui jouent 2 heures.`)),
  { id: "filleul", cat: "parrainage", cle: "filleulValide", but: 1, palier: "argent", nom: "Bien accompagné", desc: "Jouer 2 heures après avoir été parrainé." },
  // les secrets du site : l'indice sert de description
  ...SECRETS.map((s) => ({ id: `secret-${s.id}`, cat: "secrets", cle: `secret:${s.id}`, but: 1, palier: s.palier, nom: s.nom, desc: s.indice })),
  { id: "chasseur-oeufs", cat: "secrets", cle: "secrets", but: SECRETS.length, palier: "legendaire", nom: "Chasseur d'œufs", desc: `Trouver les ${SECRETS.length} secrets du site. Récompense spéciale : la Casquette à hélice du Chasseur d'œufs.` },
];

/**
 * outils : { comptes, compteParUuid, cosmetiques, votes, voteDe, social, peutPorter, porte, coiffure,
 *            lotsLoterie, resume, urlTexture, urlModele, sauverComptes, sauverVotes, lireJson,
 *            ecrireJson, joueurConnecte, interdit, invalide, introuvable, trocsFaits, serieActuelle }
 */
function creer(o) {
  const activite = o.lireJson("activite.json", []);
  const saisons = o.lireJson("saisons.json", { derniere: null, podiums: [] });
  const sauverActivite = () => o.ecrireJson("activite.json", activite);
  const sauverSaisons = () => o.ecrireJson("saisons.json", saisons);
  saisons.planifiees = saisons.planifiees || {};
  /** Les récompenses d'un mois : celles préparées par l'équipe (panneau), sinon les pièces de
   *  saison habituelles. Une liste par place (1er, 2e, 3e). */
  const recompensesSaison = (m) => {
    const p = saisons.planifiees[m];
    return [0, 1, 2].map((i) => (p && Array.isArray(p[i]) && p[i].length ? p[i] : [{ type: "cosmetique", id: PODIUM[i] }]));
  };

  const possedes = (c) => (c.debloques || []).map((id) => o.cosmetiques.get(id)).filter((x) => x && x.acces !== "libre");
  const stats = (c) => (c.stats = c.stats || {});
  const duMois = (c, m = moisDe(Date.now())) => {
    c.mois = c.mois || {};
    return (c.mois[m] = c.mois[m] || { jeuMs: 0, coffres: 0, succes: 0 });
  };
  const debloquer = (c, id) => {
    c.debloques = [...new Set([...(c.debloques || []), id])];
  };

  // ───── fil d'activité ─────
  function ajouterActivite(type, compte, texte, extra = {}) {
    activite.push({ id: crypto.randomBytes(5).toString("hex"), type, pseudo: compte ? compte.pseudo : null, texte, quand: Date.now(), ...extra });
    if (activite.length > 200) activite.splice(0, activite.length - 200);
    sauverActivite();
  }

  // ───── notifications (le launcher les affiche) ─────
  function notifier(compte, type, titre, texte, lien = "") {
    if (!compte) return;
    compte.notifs = [...(compte.notifs || []), { id: crypto.randomBytes(6).toString("hex"), type, titre, texte, lien, quand: Date.now() }].slice(-50);
  }

  // ───── coffres ─────
  const vueCoffre = (k) => {
    const maintenant = Date.now();
    const etat = k.fin ? (k.fin <= maintenant ? "pret" : "en_cours") : "ferme";
    return { id: k.id, rarete: k.rarete, etat, debut: k.debut || null, fin: k.fin || null, duree: k.duree || COFFRES[k.rarete].minutes * 60000, source: k.source || "" };
  };
  /** Les emplacements de coffres d'un joueur : les 4 de base et ceux qu'il a gagnés. */
  const emplacementsDe = (c) => EMPLACEMENTS + Math.min(EMPLACEMENTS_BONUS_MAX, (c.emplacementsBonus || 0) + Math.max(c.grade && c.grade.fin > Date.now() ? c.grade.emplacements || 0 : 0, c.club && c.club.fin > Date.now() ? 4 : 0));
  /** La fin de l'ouverture express en cours, sinon null. */
  const expressDe = (c) => (c.express && c.express > Date.now() ? c.express : null);

  /** Une récompense propre (type connu, valeurs bornées), sinon une erreur. */
  function normaliserRecompense(r) {
    if (!r || !TYPES_RECOMPENSE.includes(r.type)) throw o.invalide("Type de récompense inconnu.");
    const n = (x, min, max, def) => Math.max(min, Math.min(max, Math.trunc(Number(x)) || def));
    switch (r.type) {
      case "cosmetique":
        if (!o.cosmetiques.get(String(r.id))) throw o.invalide("Ce cosmétique n'existe pas.");
        return { type: "cosmetique", id: String(r.id) };
      case "jetons":
        return { type: "jetons", n: n(r.n, 1, 100000, 50) };
      case "coffre":
        if (!RARETES.includes(r.rarete)) throw o.invalide("Rareté de coffre inconnue.");
        return { type: "coffre", rarete: r.rarete, n: n(r.n, 1, 20, 1) };
      case "tours":
        return { type: "tours", n: n(r.n, 1, 100, 3) };
      case "emplacement":
        return { type: "emplacement", n: n(r.n, 1, EMPLACEMENTS_BONUS_MAX, 1) };
      case "express":
        return { type: "express", heures: n(r.heures, 1, 24 * 60, 72) };
    }
    throw o.invalide("Type de récompense inconnu.");
  }
  /** Ce qu'une récompense donne, en mots (et le cosmétique, pour l'afficher). */
  function decrireRecompense(r) {
    const pl = (k, un, plusieurs) => `${k} ${k > 1 ? plusieurs : un}`;
    switch (r.type) {
      case "cosmetique": {
        const c = resumeCos(r.id);
        return { ...r, icone: "✨", texte: c ? c.nom : r.id, cosmetique: c };
      }
      case "jetons":
        return { ...r, icone: "🪙", texte: pl(r.n, "jeton", "jetons") };
      case "coffre": {
        const nom = NOMS_RARETE[r.rarete];
        return { ...r, icone: "🎁", texte: r.n > 1 ? `${r.n} coffres ${nom}s` : `Un coffre ${nom}` };
      }
      case "tours":
        return { ...r, icone: AVANTAGES.tours.icone, texte: pl(r.n, "tour de loterie", "tours de loterie") };
      case "emplacement":
        return { ...r, icone: AVANTAGES.emplacement.icone, texte: pl(r.n, "emplacement de coffre en plus", "emplacements de coffres en plus") };
      case "express": {
        const d = r.heures % 24 === 0 ? pl(r.heures / 24, "jour", "jours") : pl(r.heures, "heure", "heures");
        return { ...r, icone: AVANTAGES.express.icone, texte: `Ouverture express (${d})` };
      }
    }
    return { ...r, icone: "•", texte: String(r.type) };
  }
  /** Donne une récompense à un joueur ; renvoie ce qu'il a reçu, en mots. */
  function donnerRecompense(compte, brute, source = "recompense") {
    const r = normaliserRecompense(brute);
    switch (r.type) {
      case "cosmetique": {
        const c = o.cosmetiques.get(r.id);
        debloquer(compte, c.id);
        return c.nom;
      }
      case "jetons":
        o.voteDe(compte.uuid).points += r.n;
        return `${r.n} jetons`;
      case "coffre":
        for (let i = 0; i < r.n; i++) donnerCoffre(compte, r.rarete, source, true);
        return decrireRecompense(r).texte.toLowerCase();
      case "tours": {
        const v = o.voteDe(compte.uuid);
        v.tours = (v.tours || 0) + r.n;
        return decrireRecompense(r).texte;
      }
      case "emplacement": {
        const avant = compte.emplacementsBonus || 0;
        compte.emplacementsBonus = Math.min(EMPLACEMENTS_BONUS_MAX, avant + r.n);
        // déjà au maximum : des jetons à la place
        if (compte.emplacementsBonus === avant) {
          o.voteDe(compte.uuid).points += 100 * r.n;
          return `${100 * r.n} jetons (tous tes emplacements sont déjà gagnés)`;
        }
        return decrireRecompense({ ...r, n: compte.emplacementsBonus - avant }).texte;
      }
      case "express":
        compte.express = Math.max(Date.now(), compte.express || 0) + r.heures * 3600000;
        return decrireRecompense(r).texte.toLowerCase();
    }
    return "";
  }

  /** Donne un coffre ; s'il n'y a plus de place : des jetons à la place (renvoie null). */
  function donnerCoffre(compte, rarete, source, force = false) {
    compte.coffres = compte.coffres || [];
    // force : un coffre de secret passe même emplacements pleins (on ne le perd pas en jetons)
    if (compte.coffres.length >= emplacementsDe(compte) && !force && compte.role !== "admin") {
      o.voteDe(compte.uuid).points += COFFRES[rarete].compensation;
      return null;
    }
    const k = { id: crypto.randomBytes(5).toString("hex"), rarete, recu: Date.now(), source };
    compte.coffres.push(k);
    if (rarete === "mythique") ajouterActivite("coffre", compte, `a trouvé un coffre mythique`, { rarete });
    return k;
  }
  /** Ce que le joueur gagne pour un succès, un palier : jetons et/ou coffre, et le texte. */
  function recompenser(compte, r) {
    const morceaux = [];
    if (r.jetons) {
      o.voteDe(compte.uuid).points += r.jetons;
      morceaux.push(`${r.jetons} jetons`);
    }
    if (r.coffre) {
      const k = donnerCoffre(compte, r.coffre, r.force ? "secret" : "recompense", !!r.force);
      morceaux.push(k ? `un coffre ${NOMS_RARETE[r.coffre]}` : `${COFFRES[r.coffre].compensation} jetons (tes emplacements de coffres étaient pleins)`);
    }
    if (r.cosmetique) {
      const c = o.cosmetiques.get(r.cosmetique);
      if (c) {
        debloquer(compte, c.id);
        morceaux.push(c.nom);
      }
    }
    return morceaux.join(" + ");
  }

  // ───── la vitrine de succès (profil) ─────
  /** Les succès épinglés encore valides (obtenus) ; sans choix, rien. */
  const vitrineIds = (c) => (c.vitrineSucces || []).filter((id) => (c.succes || {})[id]).slice(0, VITRINE);
  /** Le titre choisi (un succès obtenu), affiché sous le pseudo : classements, recherche, profil. */
  function titreDe(c) {
    const id = c.titreSucces;
    if (!id || !(c.succes || {})[id]) return null;
    const s = SUCCES.find((x) => x.id === id);
    return s ? { id, nom: s.nom, palier: s.palier } : null;
  }
  /** La vitrine telle que la voit un visiteur du profil. */
  function vitrineDe(c) {
    return vitrineIds(c).map((id) => {
      const s = SUCCES.find((x) => x.id === id);
      return s ? { id, nom: s.nom, desc: s.desc, palier: s.palier, cat: s.cat, obtenu: c.succes[id] } : null;
    }).filter(Boolean);
  }

  /** Le texte d'une récompense de secret, sans la donner (pour l'onglet Succès). */
  function texteBonus(r) {
    if (!r) return "";
    const m = [];
    if (r.coffre) m.push(`un coffre ${NOMS_RARETE[r.coffre]}`);
    if (r.cosmetique && o.cosmetiques.get(r.cosmetique)) m.push(o.cosmetiques.get(r.cosmetique).nom);
    if (r.jetons) m.push(`${r.jetons} jetons`);
    return m.join(" + ");
  }

  // ───── succès ─────
  function valeurs(c) {
    const v = o.votes[c.uuid] || { total: 0, mois: {} };
    const p = possedes(c);
    const st = c.stats || {};
    const filleuls = Object.values(o.comptes).filter((x) => x.parrain === c.uuid && x.parrainValide).length;
    return {
      compte: 1,
      parties: c.parties || 0,
      skin: c.skin ? 1 : 0,
      porte: ["cape", "chapeau", "masque", "ailes"].some((t) => o.porte(c, t)) ? 1 : 0,
      votes: v.total || 0,
      votesMois: Math.max(0, ...Object.values(v.mois || {})),
      amis: o.social.amities.filter((x) => x.includes(c.uuid)).length,
      loterie: st.loterie || 0,
      coffres: st.coffres || 0,
      coffresMythiques: st.coffresMythiques || 0,
      heures: (c.tempsJeuMs || 0) / 3600000,
      serie: (c.serie && c.serie.record) || 0,
      cosmetiques: p.length,
      legendaires: p.filter((x) => x.rarete === "legendaire" || x.rarete === "mythique").length,
      mythiques: p.filter((x) => x.rarete === "mythique").length,
      collection: p.reduce((s, x) => s + ({ commun: 1, rare: 3, epique: 8, legendaire: 20, mythique: 50 }[x.rarete] || 1), 0),
      grosLot: p.some((x) => x.jackpot) ? 1 : 0,
      trocs: o.trocsFaits(c.uuid),
      podiums: st.podiums || 0,
      champion: st.champion || 0,
      filleuls,
      filleulValide: c.parrainValide ? 1 : 0,
      secrets: Object.keys(c.secrets || {}).filter((id) => SECRETS.some((s) => s.id === id)).length,
      ...Object.fromEntries(SECRETS.map((s) => [`secret:${s.id}`, (c.secrets || {})[s.id] ? 1 : 0])),
    };
  }

  /** Vérifie les succès d'un joueur : débloque et récompense les nouveaux. Renvoie leur liste. */
  function verifier(compte) {
    if (!compte) return [];
    validerParrainage(compte);
    const val = valeurs(compte);
    compte.succes = compte.succes || {};
    const nouveaux = [];
    for (const s of SUCCES) {
      if (compte.succes[s.id] || (val[s.cle] || 0) < s.but) continue;
      compte.succes[s.id] = Date.now();
      const p = PALIERS[s.palier];
      duMois(compte).succes += p.points;
      const gain = recompenser(compte, p);
      notifier(compte, "succes", `Succès débloqué : ${s.nom}`, `${s.desc} Récompense : ${gain}.`, "#succes");
      if (["or", "platine", "legendaire"].includes(s.palier)) ajouterActivite("succes", compte, `a débloqué le succès « ${s.nom} »`, { palier: s.palier });
      nouveaux.push(s.id);
    }
    if (nouveaux.length) {
      o.sauverComptes();
      o.sauverVotes();
    }
    return nouveaux;
  }

  // ───── parrainage ─────
  /** Le parrain demandé est-il valable pour ce compte ? Renvoie le compte du parrain. */
  function parrainValable(compte, pseudo) {
    const p = o.comptes[String(pseudo || "").trim().toLowerCase()];
    if (!p) throw o.introuvable("Ce parrain n'existe pas : vérifie son pseudo.");
    if (compte && p.uuid === compte.uuid) throw o.invalide("Tu ne peux pas être ton propre parrain.");
    if (compte && p.parrain === compte.uuid) throw o.invalide("Ce joueur est ton filleul : il ne peut pas être aussi ton parrain.");
    if (compte && p.cree > compte.cree) throw o.invalide("Ton parrain doit avoir créé son compte avant toi.");
    return p;
  }
  function declarerParrain(compte, pseudo) {
    const p = parrainValable(compte, pseudo);
    compte.parrain = p.uuid;
    compte.parrainDate = Date.now();
    notifier(p, "parrainage", "Nouveau filleul !", `${compte.pseudo} t'a choisi comme parrain. Quand il aura joué ${PARRAINAGE.heures} h, vous serez récompensés tous les deux.`, "#succes?onglet=parrainage");
    return p;
  }
  const peutDeclarer = (c) => !c.parrain && Date.now() - (c.cree || 0) < PARRAINAGE.jours * 86400000;
  /** Le filleul a joué assez : les récompenses des deux, et les paliers du parrain. */
  function validerParrainage(c) {
    if (!c.parrain || c.parrainValide || (c.tempsJeuMs || 0) < PARRAINAGE.heures * 3600000) return;
    const p = o.compteParUuid(c.parrain);
    if (!p) return;
    c.parrainValide = Date.now();
    const gainF = recompenser(c, PARRAINAGE.filleul);
    notifier(c, "parrainage", "Parrainage validé !", `Tu as joué ${PARRAINAGE.heures} h : voici ta récompense de filleul, ${gainF}.`, "#succes?onglet=parrainage");
    const gainP = recompenser(p, PARRAINAGE.parrain);
    notifier(p, "parrainage", "Ton filleul est validé !", `${c.pseudo} a joué ${PARRAINAGE.heures} h. Tu gagnes ${gainP}.`, "#succes?onglet=parrainage");
    const n = Object.values(o.comptes).filter((x) => x.parrain === p.uuid && x.parrainValide).length;
    p.paliersParrain = p.paliersParrain || [];
    for (const palier of PARRAINAGE.paliers) {
      if (n < palier.n || p.paliersParrain.includes(palier.n)) continue;
      p.paliersParrain.push(palier.n);
      const gain = recompenser(p, palier);
      notifier(p, "parrainage", `Palier de parrainage : ${palier.n} filleul${palier.n > 1 ? "s" : ""}`, `Tu débloques ${gain}.`, "#succes?onglet=parrainage");
      if (palier.cosmetique) ajouterActivite("parrainage", p, `a parrainé ${palier.n} joueurs et gagné ${o.cosmetiques.get(palier.cosmetique)?.nom || "une récompense"}`);
    }
    ajouterActivite("parrainage", p, `a fait venir ${c.pseudo} sur le serveur`);
    verifier(p);
    o.sauverComptes();
    o.sauverVotes();
  }

  // ───── saisons ─────
  /** Les points de saison d'un joueur pour un mois : 1 par 10 min de jeu, 10 par vote, les points
   *  de succès et 3 par coffre ouvert. */
  function pointsSaison(c, m = moisDe(Date.now())) {
    const x = (c.mois || {})[m] || { jeuMs: 0, coffres: 0, succes: 0 };
    const votes = ((o.votes[c.uuid] || {}).mois || {})[m] || 0;
    return Math.floor((x.jeuMs || 0) / 600000) + votes * 10 + (x.succes || 0) + (x.coffres || 0) * 3;
  }
  function classementSaison(m) {
    return Object.values(o.comptes)
      .map((c) => ({ c, n: pointsSaison(c, m) }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n || a.c.pseudo.localeCompare(b.c.pseudo));
  }
  /** Le mois est fini : le podium reçoit ses récompenses (une seule fois par mois). */
  function cloturerSaisons() {
    const prec = moisPrecedent(moisDe(Date.now()));
    if (saisons.derniere === prec) return;
    // la toute première fois : on ne récompense pas les mois d'avant le lancement des saisons
    if (saisons.derniere === null) {
      saisons.derniere = prec;
      return sauverSaisons();
    }
    for (let m = saisons.derniere; m !== prec; ) {
      const [a, n] = m.split("-").map(Number);
      m = n === 12 ? `${a + 1}-01` : `${a}-${String(n + 1).padStart(2, "0")}`;
      const top = classementSaison(m).slice(0, 3);
      const listes = recompensesSaison(m);
      const podium = top.map((x, i) => {
        const recus = [];
        for (const r of listes[i]) {
          try {
            recus.push(donnerRecompense(x.c, r, "saison"));
          } catch (e) {
            console.log(`Saison ${m} : récompense ignorée pour ${x.c.pseudo} (${e.message})`);
          }
        }
        stats(x.c).podiums = (stats(x.c).podiums || 0) + 1;
        if (i === 0) stats(x.c).champion = (stats(x.c).champion || 0) + 1;
        x.c.saisonsGagnees = [...(x.c.saisonsGagnees || []), { mois: m, rang: i + 1 }];
        notifier(x.c, "saison", `Saison terminée : tu finis ${i === 0 ? "1er" : i + 1 + "e"} !`, `Bravo ! Tu reçois : ${recus.join(" + ") || "ta récompense de saison"}.`, "#top?type=saison");
        ajouterActivite("saison", x.c, `finit ${i === 0 ? "champion" : i + 1 + "e"} de la saison ${nomMois(m)}`, { rang: i + 1 });
        return { uuid: x.c.uuid, pseudo: x.c.pseudo, points: x.n, rang: i + 1, recompenses: recus };
      });
      saisons.podiums.push({ mois: m, podium });
      for (const x of top) verifier(x.c);
    }
    saisons.derniere = prec;
    sauverSaisons();
    o.sauverComptes();
  }
  const nomMois = (m) => {
    const [a, n] = m.split("-").map(Number);
    return new Date(Date.UTC(a, n - 1, 15)).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  };

  // ───── à appeler depuis le serveur ─────
  /** Le temps de jeu passe (signe de présence en jeu) : compte du mois, puis succès. */
  function tempsDeJeu(compte, ms) {
    duMois(compte).jeuMs += ms;
  }
  /** Un tour de loterie : compté pour les succès. */
  function tourDeLoterie(compte) {
    stats(compte).loterie = (stats(compte).loterie || 0) + 1;
  }
  /** Une partie lancée, un vote, un ami : on regarde les succès (appelé à la présence et ailleurs). */
  const nouveauCompte = (compte) => ajouterActivite("nouveau", compte, "a rejoint SparnaCraft");

  /** Le soir, une série en danger (pas encore joué aujourd'hui) : un rappel par jour. */
  function rappels(compte) {
    const auj = jourDe(Date.now());
    const s = compte.serie;
    if (s && s.jours >= 2 && s.jour !== auj && heureParis() >= 18 && compte.rappelSerie !== auj && o.serieActuelle(compte) > 0) {
      compte.rappelSerie = auj;
      notifier(compte, "serie", `Ta série de ${s.jours} jours est en danger 🔥`, "Lance une partie avant minuit pour la garder.", "");
    }
    for (const k of compte.coffres || []) {
      if (k.fin && k.fin <= Date.now() && !k.notifie) {
        k.notifie = true;
        notifier(compte, "coffre", `Ton coffre ${NOMS_RARETE[k.rarete]} est prêt !`, "Ouvre-le dans la Boutique pour découvrir ce qu'il contient.", "#boutique");
      }
    }
  }

  const resumeCos = (id) => {
    const c = o.cosmetiques.get(id);
    return c ? { ...o.resume(c), type: c.type, description: c.description || "" } : null;
  };

  const routes = {
    // ───── coffres ─────
    "GET /api/coffres": async (req) => {
      const moi = o.joueurConnecte(req);
      return {
        coffres: (moi.coffres || []).map(vueCoffre),
        // un coffre de secret peut dépasser : on affiche alors une case de plus
        emplacements: moi.role === "admin" ? Math.max(emplacementsDe(moi), (moi.coffres || []).length + 1) : Math.max(emplacementsDe(moi), (moi.coffres || []).length),
        // ouverture express en cours (coffres deux fois plus rapides) : sa fin
        express: expressDe(moi),
        durees: Object.fromEntries(RARETES.map((r) => [r, COFFRES[r].minutes])),
        minutesParJeton: MINUTES_PAR_JETON,
        jetons: o.voteDe(moi.uuid).points,
      };
    },
    // Ce que contient chaque coffre (page Boutique, même sans compte) : durée, bonus, nombre de
    // cosmétiques possibles, et comment l'obtenir
    "GET /api/coffres/infos": async () => {
      const sources = {
        commun: ["Loterie (tour gratuit chaque jour)", "Succès d'argent"],
        rare: ["Loterie", "Succès d'or"],
        epique: ["Loterie", "Succès de platine", "Parrainage (toi et ton filleul)", "Un secret du site"],
        legendaire: ["Loterie", "Succès légendaires", "Premier filleul validé", "Un secret du site"],
        mythique: ["Loterie (très rare)", "5 filleuls validés", "Un secret du site"],
      };
      return {
        emplacements: EMPLACEMENTS,
        minutesParJeton: MINUTES_PAR_JETON,
        coffres: RARETES.map((r) => ({
          rarete: r,
          minutes: COFFRES[r].minutes,
          bonus: COFFRES[r].bonus,
          compensation: Math.round(COFFRES[r].compensation * 1.5),
          cosmetiques: o.lotsLoterie(r).length,
          sources: sources[r],
        })),
      };
    },
    "POST /api/coffres/deverrouiller": async (req, corps) => {
      const moi = o.joueurConnecte(req);
      const k = (moi.coffres || []).find((x) => x.id === corps.id);
      if (!k) throw o.introuvable("Ce coffre n'existe plus.");
      if (k.fin) throw o.interdit("Ce coffre est déjà en train de s'ouvrir.");
      if (moi.role !== "admin" && (moi.coffres || []).some((x) => x.fin && x.fin > Date.now())) throw o.interdit("Un autre coffre est déjà en train de s'ouvrir : un seul à la fois.");
      k.debut = Date.now();
      // ouverture express : deux fois plus vite
      k.duree = Math.round((COFFRES[k.rarete].minutes * 60000) / (expressDe(moi) ? 2 : 1));
      k.fin = k.debut + k.duree;
      o.sauverComptes();
      return { coffre: vueCoffre(k) };
    },
    "POST /api/coffres/accelerer": async (req, corps) => {
      const moi = o.joueurConnecte(req);
      const k = (moi.coffres || []).find((x) => x.id === corps.id);
      if (!k || !k.fin) throw o.interdit("Déverrouille d'abord ce coffre.");
      const reste = Math.max(0, k.fin - Date.now());
      const prix = moi.role === "admin" ? 0 : Math.ceil(reste / 60000 / MINUTES_PAR_JETON); // les admins : gratuit
      const v = o.voteDe(moi.uuid);
      if (v.points < prix) throw o.interdit(`Il te faut ${prix} jetons pour l'ouvrir tout de suite (tu en as ${v.points}).`);
      v.points -= prix;
      k.fin = Date.now();
      k.notifie = true;
      o.sauverComptes();
      o.sauverVotes();
      return { coffre: vueCoffre(k), jetons: v.points, prix };
    },
    "POST /api/coffres/ouvrir": async (req, corps) => {
      const moi = o.joueurConnecte(req);
      const i = (moi.coffres || []).findIndex((x) => x.id === corps.id);
      const k = moi.coffres && moi.coffres[i];
      if (!k) throw o.introuvable("Ce coffre n'existe plus.");
      if (!k.fin || k.fin > Date.now()) throw o.interdit("Ce coffre n'est pas encore déverrouillé.");
      moi.coffres.splice(i, 1);
      const v = o.voteDe(moi.uuid);
      const lots = o.lotsLoterie(k.rarete).filter((c) => !o.peutPorter(moi, c));
      let gain;
      if (lots.length) {
        const c = lots[crypto.randomInt(lots.length)];
        debloquer(moi, c.id);
        gain = { cosmetique: { id: c.id, nom: c.nom, type: c.type, rarete: c.rarete, url: o.urlTexture(c.hash), modele: o.urlModele(c) } };
        if (["epique", "legendaire", "mythique"].includes(c.rarete)) ajouterActivite("cosmetique", moi, `a trouvé ${c.nom} dans un coffre ${NOMS_RARETE[k.rarete]}`, { rarete: c.rarete });
      } else if (k.source === "soutien") {
        // un coffre de soutien (payé en euros) ne donne jamais de jetons, la monnaie du jeu : des Étoiles
        const e = { commun: 50, rare: 120, epique: 250, legendaire: 500, mythique: 1000 }[k.rarete];
        moi.etoiles = (moi.etoiles || 0) + e;
        gain = { etoiles: e, deja: true };
      } else {
        const p = Math.round(COFFRES[k.rarete].compensation * 1.5);
        v.points += p;
        gain = { points: p, deja: true };
      }
      const bonus = k.source === "soutien" ? 0 : COFFRES[k.rarete].bonus;
      v.points += bonus;
      stats(moi).coffres = (stats(moi).coffres || 0) + 1;
      if (k.rarete === "mythique") stats(moi).coffresMythiques = (stats(moi).coffresMythiques || 0) + 1;
      duMois(moi).coffres += 1;
      o.sauverComptes();
      o.sauverVotes();
      const succes = verifier(moi);
      return { rarete: k.rarete, ...gain, bonus, jetons: v.points, succes };
    },

    // ───── succès ─────
    "GET /api/succes": async (req) => {
      const moi = o.joueurConnecte(req);
      verifier(moi);
      const val = valeurs(moi);
      const liste = SUCCES.map((s) => {
        const obtenu = (moi.succes || {})[s.id] || null;
        const cache = s.secret && !obtenu;
        return {
          id: s.id,
          cat: s.cat,
          palier: s.palier,
          nom: cache ? "Succès secret" : s.nom,
          desc: cache ? "Un succès caché : à toi de le découvrir…" : s.desc,
          val: Math.min(s.but, Math.floor((val[s.cle] || 0) * 10) / 10),
          but: s.but,
          obtenu,
          recompense: PALIERS[s.palier],
          bonus: s.cat === "secrets" ? texteBonus(s.id === "chasseur-oeufs" ? RECOMPENSE_TOUS : (SECRETS.find((x) => `secret-${x.id}` === s.id) || {}).recompense) : "",
          secret: !!cache,
        };
      });
      return { categories: CATEGORIES, succes: liste, obtenus: liste.filter((s) => s.obtenu).length, total: liste.length, paliers: PALIERS, vitrine: vitrineIds(moi), vitrineMax: VITRINE, titre: titreDe(moi) ? moi.titreSucces : null };
    },
    // La vitrine : jusqu'à 3 succès obtenus, affichés sur le profil public
    "POST /api/succes/vitrine": async (req, corps) => {
      const moi = o.joueurConnecte(req);
      const ids = Array.isArray(corps && corps.ids) ? [...new Set(corps.ids.map(String))] : [];
      if (ids.length > VITRINE) throw o.invalide(`Ta vitrine tient ${VITRINE} succès au plus.`);
      for (const id of ids) if (!(moi.succes || {})[id]) throw o.invalide("Tu ne peux épingler qu'un succès que tu as obtenu.");
      moi.vitrineSucces = ids;
      o.sauverComptes();
      return { vitrine: ids };
    },

    // Le titre : un succès obtenu, affiché sous le pseudo ({ id } ; id vide : plus de titre)
    "POST /api/succes/titre": async (req, corps) => {
      const moi = o.joueurConnecte(req);
      const id = String((corps && corps.id) || "");
      if (!id) delete moi.titreSucces;
      else {
        if (!SUCCES.some((s) => s.id === id)) throw o.introuvable("Ce succès n'existe pas.");
        if (!(moi.succes || {})[id]) throw o.invalide("Ce titre se gagne avec son succès : obtiens-le d'abord.");
        moi.titreSucces = id;
      }
      o.sauverComptes();
      return { titre: titreDe(moi) };
    },

    // ───── secrets du site (easter eggs) ─────
    "GET /api/secrets": async (req) => {
      const moi = o.joueurConnecte(req);
      return { trouves: Object.keys(moi.secrets || {}), total: SECRETS.length };
    },
    "POST /api/secrets": async (req, corps) => {
      const moi = o.joueurConnecte(req);
      const s = SECRETS.find((x) => x.id === String((corps && corps.id) || ""));
      if (!s) throw o.introuvable("Ce secret n'existe pas… ou pas encore.");
      moi.secrets = moi.secrets || {};
      const trouves = () => SECRETS.filter((x) => moi.secrets[x.id]).length;
      if (moi.secrets[s.id]) return { deja: true, nom: s.nom, trouves: trouves(), total: SECRETS.length };
      moi.secrets[s.id] = Date.now();
      const gain = recompenser(moi, s.recompense);
      let tous = "";
      if (trouves() === SECRETS.length) {
        tous = recompenser(moi, RECOMPENSE_TOUS);
        ajouterActivite("secret", moi, "a trouvé tous les secrets du site !");
        notifier(moi, "secret", "Tous les secrets trouvés !", `Bravo, chasseur d'œufs. Récompense : ${tous}.`, "#vestiaire");
      } else {
        // on ne dit pas lequel : ce serait le révéler
        ajouterActivite("secret", moi, "a découvert un secret caché sur le site 🥚");
      }
      notifier(moi, "secret", `Secret trouvé : ${s.nom}`, `Récompense : ${gain}.`, "#succes");
      o.sauverComptes();
      o.sauverVotes();
      const succes = verifier(moi);
      // les succès débloqués à l'instant, par leur nom : le site les annonce tout de suite
      const succesNoms = succes.map((id) => (SUCCES.find((x) => x.id === id) || {}).nom).filter(Boolean);
      return { nom: s.nom, gain, tous, trouves: trouves(), total: SECRETS.length, succes, succesNoms, coffre: !!s.recompense.coffre };
    },

    // ───── parrainage ─────
    "GET /api/parrainage": async (req) => {
      const moi = o.joueurConnecte(req);
      verifier(moi);
      const parrain = moi.parrain ? o.compteParUuid(moi.parrain) : null;
      const filleuls = Object.values(o.comptes)
        .filter((x) => x.parrain === moi.uuid)
        .sort((a, b) => (b.parrainDate || 0) - (a.parrainDate || 0))
        .map((x) => ({ name: x.pseudo, depuis: x.parrainDate || x.cree, heures: Math.round(((x.tempsJeuMs || 0) / 3600000) * 10) / 10, valide: !!x.parrainValide }));
      const valides = filleuls.filter((f) => f.valide).length;
      return {
        parrain: parrain ? { name: parrain.pseudo, valide: !!moi.parrainValide, heures: Math.round(((moi.tempsJeuMs || 0) / 3600000) * 10) / 10 } : null,
        peutDeclarer: peutDeclarer(moi),
        finDeclaration: (moi.cree || 0) + PARRAINAGE.jours * 86400000,
        heures: PARRAINAGE.heures,
        filleuls,
        valides,
        recompenses: { filleul: PARRAINAGE.filleul, parrain: PARRAINAGE.parrain },
        paliers: PARRAINAGE.paliers.map((p) => ({ n: p.n, coffre: p.coffre || null, jetons: p.jetons || 0, cosmetique: p.cosmetique ? resumeCos(p.cosmetique) : null, atteint: valides >= p.n })),
        pseudo: moi.pseudo,
      };
    },
    "POST /api/parrainage": async (req, corps) => {
      const moi = o.joueurConnecte(req);
      if (moi.parrain) throw o.interdit("Tu as déjà un parrain.");
      if (!peutDeclarer(moi)) throw o.interdit(`Le parrain se déclare dans les ${PARRAINAGE.jours} jours qui suivent l'inscription.`);
      const p = declarerParrain(moi, corps.pseudo);
      o.sauverComptes();
      return { parrain: p.pseudo };
    },

    // ───── saison ─────
    "GET /api/saison": async (req) => {
      cloturerSaisons();
      let moi = null;
      try {
        if (req.headers["authorization"]) moi = o.joueurConnecte(req);
      } catch {
        moi = null;
      }
      const m = moisDe(Date.now());
      const cl = classementSaison(m);
      return {
        mois: m,
        nom: nomMois(m),
        fin: finDuMois(),
        recompenses: recompensesSaison(m).map((liste, i) => {
          const lots = liste.map(decrireRecompense);
          return { rang: i + 1, cosmetique: (lots.find((l) => l.cosmetique) || {}).cosmetique || null, lots };
        }),
        bareme: "1 point par 10 min de jeu, 10 par vote, 3 par coffre ouvert, et les points des succès (5 à 80).",
        precedentes: saisons.podiums.slice(-6).reverse().map((s) => ({ mois: s.mois, nom: nomMois(s.mois), podium: s.podium.map((p) => ({ rang: p.rang, name: p.pseudo, points: p.points })) })),
        moi: moi ? { points: pointsSaison(moi, m), rang: cl.findIndex((x) => x.c.uuid === moi.uuid) + 1 || null } : null,
      };
    },

    // ───── fil d'activité ─────
    "GET /api/communaute/activite": async () => ({ activite: activite.slice(-40).reverse() }),

    // ───── notifications (launcher) : celles d'après `apres` (ms) ─────
    "GET /api/notifications": async (req, corps, url) => {
      const moi = o.joueurConnecte(req);
      rappels(moi);
      verifier(moi);
      const apres = Number(url.searchParams.get("apres")) || 0;
      return { notifications: (moi.notifs || []).filter((n) => n.quand > apres), maintenant: Date.now() };
    },
  };

  // le podium du mois passé est remis au démarrage, puis toutes les heures
  cloturerSaisons();
  setInterval(cloturerSaisons, 3600 * 1000).unref();

  return {
    routes,
    verifier,
    notifier,
    donnerCoffre,
    ajouterActivite,
    tempsDeJeu,
    tourDeLoterie,
    nouveauCompte,
    parrainValable,
    declarerParrain,
    peutDeclarer,
    pointsSaison,
    moisDe,
    coffresPrets: (c) => (c.coffres || []).filter((k) => k.fin && k.fin <= Date.now()).length,
    titreDe,
    // la chasse aux secrets du site : combien trouvés, sur combien
    secretsDe: (c) => ({ trouves: SECRETS.filter((x) => (c.secrets || {})[x.id]).length, total: SECRETS.length }),
    succesDe: (c) => {
      const ids = Object.entries(c.succes || {}).sort((a, b) => b[1] - a[1]).map(([id]) => id);
      const ordre = ["legendaire", "platine", "or", "argent", "bronze"];
      const vitrine = SUCCES.filter((s) => ids.includes(s.id)).sort((a, b) => ordre.indexOf(a.palier) - ordre.indexOf(b.palier)).slice(0, 6).map((s) => ({ id: s.id, nom: s.nom, palier: s.palier }));
      // epingles : les 3 succès choisis par le joueur (sa vitrine), affichés en grand sur son profil
      return { obtenus: ids.length, total: SUCCES.length, vitrine, epingles: vitrineDe(c), titre: titreDe(c) };
    },
    /** Tous les succès et secrets, avec leur récompense et combien de joueurs les ont (panneau). */
    quetesPanneau() {
      const liste = Object.values(o.comptes);
      return {
        categories: CATEGORIES,
        succes: SUCCES.map((s) => ({
          id: s.id, cat: s.cat, cle: s.cle, but: s.but, palier: s.palier, nom: s.nom, desc: s.desc, secret: !!s.secret,
          recompense: PALIERS[s.palier],
          obtenus: liste.filter((c) => (c.succes || {})[s.id]).length,
        })),
        secrets: SECRETS.map((s) => ({ id: s.id, nom: s.nom, palier: s.palier, indice: s.indice, recompense: s.recompense, trouves: liste.filter((c) => (c.secrets || {})[s.id]).length })),
        tousLesSecrets: RECOMPENSE_TOUS,
        joueurs: liste.length,
      };
    },
    // les récompenses (saisons, loterie, panneau)
    AVANTAGES,
    TYPES_RECOMPENSE,
    normaliserRecompense,
    decrireRecompense,
    donnerRecompense,
    emplacementsDe,
    COFFRES_EMPLACEMENTS_MAX: EMPLACEMENTS + EMPLACEMENTS_BONUS_MAX,
    expressDe,
    recompensesSaison,
    nomMois,
    classementSaison,
    /** Ce que le panneau montre des saisons : les mois préparés et les podiums passés. */
    saisonsPanneau: () => ({ derniere: saisons.derniere, planifiees: saisons.planifiees, podiums: saisons.podiums.slice(-24) }),
    /** Prépare les récompenses d'un mois (null : revenir aux pièces habituelles). */
    planifierSaison(m, listes) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) throw o.invalide("Mois attendu : AAAA-MM.");
      if (saisons.derniere && m <= saisons.derniere) throw o.invalide("Cette saison est déjà terminée.");
      if (listes === null) delete saisons.planifiees[m];
      else {
        if (!Array.isArray(listes) || listes.length !== 3) throw o.invalide("Trois listes de récompenses : 1er, 2e et 3e.");
        saisons.planifiees[m] = listes.map((l) => (Array.isArray(l) ? l.slice(0, 8).map(normaliserRecompense) : []));
      }
      sauverSaisons();
      return recompensesSaison(m);
    },
    saisonsDe: (c) => (c.saisonsGagnees || []).map((s) => ({ ...s, nom: nomMois(s.mois) })),
    COFFRES,
  };
}

module.exports = { creer, SUCCES, COFFRES, PODIUM, PARRAINAGE, AVANTAGES, TYPES_RECOMPENSE };
