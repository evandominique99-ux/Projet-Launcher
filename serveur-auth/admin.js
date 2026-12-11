// Le panneau d'administration du site (#panneau) : réservé aux comptes « admin » et « staff ».
// Chaque membre de l'équipe protège le panneau par un code personnel (en plus de sa connexion) :
// si quelqu'un entre sur son compte, il ne peut pas ouvrir le panneau sans ce code. Le code n'est
// jamais gardé en clair (seulement son empreinte scrypt), 5 erreurs en un quart d'heure le bloquent.
// Toutes les actions (jetons, coffres, cosmétiques, rôles) sont notées dans un journal.
//
//   admin : tout, et gère l'équipe (donne ou retire le rôle staff, réinitialise un code)
//   staff : voit tout, donne et retire jetons, coffres et cosmétiques
//
// Le premier admin se nomme avec la clé d'admin du serveur (POST /api/admin/role, en-tête
// X-Cle-Admin), depuis le PC du serveur : aucun compte ne peut se donner un rôle tout seul.
"use strict";

const crypto = require("crypto");

const ROLES = ["admin", "staff"];
const RARETES = ["commun", "rare", "epique", "legendaire", "mythique"];
const DUREE_SESSION_MS = 30 * 60 * 1000; // le panneau se referme après 30 min sans rien faire
const ESSAIS_MAX = 5;
const FENETRE_ESSAIS_MS = 15 * 60 * 1000;
const INSTANTANE_MS = 60 * 60 * 1000; // un point de l'historique de l'économie par heure

/** Comment réussir chaque succès, selon ce qu'il compte (la « cle » des succès de progression.js). */
const COMMENT = {
  compte: "Créer son compte, sur le site (S'inscrire) ou dans le launcher.",
  parties: "Lancer une partie depuis le launcher (bouton JOUER).",
  skin: "Mettre son propre skin : site → Mon skin, ou dans le launcher.",
  porte: "Porter n'importe quel cosmétique dans le vestiaire (site ou launcher).",
  votes: "Voter sur la page Voter (un vote par site de vote et par jour).",
  votesMois: "Voter 30 fois dans le même mois : un vote par jour et par site suffit.",
  amis: "Ajouter des amis : Communauté → Joueurs → Ajouter, ou depuis le launcher ; l'ami doit accepter.",
  loterie: "Boutique → Loterie : un tour gratuit par jour, plus les tours gagnés (clés de vote, bonus).",
  coffres: "Boutique → Coffres : déverrouiller un coffre, attendre (ou accélérer avec des jetons), puis l'ouvrir.",
  coffresMythiques: "Ouvrir un coffre mythique (loterie à 1 %, 5 filleuls, secrets, ou un cadeau de l'équipe).",
  heures: "Le temps passé en jeu sur le serveur, compté pendant les parties lancées depuis le launcher.",
  serie: "Lancer au moins une partie chaque jour, sans sauter de jour (le launcher prévient le soir si la série est en danger).",
  cosmetiques: "Gagner des cosmétiques : coffres, loterie, achats en jetons, succès, saisons, parrainage, trocs.",
  legendaires: "Obtenir un cosmétique légendaire : coffres légendaires, loterie, achat en jetons, troc.",
  mythiques: "Obtenir un cosmétique mythique : coffres mythiques, loterie, troc.",
  collection: "La valeur de collection monte avec la rareté des cosmétiques possédés (Top → Valeur de collection).",
  grosLot: "Gagner la Toile du créateur à la loterie : 0,2 % à chaque tour, tiré avant tout le reste.",
  trocs: "Réussir un échange de cosmétiques avec un autre joueur : Communauté → Joueurs → profil → Troc.",
  podiums: "Finir dans le top 3 du classement de saison du mois (Top → Points de saison).",
  champion: "Finir 1er du classement de saison du mois.",
  filleuls: "Un nouveau joueur indique ce compte comme parrain (dans les 7 jours après son inscription), puis joue 2 heures.",
  filleulValide: "Indiquer son parrain sur le site dans les 7 jours après l'inscription, puis jouer 2 heures.",
  secrets: "Trouver les 7 secrets du site (voir chaque solution ci-dessous).",
};
/** La solution de chaque secret du site (site/secrets.js). */
const SOLUTIONS = {
  konami: "Taper ↑ ↑ ↓ ↓ ← → ← → B A au clavier, sur n'importe quelle page du site (hors d'un champ de texte).",
  etoile: "Cliquer sur l'étoile filante qui traverse le ciel du site de temps en temps, en haut des pages.",
  oeuf: "Wiki → Objets du jeu : chercher « œuf » ou « Pâques », puis ouvrir la fiche de l'Œuf mécanique.",
  lune: "Cliquer 7 fois sur la lune (en haut à droite) en moins de 6 secondes.",
  logo: "Cliquer 10 fois sur un logo SparnaCraft (menu ou accueil) en moins de 5 secondes.",
  brume: "Taper le mot « brume » au clavier, en dehors d'un champ de texte.",
  perdu: "Ouvrir une adresse du site qui n'existe pas, par exemple #nulle-part.",
};

function creer(o) {
  const { comptes, compteParUuid, cosmetiques, votes, voteDe, sauverComptes, sauverVotes, joueurConnecte, lireJson, ecrireJson, interdit, invalide, introuvable, verifierAdmin, ipDe, progression, Refus, market, soutien } = o;

  const roleDe = (c) => (c && ROLES.includes(c.role) ? c.role : null);
  const empreinte = (code, sel) => crypto.scryptSync(String(code), Buffer.from(sel, "hex"), 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  const codeValide = (code) => typeof code === "string" && code.length >= 6 && code.length <= 32;

  // ───── le journal des actions (les 3 000 dernières) ─────
  const journal = lireJson("journal-panneau.json", []);
  function noter(qui, action, cible, details = {}) {
    journal.push({ quand: Date.now(), qui: qui ? qui.pseudo : "serveur", action, cible: cible || null, details });
    if (journal.length > 3000) journal.splice(0, journal.length - 3000);
    ecrireJson("journal-panneau.json", journal);
  }

  // ───── l'historique de l'économie : un instantané par heure ─────
  // les comptes de l'équipe (admin, staff) ne comptent pas : leurs jetons de test fausseraient tout.
  // Les relevés d'avant ce choix (sans « sansEquipe ») sont oubliés.
  const historique = lireJson("historique-economie.json", []).filter((h) => h.sansEquipe);
  const joueursEco = () => Object.values(comptes).filter((c) => !ROLES.includes(c.role));
  function mesurer() {
    const liste = joueursEco();
    let jetons = 0;
    for (const c of liste) jetons += (votes[c.uuid] && votes[c.uuid].points) || 0;
    return {
      quand: Date.now(),
      jetons,
      joueurs: liste.length,
      possedes: liste.reduce((n, c) => n + (c.debloques || []).length, 0),
      coffres: liste.reduce((n, c) => n + (c.coffres || []).length, 0),
      actifs: liste.filter((c) => c.derniere && Date.now() - c.derniere < 7 * 24 * 3600 * 1000).length,
      sansEquipe: true,
    };
  }
  /** Le cours du jeton : son pouvoir d'achat, base 100 au premier relevé. Plus il y a de jetons
   *  par joueur, moins chacun vaut (comme l'inflation) : cours = 100 × (jetons par joueur au
   *  départ) / (jetons par joueur maintenant). */
  function cours() {
    const parJoueur = (h) => (h.joueurs ? h.jetons / h.joueurs : 0);
    const base = historique.find((h) => parJoueur(h) > 0);
    const b = base ? parJoueur(base) : 0;
    return historique.map((h) => ({
      quand: h.quand,
      jetons: h.jetons,
      joueurs: h.joueurs,
      parJoueur: Math.round(parJoueur(h) * 10) / 10,
      cours: b && parJoueur(h) ? Math.round((1000 * b) / parJoueur(h)) / 10 : 100,
    }));
  }
  function instantane(force = false) {
    const dernier = historique[historique.length - 1];
    if (!force && dernier && Date.now() - dernier.quand < INSTANTANE_MS) return;
    historique.push(mesurer());
    // une heure par point les 30 derniers jours, puis un point par jour (au plus 2 ans)
    const limite = Date.now() - 30 * 24 * 3600 * 1000;
    const vieux = historique.filter((h) => h.quand < limite);
    const recents = historique.filter((h) => h.quand >= limite);
    const parJour = new Map();
    for (const h of vieux) parJour.set(new Date(h.quand).toISOString().slice(0, 10), h);
    historique.splice(0, historique.length, ...[...parJour.values()].slice(-730), ...recents);
    ecrireJson("historique-economie.json", historique);
  }
  instantane();
  setInterval(() => instantane(), 10 * 60 * 1000).unref();

  // ───── les sessions du panneau : un jeton à part, en mémoire, lié au compte ─────
  const sessions = new Map(); // jeton → { uuid, expire }
  const echecs = new Map(); // uuid → [moments des erreurs]
  setInterval(() => {
    const t = Date.now();
    for (const [k, s] of sessions) if (s.expire < t) sessions.delete(k);
  }, 60 * 1000).unref();

  /** Le membre de l'équipe connecté et dont le panneau est ouvert, sinon refus. */
  function equipe(req, roleMin = "staff") {
    const moi = joueurConnecte(req);
    const role = roleDe(moi);
    if (!role) throw interdit("Ce panneau est réservé à l'équipe.");
    const jeton = String(req.headers["x-panneau"] || "");
    const s = jeton && sessions.get(jeton);
    if (!s || s.uuid !== moi.uuid || s.expire < Date.now()) throw new Refus(401, "PanneauFerme", "Le panneau est verrouillé : entre ton code.");
    s.expire = Date.now() + DUREE_SESSION_MS;
    if (roleMin === "admin" && role !== "admin") throw interdit("Seul un admin peut faire ça.");
    return moi;
  }
  const compteDe = (pseudo) => {
    const c = typeof pseudo === "string" ? comptes[pseudo.toLowerCase()] : null;
    if (!c) throw introuvable("Aucun joueur ne porte ce pseudo.");
    return c;
  };
  const jetonsDe = (c) => (votes[c.uuid] && votes[c.uuid].points) || 0;
  const possede = (c, cos) => cos.acces === "libre" || (c.debloques || []).includes(cos.id);
  const TYPES_PORTES = ["cape", "chapeau", "masque", "ailes"];
  const ficheCourte = (c) => ({
    pseudo: c.pseudo,
    uuid: c.uuid,
    role: roleDe(c),
    jetons: jetonsDe(c),
    votes: (votes[c.uuid] && votes[c.uuid].total) || 0,
    cosmetiques: (c.debloques || []).length,
    coffres: (c.coffres || []).length,
    coffresOuverts: (c.stats && c.stats.coffres) || 0,
    cree: c.cree || null,
    derniere: c.derniere || null,
    tempsJeuMs: c.tempsJeuMs || 0,
    succes: Object.keys(c.succes || {}).length,
  });

  const routes = {
    // ───── l'accès ─────
    "GET /api/panneau/etat": async (req) => {
      const moi = joueurConnecte(req);
      const role = roleDe(moi);
      if (!role) throw interdit("Ce panneau est réservé à l'équipe.");
      const jeton = String(req.headers["x-panneau"] || "");
      const s = jeton && sessions.get(jeton);
      return { role, codeDefini: !!moi.codePanneau, ouvert: !!(s && s.uuid === moi.uuid && s.expire > Date.now()) };
    },
    // Choisir son code (la première fois), ou le changer (panneau ouvert, avec l'ancien code)
    "POST /api/panneau/code": async (req, corps) => {
      const moi = joueurConnecte(req);
      if (!roleDe(moi)) throw interdit("Ce panneau est réservé à l'équipe.");
      if (!codeValide(corps.code)) throw invalide("Le code doit faire de 6 à 32 caractères.");
      if (moi.codePanneau) {
        equipe(req);
        if (!codeValide(corps.ancien) || empreinte(corps.ancien, moi.codePanneau.sel) !== moi.codePanneau.hash) throw interdit("L'ancien code est incorrect.");
      }
      const sel = crypto.randomBytes(16).toString("hex");
      const premier = !moi.codePanneau;
      moi.codePanneau = { sel, hash: empreinte(corps.code, sel), quand: Date.now() };
      // un code changé ferme les autres sessions de ce compte
      for (const [k, s] of sessions) if (s.uuid === moi.uuid) sessions.delete(k);
      sauverComptes();
      noter(moi, premier ? "code-choisi" : "code-change", moi.pseudo);
      return { ok: true };
    },
    // Ouvrir le panneau avec son code : un jeton de panneau valable 30 min sans activité
    "POST /api/panneau/ouvrir": async (req, corps) => {
      const moi = joueurConnecte(req);
      if (!roleDe(moi)) throw interdit("Ce panneau est réservé à l'équipe.");
      if (!moi.codePanneau) throw interdit("Choisis d'abord ton code du panneau.");
      const t = Date.now();
      const liste = (echecs.get(moi.uuid) || []).filter((x) => t - x < FENETRE_ESSAIS_MS);
      if (liste.length >= ESSAIS_MAX) throw interdit("Trop d'essais : le panneau est bloqué pendant un quart d'heure.");
      const ok = codeValide(corps.code) && crypto.timingSafeEqual(Buffer.from(empreinte(corps.code, moi.codePanneau.sel), "hex"), Buffer.from(moi.codePanneau.hash, "hex"));
      if (!ok) {
        liste.push(t);
        echecs.set(moi.uuid, liste);
        noter(moi, "code-faux", moi.pseudo, { ip: ipDe(req), restants: ESSAIS_MAX - liste.length });
        if (progression && liste.length >= ESSAIS_MAX) progression.notifier(moi, "securite", "Panneau bloqué", "5 codes faux d'affilée sur ton panneau d'administration : il est bloqué un quart d'heure. Si ce n'était pas toi, change ton mot de passe.");
        throw interdit(`Code incorrect (encore ${ESSAIS_MAX - liste.length} essai${ESSAIS_MAX - liste.length > 1 ? "s" : ""}).`);
      }
      echecs.delete(moi.uuid);
      const jeton = crypto.randomBytes(32).toString("hex");
      sessions.set(jeton, { uuid: moi.uuid, expire: t + DUREE_SESSION_MS });
      noter(moi, "ouverture", moi.pseudo, { ip: ipDe(req) });
      return { jeton, role: roleDe(moi), duree: DUREE_SESSION_MS };
    },
    "POST /api/panneau/fermer": async (req) => {
      const jeton = String(req.headers["x-panneau"] || "");
      sessions.delete(jeton);
      return { ok: true };
    },

    // ───── la vue d'ensemble ─────
    "GET /api/panneau/resume": async (req) => {
      equipe(req);
      instantane();
      const liste = Object.values(comptes);
      const maintenant = Date.now();
      // les jetons des joueurs, hors comptes de l'équipe (comme l'historique et la page Économie)
      const soldes = joueursEco().map(jetonsDe).sort((a, b) => a - b);
      const total = soldes.reduce((a, b) => a + b, 0);
      const actifs = (ms) => liste.filter((c) => c.derniere && maintenant - c.derniere < ms).length;
      // la répartition des soldes, en tranches
      const TRANCHES = [0, 1, 25, 60, 150, 400, 1000, Infinity];
      const repartition = TRANCHES.slice(0, -1).map((bas, i) => ({ de: bas, a: TRANCHES[i + 1] === Infinity ? null : TRANCHES[i + 1] - 1, n: soldes.filter((s) => s >= bas && s < TRANCHES[i + 1]).length }));
      // les cosmétiques possédés et les coffres en attente, par rareté
      const possedesParRarete = Object.fromEntries(RARETES.map((r) => [r, 0]));
      for (const c of liste) for (const id of c.debloques || []) { const cos = cosmetiques.get(id); if (cos && possedesParRarete[cos.rarete] !== undefined) possedesParRarete[cos.rarete]++; }
      const coffresParRarete = Object.fromEntries(RARETES.map((r) => [r, 0]));
      for (const c of liste) for (const k of c.coffres || []) if (coffresParRarete[k.rarete] !== undefined) coffresParRarete[k.rarete]++;
      return {
        joueurs: liste.length,
        actifs24h: actifs(24 * 3600 * 1000),
        actifs7j: actifs(7 * 24 * 3600 * 1000),
        nouveaux7j: liste.filter((c) => c.cree && maintenant - c.cree < 7 * 24 * 3600 * 1000).length,
        jetons: { total, moyenne: soldes.length ? Math.round(total / soldes.length) : 0, mediane: soldes.length ? soldes[Math.floor(soldes.length / 2)] : 0, max: soldes[soldes.length - 1] || 0, equipe: Object.values(comptes).filter((c) => ROLES.includes(c.role)).reduce((n, c) => n + jetonsDe(c), 0) },
        repartition,
        riches: liste.map(ficheCourte).sort((a, b) => b.jetons - a.jetons).slice(0, 10),
        cosmetiques: { total: cosmetiques.size, possedes: liste.reduce((n, c) => n + (c.debloques || []).length, 0), parRarete: possedesParRarete },
        coffres: { enAttente: coffresParRarete, ouverts: liste.reduce((n, c) => n + ((c.stats && c.stats.coffres) || 0), 0) },
        votes: Object.values(votes).reduce((n, v) => n + (v.total || 0), 0),
        historique: historique.map((h) => ({ quand: h.quand, jetons: h.jetons, joueurs: h.joueurs })),
      };
    },

    // ───── les joueurs ─────
    "GET /api/panneau/joueurs": async (req) => {
      equipe(req);
      return { joueurs: Object.values(comptes).map(ficheCourte).sort((a, b) => (b.derniere || 0) - (a.derniere || 0)) };
    },
    "GET /api/panneau/joueur": async (req, corps, url) => {
      equipe(req);
      const c = compteDe(url.searchParams.get("pseudo"));
      const v = votes[c.uuid] || {};
      const nom = (id) => (cosmetiques.get(id) || {}).nom || id;
      return {
        ...ficheCourte(c),
        email: c.email ? c.email.replace(/^(.).*(@.*)$/, "$1…$2") : null, // masqué : le panneau n'en a pas besoin en entier
        connexions: c.connexions || 0,
        tempsLauncherMs: c.tempsLauncherMs || 0,
        parties: c.parties || 0,
        portes: Object.fromEntries(TYPES_PORTES.map((t) => [t, c[t] ? { id: c[t], nom: nom(c[t]) } : null])),
        debloques: (c.debloques || []).map((id) => { const cos = cosmetiques.get(id); return { id, nom: nom(id), type: cos ? cos.type : "", rarete: cos ? cos.rarete : "" }; }),
        coffresListe: (c.coffres || []).map((k) => ({ id: k.id, rarete: k.rarete, source: k.source || "", recu: k.recu || null, fin: k.fin || null })),
        stats: c.stats || {},
        emplacements: progression.emplacementsDe(c),
        express: progression.expressDe(c),
        tours: (votes[c.uuid] && votes[c.uuid].tours) || 0,
        secrets: Object.keys(c.secrets || {}).length,
        votesMois: v.mois || {},
        mouvements: (v.atm || []).slice(-30).reverse(),
        actions: journal.filter((j) => j.cible === c.pseudo).slice(-30).reverse(),
      };
    },
    // Donner (montant > 0) ou retirer (montant < 0) des jetons
    "POST /api/panneau/jetons": async (req, corps) => {
      const moi = equipe(req);
      const c = compteDe(corps.pseudo);
      const montant = Math.trunc(Number(corps.montant));
      if (!Number.isFinite(montant) || !montant || Math.abs(montant) > 1000000) throw invalide("Un montant entre -1 000 000 et 1 000 000, différent de 0.");
      const v = voteDe(c.uuid);
      const avant = v.points;
      v.points = Math.max(0, v.points + montant);
      v.atm = [...(v.atm || []), { type: montant > 0 ? "don-equipe" : "retrait-equipe", montant: v.points - avant, quand: Date.now() }].slice(-30);
      sauverVotes();
      noter(moi, "jetons", c.pseudo, { montant: v.points - avant, raison: String(corps.raison || "").slice(0, 120), solde: v.points });
      if (progression && v.points > avant) progression.notifier(c, "jetons", "Des jetons de l'équipe", `L'équipe t'a donné ${v.points - avant} jetons.`);
      instantane(true);
      return { jetons: v.points };
    },
    // Donner des coffres (jusqu'à 20 d'un coup) : ils passent même emplacements pleins
    "POST /api/panneau/coffres": async (req, corps) => {
      const moi = equipe(req);
      const c = compteDe(corps.pseudo);
      if (!RARETES.includes(corps.rarete)) throw invalide("Rareté inconnue.");
      const n = Math.max(1, Math.min(20, Math.trunc(Number(corps.nombre) || 1)));
      for (let i = 0; i < n; i++) progression.donnerCoffre(c, corps.rarete, "equipe", true);
      sauverComptes();
      noter(moi, "coffres", c.pseudo, { rarete: corps.rarete, nombre: n });
      progression.notifier(c, "coffre", "Des coffres de l'équipe", `L'équipe t'a donné ${n} coffre${n > 1 ? "s" : ""} ${corps.rarete}.`);
      return { coffres: (c.coffres || []).length };
    },
    // Débloquer ou retirer un cosmétique
    "POST /api/panneau/cosmetique": async (req, corps) => {
      const moi = equipe(req);
      const c = compteDe(corps.pseudo);
      const cos = cosmetiques.get(String(corps.id));
      if (!cos) throw introuvable("Ce cosmétique n'existe pas.");
      if (cos.unique && !corps.retirer) {
        const deja = Object.values(comptes).find((x) => x !== c && (x.debloques || []).includes(cos.id));
        if (deja) throw interdit(`${cos.nom} est une pièce unique, déjà à ${deja.pseudo}.`);
      }
      const d = new Set(c.debloques || []);
      if (corps.retirer) d.delete(cos.id);
      else d.add(cos.id);
      c.debloques = [...d];
      if (corps.retirer && c[cos.type] === cos.id) delete c[cos.type];
      sauverComptes();
      noter(moi, corps.retirer ? "cosmetique-retire" : "cosmetique-donne", c.pseudo, { id: cos.id, nom: cos.nom });
      return { debloques: c.debloques.length };
    },

    // Donner une récompense de n'importe quel type (cosmétique, jetons, coffres, tours de loterie,
    // emplacement de coffre, ouverture express) à un joueur
    "POST /api/panneau/recompense": async (req, corps) => {
      const moi = equipe(req);
      const c = compteDe(corps.pseudo);
      const r = progression.normaliserRecompense(corps.recompense);
      if (r.type === "cosmetique") {
        const cos = cosmetiques.get(r.id);
        const deja = cos.unique && Object.values(comptes).find((x) => x !== c && (x.debloques || []).includes(cos.id));
        if (deja) throw interdit(`${cos.nom} est une pièce unique, déjà à ${deja.pseudo}.`);
      }
      const texte = progression.donnerRecompense(c, r, "equipe");
      sauverComptes();
      sauverVotes();
      noter(moi, "recompense", c.pseudo, { ...r, texte, raison: String(corps.raison || "").slice(0, 120) });
      progression.notifier(c, "cadeau", "Un cadeau de l'équipe 🎁", `Tu reçois : ${texte}.`, r.type === "cosmetique" ? "#cosmetiques" : "#boutique");
      instantane(true);
      return { texte };
    },
    // Un cadeau à tout le monde (ou aux joueurs venus ces N derniers jours) : admin seulement
    "POST /api/panneau/cadeau-tous": async (req, corps) => {
      const moi = equipe(req, "admin");
      const r = progression.normaliserRecompense(corps.recompense);
      if (r.type === "cosmetique" && cosmetiques.get(r.id).unique) throw interdit("Une pièce unique ne se donne pas à tout le monde.");
      const jours = Math.max(0, Math.min(3650, Math.trunc(Number(corps.jours) || 0)));
      const cibles = Object.values(comptes).filter((c) => !jours || (c.derniere && Date.now() - c.derniere < jours * 86400000));
      if (!cibles.length) throw invalide("Aucun joueur ne correspond.");
      const mot = String(corps.message || "").trim().slice(0, 200);
      let texte = "";
      for (const c of cibles) {
        texte = progression.donnerRecompense(c, r, "equipe");
        progression.notifier(c, "cadeau", "Un cadeau pour tout le monde 🎁", `${mot ? mot + " " : ""}Tu reçois : ${texte}.`, "#boutique");
      }
      sauverComptes();
      sauverVotes();
      noter(moi, "cadeau-tous", `${cibles.length} joueurs`, { ...r, jours, message: mot });
      instantane(true);
      return { joueurs: cibles.length, texte: progression.decrireRecompense(r).texte };
    },
    // Une annonce : une notification (site et launcher) à un joueur, ou à tous
    "POST /api/panneau/annonce": async (req, corps) => {
      const moi = equipe(req);
      const titre = String(corps.titre || "").trim().slice(0, 80);
      const texte = String(corps.texte || "").trim().slice(0, 400);
      const lien = /^#[a-z0-9?=&_-]*$/i.test(String(corps.lien || "")) ? corps.lien : "";
      if (!titre) throw invalide("Il faut au moins un titre.");
      let cibles;
      if (corps.pseudo) cibles = [compteDe(corps.pseudo)];
      else {
        if (roleDe(moi) !== "admin") throw interdit("Seul un admin peut écrire à tout le monde.");
        cibles = Object.values(comptes);
      }
      for (const c of cibles) progression.notifier(c, "annonce", titre, texte, lien);
      sauverComptes();
      noter(moi, "annonce", corps.pseudo ? cibles[0].pseudo : `${cibles.length} joueurs`, { titre });
      return { joueurs: cibles.length };
    },

    // ───── les saisons : le classement en cours, les récompenses des prochaines ─────
    "GET /api/panneau/saisons": async (req) => {
      equipe(req);
      const s = progression.saisonsPanneau();
      const maintenant = new Date();
      const mois = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth() + i, 15));
        const m = d.toISOString().slice(0, 7);
        mois.push({
          mois: m,
          nom: progression.nomMois(m),
          enCours: i === 0,
          personnalise: !!s.planifiees[m],
          recompenses: progression.recompensesSaison(m).map((l) => l.map(progression.decrireRecompense)),
        });
      }
      const m = progression.moisDe(Date.now());
      return {
        mois,
        classement: progression.classementSaison(m).slice(0, 10).map((x, i) => ({ rang: i + 1, pseudo: x.c.pseudo, points: x.n })),
        podiums: s.podiums.slice().reverse().map((p) => ({ mois: p.mois, nom: progression.nomMois(p.mois), podium: p.podium.map((j) => ({ rang: j.rang, pseudo: j.pseudo, points: j.points, recompenses: j.recompenses || (j.cosmetique ? [(cosmetiques.get(j.cosmetique) || {}).nom || j.cosmetique] : []) })) })),
        types: progression.TYPES_RECOMPENSE,
        avantages: progression.AVANTAGES,
      };
    },
    // Préparer les récompenses d'une saison (trois listes : 1er, 2e, 3e ; null : par défaut)
    "POST /api/panneau/saison": async (req, corps) => {
      const moi = equipe(req, "admin");
      const listes = corps.recompenses === null ? null : corps.recompenses;
      const r = progression.planifierSaison(String(corps.mois || ""), listes);
      noter(moi, "saison", progression.nomMois(String(corps.mois)), { recompenses: listes === null ? "par défaut" : r.map((l) => l.map((x) => progression.decrireRecompense(x).texte).join(" + ")) });
      return { recompenses: r.map((l) => l.map(progression.decrireRecompense)) };
    },

    // Mettre des objets dans le dépôt market d'un joueur (ou en retirer) : pour tester le market
    // tant que le mod Horizon n'envoie pas encore les objets du jeu
    "POST /api/panneau/market-depot": async (req, corps) => {
      const moi = equipe(req);
      const c = compteDe(corps.pseudo);
      const r = market.deposer(c, corps.objet, corps.quantite);
      noter(moi, "market-depot", c.pseudo, { objet: r.objet.nom, quantite: Number(corps.quantite), reste: r.quantite });
      return { objet: r.objet.nom, quantite: r.quantite };
    },
    "GET /api/panneau/market": async (req, corps, url) => {
      equipe(req);
      const c = url.searchParams.get("pseudo") ? compteDe(url.searchParams.get("pseudo")) : null;
      return { objets: market.OBJETS, depot: c ? market.depotDe(c) : null };
    },

    // ───── le soutien : les commandes payées, livrer à la main, offrir un grade ou un pack ─────
    "GET /api/panneau/soutien": async (req) => {
      equipe(req);
      const l = soutien.commandes();
      const payees = l.filter((x) => x.livree && x.livreePar === "stripe");
      return {
        commandes: l,
        offres: [{ id: soutien.CLUB.id, nom: soutien.CLUB.nom + " (1 mois)" }, ...soutien.GRADES, ...soutien.PACKS, ...soutien.ETOILES].map((x) => ({ id: x.id, nom: x.nom })),
        total: payees.reduce((n, x) => n + x.prix, 0),
        actifs: Object.values(comptes).filter((c) => soutien.gradeDe(c) || soutien.clubDe(c)).map((c) => ({ pseudo: c.pseudo, grade: [soutien.clubDe(c) && "Club", soutien.gradeDe(c) && soutien.gradeDe(c).nom].filter(Boolean).join(" + "), fin: Math.max(c.grade ? c.grade.fin : 0, c.club ? c.club.fin : 0) })),
      };
    },
    "POST /api/panneau/soutien-livrer": async (req, corps) => {
      const moi = equipe(req, "admin");
      soutien.livrerAMain(String(corps.id || ""), moi.pseudo);
      noter(moi, "soutien-livre", String(corps.id));
      return { ok: true };
    },
    "POST /api/panneau/soutien-offrir": async (req, corps) => {
      const moi = equipe(req, "admin");
      const c = compteDe(corps.pseudo);
      soutien.offrir(c, String(corps.offre || ""), [], moi.pseudo);
      noter(moi, "soutien-offert", c.pseudo, { offre: corps.offre });
      return { ok: true };
    },

    // ───── les quêtes : tous les succès et secrets, et comment les réussir ─────
    "GET /api/panneau/quetes": async (req) => {
      equipe(req);
      const q = progression.quetesPanneau();
      const nom = (id) => (cosmetiques.get(id) || {}).nom || id;
      const texteRecompense = (r) => [r.jetons ? `${r.jetons} jetons` : "", r.coffre ? `coffre ${r.coffre}` : "", r.cosmetique ? nom(r.cosmetique) : ""].filter(Boolean).join(" + ");
      return {
        joueurs: q.joueurs,
        categories: q.categories,
        succes: q.succes.map((s) => ({ ...s, comment: s.cle.startsWith("secret:") ? SOLUTIONS[s.cle.slice(7)] || "" : COMMENT[s.cle] || "", recompense: texteRecompense(s.recompense || {}) })),
        secrets: q.secrets.map((s) => ({ ...s, solution: SOLUTIONS[s.id] || "", recompense: texteRecompense(s.recompense || {}) })),
        tousLesSecrets: texteRecompense(q.tousLesSecrets),
      };
    },

    // ───── les cosmétiques : qui les a, qui les porte ─────
    "GET /api/panneau/cosmetiques": async (req) => {
      equipe(req);
      const liste = Object.values(comptes);
      const possedes = new Map(), portes = new Map();
      for (const c of liste) {
        for (const id of c.debloques || []) possedes.set(id, (possedes.get(id) || 0) + 1);
        for (const t of TYPES_PORTES) if (c[t]) portes.set(c[t], (portes.get(c[t]) || 0) + 1);
      }
      return {
        joueurs: liste.length,
        cosmetiques: [...cosmetiques.values()].map((cos) => ({
          id: cos.id, nom: cos.nom, type: cos.type, rarete: cos.rarete, acces: cos.acces, categorie: cos.categorie || "",
          possedes: cos.acces === "libre" ? liste.length : possedes.get(cos.id) || 0,
          portes: portes.get(cos.id) || 0,
        })),
      };
    },
    "GET /api/panneau/cosmetique": async (req, corps, url) => {
      equipe(req);
      const cos = cosmetiques.get(String(url.searchParams.get("id")));
      if (!cos) throw introuvable("Ce cosmétique n'existe pas.");
      const liste = Object.values(comptes);
      return {
        id: cos.id, nom: cos.nom, rarete: cos.rarete, type: cos.type, acces: cos.acces,
        proprietaires: cos.acces === "libre" ? null : liste.filter((c) => possede(c, cos)).map((c) => c.pseudo).sort(),
        porteurs: liste.filter((c) => c[cos.type] === cos.id).map((c) => c.pseudo).sort(),
      };
    },

    // ───── l'équipe (admin) ─────
    "GET /api/panneau/equipe": async (req) => {
      equipe(req);
      return { equipe: Object.values(comptes).filter(roleDe).map((c) => ({ pseudo: c.pseudo, role: c.role, code: !!c.codePanneau, derniere: c.derniere || null })) };
    },
    "POST /api/panneau/role": async (req, corps) => {
      const moi = equipe(req, "admin");
      const c = compteDe(corps.pseudo);
      if (c === moi) throw interdit("Tu ne peux pas changer ton propre rôle.");
      if (c.role === "admin") throw interdit("Un admin ne se retire qu'avec la clé du serveur.");
      if (corps.role === "staff") c.role = "staff";
      else if (corps.role === "aucun") { delete c.role; delete c.codePanneau; for (const [k, s] of sessions) if (s.uuid === c.uuid) sessions.delete(k); }
      else throw invalide("Rôle : « staff » ou « aucun ».");
      sauverComptes();
      noter(moi, "role", c.pseudo, { role: corps.role });
      return { pseudo: c.pseudo, role: roleDe(c) };
    },
    "POST /api/panneau/reinitialiser-code": async (req, corps) => {
      const moi = equipe(req, "admin");
      const c = compteDe(corps.pseudo);
      if (c === moi || c.role === "admin") throw interdit("Seul le code d'un membre du staff se réinitialise ici.");
      delete c.codePanneau;
      for (const [k, s] of sessions) if (s.uuid === c.uuid) sessions.delete(k);
      sauverComptes();
      noter(moi, "code-reinitialise", c.pseudo);
      return { ok: true };
    },
    "GET /api/panneau/journal": async (req) => {
      equipe(req);
      return { journal: journal.slice(-300).reverse() };
    },

    // ───── l'économie, pour tout le monde (Communauté → Économie) : rien de personnel ─────
    "GET /api/economie": async () => {
      instantane();
      const liste = joueursEco();
      const soldes = liste.map(jetonsDe).sort((a, b) => a - b);
      const total = soldes.reduce((a, b) => a + b, 0);
      const TRANCHES = [0, 1, 25, 60, 150, 400, 1000, Infinity];
      const points = cours();
      // la variation du cours sur une durée : par rapport au relevé le plus proche d'il y a « ms »
      const variation = (ms) => {
        if (points.length < 2) return null;
        const cible = Date.now() - ms;
        let avant = points[0];
        for (const p of points) if (p.quand <= cible) avant = p;
        const maintenant = points[points.length - 1];
        return avant.cours ? Math.round(((maintenant.cours - avant.cours) / avant.cours) * 1000) / 10 : null;
      };
      return {
        maintenant: Date.now(),
        joueurs: liste.length,
        actifs7j: liste.filter((c) => c.derniere && Date.now() - c.derniere < 7 * 86400000).length,
        jetons: { total, moyenne: liste.length ? Math.round(total / liste.length) : 0, mediane: soldes.length ? soldes[Math.floor(soldes.length / 2)] : 0 },
        cours: points.length ? points[points.length - 1].cours : 100,
        variations: { jour: variation(86400000), semaine: variation(7 * 86400000), mois: variation(30 * 86400000) },
        historique: points,
        repartition: TRANCHES.slice(0, -1).map((bas, i) => ({ de: bas, a: TRANCHES[i + 1] === Infinity ? null : TRANCHES[i + 1] - 1, n: soldes.filter((x) => x >= bas && x < TRANCHES[i + 1]).length })),
        cosmetiques: { possedes: liste.reduce((n, c) => n + (c.debloques || []).length, 0), total: cosmetiques.size },
        coffresOuverts: liste.reduce((n, c) => n + ((c.stats && c.stats.coffres) || 0), 0),
        votes: Object.values(votes).reduce((n, v) => n + (v.total || 0), 0),
      };
    },

    // ───── nommer un admin (ou un staff) avec la clé du serveur ─────
    "POST /api/admin/role": async (req, corps) => {
      verifierAdmin(req);
      const c = compteDe(corps.pseudo);
      if (corps.role === "aucun") { delete c.role; delete c.codePanneau; }
      else if (ROLES.includes(corps.role)) c.role = corps.role;
      else throw invalide("Rôle : « admin », « staff » ou « aucun ».");
      sauverComptes();
      noter(null, "role", c.pseudo, { role: corps.role, par: "cle-serveur" });
      console.log(`Admin : ${c.pseudo} a maintenant le rôle ${corps.role}`);
      return { pseudo: c.pseudo, role: roleDe(c) };
    },
  };

  // le support (support.js) passe par le même verrou et le même journal
  return { routes, roleDe, equipe, noter };
}

module.exports = { creer, ROLES };
