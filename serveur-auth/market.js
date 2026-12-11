// Le market de SparnaCraft : les joueurs vendent leurs objets du jeu contre des jetons, sur le site.
//
// Un joueur met en vente des objets de son inventaire (le mod Horizon) ou de son « dépôt » (ses
// achats, ce qu'il a envoyé depuis le jeu) : une quantité, à un prix par objet ; un autre joueur achète tout ou partie de l'annonce, ses jetons
// vont au vendeur (moins une petite taxe qui sort de l'économie), et les objets arrivent dans le
// dépôt de l'acheteur, prêts à être repris en jeu. Chaque vente est gardée : c'est la courbe du
// prix de chaque objet.
//
// L'admin shop (BOUTIQUE) : le serveur vend certains objets en quantité illimitée, cher. Les jetons
// payés sortent de l'économie. Ces achats ne comptent pas dans la courbe des prix entre joueurs.
//
// Les enchères : un lot, une mise de départ, une durée. Les jetons d'une mise sont retenus tout de
// suite, et rendus dès qu'un autre mise plus. À la fin, le vendeur reçoit la mise moins la taxe, et
// le lot va dans le dépôt du gagnant. Le prix d'un lot n'entre pas dans la courbe des prix.
//
// Tout objet du jeu se vend, sauf ceux réservés à l'équipe ou au créatif (INTERDITS). Un objet
// enchanté, abîmé, nommé… est gardé avec ses composants : c'est un objet à part (« u:… »).
//
// Données : market.json { depots: { uuid: { objet: n } }, annonces: [...], ventes: [...],
// boutique: [...], encheres: [...], objets: { id: objet hors de la liste } }.
"use strict";

const crypto = require("crypto");

/** La taxe du marché, en % du prix payé par l'acheteur : elle sort de l'économie (contre l'inflation). */
const TAXE = 5;
const PRIX_MAX = 100000;
const QUANTITE_MAX = 64 * 36; // un inventaire plein
const ANNONCES_MAX = 20; // par joueur
const VENTES_GARDEES = 20000;
const BOUTIQUE_FOIS = 3; // l'admin shop ne vend jamais sous 3 fois le prix moyen du market

/** Les objets qui se vendent : l'identifiant du site (icône du wiki), celui du jeu (pour le mod), le nom. */
const OBJETS = [
  // minerais et matières premières
  ["v:diamant", "minecraft:diamond", "Diamant", "minerais"],
  ["v:emeraude", "minecraft:emerald", "Émeraude", "minerais"],
  ["v:lingot-netherite", "minecraft:netherite_ingot", "Lingot de netherite", "minerais"],
  ["v:lingot-fer", "minecraft:iron_ingot", "Lingot de fer", "minerais"],
  ["v:lingot-or", "minecraft:gold_ingot", "Lingot d'or", "minerais"],
  ["v:charbon", "minecraft:coal", "Charbon", "minerais"],
  ["v:redstone", "minecraft:redstone", "Redstone", "minerais"],
  ["v:lapis", "minecraft:lapis_lazuli", "Lapis-lazuli", "minerais"],
  ["v:quartz", "minecraft:quartz", "Quartz du Nether", "minerais"],
  ["v:fer-brut", "minecraft:raw_iron", "Fer brut", "minerais"],
  ["v:or-brut", "minecraft:raw_gold", "Or brut", "minerais"],
  ["v:cuivre-brut", "minecraft:raw_copper", "Cuivre brut", "minerais"],
  ["v:obsidienne", "minecraft:obsidian", "Obsidienne", "minerais"],
  // Create
  ["alliage-andesite", "create:andesite_alloy", "Alliage d'andésite", "create"],
  ["lingot-laiton", "create:brass_ingot", "Lingot de laiton", "create"],
  ["lingot-zinc", "create:zinc_ingot", "Lingot de zinc", "create"],
  ["lingot-cuivre", "minecraft:copper_ingot", "Lingot de cuivre", "create"],
  ["tole-fer", "create:iron_sheet", "Tôle de fer", "create"],
  ["tole-laiton", "create:brass_sheet", "Tôle de laiton", "create"],
  ["engrenage", "create:cogwheel", "Engrenage", "create"],
  ["grand-engrenage", "create:large_cogwheel", "Grand engrenage", "create"],
  ["arbre", "create:shaft", "Arbre", "create"],
  ["casing-andesite", "create:andesite_casing", "Boîtier en andésite", "create"],
  ["casing-laiton", "create:brass_casing", "Boîtier en laiton", "create"],
  ["mecanisme-precision", "create:precision_mechanism", "Mécanisme de précision", "create"],
  ["tube-electrons", "create:electron_tube", "Tube à électrons", "create"],
  ["quartz-rose", "create:rose_quartz", "Quartz rose", "create"],
  ["courroie", "create:belt_connector", "Courroie", "create"],
  // le reste
  ["v:perle-ender", "minecraft:ender_pearl", "Perle de l'Ender", "divers"],
  ["v:baton-blaze", "minecraft:blaze_rod", "Bâton de blaze", "divers"],
  ["v:slime", "minecraft:slime_ball", "Boule de slime", "divers"],
  ["v:poudre-canon", "minecraft:gunpowder", "Poudre à canon", "divers"],
  ["v:planche", "minecraft:oak_planks", "Planches", "divers"],
  ["v:laine", "minecraft:white_wool", "Laine", "divers"],
  ["v:cuir", "minecraft:leather", "Cuir", "divers"],
  ["v:ble", "minecraft:wheat", "Blé", "divers"],
].map(([id, jeu, nom, cat]) => ({ id, jeu, nom, cat }));
const CATEGORIES = { minerais: "Minerais", create: "Create", divers: "Divers", autres: "Autres objets" };
const parId = new Map(OBJETS.map((x) => [x.id, x]));
const parJeu = new Map(OBJETS.map((x) => [x.jeu, x]));

/** L'admin shop : l'objet du jeu, son nom, son prix de base en jetons, son rayon. Les prix se règlent ici. */
const BOUTIQUE = [
  ["minecraft:elytra", "Élytres", 2500, "rares"],
  ["minecraft:beacon", "Balise", 2000, "rares"],
  ["minecraft:enchanted_golden_apple", "Pomme dorée enchantée", 900, "rares"],
  ["minecraft:netherite_upgrade_smithing_template", "Modèle d'amélioration en netherite", 800, "rares"],
  ["minecraft:totem_of_undying", "Totem d'immortalité", 750, "rares"],
  ["minecraft:heart_of_the_sea", "Cœur de la mer", 500, "rares"],
  ["minecraft:shulker_shell", "Carapace de shulker", 250, "rares"],
  ["minecraft:netherite_ingot", "Lingot de netherite", 400, "materiaux"],
  ["minecraft:diamond", "Diamant", 60, "materiaux"],
  ["minecraft:emerald", "Émeraude", 40, "materiaux"],
  ["minecraft:gold_ingot", "Lingot d'or", 20, "materiaux"],
  ["minecraft:iron_ingot", "Lingot de fer", 12, "materiaux"],
  ["minecraft:obsidian", "Obsidienne", 15, "materiaux"],
  ["minecraft:ender_pearl", "Perle de l'Ender", 25, "materiaux"],
  ["minecraft:blaze_rod", "Bâton de blaze", 25, "materiaux"],
  ["minecraft:golden_carrot", "Carotte dorée", 10, "pratique"],
  ["minecraft:experience_bottle", "Fiole d'expérience", 15, "pratique"],
  ["minecraft:firework_rocket", "Fusée de feu d'artifice", 8, "pratique"],
  ["minecraft:name_tag", "Étiquette", 80, "pratique"],
  ["minecraft:saddle", "Selle", 120, "pratique"],
].map(([jeu, nom, prix, rayon]) => ({ id: (parJeu.get(jeu) || { id: "boutique:" + jeu.split(":")[1] }).id, jeu, nom, prix, rayon }));
const RAYONS = { rares: "Rares", materiaux: "Matériaux", pratique: "Pratique" };
const boutiqueParId = new Map(BOUTIQUE.map((x) => [x.id, x]));
const boutiqueParJeu = new Map(BOUTIQUE.map((x) => [x.jeu, x]));

/** La forme d'un identifiant du jeu, et ceux qui ne se vendent pas : la borne, le créatif, la technique. */
const ID_JEU = /^[a-z0-9_.-]{1,40}:[a-z0-9_./-]{1,80}$/;
const INTERDITS = /^(mod_market:.*|minecraft:(air|bedrock|barrier|light|jigsaw|debug_stick|knowledge_book|spawner|trial_spawner|vault|end_portal_frame|reinforced_deepslate|petrified_oak_slab|test_block|test_instance_block|.*command_block.*|structure_(block|void)|.*_spawn_egg))$/;
/** Ce qu'un objet peut porter de particulier. Le reste (coffres remplis, livres écrits…) n'est pas pris. */
const COMPOSANTS = new Set(["enchantments", "stored_enchantments", "damage", "custom_name", "repair_cost", "potion_contents", "potion_duration_scale", "dyed_color", "trim", "fireworks", "firework_explosion", "instrument", "banner_patterns", "base_color", "suspicious_stew_effects", "ominous_bottle_amplifier", "pot_decorations"].map((c) => "minecraft:" + c));

// ───── les enchères ─────
const DUREES = [1, 6, 24, 72]; // en heures
const HAUSSE = 5; // chaque mise dépasse la précédente d'au moins 5 %
const MISE_MAX = 1000000;
const PROLONGATION = 2 * 60000; // une mise dans les 2 dernières minutes remet 2 minutes au compteur
const ENCHERES_GARDEES = 2000;

/** Une valeur NBT d'un seul tenant : ses parenthèses et ses guillemets se referment. */
function nbtEntier(t) {
  let fermer = [];
  let guillemet = "";
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (guillemet) {
      if (c === "\\") i++;
      else if (c === guillemet) guillemet = "";
    } else if (c === '"' || c === "'") guillemet = c;
    else if (c === "{" || c === "[") fermer.push(c === "{" ? "}" : "]");
    else if (c === "}" || c === "]") {
      if (fermer.pop() !== c) return false;
    } else if (!fermer.length && /[,\s]/.test(c)) return false;
  }
  return !guillemet && !fermer.length && t.length > 0;
}

function creer(o) {
  /** La taxe d'un vendeur, en % (plus basse avec un grade ou le Club). */
  const taxeDe = (c) => (o.taxeDe ? o.taxeDe(c) : TAXE);
  const { comptes, compteParUuid, voteDe, sauverVotes, joueurConnecte, lireJson, ecrireJson, interdit, invalide, introuvable, progression } = o;
  const donnees = lireJson("market.json", { depots: {}, annonces: [], ventes: [] });
  donnees.depots = donnees.depots || {};
  donnees.annonces = donnees.annonces || [];
  donnees.ventes = donnees.ventes || [];
  donnees.boutique = donnees.boutique || [];
  donnees.encheres = donnees.encheres || [];
  donnees.objets = donnees.objets || {};
  const sauver = () => ecrireJson("market.json", donnees);

  /** Un objet déjà vu : de la liste, de l'admin shop, ou mis en vente par un joueur. */
  const connu = (id) => parId.get(id) || parJeu.get(id) || boutiqueParId.get(id) || boutiqueParJeu.get(id) || (Object.hasOwn(donnees.objets, id) ? donnees.objets[id] : undefined);
  const objet = (id) => {
    const x = connu(String(id));
    if (!x) throw invalide("Cet objet n'est pas sur le market.");
    return x;
  };
  const propre = (t, n) => String(t || "").replace(/[\u0000-\u001f\u007f§<>]/g, "").trim().slice(0, n);
  /** Les composants envoyés par le mod ({ "minecraft:damage": "12" }), vérifiés et rangés ; null s'il n'y en a pas. */
  function composants(c) {
    if (!c || typeof c !== "object" || !Object.keys(c).length) return null;
    const r = {};
    for (const k of Object.keys(c).sort()) {
      if (!COMPOSANTS.has(k)) throw invalide("Le market ne prend pas les coffres remplis, les livres écrits ni les cartes : l'objet reste sur toi.");
      const v = String(c[k]);
      if (v.length > 1500 || !nbtEntier(v)) throw invalide("Cet objet est trop particulier pour le market.");
      r[k] = v;
    }
    return r;
  }
  /** L'objet décrit par le mod ({ objet: "minecraft:…", nom, comp, details }) ; un nouveau est gardé au premier dépôt. */
  function objetRecu(corps) {
    const jeu = String(corps.objet);
    const comp = composants(corps.comp);
    if (INTERDITS.test(jeu)) throw invalide("Cet objet ne se vend pas sur le market.");
    const id = comp ? "u:" + crypto.createHash("sha1").update(jeu + JSON.stringify(comp)).digest("hex").slice(0, 14) : jeu;
    const x = connu(id);
    const nom = propre(corps.nom, 48);
    if (x) {
      // un nom écrit d'après l'identifiant laisse la place au vrai nom, dès qu'on le connaît
      if (x.nomAuto && nom) {
        x.nom = nom;
        delete x.nomAuto;
      }
      return x;
    }
    if (!ID_JEU.test(jeu)) throw invalide("Cet objet n'existe pas.");
    const auto = jeu.split(":")[1].replace(/[_/]/g, " ");
    const n = { id, jeu, nom: nom || auto[0].toUpperCase() + auto.slice(1), cat: "autres" };
    if (!nom) n.nomAuto = true;
    if (comp) {
      n.comp = comp;
      n.details = (Array.isArray(corps.details) ? corps.details : []).slice(0, 12).map((d) => propre(d, 40)).filter(Boolean);
    }
    return n;
  }
  /** À faire quand l'objet entre vraiment au market. */
  const garder = (x) => {
    if (x.cat === "autres" && !connu(x.id)) donnees.objets[x.id] = x;
  };
  const entier = (v, min, max, nom) => {
    const n = Math.trunc(Number(v));
    if (!Number.isFinite(n) || n < min || n > max) throw invalide(`${nom} : un nombre entier de ${min} à ${max}.`);
    return n;
  };
  const depotDe = (uuid) => (donnees.depots[uuid] = donnees.depots[uuid] || {});
  const ajouterAuDepot = (uuid, id, n) => {
    const d = depotDe(uuid);
    d[id] = (d[id] || 0) + n;
    if (d[id] <= 0) delete d[id];
  };
  const actives = () => donnees.annonces.filter((a) => a.reste > 0);
  const ouvertes = () => donnees.encheres.filter((e) => !e.close);
  const compteAnnonces = (uuid) => actives().filter((a) => a.vendeur === uuid).length + ouvertes().filter((e) => e.vendeur === uuid).length;
  const mouvement = (uuid, type, montant) => {
    const v = voteDe(uuid);
    v.points += montant;
    v.atm = [...(v.atm || []), { type, montant, quand: Date.now() }].slice(-30);
  };
  const prevenir = (uuid, titre, texte) => {
    const c = compteParUuid(uuid);
    if (c && progression) progression.notifier(c, "market", titre, texte, "#market?v=encheres");
  };
  /** La taxe sur un montant, arrondie au plus proche : une vente de quelques jetons n'est pas
   *  mangée entière (avant, l'arrondi au-dessus prenait 1 jeton sur 1). */
  const taxeSur = (montant, pourcent) => Math.round((montant * pourcent) / 100);
  const taxePour = (uuid) => {
    const c = compteParUuid(uuid);
    return c ? taxeDe(c) : TAXE;
  };

  /** Les chiffres d'un objet : dernier prix, prix moyen des 24 h, volume, offres, prix le plus bas. */
  function chiffres(x) {
    const ventes = donnees.ventes.filter((v) => v.objet === x.id);
    const t = Date.now();
    const jour = ventes.filter((v) => t - v.quand < 86400000);
    const avant = ventes.filter((v) => t - v.quand >= 86400000);
    const offres = actives().filter((a) => a.objet === x.id);
    const moyenne = (l) => (l.length ? l.reduce((s, v) => s + v.prix * v.quantite, 0) / l.reduce((s, v) => s + v.quantite, 0) : null);
    const dernier = ventes.length ? ventes[ventes.length - 1].prix : null;
    const reference = avant.length ? avant[avant.length - 1].prix : null;
    const { comp, nomAuto, ...public_ } = x;
    return {
      ...public_,
      dernier,
      moyenne24h: moyenne(jour) === null ? null : Math.round(moyenne(jour) * 10) / 10,
      variation24h: dernier !== null && reference ? Math.round(((dernier - reference) / reference) * 1000) / 10 : null,
      volume24h: jour.reduce((s, v) => s + v.quantite, 0),
      ventes: ventes.length,
      offres: offres.reduce((s, a) => s + a.reste, 0),
      annonces: offres.length,
      plusBas: offres.length ? Math.min(...offres.map((a) => a.prix)) : null,
    };
  }
  const nomDe = (id) => (connu(id) || { nom: id }).nom;
  const vueAnnonce = (a, moi) => ({ id: a.id, objet: a.objet, nom: nomDe(a.objet), vendeur: a.pseudo, prix: a.prix, reste: a.reste, quantite: a.quantite, quand: a.quand, aMoi: !!moi && a.vendeur === moi.uuid });

  /** Les objets hors de la liste : ceux qui sont en vente, ou qui se sont vendus (pas les objets uniques). */
  function horsListe() {
    const enVente = new Set(actives().map((a) => a.objet));
    const vendus = new Set(donnees.ventes.map((v) => v.objet));
    const l = new Map([...BOUTIQUE.filter((b) => !parId.has(b.id)).map((b) => [b.id, { id: b.id, jeu: b.jeu, nom: b.nom, cat: "autres" }]), ...Object.entries(donnees.objets)]);
    return [...l.values()].filter((x) => enVente.has(x.id) || (vendus.has(x.id) && !x.comp));
  }

  /** Le prix de l'admin shop : le prix de base, ou 3 fois le prix moyen du market sur 7 jours s'il est plus haut. */
  function prixBoutique(b) {
    const ventes = donnees.ventes.filter((v) => v.objet === b.id && Date.now() - v.quand < 7 * 86400000);
    const n = ventes.reduce((s, v) => s + v.quantite, 0);
    const moyenne = n ? ventes.reduce((s, v) => s + v.prix * v.quantite, 0) / n : 0;
    return Math.max(b.prix, Math.ceil(moyenne * BOUTIQUE_FOIS));
  }

  // ───── les enchères ─────
  const miseMini = (e) => (e.offre ? Math.min(MISE_MAX, e.offre.montant + Math.max(1, Math.ceil((e.offre.montant * HAUSSE) / 100))) : e.depart);
  function vueEnchere(e, moi) {
    const x = connu(e.objet) || { nom: e.objet, jeu: "" };
    return {
      id: e.id, objet: e.objet, jeu: x.jeu, nom: x.nom, details: x.details || [], quantite: e.quantite, vendeur: e.pseudo, depart: e.depart,
      mise: e.offre ? e.offre.montant : null, meneur: e.offre ? e.offre.pseudo : null, mises: e.mises, mini: miseMini(e),
      fin: e.fin, restant: Math.max(0, e.fin - Date.now()),
      aMoi: !!moi && e.vendeur === moi.uuid, jeMene: !!moi && !!e.offre && e.offre.uuid === moi.uuid,
    };
  }
  /** Finit les enchères arrivées à leur terme : le lot au gagnant (ou au vendeur), les jetons au vendeur. */
  function clore() {
    const finies = ouvertes().filter((e) => e.fin <= Date.now());
    for (const e of finies) {
      e.close = Date.now();
      const lot = `${e.quantite} × ${nomDe(e.objet)}`;
      if (!e.offre) {
        e.issue = "invendue";
        ajouterAuDepot(e.vendeur, e.objet, e.quantite);
        prevenir(e.vendeur, "Enchère terminée", `Personne n'a misé sur ${lot} : le lot est revenu dans ton dépôt.`);
        continue;
      }
      e.issue = "vendue";
      e.recu = e.offre.montant - taxeSur(e.offre.montant, taxePour(e.vendeur));
      mouvement(e.vendeur, "enchere-vente", e.recu);
      ajouterAuDepot(e.offre.uuid, e.objet, e.quantite);
      prevenir(e.vendeur, "Enchère vendue 🪙", `${e.offre.pseudo} remporte ${lot} : +${e.recu} jetons.`);
      prevenir(e.offre.uuid, "Enchère remportée 🎉", `${lot} pour ${e.offre.montant} jetons : le lot est dans ton dépôt.`);
    }
    if (!finies.length) return;
    // on garde les dernières enchères finies, et toutes celles en cours
    const closes = donnees.encheres.filter((e) => e.close);
    if (closes.length > ENCHERES_GARDEES) {
      const trop = new Set(closes.slice(0, closes.length - ENCHERES_GARDEES));
      donnees.encheres = donnees.encheres.filter((e) => !trop.has(e));
    }
    sauver();
    sauverVotes();
  }
  setInterval(clore, 5000).unref();

  /** Vérifie et publie une annonce ou une enchère ; `prendre` retire les objets de là où ils sont. */
  function publier(moi, x, corps, quantite, prendre) {
    if (compteAnnonces(moi.uuid) >= ANNONCES_MAX) throw interdit(`Tu as déjà ${ANNONCES_MAX} annonces en cours : retires-en une d'abord.`);
    const commun = { id: crypto.randomBytes(6).toString("hex"), objet: x.id, vendeur: moi.uuid, pseudo: moi.pseudo, quantite, quand: Date.now() };
    if (corps.mode === "enchere") {
      const depart = entier(corps.depart, 1, MISE_MAX, "Mise de départ");
      const duree = Number(corps.duree);
      if (!DUREES.includes(duree)) throw invalide("Durée : 1 h, 6 h, 24 h ou 3 jours.");
      prendre();
      garder(x);
      const e = { ...commun, depart, fin: Date.now() + duree * 3600000, offre: null, mises: 0 };
      donnees.encheres.push(e);
      sauver();
      return { enchere: vueEnchere(e, moi), message: `Aux enchères : ${quantite} × ${x.nom}, à partir de ${depart} jetons.` };
    }
    const prix = entier(corps.prix, 1, PRIX_MAX, "Prix par objet");
    prendre();
    garder(x);
    const a = { ...commun, prix, reste: quantite };
    donnees.annonces.push(a);
    sauver();
    return { annonce: vueAnnonce(a, moi), message: `En vente : ${quantite} × ${x.nom} à ${prix} jetons.` };
  }
  const moiPeutEtre = (req) => {
    try {
      return req.headers["authorization"] ? joueurConnecte(req) : null;
    } catch {
      return null;
    }
  };

  const routes = {
    // ───── pour tout le monde ─────
    "GET /api/market/objets": async () => ({ taxe: TAXE, categories: CATEGORIES, objets: [...OBJETS, ...horsListe()].map(chiffres) }),
    "GET /api/market/objet": async (req, corps, url) => {
      const x = objet(url.searchParams.get("id"));
      const moi = moiPeutEtre(req);
      const ventes = donnees.ventes.filter((v) => v.objet === x.id);
      return {
        objet: chiffres(x),
        taxe: TAXE,
        // les offres, de la moins chère à la plus chère (à prix égal, la plus ancienne d'abord)
        offres: actives().filter((a) => a.objet === x.id).sort((a, b) => a.prix - b.prix || a.quand - b.quand).slice(0, 50).map((a) => vueAnnonce(a, moi)),
        // chaque vente : son prix par objet et sa quantité, dans le temps (la courbe)
        historique: ventes.slice(-1000).map((v) => ({ quand: v.quand, prix: v.prix, quantite: v.quantite })),
        dernieres: ventes.slice(-15).reverse().map((v) => ({ quand: v.quand, prix: v.prix, quantite: v.quantite, vendeur: v.vendeurPseudo, acheteur: v.acheteurPseudo })),
        moi: moi ? { jetons: voteDe(moi.uuid).points, enDepot: depotDe(moi.uuid)[x.id] || 0 } : null,
      };
    },

    // ───── mon market : mon dépôt, mes annonces, mes ventes et achats ─────
    "GET /api/market/moi": async (req) => {
      const moi = joueurConnecte(req);
      clore();
      const d = depotDe(moi.uuid);
      const mois = Date.now() - 30 * 86400000;
      const finies = donnees.encheres.filter((e) => e.issue === "vendue" && (e.vendeur === moi.uuid || e.offre.uuid === moi.uuid));
      return {
        jetons: voteDe(moi.uuid).points,
        depot: Object.entries(d).map(([id, n]) => { const { comp, nomAuto, ...x } = connu(id) || { id, jeu: "", nom: id }; return { ...x, vendable: !!connu(id), quantite: n }; }).sort((a, b) => a.nom.localeCompare(b.nom)),
        annonces: actives().filter((a) => a.vendeur === moi.uuid).map((a) => vueAnnonce(a, moi)),
        ventes: donnees.ventes.filter((v) => v.vendeur === moi.uuid).slice(-30).reverse().map((v) => ({ objet: v.objet, nom: nomDe(v.objet), prix: v.prix, quantite: v.quantite, quand: v.quand, avec: v.acheteurPseudo, recu: v.recu })),
        // mes enchères en cours, celles où j'ai misé, et les dernières finies
        encheres: ouvertes().filter((e) => e.vendeur === moi.uuid).map((e) => vueEnchere(e, moi)),
        mises: ouvertes().filter((e) => e.offre && e.offre.uuid === moi.uuid).map((e) => vueEnchere(e, moi)),
        encheresFinies: finies.slice(-30).reverse().map((e) => ({ objet: e.objet, nom: nomDe(e.objet), quantite: e.quantite, quand: e.close, vendue: e.vendeur === moi.uuid, montant: e.vendeur === moi.uuid ? e.recu : -e.offre.montant, avec: e.vendeur === moi.uuid ? e.offre.pseudo : e.pseudo })),
        boutique: donnees.boutique.filter((v) => v.acheteur === moi.uuid).slice(-30).reverse().map((v) => ({ objet: v.objet, nom: (connu(v.objet) || { nom: v.objet }).nom, prix: v.prix, quantite: v.quantite, quand: v.quand })),
        achats: donnees.ventes.filter((v) => v.acheteur === moi.uuid).slice(-30).reverse().map((v) => ({ objet: v.objet, nom: nomDe(v.objet), prix: v.prix, quantite: v.quantite, quand: v.quand, avec: v.vendeurPseudo })),
        // les jetons gagnés et dépensés sur le market et à l'admin shop, en 30 jours
        bilan30j: {
          gagne: donnees.ventes.filter((v) => v.vendeur === moi.uuid && v.quand > mois).reduce((s, v) => s + v.recu, 0) + finies.filter((e) => e.vendeur === moi.uuid && e.close > mois).reduce((s, e) => s + e.recu, 0),
          depense: [...donnees.ventes, ...donnees.boutique].filter((v) => v.acheteur === moi.uuid && v.quand > mois).reduce((s, v) => s + v.prix * v.quantite, 0) + finies.filter((e) => e.offre.uuid === moi.uuid && e.close > mois).reduce((s, e) => s + e.offre.montant, 0),
        },
        annoncesMax: ANNONCES_MAX,
        taxe: taxeDe(moi),
        taxeBase: TAXE,
      };
    },
    // Mettre en vente depuis son dépôt ({ objet, quantite, prix } : prix par objet, en jetons ;
    // ou { objet, quantite, mode: "enchere", depart, duree } : un lot aux enchères, durée en heures)
    "POST /api/market/vendre": async (req, corps) => {
      const moi = joueurConnecte(req);
      const x = objet(corps.objet);
      const quantite = entier(corps.quantite, 1, QUANTITE_MAX, "Quantité");
      const dispo = depotDe(moi.uuid)[x.id] || 0;
      if (dispo < quantite) throw interdit(dispo ? `Tu n'as que ${dispo} × ${x.nom} dans ton dépôt.` : `Tu n'as pas de ${x.nom} dans ton dépôt.`);
      return publier(moi, x, corps, quantite, () => ajouterAuDepot(moi.uuid, x.id, -quantite));
    },
    // Retirer son annonce : ce qui n'est pas vendu revient dans le dépôt
    "POST /api/market/retirer": async (req, corps) => {
      const moi = joueurConnecte(req);
      const a = donnees.annonces.find((x) => x.id === corps.id && x.reste > 0);
      if (!a) throw introuvable("Cette annonce n'existe plus.");
      if (a.vendeur !== moi.uuid) throw interdit("Ce n'est pas ton annonce.");
      ajouterAuDepot(moi.uuid, a.objet, a.reste);
      a.reste = 0;
      a.retiree = Date.now();
      sauver();
      return { ok: true };
    },
    // Acheter tout ou partie d'une annonce ({ id, quantite })
    "POST /api/market/acheter": async (req, corps) => {
      const moi = joueurConnecte(req);
      const a = donnees.annonces.find((x) => x.id === corps.id && x.reste > 0);
      if (!a) throw introuvable("Cette annonce vient d'être vendue ou retirée.");
      if (a.vendeur === moi.uuid) throw interdit("C'est ton annonce : retire-la plutôt.");
      const quantite = entier(corps.quantite, 1, a.reste, "Quantité");
      const total = a.prix * quantite;
      const v = voteDe(moi.uuid);
      if (v.points < total) throw interdit(`Il te faut ${total} jetons (tu en as ${v.points}).`);
      const vendeur = compteParUuid(a.vendeur);
      // la taxe baisse pour les grades et le Club (soutien.js)
      const taxe = taxeSur(total, taxeDe(vendeur));
      v.points -= total;
      v.atm = [...(v.atm || []), { type: "market-achat", montant: -total, quand: Date.now() }].slice(-30);
      const vv = voteDe(a.vendeur);
      vv.points += total - taxe;
      vv.atm = [...(vv.atm || []), { type: "market-vente", montant: total - taxe, quand: Date.now() }].slice(-30);
      a.reste -= quantite;
      ajouterAuDepot(moi.uuid, a.objet, quantite);
      const x = connu(a.objet);
      donnees.ventes.push({ objet: a.objet, prix: a.prix, quantite, quand: Date.now(), vendeur: a.vendeur, vendeurPseudo: a.pseudo, acheteur: moi.uuid, acheteurPseudo: moi.pseudo, recu: total - taxe });
      if (donnees.ventes.length > VENTES_GARDEES) donnees.ventes.splice(0, donnees.ventes.length - VENTES_GARDEES);
      sauver();
      sauverVotes();
      if (vendeur && progression) progression.notifier(vendeur, "market", "Vente sur le market 🪙", `${moi.pseudo} t'a acheté ${quantite} × ${x ? x.nom : a.objet} : +${total - taxe} jetons.`, "#market");
      return { achete: quantite, paye: total, jetons: v.points, enDepot: depotDe(moi.uuid)[a.objet] };
    },

    // ───── les enchères ─────
    "GET /api/market/encheres": async (req) => {
      clore();
      const moi = moiPeutEtre(req);
      return { encheres: ouvertes().sort((a, b) => a.fin - b.fin).map((e) => vueEnchere(e, moi)), durees: DUREES, taxe: moi ? taxeDe(moi) : TAXE, jetons: moi ? voteDe(moi.uuid).points : null };
    },
    // { id, montant } : la mise sur tout le lot ; ses jetons sont retenus, ceux du précédent lui sont rendus
    "POST /api/market/encherir": async (req, corps) => {
      const moi = joueurConnecte(req);
      clore();
      const e = ouvertes().find((x) => x.id === corps.id);
      if (!e) throw introuvable("Cette enchère est terminée.");
      if (e.vendeur === moi.uuid) throw interdit("C'est ton enchère.");
      const montant = entier(corps.montant, 1, MISE_MAX, "Mise");
      const mini = miseMini(e);
      if (montant < mini || (e.offre && montant <= e.offre.montant)) throw interdit(`La mise minimale est maintenant de ${mini} jetons.`);
      const avant = e.offre;
      const deja = avant && avant.uuid === moi.uuid ? avant.montant : 0;
      const v = voteDe(moi.uuid);
      if (v.points < montant - deja) throw interdit(`Il te faut ${montant - deja} jetons (tu en as ${v.points}).`);
      mouvement(moi.uuid, "enchere-mise", -(montant - deja));
      if (avant && !deja) {
        mouvement(avant.uuid, "enchere-rendue", avant.montant);
        prevenir(avant.uuid, "Tu n'es plus en tête", `${moi.pseudo} a misé ${montant} jetons sur ${e.quantite} × ${nomDe(e.objet)}. Tes ${avant.montant} jetons te sont rendus.`);
      }
      e.offre = { uuid: moi.uuid, pseudo: moi.pseudo, montant, quand: Date.now() };
      e.mises++;
      e.fin = Math.max(e.fin, Date.now() + PROLONGATION);
      sauver();
      sauverVotes();
      return { enchere: vueEnchere(e, moi), jetons: v.points };
    },
    // Retirer son enchère, tant que personne n'a misé
    "POST /api/market/encheres/retirer": async (req, corps) => {
      const moi = joueurConnecte(req);
      clore();
      const e = ouvertes().find((x) => x.id === corps.id);
      if (!e) throw introuvable("Cette enchère est terminée.");
      if (e.vendeur !== moi.uuid) throw interdit("Ce n'est pas ton enchère.");
      if (e.offre) throw interdit("Un joueur a déjà misé : l'enchère va à son terme.");
      ajouterAuDepot(moi.uuid, e.objet, e.quantite);
      e.close = Date.now();
      e.issue = "retiree";
      sauver();
      return { ok: true };
    },

    // ───── l'admin shop : vendu par le serveur, sans limite de stock ─────
    "GET /api/market/boutique": async () => ({ rayons: RAYONS, objets: BOUTIQUE.map((b) => ({ ...b, prix: prixBoutique(b), moyenne24h: parId.has(b.id) ? chiffres(parId.get(b.id)).moyenne24h : null })) }),
    // { objet, quantite, prix } : prix = celui que le joueur a vu ; s'il a changé, on refuse
    "POST /api/market/boutique/acheter": async (req, corps) => {
      const moi = joueurConnecte(req);
      const b = boutiqueParId.get(String(corps.objet));
      if (!b) throw invalide("L'admin shop ne vend pas cet objet.");
      const quantite = entier(corps.quantite, 1, QUANTITE_MAX, "Quantité");
      const prix = prixBoutique(b);
      if (Number(corps.prix) !== prix) throw interdit(`Le prix vient de changer : ${prix} jetons l'unité.`);
      const total = prix * quantite;
      const v = voteDe(moi.uuid);
      if (v.points < total) throw interdit(`Il te faut ${total} jetons (tu en as ${v.points}).`);
      v.points -= total;
      v.atm = [...(v.atm || []), { type: "market-boutique", montant: -total, quand: Date.now() }].slice(-30);
      ajouterAuDepot(moi.uuid, b.id, quantite);
      donnees.boutique.push({ objet: b.id, prix, quantite, quand: Date.now(), acheteur: moi.uuid });
      if (donnees.boutique.length > VENTES_GARDEES) donnees.boutique.splice(0, donnees.boutique.length - VENTES_GARDEES);
      sauver();
      sauverVotes();
      return { achete: quantite, paye: total, jetons: v.points, enDepot: depotDe(moi.uuid)[b.id] };
    },

    // ───── pour le mod du jeu (SparnaCraft Market, Horizon) : des phrases toutes prêtes ─────
    "GET /api/market/jeu/depot": async (req) => {
      const moi = joueurConnecte(req);
      const lignes = Object.entries(depotDe(moi.uuid)).map(([id, n]) => {
        const x = connu(id);
        return x ? `${n} × ${x.nom} (${x.jeu})` : `${n} × ${id}`;
      });
      return { message: lignes.length ? `Ton dépôt : ${lignes.join(", ")}.` : "Ton dépôt est vide. Prends des objets en main et tape /market envoyer." };
    },
    // { objet: "minecraft:diamond", nom, comp, details, quantite } : le mod a déjà retiré ces objets de l'inventaire
    "POST /api/market/jeu/envoyer": async (req, corps) => {
      const moi = joueurConnecte(req);
      const q = entier(corps.quantite, 1, QUANTITE_MAX, "Quantité");
      const x = objetRecu(corps);
      garder(x);
      ajouterAuDepot(moi.uuid, x.id, q);
      sauver();
      return { message: `Envoyé : ${q} × ${x.nom} (${depotDe(moi.uuid)[x.id]} en dépôt).` };
    },
    // Vendre directement depuis l'inventaire : comme envoyer, puis comme vendre ; un refus rend les objets en jeu
    "POST /api/market/jeu/vendre": async (req, corps) => {
      const moi = joueurConnecte(req);
      const q = entier(corps.quantite, 1, QUANTITE_MAX, "Quantité");
      return { message: publier(moi, objetRecu(corps), corps, q, () => {}).message };
    },
    // { objet, quantite } : retirés du dépôt ici, puis le mod les donne au joueur
    "POST /api/market/jeu/reprendre": async (req, corps) => {
      const moi = joueurConnecte(req);
      const q = entier(corps.quantite, 1, QUANTITE_MAX, "Quantité");
      const x = connu(String(corps.objet));
      if (!x) throw invalide("Cet objet n'est pas dans ton dépôt.");
      const dispo = depotDe(moi.uuid)[x.id] || 0;
      if (dispo < q) throw invalide(dispo ? `Tu n'as que ${dispo} × ${x.nom} dans ton dépôt.` : `Tu n'as pas de ${x.nom} dans ton dépôt.`);
      const r = deposer(moi, x.id, -q);
      return { message: `Repris : ${q} × ${r.objet.nom} (${r.quantite} en dépôt).`, jeu: r.objet.jeu, comp: r.objet.comp || null, nom: r.objet.nom, details: r.objet.details || [] };
    },
  };

  /** Pour le panneau et, plus tard, le mod : mettre des objets dans le dépôt d'un joueur (n < 0 : en retirer). */
  function deposer(compte, id, n) {
    const q = Math.trunc(Number(n));
    const x = objet(id);
    if (!q || Math.abs(q) > QUANTITE_MAX) throw invalide(`Une quantité de 1 à ${QUANTITE_MAX} (négative pour en retirer).`);
    const avant = depotDe(compte.uuid)[x.id] || 0;
    if (avant + q < 0) throw invalide(`Il n'a que ${avant} × ${x.nom} dans son dépôt.`);
    ajouterAuDepot(compte.uuid, x.id, q);
    sauver();
    return { objet: x, quantite: depotDe(compte.uuid)[x.id] || 0 };
  }
  // au démarrage, on oublie les objets hors liste qui ne sont plus nulle part
  const utiles = new Set([...Object.values(donnees.depots).flatMap((d) => Object.keys(d)), ...[...donnees.annonces, ...donnees.encheres, ...donnees.ventes].map((v) => v.objet)]);
  for (const id of Object.keys(donnees.objets)) if (!utiles.has(id)) delete donnees.objets[id];

  // l'identifiant du dépôt d'un objet neuf du jeu (« minecraft:wheat » -> « v:ble ») : pour les contrats des entreprises
  const idPourJeu = (jeu) => (connu(jeu) || { id: jeu }).id;
  return { routes, deposer, OBJETS, BOUTIQUE, idPourJeu, depotDe: (c) => ({ ...depotDe(c.uuid) }) };
}

module.exports = { creer, OBJETS, TAXE };
