// Site SparnaCraft : le support. Un petit nuage en pixels flotte en bas de l'écran ; un clic ouvre
// « Brume », l'assistante du serveur, dans une bulle en forme de nuage. Elle répond seule aux
// questions courantes (la base BASE ci-dessous, cherchée sans accents et avec un peu de tolérance aux
// fautes de frappe). Quand elle ne sait pas, ou que sa réponse ne suffit pas, on va plus loin :
// d'autres pistes, puis une demande écrite à l'équipe (support.js côté serveur), dont la réponse
// revient ici, dans « Mes demandes », et en notification dans le launcher.
// Chargé après app.js (api, el, $, moi, infosSite).
"use strict";
(() => {
  const CLE_VU = "brume.vu"; // la date de la dernière réponse de l'équipe déjà lue
  const CLE_ASTUCE = "brume.astuce"; // l'astuce « Une question ? » n'apparaît qu'une fois par session

  // ───────────────────────── Ce que Brume sait ─────────────────────────
  // mots : des mots ou des expressions (sans accents) ; sujet : la catégorie proposée si le joueur
  // écrit ensuite à l'équipe ; equipe : la réponse invite tout de suite à écrire à l'équipe.
  const BASE = [
    {
      id: "compte", titre: "Créer un compte", sujet: "compte",
      mots: ["creer compte", "creer un compte", "inscription", "inscrire", "nouveau compte", "compte", "enregistrer"],
      texte: () => "Il te faut juste un <b>compte SparnaCraft</b> : un pseudo et un mot de passe, ici sur le site ou dans le launcher. C'est le même compte partout, et ton pseudo est protégé : personne d'autre ne peut le prendre.",
      liens: [["S'inscrire", "#inscription"], ["Bien démarrer", "#wiki?p=demarrer"]],
      suite: ["microsoft", "telecharger", "rejoindre"],
    },
    {
      id: "microsoft", titre: "Faut-il acheter Minecraft ?", sujet: "compte",
      mots: ["acheter minecraft", "compte microsoft", "microsoft", "premium", "crack", "gratuit", "payer minecraft", "mojang"],
      texte: () => "Non : <b>pas besoin de compte Microsoft</b>, ni d'acheter Minecraft. Un compte SparnaCraft suffit pour jouer sur le serveur. Si tu as un compte Microsoft, tu peux quand même l'ajouter dans le launcher pour tes autres serveurs.",
      liens: [["Créer mon compte", "#inscription"]],
      suite: ["compte", "telecharger"],
    },
    {
      id: "telecharger", titre: "Installer le launcher", sujet: "launcher",
      mots: ["telecharger", "installer", "installation", "launcher", "download", "lanceur", "exe", "windows"],
      texte: () => "Télécharge le <b>launcher SparnaCraft</b> sur la page Télécharger. Il installe tout seul Minecraft, Java et tous les mods du serveur : rien à faire à la main. Il est fait pour Windows.",
      liens: [["Télécharger", "#telecharger"], ["Guide du launcher", "#wiki?p=launcher"]],
      suite: ["rejoindre", "lag", "crash"],
    },
    {
      id: "rejoindre", titre: "Rejoindre le serveur", sujet: "launcher",
      mots: ["rejoindre", "rejoindre serveur", "ip", "adresse", "adresse serveur", "multijoueur", "connecter serveur", "se connecter au serveur", "jouer en ligne", "en ligne"],
      texte: () =>
        "Dans le launcher, choisis <b>SparnaCraft · Multijoueur</b>, connecte-toi avec ton compte, puis clique sur <b>JOUER</b> : le jeu se lance avec tous les mods, prêt pour le serveur." +
        (infosSite && infosSite.adresse ? ` L'adresse du serveur, si on te la demande : <b>${echapper(infosSite.adresse)}</b>.` : ""),
      liens: [["Télécharger le launcher", "#telecharger"]],
      suite: ["telecharger", "horizon", "crash"],
    },
    {
      id: "solo", titre: "Jouer en solo", sujet: "launcher",
      mots: ["solo", "hors ligne", "offline", "sans connexion", "monde solo", "lan"],
      texte: () => "Sur l'écran d'accueil du launcher, choisis <b>Solo · Hors ligne</b> : juste un pseudo, et tu joues dans tes propres mondes avec les mods du serveur. Idéal pour découvrir ou tester. Tu peux changer de mode à tout moment depuis la tuile de ton compte, en bas de la fenêtre.",
      liens: [["Guide du launcher", "#wiki?p=launcher"]],
      suite: ["rejoindre", "horizon"],
    },
    {
      id: "horizon", titre: "Horizon", sujet: "launcher",
      mots: ["horizon", "rust", "build", "builds", "version rapide"],
      texte: () => "<b>Horizon</b> est une réécriture de Minecraft en Rust : mêmes mondes, plus d'images par seconde et des chargements plus rapides. Choisis-le dans la liste des versions du launcher. En ligne sur SparnaCraft, le launcher te propose directement le build du serveur, avec le market, la borne SparnaBank et le Marchand.",
      liens: [["Guide du launcher", "#wiki?p=launcher"]],
      suite: ["lag", "marchand", "market"],
    },
    {
      id: "lag", titre: "Le jeu rame", sujet: "launcher",
      mots: ["lag", "lague", "fps", "lent", "rame", "ramer", "saccade", "performance", "petit pc", "freeze", "fige", "optimiser"],
      texte: () => "Sur un petit PC, active le <b>mode performance</b> : l'éclair en haut du launcher. Il règle les graphismes pour le maximum d'images par seconde et peut fermer les applications inutiles pendant que tu joues. Tu peux aussi essayer <b>Horizon</b>, bien plus rapide.",
      liens: [["Guide du launcher", "#wiki?p=launcher"]],
      suite: ["horizon", "crash"],
    },
    {
      id: "crash", titre: "Le jeu ne se lance pas", sujet: "launcher", equipe: true,
      mots: ["crash", "crashe", "plante", "ne se lance pas", "ne demarre pas", "erreur", "bug", "marche pas", "fonctionne pas", "bloque", "ecran noir", "ferme tout seul"],
      texte: () => "Commence par fermer complètement le launcher et le relancer : il vérifie et répare ses fichiers au démarrage, et se met à jour tout seul. Si le jeu plante toujours, écris à l'équipe en recopiant le <b>message d'erreur</b> affiché : c'est ce qui nous aide le plus.",
      liens: [["Guide du launcher", "#wiki?p=launcher"]],
      suite: ["lag", "telecharger"],
    },
    {
      id: "motdepasse", titre: "Mot de passe oublié", sujet: "compte", equipe: true,
      mots: ["mot de passe oublie", "oublie mot de passe", "mot de passe", "mdp", "password", "oublie", "perdu mon compte", "plus acces", "recuperer compte"],
      texte: () => "Si ton compte est lié à <b>Google, Discord ou Microsoft</b>, connecte-toi avec lui, puis choisis un nouveau mot de passe dans Paramètres. Sinon, écris à l'équipe : elle vérifiera que le compte est bien à toi avant de le débloquer.",
      liens: [["Se connecter", "#connexion"], ["Paramètres", "#parametres"]],
      suite: ["connexion", "compte"],
    },
    {
      id: "connexion", titre: "Connexion avec Google, Discord ou Microsoft", sujet: "compte",
      mots: ["google", "connexion discord", "se connecter avec", "lier compte", "lier", "connexion", "connecter", "login", "identifier"],
      texte: () => "Sur la page de connexion, tu peux entrer avec <b>Google, Discord ou Microsoft</b> : ton compte est créé tout seul si tu n'en as pas. Pour lier un de ces comptes à ton compte SparnaCraft, va dans Paramètres.",
      liens: [["Se connecter", "#connexion"], ["Paramètres", "#parametres"]],
      suite: ["motdepasse", "changermdp"],
    },
    {
      id: "changermdp", titre: "Changer de mot de passe", sujet: "compte",
      mots: ["changer mot de passe", "nouveau mot de passe", "modifier mot de passe", "securite", "deconnecter partout"],
      texte: () => "Va dans <b>Paramètres</b> sur le site (menu de ton compte) : tu peux y changer ton mot de passe et te déconnecter de tous tes appareils.",
      liens: [["Paramètres", "#parametres"]],
      suite: ["motdepasse"],
    },
    {
      id: "pseudo", titre: "Changer de pseudo", sujet: "compte", equipe: true,
      mots: ["changer pseudo", "changer de pseudo", "renommer", "nouveau pseudo", "modifier pseudo"],
      texte: () => "Ton pseudo protège ton compte, il ne se change pas tout seul. Écris à l'équipe avec le pseudo que tu voudrais : elle regardera s'il est libre.",
      liens: [],
      suite: ["compte"],
    },
    {
      id: "supprimer", titre: "Supprimer mon compte", sujet: "compte", equipe: true,
      mots: ["supprimer compte", "supprimer mon compte", "effacer", "rgpd", "mes donnees", "donnees personnelles"],
      texte: () => "Les mentions légales expliquent quelles données sont gardées. Pour supprimer ton compte ou récupérer tes données, écris à l'équipe depuis ton compte : elle s'en occupe.",
      liens: [["Mentions légales", "#legal"]],
      suite: [],
    },
    {
      id: "skin", titre: "Mon skin", sujet: "compte",
      mots: ["skin", "skins", "apparence", "peau", "personnage", "skin apparait pas"],
      texte: () => "Change ton skin sur la page <b>Mon skin</b> (ou dans le launcher), puis clique sur « Appliquer le skin ». Il apparaît en jeu à ta prochaine partie lancée depuis le launcher.",
      liens: [["Mon skin", "#skin"]],
      suite: ["cosmetiques"],
    },
    {
      id: "cosmetiques", titre: "Les cosmétiques", sujet: "jetons",
      mots: ["cosmetique", "cosmetiques", "cape", "capes", "chapeau", "masque", "ailes", "vestiaire", "porter", "rarete", "mythique", "legendaire"],
      texte: () => "Tu reçois <b>8 cosmétiques offerts</b> à l'inscription : capes, chapeaux, masques, objets de dos. Les autres se gagnent dans les coffres ou s'achètent en jetons dans le vestiaire. Leur prix bouge selon la demande, et plus une pièce est rare, plus elle est détaillée.",
      liens: [["Le vestiaire", "#cosmetiques"], ["L'économie", "#wiki?p=economie"]],
      suite: ["jetons", "coffres", "troc"],
    },
    {
      id: "jetons", titre: "Gagner des jetons", sujet: "jetons",
      mots: ["jeton", "jetons", "gagner", "gagner jetons", "argent", "monnaie", "points", "riche", "economie"],
      texte: () => "Le <b>jeton</b> est la monnaie de SparnaCraft. Tu en gagnes en <b>votant</b> pour le serveur, avec la <b>loterie</b> (un tour gratuit par jour) et les <b>coffres</b>, grâce aux <b>succès</b> et aux saisons, et en vendant tes objets sur le <b>market</b>.",
      liens: [["Voter", "#voter"], ["L'économie", "#wiki?p=economie"]],
      suite: ["voter", "coffres", "market"],
    },
    {
      id: "voter", titre: "Voter", sujet: "jetons",
      mots: ["voter", "vote", "votes", "palier", "paliers", "recompense vote"],
      texte: () => "Sur la page <b>Voter</b>, chaque vote rapporte des jetons, et les paliers du mois donnent en plus des tours de loterie (ils repartent de zéro le 1er du mois). Si tu n'es pas en jeu, ta récompense t'attend : connecte-toi au serveur puis clique sur « Récupérer mes récompenses en jeu ».",
      liens: [["Voter", "#voter"]],
      suite: ["jetons", "coffres"],
    },
    {
      id: "coffres", titre: "Coffres et loterie", sujet: "jetons",
      mots: ["coffre", "coffres", "loterie", "tirage", "tour", "cle", "cles", "ouvrir coffre", "express"],
      texte: () => "Tu as droit à <b>un tour de loterie gratuit par jour</b>, et à d'autres avec les paliers de vote. Les coffres gagnés s'ouvrent après un temps qui dépend de leur rareté, dans tes emplacements (4 au départ), et chaque coffre ouvert donne aussi un bonus de jetons.",
      liens: [["Mes coffres", "#coffres"]],
      suite: ["cosmetiques", "jetons"],
    },
    {
      id: "market", titre: "Le market", sujet: "market",
      mots: ["market", "marche", "vendre", "vente", "acheter objet", "hdv", "hotel des ventes", "enchere", "encheres", "annonce", "taxe"],
      texte: () => "Sur le <b>market</b>, les joueurs se vendent leurs objets du jeu contre des jetons, en <b>vente directe</b> ou aux <b>enchères</b>. En jeu, tape <b>/market</b> (ou parle au Marchand) ; sur le site, la page Market montre toutes les offres. Une petite taxe de 5 % sur chaque vente sort de l'économie ; elle baisse avec un grade ou le Club.",
      liens: [["Le market", "#market"], ["L'économie", "#wiki?p=economie"]],
      suite: ["marchand", "jetons", "atm"],
    },
    {
      id: "marchand", titre: "Le Marchand", sujet: "market",
      mots: ["marchand", "pnj", "npc", "villageois", "vendeur", "personnage market"],
      texte: () => "Le <b>Marchand</b>, c'est le voyageur à la capuche et au masque de lune, avec son bâton en croissant et son sac à dos. Fais un <b>clic droit</b> sur lui pour ouvrir le market. Il est dans le build Horizon du serveur et c'est l'équipe qui le pose.",
      liens: [["Le market", "#market"]],
      suite: ["market", "horizon"],
    },
    {
      id: "atm", titre: "L'ATM (distributeur)", sujet: "jetons",
      mots: ["atm", "distributeur", "borne", "sparnabank", "credit", "credits", "retirer", "retrait", "banque"],
      texte: () => "Le bouton <b>ATM</b> en haut du site ouvre ton porte-monnaie de crédits : prends ton bonus du jour, échange tes points de vote contre des crédits, puis retire-les en jeu. Si tu n'es pas connecté au serveur, le retrait t'attend à ta prochaine connexion. En jeu, la borne SparnaBank fait la même chose.",
      liens: [["L'ATM", "#distributeur"]],
      suite: ["jetons", "market"],
    },
    {
      id: "troc", titre: "Le troc", sujet: "jetons",
      mots: ["troc", "echanger", "echange", "trade", "donner cosmetique", "echanger cosmetique", "echanger des cosmetiques", "offrir"],
      texte: () => "Le <b>troc</b> (menu de ton compte → Troc) permet d'échanger des cosmétiques avec un autre joueur, avec des jetons pour équilibrer. Chaque cosmétique reçu coûte une petite taxe en jetons selon sa rareté, et une offre expire au bout de 7 jours.",
      liens: [["Le troc", "#troc"]],
      suite: ["cosmetiques", "jetons"],
    },
    {
      id: "succes", titre: "Les succès", sujet: "jetons",
      mots: ["succes", "achievement", "objectif", "objectifs", "badge", "titre", "quete", "quetes"],
      texte: () => "Les <b>succès</b> récompensent ce que tu fais : créer ton compte, jouer, voter, porter un cosmétique… Chacun donne une récompense, et tu peux épingler tes préférés sur ton profil.",
      liens: [["Mes succès", "#succes"]],
      suite: ["parrainage", "saisons"],
    },
    {
      id: "parrainage", titre: "Le parrainage", sujet: "jetons",
      mots: ["parrain", "parrainage", "filleul", "inviter", "inviter ami", "code parrain"],
      texte: () => "Invite un ami : il te choisit comme <b>parrain</b> à son inscription. Quand il a joué <b>2 heures</b>, vous êtes récompensés tous les deux, et des paliers t'attendent selon ton nombre de filleuls.",
      liens: [["Parrainage", "#succes?onglet=parrainage"]],
      suite: ["succes", "amis"],
    },
    {
      id: "saisons", titre: "Saisons et classements", sujet: "jetons",
      mots: ["saison", "saisons", "classement", "top", "podium", "meilleur", "rang"],
      texte: () => "Chaque mois est une <b>saison</b> : les meilleurs joueurs finissent sur le podium et reçoivent leur récompense au début du mois suivant. Tous les classements sont sur la page Top.",
      liens: [["Les classements", "#top"]],
      suite: ["succes", "jetons"],
    },
    {
      id: "amis", titre: "Ajouter des amis", sujet: "launcher",
      mots: ["ami", "amis", "ajouter ami", "copain", "pote", "demande ami"],
      texte: () => "Dans le launcher, ouvre l'onglet <b>Amis</b> et ajoute un joueur avec son pseudo : il reçoit une demande, et tu verras ensuite quand il est en ligne ou en jeu.",
      liens: [["Les joueurs", "#joueurs"]],
      suite: ["parrainage"],
    },
    {
      id: "soutien", titre: "Soutenir le serveur", sujet: "paiement",
      mots: ["boutique", "grade", "grades", "club", "soutenir", "soutien", "don", "vip", "etoile", "etoiles", "pack", "acheter grade"],
      texte: () => "La page <b>Soutenir</b> propose des grades, des packs et des Étoiles, payés en euros. Ils aident à faire vivre le serveur et donnent des avantages, comme une taxe du market plus basse.",
      liens: [["Soutenir", "#boutique"]],
      suite: ["paiement"],
    },
    {
      id: "paiement", titre: "Un souci de paiement", sujet: "paiement", equipe: true,
      mots: ["paiement", "paye", "payer", "rembourse", "remboursement", "pas recu", "commande", "carte bancaire", "facture"],
      texte: () => "Une commande n'est pas arrivée, ou un paiement a eu un problème ? Écris à l'équipe en indiquant <b>la date, le montant et ce que tu as acheté</b> (jamais tes coordonnées bancaires) : elle vérifiera et réglera ça.",
      liens: [["Soutenir", "#boutique"]],
      suite: ["soutien"],
    },
    {
      id: "reglement", titre: "Le règlement", sujet: "signalement",
      mots: ["regle", "regles", "reglement", "interdit", "autorise", "droit"],
      texte: () => "En bref : respecte les autres joueurs, pas de triche (client modifié, x-ray, duplication, exploitation de bugs), pas de publicité pour d'autres serveurs, un compte par personne, et ne partage jamais ton mot de passe.",
      liens: [["Le règlement", "#reglement"]],
      suite: ["signaler", "sanction"],
    },
    {
      id: "signaler", titre: "Signaler un joueur", sujet: "signalement", equipe: true,
      mots: ["signaler", "signalement", "tricheur", "triche", "cheat", "hack", "insulte", "harcelement", "grief", "vol", "arnaque", "arnaque troc"],
      texte: () => "Merci de nous prévenir. Écris à l'équipe avec <b>le pseudo du joueur</b>, ce qui s'est passé et quand, et si possible une capture d'écran (sur Discord). Elle s'en occupe vite.",
      liens: [["Le règlement", "#reglement"]],
      suite: ["reglement"],
    },
    {
      id: "sanction", titre: "Contester une sanction", sujet: "signalement", equipe: true,
      mots: ["ban", "banni", "bannir", "sanction", "mute", "kick", "expulse", "contester"],
      texte: () => "Si tu penses qu'une sanction est une erreur, écris à l'équipe avec ton pseudo et ce qui s'est passé. Reste poli : chaque demande est relue.",
      liens: [["Le règlement", "#reglement"]],
      suite: ["reglement"],
    },
    {
      id: "mods", titre: "Les mods du serveur", sujet: "launcher",
      mots: ["mod", "mods", "create", "aeronautics", "faction", "factions", "dirigeable", "engrenage", "ponder"],
      texte: () => "Le serveur tourne avec <b>Create</b> (machines, engrenages, trains), <b>Aeronautics</b> (dirigeables) et des <b>factions</b>. Le launcher installe tout. Le wiki présente chaque objet en 3D, avec ses recettes ; en jeu, survole un bloc et appuie sur <b>W</b> pour la scène Ponder.",
      liens: [["Objets du jeu", "#wiki?p=objets"], ["Le wiki", "#wiki"]],
      suite: ["telecharger", "rejoindre"],
    },
    {
      id: "carte", titre: "La carte", sujet: "autre",
      mots: ["carte", "map", "dynmap", "bluemap", "monde"],
      texte: () => "La carte du monde est dans <b>Communauté → Carte</b>.",
      liens: [["La carte", "#carte"]],
      suite: [],
    },
    {
      id: "discord", titre: "Le Discord", sujet: "autre",
      mots: ["discord", "communaute", "serveur discord", "rejoindre discord"],
      texte: () => "La communauté se retrouve sur le <b>Discord</b> de SparnaCraft : annonces, entraide, événements.",
      liens: [["Rejoindre le Discord", () => (infosSite && infosSite.discord) || "#accueil"]],
      suite: [],
    },
  ];
  // quelqu'un veut une vraie personne : on va directement au formulaire
  const VERS_EQUIPE = ["humain", "personne reelle", "vraie personne", "staff", "admin", "moderateur", "modo", "equipe", "contacter", "contact", "support", "parler a quelqu", "ticket", "aide humaine"];
  const SALUTS = ["bonjour", "salut", "coucou", "hello", "yo", "bonsoir", "slt", "cc", "hey"];
  const MERCIS = ["merci", "thanks", "top", "parfait", "super", "genial", "cool", "ok merci"];
  const VIDES = new Set("le la les l de du des d un une et ou je j tu il elle on nous vous ils mon ma mes ton ta tes son sa ses comment quoi quel quelle quels est c ce cet cette que qu qui pour pas ne n a au aux en sur avec dans faire fait peux peut veux voudrais svp stp s il te plait me m moi y se sont etre avoir ai as faut".split(" "));

  // ───────────────────────── La recherche ─────────────────────────
  const sansAccents = (t) => String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, " ").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  /** Une racine grossière : « coffres », « coffre » et « coffret » se rapprochent. */
  const racine = (m) => (m.length > 4 ? m.replace(/(ements?|ations?|eurs?|euses?|ees?|es|er|ez|s|x|e)$/, "") : m);
  const mots = (t) => sansAccents(t).split(" ").filter((m) => m && !VIDES.has(m)).map(racine);
  /** Une faute de frappe : une lettre de trop, de moins ou changée. */
  function presque(a, b) {
    if (Math.abs(a.length - b.length) > 1 || a.length < 5 || b.length < 5) return false;
    let i = 0, j = 0, ecarts = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++ecarts > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
    return ecarts + (a.length - i) + (b.length - j) <= 1;
  }
  const contient = (phrase, liste) => liste.some((m) => (" " + phrase + " ").includes(" " + m + " "));
  // une expression (« ne se lance pas ») compte seulement entière : ses petits mots ne sont pas ôtés
  for (const e of BASE) e.cles = e.mots.map((m) => ({ phrase: sansAccents(m), racines: mots(m), multi: sansAccents(m).includes(" ") }));

  /** Les fiches qui répondent le mieux, avec leur score. */
  function chercher(question) {
    const phrase = sansAccents(question);
    const siens = mots(question);
    const resultats = BASE.map((e) => {
      let score = 0;
      for (const c of e.cles) {
        if (c.multi) {
          if ((" " + phrase + " ").includes(" " + c.phrase + " ")) score += 2 + c.phrase.split(" ").length;
          else if (c.racines.length > 1 && c.racines.every((r) => siens.includes(r))) score += 2 + c.racines.length;
        } else if (c.racines.length === 1) {
          const r = c.racines[0];
          if (siens.includes(r)) score += 3;
          else if (r.length >= 4 && siens.some((m) => m.length >= 4 && (m.startsWith(r) || r.startsWith(m)))) score += 2;
          else if (siens.some((m) => presque(m, r))) score += 2;
        }
      }
      return { e, score };
    });
    return resultats.filter((r) => r.score >= 3).sort((a, b) => b.score - a.score);
  }

  // ───────────────────────── L'interface ─────────────────────────
  const echapper = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const calme = () => document.documentElement.classList.contains("calme") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const salut = () => { const h = new Date().getHours(); return h >= 5 && h < 18 ? "Bonjour" : "Bonsoir"; };
  const connecte = () => typeof moi !== "undefined" && !!moi;

  /** Le petit nuage en pixels : 16 × 10, ombré en bas, avec deux yeux qui clignent et des joues. */
  function nuagePixels(classe) {
    const FORME = [
      "......XXXX......",
      "....XXXXXXXX....",
      "...XXXXXXXXXX.X.",
      ".XXXXXXXXXXXXXX.",
      "XXXXXXXXXXXXXXXX",
      "XXXXXXXXXXXXXXXX",
      "XXXXXXXXXXXXXXXX",
      "XXXXXXXXXXXXXXXX",
      ".XXXXXXXXXXXXXX.",
      "..XXXXX..XXXXX..",
    ];
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 16 10");
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add(classe);
    const carre = (x, y, couleur, cls) => {
      const r = document.createElementNS(ns, "rect");
      r.setAttribute("x", x);
      r.setAttribute("y", y);
      r.setAttribute("width", 1);
      r.setAttribute("height", 1);
      r.setAttribute("fill", couleur);
      if (cls) r.setAttribute("class", cls);
      svg.append(r);
    };
    FORME.forEach((ligne, y) =>
      [...ligne].forEach((c, x) => {
        if (c !== "X") return;
        // le dessus éclairé par la lune, le dessous dans l'ombre bleue
        const bord = y === 0 || FORME[y - 1][x] !== "X";
        carre(x, y, bord ? "#FFFFFF" : y >= 8 ? "#9DB4EC" : y >= 7 ? "#C4D3F7" : "#E6EDFF");
      })
    );
    for (const x of [5, 10]) for (const y of [4, 5]) carre(x, y, "#17264D", "brume-oeil");
    carre(3, 6, "#F6A6C1");
    carre(12, 6, "#F6A6C1");
    return svg;
  }

  const racineUi = el("div", "assistant-brume");
  const bulle = el("button", "brume-bulle");
  bulle.type = "button";
  bulle.setAttribute("aria-label", "Une question ? Demande à Brume, l'assistante de SparnaCraft");
  bulle.setAttribute("aria-expanded", "false");
  const pastille = el("span", "brume-pastille");
  pastille.hidden = true;
  bulle.append(nuagePixels("brume-pixels"), el("span", "brume-scintille s1"), el("span", "brume-scintille s2"), pastille);
  const astuce = el("p", "brume-astuce", "Une question ? Je suis là ☁");
  astuce.hidden = true;

  const nuage = el("section", "brume-nuage");
  nuage.hidden = true;
  nuage.setAttribute("role", "dialog");
  nuage.setAttribute("aria-label", "Brume, l'assistante de SparnaCraft");
  const bosses = el("div", "brume-bosses");
  bosses.setAttribute("aria-hidden", "true");
  for (let i = 1; i <= 4; i++) bosses.append(el("span", "b" + i));
  const tete = el("header", "brume-tete");
  const avatar = el("span", "brume-avatar");
  avatar.append(nuagePixels("brume-pixels"));
  const noms = el("div", "brume-noms");
  noms.append(el("b", null, "Brume"), el("span", null, "l'assistante de SparnaCraft"));
  const boutonDemandes = el("button", "brume-demandes", "Mes demandes");
  boutonDemandes.type = "button";
  const fermer = el("button", "brume-fermer", "×");
  fermer.type = "button";
  fermer.setAttribute("aria-label", "Fermer");
  tete.append(avatar, noms, boutonDemandes, fermer);
  const fil = el("div", "brume-fil");
  fil.setAttribute("aria-live", "polite");
  const saisie = el("form", "brume-saisie");
  const champ = el("input");
  champ.type = "text";
  champ.maxLength = 200;
  champ.placeholder = "Pose ta question…";
  champ.setAttribute("aria-label", "Ta question");
  const envoyer = el("button", null, "➜");
  envoyer.type = "submit";
  envoyer.setAttribute("aria-label", "Envoyer");
  saisie.append(champ, envoyer);
  const corps = el("div", "brume-corps");
  corps.append(tete, fil, saisie);
  nuage.append(bosses, corps);
  racineUi.append(nuage, astuce, bulle);
  document.body.append(racineUi);

  const etat = { questions: [], derniere: null, commence: false, vue: "fil", demandes: [] };

  // ───── les messages ─────
  function defiler() {
    fil.scrollTo({ top: fil.scrollHeight, behavior: calme() ? "auto" : "smooth" });
  }
  function ligneJoueur(texte) {
    const m = el("div", "brume-msg joueur");
    m.append(el("p", null, texte));
    fil.append(m);
    defiler();
  }
  /** Brume « réfléchit » un instant (trois points), puis répond. */
  function brumeDit(construire, delai = 650) {
    const attente = el("div", "brume-msg de-brume attente");
    attente.append(el("span"), el("span"), el("span"));
    attente.setAttribute("aria-label", "Brume écrit…");
    fil.append(attente);
    defiler();
    return new Promise((ok) =>
      setTimeout(() => {
        const m = el("div", "brume-msg de-brume");
        construire(m);
        attente.replaceWith(m);
        defiler();
        ok(m);
      }, calme() ? 0 : delai)
    );
  }
  const paragraphe = (html) => {
    const p = el("p");
    p.innerHTML = html; // textes écrits ici même (BASE) ; ce que tape le joueur passe par echapper
    return p;
  };
  function puces(liste) {
    const r = el("div", "brume-puces");
    for (const [texte, action] of liste) {
      if (typeof action === "string" || typeof action === "function") {
        const href = typeof action === "function" ? action() : action;
        const a = el("a", "brume-puce", texte);
        a.href = href;
        if (/^https?:/.test(href)) {
          a.target = "_blank";
          a.rel = "noopener";
          a.textContent += " ↗";
        }
        r.append(a);
      } else {
        const b = el("button", "brume-puce" + (action.fort ? " forte" : ""), texte);
        b.type = "button";
        b.addEventListener("click", () => action.faire(b));
        r.append(b);
      }
    }
    return r;
  }
  const versEquipe = (sujet, fort = true) => ["Écrire à l'équipe", { fort, faire: () => formulaire(sujet) }];

  function accueil() {
    etat.commence = true;
    brumeDit((m) => {
      m.append(
        paragraphe(`${salut()}${connecte() ? " <b>" + echapper(moi.name) + "</b>" : ""} ! Je suis <b>Brume</b>, l'assistante de SparnaCraft. Pose-moi ta question comme elle te vient, ou choisis un sujet :`),
        puces([
          ["Créer un compte", { faire: () => question("Comment créer un compte ?") }],
          ["Rejoindre le serveur", { faire: () => question("Comment rejoindre le serveur ?") }],
          ["Gagner des jetons", { faire: () => question("Comment gagner des jetons ?") }],
          ["Le market", { faire: () => question("Comment marche le market ?") }],
          ["Mot de passe oublié", { faire: () => question("J'ai oublié mon mot de passe") }],
          ["Parler à l'équipe", { faire: () => formulaire("autre") }],
        ])
      );
    }, 350);
  }

  /** Le joueur demande : Brume cherche, répond, ou propose d'aller plus loin. */
  function question(texte) {
    texte = texte.trim().slice(0, 200);
    if (!texte) return;
    ligneJoueur(texte);
    etat.questions.push(texte);
    const phrase = sansAccents(texte);
    const trouves = chercher(texte);
    if (contient(phrase, VERS_EQUIPE) && !(trouves[0] && trouves[0].score >= 6)) {
      brumeDit((m) => m.append(paragraphe("Bien sûr, je transmets à l'équipe. Dis-moi tout ici :")));
      setTimeout(() => formulaire(etat.derniere ? etat.derniere.sujet : "autre", true), calme() ? 0 : 700);
      return;
    }
    if (!trouves.length && contient(phrase, SALUTS)) {
      brumeDit((m) => m.append(paragraphe(salut() + " ! Que puis-je faire pour toi ? Pose ta question comme elle te vient.")));
      return;
    }
    if (!trouves.length && contient(phrase, MERCIS)) {
      brumeDit((m) => m.append(paragraphe("Avec plaisir ! Bon jeu sur SparnaCraft ✦")));
      return;
    }
    if (!trouves.length) return sansReponse();
    repondre(trouves[0].e, trouves.slice(1, 3).filter((r) => r.score >= trouves[0].score - 1).map((r) => r.e));
  }

  function repondre(e, proches = []) {
    etat.derniere = e;
    brumeDit((m) => {
      m.append(el("b", "brume-titre", e.titre), paragraphe(e.texte()));
      const liens = [...e.liens];
      if (e.equipe) liens.push(versEquipe(e.sujet));
      if (liens.length) m.append(puces(liens));
      if (proches.length) {
        m.append(el("p", "brume-aussi", "Tu voulais peut-être parler de :"), puces(proches.map((p) => [p.titre, { faire: () => { ligneJoueur(p.titre); repondre(p); } }])));
      }
      m.append(avis(e));
    });
  }

  /** « Ça t'aide ? » — non : on va plus loin. */
  function avis(e) {
    const r = el("div", "brume-avis");
    r.append(el("span", null, "Ça répond à ta question ?"));
    const oui = el("button", null, "Oui, merci");
    const non = el("button", null, "Non, aller plus loin");
    for (const b of [oui, non]) b.type = "button";
    oui.addEventListener("click", () => {
      r.replaceChildren(el("span", "brume-merci", "Super ! ✦"));
    });
    non.addEventListener("click", () => {
      r.replaceChildren(el("span", null, "D'accord, creusons."));
      plusLoin(e);
    });
    r.append(oui, non);
    return r;
  }

  /** Aller plus loin : les sujets voisins, le wiki, puis l'équipe. */
  function plusLoin(e) {
    const voisins = (e ? e.suite : []).map((id) => BASE.find((x) => x.id === id)).filter(Boolean);
    brumeDit((m) => {
      m.append(paragraphe(voisins.length ? "Peut-être que ta question touche à l'un de ces sujets :" : "Je n'ai pas d'autre piste sur ce sujet."));
      if (voisins.length) m.append(puces(voisins.map((v) => [v.titre, { faire: () => { ligneJoueur(v.titre); repondre(v); } }])));
      m.append(paragraphe("Toujours pas ? Écris à l'équipe : une vraie personne lira ta demande et te répondra."), puces([versEquipe(e ? e.sujet : "autre"), ["Le wiki", "#wiki"]]));
    });
  }

  function sansReponse() {
    etat.derniere = null;
    brumeDit((m) => {
      m.append(
        paragraphe("Hmm, je n'ai pas la réponse à ça… Essaie avec d'autres mots (par exemple « vendre un objet » ou « le jeu plante »), ou va plus loin :"),
        puces([
          ["Reformuler", { faire: () => champ.focus() }],
          ["Chercher dans le wiki", "#wiki"],
          versEquipe("autre"),
        ])
      );
    }, 800);
  }

  // ───── écrire à l'équipe ─────
  const SUJETS = [["compte", "Compte et connexion"], ["launcher", "Launcher et jeu"], ["jetons", "Jetons, coffres, cosmétiques"], ["market", "Market et marchand"], ["paiement", "Paiement et soutien"], ["signalement", "Signaler un joueur"], ["autre", "Autre chose"]];
  function formulaire(sujet = "autre", direct = false) {
    const derniere = etat.questions[etat.questions.length - 1] || "";
    const construire = (m) => {
      m.classList.add("large");
      const f = el("form", "brume-form");
      f.append(el("b", "brume-titre", "Écrire à l'équipe"));
      const choix = el("select");
      choix.setAttribute("aria-label", "Le sujet");
      for (const [v, n] of SUJETS) {
        const o = el("option", null, n);
        o.value = v;
        o.selected = v === sujet;
        choix.append(o);
      }
      const texte = el("textarea");
      texte.rows = 4;
      texte.maxLength = 2000;
      texte.placeholder = "Explique ce qui se passe : ce que tu faisais, le message d'erreur, ton pseudo en jeu…";
      texte.setAttribute("aria-label", "Ton message");
      if (derniere && !contient(sansAccents(derniere), VERS_EQUIPE)) texte.value = derniere;
      f.append(choix, texte);
      let contact = null;
      if (!connecte()) {
        contact = el("input");
        contact.type = "text";
        contact.maxLength = 120;
        contact.placeholder = "Ton pseudo Discord ou ton e-mail, pour te répondre";
        contact.setAttribute("aria-label", "Comment te répondre");
        f.append(contact, el("p", "brume-note", "Connecte-toi pour recevoir la réponse ici et dans le launcher."));
      }
      const msg = el("p", "brume-erreur");
      const bouton = el("button", "brume-puce forte", "Envoyer à l'équipe");
      bouton.type = "submit";
      f.append(msg, bouton);
      if (infosSite && infosSite.discord) {
        const d = el("p", "brume-note");
        d.append("Ou passe sur le ");
        const a = el("a", null, "Discord ↗");
        a.href = infosSite.discord;
        a.target = "_blank";
        a.rel = "noopener";
        d.append(a, ".");
        f.append(d);
      }
      f.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        msg.textContent = "";
        bouton.disabled = true;
        try {
          const r = await api("POST", "/api/support/demande", { sujet: choix.value, message: texte.value, contact: contact ? contact.value : "", questions: etat.questions });
          f.replaceChildren(el("b", "brume-titre", "C'est envoyé ✦"));
          f.append(
            paragraphe(
              `Ta demande n° <b>${echapper(r.id.slice(0, 6).toUpperCase())}</b> est arrivée chez l'équipe. ` +
                (connecte() ? "Sa réponse s'affichera ici, dans « Mes demandes », et en notification dans le launcher." : "Elle te répondra avec le contact que tu as laissé.")
            )
          );
          if (connecte()) f.append(puces([["Mes demandes", { faire: () => montrerDemandes() }]]));
        } catch (e) {
          msg.textContent = e.message;
          bouton.disabled = false;
        }
      });
      m.append(f);
      setTimeout(() => (texte.value ? texte : choix).focus(), 30);
    };
    if (direct) brumeDit(construire, 200);
    else {
      ligneJoueur("Je voudrais écrire à l'équipe");
      brumeDit(construire, 400);
    }
  }

  // ───── mes demandes ─────
  const dateCourte = (t) => new Date(t).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const NOMS_STATUT = { ouverte: "En attente", repondue: "Répondue", fermee: "Fermée" };
  async function chargerDemandes() {
    if (!connecte()) return [];
    try {
      etat.demandes = (await api("GET", "/api/support/mes-demandes")).demandes;
    } catch {
      etat.demandes = [];
    }
    return etat.demandes;
  }
  const derniereReponse = (d) => Math.max(0, ...d.fils.filter((m) => m.equipe).map((m) => m.quand));
  function majPastille() {
    const vu = Number(localStorage.getItem(CLE_VU) || 0);
    const n = etat.demandes.filter((d) => derniereReponse(d) > vu).length;
    pastille.hidden = !n;
    pastille.textContent = n;
    boutonDemandes.classList.toggle("nouveau", !!n);
  }
  async function montrerDemandes() {
    etat.vue = "demandes";
    boutonDemandes.textContent = "← Discussion";
    saisie.hidden = true;
    const vue = el("div", "brume-liste");
    vue.append(el("p", "brume-aussi", "Chargement…"));
    fil.replaceChildren(vue);
    const liste = await chargerDemandes();
    localStorage.setItem(CLE_VU, String(Math.max(Number(localStorage.getItem(CLE_VU) || 0), ...liste.map(derniereReponse))));
    majPastille();
    vue.replaceChildren();
    if (!liste.length) {
      vue.append(paragraphe("Tu n'as encore écrit aucune demande. Si je ne trouve pas la réponse à ta question, je te proposerai d'écrire à l'équipe."));
      return;
    }
    for (const d of liste) {
      const carte = el("details", "brume-demande statut-" + d.statut);
      carte.open = d === liste[0];
      const resume = el("summary");
      resume.append(el("b", null, d.nomSujet), el("span", "brume-statut", NOMS_STATUT[d.statut] || d.statut), el("small", null, dateCourte(d.quand)));
      carte.append(resume);
      for (const m of d.fils) {
        const b = el("div", "brume-fil-msg" + (m.equipe ? " equipe" : ""));
        b.append(el("small", null, `${m.qui} · ${dateCourte(m.quand)}`), el("p", null, m.texte));
        carte.append(b);
      }
      if (d.statut !== "fermee") {
        const f = el("form", "brume-form petit");
        const t = el("textarea");
        t.rows = 2;
        t.maxLength = 2000;
        t.placeholder = "Ajouter un message…";
        t.setAttribute("aria-label", "Ajouter un message");
        const err = el("p", "brume-erreur");
        const b = el("button", "brume-puce", "Envoyer");
        b.type = "submit";
        f.append(t, err, b);
        f.addEventListener("submit", async (ev) => {
          ev.preventDefault();
          b.disabled = true;
          try {
            await api("POST", "/api/support/ajouter", { id: d.id, message: t.value });
            montrerDemandes();
          } catch (e) {
            err.textContent = e.message;
            b.disabled = false;
          }
        });
        carte.append(f);
      }
      vue.append(carte);
    }
  }
  /** Retour à la discussion : on la reconstruit depuis les messages gardés à part. */
  let filGarde = null;
  boutonDemandes.addEventListener("click", () => {
    if (etat.vue === "demandes") {
      etat.vue = "fil";
      boutonDemandes.textContent = "Mes demandes";
      saisie.hidden = false;
      fil.replaceChildren(...(filGarde || []));
      if (!fil.children.length) accueil();
      defiler();
      champ.focus();
    } else {
      filGarde = [...fil.children];
      montrerDemandes();
    }
  });

  // ───── ouvrir, fermer ─────
  function ouvrir(versDemandes = false) {
    astuce.hidden = true;
    nuage.hidden = false;
    requestAnimationFrame(() => nuage.classList.add("ouvert"));
    bulle.setAttribute("aria-expanded", "true");
    racineUi.classList.add("actif");
    boutonDemandes.hidden = !connecte();
    if (versDemandes && connecte()) {
      if (etat.vue !== "demandes") {
        filGarde = [...fil.children];
        montrerDemandes();
      }
      return;
    }
    if (!etat.commence) accueil();
    setTimeout(() => champ.focus(), 50);
  }
  function refermer() {
    nuage.classList.remove("ouvert");
    bulle.setAttribute("aria-expanded", "false");
    racineUi.classList.remove("actif");
    setTimeout(() => { if (!nuage.classList.contains("ouvert")) nuage.hidden = true; }, calme() ? 0 : 260);
    bulle.focus();
  }
  bulle.addEventListener("click", () => (nuage.hidden ? ouvrir() : refermer()));
  fermer.addEventListener("click", refermer);
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !nuage.hidden) refermer();
  });
  saisie.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const t = champ.value;
    champ.value = "";
    question(t);
  });

  // un lien « #support » (la notification du launcher) ouvre les demandes
  function lienSupport() {
    if (!/^#support\b/.test(location.hash)) return;
    history.replaceState(null, "", location.pathname + "#accueil");
    ouvrir(true);
  }
  window.addEventListener("ouvrir-support", () => ouvrir(true));

  // la petite astuce, une fois par session, quelques secondes après l'arrivée
  setTimeout(() => {
    if (sessionStorage.getItem(CLE_ASTUCE) || !nuage.hidden) return;
    sessionStorage.setItem(CLE_ASTUCE, "1");
    astuce.hidden = false;
    setTimeout(() => (astuce.hidden = true), 7000);
  }, 4000);
  astuce.addEventListener("click", () => ouvrir());

  // au chargement : la session est connue après app.js, on regarde alors s'il y a des réponses
  async function demarrer() {
    lienSupport();
    if (connecte()) {
      await chargerDemandes();
      majPastille();
    }
  }
  window.addEventListener("load", () => setTimeout(demarrer, 800));
  // pour les essais : window.brume.chercher("ma question")
  window.brume = { chercher: (q) => chercher(q).map((r) => [r.e.id, r.score]), ouvrir, refermer };
})();
