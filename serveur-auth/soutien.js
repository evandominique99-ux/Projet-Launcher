// Soutenir SparnaCraft : le Club SparnaCraft (abonnement mensuel), les grades (un an), les bundles de
// cosmétiques exclusifs et les Étoiles, payés en euros.
//
// Rien ne se vend qui donne un objet ou des jetons. Les grades et le Club donnent du style (badge,
// cosmétiques, coffres de cosmétiques, Étoiles) et des remises : moins cher sur les cosmétiques en
// jetons, une taxe plus basse sur les ventes du market. L'argent sert à payer le serveur (50 à 100 €
// par mois), sans bénéfice.
//
// Paiement : Stripe Checkout, en paiement unique ou en abonnement pour le Club (carte bancaire, PayPal, Apple Pay et Google Pay, selon ce qui est
// activé dans le tableau de bord Stripe). Clés dans donnees/paiements.json (jamais dans le code) :
//   { "stripe": { "cle": "sk_test_… ou sk_live_…" }, "urlSite": "https://…" }
// Sans clé, les offres s'affichent avec « bientôt » et l'équipe peut livrer une commande à la main
// (panneau). Au retour de Stripe, le serveur relit la session chez Stripe (payée ou non) avant de
// livrer : une adresse de retour forgée ne livre rien. Une commande n'est livrée qu'une fois.
"use strict";

const crypto = require("crypto");

/** Les grades : un an. L'offre du milieu est la plus avantageuse (et mise en avant). */
const GRADES = [
  {
    id: "eclaireur", nom: "Éclaireur", prix: 1299, niveau: 1, couleur: "#7FE3FF",
    resume: "Pour donner un coup de main.",
    etoiles: 300, emplacements: 1, choix: 0, rareteMax: null, cosmetiques: ["casquette-eclaireur"], remise: 5, taxe: 4, tours: 0,
    coffres: [{ rarete: "rare", n: 1, jours: 14 }],
    avantages: ["Badge Éclaireur sur le site et en jeu", "−5 % sur les cosmétiques en jetons", "Taxe du market à 4 % (au lieu de 5 %)", "La Casquette de l'Éclaireur (épique, exclusive)", "300 Étoiles", "1 coffre rare tous les 15 jours", "+1 emplacement de coffre"],
  },
  {
    id: "aeronaute", nom: "Aéronaute", prix: 1999, niveau: 2, couleur: "#9DBBFF", vedette: true,
    resume: "Le préféré des joueurs : tout l'essentiel, et bien plus.",
    etoiles: 1200, emplacements: 2, express: true, choix: 2, rareteMax: "epique", cosmetiques: ["chapeau-aeronaute", "sac-helice-aeronaute", "mecene", "fondateur"], remise: 10, taxe: 3, tours: 3,
    coffres: [{ rarete: "epique", n: 1, jours: 14 }, { rarete: "legendaire", n: 1, jours: 30 }],
    avantages: ["Badge Aéronaute sur le site et en jeu", "−10 % sur les cosmétiques en jetons", "Taxe du market à 3 %", "1 200 Étoiles", "3 tours de loterie en plus chaque mois", "Le Chapeau et le Sac-hélice de l'Aéronaute, les capes Mécène et Étoile royale (exclusifs)", "2 cosmétiques au choix (jusqu'à épique)", "1 coffre épique tous les 15 jours + 1 légendaire chaque mois", "+2 emplacements de coffre", "Coffres ouverts 2 fois plus vite, toute l'année"],
  },
  {
    id: "commandant", nom: "Commandant", prix: 2999, niveau: 3, couleur: "#F2C14E",
    resume: "Pour ceux qui veulent tout.",
    etoiles: 2000, emplacements: 3, express: true, choix: 3, rareteMax: "legendaire", cosmetiques: ["couronne-commandant", "casquette-eclaireur", "chapeau-aeronaute", "sac-helice-aeronaute", "mecene", "fondateur", "legende", "or"], remise: 15, taxe: 2.5, tours: 5,
    coffres: [{ rarete: "epique", n: 1, jours: 7 }, { rarete: "legendaire", n: 1, jours: 14 }, { rarete: "mythique", n: 1, jours: 90 }],
    avantages: ["Tout ce qu'a l'Aéronaute", "−15 % sur les cosmétiques en jetons", "Taxe du market à 2,5 %", "2 000 Étoiles", "5 tours de loterie en plus chaque mois", "La Couronne du Commandant, la cape Souverain et les Ailes d'or (mythiques)", "La Casquette de l'Éclaireur en plus", "3 cosmétiques au choix (jusqu'à légendaire)", "1 coffre épique chaque semaine, 1 légendaire tous les 15 jours, 1 mythique tous les 3 mois", "+3 emplacements de coffre"],
  },
];
/** Le Club SparnaCraft : un abonnement mensuel, résiliable à tout moment. Le plus d'avantages. */
const CLUB = {
  id: "club", nom: "Club SparnaCraft", prix: 599, niveau: 4, couleur: "#2A6BFF", mensuelPaye: true,
  resume: "Le plus d'avantages de SparnaCraft, renouvelés chaque mois, pour le prix d'un café.",
  titre: "Sparnacraftien", etoiles: 500, emplacements: 4, express: true, cosmetiques: ["cape-club", "couronne-club", "sac-club"], remise: 20, taxe: 1.5, tours: 10,
  // les coffres offerts : chaque semaine, tous les 15 jours, et le mythique du mois à partir du 3e mois
  coffres: [{ rarete: "epique", n: 1, jours: 7 }, { rarete: "legendaire", n: 1, jours: 14 }, { rarete: "mythique", n: 1, jours: 30, apresJours: 60 }],
  // la fidélité : ce que gagnent ceux qui restent (les pièces gagnées restent même après le Club)
  fidelite: [
    { mois: 2, cosmetique: "cape-club", texte: "La Cape du Club est à toi pour toujours" },
    { mois: 3, texte: "1 coffre mythique chaque mois en plus" },
    { mois: 4, cosmetique: "couronne-club", texte: "Le Drone-rouage est à toi pour toujours" },
    { mois: 6, cosmetique: "sac-club", texte: "Le Réacteur du Club est à toi pour toujours" },
    { mois: 12, etoiles: 2000, texte: "2 000 Étoiles pour fêter ton année au Club" },
  ],
  avantages: [
    "Le titre Sparnacraftien et son badge animé, sur le site et en jeu",
    "La Cape, le Drone-rouage et le Réacteur du Club (mythiques, à toi pour toujours en restant)",
    "−20 % sur tous les cosmétiques en jetons",
    "Taxe du market à 1,5 % seulement",
    "500 Étoiles chaque mois",
    "1 coffre épique chaque semaine et 1 légendaire tous les 15 jours",
    "10 tours de loterie en plus chaque mois",
    "+4 emplacements de coffre et coffres ouverts 2 fois plus vite",
    "Sans engagement : tu arrêtes quand tu veux",
  ],
};
/** Les bundles : trois ou quatre cosmétiques exclusifs, qu'on ne trouve qu'ici (ni coffres, ni loterie, ni jetons). */
const PACKS = [
// bonus : ce qui vient en plus des trois pièces (des Étoiles, des coffres de cosmétiques)
  { id: "pack-corsaire", nom: "Bundle Corsaire des nuages", prix: 199, couleur: "#3C5FA8", cosmetiques: ["tricorne-nuages", "cape-corsaire", "coffre-corsaire", "dirigeable-poche"], bonus: { etoiles: 150, coffres: [{ rarete: "epique", n: 1 }] } },
  { id: "pack-forge", nom: "Bundle Forge de braise", prix: 199, couleur: "#FF6A1A", cosmetiques: ["casque-forgeron", "cape-braise", "marteau-braise", "couronne-globe"], bonus: { etoiles: 150, coffres: [{ rarete: "epique", n: 1 }] } },
  { id: "pack-brumes", nom: "Bundle Lanterne des brumes", prix: 149, couleur: "#9C7AE0", cosmetiques: ["chapeau-veilleur", "cape-brumes", "lanterne-brumes", "haut-de-forme-diplomate"], bonus: { etoiles: 100, coffres: [{ rarete: "rare", n: 2 }] } },
  { id: "pack-givre", nom: "Bundle Givre éternel", prix: 249, couleur: "#7FC8F0", cosmetiques: ["diademe-givre", "cape-givre", "ailes-cristal"], bonus: { etoiles: 250, coffres: [{ rarete: "legendaire", n: 1 }] } },
];
/** Les quatre bundles d'un coup, moins cher : tous leurs bonus, et un coffre mythique en plus. */
const COLLECTION = {
  id: "pack-collection", nom: "Collection complète", prix: 549, couleur: "#F2C14E", collection: true,
  cosmetiques: PACKS.flatMap((p) => p.cosmetiques),
  // les pièces montrées sur sa carte : la première de chaque bundle
  vitrine: PACKS.map((p) => p.cosmetiques[0]),
  bonus: { etoiles: PACKS.reduce((n, p) => n + p.bonus.etoiles, 0), coffres: [...PACKS.flatMap((p) => p.bonus.coffres), { rarete: "mythique", n: 1 }] },
};
PACKS.push(COLLECTION);
/** Les anciens packs (déjà vendus) : gardés pour l'historique des commandes. */
const ANCIENS = [
  { id: "pack-aeronaute", nom: "Pack de l'aéronaute", prix: 199, cosmetiques: ["casquette-capitaine", "lunettes-aeronaute", "dirigeable-poche"] },
  { id: "pack-foret", nom: "Pack de la forêt", prix: 249, cosmetiques: ["bonnet-heros", "ocarina", "bouclier-foret"] },
  { id: "pack-ombre", nom: "Pack de l'ombre", prix: 149, cosmetiques: ["bandeau-ninja", "ninja", "katanas-croises"] },
];
/** Les Étoiles : une monnaie à part, seulement pour les cosmétiques et les styles. */
const ETOILES = [
  { id: "etoiles-500", nom: "500 Étoiles", prix: 299, etoiles: 500 },
  { id: "etoiles-1200", nom: "1 200 Étoiles", prix: 599, etoiles: 1200, bonus: "+20 %" },
  { id: "etoiles-2600", nom: "2 600 Étoiles", prix: 1199, etoiles: 2600, bonus: "+30 %" },
];
/** Le prix d'un cosmétique en Étoiles, selon sa rareté (les exclusifs ne s'achètent pas). */
const PRIX_ETOILES = { commun: 100, rare: 250, epique: 500, legendaire: 1000, mythique: 2000 };
const RARETES = ["commun", "rare", "epique", "legendaire", "mythique"];
const AN_MS = 365 * 86400000;
const JOUR_MS = 86400000;
/** Sans réduction : la taxe normale du market. */
const TAXE_BASE = 5;
const offreDe = (id) => (id === CLUB.id ? CLUB : null) || GRADES.find((g) => g.id === id) || PACKS.find((p) => p.id === id) || ETOILES.find((e) => e.id === id) || ANCIENS.find((p) => p.id === id) || null;
const genreDe = (o) => (o === CLUB ? "club" : GRADES.includes(o) ? "grade" : PACKS.includes(o) || ANCIENS.includes(o) ? "pack" : "etoiles");
const euros = (centimes) => (centimes / 100).toFixed(2).replace(".", ",") + " €";

function creer(o) {
  const { comptes, compteParUuid, cosmetiques, resume, lireJson, ecrireJson, sauverComptes, joueurConnecte, interdit, invalide, introuvable, progression, voteDe, sauverVotes } = o;
  const config = lireJson("paiements.json", {});
  const stripe = config.stripe && config.stripe.cle ? config.stripe.cle : null;
  const commandes = lireJson("commandes.json", []);
  // en mode test de Stripe, les commandes déjà payées l'ont été en test : elles ne comptent ni dans la
  // jauge ni pour les Pionniers (celles d'après sont marquées à la livraison)
  if (stripe && stripe.startsWith("sk_test_")) for (const x of commandes) if (x.livreePar === "stripe") x.test = true;
  const sauver = () => ecrireJson("commandes.json", commandes);
  const moisDe = (t) => new Date(t).toISOString().slice(0, 7);
  // une commande vraiment payée : ni offerte par l'équipe, ni payée en mode test de Stripe
  const payee = (x) => x.livree && x.prix > 0 && !x.test && !String(x.livreePar || "").startsWith("offert");
  // les Pionniers : les 100 premiers comptes qui ont payé, dans l'ordre, une cape qui ne revient jamais
  const PIONNIERS = 100;
  const pionniers = () => {
    const vus = [];
    for (const x of commandes.filter(payee).sort((a, b) => a.livree - b.livree)) if (!vus.includes(x.uuid)) vus.push(x.uuid);
    return vus.slice(0, PIONNIERS);
  };
  const numeroPionnier = (uuid) => { const i = pionniers().indexOf(uuid); return i < 0 ? null : i + 1; };
  /** La cape Pionnier, si ce compte est parmi les 100 premiers et ne l'a pas encore. */
  const pionnier = (c) => {
    const n = numeroPionnier(c.uuid);
    if (!n || !cosmetiques.get("pionnier") || (c.debloques || []).includes("pionnier")) return null;
    debloquer(c, "pionnier");
    return n;
  };

  /** Une requête à l'API de Stripe (corps en formulaire). */
  async function apiStripe(methode, chemin, f) {
    const r = await fetch("https://api.stripe.com/v1/" + chemin, {
      method: methode,
      headers: { Authorization: `Bearer ${stripe}`, ...(f ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
      body: f || undefined,
      signal: AbortSignal.timeout(15000),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error ? d.error.message : "Stripe ne répond pas");
    return d;
  }

  /** Le grade en cours d'un compte (null : aucun, ou expiré). */
  const gradeDe = (c) => {
    const g = c && c.grade && c.grade.fin > Date.now() ? GRADES.find((x) => x.id === c.grade.id) : null;
    return g ? { id: g.id, nom: g.nom, couleur: g.couleur, niveau: g.niveau, fin: c.grade.fin } : null;
  };
  /** Le Club en cours (null : pas membre, ou plus membre). */
  const MOIS_MS = 30 * JOUR_MS;
  /** Le combientième mois d’affilée au Club (1 : le premier). */
  const moisAuClub = (c) => Math.floor((Date.now() - (c.club.debut || Date.now())) / MOIS_MS) + 1;
  const clubDe = (c) => {
    if (!(c && c.club && c.club.fin > Date.now())) return null;
    const mois = moisAuClub(c);
    const prochain = CLUB.fidelite.find((p) => p.mois > mois);
    return {
      id: CLUB.id, nom: CLUB.nom, titre: CLUB.titre, couleur: CLUB.couleur, fin: c.club.fin, resilie: !!c.club.resilie, abonnement: !!c.club.abonnement,
      mois, prochain: prochain ? { ...prochain, quand: c.club.debut + (prochain.mois - 1) * MOIS_MS } : null,
      // ce que l’on perd en partant : les pièces du Club pas encore gagnées pour toujours
      aPerdre: CLUB.cosmetiques.filter((id) => !(c.debloques || []).includes(id)).map((id) => (cosmetiques.get(id) || {}).nom).filter(Boolean),
    };
  };
  /** Les avantages d'un compte : le meilleur de son grade et du Club. */
  function avantages(c) {
    const sources = [gradeDe(c) && GRADES.find((x) => x.id === c.grade.id), clubDe(c) && CLUB].filter(Boolean);
    return {
      remise: Math.max(0, ...sources.map((x) => x.remise || 0)),
      taxe: Math.min(TAXE_BASE, ...sources.map((x) => x.taxe)),
      emplacements: Math.max(0, ...sources.map((x) => x.emplacements || 0)),
      express: sources.some((x) => x.express),
    };
  }
  /** Le prix en jetons d'un cosmétique pour ce compte, sa remise comprise. */
  const prixPour = (c, prix) => Math.max(1, Math.round((prix * (100 - avantages(c).remise)) / 100));
  const debloquer = (c, id) => { c.debloques = [...new Set([...(c.debloques || []), id])]; };
  const nomRarete = (r) => (r === "epique" ? "épique" : r === "legendaire" ? "légendaire" : r);

  /** Donne un mois d'avantages (coffres, Étoiles du Club, tours de loterie). `etat` : c.grade ou c.club. */
  function unMois(c, def, etat) {
    const m = moisDe(Date.now());
    etat.mois = etat.mois || [];
    if (etat.mois.includes(m)) return;
    const rang = etat.mois.length; // le combientième mois
    etat.mois.push(m);
    const recus = [];
    if (def.tours && voteDe) {
      const v = voteDe(c.uuid);
      v.tours = (v.tours || 0) + def.tours;
      if (sauverVotes) sauverVotes();
      recus.push(`${def.tours} tours de loterie`);
    }
    // les Étoiles du Club arrivent chaque mois (celles d'un grade, une fois à l'achat)
    if (def === CLUB && rang > 0) {
      c.etoiles = (c.etoiles || 0) + CLUB.etoiles;
      recus.push(`${CLUB.etoiles} Étoiles`);
    }
    if (recus.length) progression.notifier(c, "soutien", `Ton mois ${def === CLUB ? "au Club" : def.nom} 🎁`, `Merci de soutenir SparnaCraft ! Tu reçois : ${recus.join(", ")}.`, "#boutique");
  }
  /** Les coffres offerts, à la semaine, aux 15 jours ou au mois, comptés depuis le début du grade ou du Club.
   *  etat.coffres : combien de coffres de chaque sorte sont déjà donnés. Au plus 3 d’un coup (serveur arrêté longtemps). */
  function coffresDuSoutien(c, def, etat) {
    const debut = etat.debut || Date.now();
    const neuf = !etat.coffres; // un ancien compte (coffres donnés au mois) : on part de maintenant, sans rattrapage
    etat.coffres = etat.coffres || {};
    const recus = [];
    for (const k of def.coffres || []) {
      const cle = `${k.rarete}-${k.jours}`;
      const depuis = debut + (k.apresJours || 0) * JOUR_MS;
      if (Date.now() < depuis) continue;
      const du = Math.floor((Date.now() - depuis) / (k.jours * JOUR_MS)) + 1; // le premier arrive tout de suite
      if (neuf) { etat.coffres[cle] = du; continue; }
      const n = Math.min(3, du - (etat.coffres[cle] || 0));
      if (n <= 0) continue;
      etat.coffres[cle] = du;
      for (let i = 0; i < n * k.n; i++) progression.donnerCoffre(c, k.rarete, "soutien", true);
      recus.push(`${n * k.n} coffre${n * k.n > 1 ? "s" : ""} ${nomRarete(k.rarete)}${n * k.n > 1 ? "s" : ""}`);
    }
    if (recus.length) progression.notifier(c, "soutien", "Tes coffres offerts 🎁", `Merci de soutenir SparnaCraft ! Tu reçois : ${recus.join(", ")}.`, "#coffres");
  }
  /** Les paliers de fidélité du Club : les pièces gagnées pour toujours, les Étoiles de l’année. */
  function fideliteClub(c) {
    const mois = moisAuClub(c);
    c.club.paliers = c.club.paliers || [];
    for (const p of CLUB.fidelite) {
      if (p.mois > mois || c.club.paliers.includes(p.mois)) continue;
      c.club.paliers.push(p.mois);
      if (p.cosmetique && cosmetiques.get(p.cosmetique)) debloquer(c, p.cosmetique);
      if (p.etoiles) c.etoiles = (c.etoiles || 0) + p.etoiles;
      progression.notifier(c, "soutien", `${p.mois} mois au Club ★`, `Merci de rester ! ${p.texte}.`, "#boutique?vers=st-club");
    }
  }
  function mensuels(c) {
    if (gradeDe(c)) {
      const g = GRADES.find((x) => x.id === c.grade.id);
      unMois(c, g, c.grade);
      coffresDuSoutien(c, g, c.grade);
    }
    if (clubDe(c)) {
      unMois(c, CLUB, c.club);
      coffresDuSoutien(c, CLUB, c.club);
      fideliteClub(c);
      if (CLUB.express) c.express = Math.max(c.express || 0, c.club.fin);
    }
  }

  /** Relit l'abonnement du Club chez Stripe : prolonge le Club à chaque mois payé. */
  async function relireClub(c) {
    if (!stripe || !c.club || !c.club.abonnement) return;
    let s;
    try { s = await apiStripe("GET", "subscriptions/" + encodeURIComponent(c.club.abonnement)); } catch (e) { console.warn("Club : abonnement illisible pour " + c.pseudo + " (" + e.message + ")"); return; }
    const finPeriode = (s.current_period_end || (s.items && s.items.data && s.items.data[0] && s.items.data[0].current_period_end) || 0) * 1000;
    c.club.resilie = !!s.cancel_at_period_end || s.status === "canceled";
    if ((s.status === "active" || s.status === "trialing") && finPeriode > c.club.fin - JOUR_MS) {
      const renouvele = finPeriode > c.club.fin + 2 * JOUR_MS;
      // un jour de marge : le paiement du mois suivant peut prendre quelques heures
      c.club.fin = finPeriode + JOUR_MS;
      if (renouvele) commandes.push({ id: crypto.randomBytes(8).toString("hex"), uuid: c.uuid, pseudo: c.pseudo, offre: CLUB.id, prix: CLUB.prix, quand: Date.now(), livree: Date.now(), livreePar: "stripe", renouvellement: true }), sauver();
    }
    c.club.relu = Date.now();
    mensuels(c);
    sauverComptes();
  }
  setInterval(async () => {
    for (const c of Object.values(comptes)) {
      if (c.club && c.club.abonnement && c.club.fin < Date.now() + 2 * JOUR_MS && !(c.club.relu > Date.now() - 6 * 3600 * 1000)) await relireClub(c);
      if (c.grade || c.club) mensuels(c);
    }
    sauverComptes();
  }, 3600 * 1000).unref();

  /** Les cosmétiques que l'on peut choisir dans un grade : à acheter en jetons, jusqu'à sa rareté. */
  const choixPossibles = (g) => [...cosmetiques.values()].filter((x) => x.acces === "points" && !x.prestige && RARETES.indexOf(x.rarete) <= RARETES.indexOf(g.rareteMax));

  /** Livre une commande payée (une seule fois). */
  function livrer(cmd, par = "paiement") {
    if (cmd.livree) return false;
    const c = compteParUuid(cmd.uuid);
    if (!c) throw introuvable("Le compte de cette commande n'existe plus.");
    const offre = offreDe(cmd.offre);
    const recu = [];
    const genre = genreDe(offre);
    if (genre === "club") {
      // un mois (l'abonnement Stripe le prolonge ensuite chaque mois) ; offert par l'équipe : un mois
      const avant = clubDe(c) ? c.club : null;
      c.club = { debut: avant ? avant.debut : Date.now(), fin: Math.max(Date.now(), avant ? avant.fin : 0) + 31 * JOUR_MS, mois: avant ? avant.mois || [] : [], coffres: avant ? avant.coffres || {} : {}, paliers: avant ? avant.paliers || [] : [], abonnement: cmd.abonnement || (avant && avant.abonnement) || null, client: cmd.client || (avant && avant.client) || null };
      if (!avant) c.etoiles = (c.etoiles || 0) + CLUB.etoiles;
      recu.push("le Club SparnaCraft", `${CLUB.etoiles} Étoiles`);
      mensuels(c);
    } else if (genre === "grade") {
      // un grade plus haut remplace l'ancien ; le même grade est prolongé d'un an
      const avant = c.grade && c.grade.fin > Date.now() ? c.grade : null;
      const debut = avant && avant.id === offre.id ? avant.fin : Date.now();
      // emplacements et ouverture express : le temps du grade (progression.js les lit dans c.grade)
      const meme = avant && avant.id === offre.id;
      c.grade = { id: offre.id, debut: meme ? avant.debut || Date.now() : Date.now(), fin: debut + AN_MS, emplacements: offre.emplacements, mois: meme ? avant.mois || [] : [], coffres: meme ? avant.coffres || {} : {} };
      if (offre.express) c.express = Math.max(c.express || 0, c.grade.fin);
      c.etoiles = (c.etoiles || 0) + offre.etoiles;
      for (const id of [...offre.cosmetiques, ...(cmd.choix || [])]) if (cosmetiques.get(id)) debloquer(c, id);
      recu.push(`le grade ${offre.nom} pour un an`, `${offre.etoiles} Étoiles`);
      mensuels(c);
    } else if (genre === "pack") {
      for (const id of offre.cosmetiques) if (cosmetiques.get(id)) debloquer(c, id);
      recu.push(offre.nom);
      // les bonus du bundle : ses Étoiles et ses coffres
      if (offre.bonus) {
        c.etoiles = (c.etoiles || 0) + (offre.bonus.etoiles || 0);
        if (offre.bonus.etoiles) recu.push(`${offre.bonus.etoiles} Étoiles`);
        for (const k of offre.bonus.coffres || []) {
          for (let i = 0; i < k.n; i++) progression.donnerCoffre(c, k.rarete, "soutien", true);
          recu.push(`${k.n} coffre${k.n > 1 ? "s" : ""} ${nomRarete(k.rarete)}`);
        }
      }
    } else {
      c.etoiles = (c.etoiles || 0) + offre.etoiles;
      recu.push(offre.nom);
    }
    cmd.livree = Date.now();
    cmd.livreePar = par;
    if (par === "stripe" && stripe && stripe.startsWith("sk_test_")) cmd.test = true;
    const n = pionnier(c);
    if (n) recu.push(`la cape Pionnier (n° ${n} sur ${PIONNIERS})`);
    cmd.recu = recu; // pour l'animation « c'est arrivé » sur le site
    sauver();
    sauverComptes();
    progression.notifier(c, "soutien", genre === "club" ? "Bienvenue au Club SparnaCraft ! 💙" : "Merci pour ton soutien ! 💙", `Tu reçois : ${recu.join(", ")}. Grâce à toi, SparnaCraft reste en ligne.`, "#boutique");
    console.log(`Soutien : commande ${cmd.id} (${offre.nom}, ${euros(cmd.prix)}) livrée à ${c.pseudo} (${par})`);
    return true;
  }

  /** Crée la session de paiement Stripe (paiement unique, ou abonnement pour le Club). */
  async function sessionStripe(cmd, offre, moi, req) {
    const base = config.urlSite || `http://${req.headers.host}`;
    const club = offre === CLUB;
    const f = new URLSearchParams();
    f.set("mode", club ? "subscription" : "payment");
    f.set("success_url", `${base}/#boutique?retour=${cmd.id}&session={CHECKOUT_SESSION_ID}`);
    f.set("cancel_url", `${base}/#boutique?annule=1`);
    f.set("client_reference_id", cmd.id);
    f.set("metadata[commande]", cmd.id);
    f.set("metadata[pseudo]", moi.pseudo);
    f.set("line_items[0][quantity]", "1");
    f.set("line_items[0][price_data][currency]", "eur");
    f.set("line_items[0][price_data][unit_amount]", String(offre.prix));
    if (club) f.set("line_items[0][price_data][recurring][interval]", "month");
    f.set("line_items[0][price_data][product_data][name]", `SparnaCraft · ${offre.nom}`);
    f.set("line_items[0][price_data][product_data][description]", club ? "Abonnement mensuel, sans engagement : résiliable à tout moment. Soutient le serveur." : "Soutien au serveur : cosmétiques, style et remises. Aucun objet ni jeton.");
    if (club) f.set("subscription_data[metadata][pseudo]", moi.pseudo);
    if (moi.email) f.set("customer_email", moi.email);
    return apiStripe("POST", "checkout/sessions", f);
  }

  /** Ce qu'une commande livrée a apporté : l'offre, ses cosmétiques (et ceux choisis), le reste en clair. */
  const recapDe = (cmd) => {
    const offre = offreDe(cmd.offre);
    const ids = [...((offre && offre.cosmetiques) || []), ...(cmd.choix || [])];
    return {
      genre: offre ? genreDe(offre) : "etoiles", nom: offre ? offre.nom : "", couleur: (offre && offre.couleur) || "#7FA6FF",
      cosmetiques: ids.map((id) => cosmetiques.get(id)).filter(Boolean).map((c) => ({ ...resume(c), type: c.type })),
      recu: cmd.recu || [],
    };
  };
  const vueOffre = (x) => ({ ...x, genre: genreDe(x), prixTexte: euros(x.prix), parMois: GRADES.includes(x) ? euros(Math.round(x.prix / 12)) : null, valeur: x.collection ? euros(PACKS.filter((p) => !p.collection).reduce((n, p) => n + p.prix, 0)) : null, economie: x.collection ? Math.round((1 - x.prix / PACKS.filter((p) => !p.collection).reduce((n, p) => n + p.prix, 0)) * 100) : null, cosmetiques: (x.cosmetiques || []).map((id) => { const c = cosmetiques.get(id); return c ? { ...resume(c), type: c.type, description: c.description || "" } : null; }).filter(Boolean) });

  const routes = {
    // les offres (même sans compte), et si le paiement est ouvert
    "GET /api/soutien": async (req, corps, url) => {
      let moi = null;
      try { if (req.headers["authorization"]) moi = joueurConnecte(req); } catch { moi = null; }
      if (moi) {
        if (moi.club && moi.club.abonnement && (url.searchParams.get("relire") || !(moi.club.relu > Date.now() - 60000))) await relireClub(moi);
        mensuels(moi);
        const g = gradeDe(moi) && GRADES.find((x) => x.id === moi.grade.id);
        if (pionnier(moi)) sauverComptes();
        if (g) for (const id of g.cosmetiques) if (cosmetiques.get(id) && !(moi.debloques || []).includes(id)) { debloquer(moi, id); sauverComptes(); }
        // un bundle acheté avant qu'on lui ajoute une pièce : la nouvelle pièce arrive aussi
        for (const x of commandes) {
          const p = x.uuid === moi.uuid && x.livree && PACKS.find((q) => q.id === x.offre);
          if (p) for (const id of p.cosmetiques) if (cosmetiques.get(id) && !(moi.debloques || []).includes(id)) { debloquer(moi, id); sauverComptes(); }
        }
      }
      const possede = (p) => moi && p.cosmetiques.every((id) => o.peutPorter(moi, cosmetiques.get(id)));
      return {
        ouvert: !!stripe,
        test: !!stripe && stripe.startsWith("sk_test_"),
        club: vueOffre(CLUB),
        grades: GRADES.map(vueOffre),
        packs: PACKS.map((p) => ({ ...vueOffre(p), possede: !!possede(p) })),
        etoiles: ETOILES.map(vueOffre),
        prixEtoiles: PRIX_ETOILES,
        taxeBase: TAXE_BASE,
        cout: "50 à 100 € par mois",
        // la jauge du mois : ce qui a été payé ce mois-ci, pour un objectif de 100 €
        mois: (() => {
          const du = commandes.filter((x) => payee(x) && moisDe(x.livree) === moisDe(Date.now()));
          return { collecte: du.reduce((n, x) => n + x.prix, 0), objectif: 10000, soutiens: new Set(du.map((x) => x.uuid)).size };
        })(),
        pionniers: { pris: pionniers().length, places: PIONNIERS, moi: moi ? numeroPionnier(moi.uuid) : null },
        moi: moi ? { grade: gradeDe(moi), club: clubDe(moi), avantages: avantages(moi), etoiles: moi.etoiles || 0, commandes: commandes.filter((x) => x.uuid === moi.uuid).slice(-10).reverse().map((x) => ({ id: x.id, offre: (offreDe(x.offre) || {}).nom, prix: euros(x.prix), quand: x.quand, livree: !!x.livree })) } : null,
      };
    },
    // les cosmétiques qu'on peut choisir dans un grade
    "GET /api/soutien/choix": async (req, corps, url) => {
      const g = GRADES.find((x) => x.id === url.searchParams.get("grade"));
      if (!g || !g.choix) throw invalide("Ce grade n'a pas de cosmétiques au choix.");
      return { n: g.choix, rareteMax: g.rareteMax, cosmetiques: choixPossibles(g).map((c) => ({ ...resume(c), type: c.type })) };
    },
    // commander : la session de paiement (ou « bientôt » si le paiement n'est pas ouvert)
    "POST /api/soutien/commander": async (req, corps) => {
      const moi = joueurConnecte(req);
      const offre = offreDe(String(corps.offre || ""));
      if (!offre || ANCIENS.includes(offre)) throw invalide("Cette offre n'existe pas.");
      if (!corps.accepte) throw invalide("Coche la case : tu demandes à recevoir ton achat tout de suite et renonces au délai de rétractation de 14 jours.");
      if (offre === CLUB && corps.parent !== true) throw invalide("Coche la case : tu as 18 ans ou plus, ou un parent (ou ton tuteur) est d'accord pour cet abonnement.");
      if (offre === CLUB && clubDe(moi) && moi.club.abonnement && !moi.club.resilie) throw interdit("Tu es déjà membre du Club : ton abonnement se renouvelle tout seul chaque mois.");
      if (genreDe(offre) === "pack" && offre.cosmetiques.every((id) => o.peutPorter(moi, cosmetiques.get(id)))) throw interdit(`Tu as déjà tout le ${offre.nom}.`);
      let choix = [];
      if (genreDe(offre) === "grade" && offre.choix) {
        const possibles = new Set(choixPossibles(offre).map((c) => c.id));
        choix = [...new Set(Array.isArray(corps.choix) ? corps.choix.map(String) : [])];
        if (choix.length !== offre.choix || !choix.every((id) => possibles.has(id))) throw invalide(`Choisis ${offre.choix} cosmétiques (jusqu'à ${offre.rareteMax === "epique" ? "épique" : "légendaire"}).`);
      }
      const cmd = { id: crypto.randomBytes(8).toString("hex"), uuid: moi.uuid, pseudo: moi.pseudo, offre: offre.id, prix: offre.prix, choix, quand: Date.now() };
      if (!stripe) {
        commandes.push({ ...cmd, attente: "paiement-ferme" });
        sauver();
        throw interdit("Les paiements ne sont pas encore ouverts : ta demande est notée, l'équipe te préviendra.");
      }
      let s;
      try { s = await sessionStripe(cmd, offre, moi, req); } catch (e) { throw new o.Refus(502, "PaiementIndisponible", `Le paiement ne répond pas (${e.message}). Réessaie dans un instant.`); }
      cmd.session = s.id;
      commandes.push(cmd);
      sauver();
      return { url: s.url, commande: cmd.id };
    },
    // le retour de Stripe : la session est relue chez Stripe avant de livrer
    "POST /api/soutien/verifier": async (req, corps) => {
      const moi = joueurConnecte(req);
      const cmd = commandes.find((x) => x.id === corps.commande && x.uuid === moi.uuid);
      if (!cmd) throw introuvable("Cette commande n'existe pas.");
      if (cmd.livree) return { livree: true, recap: recapDe(cmd) };
      if (!stripe || !cmd.session) return { livree: false };
      let s = {};
      try { s = await apiStripe("GET", "checkout/sessions/" + encodeURIComponent(cmd.session)); } catch { return { livree: false }; }
      if (s.client_reference_id !== cmd.id) return { livree: false };
      if (s.mode === "subscription" ? s.status === "complete" && s.subscription : s.payment_status === "paid") {
        if (s.subscription) cmd.abonnement = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
        if (s.customer) cmd.client = typeof s.customer === "string" ? s.customer : s.customer.id;
        livrer(cmd, "stripe");
        if (cmd.abonnement) await relireClub(moi);
      }
      return cmd.livree ? { livree: true, recap: recapDe(cmd) } : { livree: false };
    },
    // gérer son abonnement au Club (carte, factures, résiliation) : le portail client de Stripe
    "POST /api/soutien/club/gerer": async (req) => {
      const moi = joueurConnecte(req);
      if (!stripe || !moi.club || !moi.club.client) throw interdit("Tu n'as pas d'abonnement au Club à gérer.");
      const base = config.urlSite || `http://${req.headers.host}`;
      const f = new URLSearchParams({ customer: moi.club.client, return_url: `${base}/#boutique?vers=st-club&portail=1` });
      try {
        const p = await apiStripe("POST", "billing_portal/sessions", f);
        return { url: p.url };
      } catch (e) {
        throw new o.Refus(502, "PaiementIndisponible", `Le portail d'abonnement ne répond pas (${e.message}).`);
      }
    },
    // acheter un cosmétique avec ses Étoiles (pas les exclusifs ni les pièces de saison)
    "POST /api/soutien/cosmetique": async (req, corps) => {
      const moi = joueurConnecte(req);
      const c = cosmetiques.get(String(corps.id || ""));
      if (!c || c.acces !== "points" || c.prestige) throw invalide("Ce cosmétique ne s'achète pas en Étoiles.");
      if (o.peutPorter(moi, c)) throw interdit(`Tu as déjà ${c.nom}.`);
      const prix = PRIX_ETOILES[c.rarete];
      if ((moi.etoiles || 0) < prix) throw interdit(`Il te faut ${prix} Étoiles (tu en as ${moi.etoiles || 0}).`);
      moi.etoiles -= prix;
      debloquer(moi, c.id);
      sauverComptes();
      return { etoiles: moi.etoiles, id: c.id };
    },
  };

  return {
    routes,
    gradeDe,
    clubDe,
    clubActif: (c) => !!clubDe(c),
    avantages,
    prixPour,
    /** La taxe du market pour ce vendeur, en %. */
    taxeDe: (c) => (c ? avantages(c).taxe : TAXE_BASE),
    etoilesDe: (c) => (c && c.etoiles) || 0,
    prixEtoiles: (c) => (c && c.acces === "points" && !c.prestige ? PRIX_ETOILES[c.rarete] : null),
    /** Pour le panneau : les commandes, et livrer à la main (virement, test). */
    commandes: () => commandes.slice(-200).reverse().map((x) => ({ ...x, offreNom: (offreDe(x.offre) || {}).nom, prixTexte: euros(x.prix) })),
    livrerAMain(id, qui) {
      const cmd = commandes.find((x) => x.id === id);
      if (!cmd) throw introuvable("Cette commande n'existe pas.");
      if (cmd.livree) throw interdit("Cette commande est déjà livrée.");
      return livrer(cmd, "equipe:" + qui);
    },
    /** Pour le panneau : offrir directement une offre à un joueur (sans commande payée ; le Club : un mois). */
    offrir(compte, idOffre, choix, qui) {
      const offre = offreDe(idOffre);
      if (!offre) throw invalide("Cette offre n'existe pas.");
      const cmd = { id: crypto.randomBytes(8).toString("hex"), uuid: compte.uuid, pseudo: compte.pseudo, offre: offre.id, prix: 0, choix: choix || [], quand: Date.now(), offerte: qui };
      commandes.push(cmd);
      return livrer(cmd, "offert:" + qui);
    },
    CLUB,
    GRADES,
    PACKS,
    ETOILES,
  };
}

module.exports = { creer, CLUB, GRADES, PACKS, ETOILES, PRIX_ETOILES, TAXE_BASE };
