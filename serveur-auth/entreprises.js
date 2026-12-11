// Les entreprises de SparnaCraft : des joueurs se regroupent sous un nom, choisissent un métier, et
// font tourner leur affaire ensemble. L'écran est en jeu (/entreprise, mod SparnaCraft Market).
//
// - Créer coûte CREATION jetons.
// - Trois rôles, montrés en hiérarchie : le dirigeant (« patron » : tout), les cadres
//   (« directeur » : recruter, renvoyer un employé, acheter une amélioration, écrire l'annonce), les
//   employés (déposer, livrer les contrats).
// - Le statut (STATUTS, d'Indépendant à Kador) : chaque palier se gagne en finissant ses quêtes et
//   en payant son prix ; il donne des places et débloque des fonctions (STATUT_POUR). Au départ,
//   1 ou 2 places selon le métier (PLACES_DEPART).
// - La trésorerie : chacun y dépose ses jetons ; seul le patron en retire. Les salaires réglés par
//   le patron sont versés chaque jour (à minuit, heure de Paris), tant que la trésorerie suit.
// - Les contrats : chaque jour, des commandes du métier de l'entreprise (« 64 blés »). Les membres
//   livrent les objets depuis leur inventaire (en jeu) ou leur dépôt du market. Un contrat rempli
//   paie la trésorerie et donne de l'expérience : l'entreprise monte de niveau.
// - Les améliorations s'achètent avec la trésorerie.
// - Sortir des jetons de la trésorerie vers son solde (retrait, dissolution) coûte une taxe de
//   TAXE_STATUT selon le statut (les salaires n'en ont pas : ils sont plafonnés).
// - Un joueur fait partie de ENTREPRISES_MAX entreprises au plus. Les routes d'une entreprise
//   prennent laquelle dans l'adresse (« ?e=<id> ») ; sans, la première.
// - Le logo : 16 × 16 pixels dessinés en jeu, une couleur de PALETTE_LOGO par pixel.
// - Les services : un texte libre où l'entreprise écrit ce qu'elle propose et ses tarifs. Un
//   joueur la « mandate » : il décrit sa demande et paie d'avance le prix convenu, les jetons
//   restent bloqués jusqu'à ce qu'il confirme le travail (ou 3 jours après la livraison), puis
//   vont à la trésorerie. Refusé, abandonné ou pas fait à temps : il est remboursé.
// - Les contrats ne demandent que des objets du jeu de base : ils se livrent dans tous les builds.
//
// Données : entreprises.json { entreprises: [...], mandats: [...] }.
"use strict";

const crypto = require("crypto");

const CREATION = 500;
const NIVEAU_MAX = 10;
const SALAIRE_MAX = 500;
const JOURNAL_MAX = 60;
const CONTRAT_HEURES = 48;
/** La part prise quand des jetons passent de la trésorerie au solde d'un joueur. */
const TAXE_RETRAIT = 0.1;
/** Le logo : LOGO_COTE × LOGO_COTE pixels, un chiffre en base 32 par pixel (« 0 » : transparent),
 *  l'indice de sa couleur dans PALETTE_LOGO. Les 16 premières ne bougent pas (anciens logos). */
const LOGO_COTE = 16;
const PALETTE_LOGO = [
  "", "#FFFFFF", "#9AA9C9", "#3B4560", "#101626", "#E0453F", "#F28C28", "#F2C14E", "#8BC34A", "#2E9E4C", "#4FC3F7", "#3F6FE0", "#7C4DFF", "#E06AB8", "#8D5A35", "#F5D7B0",
  "#7A1F2B", "#FF9E8A", "#FFE08A", "#556B2F", "#1B5E3A", "#26A69A", "#0D2C6B", "#B39DDB", "#6A1B4D", "#4A2C1D",
];
const LOGO_CHIFFRES = "0123456789abcdefghijklmnopqrstuv".slice(0, PALETTE_LOGO.length);
const ENTREPRISES_MAX = 3;
/** Le texte des services : SERVICES_MAX caractères, SERVICES_LIGNES lignes au plus. */
const SERVICES_MAX = 600;
const SERVICES_LIGNES = 12;
const PRIX_MANDAT_MAX = 100000;
const DELAI_MANDAT = 7;
const MANDATS_EN_COURS_MAX = 5;
const MANDATS_GARDES = 600;
/** Un service livré et pas confirmé par le client : payé tout seul au bout de ce délai. */
const CONFIRMATION_AUTO_MS = 3 * 24 * 3600000;
const STATUTS_MANDAT = { attente: "En attente", encours: "Accepté", livre: "Livré", termine: "Terminé", refuse: "Refusé", annule: "Annulé", abandonne: "Abandonné" };
// les identifiants restent (données) ; les noms montrés : la hiérarchie Dirigeant, Cadre, Employé
const ROLES = { patron: "Dirigeant", directeur: "Cadre", employe: "Employé" };

/** Les places de départ selon le métier (1 ou 2), avant les statuts et les Bureaux. */
const PLACES_DEPART = { ferme: 2, mine: 1, batiment: 2, industrie: 1, forge: 1, alchimie: 1, restauration: 2, transport: 2 };

/** Les statuts, du plus petit au plus grand : chacun se débloque en finissant ses quêtes, puis en
 *  payant son prix avec la trésorerie (le dirigeant). `places` : les places en plus du départ ;
 *  `debloque` : ce qu'il ouvre. Les quêtes mesurent l'entreprise (voir `mesure`). */
const STATUTS = [
  { id: "independant", nom: "Indépendant", places: 0, prix: 0, quetes: [], debloque: ["Les contrats et la trésorerie", "Inviter des membres"] },
  {
    id: "micro", nom: "Micro-entreprise", places: 1, prix: 200,
    quetes: [["contrats", 3, "Remplir 3 contrats"], ["livres", 150, "Livrer 150 objets"], ["tresor", 300, "Avoir 300 jetons en trésorerie"], ["jours", 1, "Exister depuis 1 jour"]],
    debloque: ["Le logo", "Les salaires", "+1 place"],
  },
  {
    id: "tpe", nom: "TPE", places: 3, prix: 600,
    quetes: [["contrats", 10, "Remplir 10 contrats"], ["niveau", 3, "Atteindre le niveau 3"], ["membres", 2, "Être 2 membres"], ["logo", 1, "Dessiner un logo"], ["livres", 600, "Livrer 600 objets"]],
    debloque: ["Les services et les mandats", "+2 places"],
  },
  {
    id: "pme", nom: "PME", places: 6, prix: 1500,
    quetes: [["contrats", 25, "Remplir 25 contrats"], ["services", 1, "Écrire ses services"], ["mandats", 3, "Terminer 3 mandats"], ["membres", 3, "Être 3 membres"], ["niveau", 5, "Atteindre le niveau 5"], ["tresor", 2000, "Avoir 2 000 jetons en trésorerie"]],
    debloque: ["Les améliorations", "Le recrutement ouvert", "+3 places"],
  },
  {
    id: "grande", nom: "Grande entreprise", places: 10, prix: 4000,
    quetes: [["contrats", 60, "Remplir 60 contrats"], ["mandats", 10, "Terminer 10 mandats"], ["membres", 6, "Être 6 membres"], ["ameliorations", 4, "Acheter 4 niveaux d'améliorations"], ["niveau", 7, "Atteindre le niveau 7"], ["jours", 14, "Exister depuis 14 jours"]],
    debloque: ["+1 contrat par jour", "Taxe de retrait à 8 %", "+4 places"],
  },
  {
    id: "kador", nom: "Kador", places: 15, prix: 10000,
    quetes: [["contrats", 150, "Remplir 150 contrats"], ["mandats", 30, "Terminer 30 mandats"], ["membres", 10, "Être 10 membres"], ["ameliorations", 9, "Acheter 9 niveaux d'améliorations"], ["niveau", 10, "Atteindre le niveau 10"], ["livres", 20000, "Livrer 20 000 objets"], ["tresor", 15000, "Avoir 15 000 jetons en trésorerie"]],
    debloque: ["+1 contrat par jour", "Taxe de retrait à 5 %", "Le badge doré dans l'annuaire", "+5 places"],
  },
];
/** Le statut demandé pour chaque fonction. */
const STATUT_POUR = { logo: 1, salaires: 1, services: 2, ameliorations: 3, ouvert: 3 };
const TAXE_STATUT = [0.1, 0.1, 0.1, 0.1, 0.08, 0.05];
const RECRUTEMENTS = { ouvert: "Ouvert à tous", candidature: "Sur candidature", ferme: "Fermé" };

/** Les métiers : le nom, l'objet du jeu qui sert d'icône, la couleur, le bonus, et ce que les contrats
 *  demandent ([objet du jeu, nom, prix d'un objet en jetons, lot]). */
const TYPES = {
  ferme: {
    nom: "Ferme",
    icone: "minecraft:wheat",
    couleur: "#8BC34A",
    slogan: "Cultures, élevage et récoltes",
    bonus: "Récoltes abondantes : +1 contrat par jour.",
    contrats: [
      ["minecraft:wheat", "Blé", 0.5, 64], ["minecraft:carrot", "Carotte", 0.5, 64], ["minecraft:potato", "Pomme de terre", 0.5, 64],
      ["minecraft:beetroot", "Betterave", 0.6, 64], ["minecraft:sugar_cane", "Canne à sucre", 0.6, 64], ["minecraft:pumpkin", "Citrouille", 1.5, 32],
      ["minecraft:melon_slice", "Tranche de pastèque", 0.4, 64], ["minecraft:egg", "Œuf", 0.8, 16], ["minecraft:leather", "Cuir", 2, 32],
      ["minecraft:white_wool", "Laine", 1.5, 32], ["minecraft:bread", "Pain", 1.6, 32],
    ],
  },
  mine: {
    nom: "Mine",
    icone: "minecraft:iron_pickaxe",
    couleur: "#90A4AE",
    slogan: "Galeries, filons et minerais",
    bonus: "Filon : +15 % de jetons sur les contrats.",
    contrats: [
      ["minecraft:cobblestone", "Pierre taillée", 0.1, 64], ["minecraft:coal", "Charbon", 0.8, 64], ["minecraft:raw_iron", "Fer brut", 2, 32],
      ["minecraft:raw_copper", "Cuivre brut", 1, 64], ["minecraft:raw_gold", "Or brut", 3, 16], ["minecraft:redstone", "Redstone", 0.8, 64],
      ["minecraft:lapis_lazuli", "Lapis-lazuli", 1, 64], ["minecraft:diamond", "Diamant", 25, 4], ["minecraft:cobbled_deepslate", "Ardoise des abîmes taillée", 0.15, 64],
      ["minecraft:obsidian", "Obsidienne", 4, 16],
    ],
  },
  batiment: {
    nom: "Bâtiment",
    icone: "minecraft:bricks",
    couleur: "#E07A5F",
    slogan: "Chantiers, matériaux et grands travaux",
    bonus: "Chantiers : +25 % d'expérience sur les contrats.",
    contrats: [
      ["minecraft:bricks", "Briques", 1.5, 64], ["minecraft:stone_bricks", "Pierres taillées", 0.4, 64], ["minecraft:oak_planks", "Planches de chêne", 0.3, 64],
      ["minecraft:oak_log", "Bûche de chêne", 1, 64], ["minecraft:glass", "Verre", 0.8, 64], ["minecraft:smooth_stone", "Pierre lisse", 0.5, 64],
      ["minecraft:terracotta", "Terre cuite", 0.8, 64], ["minecraft:sand", "Sable", 0.2, 64], ["minecraft:stone", "Roche", 0.2, 64],
    ],
  },
  industrie: {
    nom: "Industrie",
    icone: "minecraft:piston",
    couleur: "#F2C14E",
    slogan: "Machines, redstone et mécanismes",
    bonus: "Chaînes de montage : les contrats demandent 15 % d'objets en moins.",
    contrats: [
      ["minecraft:piston", "Piston", 3, 16], ["minecraft:sticky_piston", "Piston collant", 5, 8], ["minecraft:observer", "Observateur", 4, 16],
      ["minecraft:repeater", "Répéteur", 2, 16], ["minecraft:comparator", "Comparateur", 4, 8], ["minecraft:redstone_torch", "Torche de redstone", 0.6, 64],
      ["minecraft:dispenser", "Distributeur", 4, 8], ["minecraft:hopper", "Entonnoir", 9, 4], ["minecraft:copper_ingot", "Lingot de cuivre", 1.2, 64],
      ["minecraft:iron_bars", "Barreaux de fer", 0.8, 32],
    ],
  },
  forge: {
    nom: "Forge",
    icone: "minecraft:anvil",
    couleur: "#B0BEC5",
    slogan: "Armes, armures et outils",
    bonus: "Trempe : les améliorations coûtent 15 % de moins.",
    contrats: [
      ["minecraft:iron_ingot", "Lingot de fer", 2.5, 64], ["minecraft:iron_sword", "Épée en fer", 6, 4], ["minecraft:iron_helmet", "Casque en fer", 12, 2],
      ["minecraft:iron_chestplate", "Plastron en fer", 18, 2], ["minecraft:shield", "Bouclier", 5, 4], ["minecraft:bow", "Arc", 4, 4],
      ["minecraft:arrow", "Flèche", 0.3, 64], ["minecraft:crossbow", "Arbalète", 8, 2], ["minecraft:iron_pickaxe", "Pioche en fer", 8, 4],
    ],
  },
  alchimie: {
    nom: "Alchimie",
    icone: "minecraft:brewing_stand",
    couleur: "#B388FF",
    slogan: "Ingrédients, élixirs et laboratoire",
    bonus: "Distillation : la trésorerie gagne 1 % par jour (jusqu'à 200 jetons).",
    contrats: [
      ["minecraft:glass_bottle", "Fiole", 0.5, 32], ["minecraft:blaze_powder", "Poudre de blaze", 3, 16], ["minecraft:nether_wart", "Verrue du Nether", 1, 64],
      ["minecraft:glowstone_dust", "Poudre lumineuse", 0.8, 64], ["minecraft:spider_eye", "Œil d'araignée", 1.5, 16], ["minecraft:sugar", "Sucre", 0.5, 64],
      ["minecraft:fermented_spider_eye", "Œil d'araignée fermenté", 3, 8], ["minecraft:magma_cream", "Crème de magma", 4, 8], ["minecraft:ghast_tear", "Larme de ghast", 20, 2],
    ],
  },
  restauration: {
    nom: "Restauration",
    icone: "minecraft:cake",
    couleur: "#FF8A80",
    slogan: "Cuisine, banquets et bonnes tables",
    bonus: "Bonne table : +1 place à chaque nouveau statut.",
    contrats: [
      ["minecraft:bread", "Pain", 1.6, 32], ["minecraft:cooked_beef", "Steak", 2, 32], ["minecraft:cooked_porkchop", "Côtelette cuite", 2, 32],
      ["minecraft:baked_potato", "Pomme de terre cuite", 0.8, 64], ["minecraft:cookie", "Cookie", 0.5, 64], ["minecraft:pumpkin_pie", "Tarte à la citrouille", 3, 16],
      ["minecraft:cake", "Gâteau", 12, 2], ["minecraft:cooked_chicken", "Poulet rôti", 1.8, 32], ["minecraft:mushroom_stew", "Ragoût de champignons", 3, 4],
    ],
  },
  transport: {
    nom: "Transport",
    icone: "minecraft:minecart",
    couleur: "#4FC3F7",
    slogan: "Rails, entrepôts et livraisons",
    bonus: "Réseau : les contrats durent 3 jours au lieu de 2, et rapportent 10 % de plus.",
    contrats: [
      ["minecraft:rail", "Rail", 0.6, 64], ["minecraft:powered_rail", "Rail de propulsion", 4, 16], ["minecraft:minecart", "Wagonnet", 8, 4],
      ["minecraft:chest", "Coffre", 1.5, 16], ["minecraft:barrel", "Tonneau", 1.5, 16], ["minecraft:oak_boat", "Bateau en chêne", 2, 4],
      ["minecraft:hopper", "Entonnoir", 9, 4], ["minecraft:detector_rail", "Rail détecteur", 3, 16], ["minecraft:lead", "Laisse", 3, 4],
    ],
  },
};

/** Les améliorations : 3 niveaux chacune, le prix et le niveau d'entreprise demandé pour chaque. */
const AMELIORATIONS = {
  bureaux: { nom: "Bureaux", icone: "minecraft:oak_door", effet: "+2 places de membres par niveau", prix: [300, 800, 2000], niveau: [1, 3, 5] },
  reseau: { nom: "Réseau commercial", icone: "minecraft:writable_book", effet: "+1 contrat par jour par niveau", prix: [400, 1000, 2500], niveau: [2, 4, 6] },
  entrepot: { nom: "Entrepôt", icone: "minecraft:barrel", effet: "+10 % de jetons sur les contrats par niveau", prix: [500, 1200, 3000], niveau: [2, 5, 8] },
  formation: { nom: "Formation", icone: "minecraft:enchanting_table", effet: "+15 % d'expérience par niveau", prix: [300, 900, 2200], niveau: [1, 4, 7] },
};

/** L'expérience pour atteindre un niveau (1 au départ). */
const xpPour = (n) => 150 * (n - 1) * n;
const niveauDe = (xp) => {
  let n = 1;
  while (n < NIVEAU_MAX && xp >= xpPour(n + 1)) n++;
  return n;
};
/** Le jour, à Paris : les salaires et les contrats changent à minuit. */
const jourDe = (t) => {
  const p = new Date(new Date(t).toLocaleString("en-US", { timeZone: "Europe/Paris" }));
  return Math.floor(Date.UTC(p.getFullYear(), p.getMonth(), p.getDate()) / 86400000);
};

function creer(o) {
  const { visageDe, comptes, compteParUuid, voteDe, sauverVotes, joueurConnecte, lireJson, ecrireJson, interdit, invalide, introuvable, progression, sauverComptes, market } = o;

  const donnees = lireJson("entreprises.json", { entreprises: [] });
  donnees.mandats = donnees.mandats || [];
  donnees.entreprises = donnees.entreprises || [];
  const sauver = () => ecrireJson("entreprises.json", donnees);

  const propre = (t, n) => String(t ?? "").replace(/[\u0000-\u001f\u007f§<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
  const entier = (v, min, max, nom) => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < min || n > max) throw invalide(`${nom} : un nombre entier de ${min} à ${max}.`);
    return n;
  };
  const membreDe = (e, uuid) => e.membres.find((m) => m.uuid === uuid);
  const entreprisesDe = (uuid) => donnees.entreprises.filter((e) => membreDe(e, uuid));
  const entrepriseDe = (uuid) => entreprisesDe(uuid)[0];
  /** L'entreprise demandée dans l'adresse (« ?e=<id> »), ou rien. */
  const idDemande = (req) => {
    try {
      return new URL(req.url || "/", "http://x").searchParams.get("e") || "";
    } catch {
      return "";
    }
  };
  /** Le texte des services : ses retours à la ligne gardés, rien d'autre de spécial. */
  const texteServices = (t) =>
    String(t ?? "")
      .replace(/\r/g, "")
      .split("\n")
      .map((l) => l.replace(/[\u0000-\u001f\u007f§<>]/g, "").replace(/\s+/g, " ").trim())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .split("\n")
      .slice(0, SERVICES_LIGNES)
      .join("\n")
      .slice(0, SERVICES_MAX);
  /** Les services d'avant (une liste d'offres) deviennent un texte. */
  const servicesDe = (e) =>
    e.services ?? (e.offres || []).map((o) => `${o.titre} : ${o.prix} jetons${o.description ? ` (${o.description})` : ""}`).join("\n");
  const trouver = (id) => {
    const e = donnees.entreprises.find((x) => x.id === id);
    if (!e) throw introuvable("Cette entreprise n'existe plus.");
    return e;
  };
  const pseudoDe = (uuid) => (compteParUuid(uuid) || {}).pseudo || "?";

  // ───── les effets du métier et des améliorations ─────
  const niv = (e, a) => (e.ameliorations && e.ameliorations[a]) || 0;
  // ───── le statut (Indépendant … Kador) et ses quêtes ─────
  const statutDe = (e) => Math.min(Math.max(e.statut || 0, 0), STATUTS.length - 1);
  const livresDe = (e) => e.livreTotal ?? e.membres.reduce((s, m) => s + (m.livre || 0), 0);
  /** Où en est l'entreprise sur ce que mesure une quête. */
  function mesure(e, quoi) {
    switch (quoi) {
      case "contrats": return e.contratsFaits || 0;
      case "mandats": return e.mandatsFaits || 0;
      case "niveau": return niveauDe(e.xp);
      case "tresor": return e.tresor;
      case "membres": return e.membres.length;
      case "livres": return livresDe(e);
      case "jours": return Math.floor((Date.now() - (e.cree || Date.now())) / 86400000);
      case "logo": return e.logo ? 1 : 0;
      case "services": return servicesDe(e) ? 1 : 0;
      case "ameliorations": return Object.values(e.ameliorations || {}).reduce((s, n) => s + n, 0);
      default: return 0;
    }
  }
  const quetesDe = (e, k) => STATUTS[k].quetes.map(([quoi, cible, nom]) => {
    const valeur = mesure(e, quoi);
    return { quoi, nom, valeur: Math.min(valeur, cible), cible, fait: valeur >= cible };
  });
  /** Refuse une fonction que le statut n'a pas encore débloquée. */
  function exigerStatut(e, quoi) {
    const k = STATUT_POUR[quoi];
    if (statutDe(e) < k) throw interdit(`Il faut être ${STATUTS[k].nom} pour ça : ouvre l'onglet Évolution.`);
  }
  const placesDe = (e) => (PLACES_DEPART[e.type] || 1) + STATUTS[statutDe(e)].places + 2 * niv(e, "bureaux") + (e.type === "restauration" ? statutDe(e) : 0);
  const nbContratsDe = (e) => 3 + niv(e, "reseau") + (e.type === "ferme" ? 1 : 0) + (statutDe(e) >= 4 ? 1 : 0) + (statutDe(e) >= 5 ? 1 : 0);
  const gainJetons = (e) => 1 + 0.1 * niv(e, "entrepot") + (e.type === "mine" ? 0.15 : 0) + (e.type === "transport" ? 0.1 : 0);
  const gainXp = (e) => 1 + 0.15 * niv(e, "formation") + (e.type === "batiment" ? 0.25 : 0);
  const prixAmelioration = (e, a, n) => Math.round(AMELIORATIONS[a].prix[n] * (e.type === "forge" ? 0.85 : 1));

  function noter(e, texte, qui = "") {
    e.journal = [...(e.journal || []), { quand: Date.now(), texte, qui }].slice(-JOURNAL_MAX);
  }
  function prevenir(uuid, titre, texte) {
    const c = compteParUuid(uuid);
    if (c && progression) progression.notifier(c, "entreprise", titre, texte, "");
  }
  const prevenirTous = (e, titre, texte, sauf) => e.membres.filter((m) => m.uuid !== sauf).forEach((m) => prevenir(m.uuid, titre, texte));
  function mouvement(uuid, type, montant) {
    const v = voteDe(uuid);
    v.points += montant;
    v.atm = [...(v.atm || []), { type, montant, quand: Date.now() }].slice(-30);
  }

  // ───── ce qui se passe avec le temps : salaires, intérêts, contrats ─────
  function nouveauContrat(e, maintenant) {
    const t = TYPES[e.type];
    const pris = new Set((e.contrats || []).map((c) => c.objet));
    const libres = t.contrats.filter((c) => !pris.has(c[0]));
    const [objet, nom, prix, lot] = (libres.length ? libres : t.contrats)[crypto.randomInt(libres.length || t.contrats.length)];
    const n = niveauDe(e.xp);
    const lots = 1 + crypto.randomInt(2 + Math.floor(n / 2));
    const quantite = Math.max(1, Math.round(lot * lots * (e.type === "industrie" ? 0.85 : 1)));
    // payé environ 40 % au-dessus du prix de l'objet seul : un contrat vaut mieux qu'une vente
    const base = prix * lot * lots * 1.4;
    return {
      id: crypto.randomBytes(5).toString("hex"),
      objet,
      nom,
      quantite,
      livre: 0,
      recompense: Math.max(5, Math.round(base * gainJetons(e))),
      xp: Math.max(5, Math.round((20 + base * 0.6) * gainXp(e))),
      fin: maintenant + (e.type === "transport" ? 72 : CONTRAT_HEURES) * 3600000,
      livreurs: {},
    };
  }

  /** Remet l'entreprise à l'heure : jours passés (salaires, intérêts) et contrats. Vrai si elle a changé. */
  function aJour(e, maintenant = Date.now()) {
    let change = false;
    const aujourdhui = jourDe(maintenant);
    e.jour = e.jour || aujourdhui;
    // au plus une semaine de rattrapage
    for (let j = Math.max(e.jour, aujourdhui - 7); j < aujourdhui; j++) {
      change = true;
      if (e.type === "alchimie" && e.tresor > 0) {
        const gain = Math.min(200, Math.floor(e.tresor / 100));
        if (gain > 0) {
          e.tresor += gain;
          noter(e, `Distillation : +${gain} jetons d'intérêts.`);
        }
      }
      const paye = e.membres.filter((m) => m.role !== "patron" && (e.salaires[m.role] || 0) > 0);
      const total = paye.reduce((s, m) => s + e.salaires[m.role], 0);
      if (!total) continue;
      if (e.tresor < total) {
        noter(e, `Salaires non versés : il manque ${total - e.tresor} jetons dans la trésorerie.`);
        paye.forEach((m) => prevenir(m.uuid, "Salaire non versé", `${e.nom} n'a pas assez de jetons pour payer les salaires aujourd'hui.`));
        continue;
      }
      e.tresor -= total;
      for (const m of paye) {
        mouvement(m.uuid, "entreprise-salaire", e.salaires[m.role]);
        m.gagne = (m.gagne || 0) + e.salaires[m.role];
      }
      noter(e, `Salaires versés : ${total} jetons à ${paye.length} membre${paye.length > 1 ? "s" : ""}.`);
      sauverVotes();
    }
    if (e.jour !== aujourdhui) {
      e.jour = aujourdhui;
      change = true;
    }
    const avant = (e.contrats || []).length;
    e.contrats = (e.contrats || []).filter((c) => c.fin > maintenant && c.livre < c.quantite);
    if (e.contrats.length !== avant) change = true;
    // chaque jour, au plus N nouveaux contrats : en finir un n'en fait pas venir d'autres sans fin
    if (!e.donnes || e.donnes.jour !== aujourdhui) e.donnes = { jour: aujourdhui, n: 0 };
    while (e.contrats.length < nbContratsDe(e) && e.donnes.n < nbContratsDe(e)) {
      e.contrats.push(nouveauContrat(e, maintenant));
      e.donnes.n++;
      change = true;
    }
    return change;
  }
  /** Un mandat payé à l'entreprise : la trésorerie reçoit le prix, l'entreprise de l'expérience. */
  function payerMandat(m, auto) {
    const e = donnees.entreprises.find((x) => x.id === m.entreprise);
    m.statut = "termine";
    m.maj = Date.now();
    if (!e) return;
    e.tresor += m.prix;
    e.mandatsFaits = (e.mandatsFaits || 0) + 1;
    const xp = Math.max(5, Math.round(m.prix / 2));
    noter(e, `Service payé : « ${m.titre} » pour ${pseudoDe(m.client)}. +${m.prix} jetons, +${xp} XP.`);
    prevenirTous(e, "Service payé", `${pseudoDe(m.client)} a ${auto ? "été débité pour" : "confirmé"} « ${m.titre} » : +${m.prix} jetons pour ${e.nom}.`);
    gagnerXp(e, xp);
  }
  /** Le client récupère ses jetons ; prévenu sauf s'il est lui-même à l'origine. */
  function rembourser(m, statut, pourquoi, parLui = false) {
    m.statut = statut;
    m.maj = Date.now();
    mouvement(m.client, "entreprise-remboursement", m.prix);
    if (!parLui) prevenir(m.client, "Mandat remboursé", `${pourquoi} Tes ${m.prix} jetons te sont rendus.`);
  }
  /** Les mandats livrés et pas confirmés depuis CONFIRMATION_AUTO_MS : payés. Vrai si quelque chose a changé. */
  function mandatsAJour(maintenant = Date.now()) {
    let change = false;
    for (const m of donnees.mandats) {
      if (m.statut === "livre" && maintenant - m.livreLe > CONFIRMATION_AUTO_MS) {
        payerMandat(m, true);
        prevenir(m.client, "Service payé", `« ${m.titre} » a été livré il y a 3 jours : ${m.prix} jetons versés à l'entreprise.`);
        change = true;
      }
    }
    // on oublie les plus vieux mandats finis
    if (donnees.mandats.length > MANDATS_GARDES) {
      const finis = donnees.mandats.filter((m) => !["attente", "encours", "livre"].includes(m.statut));
      const enTrop = new Set(finis.slice(0, donnees.mandats.length - MANDATS_GARDES));
      donnees.mandats = donnees.mandats.filter((m) => !enTrop.has(m));
      change = true;
    }
    return change;
  }
  function toutesAJour() {
    let change = mandatsAJour();
    for (const e of donnees.entreprises) change = aJour(e) || change;
    if (change) {
      sauver();
      sauverComptes();
    }
  }

  // ───── les vues ─────
  const resume = (e) => ({
    id: e.id,
    nom: e.nom,
    tag: e.tag,
    type: e.type,
    description: e.description,
    niveau: niveauDe(e.xp),
    xp: e.xp,
    membres: e.membres.length,
    places: placesDe(e),
    tresor: e.tresor,
    contratsFaits: e.contratsFaits || 0,
    mandatsFaits: e.mandatsFaits || 0,
    logo: e.logo || "",
    services: servicesDe(e),
    recrutement: e.recrutement,
    patron: pseudoDe(e.membres.find((m) => m.role === "patron").uuid),
    cree: e.cree,
    statut: statutDe(e),
    nomStatut: STATUTS[statutDe(e)].nom,
  });
  function vue(e, moi) {
    const m = membreDe(e, moi.uuid);
    const role = m.role;
    const dirige = role !== "employe";
    const n = niveauDe(e.xp);
    const k = statutDe(e);
    return {
      ...resume(e),
      // l'évolution : tous les statuts, ce qu'ils ouvrent, et les quêtes du suivant
      evolution: {
        statuts: STATUTS.map((x, i) => ({ nom: x.nom, prix: x.prix, debloque: x.debloque, atteint: i <= k })),
        suivant: k + 1 < STATUTS.length ? { nom: STATUTS[k + 1].nom, prix: STATUTS[k + 1].prix, quetes: quetesDe(e, k + 1) } : null,
        pour: Object.fromEntries(Object.entries(STATUT_POUR).map(([q, n]) => [q, { statut: n, nom: STATUTS[n].nom, ouvert: k >= n }])),
      },
      taxe: Math.round(TAXE_STATUT[k] * 100),
      annonce: e.annonce || "",
      xpNiveau: xpPour(n),
      xpSuivant: n < NIVEAU_MAX ? xpPour(n + 1) : null,
      monRole: role,
      salaires: e.salaires,
      nbContrats: nbContratsDe(e),
      gainJetons: Math.round((gainJetons(e) - 1) * 100),
      gainXp: Math.round((gainXp(e) - 1) * 100),
      liste: e.membres
        .map((x) => ({
          uuid: x.uuid, pseudo: pseudoDe(x.uuid), role: x.role, nomRole: ROLES[x.role], depuis: x.depuis, depose: x.depose || 0, livre: x.livre || 0, gagne: x.gagne || 0, moi: x.uuid === moi.uuid,
          // pour la tête et le profil
          visage: visageDe ? visageDe(x.uuid) : "",
          autres: entreprisesDe(x.uuid).filter((y) => y !== e).map((y) => `[${y.tag}] ${y.nom}`),
        }))
        .sort((a, b) => Object.keys(ROLES).indexOf(a.role) - Object.keys(ROLES).indexOf(b.role) || b.livre - a.livre),
      contrats: e.contrats.map((c) => ({
        id: c.id, objet: c.objet, nom: c.nom, quantite: c.quantite, livre: c.livre, recompense: c.recompense, xp: c.xp, fin: c.fin,
        enDepot: market ? market.depotDe(moi)[market.idPourJeu(c.objet)] || 0 : 0,
        meilleur: Object.entries(c.livreurs || {}).sort((a, b) => b[1] - a[1]).slice(0, 1).map(([u, q]) => `${pseudoDe(u)} (${q})`)[0] || "",
      })),
      ameliorations: Object.entries(AMELIORATIONS).map(([id, a]) => {
        const k = niv(e, id);
        return { id, nom: a.nom, icone: a.icone, effet: a.effet, niveau: k, max: a.prix.length, prix: k < a.prix.length ? prixAmelioration(e, id, k) : null, niveauDemande: k < a.prix.length ? a.niveau[k] : null };
      }),
      candidatures: dirige ? (e.candidatures || []).map((c) => ({ uuid: c.uuid, pseudo: pseudoDe(c.uuid), message: c.message, quand: c.quand })) : [],
      invitations: dirige ? (e.invitations || []).map((i) => ({ uuid: i.uuid, pseudo: pseudoDe(i.uuid), quand: i.quand })) : [],
      journal: [...(e.journal || [])].reverse(),
      // les services demandés à l'entreprise : en cours d'abord, puis les derniers finis
      mandats: donnees.mandats
        .filter((x) => x.entreprise === e.id)
        .sort((a, b) => enCours(b) - enCours(a) || b.maj - a.maj)
        .slice(0, 40)
        .map(vueMandat),
    };
  }
  const enCours = (m) => (["attente", "encours", "livre"].includes(m.statut) ? 1 : 0);
  const vueMandat = (m) => {
    const e = donnees.entreprises.find((x) => x.id === m.entreprise);
    return {
      id: m.id, titre: m.titre, prix: m.prix, delai: m.delai, message: m.message, statut: m.statut, nomStatut: STATUTS_MANDAT[m.statut],
      quand: m.quand, maj: m.maj, echeance: m.echeance || null, livreLe: m.livreLe || null,
      client: pseudoDe(m.client), entreprise: m.entreprise, nomEntreprise: e ? e.nom : m.nomEntreprise, tag: e ? e.tag : "", logo: e ? e.logo || "" : "",
      // le client peut annuler un service accepté mais pas livré à temps
      enRetard: m.statut === "encours" && m.echeance < Date.now(),
    };
  };
  const typesPublics = () =>
    Object.entries(TYPES).map(([id, t]) => ({ id, nom: t.nom, icone: t.icone, couleur: t.couleur, slogan: t.slogan, bonus: t.bonus, exemples: t.contrats.slice(0, 4).map((c) => c[1]) }));

  // ───── les vérifications ─────
  function maBoite(req, roles) {
    const moi = joueurConnecte(req);
    const id = idDemande(req);
    const e = id ? entreprisesDe(moi.uuid).find((x) => x.id === id) : entrepriseDe(moi.uuid);
    if (!e) throw invalide(id ? "Tu ne fais pas partie de cette entreprise." : "Tu n'es dans aucune entreprise.");
    aJour(e);
    const m = membreDe(e, moi.uuid);
    if (roles && !roles.includes(m.role)) throw interdit(roles.includes("directeur") ? "Il faut être dirigeant ou cadre." : "Seul le dirigeant peut faire ça.");
    return { moi, e, m };
  }
  const plein = (uuid) => entreprisesDe(uuid).length >= ENTREPRISES_MAX;
  const libre = (uuid) => {
    if (plein(uuid)) throw invalide(`Tu fais déjà partie de ${ENTREPRISES_MAX} entreprises : quittes-en une d'abord.`);
  };
  const nomPris = (nom, sauf) => donnees.entreprises.some((e) => e !== sauf && e.nom.toLowerCase() === nom.toLowerCase());
  const tagPris = (tag, sauf) => donnees.entreprises.some((e) => e !== sauf && e.tag === tag);
  function lireTag(v) {
    const tag = propre(v, 4).toUpperCase();
    if (!/^[A-Z0-9]{2,4}$/.test(tag)) throw invalide("Le sigle : 2 à 4 lettres ou chiffres.");
    return tag;
  }
  function entrer(e, uuid, role = "employe") {
    if (e.membres.length >= placesDe(e)) throw invalide(`${e.nom} est complète (${placesDe(e)} places).`);
    e.membres.push({ uuid, role, depuis: Date.now(), depose: 0, livre: 0, gagne: 0 });
    e.candidatures = (e.candidatures || []).filter((c) => c.uuid !== uuid);
    e.invitations = (e.invitations || []).filter((i) => i.uuid !== uuid);
    // ses autres demandes n'ont plus lieu d'être
    for (const x of donnees.entreprises) {
      x.candidatures = (x.candidatures || []).filter((c) => c.uuid !== uuid);
      x.invitations = (x.invitations || []).filter((i) => i.uuid !== uuid);
    }
  }
  function partir(e, uuid) {
    e.membres = e.membres.filter((m) => m.uuid !== uuid);
  }
  const fini = (r) => {
    sauver();
    sauverComptes();
    return r;
  };

  const taxeDe = (e, n) => Math.round(n * TAXE_STATUT[statutDe(e)]);
  /** De l'expérience pour l'entreprise ; prévient tout le monde si elle monte de niveau. */
  function gagnerXp(e, xp) {
    const avant = niveauDe(e.xp);
    e.xp += xp;
    const apres = niveauDe(e.xp);
    if (apres > avant) {
      noter(e, `${e.nom} passe au niveau ${apres} !`);
      prevenirTous(e, "Niveau supérieur !", `${e.nom} passe au niveau ${apres} : ${placesDe(e)} places de membres.`);
    }
    return apres > avant ? apres : 0;
  }

  /** Livrer q objets d'un contrat (déjà pris au joueur) : la suite commune au dépôt et à l'inventaire. */
  function livrer(e, m, c, q, moi) {
    c.livre += q;
    c.livreurs = c.livreurs || {};
    c.livreurs[moi.uuid] = (c.livreurs[moi.uuid] || 0) + q;
    e.livreTotal = livresDe(e) + q;
    m.livre = (m.livre || 0) + q;
    if (c.livre < c.quantite) return `Livré : ${q} × ${c.nom} (${c.livre}/${c.quantite}).`;
    e.tresor += c.recompense;
    e.contratsFaits = (e.contratsFaits || 0) + 1;
    e.contrats = e.contrats.filter((x) => x !== c);
    noter(e, `Contrat rempli : ${c.quantite} × ${c.nom}. +${c.recompense} jetons, +${c.xp} XP.`, moi.pseudo);
    prevenirTous(e, "Contrat rempli !", `${moi.pseudo} a terminé le contrat ${c.quantite} × ${c.nom} : +${c.recompense} jetons pour ${e.nom}.`, moi.uuid);
    const apres = gagnerXp(e, c.xp);
    return `Contrat rempli ! +${c.recompense} jetons dans la trésorerie, +${c.xp} XP.${apres ? ` ${e.nom} passe au niveau ${apres} !` : ""}`;
  }
  function contratDe(e, id) {
    const c = e.contrats.find((x) => x.id === id);
    if (!c) throw introuvable("Ce contrat est fini ou a expiré.");
    return c;
  }

  const routes = {
    /** Tout ce que l'écran affiche : mon entreprise (ou les invitations reçues), les métiers. */
    "GET /api/entreprise": async (req) => {
      const moi = joueurConnecte(req);
      toutesAJour();
      const mes = entreprisesDe(moi.uuid);
      const id = idDemande(req);
      // l'entreprise ouverte (« ?e= ») ; sans, la première ; rien si je n'en fais pas partie
      const e = id ? mes.find((x) => x.id === id) || null : mes[0] || null;
      const libreMoi = mes.length < ENTREPRISES_MAX;
      return {
        jetons: voteDe(moi.uuid).points,
        pseudo: moi.pseudo,
        creation: CREATION,
        roles: ROLES,
        recrutements: RECRUTEMENTS,
        types: typesPublics(),
        salaireMax: SALAIRE_MAX,
        taxeRetrait: Math.round(TAXE_STATUT[e ? statutDe(e) : 0] * 100),
        palette: PALETTE_LOGO,
        servicesMax: SERVICES_MAX,
        entreprisesMax: ENTREPRISES_MAX,
        entreprise: e ? vue(e, moi) : null,
        // toutes mes entreprises (/my entreprise), avec mon rôle et ce qui m'attend dans chacune
        mesEntreprises: mes.map((x) => {
          const r = membreDe(x, moi.uuid).role;
          const dirige = r !== "employe";
          const aFaire = dirige ? (x.candidatures || []).length + donnees.mandats.filter((m) => m.entreprise === x.id && m.statut === "attente").length : 0;
          return { ...resume(x), monRole: r, contrats: x.contrats.length, aFaire };
        }),
        // les services que j'ai demandés à d'autres entreprises
        mesMandats: donnees.mandats.filter((m) => m.client === moi.uuid).sort((a, b) => enCours(b) - enCours(a) || b.maj - a.maj).slice(0, 30).map(vueMandat),
        invitations: libreMoi ? donnees.entreprises.filter((x) => !membreDe(x, moi.uuid) && (x.invitations || []).some((i) => i.uuid === moi.uuid)).map(resume) : [],
        candidatures: donnees.entreprises.filter((x) => (x.candidatures || []).some((c) => c.uuid === moi.uuid)).map((x) => x.id),
      };
    },
    /** Toutes les entreprises, des plus avancées aux plus récentes. */
    "GET /api/entreprise/annuaire": async () => {
      toutesAJour();
      return { entreprises: donnees.entreprises.map(resume).sort((a, b) => b.xp - a.xp || b.tresor - a.tresor || a.cree - b.cree) };
    },

    "POST /api/entreprise/creer": async (req, corps) => {
      const moi = joueurConnecte(req);
      libre(moi.uuid);
      const nom = propre(corps.nom, 24);
      if (nom.length < 3) throw invalide("Le nom : 3 à 24 caractères.");
      if (nomPris(nom)) throw invalide("Ce nom est déjà pris.");
      const tag = lireTag(corps.tag);
      if (tagPris(tag)) throw invalide("Ce sigle est déjà pris.");
      const type = String(corps.type);
      if (!Object.hasOwn(TYPES, type)) throw invalide("Choisis un métier.");
      const v = voteDe(moi.uuid);
      if (v.points < CREATION) throw invalide(`Créer une entreprise coûte ${CREATION} jetons : il t'en manque ${CREATION - v.points}.`);
      mouvement(moi.uuid, "entreprise-creation", -CREATION);
      const e = {
        id: crypto.randomBytes(6).toString("hex"),
        nom,
        tag,
        type,
        description: propre(corps.description, 160),
        annonce: "",
        recrutement: "candidature",
        cree: Date.now(),
        xp: 0,
        tresor: 0,
        salaires: { directeur: 0, employe: 0 },
        ameliorations: {},
        membres: [],
        contrats: [],
        candidatures: [],
        invitations: [],
        journal: [],
      };
      entrer(e, moi.uuid, "patron");
      noter(e, `${moi.pseudo} fonde ${nom} [${tag}], ${TYPES[type].nom.toLowerCase()}.`, moi.pseudo);
      donnees.entreprises.push(e);
      aJour(e);
      sauverVotes();
      return fini({ message: `${nom} est née ! Tes premiers contrats t'attendent.`, entreprise: vue(e, moi) });
    },

    /** Entrer (recrutement ouvert) ou candidater (sur candidature). */
    "POST /api/entreprise/rejoindre": async (req, corps) => {
      const moi = joueurConnecte(req);
      const e = trouver(String(corps.id));
      if (membreDe(e, moi.uuid)) throw invalide(`Tu fais déjà partie de ${e.nom}.`);
      libre(moi.uuid);
      aJour(e);
      const invite = (e.invitations || []).some((i) => i.uuid === moi.uuid);
      if (invite || e.recrutement === "ouvert") {
        entrer(e, moi.uuid);
        noter(e, `${moi.pseudo} rejoint l'entreprise.`, moi.pseudo);
        prevenirTous(e, "Nouveau membre", `${moi.pseudo} rejoint ${e.nom}.`, moi.uuid);
        return fini({ message: `Bienvenue chez ${e.nom} !`, ouvrir: e.id });
      }
      if (e.recrutement === "ferme") throw invalide(`${e.nom} ne recrute pas en ce moment.`);
      if ((e.candidatures || []).some((c) => c.uuid === moi.uuid)) throw invalide("Ta candidature est déjà envoyée.");
      e.candidatures = [...(e.candidatures || []), { uuid: moi.uuid, message: propre(corps.message, 140), quand: Date.now() }].slice(-30);
      e.membres.filter((m) => m.role !== "employe").forEach((m) => prevenir(m.uuid, "Nouvelle candidature", `${moi.pseudo} voudrait rejoindre ${e.nom}.`));
      return fini({ message: `Candidature envoyée à ${e.nom}. Le dirigeant ou un cadre te répondra.` });
    },
    "POST /api/entreprise/annuler-candidature": async (req, corps) => {
      const moi = joueurConnecte(req);
      const e = trouver(String(corps.id));
      e.candidatures = (e.candidatures || []).filter((c) => c.uuid !== moi.uuid);
      return fini({ message: "Candidature retirée." });
    },
    "POST /api/entreprise/refuser-invitation": async (req, corps) => {
      const moi = joueurConnecte(req);
      const e = trouver(String(corps.id));
      e.invitations = (e.invitations || []).filter((i) => i.uuid !== moi.uuid);
      noter(e, `${moi.pseudo} décline l'invitation.`, moi.pseudo);
      return fini({ message: "Invitation refusée." });
    },

    "POST /api/entreprise/inviter": async (req, corps) => {
      const { moi, e } = maBoite(req, ["patron", "directeur"]);
      const c = comptes[propre(corps.pseudo, 32).toLowerCase()];
      if (!c) throw introuvable("Aucun joueur de ce pseudo sur SparnaCraft.");
      if (membreDe(e, c.uuid)) throw invalide(`${c.pseudo} fait déjà partie de ${e.nom}.`);
      if (plein(c.uuid)) throw invalide(`${c.pseudo} fait déjà partie de ${ENTREPRISES_MAX} entreprises.`);
      if ((e.invitations || []).some((i) => i.uuid === c.uuid)) throw invalide(`${c.pseudo} est déjà invité.`);
      e.invitations = [...(e.invitations || []), { uuid: c.uuid, par: moi.uuid, quand: Date.now() }].slice(-30);
      noter(e, `${moi.pseudo} invite ${c.pseudo}.`, moi.pseudo);
      prevenir(c.uuid, "Invitation", `${moi.pseudo} t'invite à rejoindre ${e.nom} [${e.tag}]. Tape /my entreprise en jeu pour répondre.`);
      return fini({ message: `Invitation envoyée à ${c.pseudo}.` });
    },
    "POST /api/entreprise/annuler-invitation": async (req, corps) => {
      const { e } = maBoite(req, ["patron", "directeur"]);
      e.invitations = (e.invitations || []).filter((i) => i.uuid !== corps.uuid);
      return fini({ message: "Invitation annulée." });
    },
    "POST /api/entreprise/candidature": async (req, corps) => {
      const { moi, e } = maBoite(req, ["patron", "directeur"]);
      const c = (e.candidatures || []).find((x) => x.uuid === corps.uuid);
      if (!c) throw introuvable("Cette candidature n'existe plus.");
      const pseudo = pseudoDe(c.uuid);
      if (!corps.accepter) {
        e.candidatures = e.candidatures.filter((x) => x !== c);
        prevenir(c.uuid, "Candidature refusée", `${e.nom} n'a pas retenu ta candidature.`);
        return fini({ message: `Candidature de ${pseudo} refusée.` });
      }
      if (membreDe(e, c.uuid) || plein(c.uuid)) {
        e.candidatures = e.candidatures.filter((x) => x !== c);
        throw invalide(membreDe(e, c.uuid) ? `${pseudo} fait déjà partie de ${e.nom}.` : `${pseudo} a rejoint ${ENTREPRISES_MAX} entreprises entre-temps.`);
      }
      entrer(e, c.uuid);
      noter(e, `${moi.pseudo} accepte ${pseudo}.`, moi.pseudo);
      prevenir(c.uuid, "Candidature acceptée !", `Bienvenue chez ${e.nom} !`);
      return fini({ message: `${pseudo} rejoint ${e.nom}.` });
    },

    "POST /api/entreprise/role": async (req, corps) => {
      const { moi, e } = maBoite(req, ["patron"]);
      const m = membreDe(e, corps.uuid);
      if (!m || m.uuid === moi.uuid) throw invalide("Choisis un autre membre.");
      if (!["directeur", "employe"].includes(corps.role)) throw invalide("Rôle inconnu.");
      m.role = corps.role;
      noter(e, `${pseudoDe(m.uuid)} devient ${ROLES[m.role].toLowerCase()}.`, moi.pseudo);
      prevenir(m.uuid, "Nouveau rôle", `Tu es maintenant ${ROLES[m.role].toLowerCase()} chez ${e.nom}.`);
      return fini({ message: `${pseudoDe(m.uuid)} est maintenant ${ROLES[m.role].toLowerCase()}.` });
    },
    "POST /api/entreprise/renvoyer": async (req, corps) => {
      const { moi, e, m: chef } = maBoite(req, ["patron", "directeur"]);
      const m = membreDe(e, corps.uuid);
      if (!m || m.uuid === moi.uuid) throw invalide("Choisis un autre membre.");
      if (m.role === "patron" || (chef.role === "directeur" && m.role === "directeur")) throw interdit("Un directeur ne renvoie que des employés.");
      partir(e, m.uuid);
      noter(e, `${moi.pseudo} renvoie ${pseudoDe(m.uuid)}.`, moi.pseudo);
      prevenir(m.uuid, "Renvoyé", `Tu ne fais plus partie de ${e.nom}.`);
      return fini({ message: `${pseudoDe(m.uuid)} ne fait plus partie de ${e.nom}.` });
    },
    "POST /api/entreprise/ceder": async (req, corps) => {
      const { moi, e, m: patron } = maBoite(req, ["patron"]);
      const m = membreDe(e, corps.uuid);
      if (!m || m === patron) throw invalide("Choisis un autre membre.");
      m.role = "patron";
      patron.role = "directeur";
      noter(e, `${moi.pseudo} cède la direction à ${pseudoDe(m.uuid)}.`, moi.pseudo);
      prevenirTous(e, "Nouveau dirigeant", `${pseudoDe(m.uuid)} dirige maintenant ${e.nom}.`, moi.uuid);
      return fini({ message: `${pseudoDe(m.uuid)} est le nouveau dirigeant. Tu restes cadre.` });
    },
    "POST /api/entreprise/quitter": async (req) => {
      const { moi, e, m } = maBoite(req);
      if (m.role === "patron") throw invalide(e.membres.length > 1 ? "Cède d'abord la direction à un autre membre (onglet Membres)." : "Tu es seul : dissous l'entreprise (onglet Réglages).");
      partir(e, moi.uuid);
      noter(e, `${moi.pseudo} quitte l'entreprise.`, moi.pseudo);
      prevenirTous(e, "Départ", `${moi.pseudo} a quitté ${e.nom}.`);
      return fini({ message: `Tu as quitté ${e.nom}.` });
    },
    "POST /api/entreprise/dissoudre": async (req, corps) => {
      const { moi, e } = maBoite(req, ["patron"]);
      if (propre(corps.nom, 24).toLowerCase() !== e.nom.toLowerCase()) throw invalide("Pour confirmer, écris le nom exact de l'entreprise.");
      const taxe = taxeDe(e, e.tresor);
      const rendu = e.tresor - taxe;
      if (rendu > 0) mouvement(moi.uuid, "entreprise-retrait", rendu);
      prevenirTous(e, "Entreprise dissoute", `${moi.pseudo} a dissous ${e.nom}.`, moi.uuid);
      // les services en cours sont remboursés à leurs clients
      for (const m of donnees.mandats.filter((x) => x.entreprise === e.id && enCours(x))) rembourser(m, "annule", `${e.nom} a été dissoute.`);
      donnees.entreprises = donnees.entreprises.filter((x) => x !== e);
      sauverVotes();
      return fini({ message: `${e.nom} est dissoute.${rendu > 0 ? ` La trésorerie te revient : ${rendu} jetons (taxe de ${taxe}).` : ""}` });
    },

    // ───── la trésorerie ─────
    "POST /api/entreprise/deposer": async (req, corps) => {
      const { moi, e, m } = maBoite(req);
      const n = entier(corps.montant, 1, 1000000, "Montant");
      const v = voteDe(moi.uuid);
      if (v.points < n) throw invalide(`Tu n'as que ${v.points} jetons.`);
      mouvement(moi.uuid, "entreprise-depot", -n);
      e.tresor += n;
      m.depose = (m.depose || 0) + n;
      e.deposeTotal = (e.deposeTotal || 0) + n;
      noter(e, `${moi.pseudo} dépose ${n} jetons.`, moi.pseudo);
      sauverVotes();
      return fini({ message: `${n} jetons déposés dans la trésorerie de ${e.nom}.` });
    },
    "POST /api/entreprise/retirer": async (req, corps) => {
      const { moi, e } = maBoite(req, ["patron"]);
      const n = entier(corps.montant, 1, 1000000, "Montant");
      if (e.tresor < n) throw invalide(`La trésorerie n'a que ${e.tresor} jetons.`);
      const taxe = taxeDe(e, n);
      e.tresor -= n;
      mouvement(moi.uuid, "entreprise-retrait", n - taxe);
      noter(e, `${moi.pseudo} retire ${n} jetons (${n - taxe} reçus, taxe de ${taxe}).`, moi.pseudo);
      sauverVotes();
      return fini({ message: `${n} jetons retirés de la trésorerie : ${n - taxe} sur ton solde, ${taxe} de taxe.` });
    },

    "POST /api/entreprise/ameliorer": async (req, corps) => {
      const { moi, e } = maBoite(req, ["patron", "directeur"]);
      const id = String(corps.id);
      const a = Object.hasOwn(AMELIORATIONS, id) ? AMELIORATIONS[id] : null;
      if (!a) throw invalide("Amélioration inconnue.");
      exigerStatut(e, "ameliorations");
      const k = niv(e, id);
      if (k >= a.prix.length) throw invalide(`${a.nom} est déjà au maximum.`);
      if (niveauDe(e.xp) < a.niveau[k]) throw invalide(`Il faut une entreprise de niveau ${a.niveau[k]}.`);
      const prix = prixAmelioration(e, id, k);
      if (e.tresor < prix) throw invalide(`Il faut ${prix} jetons dans la trésorerie (il y en a ${e.tresor}).`);
      e.tresor -= prix;
      e.ameliorations = { ...e.ameliorations, [id]: k + 1 };
      noter(e, `${moi.pseudo} achète ${a.nom} niveau ${k + 1} (${prix} jetons).`, moi.pseudo);
      aJour(e);
      return fini({ message: `${a.nom} passe au niveau ${k + 1} !` });
    },

    // ───── les contrats ─────
    /** { contrat, quantite } : depuis le dépôt du market. */
    "POST /api/entreprise/livrer": async (req, corps) => {
      const { moi, e, m } = maBoite(req);
      const c = contratDe(e, String(corps.contrat));
      if (!market) throw invalide("Le market n'est pas disponible.");
      const id = market.idPourJeu(c.objet);
      const dispo = market.depotDe(moi)[id] || 0;
      const q = Math.min(entier(corps.quantite ?? c.quantite - c.livre, 1, 100000, "Quantité"), c.quantite - c.livre, dispo);
      if (q < 1) throw invalide(`Tu n'as pas de ${c.nom} dans ton dépôt du market.`);
      market.deposer(moi, id, -q);
      return fini({ message: livrer(e, m, c, q, moi) });
    },
    /** Depuis l'inventaire : le mod a déjà retiré les objets ; un refus les lui fait rendre. */
    "POST /api/entreprise/jeu/livrer": async (req, corps) => {
      const { moi, e, m } = maBoite(req);
      const c = contratDe(e, String(corps.contrat));
      if (String(corps.objet) !== c.objet) throw invalide(`Ce contrat demande du ${c.nom}.`);
      if (corps.comp && Object.keys(corps.comp).length) throw invalide("Ces objets sont enchantés, abîmés ou renommés : le contrat veut des objets neufs.");
      const q = entier(corps.quantite, 1, 100000, "Quantité");
      if (q > c.quantite - c.livre) throw invalide(`Il ne reste que ${c.quantite - c.livre} × ${c.nom} à livrer.`);
      return fini({ message: livrer(e, m, c, q, moi) });
    },

    // ───── le logo ─────
    /** { logo } : LOGO_COTE² chiffres en base 32, un par pixel (« 0 » : transparent). */
    "POST /api/entreprise/logo": async (req, corps) => {
      const { moi, e } = maBoite(req, ["patron", "directeur"]);
      exigerStatut(e, "logo");
      const logo = String(corps.logo || "").toLowerCase();
      if (logo.length !== LOGO_COTE * LOGO_COTE || [...logo].some((c) => !LOGO_CHIFFRES.includes(c))) throw invalide("Ce logo n'est pas lisible.");
      e.logo = /^0+$/.test(logo) ? "" : logo;
      noter(e, `${moi.pseudo} ${e.logo ? "dessine un nouveau logo" : "efface le logo"}.`, moi.pseudo);
      return fini({ message: e.logo ? "Logo enregistré : il se voit dans l'annuaire." : "Logo effacé." });
    },

    // ───── les services : ce que l'entreprise propose et ses tarifs, en texte libre ─────
    /** { texte } : remplace le texte des services (vide : plus de services affichés). */
    "POST /api/entreprise/services": async (req, corps) => {
      const { moi, e } = maBoite(req, ["patron", "directeur"]);
      exigerStatut(e, "services");
      e.services = texteServices(corps.texte);
      delete e.offres;
      noter(e, `${moi.pseudo} ${e.services ? "met à jour" : "efface"} les services.`, moi.pseudo);
      return fini({ message: e.services ? "Services enregistrés : ils se voient dans l'annuaire." : "Services effacés." });
    },

    // ───── les mandats : un joueur paie une entreprise pour un service ─────
    /** { entreprise, prix, message } : le joueur décrit ce qu'il veut et paie le prix convenu (les
     *  tarifs des services), pris tout de suite et gardé jusqu'à la fin. */
    "POST /api/entreprise/mandater": async (req, corps) => {
      const moi = joueurConnecte(req);
      toutesAJour();
      const e = trouver(String(corps.entreprise));
      if (membreDe(e, moi.uuid)) throw invalide("Tu ne peux pas mandater ta propre entreprise.");
      if (statutDe(e) < STATUT_POUR.services) throw invalide(`${e.nom} ne prend pas encore de mandats (il faut être ${STATUTS[STATUT_POUR.services].nom}).`);
      const message = propre(corps.message, 200);
      if (message.length < 3) throw invalide("Décris ce que tu demandes (3 caractères au moins).");
      const prix = entier(corps.prix, 1, PRIX_MANDAT_MAX, "Prix");
      const delai = entier(corps.delai ?? DELAI_MANDAT, 1, 14, "Délai");
      if (donnees.mandats.filter((m) => m.client === moi.uuid && enCours(m)).length >= MANDATS_EN_COURS_MAX) throw invalide(`Tu as déjà ${MANDATS_EN_COURS_MAX} services en cours : attends qu'ils se terminent.`);
      const v = voteDe(moi.uuid);
      if (v.points < prix) throw invalide(`Il te manque ${prix - v.points} jetons pour proposer ${prix} jetons.`);
      mouvement(moi.uuid, "entreprise-mandat", -prix);
      const titre = message.length > 40 ? message.slice(0, 39).trimEnd() + "…" : message;
      const m = {
        id: crypto.randomBytes(6).toString("hex"),
        entreprise: e.id,
        nomEntreprise: e.nom,
        client: moi.uuid,
        titre,
        prix,
        delai,
        message,
        statut: "attente",
        quand: Date.now(),
        maj: Date.now(),
      };
      donnees.mandats.push(m);
      noter(e, `${moi.pseudo} demande « ${titre} » (${prix} jetons).`, moi.pseudo);
      for (const x of e.membres.filter((x) => x.role !== "employe")) prevenir(x.uuid, "Nouveau mandat", `${moi.pseudo} demande « ${titre} » à ${e.nom} : ${prix} jetons. Accepte-le dans l'onglet Services.`);
      sauverVotes();
      return fini({ message: `Demande envoyée à ${e.nom}. Tes ${prix} jetons sont gardés jusqu'à ce que tu confirmes le travail.` });
    },
    /** { id, action } : accepter, refuser, livrer, abandonner (l'entreprise) ; annuler, confirmer (le client). */
    "POST /api/entreprise/mandat": async (req, corps) => {
      const moi = joueurConnecte(req);
      toutesAJour();
      const m = donnees.mandats.find((x) => x.id === String(corps.id));
      if (!m) throw introuvable("Ce mandat n'existe pas.");
      const e = donnees.entreprises.find((x) => x.id === m.entreprise);
      const action = String(corps.action);
      const client = m.client === moi.uuid;
      const membre = e && membreDe(e, moi.uuid);
      const dirige = membre && membre.role !== "employe";
      const etait = (...s) => {
        if (!s.includes(m.statut)) throw invalide(`Ce mandat est ${STATUTS_MANDAT[m.statut].toLowerCase()} : impossible maintenant.`);
      };
      let message;
      if (["accepter", "refuser", "livrer", "abandonner"].includes(action)) {
        if (!dirige) throw interdit("Il faut être dirigeant ou cadre de l'entreprise.");
        if (action === "accepter") {
          etait("attente");
          m.statut = "encours";
          m.echeance = Date.now() + m.delai * 24 * 3600000;
          noter(e, `${moi.pseudo} accepte « ${m.titre} » pour ${pseudoDe(m.client)}.`, moi.pseudo);
          prevenir(m.client, "Mandat accepté", `${e.nom} a accepté « ${m.titre} » : à faire en ${m.delai} jour${m.delai > 1 ? "s" : ""}.`);
          message = "Mandat accepté. Quand le travail est fait, marque-le comme livré.";
        } else if (action === "livrer") {
          etait("encours");
          m.statut = "livre";
          m.livreLe = Date.now();
          noter(e, `${moi.pseudo} livre « ${m.titre} » à ${pseudoDe(m.client)}.`, moi.pseudo);
          prevenir(m.client, "Service livré", `${e.nom} a fini « ${m.titre} ». Confirme-le en jeu (/my entreprise, onglet Mes commandes) : sans réponse, il est payé dans 3 jours.`);
          message = `Marqué comme livré. ${pseudoDe(m.client)} a 3 jours pour confirmer, puis le paiement arrive tout seul.`;
        } else {
          etait(action === "refuser" ? "attente" : "encours");
          rembourser(m, action === "refuser" ? "refuse" : "abandonne", `${e.nom} a ${action === "refuser" ? "refusé" : "abandonné"} « ${m.titre} ».`);
          noter(e, `${moi.pseudo} ${action === "refuser" ? "refuse" : "abandonne"} « ${m.titre} » : ${pseudoDe(m.client)} est remboursé.`, moi.pseudo);
          message = `Mandat ${action === "refuser" ? "refusé" : "abandonné"} : le client est remboursé.`;
        }
      } else if (action === "annuler") {
        if (!client) throw interdit("Seul le client peut annuler sa demande.");
        if (!(m.statut === "attente" || (m.statut === "encours" && m.echeance < Date.now()))) throw invalide("Une fois acceptée, la demande ne s'annule que si le délai est dépassé.");
        rembourser(m, "annule", "", true);
        if (e) {
          noter(e, `${moi.pseudo} annule « ${m.titre} ».`, moi.pseudo);
          for (const x of e.membres.filter((x) => x.role !== "employe")) prevenir(x.uuid, "Mandat annulé", `${moi.pseudo} a annulé « ${m.titre} ».`);
        }
        message = `Demande annulée : ${m.prix} jetons remboursés.`;
      } else if (action === "confirmer") {
        if (!client) throw interdit("Seul le client confirme le travail.");
        etait("livre");
        payerMandat(m, false);
        message = `Merci ! ${m.prix} jetons versés à ${m.nomEntreprise}.`;
      } else throw invalide("Action inconnue.");
      m.maj = Date.now();
      sauverVotes();
      return fini({ message });
    },

    /** Passer au statut suivant : toutes ses quêtes faites, son prix pris dans la trésorerie. */
    "POST /api/entreprise/statut": async (req) => {
      const { moi, e } = maBoite(req, ["patron"]);
      const k = statutDe(e) + 1;
      if (k >= STATUTS.length) throw invalide(`${e.nom} est déjà ${STATUTS[k - 1].nom} : c'est le plus haut statut.`);
      const reste = quetesDe(e, k).filter((q) => !q.fait);
      if (reste.length) throw invalide(`Encore ${reste.length} quête${reste.length > 1 ? "s" : ""} : ${reste.map((q) => q.nom.toLowerCase()).join(", ")}.`);
      const prix = STATUTS[k].prix;
      if (e.tresor < prix) throw invalide(`Il faut ${prix} jetons dans la trésorerie (il y en a ${e.tresor}).`);
      e.tresor -= prix;
      e.statut = k;
      noter(e, `${e.nom} devient ${STATUTS[k].nom} (${prix} jetons).`, moi.pseudo);
      prevenirTous(e, "Nouveau statut !", `${e.nom} devient ${STATUTS[k].nom} : ${STATUTS[k].debloque.join(", ").toLowerCase()}.`, moi.uuid);
      aJour(e);
      return fini({ message: `${e.nom} devient ${STATUTS[k].nom} ! Débloqué : ${STATUTS[k].debloque.join(", ").toLowerCase()}.` });
    },

    "POST /api/entreprise/reglages": async (req, corps) => {
      const { moi, e, m } = maBoite(req, ["patron", "directeur"]);
      const fait = [];
      if (corps.annonce !== undefined) {
        e.annonce = propre(corps.annonce, 160);
        fait.push("l'annonce");
      }
      if (m.role === "patron") {
        if (corps.description !== undefined) {
          e.description = propre(corps.description, 160);
          fait.push("la description");
        }
        if (corps.recrutement !== undefined) {
          if (!Object.hasOwn(RECRUTEMENTS, corps.recrutement)) throw invalide("Mode de recrutement inconnu.");
          if (corps.recrutement === "ouvert" && corps.recrutement !== e.recrutement) exigerStatut(e, "ouvert");
          e.recrutement = corps.recrutement;
          fait.push("le recrutement");
        }
        if (corps.salaires && (Number(corps.salaires.directeur) > 0 || Number(corps.salaires.employe) > 0)) exigerStatut(e, "salaires");
        if (corps.salaires) {
          e.salaires = { directeur: entier(corps.salaires.directeur ?? e.salaires.directeur, 0, SALAIRE_MAX, "Salaire"), employe: entier(corps.salaires.employe ?? e.salaires.employe, 0, SALAIRE_MAX, "Salaire") };
          fait.push("les salaires");
        }
        if (corps.tag !== undefined) {
          const tag = lireTag(corps.tag);
          if (tagPris(tag, e)) throw invalide("Ce sigle est déjà pris.");
          e.tag = tag;
          fait.push("le sigle");
        }
      } else if (corps.description !== undefined || corps.recrutement !== undefined || corps.salaires || corps.tag !== undefined) {
        throw interdit("Seul le dirigeant change ce réglage.");
      }
      if (!fait.length) throw invalide("Rien à changer.");
      noter(e, `${moi.pseudo} change ${fait.join(", ")}.`, moi.pseudo);
      return fini({ message: "C'est enregistré." });
    },
  };

  return { routes, TYPES, AMELIORATIONS, CREATION, entrepriseDe, aJour, _donnees: donnees };
}

module.exports = { creer, TYPES, AMELIORATIONS, STATUTS, PLACES_DEPART, CREATION, TAXE_RETRAIT, PALETTE_LOGO, LOGO_COTE, xpPour, niveauDe, jourDe };
