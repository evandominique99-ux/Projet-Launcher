// La communauté (menu « Communauté » du site) : les articles de l'équipe, les classements des
// joueurs, la recherche de joueurs et leurs profils publics, et la série de jours joués d'affilée.
// Un profil public ne montre que ce qui se voit déjà en jeu ou sur le site : pseudo, skin,
// cosmétiques, statistiques de jeu. Jamais l'adresse mail, les comptes liés ni les sessions.
"use strict";

const crypto = require("crypto");

/** Poids d'un cosmétique dans la note de collection, selon sa rareté. */
const POIDS = { commun: 1, rare: 3, epique: 8, legendaire: 20, mythique: 50 };
const ORDRE_RARETE = ["mythique", "legendaire", "epique", "rare", "commun"];
const TAILLE_TOP = 50;

/** Les classements : id → { titre, unite, valeur(compte) } (plus grand = mieux, sauf anciennete). */
function classements(o) {
  const v = (c) => o.votes[c.uuid] || { points: 0, total: 0, mois: {} };
  const possedes = (c) => (c.debloques || []).map((id) => o.cosmetiques.get(id)).filter((x) => x && x.acces !== "libre");
  const mois = () => o.progression.moisDe(Date.now());
  const duMois = (c) => (c.mois || {})[mois()] || {};
  // les filleuls validés de chaque parrain (uuid → [dates de validation]), recalculés au plus une
  // fois par seconde : un classement interroge tous les comptes d'un coup
  let filleuls = null, calcule = 0;
  const filleulsDe = (c) => {
    if (!filleuls || Date.now() - calcule > 1000) {
      filleuls = new Map();
      for (const f of Object.values(o.comptes)) {
        if (!f || !f.parrain || !f.parrainValide) continue;
        if (!filleuls.has(f.parrain)) filleuls.set(f.parrain, []);
        filleuls.get(f.parrain).push(typeof f.parrainValide === "number" ? f.parrainValide : 0);
      }
      calcule = Date.now();
    }
    return filleuls.get(c.uuid) || [];
  };
  // « mois » : repart à zéro le 1er de chaque mois (la saison) ; « toujours » : depuis l'inscription
  return {
    saison: { titre: "Points de saison", unite: "pts", periode: "mois", valeur: (c) => o.progression.pointsSaison(c) },
    "temps-mois": { titre: "Temps de jeu", unite: "h", periode: "mois", valeur: (c) => Math.round(((duMois(c).jeuMs || 0) / 3600000) * 10) / 10 },
    "votes-mois": { titre: "Votes", unite: "votes", periode: "mois", valeur: (c) => (v(c).mois || {})[o.moisActuel()] || 0 },
    "coffres-mois": { titre: "Coffres ouverts", unite: "coffres", periode: "mois", valeur: (c) => duMois(c).coffres || 0 },
    "parrainages-mois": { titre: "Parrainages", unite: "filleuls", periode: "mois", valeur: (c) => filleulsDe(c).filter((t) => o.progression.moisDe(t) === mois()).length },
    parrainages: { titre: "Parrainages", unite: "filleuls", valeur: (c) => filleulsDe(c).length },
    temps: { titre: "Temps de jeu", unite: "h", valeur: (c) => Math.round(((c.tempsJeuMs || 0) / 3600000) * 10) / 10 },
    serie: { titre: "Série de jours", unite: "jours", valeur: (c) => serieActuelle(c) },
    jetons: { titre: "Jetons", unite: "jetons", valeur: (c) => v(c).points || 0 },
    votes: { titre: "Votes (total)", unite: "votes", valeur: (c) => v(c).total || 0 },
    succes: { titre: "Succès", unite: "succès", valeur: (c) => Object.keys(c.succes || {}).length },
    cosmetiques: { titre: "Cosmétiques obtenus", unite: "cosmétiques", valeur: (c) => possedes(c).length },
    collection: { titre: "Valeur de collection", unite: "pts", valeur: (c) => possedes(c).reduce((s, x) => s + (POIDS[x.rarete || "commun"] || 1), 0) },
    amis: { titre: "Amis", unite: "amis", valeur: (c) => o.social.amities.filter((p) => p.includes(c.uuid)).length },
    parties: { titre: "Parties lancées", unite: "parties", valeur: (c) => c.parties || 0 },
  };
}

/** Le jour (fuseau de Paris) d'une date, « 2026-11-22 ». */
const jourDe = (t) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
const veille = (j) => jourDe(new Date(j + "T12:00:00Z").getTime() - 86400000);

/** La série en cours : des jours joués d'affilée, jusqu'à aujourd'hui ou hier (sinon elle est cassée). */
function serieActuelle(c) {
  const s = c.serie;
  if (!s || !s.jour) return 0;
  const auj = jourDe(Date.now());
  return s.jour === auj || s.jour === veille(auj) ? s.jours : 0;
}

/**
 * outils : { comptes, compteParUuid, cosmetiques, votes, social, moisActuel, peutPorter, porte,
 *            coiffure, resume, urlSkin, statutDe, sontAmis, joueurConnecte, verifierAdmin,
 *            lireJson, ecrireJson, invalide, introuvable }
 */
function creer(o) {
  const TOPS = classements(o);
  // les articles écrits par l'équipe, plus ceux livrés avec le serveur (ARTICLES_DEPART) : un nouvel
  // article livré apparaît même si l'équipe en a déjà écrit, sauf si elle l'a supprimé
  const articles = o.lireJson("articles.json", null) || [];
  const retires = new Set(o.lireJson("articles-retires.json", []));
  for (const a of ARTICLES_DEPART) if (!articles.some((x) => x.id === a.id) && !retires.has(a.id)) articles.push({ ...a });
  const sauverArticles = () => o.ecrireJson("articles.json", articles);

  /** Le joueur connecté, s'il y en a un (les pages publiques marchent aussi sans compte). */
  const peutEtreMoi = (req) => {
    try {
      return req.headers["authorization"] ? o.joueurConnecte(req) : null;
    } catch {
      return null;
    }
  };
  const tous = () => Object.values(o.comptes).filter((c) => c && c.uuid && !c.cache);

  /** Le rang d'un compte dans un classement (1 = premier), ou null s'il n'a rien. */
  function rangDe(id, compte) {
    const t = TOPS[id];
    const sa = t.valeur(compte);
    if (!sa) return null;
    return 1 + tous().filter((c) => t.valeur(c) > sa).length;
  }

  /** Appelé quand le joueur joue (signe de présence en jeu) : allonge sa série d'un jour par jour. */
  function noterJour(compte) {
    const auj = jourDe(Date.now());
    const s = compte.serie || { jour: null, jours: 0, record: 0 };
    if (s.jour === auj) return false;
    s.jours = s.jour === veille(auj) ? s.jours + 1 : 1;
    s.jour = auj;
    s.record = Math.max(s.record || 0, s.jours);
    compte.serie = s;
    return true;
  }

  // un joueur dans une liste (classements, recherche) : son titre de succès sous son pseudo
  const carte = (c) => ({ name: c.pseudo, skin: o.urlSkin(c), titre: o.progression.titreDe(c), ...o.statutDe(c.uuid) });

  const routes = {
    // Les classements : ?type=temps|serie|jetons|… ; avec un jeton, ma place en plus
    "GET /api/communaute/top": async (req, corps, url) => {
      const id = TOPS[url.searchParams.get("type")] ? url.searchParams.get("type") : "saison";
      const t = TOPS[id];
      const lignes = tous()
        .map((c) => ({ c, n: t.valeur(c) }))
        .filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n || a.c.pseudo.localeCompare(b.c.pseudo));
      const moi = peutEtreMoi(req);
      let maPlace = null;
      if (moi) {
        const i = lignes.findIndex((x) => x.c.uuid === moi.uuid);
        maPlace = { rang: i >= 0 ? i + 1 : null, valeur: t.valeur(moi), name: moi.pseudo };
      }
      return {
        type: id,
        titre: t.titre,
        unite: t.unite,
        periode: t.periode || "toujours",
        types: Object.entries(TOPS).map(([k, x]) => ({ id: k, titre: x.titre, periode: x.periode || "toujours" })),
        joueurs: lignes.slice(0, TAILLE_TOP).map((x, i) => ({ rang: i + 1, valeur: x.n, ...carte(x.c) })),
        total: lignes.length,
        moi: maPlace,
      };
    },

    // Recherche de joueurs par pseudo (début ou morceau du pseudo), 20 au plus
    "GET /api/communaute/joueurs": async (req, corps, url) => {
      const q = String(url.searchParams.get("q") || "").trim().toLowerCase().slice(0, 16);
      const liste = tous();
      const trouves = q
        ? liste.filter((c) => c.pseudo.toLowerCase().includes(q)).sort((a, b) => (b.pseudo.toLowerCase().startsWith(q) ? 1 : 0) - (a.pseudo.toLowerCase().startsWith(q) ? 1 : 0) || a.pseudo.localeCompare(b.pseudo))
        : liste.filter((c) => o.statutDe(c.uuid).statut !== "hors_ligne").concat(liste.slice().sort((a, b) => (b.derniere || 0) - (a.derniere || 0)));
      const vus = new Set();
      return {
        joueurs: trouves
          .filter((c) => !vus.has(c.uuid) && vus.add(c.uuid))
          .slice(0, 20)
          .map(carte),
        total: liste.length,
      };
    },

    // Le profil public d'un joueur : ?pseudo=…
    "GET /api/communaute/joueur": async (req, corps, url) => {
      const c = o.comptes[String(url.searchParams.get("pseudo") || "").toLowerCase()];
      if (!c || c.cache) throw o.introuvable("Aucun joueur ne porte ce pseudo.");
      const moi = peutEtreMoi(req);
      const possedes = (c.debloques || []).map((id) => o.cosmetiques.get(id)).filter((x) => x && x.acces !== "libre");
      possedes.sort((a, b) => ORDRE_RARETE.indexOf(a.rarete || "commun") - ORDRE_RARETE.indexOf(b.rarete || "commun"));
      let relation = null;
      if (moi) {
        if (moi.uuid === c.uuid) relation = "moi";
        else if (o.sontAmis(moi.uuid, c.uuid)) relation = "ami";
        else if (o.social.demandes.some((d) => d.de === moi.uuid && d.vers === c.uuid)) relation = "envoyee";
        else if (o.social.demandes.some((d) => d.de === c.uuid && d.vers === moi.uuid)) relation = "recue";
        else relation = "aucune";
      }
      const v = o.votes[c.uuid] || { points: 0, total: 0 };
      const rangs = {};
      for (const id of Object.keys(TOPS)) rangs[id] = rangDe(id, c);
      return {
        id: c.uuid,
        name: c.pseudo,
        skin: o.urlSkin(c),
        fin: !!(c.skin && c.skin.fin),
        ...o.statutDe(c.uuid),
        inscription: c.cree,
        derniereConnexion: c.derniere || null,
        tempsJeuMin: Math.round((c.tempsJeuMs || 0) / 60000),
        parties: c.parties || 0,
        votes: v.total || 0,
        jetons: v.points || 0,
        serie: serieActuelle(c),
        serieRecord: (c.serie && c.serie.record) || 0,
        amis: o.social.amities.filter((p) => p.includes(c.uuid)).length,
        cosmetiques: possedes.length,
        collection: possedes.reduce((s, x) => s + (POIDS[x.rarete || "commun"] || 1), 0),
        vitrine: possedes.slice(0, 8).map((x) => ({ id: x.id, nom: x.nom, type: x.type, rarete: x.rarete || "commun" })),
        porte: {
          cape: o.resume(o.porte(c, "cape")),
          chapeau: o.resume(o.porte(c, "chapeau")),
          masque: o.resume(o.coiffure(c).find((x) => x.type === "masque") || null),
          ailes: o.resume(o.porte(c, "ailes")),
        },
        rangs,
        relation,
        succes: o.progression.succesDe(c),
        saisons: o.progression.saisonsDe(c),
        pointsSaison: o.progression.pointsSaison(c),
      };
    },

    // Les articles (actualités) de l'équipe, du plus récent au plus ancien
    "GET /api/articles": async () => ({
      articles: articles
        .filter((a) => !a.brouillon)
        .sort((a, b) => (b.epingle ? 1 : 0) - (a.epingle ? 1 : 0) || b.date - a.date),
    }),

    // Espace admin : créer, modifier ou supprimer un article (en-tête X-Cle-Admin)
    "POST /api/admin/articles": async (req, corps) => {
      o.verifierAdmin(req);
      if (corps.liste) return { articles };
      if (corps.supprimer) {
        const i = articles.findIndex((a) => a.id === corps.id);
        if (i >= 0) articles.splice(i, 1);
        // un article livré avec le serveur, une fois supprimé, ne revient pas au redémarrage
        if (ARTICLES_DEPART.some((a) => a.id === corps.id)) {
          retires.add(corps.id);
          o.ecrireJson("articles-retires.json", [...retires]);
        }
        sauverArticles();
        return { articles };
      }
      const titre = String(corps.titre || "").trim().slice(0, 120);
      const texte = String(corps.texte || "").trim().slice(0, 20000);
      if (!titre || !texte) throw o.invalide("Il faut un titre et un texte.");
      const champs = {
        titre,
        texte,
        resume: String(corps.resume || "").trim().slice(0, 300) || texte.replace(/\s+/g, " ").slice(0, 180),
        categorie: ["annonce", "mise-a-jour", "evenement", "guide", "communaute"].includes(corps.categorie) ? corps.categorie : "annonce",
        epingle: !!corps.epingle,
        brouillon: !!corps.brouillon,
      };
      const existant = articles.find((a) => a.id === corps.id);
      if (existant) Object.assign(existant, champs, { modifie: Date.now() });
      else articles.push({ id: crypto.randomBytes(6).toString("hex"), date: Date.now(), ...champs });
      sauverArticles();
      return { articles };
    },
  };

  return { routes, noterJour, serieActuelle };
}

/**
 * Les articles livrés avec le serveur (en plus de ceux de l'équipe, donnees/articles.json).
 * Le texte : des paragraphes séparés par une ligne vide, « ## » pour un titre, « - » pour une liste,
 * et des blocs en 3D, seuls sur leur ligne (voir site/articles3d.js) :
 *   [3d: modele | légende]           un modèle du wiki qui tourne (coffre-mythique, lunettes, engrenage…)
 *   [3d-rangee: a, b, c | légende]   plusieurs modèles côte à côte
 *   [coffres]  [medailles]           les 5 coffres, les 5 médailles de succès
 *   [cosmetiques: id, id | légende]  des cosmétiques en 3D
 *   [recette: objet | légende]       la recette d'un objet du wiki, dans son établi
 *   [image: /chemin.jpg | légende]   une capture   ·   [bouton: #page | texte]   un lien
 * couverture : les modèles 3D montrés sur la carte de l'article, dans la liste.
 */
const ARTICLES_DEPART = [
  {
    id: "menus-sparnacraft",
    date: Date.UTC(2026, 11, 3, 22, 0),
    categorie: "mise-a-jour",
    titre: "Le menu Pause et les nouveaux Réglages SparnaCraft",
    resume: "Un menu Pause refait, des Réglages en trois colonnes avec des profils en un clic, la recherche et un aperçu de chaque réglage, et le jeu démarre en français.",
    texte: [
      "## Le menu Pause",
      "Échap ouvre une carte bleu nuit posée sur ton monde flouté : Reprendre, Options et Mods côte à côte, Profil, puis Quitter, en rouge et à part pour ne pas cliquer dessus par erreur.",
      "## Les Réglages en trois colonnes",
      "À gauche, les catégories : Profil rapide, Graphismes, Performance, Shaders, Caméra, Contrôles, Interface, Audio, Social, Mods, Accessibilité et Compte. Au centre, les réglages de la catégorie, chacun sur une carte avec un interrupteur, une valeur à faire défiler d'un clic (Maj + clic pour revenir en arrière) ou un curseur. À droite, l'aperçu du réglage que tu survoles : à quoi il sert, sa valeur par défaut, comment il s'applique (Instantané, Rechargement ou Redémarrage) et ce qu'il coûte en performances, de ● à ●●●.",
      "## Un profil en un clic",
      "La catégorie Profil rapide propose quatre cartes : Potato, Équilibré, Beau et Ultra. Le bouton « Détecter ma config » regarde ta carte graphique et ton processeur et choisit pour toi. Un nouveau joueur démarre en Potato : le jeu tourne dès le premier lancement, même sur un petit PC portable.",
      "## Les petits plus",
      "- Un point orange marque un réglage que tu as changé : clique dessus pour revenir à la valeur par défaut ;",
      "- Ctrl + F cherche dans tous les réglages, Tab passe à la catégorie suivante, Échap revient en arrière ;",
      "- Annuler remet les réglages comme à l'ouverture de l'écran, Par défaut remet la catégorie ouverte ;",
      "- les réglages qui demandent de relancer le jeu sont rappelés dans un bandeau ;",
      "- Shaders, Mods, les touches (conflits en rouge) et l'éditeur du HUD ouvrent les écrans complets d'Horizon.",
      "## En français par défaut",
      "Au premier lancement, le jeu se met en français. Si tu avais déjà choisi une autre langue, elle est gardée, et tu peux toujours en changer dans Réglages > Compte > Langue.",
      "Ces menus arrivent avec le build du serveur SparnaCraft : relance le jeu depuis le launcher pour les voir.",
    ].join("\n\n"),
  },
  {
    id: "entreprises-statuts",
    date: Date.UTC(2026, 11, 3, 20, 0),
    categorie: "mise-a-jour",
    titre: "Entreprises : /etp, des statuts à gravir et une vraie hiérarchie",
    resume: "De l'Indépendant au Kador : remplis les quêtes de ton entreprise pour débloquer ses fonctions, et gère tes membres depuis leur tête.",
    texte: [
      "## Trois commandes",
      "- /entreprise (ou /etp, plus court) ouvre l'annuaire de toutes les entreprises du serveur : clique sur l'une pour lire ses services ou la rejoindre ;",
      "- /entreprise creer fonde une entreprise ;",
      "- /my entreprise liste les tiennes. Clique sur l'une pour ouvrir son panneau. Tu peux faire partie de trois entreprises à la fois.",
      "## Six statuts à gravir",
      "Toute entreprise commence Indépendant, puis devient Micro-entreprise, TPE, PME, Grande entreprise et enfin Kador. Pour passer au statut suivant, ouvre l'onglet Évolution : il liste les quêtes à remplir (contrats remplis, objets livrés, membres, niveau, mandats terminés, trésorerie) avec leur progression. Une fois toutes finies, le dirigeant paie le palier depuis la trésorerie.",
      "Chaque statut débloque quelque chose : le logo et les salaires d'abord, puis les services et les mandats, puis les améliorations et le recrutement ouvert à tous. Il ajoute aussi des places de membres, et au sommet la taxe de retrait baisse. Un onglet encore fermé porte un cadenas.",
      "## Peu de place au début",
      "Une entreprise neuve n'accueille qu'un ou deux membres selon son métier : deux pour la ferme, le bâtiment, la restauration et le transport, un seul pour les autres. Chaque statut et chaque niveau de Bureaux en ouvrent de nouvelles.",
      "## La hiérarchie de ta boîte",
      "L'onglet Membres montre l'entreprise en étages : le dirigeant, les cadres, puis les employés, chacun avec sa tête. Clique sur une tête pour voir son profil (arrivée, objets livrés, jetons déposés, salaire reçu, ses autres entreprises) et, si tu en as le droit, le promouvoir cadre, le rétrograder, lui céder la direction ou le renvoyer.",
    ].join("\n\n"),
  },
  {
    id: "entreprises-services",
    date: Date.UTC(2026, 11, 3, 19, 0),
    categorie: "mise-a-jour",
    titre: "Entreprises : un logo, des services et des mandats",
    resume: "Dessine le logo de ta boîte pixel par pixel, affiche tes services et tes tarifs, et fais-toi payer par les autres joueurs.",
    texte: [
      "## Ton logo, pixel par pixel",
      "Le nouvel onglet Logo de /entreprise ouvre un éditeur de 16 × 16 pixels. Choisis une couleur parmi vingt-six, peins en cliquant ou en glissant, remplis une zone d'un coup avec le seau, et regarde l'aperçu en trois tailles. Le dirigeant et les cadres l'enregistrent : il remplace l'icône du métier dans l'annuaire, sur la fiche de l'entreprise et dans les commandes.",
      "## Dis ce que tu sais faire",
      "Dans l'onglet Services, une seule zone de texte : écris librement ce que propose ton entreprise et tes tarifs, sur plusieurs lignes. Une maison en bois livrée en 2 jours, 64 diamants dans ton coffre, une ferme automatique… Les joueurs le lisent en ouvrant ta fiche dans l'annuaire.",
      "## Mandater une entreprise",
      "Clique sur une entreprise dans l'annuaire, écris ta demande (où, quand, les détails) et le prix convenu, puis « Payer et mandater ». Les jetons sont pris tout de suite et gardés de côté :",
      "- l'entreprise accepte, fait le travail et le marque comme livré ;",
      "- tu confirmes, et le prix arrive dans sa trésorerie (sans réponse de ta part, il part seul au bout de 3 jours) ;",
      "- refusé, abandonné, ou pas fait dans les temps : tu peux annuler et tu es remboursé.",
      "Suis tes demandes dans « Mes commandes ». Côté entreprise, les demandes reçues ont une pastille dans l'onglet Services.",
      "## Une taxe sur les retraits",
      "Passer des jetons de la trésorerie à ton solde coûte désormais une taxe de 10 %. La fenêtre de retrait te dit exactement combien tu reçois, et le journal garde la trace de la taxe. Elle s'applique aussi quand une entreprise est dissoute.",
    ].join("\n\n"),
  },
  {
    id: "entreprises",
    date: Date.UTC(2026, 11, 3, 16, 0),
    categorie: "mise-a-jour",
    titre: "Fonde ton entreprise avec /entreprise",
    resume: "Huit métiers, des contrats chaque jour, une trésorerie commune, des salaires et des améliorations : monte ta boîte avec tes amis.",
    texte: [
      "## Huit métiers au choix",
      "Tape /entreprise en jeu. Pour 500 jetons, tu fondes ta propre entreprise : un nom, un sigle de 2 à 4 lettres et un métier parmi huit. Ferme, Mine, Bâtiment, Industrie, Forge, Alchimie, Restauration ou Transport : chaque métier a ses propres contrats et un bonus à lui. La ferme reçoit un contrat de plus par jour, l'alchimie fait fructifier sa trésorerie, le transport a des délais plus longs.",
      "## Des contrats chaque jour",
      "Chaque jour, l'entreprise reçoit des commandes : 128 pommes de terre, 64 lingots de fer, des pistons… Livre-les depuis ton inventaire, en un clic dans l'onglet Contrats, ou depuis ton dépôt du market. Un contrat rempli rapporte des jetons à la trésorerie et de l'expérience à l'entreprise. Elle monte ainsi jusqu'au niveau 10, et chaque niveau ouvre des places et des améliorations.",
      "## Une vraie équipe",
      "- Le patron, ses directeurs et ses employés, chacun avec son rôle.",
      "- Recrutement ouvert, sur candidature ou fermé, et des invitations par pseudo.",
      "- Des salaires versés chaque jour depuis la trésorerie.",
      "- Quatre améliorations : Bureaux, Réseau, Entrepôt et Formation.",
      "## Et le reste",
      "L'annuaire classe toutes les entreprises du serveur. Le journal garde chaque livraison, dépôt et arrivée. Les réglages permettent de changer l'annonce, la description et les salaires. Si tu dissous ton entreprise, la trésorerie te revient (moins la taxe de retrait de 10 %).",
    ].join("\n\n"),
  },
  {
    id: "brume-support",
    date: Date.UTC(2026, 11, 3, 14, 0),
    categorie: "mise-a-jour",
    titre: "Brume, le petit nuage qui répond à tes questions",
    resume: "Une bulle en bas à droite du site répond tout de suite, et passe le relais à l'équipe quand il le faut.",
    texte: [
      "## Une question ? Clique sur le nuage",
      "En bas à droite de chaque page du site flotte un petit nuage en pixels : c'est Brume. Clique dessus et pose ta question comme elle te vient, par exemple « comment vendre au market », « j'ai oublié mon mot de passe » ou « où sont mes coffres ».",
      "Brume connaît le launcher, les comptes, les jetons, les coffres, les cosmétiques, le market, le marchand, le troc et la boutique. Elle répond tout de suite, avec les liens vers la bonne page.",
      "## Quand elle ne sait pas",
      "Si sa réponse ne suffit pas, choisis « Non, aller plus loin » : elle te propose d'abord les sujets proches, puis d'écrire à l'équipe. Ton message part avec tes dernières questions, pour qu'on comprenne tout de suite ton problème.",
      "- Avec un compte, la réponse arrive dans la bulle (onglet Mes demandes) et en notification.",
      "- Sans compte, laisse ton pseudo Discord ou ton e-mail pour qu'on puisse te répondre.",
      "## Et toujours le Discord",
      "Pour discuter avec les autres joueurs, le Discord reste ouvert. Brume est là pour les réponses rapides, à toute heure.",
    ].join("\n\n"),
  },
  {
    id: "marchand-market",
    date: Date.UTC(2026, 11, 3, 10, 0),
    categorie: "mise-a-jour",
    couverture: ["v:lingot-or", "v:diamant"],
    titre: "Le Marchand : le market en personne",
    resume: "Un personnage aux couleurs de SparnaCraft ouvre le market d'un simple clic droit.",
    texte: [
      "## Qui est-ce ?",
      "Un marchand de la nuit : une capuche bleue bordée d'or, un masque de pleine lune, un bâton surmonté d'un croissant et d'une pierre qui brille. Au-dessus de sa main tourne un jeton du site, et sur son sac la roue du logo tourne doucement, à côté de sa lanterne.",
      "Il te suit des yeux quand tu t'approches, respire, et cligne des yeux de temps en temps.",
      "## À quoi il sert",
      "Un clic droit sur lui ouvre le market, exactement comme la commande /market : les prix, les enchères, le cours du jeton, l'admin shop et ton compte.",
      "## Où le trouver",
      "L'équipe le place aux endroits fréquentés. Il ne bouge pas, ne meurt pas, et les monstres le laissent tranquille.",
    ].join("\n\n"),
  },
  {
    id: "market-encheres",
    date: Date.UTC(2026, 11, 2, 20, 20),
    categorie: "mise-a-jour",
    couverture: ["v:diamant", "v:lingot-or", "v:lingot-netherite"],
    titre: "Le market accepte presque tout, et ouvre les enchères",
    resume: "Vends directement depuis ton inventaire, même un objet enchanté, à prix fixe ou aux enchères.",
    texte: [
      "## Vendre sans passer par le dépôt",
      "Le bouton + Nouvelle annonce montre ce que tu as sur toi : choisis l'objet, la quantité et le prix, et il est en vente. Le dépôt ne sert plus qu'à recevoir tes achats.",
      "## Presque tous les objets",
      "Les blocs, les outils, les armes, les potions et les livres enchantés se vendent. Un objet enchanté, abîmé ou nommé garde tout : l'acheteur reçoit exactement le même. Les coffres remplis, les livres écrits et les cartes ne sont pas pris.",
      "## Les enchères",
      "- tu choisis une mise de départ et une durée : 1 heure, 6 heures, 24 heures ou 3 jours\n- chaque mise dépasse la précédente d'au moins 5 %\n- les jetons d'une mise sont retenus, et rendus dès qu'un autre mise plus\n- une mise dans les deux dernières minutes prolonge l'enchère\n- sans aucune mise, le lot revient dans ton dépôt",
      "Elles sont sur le site et en jeu, avec la même taxe que les ventes.",
      "## L'écran en jeu",
      "La page Mon compte montre tout d'un coup d'œil, les statistiques d'un objet sont ouvertes d'entrée, et la courbe est plus lisible.",
      "[bouton: #market?v=encheres | Voir les enchères]",
    ].join("\n\n"),
  },
  {
    id: "borne-sparnabank",
    date: Date.UTC(2026, 11, 2, 20, 0),
    categorie: "mise-a-jour",
    couverture: ["v:lingot-or", "mecanisme-precision"],
    titre: "La borne SparnaBank : le distributeur du site, en jeu",
    resume: "Une borne d'arcade de deux blocs, aux couleurs de SparnaCraft, pour gérer tes crédits et tes jetons sans quitter le jeu.",
    texte: [
      "## À quoi elle sert",
      "Un clic droit sur la borne ouvre le même distributeur que sur le site, avec ton compte :",
      "- ton solde de crédits et tes jetons\n- le bonus du jour\n- l'échange de jetons contre des crédits\n- le retrait, au pavé ou au clavier\n- tes derniers mouvements",
      "## Où la trouver",
      "L'équipe la pose au spawn. Elle seule peut la recevoir, la poser et la retirer : elle n'a pas de recette et n'est pas dans l'inventaire créatif.",
      "## Pour l'instant",
      "C'est une version de test, avec Horizon lancé depuis le launcher et ton compte serveur. Les retraits ouvriront quand le distributeur sera relié au serveur de jeu : d'ici là, tes crédits restent à l'abri sur ton compte.",
      "[bouton: #distributeur | Ouvrir le distributeur du site]",
    ].join("\n\n"),
  },
  {
    id: "market-ecran-en-jeu",
    date: Date.UTC(2026, 11, 2, 12, 0),
    categorie: "mise-a-jour",
    couverture: ["v:diamant", "v:lingot-netherite", "mecanisme-precision"],
    titre: "Le market a son écran en jeu, avec un admin shop",
    resume: "Tape /market : les prix, les courbes, les offres, le cours du jeton et un magasin du serveur, sans quitter le jeu.",
    texte: [
      "## Quatre onglets",
      "- Marché : tous les objets avec leur prix et leur variation, la courbe de chaque prix, les volumes, les offres, pour acheter et vendre\n- Cours du jeton : les mêmes courbes que sur le site\n- Admin shop : des objets vendus par le serveur, sans limite de stock\n- Mon compte : ton dépôt, tes annonces, ce que tu as gagné et dépensé en 30 jours",
      "## Le même style que le site",
      "Le ciel de nuit, les cartes et le jeton du site sont repris en jeu. Les détails (acheter, offres, statistiques) sont rangés dans des volets, et les choix dans des listes déroulantes. - et + changent la taille de la fenêtre.",
      "## Vendre en une fenêtre",
      "Le bouton + Nouvelle annonce montre ton dépôt, la quantité, le prix et ce que tu recevras après la taxe.",
      "## L'admin shop",
      "Il vend cher, exprès : jamais moins de trois fois le prix moyen du market sur 7 jours, pour que les joueurs restent les premiers vendeurs. Les jetons dépensés là sortent de l'économie.",
      "## Tes objets",
      "Ce que tu achètes arrive dans ton dépôt, et un bouton te le rend en jeu. Un autre envoie la pile que tu tiens en main. Les objets renommés ou enchantés restent dans ton inventaire : le market ne prend que les objets ordinaires.",
      "## Pour l'instant",
      "C'est toujours une version de test, en solo, avec Horizon lancé depuis le launcher et ton compte serveur.",
      "[bouton: #economie | Voir le cours du jeton]",
    ].join("\n\n"),
  },
  {
    id: "market-en-jeu",
    date: Date.UTC(2026, 11, 1, 21, 0),
    categorie: "mise-a-jour",
    couverture: ["v:diamant", "lingot-laiton", "engrenage"],
    titre: "Le market arrive en jeu (version de test)",
    resume: "Avec Horizon, tes objets partent du jeu vers ton dépôt du market, et en reviennent, en une commande.",
    texte: [
      "## Trois commandes",
      "- /market : ce qu'il y a dans ton dépôt\n- /market envoyer : la pile que tu tiens en main part dans ton dépôt\n- /market reprendre minecraft:diamond 5 : cinq diamants reviennent dans ton inventaire",
      "## Et la vente ?",
      "Elle se fait toujours sur le site, dans Communauté puis Market : tu mets en vente depuis ton dépôt, au prix que tu veux, et ce que tu achètes arrive dans ton dépôt, prêt à être repris en jeu.",
      "## Pour l'instant",
      "C'est une version de test, en solo, avec Horizon lancé depuis le launcher et ton compte serveur. Seuls les objets vendus sur le market (minerais, pièces de Create, perles, cuir…) partent : les autres restent dans ton inventaire.",
    ].join("\n\n"),
  },
  {
    id: "horizon-miroir",
    date: Date.UTC(2026, 11, 1, 19, 0),
    categorie: "mise-a-jour",
    couverture: ["mecanisme-precision"],
    titre: "Horizon se télécharge à nouveau depuis le launcher",
    resume: "GitHub bloque en ce moment les dépôts d'Horizon. Le launcher passe par un miroir et vérifie que le build est bien l'officiel.",
    texte: [
      "## Ce qui se passe",
      "Depuis fin novembre, GitHub a signalé l'organisation qui héberge Horizon, sans doute par un filtre anti-spam automatique. Ce n'est ni une suppression ni une plainte : l'équipe d'Horizon a fait appel et attend la réponse de GitHub. En attendant, tous ses dépôts sont invisibles, et la liste des builds restait vide dans le launcher.",
      "## Ce qui change",
      "Quand GitHub ne répond pas, le launcher propose maintenant le build nightly du 22 novembre, depuis le miroir annoncé par l'équipe d'Horizon sur son Discord. Tu le choisis et tu joues, comme d'habitude : plus besoin de poser un zip à la main.",
      "Le launcher vérifie les empreintes publiées par Horizon avant d'installer quoi que ce soit : si un seul octet a changé, le build est refusé.",
      "## Et après ?",
      "Dès que GitHub lèvera le blocage, la liste complète des builds reviendra toute seule, sans mise à jour du launcher. Les builds déjà installés continuent de marcher.",
    ].join("\n\n"),
  },
  {
    id: "cosmetiques-refaits",
    date: Date.UTC(2026, 10, 29, 22, 30),
    categorie: "mise-a-jour",
    couverture: ["c:bouclier-royaume", "c:marteau-tonnerre", "c:ailes-vice-champion"],
    titre: "Quatorze cosmétiques refaits en vrai 3D, et deux capes de soutien",
    resume: "Le marteau du tonnerre, les boucliers, les ailes du Vice-champion, l'horloge, les cheveux des mangas… Quatorze pièces repensées, plus belles, et plus rien qui passe dans la tête.",
    texte: [
      "## Dans le dos, plus rien ne passe dans la tête",
      "Le **Marteau du dieu du tonnerre** se porte maintenant de travers dans le dos, plus petit, sa tête d'acier sur l'épaule. Il garde ses styles Original, Ombre et Givre, et gagne le style **Éclairs** : la foudre crépite autour du marteau et le long des flancs.",
      "Le **Bouclier étoilé du capitaine** est refait d'après le vrai : rond, bombé, ses anneaux rouges et blancs et l'étoile en relief, sous la tête. L'**Horloge du temps perdu** est plus petite et bien ronde, l'**Éventail de guerre** se porte de travers, et les **Sphères de la vérité** flottent en grand arc, loin derrière toi.",
      "[cosmetiques: marteau-tonnerre, bouclier-etoile, horloge-dos, eventail-guerre, spheres-verite | Refaits pour le dos]",
      "## Les capes Étoile royale et Souverain",
      "Les deux capes des soutiens sont redessinées pixel par pixel. L'**Étoile royale** (l'ancienne cape Fondateur) porte un velours bleu roi bordé d'or : l'étoile d'or au-dessus d'une couronne de laurier nouée d'un ruban rouge, et une frange à glands. Le **Souverain** (l'ancienne cape Légende) passe au velours noir : la couronne sertie de rubis, deux ailes d'or autour d'une pierre de sang, et un reflet qui traverse le bas de la cape.",
      "[cosmetiques: fondateur, legende | Les capes des soutiens]",
      "## Cinq boucliers du héros",
      "Le **Bouclier du royaume** change ses teintes contre cinq vrais boucliers, d'une aventure à l'autre : l'écu du royaume, le bouclier de bois de la forêt, le bouclier miroir, celui du héros des vents et le bouclier antique.",
      "Les **Ailes d'argent du Vice-champion** sont plus grandes et plus belles : trois rangs de plumes, le bord doré, et une broche sertie d'un saphir.",
      "[cosmetiques: bouclier-royaume, ailes-vice-champion | Cinq boucliers en un, et les ailes du podium]",
      "## Sur la tête",
      "Le **Bonnet de Noël** est ajusté à la tête, avec une longue pointe qui retombe dans le dos. Les **Oreilles de renard** sont redessinées, la **Théière** se lit d'un coup d'œil, et sur les deux **bandeaux de ninja** tu choisis maintenant la couleur du tissu (la plaque reste en métal).",
      "Côté cheveux : ceux du **jeune chasseur** existent en enfant et en adulte, ceux de la **soigneuse** ont de fines mèches, avec ou sans bandeau, et ceux du **ninja blond** gagnent trois coupes : sans bandeau, la coupe du ninja, et la coupe du ninja sans bandeau.",
      "[cosmetiques: noel, oreilles-renard, theiere, bandeau-ninja | Sur la tête]",
      "[cosmetiques: cheveux-jeune-chasseur, cheveux-roses, cheveux-ninja-blond | Les cheveux refaits]",
      "[bouton: #cosmetiques | Ouvrir le vestiaire]",
    ].join("\n\n"),
  },
  {
    id: "boutique-reunie",
    date: Date.UTC(2026, 10, 29, 20, 0),
    categorie: "annonce",
    couverture: ["c:couronne-commandant", "c:sac-helice-aeronaute", "c:casquette-eclaireur"],
    titre: "Une seule Boutique, des coffres à forcer",
    resume: "Le Club, les grades, les bundles et les Étoiles sont réunis dans la Boutique. Les grades gagnent leurs propres pièces, et tes coffres s'ouvrent maintenant à coups de serrure.",
    texte: [
      "## Tout est dans la Boutique",
      "La page Soutenir rejoint la **Boutique** : le Club, les grades, les bundles, la loterie et les Étoiles sont sur une seule page. La fenêtre de paiement a été refaite : ce que tu reçois, le récapitulatif, puis le paiement sécurisé par Stripe.",
      "Après un achat, plus de petit message : une animation te montre **tout ce qui vient d'arriver** sur ton compte, pièce par pièce.",
      "## Les grades ont leurs pièces",
      "Chaque grade donne maintenant un cosmétique fait pour lui, à l'image de SparnaCraft. Les membres qui ont déjà un grade les reçoivent tout de suite.",
      "[cosmetiques: casquette-eclaireur, chapeau-aeronaute, sac-helice-aeronaute, couronne-commandant | Éclaireur, Aéronaute, Commandant]",
      "Les capes **Mécène** et **Étendard de SparnaCraft** ont aussi été redessinées, pixel par pixel.",
      "## Mes coffres, et le suspense",
      "Tes coffres ont leur page, **Mes coffres**, dans le menu de ton profil. Une pastille te prévient quand l'un d'eux est prêt.",
      "Pour l'ouvrir, il faut **forcer sa serrure** : clique sur le coffre, encore et encore. Trois coups pour un commun, sept pour un mythique.",
      "## Le Club passe en 3D",
      "Les pièces du Club sont de vrais modèles 3D : le **Drone-rouage** flotte au-dessus de ton épaule gauche, et le **Réacteur du Club** crache une flamme bleu glacier dans ton dos. La cape du Club a aussi été redessinée.",
      "[cosmetiques: cape-club, couronne-club, sac-club | Les pièces du Club, portées tant que tu es membre]",
      "## Rester au Club, ça paie",
      "Les coffres offerts arrivent maintenant **chaque semaine** : un coffre épique toutes les semaines et un légendaire tous les 15 jours, puis un mythique chaque mois à partir du 3e mois.",
      "Et plus tu restes, plus tu gagnes : la **Cape du Club** est à toi pour toujours après 2 mois d’affilée, le **Drone-rouage** après 4 mois, le **Réacteur** après 6 mois, et 2 000 Étoiles t’attendent pour ta première année. La carte du Club te montre ton mois et ton prochain palier.",
      "## Des bundles plus fournis",
      "Le **Dirigeable de poche**, la **Couronne du globe** et le **Haut-de-forme du diplomate** ne s’obtiennent plus que dans les bundles Corsaire des nuages, Forge de braise et Lanterne des brumes. Tu as déjà acheté l’un de ces bundles ? La nouvelle pièce arrive toute seule sur ton compte.",
      "[cosmetiques: dirigeable-poche, couronne-globe, haut-de-forme-diplomate | Les nouvelles pièces des bundles]",
      "## Le filtre SparnaCraft",
      "Dans le vestiaire, le filtre **Genre → SparnaCraft** montre toutes les pièces créées pour le serveur : les bundles, le Club, les grades, la collection de prestige et tout ce qui a un engrenage.",
      "[bouton: #boutique | Ouvrir la Boutique]",
    ].join("\n\n"),
  },
  {
    id: "collection-prestige",
    date: Date.UTC(2026, 10, 30, 14, 0),
    categorie: "annonce",
    couverture: ["c:sparnaeronef", "c:haut-forme-aeronaute", "c:etendard-sparnacraft"],
    titre: "La collection de prestige SparnaCraft",
    resume: "Quatre pièces, les plus travaillées du serveur, à l'image de SparnaCraft. Elles ne sortent d'aucun coffre : il faut les mériter.",
    texte: [
      "## Quatre pièces de prestige",
      "Un dirigeable de SparnaCraft dans le dos, le haut-de-forme des aéronautes, le masque des pilotes de la brume et l'étendard du serveur. Ce sont les cosmétiques **les plus détaillés** de SparnaCraft.",
      "[cosmetiques: sparnaeronef, haut-forme-aeronaute, masque-aviateur-brumes, etendard-sparnacraft | La collection de prestige]",
      "## Rares, pour de vrai",
      "Elles ne sortent **ni des coffres ni de la loterie**, et ne s'achètent pas en Étoiles. Seulement en jetons, **5 000 chacune**, et leur prix ne baisse jamais : il faut des mois de jeu pour en avoir une. Les membres du Club ont leur remise.",
      "[bouton: #cosmetiques | Les voir dans le vestiaire]",
    ].join("\n\n"),
  },
  {
    id: "club-sparnacraft",
    date: Date.UTC(2026, 10, 30, 12, 0),
    categorie: "annonce",
    epingle: true,
    couverture: ["c:cape-club", "c:couronne-club", "c:tricorne-nuages"],
    titre: "Le Club SparnaCraft et les bundles exclusifs",
    resume: "Deviens Sparnacraftien pour 5,99 € par mois, sans engagement. Et quatre bundles de cosmétiques qu'on ne trouve que dans la boutique.",
    texte: [
      "## Le Club SparnaCraft",
      "Le Club, c'est **le plus d'avantages de SparnaCraft**, renouvelés chaque mois, pour **5,99 € par mois**. Sans engagement : tu l'arrêtes en un clic depuis la Boutique.",
      "Avant de t'abonner, une case te demande de confirmer que tu as 18 ans ou plus, ou, si tu es mineur, qu'un parent ou ton tuteur est d'accord. Un parent qui découvre un abonnement pris sans son accord peut nous écrire : on l'arrête tout de suite.",
      "## On paie le serveur ensemble",
      "En haut de la Boutique, tu vois combien de joueurs soutiennent le serveur ce mois-ci. Dès qu'un bon tiers du mois est payé, une barre montre où on en est.",
      "Et pour les premiers : la **cape Pionnier**, une édition vraiment limitée. Elle va aux **100 premiers joueurs** qui soutiennent SparnaCraft, quelle que soit l'offre, avec leur numéro. Une fois les 100 places prises, elle ne reviendra jamais, ni en vente ni en coffre.",
      "[cosmetiques: pionnier | Édition limitée]",
      "- le titre **Sparnacraftien** et son badge animé\n- la **Cape**, la **Couronne** et le **Sac du Club** au logo de SparnaCraft, trois mythiques réservées aux membres\n- **−20 %** sur tous les cosmétiques en jetons\n- une taxe du market à **1,5 %** au lieu de 5 %\n- **500 Étoiles**, des coffres et **10 tours de loterie** chaque mois\n- +4 emplacements de coffre et des coffres qui s'ouvrent deux fois plus vite",
      "[cosmetiques: cape-club, couronne-club, sac-club | Les pièces du Club, portées tant que tu es membre]",
      "[bouton: #boutique | Rejoindre le Club]",
      "## Des grades avec plus d'avantages",
      "Les trois grades d'un an gagnent eux aussi des remises : de **−5 % à −15 %** sur les cosmétiques, une taxe du market de **4 % à 2,5 %**, et des tours de loterie chaque mois. Un tableau sur la page compare toutes les offres.",
      "## Quatre bundles exclusifs",
      "Un chapeau, une cape et un objet de dos qui vont ensemble, **dès 1,49 €**, avec des **Étoiles et des coffres en bonus**. Ils ne sortent ni des coffres ni de la loterie, et ne s'achètent pas en jetons : on ne les trouve que dans la boutique. Les quatre ensemble : 5,49 €.",
      "[cosmetiques: tricorne-nuages, casque-forgeron, chapeau-veilleur, diademe-givre | Corsaire des nuages, Forge de braise, Lanterne des brumes, Givre éternel]",
      "Chaque euro sert à payer le serveur (50 à 100 € par mois) : **personne ne se paie**. Merci à tous ceux qui nous aident !",
    ].join("\n\n"),
  },
  {
    id: "soutenir",
    date: Date.UTC(2026, 10, 30, 0, 15),
    categorie: "annonce",
    couverture: ["c:mecene", "c:legende", "c:or"],
    titre: "Soutiens SparnaCraft : grades, packs et Étoiles",
    resume: "Une page pour aider à garder le serveur en ligne, sans aucun avantage en jeu : des grades d'un an, des packs de cosmétiques et une monnaie rien que pour le style.",
    texte: [
      "## Pourquoi soutenir ?",
      "Faire tourner SparnaCraft coûte entre **50 et 100 € par mois**. La nouvelle page **Soutenir** permet de nous aider à le garder en ligne. Chaque euro va au serveur : **personne ne se paie**.",
      "Et rien ne donne d'avantage en jeu : pas d'objets, pas de jetons. Seulement du style.",
      "[bouton: #boutique | Voir les offres]",
      "## Trois grades, pour un an",
      "- **Éclaireur** (12,99 €) : un badge, 300 Étoiles, un coffre rare chaque mois\n- **Aéronaute** (19,99 €), le préféré : les capes exclusives Mécène et Étoile royale, 2 cosmétiques au choix, 2 coffres chaque mois, 1 200 Étoiles et des coffres qui s'ouvrent deux fois plus vite\n- **Commandant** (29,99 €) : tout ça, la cape Souverain et les Ailes d'or, 3 cosmétiques au choix et un coffre mythique tous les 3 mois",
      "[cosmetiques: mecene, fondateur, legende, or | Les pièces exclusives des grades]",
      "## Des packs et des Étoiles",
      "Des **packs de 3 cosmétiques** dès 1,49 €, et les **Étoiles** : une monnaie à part, rien que pour les cosmétiques et les styles. Elle ne se change jamais en jetons : l'économie du jeu reste la même pour tout le monde.",
    ].join("\n\n"),
  },
  {
    id: "economie-cosmetiques",
    date: Date.UTC(2026, 10, 30, 0, 5),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["coffre-mythique", "c:neon", "coffre-legendaire"],
    titre: "Une vraie économie : 8 cosmétiques offerts, des prix qui bougent",
    resume: "Les raretés et les prix ont été revus pour qu'une collection se construise sur des mois. Chaque compte reçoit 8 pièces, et le prix de chaque cosmétique suit la demande.",
    texte: [
      "## 8 cosmétiques offerts, le reste se mérite",
      "Chaque nouveau compte reçoit **8 cosmétiques** : 2 capes, 2 chapeaux, 2 masques et 2 sacs à dos. Tout le reste se gagne (coffres, loterie, succès, saisons) ou s'achète en jetons. Le but : qu'une belle collection se construise sur des mois, pas en une semaine.",
      "[cosmetiques: neon, audio, sac-livreur, masque-chat | Quelques pièces offertes]",
      "## La rareté suit le travail",
      "Les raretés ont été revues une à une selon le détail de chaque pièce : les plus simples sont communes, les plus travaillées (beaucoup de volumes, de couleurs, des pièces qui bougent) deviennent légendaires ou mythiques.\n- commun : autour de **40 jetons**\n- rare : autour de **100**\n- épique : autour de **250**\n- légendaire : autour de **600**\n- mythique : autour de **1 500**",
      "## Des prix qui bougent",
      "Le prix de chaque cosmétique vit avec la demande : chaque achat le fait monter, une pièce que personne n'achète finit soldée, et tous varient un peu chaque jour. Dans le vestiaire, une petite flèche ▲ ▼ te dit s'il a monté ou baissé depuis hier. Guette le bon moment !",
      "[bouton: #cosmetiques | Voir les prix du jour]",
      "## Une loterie plus précieuse",
      "Le tour gratuit de chaque jour donne toujours un coffre la plupart du temps, mais les légendaires (1,5 %) et les mythiques (0,25 %) y sont plus rares. Quand elle donne des jetons, c'est 8 au lieu de 5. Et rassure-toi : tu gardes tous les cosmétiques que tu portais.",
    ].join("\n\n"),
  },
  {
    id: "market",
    date: Date.UTC(2026, 10, 29, 23, 55),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["v:diamant", "lingot-laiton", "mecanisme-precision"],
    titre: "Le market ouvre : vends et achète tes objets contre des jetons",
    resume: "Une place de marché sur le site, avec la courbe de prix de chaque objet. Le lien avec le jeu arrive avec le mod Horizon.",
    texte: [
      "## Achète et vends tes objets",
      "Dans **Communauté → Market**, les objets du jeu se vendent contre des jetons : diamants, émeraudes, netherite, lingots, et les pièces de Create (laiton, engrenages, mécanismes de précision…).\n- **Vendre** : choisis un objet de ton dépôt, la quantité et ton prix par objet\n- **Acheter** : prends tout ou partie d'une offre, de la moins chère à la plus chère\n- le vendeur reçoit le prix moins **5 % de taxe** : ces jetons sortent de l'économie, ce qui protège le cours du jeton",
      "[bouton: #market | Ouvrir le market]",
      "## Le prix de chaque objet",
      "Chaque objet a sa fiche : son dernier prix, son prix moyen sur 24 heures, combien il s'en est vendu, et la **courbe de son prix** dans le temps, une vente après l'autre.",
      "## Et en jeu ?",
      "Tes objets passent par ton **dépôt du market**. Le mod SparnaCraft pour Horizon permettra de les y envoyer depuis ton inventaire et de récupérer tes achats en jeu : il arrive dès que les outils de mods d'Horizon sont de nouveau disponibles.",
    ].join("\n\n"),
  },
  {
    id: "bien-demarrer-regards",
    date: Date.UTC(2026, 10, 29, 23, 45),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:regard-anneaux", "engrenage", "c:regard-ecarlate"],
    titre: "Une page pour bien démarrer, et des regards qui tombent pile sur tes yeux",
    resume: "Le wiki a une vraie page de départ, le guide du launcher est plus net, et les masques d'yeux se règlent maintenant en écartement pour coller à ton skin.",
    texte: [
      "## Bien démarrer, en trois étapes",
      "Nouveau sur SparnaCraft ? La page **Bien démarrer** du wiki explique tout : créer ton compte (sur le site ou dans le launcher, pas besoin de compte Microsoft), installer le launcher, lancer une partie. Puis ce que fait le site : le vestiaire, les jetons et les coffres, la loterie, les votes, les succès, les saisons et les trocs.",
      "[bouton: #wiki?p=demarrer | Lire Bien démarrer]",
      "## Tes cosmétiques, même sans mod",
      "Bon à savoir : ta cape, ton chapeau et ton masque sont posés sur ton skin, donc **tout le monde les voit, même sans aucun mod**. Avec le client SparnaCraft ou Horizon, ils passent en vraie 3D.",
      "[cosmetiques: regard-ecarlate, regard-anneaux, regard-pale | Les regards, à régler sur tes yeux]",
      "## Des regards réglables",
      "Les masques d'yeux (les quatre regards et les marques de l'ermite) se règlent maintenant **en écartement**, en plus de la hauteur : écarte ou resserre les yeux d'un pixel pour qu'ils tombent pile sur ceux de ton skin. C'est enregistré sur le site, dans le launcher et en jeu.",
      "[bouton: #cosmetiques | Ouvrir le vestiaire]",
      "## Un guide du launcher plus net",
      "Les captures et les cartes d'options du guide remplissent maintenant toujours leurs rangées, sans élément perdu tout seul en bas.",
    ].join("\n\n"),
  },
  {
    id: "economie-loterie-perf",
    date: Date.UTC(2026, 10, 29, 23, 30),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:couronne-globe", "c:embleme-sparnacraft", "c:dirigeable-poche"],
    titre: "Le cours du jeton, des bonus à la loterie et un mode perf encore plus rapide",
    resume: "Une page Économie pour suivre la valeur du jeton, des gains qui ne sont pas des cosmétiques à la loterie et en fin de saison, un mode performance poussé au maximum, et des recettes du wiki remises d'aplomb.",
    texte: [
      "## La page Économie",
      "Dans **Communauté → Économie**, suis la santé de l'économie du serveur, mise à jour toutes les heures :\n- le **cours du jeton** : son pouvoir d'achat, base 100 au départ. Quand il y a plus de jetons par joueur, chacun vaut un peu moins, comme l'inflation\n- les **jetons en circulation**, et combien de joueurs ont tant de jetons\n- la variation sur 24 heures, 7 jours et 30 jours, et une courbe à survoler pour voir chaque relevé\nTout est anonyme : seulement des totaux, jamais le solde de quelqu'un.",
      "[bouton: #economie | Voir le cours du jeton]",
      "## Des bonus à la loterie",
      "La roulette de la Boutique peut maintenant tomber sur autre chose qu'un coffre :\n- 🗝️ **2 tours de loterie** en plus (3 %)\n- ⚡ **l'ouverture express** : tes coffres se déverrouillent deux fois plus vite pendant 24 heures (1,5 %)\n- 📦 **un emplacement de coffre en plus**, pour toujours (0,3 %)",
      "## Des saisons qui rapportent plus",
      "Le podium de chaque saison peut maintenant gagner bien plus qu'un cosmétique : des jetons, des coffres, des tours de loterie, des emplacements de coffres ou l'ouverture express. L'équipe prépare les récompenses des saisons à l'avance : regarde le bandeau de la saison dans le **Top** pour voir ce qui t'attend.",
      "[bouton: #top?type=saison | Voir la saison en cours]",
      "## Un mode performance poussé au maximum",
      "Le bouton éclair du launcher va encore plus loin : distance de rendu à 8 chunks, tous les réglages au plus rapide (plus de secousses d'écran, de vignette ni de reflets, feuilles et glace pleines, ni nuages ni météo), et dans Horizon toutes les options d'élimination de ce qui ne se voit pas. Sur les PC portables à deux cartes graphiques, le jeu passe sur la plus puissante.",
      "## Les recettes du wiki réparées",
      "Les grilles de craft du wiki se déformaient : les cases vides étiraient la grille. C'est corrigé, et les recettes de la meule et de l'éjecteur suivent de nouveau Create 6.",
      "[bouton: #wiki?p=objets | Ouvrir le wiki]",
    ].join("\n\n"),
  },
  {
    id: "coffres-3d-jeton-ingenieurs",
    date: Date.UTC(2026, 10, 29, 23),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:embleme-sparnacraft", "c:couronne-globe", "c:dirigeable-poche"],
    titre: "De vrais coffres en 3D, un nouveau jeton et 10 cosmétiques d'ingénieur",
    resume: "Cinq coffres refaits de zéro, avec une ouverture de plus en plus folle selon la rareté, un curseur plus discret, un jeton bleu frappé du globe, et dix cosmétiques aux couleurs de SparnaCraft.",
    texte: [
      "## Cinq vrais coffres",
      "Les coffres ont été refaits de zéro, chacun avec sa matière et ses ornements :\n- le **coffre de chêne** (commun) : planches claires, cerclages de fer, couvercle bombé\n- le **coffre de l'aéronaute** (rare) : noyer, acier bleu riveté, poignées et serrure à gemme\n- le **coffre arcanique** (épique) : bois d'améthyste, coins renforcés, runes qui brillent et petits cristaux qui flottent\n- le **coffre royal** (légendaire) : plaqué d'or, pieds griffus, couronne et grosse gemme\n- le **coffre de la forge céleste** (mythique) : un caisson de Create bleu nuit et laiton, ses engrenages qui tournent sur les côtés, son cœur de lumière et ses cristaux en orbite",
      "## Plus il est rare, plus c'est fou",
      "Un coffre commun tombe, tremble et s'ouvre. Plus il est rare, plus son ouverture prend de l'ampleur : une onde de choc et une colonne de lumière, puis il s'élève en tremblant pendant que des rayons tournent derrière lui. Le légendaire fait un tour sur lui-même dans les airs avant un éclair blanc et une pluie de pièces. Le mythique en fait deux, ses engrenages s'emballent, puis trois ondes et trois gerbes de lumière éclatent l'une après l'autre.",
      "## Un curseur plus discret, un jeton tout neuf",
      "Le gros curseur en pixels laisse sa place à une petite flèche bleue, plus fine. Le jeton change aussi : une pièce d'acier bleu au bord en engrenage, frappée du globe de SparnaCraft, comme le logo.",
      "## Dix cosmétiques d'ingénieur",
      "Dans la catégorie Create, aux couleurs du serveur :\n- **chapeaux** : la couronne du globe, la casquette du capitaine de dirigeable, le haut-de-forme du diplomate\n- **masques** : les lunettes d'aéronaute, le masque à gaz du mécanicien, la visière de la brume\n- **dans le dos** : le dirigeable de poche, le bras mécanique de l'ingénieur, l'emblème de SparnaCraft (mythique) et la sacoche du cartographe",
      "[cosmetiques: couronne-globe, dirigeable-poche, embleme-sparnacraft | L'engrenage et le globe de SparnaCraft, à porter]",
      "[cosmetiques: casquette-capitaine, lunettes-aeronaute, bras-mecanique | Les ingénieurs du ciel]",
      "[bouton: #cosmetiques | Ouvrir le vestiaire]",
    ].join("\n\n"),
  },
  {
    id: "crane-brule-foret-refaite",
    date: Date.UTC(2026, 10, 29, 21),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:crane-brule", "c:bonnet-heros", "c:ocarina"],
    titre: "Le crâne brûlé, et l'équipement de la forêt refait de zéro",
    resume: "Un nouveau masque, le crâne brûlé, et trois cosmétiques repris pixel par pixel : le long bonnet du héros, le bouclier de bois et l'ocarina.",
    texte: [
      "## Le crâne brûlé",
      "Un crâne passé par les flammes, qui couvre toute la tête : l'os jauni, noirci en grandes plaques sur le dessus et un côté, fendu de braises qui couvent encore. Au fond des orbites, une lueur orange.",
      "[cosmetiques: crane-brule | Le crâne brûlé, de face et de profil]",
      "## Le bonnet du héros, comme il doit tomber",
      "Le bonnet était trop plat. Il est maintenant en feutre vert, gonflé sur le crâne, part vers l'arrière et retombe en pointe dans le dos ; la frange dorée balaie le front sans cacher les yeux, et les mèches encadrent le visage. Le reflet sombre suit le même modèle, en noir et argent.",
      "## Le bouclier de bois et l'ocarina",
      "Le bouclier est taillé dans de vieilles planches : chacune a sa hauteur, les bords sont usés et ébréchés, le bois est fendillé. L'ocarina devient un vrai ocarina de céramique bleue, bombé comme un œuf, avec ses trous et son bec cerclé d'or. Il se porte couché en travers du dos. Et la feuille du bouclier est maintenant d’un rouge vif cerclé de noir : elle se voit enfin de loin.",
      "[cosmetiques: bonnet-heros, bouclier-foret, ocarina | Repris de zéro]",
      "[bouton: #cosmetiques | Ouvrir le vestiaire]",
    ].join("\n\n"),
  },
  {
    id: "foret-ocarina-site-fluide",
    date: Date.UTC(2026, 10, 29, 18),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:bouclier-foret", "c:ocarina", "c:epee-foret"],
    titre: "Le bouclier et l'épée de la forêt, un ocarina, et un site bien plus fluide",
    resume: "Quatre nouveautés pour les aventuriers (bouclier de bois, petite épée, ocarina, bonnet du héros en reflet sombre), plus aucun objet de dos dans la tête, et un site qui s'affiche tout de suite.",
    texte: [
      "## L'équipement du jeune aventurier",
      "- le **bouclier de bois de la forêt** : des planches clouées, un cercle de fer et une feuille peinte au milieu\n- la **petite épée de la forêt** : une courte lame à la garde dorée, à la ceinture ou dans le dos\n- l'**ocarina** : une petite flûte bleue ronde comme un œuf, couchée en travers du dos\n- le **bonnet du héros** gagne un style **Reflet sombre** : laine noire et cheveux argent, comme sorti du miroir",
      "[cosmetiques: bouclier-foret, epee-foret, ocarina | L’épée se porte à la ceinture ou dans le dos]",
      "## Plus rien dans la tête, pour de bon",
      "Après les dix objets de dos de la dernière fois, on a vérifié tous les autres : 33 passaient encore dans la tête (le marteau du dieu du tonnerre, la hotte du père Noël, les éventails, la guitare…). Ils sont tous redescendus juste sous le cou, et ce sera désormais automatique pour chaque nouvel objet.",
      "## Un site qui s'affiche tout de suite",
      "Chaque page arrivait avec un flou qui faisait ramer le navigateur plusieurs secondes, et le bandeau de l'accueil chargeait les 600 cartes du catalogue d'un coup. Les pages apparaissent maintenant d'un coup, et le bandeau montre une sélection de 24 cosmétiques qui change chaque jour. La page Télécharger retrouve le logo de base.",
      "Et si tu as monté ou descendu un masque à la hauteur de tes yeux, ta tête de profil (en haut à droite) le montre enfin à la bonne hauteur.",
      "[bouton: #cosmetiques | Ouvrir le vestiaire]",
    ].join("\n\n"),
  },
  {
    id: "objets-dos-sous-la-tete",
    date: Date.UTC(2026, 10, 29, 12),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:sac-livreur", "c:masque-lunatique", "c:carapace"],
    titre: "Les objets de dos ne traversent plus la tête, et le sac du livreur en trois couleurs",
    resume: "Dix objets de dos redescendus sous la tête, un vrai relief pour le masque du lunatique, une carapace d'un seul tenant et un sac du livreur vert, orange ou bleu, avec son petit lapin.",
    texte: [
      "Encore une liste de retouches de votre part, et encore une fois on a tout repris.",
      "## Plus rien dans la tête",
      "Certains objets de dos montaient si haut qu'ils passaient à travers la tête. Ils sont tous redescendus :\n- l'arc du chasseur est droit, et s'arrête sous la nuque\n- le carquois et la pioche de diamant sont plus petits\n- la planche de surf descend jusqu'aux mollets au lieu de dépasser au-dessus\n- le sac de randonnée perd son rabat du haut, et les baguettes du sac à baguettes sont plus courtes\n- le paravoile replié, la petite lune de poche et le cerf-volant descendent d'un cran (la queue du cerf-volant pend maintenant jusqu'aux pieds)\n- le drapeau de l'équipage n'a plus de mât : il ne reste que le tissu, épinglé dans le dos",
      "[cosmetiques: arc-chasseur, planche-surf, drapeau-pirate | Tout reste sous la tête, même vu de profil]",
      "## Le sac du livreur, en trois couleurs",
      "Le sac isotherme se choisit maintenant en vert, en orange ou en bleu, et il a sa mascotte : un petit lapin blanc, pressé de livrer ta pizza.",
      "## Du relief et des écailles",
      "Le masque du lunatique est bombé, avec les yeux enfoncés et des arcades orange en relief. La carapace de tortue est d'un seul tenant : les écailles se suivent du dos jusqu'au sommet du dôme.",
      "[cosmetiques: sac-livreur, masque-lunatique, carapace]",
      "La capuche des masques, elle, s'en va : elle ne rendait pas bien en 3D. Si tu la portais, ton masque reprend simplement son style d'origine.",
      "[bouton: #cosmetiques | Ouvrir le vestiaire]",
    ].join("\n\n"),
  },
  {
    id: "cosmetiques-retouches-capuche",
    date: Date.UTC(2026, 10, 25, 12),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:masque-cerf", "c:supporter-bleu", "c:helice-chasseur"],
    titre: "Les masques à la hauteur de tes yeux, 24 pays pour le supporter et plus de 30 cosmétiques retouchés",
    resume: "Les masques à la hauteur de tes yeux, le maquillage du supporter en 24 pays, les trois masques à spirale réunis en un, et des dizaines de retouches : les yeux qui restent visibles, les branches des lunettes, les moustaches à la bonne hauteur, de vraies mèches…",
    texte: [
      "Vous nous avez envoyé une longue liste de choses qui clochaient sur les cosmétiques : on a tout repris, un par un, en vérifiant chaque modèle sous tous les angles.",
      "## Tes lunettes à la hauteur de tes yeux",
      "Tous les skins n'ont pas les yeux au même endroit : sur la fiche d'un masque qui est à toi (lunettes, moustache, maquillage…), deux flèches le montent ou le descendent de deux pixels au plus. C'est enregistré sur ton compte : sur le site, dans le launcher et en jeu.",
      "## Le supporter, aux couleurs de 24 pays",
      "Le maquillage du supporter n'est plus seulement bleu, blanc, rouge : choisis ton drapeau parmi 24 pays (Italie, Belgique, Brésil, Japon, Maroc, Sénégal, Canada…), peint sur les deux joues.",
      "## Trois masques en un",
      "Le masque à la spirale orange, le masque de guerre aux ondes et le masque fêlé ne font plus qu'un : ce sont désormais les trois formes du même masque. Si tu avais l'un des deux autres, tu as maintenant le masque à la spirale, avec la forme que tu portais.",
      "## Les retouches",
      "- les masques du bas du visage (bandana du quartier, menpo, bandages, cache-visage, masque de ninja) descendent d'un cran : les yeux restent visibles, même vus d'en haut\n- les lunettes ont leurs deux branches (soleil, aviateurs néon, matrice, cavale, jeune sorcier) ; les lunettes cœur ont deux vrais cœurs entiers\n- les moustaches et la barbe tressée sont au niveau de la bouche ; le nez rouge est bien centré\n- les moustaches de renard deviennent des moustaches de chat qui dépassent des joues\n- le masque du cerf couvre toute la tête, avec ses yeux, ses oreilles et ses bois ; les oreilles de l'ours sont posées sur la tête ; le masque du soudeur descend sous le menton\n- le masque d'or du pharaon gagne du relief ; le masque du révolutionnaire est collé au visage ; le maquillage du magicien est sur les joues\n- la fedora de l'archéologue est refaite, le bonnet vert a sa laine et sa frange, la casquette du chasseur d'œufs a enfin son hélice, la coupe ananas son bandeau frontal\n- de vraies mèches sur trois coiffures, et le chapeau de paille bien enfoncé sur la tête, avec une version à porter dans le dos",
      "[cosmetiques: paille-dos, moustaches-renard, lunettes-coeur | Nouveau : le chapeau de paille dans le dos, et les moustaches de chat]",
      "## Dans le vestiaire",
      "L'interrupteur « par-dessus l'armure » est maintenant une petite pastille à côté des animations, dans le même style, et les raretés ont leurs icônes : un galet, une gemme, une gemme qui brille, une couronne et une flamme.",
      "[bouton: #cosmetiques | Ouvrir le vestiaire]",
    ].join("\n\n"),
  },
  {
    id: "masque-heros-araignee-refait",
    date: Date.UTC(2026, 10, 25, 9),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:heros-araignee", "c:cheveux-sage-crapauds", "c:homme-fer"],
    titre: "Le masque du héros araignée et la crinière du sage, redessinés pixel par pixel",
    resume: "De grands yeux en amande et une vraie toile qui fait le tour de la tête pour le héros araignée ; une crinière blanche taillée pour la 3D, avec du volume et des mèches nettes, pour le sage aux crapauds.",
    texte: [
      "Le masque du héros araignée était l'un des plus portés, mais il méritait mieux. Il a été repris de zéro, vérifié sous tous les angles en 3D.",
      "[cosmetiques: heros-araignee | Le nouveau masque : de grands yeux en amande et une toile qui fait le tour de la tête]",
      "## Des yeux qui ont du caractère",
      "Les yeux sont plus grands, en amande : larges vers les tempes, où le blanc déborde sur le côté de la tête, et pointus vers le nez. Chaque œil est une lentille posée en relief, cerclée de noir, avec un pont rouge entre les deux.",
      "## Une vraie toile, qui suit la tête",
      "La toile n'est plus dessinée face par face : ses fils partent du nez, passent sur le crâne et les tempes et se rejoignent à la nuque, avec deux anneaux qui en font le tour. Un fil qui quitte le visage continue sur le dessus, sans cassure. Le rouge fonce doucement vers la nuque et le cou, comme sous une lumière venue d'en haut.",
      "## L'araignée sur la nuque",
      "Au centre de la toile, derrière la tête, l'araignée est dessinée dans un rond dégagé, pour qu'on la voie de loin. Sur le style Symbiote, elle est blanche.",
      "## Sept styles, partout",
      "Classique, Symbiote, Fils de la nuit, Futur, Araignée de fer, Spectre et Détective profitent tous du nouveau dessin. En jeu avec Horizon, le masque tient en 15 boîtes en pleine résolution ; sans mod, son dessin sur le skin garde les yeux, la toile et l'araignée.",
      "## La crinière du sage aux crapauds, taillée pour la 3D",
      "[cosmetiques: cheveux-sage-crapauds | La grande crinière blanche et le bandeau à cornes]",
      "En jeu, un cosmétique a droit à 21 boîtes : la crinière, faite de centaines de petits cubes, s'y écrasait en blocs creux et en mèches qui flottaient. Elle est maintenant construite en grands volumes : un dessus bombé en trois étages, deux longues mèches qui encadrent le visage, et une crinière en quatre couches qui lui donnent du volume de profil. Elle finit en grandes dents en bas du dos, avec une crête de pointes au-dessus de la tête.",
      "Le détail est passé dans les couleurs : des mèches de largeurs inégales, un trait plus sombre entre elles, des reflets en haut et l'ombre qui gagne vers le bas. Elle s'affiche maintenant en pleine résolution, dans ses sept teintes, et la nuque garde ses mèches sur le skin sans mod. Au passage, la montgolfière, qui s'affichait en gros pixels de 2, passe elle aussi en pleine résolution.",
      "[bouton: #cosmetiques | Essayer dans le vestiaire]",
    ].join("\n\n"),
  },
  {
    id: "fonds-ecran-logo-3d-curseur",
    date: Date.UTC(2026, 10, 24, 20),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:masque-spirale", "c:heros-araignee", "c:chat-sur-tete"],
    titre: "Fonds d'écran pour deux écrans, le logo en 3D, un curseur en pixels et la chasse aux secrets",
    resume: "Une seule scène sur deux écrans (portrait à gauche, paysage à droite), en nuit de brume ou en ciel clair, les logos pour vos profils, le logo à faire tourner en vraie 3D et une flèche en pixels sur tout le site.",
    texte: [
      "Le site s'habille encore un peu plus aux couleurs du serveur, et vous pouvez emporter SparnaCraft sur votre bureau.",
      "## Une scène sur deux écrans",
      "Deux thèmes, comme dans le launcher : la nuit de brume (étoiles, aurore, montagnes en pixels) et le ciel clair. C'est une seule scène, coupée pour un écran portrait (1080 × 1920) à gauche et un écran paysage (1920 × 1080) à droite, un peu plus haut : le vrai logo et le titre sur l'écran paysage, une grande lune sur le portrait, et l'aurore, l'horizon et la brume qui passent de l'un à l'autre, et sous l'écran paysage le portrait descend jusqu'à un lac qui reflète la forêt. Mets chaque image sur son écran, ou le panorama (3000 × 2030) avec « Étendre » dans les réglages de fond d'écran de Windows.",
      "[image: /images/visuels/panorama-brume-3000x2030.png | La nuit de brume sur les deux écrans : le portrait à gauche, le paysage à droite]",
      "[image: /images/visuels/panorama-clair-3000x2030.png | Le ciel clair, la même scène en plein jour]",
      "## Les logos pour vos profils",
      "Le logo sur la nuit ou sur le ciel, en 1024 × 1024 : il reste lisible même rogné en rond pour une photo de profil. Et des bannières aux mêmes couleurs, pour Discord (960 × 540), YouTube (2560 × 1440, le logo dans la zone visible partout) et X (1500 × 500).",
      "[image: /images/visuels/logo-brume-1024.png | Le logo, thème brume]",
      "## Le logo, en vrai 3D",
      "Sur la page Télécharger, le logo est devenu un vrai modèle 3D, fidèle au dessin : l'engrenage est une pièce épaisse avec sa tranche bleu clair, son anneau sombre et ses rivets, et le globe est une vraie sphère avec les mêmes continents. Glisse-le pour le faire tourner (il garde son élan), double-clique pour un tour complet.",
      "[bouton: #telecharger | Faire tourner le logo]",
      "## Un curseur en pixels",
      "La souris devient une flèche en pixels, blanche, qui passe au bleu avec une petite étincelle sur tout ce qui se clique.",
      "## La chasse aux secrets, en grand",
      "Le site cache 7 secrets (des easter eggs). Ils ont maintenant leur propre onglet dans Succès : un œuf par secret, avec son indice et sa récompense, qui devient doré et fêlé quand tu le trouves, une jauge, et la récompense finale pour les avoir tous. Le menu de ton compte affiche où tu en es. Et quand tu trouves un secret, ta page Succès et tes succès se mettent à jour tout de suite, sans rafraîchir.",
      "[bouton: #succes?onglet=secrets | Ouvrir la chasse aux secrets]",
      "## Et dans le vestiaire",
      "- les menus Genre, Rareté et Trier se referment dès que tu choisis\n- le bouton « Les miens » disparaît (l'ordre « Les miens d'abord » fait déjà le travail)\n- les personnages 3D de l'explication « Sur l'armure » sont refaits, à l'échelle d'un vrai skin\n- plus d'élytres dans les aperçus 3D, sur le site comme dans le launcher : ta cape reste visible, même en vol\n- le logo en haut à gauche ne fait plus ramer la page",
    ].join("\n\n"),
  },
  {
    id: "vestiaire-tuto-launcher",
    date: Date.UTC(2026, 10, 24, 12),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:heros-araignee", "c:masque-escouade-renard", "c:homme-fer"],
    titre: "Un vestiaire plus simple, un guide du launcher refait et un site sans émojis",
    resume: "Un clic pour porter ou enlever, des filtres clairs, l'interrupteur « Sur l'armure » expliqué en 3D, la recherche par vrais noms, et le launcher expliqué de A à Z dans le wiki.",
    texte: [
      "Vous avez été nombreux à trouver le vestiaire un peu chargé. On l'a refait, sur le site comme dans le launcher, et on en a profité pour écrire le guide complet du launcher.",
      "## Un clic pour porter, un clic pour enlever",
      "Fini les boutons « Porter » et « Retirer » : clique sur un cosmétique que tu as, tu le portes tout de suite ; clique encore dessus, il est enlevé. Un cosmétique que tu n'as pas s'essaie seulement sur ton personnage, avec sa fiche qui dit comment l'avoir.",
      "## Des filtres clairs",
      "Une seule ligne au-dessus de la grille : la recherche, un menu Genre avec ses icônes (Mangas & animés, Séries, Films, Super-héros, Jeux vidéo, Cultures & histoire…), un menu Rareté et l'ordre ; chaque menu se referme dès que tu choisis. Dans le launcher, le bouton Genre ouvre une grille d'icônes.",
      "## Cherche par le vrai nom",
      "Nos cosmétiques en hommage n'utilisent jamais le nom des personnages (les droits d'auteur), mais la recherche les connaît : tape « spiderman », « goku », « tobi », « dark vador » ou « naruto » et tu tombes dessus. Si ta recherche trouve quelque chose dans un autre onglet, le site t'y emmène.",
      "[cosmetiques: heros-araignee, super-guerrier, masque-spirale, seigneur-sombre | « spiderman », « goku », « tobi », « dark vador »]",
      "## « Sur l'armure », expliqué en 3D",
      "L'option qui fait passer tes cosmétiques par-dessus le casque et le plastron est devenue un simple interrupteur sous ton personnage, à la place du bouton Élytres (elles s'ouvrent déjà toutes seules en vol et avec des ailes). Le bouton ? à côté ouvre une explication avec deux personnages en 3D : à gauche le casque coupe le chapeau, à droite tout passe au-dessus.",
      "[bouton: #cosmetiques?aide=armure | Voir l'explication en 3D]",
      "## Le launcher, de A à Z",
      "Le guide du launcher du wiki est entièrement refait : chaque écran et chaque option, avec 30 vraies captures, un sommaire clair, et une maquette 3D faite à partir du vrai launcher, que tu peux éclater couche par couche. Dans chaque chapitre, la partie de la fenêtre dont on parle ressort de la maquette.",
      "[image: /images/launcher/tuto-perf.jpg | Le mode performance, l'un des onze chapitres]",
      "[bouton: #wiki?p=launcher | Ouvrir le guide du launcher]",
      "## Des icônes partout",
      "Plus d'émojis sur le site : toutes les icônes sont maintenant dessinées au trait, dans le style du site, avec son dégradé bleu-violet.",
      "## Et des bugs en moins",
      "- les longues pages (vestiaire, articles) apparaissent maintenant toujours, même sur un petit écran\n- la barre du haut ne déborde plus sur les écrans moyens (autour de 1024 px)\n- les menus de tri ne font plus défiler la page de côté",
    ].join("\n\n"),
  },
  {
    id: "univers-ninja-titres-performances",
    date: Date.UTC(2026, 10, 23, 22),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:masque-spirale", "c:neuf-queues", "c:cheveux-ninja-blond"],
    titre: "L'univers des ninjas, des titres pour ton profil et encore plus de FPS",
    resume: "30 cosmétiques ninjas (masques, coiffures, armes, manteaux), des héros refaits en vrais volumes, des titres de succès, un menu de tri, et un mode performance poussé à fond.",
    texte: [
      "Grosse mise à jour ! Une trentaine de cosmétiques en hommage au plus célèbre manga de ninjas, des cosmétiques ratés entièrement refaits, une vraie utilité pour tes succès, un menu pour trier tes cosmétiques, et un launcher qui gagne encore des images par seconde. On fait le tour.",
      "## 🍥 L'univers des ninjas : 30 nouveaux cosmétiques",
      "[cosmetiques: masque-spirale, masque-guerre-ondes, masque-fele, lunettes-gamin | Le même homme masqué, quatre vrais modèles]",
      "Pas de simples recolorations : chaque variante est un modèle différent. Le masque à la spirale orange et son unique trou pour l'œil, le masque blanc de la grande guerre et ses ondes gravées, sa version brisée qui laisse voir ton visage, et les grosses lunettes orange du gamin qu'il était.",
      "[cosmetiques: masque-escouade, masque-escouade-oiseau, masque-escouade-renard, cagoule-copieur, bandages-brume | L'escouade de l'ombre et les visages cachés]",
      "Le chat, l'oiseau au long bec et le renard au museau effilé de l'escouade de l'ombre ; le cache-visage du ninja copieur et les bandages du démon de la brume.",
      "[cosmetiques: regard-ecarlate, regard-kaleidoscope, regard-anneaux, regard-pale, marques-ermite, moustaches-renard | Les regards des clans]",
      "## 💇 Les coiffures et les chapeaux",
      "[cosmetiques: cheveux-ninja-blond, cheveux-copieur, coupe-vengeur, cheveux-roses, coupe-ananas | Les coupes de l'équipe]",
      "Chaque coiffure recouvre entièrement les cheveux de ton skin : plus rien ne dépasse dessous. Les mèches blondes et le bandeau, les cheveux argentés couchés par le vent et le bandeau penché sur l'œil, la coupe du vengeur, les cheveux roses, la queue en ananas…",
      "[cosmetiques: cheveux-sage-crapauds, couettes-princesse, chapeau-chef-village, chapeau-paille-clochettes, bandeau-ninja, bandeau-deserteur | Les maîtres, les chefs et les déserteurs]",
      "## 🦊 Dans le dos et sur les épaules",
      "[cosmetiques: neuf-queues, spheres-verite, epee-requin, eventail-guerre | Les légendes]",
      "Les neuf queues du renard qui jaillissent du bas du dos et les six sphères de la vérité qui flottent derrière tes épaules sont mythiques : elles tombent de la loterie. L'épée-requin emmaillotée et l'éventail de guerre du clan sont légendaires.",
      "[cosmetiques: shuriken-geant, faux-trois-lames, kunais-croises, gourde-sable | L'arsenal]",
      "[cosmetiques: manteau-nuages-rouges, manteau-chef-village | Deux manteaux]",
      "## 🛠️ Des cosmétiques refaits en vrais volumes",
      "[cosmetiques: homme-fer, heros-araignee, super-guerrier | Refaits de zéro]",
      "Le masque de l'homme de fer est maintenant un vrai casque, rouge tout autour, avec sa plaque d'or en relief et ses yeux qui brillent. Le héros araignée a une vraie cagoule tissée de toiles et des yeux en relief. Les cheveux du super guerrier couvrent toute la tête, dans ses sept transformations. Fini la tête du skin qui passait au travers !",
      "## 🛡️ Par-dessus l'armure, en un clic",
      "Le choix « par-dessus l'armure » a maintenant sa vraie carte, dans le launcher comme sur le site : un interrupteur, et deux petites vignettes qui montrent la différence. Sous le casque, tes cosmétiques gardent leur taille ; par-dessus, ils grandissent pour couvrir le casque et le plastron (en jeu avec Horizon).",
      "## 🔎 Un menu pour trier tes cosmétiques",
      "Plus de 300 cosmétiques, ça se range ! Sur le site et dans le launcher, un menu te laisse filtrer par genre (Mangas & animés, Séries, Films, Super-héros, Jeux vidéo, Cultures & histoire, Fantastique…), par rareté, et ne garder que les tiens. Sur le site, tu peux aussi chercher par nom et trier par rareté, par prix ou par ordre alphabétique.",
      "[bouton: #cosmetiques | Essayer le menu de tri]",
      "## 🎖️ Des titres pour ton profil",
      "Tes succès servent enfin à quelque chose : chaque succès obtenu devient un titre que tu peux porter. Il s'affiche sous ton pseudo dans les classements, dans la recherche de joueurs, sur ton profil et dans le menu du site. Plus le palier est rare, plus il brille : les titres légendaires ont un reflet doré qui passe en boucle.",
      "[medailles: | Bronze, Argent, Or, Platine, Légendaire : la couleur de ton titre]",
      "Pour le choisir : page Succès, bouton 🎖️ sur un succès obtenu.",
      "[bouton: #succes | Choisir mon titre]",
      "## ⚡ Le launcher, encore plus rapide",
      "L'option « Graphismes au plus bas » du mode performance va beaucoup plus loin, quel que soit le chargeur (Vanilla, Fabric, Forge, NeoForge ou Horizon) :\n- distance de rendu à 5 chunks\n- avec Horizon : le préréglage « Full Performance », la mise à l'échelle « Ultra Performance », et plus de brouillard, de météo, de LOD ni d'anticrénelage\n- les LOD de Distant Horizons et de Voxy coupés, le brouillard de Sodium Extra retiré, s'ils sont installés\n- le flou des menus désactivé",
      "Et pour tout le monde, une seule fois (tu peux tout changer ensuite dans le jeu) :\n- les déplacements en ZQSD, le sprint sur A et « jeter » sur W, pour les claviers français\n- la luminosité au maximum, pour bien voir dans les grottes\n- des réglages qui coûtent des images par seconde sans différence visible (mélange des biomes, distance de simulation)",
      "Bon jeu, et que la volonté du feu soit avec toi !",
    ].join("\n\n"),
  },
  {
    id: "saison-4-brume-merveilles",
    date: Date.UTC(2026, 10, 23, 20),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["c:meduse-lumineuse", "c:ailes-flammes-bleues", "c:chat-sur-tete"],
    titre: "Saison 4 « Brume & merveilles » : 50 nouveaux cosmétiques",
    resume: "Une méduse qui luit, un chat qui dort sur ta tête, des ailes de flammes bleues, un masque de dragon doré… 50 cosmétiques inédits, tous en 3D.",
    texte: [
      "La Boutique s'agrandit d'un coup : 50 cosmétiques tout neufs arrivent avec la saison 4, « Brume & merveilles ». Des créations originales, toutes en vraie 3D, dans le site, dans le launcher et en jeu. Voici la visite guidée.",
      "## 🎩 18 nouveaux chapeaux",
      "[cosmetiques: meduse-lumineuse, chat-sur-tete, anneau-planete, nuage-orage | Les stars de la saison]",
      "Une méduse rose et violette qui luit doucement, ses filaments ondulant dans ton dos. Un chat roux roulé en boule qui dort sur ta tête, la queue enroulée autour de lui. Une petite planète à anneaux en orbite, avec sa lune. Et ton propre nuage d'orage, avec son éclair qui crépite.",
      "[cosmetiques: theiere, pile-crepes, nid-oiseau, couronne-bougies, chapeau-sapin | Gourmands, douillets et festifs]",
      "[cosmetiques: bonnet-pompon-lune, oreilles-lapin, oreilles-renard, bonnet-grenouille, bonnet-lutin | Tout doux]",
      "[cosmetiques: casque-chantier, fez, couronne-cristaux, antennes-abeille | Et encore…]",
      "Les antennes d'abeille sont gratuites, pour tout le monde. La couronne de cristaux d'améthyste, elle, est légendaire.",
      "## 🎭 11 nouveaux masques",
      "[cosmetiques: masque-dragon-dore, masque-cerf, masque-hibou, visiere-neon | Pour les grandes entrées]",
      "Le dragon doré des fêtes du Nouvel An, le grand cerf des forêts brumeuses et ses bois immenses, le hibou aux yeux orange, et une visière néon tout droit sortie du futur.",
      "[cosmetiques: lunettes-ski, lunettes-coeur, masque-chat, masque-ours, barbe-viking | Pour tous les jours]",
      "[cosmetiques: nez-clown, lunettes-3d | Gratuits]",
      "## 🪽 12 nouveaux objets de dos",
      "[cosmetiques: ailes-flammes-bleues, ailes-vitrail, ailes-papillon-lune, ailes-nuage | Des ailes pour tous les goûts]",
      "La pièce maîtresse de la saison : les ailes de flammes bleues, mythiques, faites de feu froid. Et aussi des ailes de vitrail qui s'allument à la lumière, celles du papillon-lune, et des ailes de nuage dorées par le couchant.",
      "[cosmetiques: horloge-dos, arc-en-ciel-dos, telescope-dos, lanterne-dos | Les originaux]",
      "[cosmetiques: ballons-dos, cerf-volant, coquille-escargot, sac-plante | Les plus drôles]",
      "## 🧥 9 nouvelles capes",
      "[cosmetiques: cape-monts-brumeux, cape-vitrail, cape-foret-brume, cape-volcan | Les paysages]",
      "La cape des Monts brumeux reprend le paysage du site : les montagnes de SparnaCraft sous la lune, noyées dans la brume bleue. Légendaire, évidemment.",
      "[cosmetiques: cape-pasteque, cape-ruche, cape-champignons, cape-tigre, cape-coeur-pixel | Les motifs]",
      "## 🛒 Comment les obtenir",
      "- La plupart s'achètent avec des jetons dans la Boutique : 25 pour un rare, 60 pour un épique, 150 pour un légendaire, 400 pour le mythique\n- Ils peuvent aussi tomber des coffres de la loterie, de leur rareté\n- Les antennes d'abeille, le nez rouge et les lunettes 3D sont gratuits\n- Ils se troquent avec tes amis, et chacun a aussi ses styles de couleur",
      "Vote chaque jour pour gagner des jetons, et passe dans la Boutique pour les essayer sur ton personnage en 3D avant de te décider.",
      "[bouton: #boutique | Voir les nouveautés dans la Boutique]",
    ].join("\n\n"),
  },
  {
    id: "nouveautes-coffres-secrets",
    date: Date.UTC(2026, 10, 23, 18),
    categorie: "mise-a-jour",
    epingle: true,
    couverture: ["coffre-mythique", "oeuf-mecanique", "coffre-legendaire"],
    titre: "Coffres en 3D, secrets cachés, vitrine de succès : la grosse mise à jour",
    resume: "Des coffres qui s'ouvrent pour de vrai, 7 secrets cachés sur le site, des médailles toutes neuves, un vrai établi dans le wiki et le guide complet du launcher.",
    texte: [
      "Ça bouge sur SparnaCraft ! Le site vient de recevoir une énorme mise à jour : des coffres en 3D, des secrets à trouver, des succès à exposer sur ton profil, un wiki plus beau que jamais et un guide complet du launcher. Fais le tour avec nous.",
      "## 🎁 Les coffres, en vrai 3D",
      "[coffres]",
      "Fini les petits dessins : chaque coffre a maintenant son propre modèle en 3D. Le coffre commun en chêne cerclé de fer, le rare en acier bleu, l'épique en améthyste avec ses runes qui brillent, le légendaire tout en or avec sa gemme, et le mythique en obsidienne, entouré de cristaux qui tournent autour de lui. Passe la souris dessus : le couvercle s'entrouvre et la lumière s'échappe.",
      "Et l'ouverture devient un vrai moment : le coffre tombe, tremble de plus en plus fort (plus il est rare, plus il se fait désirer), puis le couvercle saute dans une colonne de lumière et ton cosmétique sort du coffre. Dans la Boutique, une galerie explique chaque coffre : ce qu'il contient, le temps qu'il met à s'ouvrir et comment l'obtenir.",
      "[bouton: #boutique | Voir les coffres dans la Boutique]",
      "## 🥚 7 secrets cachés sur le site",
      "[3d: oeuf-mecanique | Tiens… un œuf mécanique ? Il n'existe pas dans Create.]",
      "Le site cache désormais 7 secrets. On ne te dit pas où (ce serait trop facile), mais voici quelques pistes :",
      "- les anciens joueurs connaissent un code de dix touches…\n- lève les yeux : parfois, quelque chose file dans le ciel\n- la lune a l'air si proche, et si tu insistais ?\n- le wiki cache un objet qui n'existe pas dans Create\n- les engrenages du logo adorent tourner",
      "Les secrets rapportent 3 coffres (épique, légendaire et mythique), 8 succès secrets, des jetons, et 4 cosmétiques qu'on ne peut obtenir nulle part ailleurs ni échanger :",
      "[cosmetiques: lunettes-8bit, petite-lune, cape-etoile-filante, helice-chasseur | Les 4 cosmétiques secrets]",
      "Tous les indices sont dans ton onglet Succès, catégorie « Secrets du site ». Pas de compte ? Le secret t'attend, il sera ajouté dès que tu te connectes.",
      "## 🏅 Nouvelles médailles, et ta vitrine",
      "[medailles]",
      "Les succès ont de nouvelles médailles : un engrenage serti d'une nuit de lune et de brume, dans le style du site. Le métal montre le palier (bronze, argent, or, platine, légendaire) avec ses étoiles, sa gemme ou sa couronne.",
      "Nouveau : épingle tes 3 plus beaux succès avec le bouton 📌. Ils s'affichent en grand sur ton profil public, quand un joueur clique sur toi. De quoi montrer qui est le vrai chasseur d'œufs du serveur.",
      "[bouton: #succes | Voir mes succès]",
      "## 🏆 Saisons, et un top Parrainages",
      "[cosmetiques: aureole-champion, ailes-vice-champion, cape-podium | Les récompenses du podium de chaque mois]",
      "Chaque mois, le classement de la saison repart à zéro, et le top 3 gagne une pièce exclusive. Le Top a aussi un nouveau classement : les Parrainages, du mois et depuis toujours. Fais venir tes amis : vous gagnez tous les deux un coffre épique, et les meilleurs parrains débloquent leurs propres cosmétiques.",
      "[cosmetiques: cape-mentor, couronne-lierre | Les récompenses de parrainage]",
      "[bouton: #top?type=parrainages | Voir le top Parrainages]",
      "## 🛠️ Le wiki Create : un vrai établi",
      "[recette: lunettes | La recette des lunettes d'ingénieur, comme en jeu]",
      "Les recettes du wiki s'affichent maintenant dans un vrai établi, avec l'interface du jeu. Clique sur n'importe quel ingrédient, même le fer ou la ficelle, pour ouvrir sa fiche : tu vois ce qu'il sert à fabriquer, et un bouton Retour te ramène où tu étais.",
      "[3d-rangee: cle, lunettes, tube-electrons, mecanisme-precision, lingot-laiton | Les objets ont de nouvelles icônes en pixel art, comme en jeu]",
      "[bouton: #wiki?p=objets | Ouvrir le wiki Create]",
      "## 🚀 Le guide complet du launcher",
      "[image: /images/launcher/accueil.jpg | L'écran d'accueil du launcher SparnaCraft]",
      "La page Le launcher du wiki devient un vrai guide : chaque fonction expliquée avec de vraies captures, ton personnage en 3D, le mode performance pour tous les PC, les notifications Windows et les réponses aux questions les plus fréquentes.",
      "[bouton: #wiki?p=launcher | Lire le guide du launcher]",
      "On a hâte de voir qui trouvera tous les secrets en premier. Bonne chasse !",
    ].join("\n\n"),
  },
  {
    id: "bienvenue",
    date: Date.UTC(2026, 10, 20),
    categorie: "annonce",
    epingle: true,
    titre: "SparnaCraft arrive bientôt",
    resume: "Un serveur Minecraft moddé avec son propre launcher, pensé pour tous les PC. Voici ce qui t'attend.",
    texte:
      "SparnaCraft, c'est un serveur Minecraft survie moddé : machines Create, dirigeables Aeronautics, factions, économie entre joueurs.\n\n" +
      "Le launcher installe tout pour toi : Minecraft, Java et les mods. Il marche sur toutes les configurations, du petit PC portable à la grosse tour, avec un mode performance qui allège le jeu.\n\n" +
      "Crée ton compte dès maintenant, choisis ton skin et tes cosmétiques, et vote chaque jour pour gagner des jetons : tout sera prêt pour l'ouverture.",
  },
  {
    id: "wiki-create",
    date: Date.UTC(2026, 10, 22),
    categorie: "guide",
    titre: "Le wiki Create est en ligne",
    resume: "Tous les blocs de Create en 3D, avec leur craft et un vrai mode d'emploi.",
    texte:
      "Le wiki a une nouvelle rubrique, Objets du jeu : chaque bloc et objet de Create, en 3D, avec à quoi il sert, comment l'utiliser et sa recette.\n\n" +
      "Une barre de recherche retrouve un bloc par son nom français ou anglais. Les autres mods suivront.",
  },
];

module.exports = { creer, jourDe };
