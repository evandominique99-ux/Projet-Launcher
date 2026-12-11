// Serveur d'authentification des comptes serveur (pseudo + mot de passe, sans Microsoft).
//
// API Yggdrasil telle qu'attendue par authlib-injector : le launcher s'y connecte, le jeu s'y
// annonce en rejoignant un serveur, et le serveur Minecraft (lancé avec authlib-injector et
// online-mode=true) y vérifie chaque joueur. Personne ne peut donc prendre le pseudo d'un autre.
//
// Le même serveur sert aussi le site du serveur (dossier site/ : inscription, connexion, compte,
// skin) et les skins des joueurs, vus en jeu grâce à authlib-injector.
//
// Adresses :
//   /                 le site
//   /yggdrasil/...    l'API Yggdrasil (authlib-injector la trouve tout seul depuis la racine,
//                     grâce à l'en-tête X-Authlib-Injector-API-Location)
//   /api/...          comptes, amis, skins, cosmétiques (launcher et site)
//   /textures/<hash>  les skins et les capes
//   /discovery/minecraft/client, /minecraftservices/...
//                     les adresses façon Mojang, pour Horizon (HORIZON_API_DISCOVERY)
//
// Node.js 18 ou plus, aucune dépendance. Lancer : node serveur.js
// Variables : PORT (8080), NOM_SERVEUR, DOSSIER_DONNEES (./donnees), DERRIERE_PROXY (1 derrière un proxy),
//             URL_PUBLIQUE (adresse vue par les joueurs, ex. https://auth.ton-domaine.fr),
//             CLE_ADMIN (active /api/admin/... : débloquer une cape de donateur), LOG_REQUETES (1 : chaque requête)
// En production : derrière un proxy HTTPS (Caddy, nginx), voir LISEZMOI.md.

"use strict";

const http = require("http");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const png = require("./png");
const { GENRES, genreDe } = require("./genres");
const { motsClesDe } = require("./alias");

const PORT = Number(process.env.PORT || 8080);
const NOM_SERVEUR = process.env.NOM_SERVEUR || "SparnaCraft";
const DOSSIER = process.env.DOSSIER_DONNEES || path.join(__dirname, "donnees");
const DOSSIER_SITE = path.join(__dirname, "site");
const DOSSIER_TEXTURES = path.join(DOSSIER, "textures");
const URL_PUBLIQUE = (process.env.URL_PUBLIQUE || `http://localhost:${PORT}`).replace(/\/+$/, "");
const API_YGGDRASIL = "/yggdrasil";
const DUREE_JETON_MS = 15 * 24 * 3600 * 1000; // un jeton vaut 15 jours (renouvelable)
const DUREE_JOIN_MS = 30 * 1000; // entre « join » (jeu) et « hasJoined » (serveur)
const JETONS_PAR_COMPTE = 10;
// les cosmétiques générés (outils/generer-cosmetiques.js) : DOSSIER_COSMETIQUES, sinon ./cosmetiques
const DOSSIER_COSMETIQUES = process.env.DOSSIER_COSMETIQUES || path.join(__dirname, "cosmetiques");
fs.mkdirSync(DOSSIER, { recursive: true });
// la clé d'admin : variable CLE_ADMIN, sinon le fichier donnees/cle-admin.txt (jamais publié)
const CLE_ADMIN = (process.env.CLE_ADMIN || (() => {
  try {
    return fs.readFileSync(path.join(DOSSIER, "cle-admin.txt"), "utf8");
  } catch {
    return "";
  }
})()).trim();

fs.mkdirSync(DOSSIER_TEXTURES, { recursive: true });

// ───────────────────────── Votes ─────────────────────────
// votes.json (à côté de ce fichier) : les sites de vote, les commandes de récompense et la
// boutique des points. Les votes des joueurs sont dans donnees/votes.json.

// Le distributeur (ATM) du site : un porte-monnaie de crédits, retirés en jeu par RCON.
// La commande et les montants se règlent dans votes.json (« distributeur »).
const DISTRIBUTEUR_DEFAUT = {
  actif: true,
  monnaie: "crédits",
  commande: "eco give {pseudo} {montant}",
  bonusJour: 100, // crédits offerts chaque jour au distributeur
  creditsParPoint: 10, // 1 point de vote = 10 crédits
  retraitMin: 10,
  retraitMax: 10000,
};
const CONFIG_VOTES = (() => {
  try {
    const c = JSON.parse(fs.readFileSync(path.join(__dirname, "votes.json"), "utf8"));
    return { sites: c.sites || [], commandes: c.commandes || [], boutique: c.boutique || [], paliers: c.paliers || [], distributeur: { ...DISTRIBUTEUR_DEFAUT, ...(c.distributeur || {}) } };
  } catch (e) {
    console.warn(`Pas de votes.json lisible (${e.message}) : pas de votes`);
    return { sites: [], commandes: [], boutique: [], paliers: [], distributeur: { ...DISTRIBUTEUR_DEFAUT } };
  }
})();

/** Envoie des commandes au serveur Minecraft par RCON (RCON_HOTE, RCON_PORT, RCON_MDP).
 *  Renvoie les réponses ; erreur si RCON n'est pas configuré ou ne répond pas. */
function rcon(commandes) {
  const hote = process.env.RCON_HOTE;
  const mdp = process.env.RCON_MDP;
  if (!hote || !mdp) return Promise.reject(new Error("RCON non configuré"));
  const net = require("net");
  return new Promise((ok, ko) => {
    const socket = net.connect(Number(process.env.RCON_PORT || 25575), hote);
    const reponses = [];
    let tampon = Buffer.alloc(0);
    let etape = 0; // 0 : connexion, puis une commande à la fois
    const envoyer = (id, type, corps) => {
      const texte = Buffer.from(corps, "utf8");
      const paquet = Buffer.alloc(14 + texte.length);
      paquet.writeInt32LE(10 + texte.length, 0);
      paquet.writeInt32LE(id, 4);
      paquet.writeInt32LE(type, 8);
      texte.copy(paquet, 12);
      socket.write(paquet);
    };
    const minuterie = setTimeout(() => {
      socket.destroy();
      ko(new Error("RCON ne répond pas"));
    }, 5000);
    const finir = (erreur) => {
      clearTimeout(minuterie);
      socket.end();
      erreur ? ko(erreur) : ok(reponses);
    };
    socket.on("connect", () => envoyer(1, 3, mdp));
    socket.on("error", (e) => finir(e));
    socket.on("data", (morceau) => {
      tampon = Buffer.concat([tampon, morceau]);
      while (tampon.length >= 4 && tampon.length >= 4 + tampon.readInt32LE(0)) {
        const longueur = tampon.readInt32LE(0);
        const id = tampon.readInt32LE(4);
        const corps = tampon.toString("utf8", 12, 4 + longueur - 2);
        tampon = tampon.subarray(4 + longueur);
        if (etape === 0) {
          if (id === -1) return finir(new Error("Mot de passe RCON refusé"));
        } else {
          reponses.push(corps);
        }
        if (etape >= commandes.length) return finir();
        envoyer(10 + etape, 2, commandes[etape]);
        etape++;
      }
    });
  });
}

/** Le joueur est-il connecté au serveur Minecraft ? (commande « list » par RCON) */
async function enJeu(pseudo) {
  const [liste] = await rcon(["list"]);
  const noms = (liste.split(":")[1] || "").split(",").map((n) => n.trim().toLowerCase());
  return noms.includes(pseudo.toLowerCase());
}

const remplir = (commande, valeurs) => commande.replace(/\{(\w+)\}/g, (m, k) => (k in valeurs ? String(valeurs[k]) : m));

// ───────────────────────── Cosmétiques ─────────────────────────
// Le catalogue (cosmetiques/catalogue.json, créé par outils/generer-cosmetiques.js) et ses
// textures, copiées dans textures/ sous leur empreinte : elles sont servies comme les skins.
// type : « cape », « chapeau » (posé sur le calque de la tête du skin) ou « ailes » (texture des
// élytres). rarete : commun, rare, epique, legendaire, mythique.
// acces : « libre » (tout le monde), « points » (acheté avec les points de vote, `prix`), « vote »
// (palier de vote du mois), « donateur », « equipe », « unique » (débloqués compte par compte ;
// « unique » : un seul joueur peut l'avoir).

const TYPES_COSMETIQUES = { cape: "capes", chapeau: "chapeaux", masque: "masques", ailes: "ailes" };
/** Comment s'obtient un cosmétique, selon son accès (messages du site et du launcher). */
const OBTENTION = {
  vote: "il se gagne avec les paliers de vote du mois",
  donateur: "il est offert aux donateurs",
  equipe: "il est réservé à l'équipe",
  unique: "c'est une pièce unique, offerte par l'équipe",
  loterie: "il ne s'obtient qu'à la loterie de la boutique",
  saison: "c'est une récompense de saison : il revient au podium du classement du mois",
  parrainage: "il se gagne en parrainant des joueurs (onglet Succès → Parrainage)",
  secret: "il se gagne en trouvant un secret caché sur le site (onglet Succès → Secrets du site)",
  boutique: "il ne s'obtient que dans un bundle de la Boutique",
  club: "il est réservé aux membres du Club SparnaCraft (Boutique)",
};
/** id → { id, nom, description, categorie, rarete, acces, prix, unique, type, hash } */
const cosmetiques = new Map();
{
  let catalogue = [];
  try {
    catalogue = JSON.parse(fs.readFileSync(path.join(DOSSIER_COSMETIQUES, "catalogue.json"), "utf8"));
  } catch {
    console.warn("Pas de catalogue de cosmétiques (lance : node outils/generer-cosmetiques.js)");
  }
  /** Copie une texture du catalogue dans textures/ ; renvoie son hash. */
  const texture = (type, nom) => {
    const octets = fs.readFileSync(path.join(DOSSIER_COSMETIQUES, TYPES_COSMETIQUES[type], nom + ".png"));
    const hash = crypto.createHash("sha256").update(octets).digest("hex");
    const fichier = path.join(DOSSIER_TEXTURES, hash + ".png");
    if (!fs.existsSync(fichier)) fs.writeFileSync(fichier, octets);
    return hash;
  };
  for (const c of catalogue) {
    try {
      if (!TYPES_COSMETIQUES[c.type]) throw new Error(`type inconnu « ${c.type} »`);
      const hash = texture(c.type, c.id);
      // les vraies ailes ont aussi une texture d'élytres
      const hashElytres = c.elytres ? texture(c.type, c.id + ".elytres") : null;
      // les styles (le premier est celui d'origine) : leur texture « <id>--<style> »
      const variantes = {};
      for (const [i, s] of (c.styles || []).entries()) {
        const cle = i === 0 ? c.id : `${c.id}--${s.id}`;
        variantes[s.id] = { cle, hash: i === 0 ? hash : texture(c.type, cle), hashElytres: !c.elytres ? null : i === 0 ? hashElytres : texture(c.type, cle + ".elytres") };
      }
      cosmetiques.set(c.id, { ...c, hash, hashElytres, variantes, cle: c.id });
    } catch (e) {
      console.warn(`Cosmétique ${c.id} ignoré : ${e.message}`);
    }
  }
}

// ───────────────────────── Données ─────────────────────────

function lireJson(nom, defaut) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DOSSIER, nom), "utf8"));
  } catch {
    return defaut;
  }
}

function ecrireJson(nom, valeur) {
  const fichier = path.join(DOSSIER, nom);
  fs.writeFileSync(fichier + ".tmp", JSON.stringify(valeur, null, 2));
  fs.renameSync(fichier + ".tmp", fichier);
}

/** Comptes, par pseudo en minuscules : { pseudo, uuid, sel, hash, cree } */
const comptes = lireJson("comptes.json", {});
// Des cosmétiques fusionnés en un seul (ils en sont devenus des styles) : l'ancien identifiant devient
// le nouveau, et le style correspondant est choisi s'il était porté. Une seule fois par compte.
const FUSIONS = { "masque-guerre-ondes": ["masque-spirale", "guerre-ondes"], "masque-fele": ["masque-spirale", "fele"] };
{
  let change = false;
  for (const compte of Object.values(comptes)) {
    for (const [ancien, [nouveau, style]] of Object.entries(FUSIONS)) {
      const avait = (compte.debloques || []).includes(ancien);
      if (avait) {
        compte.debloques = [...new Set([...compte.debloques.filter((id) => id !== ancien), nouveau])];
        change = true;
      }
      for (const type of ["masque", "chapeau", "ailes"])
        if (compte[type] === ancien) {
          compte[type] = nouveau;
          compte.styles = { ...(compte.styles || {}), [nouveau]: style };
          change = true;
        }
    }
  }
  if (change) ecrireJson("comptes.json", comptes);
}
/** Jetons : { [accessToken]: { clientToken, uuid, cree } } */
const jetons = lireJson("jetons.json", {});
/** Skins du mode solo, pour les pseudos hors ligne sans compte : { [uuid]: { pseudo, hash, fin,
 *  proprio, change } }. « proprio » : l'empreinte de l'identifiant du launcher qui l'a envoyé (lui
 *  seul peut le changer pendant 30 jours). Le jeu les lit comme ceux des comptes. */
const skinsSolo = lireJson("skins-solo.json", {});
const sauverSkinsSolo = () => ecrireJson("skins-solo.json", skinsSolo);
/** Le compte, ou à défaut le skin solo de cet UUID présenté comme un compte (sans cape ni chapeau). */
function compteOuSolo(uuid) {
  const compte = compteParUuid(uuid);
  if (compte) return compte;
  const s = skinsSolo[uuid];
  return s ? { pseudo: s.pseudo, uuid, skin: { hash: s.hash, fin: s.fin }, solo: true } : null;
}
/** Le pseudo devient un compte : son skin solo n'a plus lieu d'être. */
function oublierSkinSolo(uuid) {
  if (skinsSolo[uuid]) {
    delete skinsSolo[uuid];
    sauverSkinsSolo();
  }
}
/** serverId → { uuid, ip, expire } (en mémoire seulement) */
const entrees = new Map();

/** Amis : { amities: [[uuidA, uuidB]], demandes: [{ de, vers, cree }] } */
const social = lireJson("amis.json", { amities: [], demandes: [] });
/** Présence (en mémoire) : uuid → { vu, enJeu, detail } — envoyée par le launcher chaque minute */
const presences = new Map();
/** Codes de connexion au site donnés au launcher : code → { uuid, expire } (en mémoire) */
const liensSite = new Map();
const PRESENCE_MS = 3 * 60 * 1000;

// copie des comptes dans Notion (notion.js), quelques secondes après chaque changement
const notion = require("./notion").creer({
  dossier: DOSSIER,
  // les cosmétiques les plus rares (légendaires, mythiques, pièces uniques) et qui les a
  lireRares: () => {
    const detenteurs = {};
    for (const c of Object.values(comptes)) for (const id of c.debloques || []) (detenteurs[id] = detenteurs[id] || []).push(c.pseudo);
    return [...cosmetiques.values()]
      .filter((c) => c.rarete === "legendaire" || c.rarete === "mythique" || c.acces === "unique")
      .map((c) => ({ id: c.id, detenteurs: (detenteurs[c.id] || []).sort((a, b) => a.localeCompare(b, "fr")) }));
  },
  lireDonnees: () =>
    Object.values(comptes).map((c) => {
      const v = votes[c.uuid] || {};
      const cape = capeDe(c);
      return {
        pseudo: c.pseudo,
        uuid: c.uuid,
        cree: c.cree,
        fournisseur: c.fournisseur || "",
        email: c.email || null,
        skin: !!c.skin,
        capeNom: cape ? cape.nom : "",
        points: v.points || 0,
        credits: v.credits || 0,
        portes: ["chapeau", "masque", "ailes"].map((type) => porte(c, type)).filter(Boolean).map((x) => x.nom).join(", "),
        votes: v.total || 0,
        amis: social.amities.filter((p) => p.includes(c.uuid)).length,
      };
    }),
});

const sauverComptes = () => {
  ecrireJson("comptes.json", comptes);
  notion.planifier();
};
const sauverJetons = () => ecrireJson("jetons.json", jetons);
const sauverSocial = () => {
  ecrireJson("amis.json", social);
  notion.planifier();
};

// Clé de signature des propriétés du profil (textures) : créée une fois
let clePrivee, clePubliquePem, clePubliqueDer;
{
  const fichier = path.join(DOSSIER, "cle-privee.pem");
  if (!fs.existsSync(fichier)) {
    const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 4096 });
    fs.writeFileSync(fichier, privateKey.export({ type: "pkcs8", format: "pem" }), { mode: 0o600 });
  }
  clePrivee = crypto.createPrivateKey(fs.readFileSync(fichier));
  clePubliquePem = crypto.createPublicKey(clePrivee).export({ type: "spki", format: "pem" });
  // la même, en base64 brut : le format de « publickeys » chez Mojang (Horizon)
  clePubliqueDer = crypto.createPublicKey(clePrivee).export({ type: "spki", format: "der" }).toString("base64");
}

// ───────────────────────── Outils ─────────────────────────

/** UUID « hors ligne » de Minecraft (v3 de OfflinePlayer:<pseudo>) : les données d'un serveur
 *  déjà en online-mode=false sont gardées. Sans tirets, comme l'API de Mojang. */
function uuidHorsLigne(pseudo) {
  const o = crypto.createHash("md5").update("OfflinePlayer:" + pseudo, "utf8").digest();
  o[6] = (o[6] & 0x0f) | 0x30;
  o[8] = (o[8] & 0x3f) | 0x80;
  return o.toString("hex");
}

const nouveauJeton = () => crypto.randomBytes(16).toString("hex");

function hacher(motDePasse, sel) {
  return crypto.scryptSync(motDePasse, Buffer.from(sel, "hex"), 64, { N: 16384, r: 8, p: 1 }).toString("hex");
}

function motDePasseOk(compte, motDePasse) {
  if (!compte.hash) return false; // compte créé avec Google, Discord ou Microsoft, sans mot de passe
  const a = Buffer.from(hacher(motDePasse, compte.sel), "hex");
  const b = Buffer.from(compte.hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Une connexion de plus (statistiques du profil). */
function compterConnexion(compte) {
  compte.connexions = (compte.connexions || 0) + 1;
  compte.derniere = Date.now();
  ecrireJson("comptes.json", comptes);
}

// ───────────────────────── Connexion avec Google, Discord, Microsoft ─────────────────────────

const oauth = require("./oauth");
/** state → { f, mode: "connexion" | "lier", uuid, expire } (en mémoire, 10 minutes) */
const etatsOauth = new Map();
const retourOauth = (f) => `${URL_PUBLIQUE}/oauth/${f}/retour`;
const compteParLien = (f, id) => Object.values(comptes).find((c) => c.liens && c.liens[f] === id);

/** Connexions Google & co lancées depuis le launcher : nonce (choisi par le launcher) →
 *  { uuid } ou { erreur }, que le launcher vient chercher (POST /api/oauth/launcher). 10 minutes. */
const attentesLauncher = new Map();
const nonceValide = (n) => typeof n === "string" && /^[A-Za-z0-9_-]{32,64}$/.test(n);

function nouvelEtatOauth(f, mode, uuid, nonce) {
  const state = crypto.randomBytes(24).toString("base64url");
  etatsOauth.set(state, { f, mode, uuid, nonce, expire: Date.now() + 10 * 60 * 1000 });
  return oauth.adresseAutorisation(f, state, retourOauth(f));
}

/** Un pseudo libre tiré du nom (ou de l'e-mail) du compte Google & co : « Evan Dupont » → EvanDupont,
 *  EvanDupont482 s'il est pris. Le joueur n'a rien à remplir. */
function pseudoLibre(nom, email) {
  const nettoyer = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9_]/g, "");
  let base = nettoyer(nom).slice(0, 16);
  if (base.length < 3) base = nettoyer(String(email || "").split("@")[0]).slice(0, 16);
  if (base.length < 3) base = "Joueur";
  if (!comptes[base.toLowerCase()]) return base;
  for (let i = 0; i < 2000; i++) {
    const p = base.slice(0, 13) + (100 + crypto.randomInt(900));
    if (!comptes[p.toLowerCase()]) return p;
  }
  return "Joueur" + crypto.randomInt(1e9);
}

/** Les pages /oauth/<f>/debut et /oauth/<f>/retour : des redirections, pas du JSON. */
async function pageOauth(req, res, url, f, etape) {
  const aller = (adresse) => {
    res.writeHead(302, { Location: adresse, "Cache-Control": "no-store" });
    res.end();
  };
  let nonce = null;
  const erreur = (texte) => {
    if (nonce) {
      attentesLauncher.set(nonce, { erreur: texte, expire: Date.now() + 10 * 60 * 1000 });
      return aller(`${URL_PUBLIQUE}/#launcher?erreur=${encodeURIComponent(texte)}`);
    }
    return aller(`${URL_PUBLIQUE}/#connexion?erreur=${encodeURIComponent(texte)}`);
  };
  if (etape === "debut") {
    // ?launcher=<nonce> : la connexion vient du launcher, qui attend le résultat
    const n = url.searchParams.get("launcher");
    if (n !== null) {
      if (!nonceValide(n)) return aller(`${URL_PUBLIQUE}/#connexion?erreur=${encodeURIComponent("Lien de connexion invalide.")}`);
      nonce = n;
    }
    if (!oauth.config(f)) return erreur("Cette connexion n'est pas encore disponible.");
    return aller(nouvelEtatOauth(f, "connexion", undefined, nonce || undefined));
  }

  const etat = etatsOauth.get(url.searchParams.get("state") || "");
  etatsOauth.delete(url.searchParams.get("state") || "");
  if (etat && etat.nonce) nonce = etat.nonce;
  if (!oauth.config(f)) return erreur("Cette connexion n'est pas encore disponible.");
  if (!etat || etat.expire < Date.now() || etat.f !== f) return erreur("La connexion a expiré, réessaie.");
  if (url.searchParams.get("error")) return erreur("Connexion annulée.");
  let id;
  try {
    id = await oauth.identite(f, url.searchParams.get("code") || "", retourOauth(f));
  } catch (e) {
    return erreur(e.message);
  }
  const deja = compteParLien(f, id.id);
  const nom = oauth.config(f).nom;

  if (etat.mode === "lier") {
    const moi = compteParUuid(etat.uuid);
    if (!moi) return erreur("Session expirée : reconnecte-toi.");
    if (deja && deja !== moi) return aller(`${URL_PUBLIQUE}/#parametres?erreur=${encodeURIComponent(`Ce compte ${nom} est déjà lié au joueur ${deja.pseudo}.`)}`);
    moi.liens = { ...(moi.liens || {}), [f]: id.id };
    if (!moi.email && id.email) moi.email = id.email;
    sauverComptes();
    return aller(`${URL_PUBLIQUE}/#parametres?lie=${f}`);
  }
  let compte = deja;
  let nouveau = false;
  if (!compte) {
    // nouveau joueur : le compte est créé tout de suite, pseudo tiré de son nom, sans mot de passe
    if (tropDEssais(ipDe(req), "inscription", 3, 3600 * 1000)) return erreur("Trop de comptes créés depuis cette adresse, réessaie plus tard.");
    const pseudo = pseudoLibre(id.nom, id.email);
    compte = comptes[pseudo.toLowerCase()] = {
      pseudo,
      uuid: uuidHorsLigne(pseudo),
      cree: Date.now(),
      fournisseur: f,
      liens: { [f]: id.id },
      email: id.email || undefined,
    };
    sauverComptes();
    oublierSkinSolo(compte.uuid);
    nouveau = true;
    console.log(`Nouveau compte : ${pseudo} (${f})`);
    progression.nouveauCompte(compte);
    progression.verifier(compte);
  }
  compterConnexion(compte);
  if (nonce) {
    // le launcher récupère sa session de son côté ; la page dit seulement d'y retourner
    attentesLauncher.set(nonce, { uuid: compte.uuid, expire: Date.now() + 10 * 60 * 1000 });
    return aller(`${URL_PUBLIQUE}/#launcher?pseudo=${encodeURIComponent(compte.pseudo)}${nouveau ? "&nouveau=1" : ""}`);
  }
  // le site ouvre sa session avec un code à usage unique (comme depuis le launcher)
  const code = crypto.randomBytes(24).toString("base64url");
  liensSite.set(code, { uuid: compte.uuid, expire: Date.now() + 2 * 60 * 1000 });
  return aller(`${URL_PUBLIQUE}/#code=${code}`);
}

const pseudoValide = (p) => typeof p === "string" && /^[A-Za-z0-9_]{3,16}$/.test(p);
const compteParUuid = (uuid) => Object.values(comptes).find((c) => c.uuid === uuid);

function jetonValide(accessToken, clientToken) {
  const j = jetons[accessToken];
  if (!j) return null;
  if (clientToken && j.clientToken !== clientToken) return null;
  if (Date.now() - j.cree > DUREE_JETON_MS) {
    delete jetons[accessToken];
    sauverJetons();
    return null;
  }
  return j;
}

function emettreJeton(uuid, clientToken) {
  const accessToken = nouveauJeton();
  jetons[accessToken] = { clientToken, uuid, cree: Date.now() };
  // on garde les jetons les plus récents du compte
  const duCompte = Object.entries(jetons).filter(([, j]) => j.uuid === uuid).sort((a, b) => b[1].cree - a[1].cree);
  for (const [t] of duCompte.slice(JETONS_PAR_COMPTE)) delete jetons[t];
  sauverJetons();
  return accessToken;
}

/** Adresse publique du skin d'un compte (null : pas de skin, Steve ou Alex). */
function urlSkin(compte) {
  return compte.skin ? `${URL_PUBLIQUE}/textures/${compte.skin.hash}` : null;
}

// ───── le prix des cosmétiques bouge : la demande, et la vague du jour ─────
// Prix du moment = prix de base (catalogue) × demande × vague. La demande monte de 7 % par achat des
// 14 derniers jours (jusqu'à +80 %) : ce qui plaît devient plus cher. Sans aucun achat depuis 30 jours,
// la pièce est soldée (−10 %). La vague, propre à chaque cosmétique, fait varier le prix de ±8 % d'un
// jour à l'autre. Les achats sont gardés 60 jours dans achats-cosmetiques.json.
const achatsCosmetiques = lireJson("achats-cosmetiques.json", []);
const JOUR_MS = 86400000;
const graineDe = (id) => [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
function prixDuJour(c, t = Date.now()) {
  if (!c || c.acces !== "points" || !c.prix) return c ? c.prix || 0 : 0;
  const recents = achatsCosmetiques.filter((a) => a.id === c.id && a.quand <= t);
  const n14 = recents.filter((a) => t - a.quand < 14 * JOUR_MS).length;
  const dernier = recents.length ? recents[recents.length - 1].quand : 0;
  // les pièces de prestige ne sont jamais soldées : leur prix ne fait que monter avec la demande
  const demande = n14 ? 1 + Math.min(0.8, 0.07 * n14) : t - dernier > 30 * JOUR_MS && !c.prestige ? 0.9 : 1;
  const jour = Math.floor(t / JOUR_MS);
  const g = graineDe(c.id);
  const vague = 1 + 0.08 * Math.sin(jour * 0.9 + (g % 628) / 100) * (0.6 + 0.4 * Math.sin(jour * 0.23 + (g % 97)));
  // une pièce de prestige ne passe jamais sous son prix de base : la vague du jour ne fait que monter
  return Math.max(5, Math.round((c.prix * demande * (c.prestige ? Math.max(1, vague) : vague)) / 5) * 5);
}
/** La variation du prix depuis hier, en % (null : pas un cosmétique à acheter). */
const tendanceDe = (c) => {
  if (!c || c.acces !== "points" || !c.prix) return null;
  const hier = prixDuJour(c, Date.now() - JOUR_MS);
  return hier ? Math.round(((prixDuJour(c) - hier) / hier) * 1000) / 10 : null;
};

/** Le compte a-t-il droit à ce cosmétique ? (libre, ou débloqué pour lui) */
function peutPorter(compte, c) {
  if (!c) return false;
  // les pièces du Club se portent tant qu'on est membre (soutien.js)
  if (c.acces === "club") return !!compte && (soutien.clubActif(compte) || (compte.debloques || []).includes(c.id)); // ou pour toujours, gagnée par fidélité
  return c.acces === "libre" || (compte.debloques || []).includes(c.id);
}

/** Le cosmétique de ce type porté par le compte (null : aucun, ou plus autorisé). Le compte garde
 *  un champ par type : cape, chapeau, ailes. */
function porte(compte, type) {
  const c = compte[type] ? cosmetiques.get(compte[type]) : null;
  if (!c || c.type !== type || !peutPorter(compte, c)) return null;
  // dessiné par le joueur (cape sur mesure, drapeau de faction) : son dessin, s'il en a fait un
  if (c.surMesure) return avecDessin(compte, c);
  return enStyle(c, styleDe(compte, c));
}

// ───── Les cosmétiques sur mesure : le joueur les dessine pixel par pixel sur le site ─────
// « Toile du créateur » (cape, 10 × 16, le gros lot de la loterie) et « Bannière de faction » (dans
// le dos, 8 × 12, drapeau.js). Le dessin est gardé dans `dessins` du compte : { pixels, hash, cle }.
const drapeau = require("./drapeau");
const { Voxels } = require("./outils/modeles-3d");
const DOSSIER_MODELES_PERSO = path.join(DOSSIER, "modeles-perso");
/** La face de la cape : 10 × 16 pixels, de haut en bas et de gauche à droite (vue de dos). */
const CAPE_L = 10;
const CAPE_H = 16;
const couleurValide = (x) => typeof x === "string" && /^#[0-9a-fA-F]{6}$/.test(x);
/** Le format du dessin selon le type : taille, et ce que le serveur en fabrique. */
const SUR_MESURE = {
  cape: { largeur: CAPE_L, hauteur: CAPE_H },
  ailes: { largeur: drapeau.L, hauteur: drapeau.H },
};
/** Le dessin du joueur pour ce cosmétique (null : pas encore dessiné). L'ancien champ
 *  `capeSurMesure` est encore lu. */
const dessinDe = (compte, c) => (compte.dessins && compte.dessins[c.id]) || (c.type === "cape" && compte.capeSurMesure) || null;
/** Le cosmétique avec le dessin du joueur : sa texture, et pour le drapeau son modèle 3D. */
function avecDessin(compte, c) {
  const d = dessinDe(compte, c);
  if (!d) return c;
  return { ...c, hash: d.hash, cle: d.cle || `${c.id}--perso-${d.hash.slice(0, 12)}` };
}
/** Fabrique et enregistre ce qu'il faut pour un dessin : la texture (et le modèle 3D du drapeau). */
function fabriquerDessin(c, pixels) {
  const ecrireTexture = (octets) => {
    const hash = crypto.createHash("sha256").update(octets).digest("hex");
    const fichier = path.join(DOSSIER_TEXTURES, hash + ".png");
    if (!fs.existsSync(fichier)) fs.writeFileSync(fichier, octets);
    return hash;
  };
  if (c.type === "cape") {
    const hash = ecrireTexture(textureCapeDessinee(pixels));
    return { pixels, hash, cle: `${c.id}--perso-${hash.slice(0, 12)}` };
  }
  // le drapeau : le calque du skin (jeu sans mod) et le modèle 3D (site, launcher, Horizon)
  const hash = ecrireTexture(png.encoder(64, 64, drapeau.calque(pixels)));
  const cle = `${c.id}--perso-${hash.slice(0, 12)}`;
  const vx = new Voxels();
  drapeau.voxels(vx, pixels);
  fs.mkdirSync(DOSSIER_MODELES_PERSO, { recursive: true });
  fs.writeFileSync(path.join(DOSSIER_MODELES_PERSO, cle + ".json"), JSON.stringify({ parties: [{ os: "corps", cubes: vx.cubes() }] }));
  return { pixels, hash, cle };
}
/** La texture 64 × 32 d'une cape depuis sa face : doublure, tranches et élytres en découlent
 *  (comme les capes du catalogue, outils/generer-cosmetiques.js). */
function textureCapeDessinee(grille) {
  const px = new Uint8Array(64 * 32 * 4);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const sombre = (c, f) => c.map((k) => Math.round(k * f));
  const face = (u, v) => rgb(grille[Math.min(CAPE_H - 1, Math.max(0, v)) * CAPE_L + Math.min(CAPE_L - 1, Math.max(0, u))]);
  const poser = (x, y, c) => px.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4);
  const tranche = (u, v) => sombre(face(u, v), 0.7);
  for (let v = 0; v < 16; v++) {
    for (let u = 0; u < 10; u++) {
      poser(1 + u, 1 + v, face(u, v));
      poser(12 + u, 1 + v, sombre(face(9 - u, v), 0.55));
    }
    poser(0, 1 + v, tranche(0, v));
    poser(11, 1 + v, tranche(9, v));
  }
  for (let u = 0; u < 10; u++) {
    poser(1 + u, 0, tranche(u, 0));
    poser(11 + u, 0, tranche(u, 15));
  }
  for (let y = 0; y < 22; y++) {
    for (let x = 22; x < 46; x++) {
      const u = x < 24 ? 0 : x < 34 ? x - 24 : x < 36 ? 9 : 9 - (x - 36);
      const v = Math.round((Math.max(0, y - 2) / 19) * 15);
      poser(x, y, x >= 36 ? sombre(face(u, v), 0.6) : x < 24 || (x >= 34 && x < 36) || y < 2 ? tranche(u, v) : face(u, v));
    }
  }
  return png.encoder(64, 32, px);
}

/** Le style choisi par le joueur pour ce cosmétique (le premier, celui d'origine, par défaut). */
function styleDe(compte, c) {
  const s = compte.styles && compte.styles[c.id];
  return c.variantes && c.variantes[s] && styleDispo(compte, c, s) ? s : c.styles && c.styles[0] ? c.styles[0].id : null;
}
/** Le joueur a-t-il ce style ? « inclus » : avec le cosmétique ; « jetons » : acheté ; « vote » :
 *  gagné à un palier de vote (le style lui-même, ou toute sa famille, comme le Néon). */
function styleDispo(compte, c, sid) {
  const s = (c.styles || []).find((x) => x.id === sid);
  if (!s) return false;
  if (!s.acces || s.acces === "inclus") return true;
  if ((compte.stylesDebloques || []).includes(`${c.id}--${sid}`)) return true;
  return !!s.famille && (compte.famillesStyles || []).includes(s.famille);
}
/** Le palier de vote qui donne ce style (ou sa famille), pour le dire au joueur. */
function palierDuStyle(c, s) {
  const cle = `${c.id}--${s.id}`;
  const p = CONFIG_VOTES.paliers.find((x) => (x.styles || []).includes(cle) || (s.famille && (x.familles || []).includes(s.famille)));
  return p ? p.nom : null;
}
/** Le cosmétique dans ce style : sa texture, ses élytres et son modèle (« cle » : <id>--<style>). */
function enStyle(c, style) {
  const v = style && c.variantes && c.variantes[style];
  return v ? { ...c, style, cle: v.cle, hash: v.hash, hashElytres: v.hashElytres } : c;
}
const capeDe = (compte) => porte(compte, "cape");

/** La loterie de la boutique : chances par rareté (en %, le reste donne des points), et les points
 *  donnés quand le joueur a déjà tous les cosmétiques de la rareté tirée. */
const LOTERIE = {
  // un tour par jour : un légendaire tous les ~2 mois, un mythique tous les ~13 mois (économie des
  // cosmétiques : outils/economie-cosmetiques.js) ; le reste, des jetons
  chances: { commun: 52, rare: 22, epique: 6, legendaire: 1.5, mythique: 0.25 },
  pointsRate: 8,
  pointsSiDeja: { commun: 3, rare: 8, epique: 20, legendaire: 50, mythique: 120 },
  // le gros lot : la cape sur mesure, tirée à part, avant tout le reste (en %)
  jackpot: 0.2,
  // les gains bonus, tirés à part juste après le gros lot (en %) : pas des cosmétiques, des avantages
  bonus: [
    { type: "tours", n: 2, chance: 3 },
    { type: "express", heures: 24, chance: 1.5 },
    { type: "emplacement", n: 1, chance: 0.3 },
  ],
};
/** Ce que la loterie peut donner pour cette rareté : ni l'équipe, ni les pièces uniques, ni le gros lot. */
// ni l'équipe, ni les pièces uniques, ni le gros lot, ni les récompenses de saison et de parrainage
const lotsLoterie = (rarete) => [...cosmetiques.values()].filter((c) => c.rarete === rarete && !["equipe", "saison", "parrainage", "secret", "boutique", "club"].includes(c.acces) && !c.unique && !c.jackpot && !c.prestige);
const gainSurMesure = () => [...cosmetiques.values()].find((c) => c.jackpot) || null;
const jourActuel = () => new Date().toISOString().slice(0, 10);
const demainMinuit = () => {
  const d = new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
};

/** Le joueur qui a déjà cette pièce unique (null : personne). */
const proprietaireUnique = (id) => Object.values(comptes).find((c) => (c.debloques || []).includes(id)) || null;

const urlTexture = (hash) => `${URL_PUBLIQUE}/textures/${hash}`;
/** Ce que le site et le launcher affichent d'un cosmétique porté. */
/** Adresse du modèle 3D d'un cosmétique (chapeaux, masques, objets de dos), ou null. */
const urlModele = (c) => (c && c.modele ? `${URL_PUBLIQUE}/modeles/${c.cle || c.id}.json` : null);
const resume = (c) => (c ? { id: c.id, nom: c.nom, style: c.style || null, url: urlTexture(c.hash), rarete: c.rarete, elytres: c.hashElytres ? urlTexture(c.hashElytres) : null, modele: urlModele(c) } : null);
/** Les styles d'un cosmétique, pour le site et le launcher : nom, pastille, texture et modèle. */
const stylesDe = (c, compte) =>
  (c.styles || []).map((s) => ({
    id: s.id,
    nom: s.nom,
    teinte: s.teinte,
    acces: s.acces || "inclus",
    prix: s.prix || 0,
    palier: s.acces === "vote" ? palierDuStyle(c, s) : null,
    possede: compte ? styleDispo(compte, c, s.id) : !s.acces || s.acces === "inclus",
    url: urlTexture(c.variantes[s.id].hash),
    modele: urlModele(enStyle(c, s.id)),
  }));

/** Ce qui est posé sur la tête, dans l'ordre : le chapeau, puis le masque par-dessus. Un casque
 *  qui couvre tout le visage (« visage » au catalogue) ne laisse pas de place à un masque. */
function coiffure(compte) {
  const chapeau = porte(compte, "chapeau");
  const masque = porte(compte, "masque");
  return [chapeau, chapeau && chapeau.visage ? null : masque].filter(Boolean);
}

/** Les cosmétiques en 3D dans Horizon : ce serveur répond comme le service de cosmétiques
 *  d'Horizon (le launcher le lance avec HORIZON_COSMETICS_API), voir horizon.js. */
const modelesLus = new Map();
const horizon = require("./horizon").service({
  compteParUuid,
  // « par-dessus l'armure » (choix du joueur) : les objets un peu plus grands, au-dessus du casque et
  // du plastron ; leur clé change pour qu'Horizon ne garde pas l'ancienne version en cache
  portes: (compte) =>
    [...coiffure(compte), porte(compte, "ailes")]
      .filter((c) => c && c.modele)
      // (un chapeau passe alors dans un emplacement que le casque ne cache pas, voir horizon.js)
      .map((c) => (compte.surArmure ? { ...c, cleModele: c.cle || c.id, cle: `${c.cle || c.id}--armure`, surArmure: true } : c))
      // un masque monté ou descendu par le joueur : décalé dans son modèle, sous une autre clé
      .map((c) => {
        const h = hauteurDe(compte, c);
        return h ? { ...c, cleModele: c.cleModele || c.cle || c.id, cle: `${c.cle || c.id}--h${h > 0 ? "p" : "m"}${Math.abs(h)}`, hauteur: h } : c;
      })
      // un regard aux yeux écartés ou resserrés : pareil, sous une autre clé
      .map((c) => {
        const e = ecartDe(compte, c);
        return e ? { ...c, cleModele: c.cleModele || c.cle || c.id, cle: `${c.cle || c.id}--e${e > 0 ? "p" : "m"}${Math.abs(e)}`, ecart: e } : c;
      }),
  modeleDe: (c) => {
    const cle = c.cleModele || c.cle || c.id;
    if (!modelesLus.has(cle)) {
      // ceux du catalogue, puis ceux dessinés par les joueurs (le drapeau de faction)
      const perso = path.join(DOSSIER_MODELES_PERSO, cle + ".json");
      const fichier = cle.includes("--perso-") && fs.existsSync(perso) ? perso : path.join(DOSSIER_COSMETIQUES, "modeles", cle + ".json");
      try {
        modelesLus.set(cle, JSON.parse(fs.readFileSync(fichier, "utf8")));
      } catch {
        modelesLus.set(cle, null);
      }
    }
    return modelesLus.get(cle);
  },
});

/** L'écartement des yeux choisi pour un regard (masque qui n'est que des yeux) : de -1 à 2 pixels
 *  de chaque côté (négatif : plus serrés). */
const ECART_MIN = -1, ECART_MAX = 2;
/** Ceux dont les yeux s'écartent : les regards (masques faits seulement d'yeux), les lunettes et le monocle. */
const ecartable = (c) => !!(c && c.type === "masque" && (c.yeux || /^(lunettes-|aviateurs-|monocle-)/.test(c.id)));
const ecartDe = (compte, c) => (compte && ecartable(c) ? Math.max(ECART_MIN, Math.min(ECART_MAX, Math.round((compte.ecarts || {})[c.id] || 0))) : 0);
/** Le devant du calque de la tête (x 40 à 47, y 8 à 15) : chaque moitié écartée de e pixels. */
function ecarterYeux(pixels, e) {
  if (!e) return pixels;
  const sortie = new Uint8Array(pixels);
  for (let y = 8; y < 16; y++)
    for (let x = 40; x < 48; x++) {
      // la moitié gauche part vers la gauche, la droite vers la droite (e > 0)
      // le pixel du bord de la moitié se répète : le pont des lunettes s'étire au lieu de se couper
      const src = x < 44 ? Math.max(40, Math.min(43, x + e)) : Math.max(44, Math.min(47, x - e));
      sortie.set(pixels.subarray((y * 64 + src) * 4, (y * 64 + src) * 4 + 4), (y * 64 + x) * 4);
    }
  return sortie;
}
/** La hauteur choisie par le joueur pour un masque (lunettes, moustache…) : de -2 à 2 pixels. */
const hauteurDe = (compte, c) => (compte && c && c.type === "masque" ? Math.max(-2, Math.min(2, Math.round((compte.hauteurs || {})[c.id] || 0))) : 0);
/** Le dessin d'un masque sur le calque de la tête, monté (n > 0) ou descendu (n < 0) de n lignes. */
function decalerCalqueTete(pixels, n) {
  if (!n) return pixels;
  const sortie = new Uint8Array(pixels);
  // les quatre faces du tour de la tête (calque : x de 32 à 64, y de 8 à 16)
  for (let x = 32; x < 64; x++)
    for (let y = 8; y < 16; y++) {
      const src = y + n;
      const o = (y * 64 + x) * 4;
      if (src >= 8 && src < 16) sortie.set(pixels.subarray((src * 64 + x) * 4, (src * 64 + x) * 4 + 4), o);
      else sortie.fill(0, o, o + 4);
    }
  return sortie;
}

/** Skin du joueur avec ce qu'il porte posé sur les calques du skin : le sac à dos (calque du corps),
 *  puis le chapeau et le masque (calque de la tête). C'est ce que le jeu affiche, sans aucun mod.
 *  Gardé dans textures/ ; null s'il n'y a rien à poser. */
const apparences = new Map(); // `${hashSkin}:${ids}` → hash de l'image composée
function hashApparence(compte) {
  const poses = [porte(compte, "ailes"), ...coiffure(compte)].filter(Boolean);
  if (!poses.length) return null;
  const base = compte.skin ? compte.skin.hash : "steve";
  const cle = `${base}:${poses.map((c) => (c.cle || c.id) + (hauteurDe(compte, c) ? "@" + hauteurDe(compte, c) : "") + (ecartDe(compte, c) ? "~" + ecartDe(compte, c) : "")).join("+")}`;
  if (apparences.has(cle)) return apparences.get(cle);
  try {
    const fichierSkin = compte.skin ? path.join(DOSSIER_TEXTURES, compte.skin.hash + ".png") : path.join(DOSSIER_SITE, "steve.png");
    const skin = en64(png.decoder(fs.readFileSync(fichierSkin)));
    const px = skin.pixels;
    for (const c of poses) {
      // chaque cosmétique ne dessine que sur son calque : on recopie ses pixels non transparents
      const dessin = png.decoder(fs.readFileSync(path.join(DOSSIER_TEXTURES, c.hash + ".png")));
      if (dessin.largeur !== 64 || dessin.hauteur !== 64) continue;
      // un masque monté ou descendu par le joueur (à la hauteur de ses yeux)
      const pixels = ecarterYeux(decalerCalqueTete(dessin.pixels, hauteurDe(compte, c)), ecartDe(compte, c));
      for (let o = 0; o < 64 * 64 * 4; o += 4) {
        if (pixels[o + 3] > 0) px.set(pixels.subarray(o, o + 4), o);
      }
    }
    const octets = png.encoder(64, 64, px);
    const hash = crypto.createHash("sha256").update(octets).digest("hex");
    const fichier = path.join(DOSSIER_TEXTURES, hash + ".png");
    if (!fs.existsSync(fichier)) fs.writeFileSync(fichier, octets);
    apparences.set(cle, hash);
    return hash;
  } catch (e) {
    console.warn(`Coiffure de ${compte.pseudo} non posée : ${e.message}`);
    return null;
  }
}

/** Un skin de l'ancien format 64 × 32 passé en 64 × 64 (bras et jambe gauches = ceux de droite),
 *  pour avoir les calques du corps et des membres. */
function en64(skin) {
  if (skin.hauteur === 64) return skin;
  const px = new Uint8Array(64 * 64 * 4);
  px.set(skin.pixels.subarray(0, 64 * 32 * 4), 0);
  const copier = (sx, sy, dx, dy) => {
    for (let y = 0; y < 16; y++) px.set(skin.pixels.subarray(((sy + y) * 64 + sx) * 4, ((sy + y) * 64 + sx + 16) * 4), ((dy + y) * 64 + dx) * 4);
  };
  copier(0, 16, 16, 48); // jambe
  copier(40, 16, 32, 48); // bras
  return { largeur: 64, hauteur: 64, pixels: px };
}

/** Profil complet (avec la propriété « textures » signée) pour le jeu et le serveur Minecraft :
 *  le skin (avec le chapeau), la cape, et les ailes en texture d'élytres. */
function profilComplet(compte, signer) {
  const textures = {};
  const apparence = hashApparence(compte);
  if (compte.skin || apparence) {
    textures.SKIN = { url: apparence ? urlTexture(apparence) : urlSkin(compte) };
    if (compte.skin && compte.skin.fin) textures.SKIN.metadata = { model: "slim" };
  }
  const cape = capeDe(compte);
  if (cape) textures.CAPE = { url: urlTexture(cape.hash) };
  const ailes = porte(compte, "ailes");
  if (ailes && ailes.hashElytres) textures.ELYTRA = { url: urlTexture(ailes.hashElytres) };
  const valeur = Buffer.from(
    JSON.stringify({ timestamp: Date.now(), profileId: compte.uuid, profileName: compte.pseudo, textures })
  ).toString("base64");
  return profilAvec(compte, valeur, signer);
}

/** Un skin envoyé : un PNG de 64 × 64 (ou 64 × 32, ancien format), au plus 32 Ko. */
function skinValide(octets) {
  if (octets.length < 24 || octets.length > 32 * 1024) return false;
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!signature.every((o, i) => octets[i] === o)) return false;
  if (octets.toString("ascii", 12, 16) !== "IHDR") return false;
  const largeur = octets.readUInt32BE(16);
  const hauteur = octets.readUInt32BE(20);
  return largeur === 64 && (hauteur === 64 || hauteur === 32);
}

/** Le profil avec sa propriété « textures » (base64), signée avec la clé du serveur si demandé. */
function profilAvec(compte, textures, signer) {
  const propriete = { name: "textures", value: textures };
  if (signer) propriete.signature = crypto.sign("sha1", Buffer.from(textures), clePrivee).toString("base64");
  return { id: compte.uuid, name: compte.pseudo, properties: [propriete] };
}

// Limite des essais par adresse (connexion et inscription)
const essais = new Map();
function tropDEssais(ip, type, max, fenetreMs) {
  const cle = type + ":" + ip;
  const maintenant = Date.now();
  const liste = (essais.get(cle) || []).filter((t) => maintenant - t < fenetreMs);
  liste.push(maintenant);
  essais.set(cle, liste);
  return liste.length > max;
}
setInterval(() => {
  const maintenant = Date.now();
  for (const [k, liste] of essais) if (liste.every((t) => maintenant - t > 3600 * 1000)) essais.delete(k);
  for (const [k, e] of entrees) if (e.expire < maintenant) entrees.delete(k);
  for (const [k, l] of liensSite) if (l.expire < maintenant) liensSite.delete(k);
  for (const [k, e] of etatsOauth) if (e.expire < maintenant) etatsOauth.delete(k);
  for (const [k, e] of attentesLauncher) if (e.expire < maintenant) attentesLauncher.delete(k);
}, 60 * 1000).unref();

// ───────────────────────── HTTP ─────────────────────────

class Refus extends Error {
  constructor(statut, erreur, message) {
    super(message);
    this.statut = statut;
    this.erreur = erreur;
  }
}
const interdit = (message) => new Refus(403, "ForbiddenOperationException", message);
const invalide = (message) => new Refus(400, "IllegalArgumentException", message);

function repondre(res, statut, corps) {
  res.setHeader("X-Authlib-Injector-API-Location", API_YGGDRASIL + "/");
  if (corps === undefined) {
    res.writeHead(statut);
    return res.end();
  }
  res.writeHead(statut, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(corps));
}

function lireCorps(req, max = 16 * 1024) {
  return new Promise((ok, ko) => {
    let taille = 0;
    const morceaux = [];
    req.on("data", (m) => {
      taille += m.length;
      if (taille > max) {
        ko(invalide("Requête trop grande."));
        req.destroy();
      } else morceaux.push(m);
    });
    req.on("end", () => {
      if (!morceaux.length) return ok({});
      try {
        ok(JSON.parse(Buffer.concat(morceaux).toString("utf8")));
      } catch {
        ko(invalide("JSON invalide."));
      }
    });
    req.on("error", ko);
  });
}

/** Adresse du client. Derrière un proxy (DERRIERE_PROXY=1) : X-Forwarded-For posé par le proxy ;
 *  sans proxy, cet en-tête est ignoré (n'importe qui pourrait l'inventer). */
function ipDe(req) {
  const transmis = process.env.DERRIERE_PROXY === "1" ? req.headers["x-forwarded-for"] : null;
  return (transmis ? String(transmis).split(",")[0] : req.socket.remoteAddress || "").trim();
}

const routes = {
  // Métadonnées Yggdrasil (sous /yggdrasil/ : la racine est le site)
  "GET /": () => ({
    meta: {
      serverName: NOM_SERVEUR,
      implementationName: "serveur-auth (SparnaCraft launcher)",
      implementationVersion: "1.1.0",
      "feature.non_email_login": true,
      links: { homepage: URL_PUBLIQUE + "/", register: URL_PUBLIQUE + "/#inscription" },
    },
    // les skins viennent de ce serveur : authlib-injector n'accepte que les domaines listés ici
    skinDomains: [new URL(URL_PUBLIQUE).hostname],
    signaturePublickey: clePubliquePem,
  }),

  // Inscription (propre à ce serveur, utilisée par le bouton « Créer un compte » du launcher)
  "POST /api/register": async (req, corps) => {
    if (tropDEssais(ipDe(req), "inscription", 3, 3600 * 1000)) throw interdit("Trop de comptes créés depuis cette adresse, réessaie plus tard.");
    const { username, password } = corps;
    if (!pseudoValide(username)) throw invalide("Le pseudo doit faire 3 à 16 caractères : lettres, chiffres et _ seulement.");
    if (typeof password !== "string" || password.length < 6 || password.length > 200) throw invalide("Le mot de passe doit faire au moins 6 caractères.");
    const cle = username.toLowerCase();
    if (comptes[cle]) throw interdit("Ce pseudo est déjà pris.");
    // le parrain (facultatif) : vérifié avant de créer le compte, pour ne rien créer à moitié
    const parrain = typeof corps.parrain === "string" && corps.parrain.trim() ? progression.parrainValable(null, corps.parrain) : null;
    if (parrain && parrain.pseudo.toLowerCase() === cle) throw invalide("Tu ne peux pas être ton propre parrain.");
    const sel = crypto.randomBytes(16).toString("hex");
    comptes[cle] = { pseudo: username, uuid: uuidHorsLigne(username), sel, hash: hacher(password, sel), cree: Date.now() };
    if (parrain) progression.declarerParrain(comptes[cle], parrain.pseudo);
    progression.nouveauCompte(comptes[cle]);
    progression.verifier(comptes[cle]);
    sauverComptes();
    oublierSkinSolo(comptes[cle].uuid);
    console.log(`Nouveau compte : ${username}${parrain ? ` (parrainé par ${parrain.pseudo})` : ""}`);
    return { id: comptes[cle].uuid, name: username };
  },

  "POST /authserver/authenticate": async (req, corps) => {
    if (tropDEssais(ipDe(req), "connexion", 10, 10 * 60 * 1000)) throw interdit("Trop d'essais, réessaie dans quelques minutes.");
    const { username, password, requestUser } = corps;
    const compte = typeof username === "string" ? comptes[username.toLowerCase()] : null;
    if (!compte || typeof password !== "string" || !motDePasseOk(compte, password)) throw interdit("Pseudo ou mot de passe incorrect.");
    const clientToken = typeof corps.clientToken === "string" && corps.clientToken ? corps.clientToken : nouveauJeton();
    const profil = { id: compte.uuid, name: compte.pseudo };
    const reponse = { accessToken: emettreJeton(compte.uuid, clientToken), clientToken, availableProfiles: [profil], selectedProfile: profil };
    if (requestUser) reponse.user = { id: compte.uuid, properties: [] };
    compterConnexion(compte);
    return reponse;
  },

  "POST /authserver/refresh": async (req, corps) => {
    const j = jetonValide(corps.accessToken, corps.clientToken);
    const compte = j && compteParUuid(j.uuid);
    if (!compte) throw interdit("Jeton invalide.");
    delete jetons[corps.accessToken];
    const profil = { id: compte.uuid, name: compte.pseudo };
    const reponse = { accessToken: emettreJeton(compte.uuid, j.clientToken), clientToken: j.clientToken, selectedProfile: profil };
    if (corps.requestUser) reponse.user = { id: compte.uuid, properties: [] };
    return reponse;
  },

  "POST /authserver/validate": async (req, corps) => {
    if (!jetonValide(corps.accessToken, corps.clientToken)) throw interdit("Jeton invalide.");
    return undefined; // 204
  },

  "POST /authserver/invalidate": async (req, corps) => {
    if (jetons[corps.accessToken]) {
      delete jetons[corps.accessToken];
      sauverJetons();
    }
    return undefined;
  },

  "POST /authserver/signout": async (req, corps) => {
    const compte = typeof corps.username === "string" ? comptes[corps.username.toLowerCase()] : null;
    if (!compte || typeof corps.password !== "string" || !motDePasseOk(compte, corps.password)) throw interdit("Pseudo ou mot de passe incorrect.");
    for (const [t, j] of Object.entries(jetons)) if (j.uuid === compte.uuid) delete jetons[t];
    sauverJetons();
    return undefined;
  },

  // Le jeu annonce qu'il rejoint un serveur
  "POST /sessionserver/session/minecraft/join": async (req, corps) => {
    const j = jetonValide(corps.accessToken);
    if (!j || j.uuid !== corps.selectedProfile || typeof corps.serverId !== "string") throw interdit("Jeton invalide.");
    entrees.set(corps.serverId, { uuid: j.uuid, ip: ipDe(req), expire: Date.now() + DUREE_JOIN_MS });
    return undefined;
  },

  // Le serveur Minecraft vérifie le joueur
  "GET /sessionserver/session/minecraft/hasJoined": async (req, corps, url) => {
    const e = entrees.get(url.searchParams.get("serverId") || "");
    const compte = e && e.expire > Date.now() && compteParUuid(e.uuid);
    if (!compte || compte.pseudo !== url.searchParams.get("username")) return undefined; // 204 : refusé
    const ip = url.searchParams.get("ip");
    if (ip && e.ip && ip !== e.ip) return undefined;
    entrees.delete(url.searchParams.get("serverId"));
    return profilComplet(compte, true);
  },

  "POST /api/profiles/minecraft": async (req, corps) => {
    if (!Array.isArray(corps)) throw invalide("Liste de pseudos attendue.");
    return corps
      .slice(0, 100)
      .filter((n) => typeof n === "string")
      .map((n) => comptes[n.toLowerCase()])
      .filter(Boolean)
      .map((c) => ({ id: c.uuid, name: c.pseudo }));
  },

  // ───── Social : amis, demandes, présence (jeton du launcher dans « Authorization: Bearer ») ─────

  "GET /api/amis": async (req) => {
    const moi = joueurConnecte(req);
    const profil = (uuid) => {
      const c = compteParUuid(uuid);
      return c ? { id: c.uuid, name: c.pseudo } : null;
    };
    const amis = social.amities
      .filter((p) => p.includes(moi.uuid))
      .map((p) => profil(p[0] === moi.uuid ? p[1] : p[0]))
      .filter(Boolean)
      .map((a) => ({ ...a, ...statutDe(a.id) }));
    const recues = social.demandes.filter((d) => d.vers === moi.uuid).map((d) => profil(d.de)).filter(Boolean);
    const envoyees = social.demandes.filter((d) => d.de === moi.uuid).map((d) => profil(d.vers)).filter(Boolean);
    return { amis, recues, envoyees };
  },

  // Demande d'ami par pseudo. Si l'autre m'avait déjà demandé : nous devenons amis.
  "POST /api/amis/demande": async (req, corps) => {
    const moi = joueurConnecte(req);
    if (tropDEssais(moi.uuid, "demande", 30, 3600 * 1000)) throw interdit("Trop de demandes envoyées, réessaie plus tard.");
    const autre = typeof corps.pseudo === "string" ? comptes[corps.pseudo.trim().toLowerCase()] : null;
    if (!autre) throw new Refus(404, "NotFound", "Aucun joueur ne porte ce pseudo.");
    if (autre.uuid === moi.uuid) throw invalide("Tu ne peux pas t'ajouter toi-même.");
    if (sontAmis(moi.uuid, autre.uuid)) throw interdit(`${autre.pseudo} est déjà ton ami.`);
    if (social.demandes.some((d) => d.de === moi.uuid && d.vers === autre.uuid)) throw interdit(`Demande déjà envoyée à ${autre.pseudo}.`);
    const inverse = social.demandes.findIndex((d) => d.de === autre.uuid && d.vers === moi.uuid);
    if (inverse >= 0) {
      social.demandes.splice(inverse, 1);
      social.amities.push([moi.uuid, autre.uuid]);
      sauverSocial();
      return { etat: "acceptee", name: autre.pseudo };
    }
    social.demandes.push({ de: moi.uuid, vers: autre.uuid, cree: Date.now() });
    sauverSocial();
    progression.notifier(autre, "ami", "Demande d'ami", `${moi.pseudo} veut devenir ton ami.`, "#joueurs?p=" + encodeURIComponent(moi.pseudo));
    ecrireJson("comptes.json", comptes);
    return { etat: "envoyee", name: autre.pseudo };
  },

  "POST /api/amis/accepter": async (req, corps) => {
    const moi = joueurConnecte(req);
    const i = social.demandes.findIndex((d) => d.de === corps.id && d.vers === moi.uuid);
    if (i < 0) throw new Refus(404, "NotFound", "Cette demande n'existe plus.");
    social.demandes.splice(i, 1);
    if (!sontAmis(moi.uuid, corps.id)) social.amities.push([corps.id, moi.uuid]);
    sauverSocial();
    progression.notifier(compteParUuid(corps.id), "ami", "Nouvel ami", `${moi.pseudo} a accepté ta demande d'ami.`, "#joueurs?p=" + encodeURIComponent(moi.pseudo));
    progression.verifier(moi);
    progression.verifier(compteParUuid(corps.id));
    return undefined;
  },

  // Refuser une demande reçue ou annuler une demande envoyée
  "POST /api/amis/refuser": async (req, corps) => {
    const moi = joueurConnecte(req);
    social.demandes = social.demandes.filter((d) => !((d.de === corps.id && d.vers === moi.uuid) || (d.de === moi.uuid && d.vers === corps.id)));
    sauverSocial();
    return undefined;
  },

  "POST /api/amis/retirer": async (req, corps) => {
    const moi = joueurConnecte(req);
    social.amities = social.amities.filter((p) => !(p.includes(moi.uuid) && p.includes(corps.id)));
    sauverSocial();
    return undefined;
  },

  // ───── Connexion au site depuis le launcher ─────

  // Le launcher (déjà connecté) demande un code à usage unique, valable 2 minutes, puis ouvre le
  // site avec ce code dans l'adresse (#code=…) : le site l'échange contre sa propre session.
  "POST /api/lien-site": async (req) => {
    const moi = joueurConnecte(req);
    const code = crypto.randomBytes(24).toString("base64url");
    liensSite.set(code, { uuid: moi.uuid, expire: Date.now() + 2 * 60 * 1000 });
    return { code };
  },

  "POST /api/lien-site/echange": async (req, corps) => {
    if (tropDEssais(ipDe(req), "lien", 20, 10 * 60 * 1000)) throw interdit("Trop d'essais, réessaie dans quelques minutes.");
    const lien = typeof corps.code === "string" ? liensSite.get(corps.code) : null;
    if (lien) liensSite.delete(corps.code);
    const compte = lien && lien.expire > Date.now() && compteParUuid(lien.uuid);
    if (!compte) throw interdit("Ce lien de connexion a expiré : reconnecte-toi.");
    const clientToken = typeof corps.clientToken === "string" && corps.clientToken ? corps.clientToken : nouveauJeton();
    return { accessToken: emettreJeton(compte.uuid, clientToken), clientToken, name: compte.pseudo };
  },

  // ───── Compte et skin (launcher et site) ─────

  "GET /api/moi": async (req) => {
    const moi = joueurConnecte(req);
    const cape = capeDe(moi);
    return {
      id: moi.uuid,
      name: moi.pseudo,
      cree: moi.cree,
      // admin ou staff : le site montre le lien du panneau (qui demande encore un code)
      role: panneau.roleDe(moi),
      skin: moi.skin ? { url: urlSkin(moi), fin: !!moi.skin.fin } : null,
      cape: cape ? { id: cape.id, nom: cape.nom, url: urlTexture(cape.hash) } : null,
      chapeau: resume(porte(moi, "chapeau")),
      // pas de masque sous un casque qui couvre le visage (comme en jeu)
      masque: (() => {
        const m = coiffure(moi).find((c) => c.type === "masque") || null;
        const r = resume(m);
        return r ? { ...r, hauteur: hauteurDe(moi, m), ecart: ecartDe(moi, m) } : r;
      })(),
      ailes: resume(porte(moi, "ailes")),
      // comptes liés (Google, Discord, Microsoft) ; sans mot de passe, le launcher ne peut pas s'y connecter
      liens: Object.keys(moi.liens || {}),
      motDePasse: !!moi.hash,
      email: moi.email || null,
      // offres de troc reçues en attente (pastille du menu)
      trocs: troc.enAttentePour(moi.uuid),
      // l'équipe : les demandes de support encore à traiter (pastille du Panneau admin)
      support: moi.role ? support.ouvertes() : 0,
      jetons: voteDe(moi.uuid).points,
      // la progression : succès débloqués à l'instant, coffres prêts, parrain encore possible
      succesNouveaux: progression.verifier(moi).length,
      coffresPrets: progression.coffresPrets(moi),
      parrainPossible: progression.peutDeclarer(moi),
      // son titre de succès, affiché sous son pseudo
      titre: progression.titreDe(moi),
      // le grade de soutien (un an) et les Étoiles, la monnaie des cosmétiques payée en euros (soutien.js)
      grade: soutien.gradeDe(moi),
      club: soutien.clubDe(moi),
      remise: soutien.avantages(moi).remise,
      etoiles: soutien.etoilesDe(moi),
      // la chasse aux secrets (le menu du compte l'affiche)
      secrets: progression.secretsDe(moi),
    };
  },

  // ───── Google, Discord, Microsoft ─────

  "GET /api/oauth": async () => ({ fournisseurs: oauth.disponibles() }),

  // Le launcher attend la fin de sa connexion Google & co (il a ouvert /oauth/<f>/debut?launcher=<nonce>
  // dans le navigateur) : { attente: true } tant que le joueur n'a pas fini, puis sa session.
  "POST /api/oauth/launcher": async (req, corps) => {
    if (!nonceValide(corps.nonce)) throw invalide("Nonce invalide.");
    const a = attentesLauncher.get(corps.nonce);
    if (!a || a.expire < Date.now()) return { attente: true };
    attentesLauncher.delete(corps.nonce);
    if (a.erreur) throw interdit(a.erreur);
    const compte = compteParUuid(a.uuid);
    if (!compte) throw interdit("Ce compte n'existe plus.");
    const clientToken = typeof corps.clientToken === "string" && corps.clientToken ? corps.clientToken : nouveauJeton();
    const profil = { id: compte.uuid, name: compte.pseudo };
    return { accessToken: emettreJeton(compte.uuid, clientToken), clientToken, selectedProfile: profil };
  },


  // Lier un compte Google & co au compte connecté : l'adresse où aller
  "POST /api/oauth/lier": async (req, corps) => {
    const moi = joueurConnecte(req);
    const f = String(corps.fournisseur || "");
    if (!oauth.config(f)) throw new Refus(404, "NotFound", "Cette connexion n'est pas disponible.");
    return { url: nouvelEtatOauth(f, "lier", moi.uuid) };
  },

  "POST /api/oauth/delier": async (req, corps) => {
    const moi = joueurConnecte(req);
    const f = String(corps.fournisseur || "");
    const restants = Object.keys(moi.liens || {}).filter((x) => x !== f);
    if (!moi.hash && !restants.length) throw interdit("Choisis d'abord un mot de passe : sinon tu ne pourrais plus te connecter.");
    if (moi.liens) delete moi.liens[f];
    sauverComptes();
    return undefined;
  },

  // Ce que le site affiche : téléchargement, carte, Discord, adresse du serveur
  "GET /api/site": async () => ({
    nom: NOM_SERVEUR,
    telechargement: process.env.URL_TELECHARGEMENT || "https://github.com/evandominique99-ux/Projet-Launcher/releases/latest",
    carte: process.env.URL_CARTE || "",
    discord: process.env.URL_DISCORD || "https://discord.gg/WKBTk4XkdG",
    adresse: process.env.ADRESSE_MC || "",
    joueurs: Object.keys(comptes).length,
    enLigne: [...presences.values()].filter((p) => Date.now() - p.vu < PRESENCE_MS).length,
    // les variantes (styles en plus du style de base) des cosmétiques ouverts à tous, arrondies à la dizaine du dessous : « plus de … variantes »
    variantes: Math.floor([...cosmetiques.values()].filter((c) => c.acces !== "equipe").reduce((n, c) => n + Math.max(0, (c.styles || []).length - 1), 0) / 10) * 10,
  }),

  // Mon profil : les statistiques du joueur
  "GET /api/moi/stats": async (req) => {
    const moi = joueurConnecte(req);
    const v = votes[moi.uuid] || { points: 0, total: 0, mois: {} };
    const p = presences.get(moi.uuid);
    return {
      inscription: moi.cree,
      derniereConnexion: moi.derniere || null,
      connexions: moi.connexions || 0,
      tempsLauncherMin: Math.round((moi.tempsLauncherMs || 0) / 60000),
      tempsJeuMin: Math.round((moi.tempsJeuMs || 0) / 60000),
      parties: moi.parties || 0,
      amis: social.amities.filter((x) => x.includes(moi.uuid)).length,
      votes: v.total,
      votesMois: v.mois[moisActuel()] || 0,
      points: v.points,
      capes: [...cosmetiques.values()].filter((c) => peutPorter(moi, c)).length,
      capesTotal: cosmetiques.size,
      enLigne: !!p && Date.now() - p.vu < PRESENCE_MS,
    };
  },

  "POST /api/motdepasse": async (req, corps) => {
    const moi = joueurConnecte(req);
    if (tropDEssais(moi.uuid, "motdepasse", 5, 10 * 60 * 1000)) throw interdit("Trop d'essais, réessaie dans quelques minutes.");
    // un compte créé avec Google, Discord ou Microsoft choisit son premier mot de passe sans « ancien »
    if (moi.hash && (typeof corps.ancien !== "string" || !motDePasseOk(moi, corps.ancien))) throw interdit("Mot de passe actuel incorrect.");
    if (typeof corps.nouveau !== "string" || corps.nouveau.length < 6 || corps.nouveau.length > 200) throw invalide("Le nouveau mot de passe doit faire au moins 6 caractères.");
    moi.sel = crypto.randomBytes(16).toString("hex");
    moi.hash = hacher(corps.nouveau, moi.sel);
    sauverComptes();
    // les autres sessions sont fermées, celle qui a fait la demande reste
    const actuel = String(req.headers["authorization"] || "").slice(7).trim();
    for (const [t, j] of Object.entries(jetons)) if (j.uuid === moi.uuid && t !== actuel) delete jetons[t];
    sauverJetons();
    return undefined;
  },

  // Nouveau skin : { png: base64, fin: bool } (64 × 64 ou 64 × 32)
  "POST /api/skin": async (req, corps) => {
    const moi = joueurConnecte(req);
    if (tropDEssais(moi.uuid, "skin", 20, 3600 * 1000)) throw interdit("Trop de changements de skin, réessaie plus tard.");
    const octets = typeof corps.png === "string" ? Buffer.from(corps.png, "base64") : Buffer.alloc(0);
    if (!skinValide(octets)) throw invalide("Le skin doit être une image PNG de 64 × 64 (ou 64 × 32) pixels.");
    const hash = crypto.createHash("sha256").update(octets).digest("hex");
    const fichier = path.join(DOSSIER_TEXTURES, hash + ".png");
    if (!fs.existsSync(fichier)) fs.writeFileSync(fichier, octets);
    moi.skin = { hash, fin: !!corps.fin };
    sauverComptes();
    return { url: urlSkin(moi), fin: moi.skin.fin };
  },

  // Skin du mode solo (pseudo hors ligne, sans compte) : { pseudo, clientToken, png: base64, fin }.
  // Le jeu le voit en solo. Un pseudo qui est déjà un compte du serveur est refusé (son skin se
  // change avec le compte) ; un autre launcher ne peut pas le remplacer pendant 30 jours.
  "POST /api/skin-solo": async (req, corps) => {
    if (tropDEssais(ipDe(req), "skin-solo", 30, 3600 * 1000)) throw interdit("Trop de changements de skin, réessaie plus tard.");
    if (!pseudoValide(corps.pseudo)) throw invalide("Le pseudo doit faire 3 à 16 caractères : lettres, chiffres et _ seulement.");
    if (typeof corps.clientToken !== "string" || corps.clientToken.length < 16) throw invalide("Identifiant du launcher manquant.");
    if (comptes[corps.pseudo.toLowerCase()]) throw interdit(`« ${corps.pseudo} » est le pseudo d'un compte du serveur : connecte-toi avec ce compte pour changer son skin, ou prends un autre pseudo en solo.`);
    const uuid = uuidHorsLigne(corps.pseudo);
    const proprio = crypto.createHash("sha256").update(corps.clientToken).digest("hex");
    const avant = skinsSolo[uuid];
    if (corps.supprimer) {
      if (avant && avant.proprio === proprio) {
        delete skinsSolo[uuid];
        sauverSkinsSolo();
      }
      return undefined;
    }
    if (avant && avant.proprio !== proprio && Date.now() - avant.change < 30 * 24 * 3600 * 1000) {
      throw interdit(`Le pseudo « ${corps.pseudo} » a déjà un skin solo, choisi depuis un autre launcher.`);
    }
    const octets = typeof corps.png === "string" ? Buffer.from(corps.png, "base64") : Buffer.alloc(0);
    if (!skinValide(octets)) throw invalide("Le skin doit être une image PNG de 64 × 64 (ou 64 × 32) pixels.");
    const hash = crypto.createHash("sha256").update(octets).digest("hex");
    const fichier = path.join(DOSSIER_TEXTURES, hash + ".png");
    if (!fs.existsSync(fichier)) fs.writeFileSync(fichier, octets);
    skinsSolo[uuid] = { pseudo: corps.pseudo, hash, fin: !!corps.fin, proprio, change: Date.now() };
    sauverSkinsSolo();
    return { id: uuid, url: urlTexture(hash), fin: !!corps.fin };
  },

  // Ferme toutes les sessions du compte (site, launcher, autres navigateurs)
  "POST /api/deconnexion-partout": async (req) => {
    const moi = joueurConnecte(req);
    for (const [t, j] of Object.entries(jetons)) if (j.uuid === moi.uuid) delete jetons[t];
    sauverJetons();
    presences.delete(moi.uuid);
    return undefined;
  },

  "POST /api/skin/supprimer": async (req) => {
    const moi = joueurConnecte(req);
    delete moi.skin;
    sauverComptes();
    return undefined;
  },

  // Le launcher signale qu'il est ouvert (et si une partie tourne) ; sans signe depuis 3 min : hors ligne
  "POST /api/presence": async (req, corps) => {
    const moi = joueurConnecte(req);
    if (corps.horsLigne) {
      presences.delete(moi.uuid);
      return undefined;
    }
    const detail = typeof corps.detail === "string" ? corps.detail.slice(0, 60) : "";
    // temps passé sur le launcher et en jeu (statistiques du profil) : l'écart depuis le dernier signe
    // s'il est récent ; une partie de plus quand on passe de « en ligne » à « en jeu »
    const avant = presences.get(moi.uuid);
    if (avant && Date.now() - avant.vu < PRESENCE_MS) {
      const ecart = Date.now() - avant.vu;
      moi.tempsLauncherMs = (moi.tempsLauncherMs || 0) + ecart;
      if (avant.enJeu) moi.tempsJeuMs = (moi.tempsJeuMs || 0) + ecart;
      if (avant.enJeu) progression.tempsDeJeu(moi, ecart);
      if (corps.enJeu && !avant.enJeu) moi.parties = (moi.parties || 0) + 1;
      ecrireJson("comptes.json", comptes); // rien de ce qui va dans Notion n'a changé
    }
    // il arrive (il n'était plus en ligne) : ses amis sont prévenus, une fois par demi-heure au plus
    if (!avant || Date.now() - avant.vu >= PRESENCE_MS) {
      for (const p of social.amities.filter((x) => x.includes(moi.uuid))) {
        const ami = compteParUuid(p[0] === moi.uuid ? p[1] : p[0]);
        const cle = moi.uuid + ">" + (ami && ami.uuid);
        if (!ami || Date.now() - (prevenus.get(cle) || 0) < 30 * 60 * 1000) continue;
        prevenus.set(cle, Date.now());
        progression.notifier(ami, "ami", `${moi.pseudo} est en ligne`, corps.enJeu ? "Il joue en ce moment : rejoins-le !" : "Il vient d'ouvrir le launcher.", "");
      }
    }
    presences.set(moi.uuid, { vu: Date.now(), enJeu: !!corps.enJeu, detail });
    progression.verifier(moi);
    // un jour de plus dans la série de jours joués d'affilée (classement « Série », profil public)
    if (corps.enJeu && communaute.noterJour(moi)) ecrireJson("comptes.json", comptes);
    return undefined;
  },

  // ───── Cosmétiques ─────

  // Le catalogue ; avec un jeton : ce que le joueur porte et ce qu'il a débloqué
  "GET /api/cosmetiques": async (req) => {
    let moi = null;
    try {
      if (req.headers["authorization"]) moi = joueurConnecte(req);
    } catch {
      moi = null;
    }
    const liste = [...cosmetiques.values()].map((c) => ({
      id: c.id,
      type: c.type,
      nom: c.nom,
      description: c.description,
      categorie: c.categorie,
      // son genre (Mangas & animés, Séries, Films…), pour les trier sur le site et dans le launcher
      genre: genreDe(c),
      // les vrais noms des personnages en hommage : pour la recherche seulement, jamais affichés
      motsCles: motsClesDe(c),
      rarete: c.rarete || "commun",
      acces: c.acces,
      // le prix du moment (il bouge avec la demande) ; prixBase : celui du catalogue
      prix: prixDuJour(c),
      // le prix pour ce joueur, remise du grade ou du Club comprise
      prixMembre: moi && soutien.avantages(moi).remise ? soutien.prixPour(moi, prixDuJour(c)) : null,
      prixBase: c.prix || 0,
      tendance: tendanceDe(c),
      // son prix en Étoiles (la monnaie des cosmétiques, achetée pour soutenir le serveur)
      prixEtoiles: soutien.prixEtoiles(c),
      offert: !!c.offert,
      // une pièce de prestige de la collection SparnaCraft (outils/sparnacraft.js)
      prestige: !!c.prestige,
      // créé pour SparnaCraft de A à Z (le filtre « SparnaCraft » du vestiaire)
      sparnacraft: !!c.sparnacraft,
      unique: !!c.unique,
      // casque qui couvre le visage : pas de masque par-dessus
      visage: !!c.visage,
      // pièce unique déjà donnée à quelqu'un (et à qui)
      pris: c.unique ? proprietaireUnique(c.id)?.pseudo || null : null,
      // la cape sur mesure : elle se dessine sur le site (le launcher le dit), avec le dessin du joueur
      surMesure: !!c.surMesure,
      url: urlTexture(c.surMesure && moi && peutPorter(moi, c) ? avecDessin(moi, c).hash : c.hash),
      // les vraies ailes : leur texture d'élytres (ouvertes en jeu avec des élytres)
      elytres: c.hashElytres ? urlTexture(c.hashElytres) : null,
      // le vrai modèle 3D (cubes en relief) ; un drapeau dessiné : celui du joueur
      modele: urlModele(c.surMesure && moi && peutPorter(moi, c) ? avecDessin(moi, c) : c),
      possede: moi ? peutPorter(moi, c) : c.acces === "libre",
      // ses styles (comme les styles d'une tenue), et celui que le joueur a choisi
      styles: stylesDe(c, moi),
      style: moi ? styleDe(moi, c) : c.styles && c.styles[0] ? c.styles[0].id : null,
      // un masque monté ou descendu par le joueur, à la hauteur de ses yeux (-2 à 2 px)
      hauteur: hauteurDe(moi, c),
      // un regard (seulement des yeux) : l'écartement se règle aussi, pour tomber sur ceux du skin
      yeux: ecartable(c),
      ecart: ecartDe(moi, c),
    }));
    return {
      cosmetiques: liste,
      genres: GENRES,
      cape: moi ? capeDe(moi)?.id || null : null,
      chapeau: moi ? porte(moi, "chapeau")?.id || null : null,
      masque: moi ? porte(moi, "masque")?.id || null : null,
      ailes: moi ? porte(moi, "ailes")?.id || null : null,
      points: moi ? voteDe(moi.uuid).points : 0,
      etoiles: moi ? soutien.etoilesDe(moi) : 0,
      // les cosmétiques en 3D passent par-dessus l'armure (Horizon)
      surArmure: !!(moi && moi.surArmure),
      connecte: !!moi,
    };
  },

  // Cosmétiques par-dessus l'armure ({ actif }) : dans Horizon, chapeaux, masques et objets de dos un
  // peu plus grands, pour passer au-dessus du casque et du plastron
  "POST /api/cosmetiques/armure": async (req, corps) => {
    const moi = joueurConnecte(req);
    if (corps.actif) moi.surArmure = true;
    else delete moi.surArmure;
    sauverComptes();
    return { surArmure: !!moi.surArmure };
  },

  // Monter ou descendre un masque ({ id, hauteur } de -2 à 2) : à la hauteur de ses yeux, partout
  "POST /api/cosmetiques/hauteur": async (req, corps) => {
    const moi = joueurConnecte(req);
    const c = cosmetiques.get(String(corps.id || ""));
    if (!c || c.type !== "masque") throw invalide("Seuls les masques se règlent en hauteur.");
    if (!peutPorter(moi, c)) throw interdit("Ce cosmétique n'est pas encore débloqué sur ton compte.");
    const h = Math.max(-2, Math.min(2, Math.round(Number(corps.hauteur) || 0)));
    moi.hauteurs = { ...(moi.hauteurs || {}) };
    if (h) moi.hauteurs[c.id] = h;
    else delete moi.hauteurs[c.id];
    sauverComptes();
    return { id: c.id, hauteur: h };
  },

  // Écarter ou resserrer les yeux d'un regard ({ id, ecart } de -1 à 2) : sur ceux de son skin, partout
  "POST /api/cosmetiques/ecart": async (req, corps) => {
    const moi = joueurConnecte(req);
    const c = cosmetiques.get(String(corps.id || ""));
    if (!ecartable(c)) throw invalide("Seuls les regards, les lunettes et le monocle se règlent en écartement.");
    if (!peutPorter(moi, c)) throw interdit("Ce cosmétique n'est pas encore débloqué sur ton compte.");
    const e = Math.max(ECART_MIN, Math.min(ECART_MAX, Math.round(Number(corps.ecart) || 0)));
    moi.ecarts = { ...(moi.ecarts || {}) };
    if (e) moi.ecarts[c.id] = e;
    else delete moi.ecarts[c.id];
    sauverComptes();
    return { id: c.id, ecart: e };
  },

  // Porter un cosmétique (id), ou enlever celui d'un type ({ id: null, type: "chapeau" })
  "POST /api/cosmetiques/porter": async (req, corps) => {
    const moi = joueurConnecte(req);
    if (corps.id === null || corps.id === undefined || corps.id === "") {
      const type = TYPES_COSMETIQUES[corps.type] ? corps.type : "cape";
      delete moi[type];
    } else {
      const c = cosmetiques.get(String(corps.id));
      if (!c) throw new Refus(404, "NotFound", "Ce cosmétique n'existe pas.");
      if (!peutPorter(moi, c)) throw interdit("Ce cosmétique n'est pas encore débloqué sur ton compte.");
      moi[c.type] = c.id;
    }
    sauverComptes();
    return { cape: capeDe(moi)?.id || null, chapeau: porte(moi, "chapeau")?.id || null, masque: porte(moi, "masque")?.id || null, ailes: porte(moi, "ailes")?.id || null };
  },

  // Choisir le style d'un cosmétique qu'on possède ({ id, style }) : il se voit tout de suite en jeu
  "POST /api/cosmetiques/style": async (req, corps) => {
    const moi = joueurConnecte(req);
    const c = cosmetiques.get(String(corps.id || ""));
    if (!c) throw new Refus(404, "NotFound", "Ce cosmétique n'existe pas.");
    if (!peutPorter(moi, c)) throw interdit("Ce cosmétique n'est pas encore débloqué sur ton compte.");
    const style = String(corps.style || "");
    if (!c.variantes || !c.variantes[style]) throw invalide("Ce style n'existe pas pour ce cosmétique.");
    if (!styleDispo(moi, c, style)) {
      const s = c.styles.find((x) => x.id === style);
      throw interdit(s.acces === "jetons" ? `Le style « ${s.nom} » s'achète ${s.prix} jetons.` : `Le style « ${s.nom} » se gagne ${palierDuStyle(c, s) ? `au palier « ${palierDuStyle(c, s)} »` : "aux paliers de vote"}.`);
    }
    moi.styles = { ...(moi.styles || {}), [c.id]: style };
    sauverComptes();
    return { id: c.id, style, porte: moi[c.type] === c.id ? resume(porte(moi, c.type)) : null };
  },

  // Acheter un style avec ses jetons ({ id, style }) : il est porté tout de suite
  "POST /api/cosmetiques/acheter-style": async (req, corps) => {
    const moi = joueurConnecte(req);
    const c = cosmetiques.get(String(corps.id || ""));
    if (!c) throw new Refus(404, "NotFound", "Ce cosmétique n'existe pas.");
    if (!peutPorter(moi, c)) throw interdit("Obtiens d'abord le cosmétique, puis ses styles.");
    const s = (c.styles || []).find((x) => x.id === String(corps.style || ""));
    if (!s) throw invalide("Ce style n'existe pas pour ce cosmétique.");
    if (styleDispo(moi, c, s.id)) throw interdit(`Tu as déjà le style « ${s.nom} ».`);
    if (s.acces !== "jetons") throw interdit(`Le style « ${s.nom} » ne s'achète pas : il se gagne aux paliers de vote.`);
    const v = voteDe(moi.uuid);
    if (v.points < s.prix) throw interdit(`Il te faut ${s.prix} jetons pour le style « ${s.nom} » (tu en as ${v.points}).`);
    v.points -= s.prix;
    moi.stylesDebloques = [...new Set([...(moi.stylesDebloques || []), `${c.id}--${s.id}`])];
    moi.styles = { ...(moi.styles || {}), [c.id]: s.id };
    sauverVotes();
    sauverComptes();
    console.log(`Boutique : ${moi.pseudo} achète le style ${c.id}--${s.id} (${s.prix} jetons)`);
    return { id: c.id, style: s.id, jetons: v.points };
  },

  // La cape sur mesure du joueur : son dessin (10 × 16 couleurs « #rrggbb », null : pas encore dessinée)
  "GET /api/sur-mesure": async (req) => {
    const moi = joueurConnecte(req);
    const c = cosmetiques.get(new URL(req.url, "http://x").searchParams.get("id") || "");
    if (!c || !c.surMesure) throw new Refus(404, "NotFound", "Ce cosmétique ne se dessine pas.");
    const d = dessinDe(moi, c);
    const f = SUR_MESURE[c.type];
    return { id: c.id, possede: peutPorter(moi, c), largeur: f.largeur, hauteur: f.hauteur, pixels: d ? d.pixels : null, url: urlTexture(d ? d.hash : c.hash) };
  },

  // Enregistrer son dessin ({ id, pixels: [largeur × hauteur « #rrggbb »] }) : il se voit en jeu
  "POST /api/sur-mesure": async (req, corps) => {
    const moi = joueurConnecte(req);
    const c = cosmetiques.get(String(corps.id || ""));
    if (!c || !c.surMesure) throw new Refus(404, "NotFound", "Ce cosmétique ne se dessine pas.");
    if (!peutPorter(moi, c)) throw interdit(c.jackpot ? `${c.nom} se gagne seulement au gros lot de la loterie.` : `Obtiens d'abord ${c.nom} pour le dessiner.`);
    if (tropDEssais(moi.uuid, "sur-mesure", 60, 3600 * 1000)) throw new Refus(429, "TooManyRequests", "Beaucoup d'enregistrements d'un coup : attends un peu avant de réenregistrer ton dessin.");
    const f = SUR_MESURE[c.type];
    const pixels = corps.pixels;
    if (!Array.isArray(pixels) || pixels.length !== f.largeur * f.hauteur || !pixels.every(couleurValide)) throw invalide(`Le dessin doit faire ${f.largeur} × ${f.hauteur} pixels, chacun une couleur « #rrggbb ».`);
    const d = fabriquerDessin(c, pixels.map((p) => p.toLowerCase()));
    moi.dessins = { ...(moi.dessins || {}), [c.id]: { ...d, modifie: Date.now() } };
    delete moi.capeSurMesure;
    sauverComptes();
    console.log(`Sur mesure : ${moi.pseudo} enregistre son dessin de ${c.id}`);
    return { url: urlTexture(d.hash), modele: urlModele(avecDessin(moi, c)), porte: moi[c.type] === c.id };
  },

  // Acheter un cosmétique avec ses points de vote (accès « points »)
  // ───── Loterie : un tour gratuit par jour, et les tours des clés de vote ─────

  "GET /api/loterie": async (req) => {
    let moi = null;
    try {
      if (req.headers["authorization"]) moi = joueurConnecte(req);
    } catch {
      moi = null;
    }
    const v = moi ? voteDe(moi.uuid) : null;
    return {
      chances: LOTERIE.chances,
      lots: Object.fromEntries(Object.keys(LOTERIE.chances).map((r) => [r, lotsLoterie(r, moi).map((c) => ({ id: c.id, nom: c.nom, type: c.type, url: urlTexture(c.hash), modele: urlModele(c) }))])),
      jackpot: gainSurMesure() ? { id: gainSurMesure().id, nom: gainSurMesure().nom, chance: LOTERIE.jackpot, url: urlTexture(gainSurMesure().hash), possede: !!moi && peutPorter(moi, gainSurMesure()) } : null,
      bonus: LOTERIE.bonus.map((b) => ({ ...progression.decrireRecompense(b), chance: b.chance })),
      gratuit: !!v && v.roueJour !== jourActuel(),
      prochainGratuit: demainMinuit(),
      tours: v ? v.tours || 0 : 0,
      connecte: !!moi,
    };
  },

  "POST /api/loterie/tirer": async (req) => {
    const moi = joueurConnecte(req);
    const v = voteDe(moi.uuid);
    const gratuit = v.roueJour !== jourActuel();
    if (!gratuit && !(v.tours > 0)) throw interdit("Tu as déjà fait ton tour gratuit aujourd'hui. Reviens demain, ou gagne des clés avec les paliers de vote !");
    if (gratuit) v.roueJour = jourActuel();
    else v.tours -= 1;
    // la rareté d'abord (50 / 25 / 12,5 / 7 / 1 %), le reste : des points
    let tirage = crypto.randomInt(1000) / 10;
    let rarete = null;
    for (const [r, p] of Object.entries(LOTERIE.chances)) {
      if (tirage < p) {
        rarete = r;
        break;
      }
      tirage -= p;
    }
    let gain;
    // le gros lot d'abord, tiré à part : la cape sur mesure (0,2 %), si le joueur ne l'a pas déjà
    const toile = gainSurMesure();
    if (toile && !peutPorter(moi, toile) && crypto.randomInt(100000) < LOTERIE.jackpot * 1000) {
      moi.debloques = [...new Set([...(moi.debloques || []), toile.id])];
      progression.tourDeLoterie(moi);
      progression.ajouterActivite("gros-lot", moi, "a gagné le GROS LOT de la loterie : la Toile du créateur", { rarete: "mythique" });
      progression.verifier(moi);
      sauverComptes();
      sauverVotes();
      console.log(`Loterie : ${moi.pseudo} gagne le GROS LOT (${toile.id})`);
      const c = toile;
      return { rarete: c.rarete, jackpot: true, cosmetique: { id: c.id, nom: c.nom, type: c.type, rarete: c.rarete, url: urlTexture(c.hash), modele: null }, points: 0, gratuitUtilise: gratuit, tours: v.tours || 0, totalPoints: v.points };
    }
    progression.tourDeLoterie(moi);
    // un gain bonus (tours en plus, ouverture express, emplacement de coffre), tiré à part ;
    // l'emplacement n'est plus tiré quand le joueur les a tous
    {
      let x = crypto.randomInt(100000) / 1000;
      for (const b of LOTERIE.bonus) {
        if (x < b.chance) {
          if (b.type === "emplacement" && progression.emplacementsDe(moi) >= progression.COFFRES_EMPLACEMENTS_MAX) break;
          const texte = progression.donnerRecompense(moi, b, "loterie");
          sauverComptes();
          sauverVotes();
          console.log(`Loterie : ${moi.pseudo} gagne un bonus (${texte})`);
          return { rarete: null, bonus: { ...progression.decrireRecompense(b), recu: texte }, points: 0, gratuitUtilise: gratuit, tours: v.tours || 0, totalPoints: v.points };
        }
        x -= b.chance;
      }
    }
    // une rareté tirée : un coffre de cette rareté, qui s'ouvre avec le temps (boutique → Coffres) ;
    // emplacements pleins : le cosmétique directement, comme avant
    const coffre = rarete ? progression.donnerCoffre(moi, rarete, "loterie") : null;
    if (coffre) {
      gain = { rarete, coffre: { id: coffre.id, rarete, minutes: progression.COFFRES[rarete].minutes }, points: 0 };
      sauverComptes();
    } else if (!rarete) {
      v.points += LOTERIE.pointsRate;
      gain = { rarete: null, points: LOTERIE.pointsRate };
    } else {
      // un cosmétique de cette rareté qu'il n'a pas encore ; s'il les a tous : des points
      const lots = lotsLoterie(rarete, moi).filter((c) => !peutPorter(moi, c));
      if (lots.length) {
        const c = lots[crypto.randomInt(lots.length)];
        moi.debloques = [...new Set([...(moi.debloques || []), c.id])];
        sauverComptes();
        gain = { rarete, cosmetique: { id: c.id, nom: c.nom, type: c.type, rarete: c.rarete, url: urlTexture(c.hash), modele: urlModele(c) }, points: 0 };
      } else {
        v.points += LOTERIE.pointsSiDeja[rarete];
        gain = { rarete, cosmetique: null, points: LOTERIE.pointsSiDeja[rarete], deja: true };
      }
    }
    sauverVotes();
    gain.succes = progression.verifier(moi);
    console.log(`Loterie : ${moi.pseudo} gagne ${gain.coffre ? "un coffre " + rarete : gain.cosmetique ? gain.cosmetique.id : gain.points + " points"}`);
    return { ...gain, gratuitUtilise: gratuit, tours: v.tours || 0, totalPoints: v.points };
  },

  "POST /api/cosmetiques/acheter": async (req, corps) => {
    const moi = joueurConnecte(req);
    const c = cosmetiques.get(String(corps.id));
    if (!c) throw new Refus(404, "NotFound", "Ce cosmétique n'existe pas.");
    if (peutPorter(moi, c)) throw interdit(`Tu as déjà ${c.nom}.`);
    if (c.acces !== "points") throw interdit(`${c.nom} ne s'achète pas : ${OBTENTION[c.acces] || "il se débloque autrement"}.`);
    const v = voteDe(moi.uuid);
    // le prix du jour, moins la remise du grade ou du Club (soutien.js)
    const prix = soutien.prixPour(moi, prixDuJour(c));
    // le prix affiché a pu changer entre-temps : on ne fait pas payer plus que ce que le joueur a vu
    if (corps.prixVu && Number(corps.prixVu) < prix) throw interdit(`Le prix de ${c.nom} vient de passer à ${prix} jetons : regarde-le à nouveau.`);
    if (v.points < prix) throw interdit(`Il te faut ${prix} jetons pour ${c.nom} (tu en as ${v.points}). Vote, joue et ouvre des coffres pour en gagner !`);
    v.points -= prix;
    v.atm = [...(v.atm || []), { type: "achat-cosmetique", montant: -prix, quand: Date.now() }].slice(-30);
    moi.debloques = [...new Set([...(moi.debloques || []), c.id])];
    achatsCosmetiques.push({ id: c.id, quand: Date.now() });
    const limite = Date.now() - 60 * JOUR_MS;
    while (achatsCosmetiques.length && achatsCosmetiques[0].quand < limite) achatsCosmetiques.shift();
    ecrireJson("achats-cosmetiques.json", achatsCosmetiques);
    sauverVotes();
    sauverComptes();
    console.log(`Boutique : ${moi.pseudo} achète ${c.id} (${prix} jetons)`);
    return { points: v.points, id: c.id, prix };
  },

  // Débloquer (ou retirer) un cosmétique pour un joueur : après un don par exemple.
  // En-tête « X-Cle-Admin: <CLE_ADMIN> » ; désactivé tant que CLE_ADMIN n'est pas définie.
  "POST /api/admin/debloquer": async (req, corps) => {
    verifierAdmin(req);
    const compte = typeof corps.pseudo === "string" ? comptes[corps.pseudo.toLowerCase()] : null;
    if (!compte) throw new Refus(404, "NotFound", "Aucun joueur ne porte ce pseudo.");
    const c = cosmetiques.get(String(corps.id));
    if (!c) throw new Refus(404, "NotFound", "Ce cosmétique n'existe pas.");
    // une pièce unique n'a qu'un propriétaire : la reprendre d'abord à l'autre (retirer: true)
    const deja = c.unique ? proprietaireUnique(c.id) : null;
    if (!corps.retirer && deja && deja !== compte) throw interdit(`${c.nom} est une pièce unique, déjà donnée à ${deja.pseudo}.`);
    const debloques = new Set(compte.debloques || []);
    if (corps.retirer) debloques.delete(c.id);
    else debloques.add(c.id);
    compte.debloques = [...debloques];
    if (corps.retirer && compte[c.type] === c.id) delete compte[c.type];
    sauverComptes();
    console.log(`Cosmétique ${c.id} ${corps.retirer ? "retiré à" : "débloqué pour"} ${compte.pseudo}`);
    return { pseudo: compte.pseudo, debloques: compte.debloques };
  },

  // Espace admin du site (#admin) : la liste des comptes. Les mots de passe ne sont jamais
  // gardés en clair (seulement leur empreinte) : en cas de problème, on en donne un nouveau.
  "POST /api/admin/comptes": async (req) => {
    verifierAdmin(req);
    return {
      comptes: Object.values(comptes)
        .map((c) => ({
          pseudo: c.pseudo,
          uuid: c.uuid,
          email: c.email || null,
          fournisseur: c.fournisseur || "",
          liens: Object.keys(c.liens || {}),
          motDePasse: !!c.hash,
          cree: c.cree,
          derniere: c.derniere || null,
          connexions: c.connexions || 0,
        }))
        .sort((a, b) => b.cree - a.cree),
    };
  },

  // Un nouveau mot de passe provisoire pour un joueur (ses sessions ouvertes sont fermées)
  "POST /api/admin/motdepasse": async (req, corps) => {
    verifierAdmin(req);
    const compte = typeof corps.pseudo === "string" ? comptes[corps.pseudo.toLowerCase()] : null;
    if (!compte) throw new Refus(404, "NotFound", "Aucun joueur ne porte ce pseudo.");
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    const provisoire = Array.from({ length: 10 }, () => alphabet[crypto.randomInt(alphabet.length)]).join("");
    compte.sel = crypto.randomBytes(16).toString("hex");
    compte.hash = hacher(provisoire, compte.sel);
    for (const [t, j] of Object.entries(jetons)) if (j.uuid === compte.uuid) delete jetons[t];
    sauverJetons();
    sauverComptes();
    console.log(`Admin : nouveau mot de passe pour ${compte.pseudo}`);
    return { pseudo: compte.pseudo, motDePasse: provisoire };
  },

  // ───── Votes ─────

  // Les sites de vote, la boutique, le classement du mois ; avec un jeton : l'état du joueur
  "GET /api/votes": async (req) => {
    let moi = null;
    try {
      if (req.headers["authorization"]) moi = joueurConnecte(req);
    } catch {
      moi = null;
    }
    const v = moi ? voteDe(moi.uuid) : null;
    const maintenant = Date.now();
    return {
      sites: CONFIG_VOTES.sites.map((s) => ({
        id: s.id,
        nom: s.nom,
        url: s.url,
        delaiHeures: s.delaiHeures,
        points: s.points || 1,
        verifie: !!(s.verification && s.verification.url),
        // quand ce joueur pourra revoter sur ce site (0 : maintenant)
        prochain: v && v.sites[s.id] ? Math.max(0, v.sites[s.id] + s.delaiHeures * 3600 * 1000 - maintenant) : 0,
      })),
      boutique: CONFIG_VOTES.boutique.map((b) => ({ id: b.id, nom: b.nom, prix: b.prix })),
      boutiqueOuverte: !!(process.env.RCON_HOTE && process.env.RCON_MDP),
      classement: classementDuMois(),
      moi: v ? { points: v.points, total: v.total, mois: v.mois[moisActuel()] || 0, enAttente: v.enAttente } : null,
      // paliers du mois : ils repartent de zéro le 1er de chaque mois
      paliers: CONFIG_VOTES.paliers.map((p, i) => {
        const c = p.cosmetique ? cosmetiques.get(p.cosmetique) : null;
        return {
          index: i,
          nom: p.nom,
          votes: p.votes,
          points: p.points || 0,
          tours: p.tours || 0,
          recompense: p.recompense || "",
          cosmetique: c ? { id: c.id, nom: c.nom, type: c.type, rarete: c.rarete, url: urlTexture(c.hash), modele: urlModele(c) } : null,
          atteint: !!v && (v.mois[moisActuel()] || 0) >= p.votes,
          recupere: !!v && ((v.paliers || {})[moisActuel()] || []).includes(i),
        };
      }),
      finDuMois: debutMoisSuivant(),
    };
  },

  // Récupérer la récompense d'un palier atteint ce mois-ci (une fois par mois)
  "POST /api/votes/palier": async (req, corps) => {
    const moi = joueurConnecte(req);
    const i = Number(corps.index);
    const p = CONFIG_VOTES.paliers[i];
    if (!p) throw new Refus(404, "NotFound", "Ce palier n'existe pas.");
    const v = voteDe(moi.uuid);
    const mois = moisActuel();
    const faits = (v.mois[mois] || 0);
    if (faits < p.votes) throw interdit(`Encore ${p.votes - faits} vote(s) ce mois-ci pour atteindre « ${p.nom} ».`);
    v.paliers = v.paliers || {};
    const pris = v.paliers[mois] || [];
    if (pris.includes(i)) throw interdit(`Tu as déjà récupéré « ${p.nom} » ce mois-ci : il revient le mois prochain.`);
    v.paliers[mois] = [...pris, i];
    // d'anciens mois ne servent plus
    for (const m of Object.keys(v.paliers)) if (m < mois) delete v.paliers[m];
    let points = p.points || 0;
    let cosmetique = null;
    const c = p.cosmetique ? cosmetiques.get(p.cosmetique) : null;
    if (c) {
      if (peutPorter(moi, c)) points += p.pointsSiDeja || 20; // déjà à lui : des points à la place
      else {
        moi.debloques = [...new Set([...(moi.debloques || []), c.id])];
        cosmetique = { id: c.id, nom: c.nom };
        sauverComptes();
      }
    }
    // les styles du palier (un style précis, ou toute une famille comme le Néon), gardés pour toujours
    if ((p.styles || []).length) moi.stylesDebloques = [...new Set([...(moi.stylesDebloques || []), ...p.styles])];
    if ((p.familles || []).length) moi.famillesStyles = [...new Set([...(moi.famillesStyles || []), ...p.familles])];
    if ((p.styles || []).length || (p.familles || []).length) sauverComptes();
    v.points += points;
    // la clé du palier : des tours de loterie
    if (p.tours) v.tours = (v.tours || 0) + p.tours;
    v.commandesEnAttente = [...(v.commandesEnAttente || []), ...(p.commandes || []).map((x) => remplir(x, { pseudo: moi.pseudo }))];
    sauverVotes();
    const recompense = v.commandesEnAttente.length ? await donnerRecompensesVote(moi, v) : "aucune";
    console.log(`Palier « ${p.nom} » récupéré par ${moi.pseudo}`);
    return { points: v.points, gagnes: points, cosmetique, recompense, tours: p.tours || 0 };
  },

  // « J'ai voté » sur un site : vérifié auprès du site quand son API est configurée, puis compté
  // (une fois par délai du site), avec les récompenses en jeu si le joueur est connecté
  "POST /api/votes/valider": async (req, corps) => {
    const moi = joueurConnecte(req);
    if (tropDEssais(moi.uuid, "vote", 30, 3600 * 1000)) throw interdit("Trop d'essais, réessaie plus tard.");
    const site = CONFIG_VOTES.sites.find((s) => s.id === corps.site);
    if (!site) throw new Refus(404, "NotFound", "Ce site de vote n'existe pas.");
    const v = voteDe(moi.uuid);
    const reste = (v.sites[site.id] || 0) + site.delaiHeures * 3600 * 1000 - Date.now();
    if (reste > 0) throw interdit(`Tu as déjà voté sur ${site.nom} : reviens dans ${dureeLisible(reste)}.`);
    if (site.verification && site.verification.url) {
      const adresse = remplir(site.verification.url, { ip: encodeURIComponent(ipDe(req)), pseudo: encodeURIComponent(moi.pseudo) });
      let texte = "";
      try {
        const r = await fetch(adresse, { signal: AbortSignal.timeout(8000) });
        texte = await r.text();
      } catch {
        throw new Refus(502, "VoteUnavailable", `${site.nom} ne répond pas, réessaie dans un instant.`);
      }
      if (!texte.includes(site.verification.contient)) throw interdit(`${site.nom} n'a pas encore reçu ton vote : vote d'abord sur sa page, puis reviens ici.`);
    }
    const points = site.points || 1;
    v.sites[site.id] = Date.now();
    v.points += points;
    v.total += 1;
    v.mois[moisActuel()] = (v.mois[moisActuel()] || 0) + 1;
    v.enAttente += 1;
    sauverVotes();
    const recompense = await donnerRecompensesVote(moi, v);
    return { points: v.points, gagnes: points, recompense };
  },

  // Récompenses de vote en attente (joueur hors ligne au moment du vote) : données maintenant
  "POST /api/votes/recuperer": async (req) => {
    const moi = joueurConnecte(req);
    const v = voteDe(moi.uuid);
    if (!v.enAttente && !(v.commandesEnAttente || []).length) return { recompense: "aucune" };
    return { recompense: await donnerRecompensesVote(moi, v) };
  },

  // Dépenser ses points dans la boutique (le joueur doit être en jeu pour recevoir l'objet)
  "POST /api/votes/acheter": async (req, corps) => {
    const moi = joueurConnecte(req);
    const article = CONFIG_VOTES.boutique.find((b) => b.id === corps.id);
    if (!article) throw new Refus(404, "NotFound", "Cet article n'existe pas.");
    const v = voteDe(moi.uuid);
    if (v.points < article.prix) throw interdit(`Il te faut ${article.prix} points (tu en as ${v.points}).`);
    let connecte;
    try {
      connecte = await enJeu(moi.pseudo);
    } catch {
      throw new Refus(503, "ShopClosed", "La boutique est fermée pour le moment (serveur Minecraft injoignable).");
    }
    if (!connecte) throw interdit("Connecte-toi d'abord sur le serveur : l'objet t'est donné en jeu.");
    // revérifié après l'attente : deux achats en même temps ne dépensent pas deux fois les mêmes points
    if (v.points < article.prix) throw interdit(`Il te faut ${article.prix} points (tu en as ${v.points}).`);
    v.points -= article.prix;
    sauverVotes();
    await rcon((article.commandes || []).map((c) => remplir(c, { pseudo: moi.pseudo }))).catch(() => {});
    console.log(`Boutique de vote : ${moi.pseudo} achète ${article.id}`);
    return { points: v.points };
  },

  // ───── Distributeur (ATM) : crédits du site → argent en jeu ─────

  "GET /api/distributeur": async (req) => {
    const d = CONFIG_VOTES.distributeur;
    let moi = null;
    try {
      if (req.headers["authorization"]) moi = joueurConnecte(req);
    } catch {
      moi = null;
    }
    const v = moi ? voteDe(moi.uuid) : null;
    return {
      actif: !!d.actif,
      relie: !!(process.env.RCON_HOTE && process.env.RCON_MDP && d.commande),
      monnaie: d.monnaie,
      bonusJour: d.bonusJour,
      creditsParPoint: d.creditsParPoint,
      retraitMin: d.retraitMin,
      retraitMax: d.retraitMax,
      connecte: !!moi,
      credits: v ? v.credits || 0 : 0,
      points: v ? v.points : 0,
      bonusDispo: !!v && v.atmJour !== jourActuel(),
      prochainBonus: demainMinuit(),
      enAttente: v ? (v.retraitsEnAttente || 0) : 0,
      historique: v ? (v.atm || []).slice(-8).reverse() : [],
    };
  },

  // Le bonus du jour : des crédits offerts une fois par jour (UTC)
  "POST /api/distributeur/bonus": async (req) => {
    const moi = joueurConnecte(req);
    const d = CONFIG_VOTES.distributeur;
    if (!d.actif) throw interdit("Le distributeur est fermé pour le moment.");
    const v = voteDe(moi.uuid);
    if (v.atmJour === jourActuel()) throw interdit("Tu as déjà pris ton bonus aujourd'hui : reviens demain !");
    v.atmJour = jourActuel();
    v.credits = (v.credits || 0) + d.bonusJour;
    noterAtm(v, "bonus", d.bonusJour);
    sauverVotes();
    return { credits: v.credits, gagnes: d.bonusJour };
  },

  // Échanger des points de vote contre des crédits
  "POST /api/distributeur/convertir": async (req, corps) => {
    const moi = joueurConnecte(req);
    const d = CONFIG_VOTES.distributeur;
    if (!d.actif) throw interdit("Le distributeur est fermé pour le moment.");
    const n = Math.floor(Number(corps.points));
    if (!(n >= 1)) throw interdit("Choisis au moins 1 point à échanger.");
    const v = voteDe(moi.uuid);
    if (v.points < n) throw interdit(`Tu n'as que ${v.points} point(s).`);
    v.points -= n;
    const gagnes = n * d.creditsParPoint;
    v.credits = (v.credits || 0) + gagnes;
    noterAtm(v, "echange", gagnes);
    sauverVotes();
    return { credits: v.credits, points: v.points, gagnes };
  },

  // Retirer des crédits : donnés en jeu (commande RCON), ou gardés pour ta prochaine connexion
  "POST /api/distributeur/retirer": async (req, corps) => {
    const moi = joueurConnecte(req);
    const d = CONFIG_VOTES.distributeur;
    if (!d.actif) throw interdit("Le distributeur est fermé pour le moment.");
    if (!process.env.RCON_HOTE || !process.env.RCON_MDP || !d.commande)
      throw new Refus(503, "AtmOffline", `Le distributeur n'est pas encore relié au serveur de jeu : tes ${d.monnaie} restent à l'abri sur ton compte.`);
    const montant = Math.floor(Number(corps.montant));
    if (!(montant >= d.retraitMin)) throw interdit(`Le retrait minimum est de ${d.retraitMin} ${d.monnaie}.`);
    if (montant > d.retraitMax) throw interdit(`Le retrait maximum est de ${d.retraitMax} ${d.monnaie} à la fois.`);
    if (tropDEssais(moi.uuid, "atm", 20, 3600 * 1000)) throw interdit("Trop de retraits d'un coup, réessaie plus tard.");
    const v = voteDe(moi.uuid);
    if ((v.credits || 0) < montant) throw interdit(`Solde insuffisant : tu as ${v.credits || 0} ${d.monnaie}.`);
    // débité tout de suite : deux retraits en même temps ne dépensent pas deux fois le même solde
    v.credits -= montant;
    v.commandesEnAttente = [...(v.commandesEnAttente || []), remplir(d.commande, { pseudo: moi.pseudo, montant })];
    v.retraitsEnAttente = (v.retraitsEnAttente || 0) + montant;
    noterAtm(v, "retrait", -montant);
    sauverVotes();
    const recompense = await donnerRecompensesVote(moi, v);
    if (recompense === "donnee") v.retraitsEnAttente = 0;
    sauverVotes();
    console.log(`Distributeur : ${moi.pseudo} retire ${montant} ${d.monnaie} (${recompense})`);
    return { credits: v.credits, recompense, enAttente: v.retraitsEnAttente };
  },

  // ───── Adresses façon Mojang (Horizon : HORIZON_API_DISCOVERY) ─────
  // Horizon ne charge pas authlib-injector : il lit ces adresses, puis rejoint et vérifie comme le jeu Java.

  "GET /discovery/minecraft/client": async () => {
    const api = URL_PUBLIQUE + API_YGGDRASIL;
    const services = URL_PUBLIQUE + "/minecraftservices";
    const ep = (uri) => ({ uri });
    return {
      environment: "prod",
      product: "minecraft",
      discovery: {
        authentication: { endpoints: { getPublicKeys: ep(services + "/publickeys"), loginXbox: ep(services + "/authentication/login_with_xbox") } },
        session: {
          endpoints: {
            getProfileById: ep(api + "/sessionserver/session/minecraft/profile/{profileId}"),
            verify: ep(api + "/sessionserver/session/minecraft/hasJoined"),
            join: ep(api + "/sessionserver/session/minecraft/join"),
          },
        },
        player: {
          endpoints: {
            updatePresence: ep(services + "/presence"),
            sendReport: ep(services + "/player/report"),
            getAttributes: ep(services + "/player/attributes"),
            updateAttributes: ep(services + "/player/attributes"),
            getFriends: ep(services + "/friends"),
            updateFriends: ep(services + "/friends"),
            getCertificates: ep(services + "/player/certificates"),
            getBlocklist: ep(services + "/privacy/blocklist"),
          },
        },
        profiles: {
          endpoints: {
            getManyByName: ep(api + "/api/profiles/minecraft"),
            getByName: ep(api + "/api/users/profiles/minecraft/{name}"),
            getTexture: { validUris: [URL_PUBLIQUE + "/textures/{textureId}"] },
          },
        },
        telemetry: { endpoints: { sendEvents: ep(services + "/events") } },
      },
    };
  },

  // Clé qui signe les textures (et les certificats de chat factices ci-dessous)
  "GET /minecraftservices/publickeys": async () => ({
    profilePropertyKeys: [{ publicKey: clePubliqueDer }],
    playerCertificateKeys: [{ publicKey: clePubliqueDer }],
  }),

  // Pas de chat signé ici (enforce-secure-profile=false) : des droits par défaut, et une paire de
  // clés sans signature, comme le fait authlib-injector
  "GET /minecraftservices/player/attributes": async () => ({
    privileges: {
      onlineChat: { enabled: true },
      multiplayerServer: { enabled: true },
      multiplayerRealms: { enabled: false },
      telemetry: { enabled: false },
      optionalTelemetry: { enabled: false },
    },
    profanityFilterPreferences: { profanityFilterOn: false },
    banStatus: { bannedScopes: {} },
  }),
  "POST /minecraftservices/player/certificates": async () => certificatFactice(),
  "GET /minecraftservices/privacy/blocklist": async () => ({ blockedProfiles: [] }),
  "GET /minecraftservices/friends": async () => ({ friends: [] }),
  "POST /minecraftservices/presence": async () => undefined,
  "POST /minecraftservices/events": async () => undefined,
};

/** Paire de clés de chat sans valeur (le serveur Minecraft ne l'exige pas avec enforce-secure-profile=false). */
function certificatFactice() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const maintenant = Date.now();
  return {
    keyPair: {
      privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).replace(/PRIVATE KEY/g, "RSA PRIVATE KEY"),
      publicKey: publicKey.export({ type: "spki", format: "pem" }).replace(/PUBLIC KEY/g, "RSA PUBLIC KEY"),
    },
    publicKeySignature: "AA==",
    publicKeySignatureV2: "AA==",
    expiresAt: new Date(maintenant + 48 * 3600 * 1000).toISOString(),
    refreshedAfter: new Date(maintenant + 36 * 3600 * 1000).toISOString(),
  };
}

/** Clé d'admin : en-tête « X-Cle-Admin ». Seuls les échecs comptent : 5 par quart d'heure et par
 *  adresse, puis tout est refusé (une clé courte ne se devine donc pas en essayant). */
function verifierAdmin(req) {
  const ip = ipDe(req);
  const quart = 15 * 60 * 1000;
  const echecs = (essais.get("admin:" + ip) || []).filter((t) => Date.now() - t < quart);
  if (echecs.length >= 5) throw interdit("Trop d'essais : réessaie dans un quart d'heure.");
  const cle = Buffer.from(String(req.headers["x-cle-admin"] || ""));
  const attendue = Buffer.from(CLE_ADMIN);
  const ok = CLE_ADMIN && cle.length === attendue.length && crypto.timingSafeEqual(cle, attendue);
  if (!ok) {
    tropDEssais(ip, "admin", 5, quart);
    throw interdit("Clé d'administration incorrecte.");
  }
}

/** Le joueur du jeton « Authorization: Bearer <accessToken> », sinon 401. */
function joueurConnecte(req) {
  const entete = String(req.headers["authorization"] || "");
  const jeton = entete.startsWith("Bearer ") ? entete.slice(7).trim() : "";
  const j = jeton && jetonValide(jeton);
  const compte = j && compteParUuid(j.uuid);
  if (!compte) throw new Refus(401, "Unauthorized", "Session expirée : reconnecte-toi.");
  return compte;
}

// ───── Votes : données et récompenses ─────

/** Votes des joueurs : { [uuid]: { points, total, sites: { [site]: date }, mois: { "2026-11": n }, enAttente } } */
const votes = lireJson("votes-joueurs.json", {});
const sauverVotes = () => {
  ecrireJson("votes-joueurs.json", votes);
  notion.planifier();
};
const moisActuel = () => new Date().toISOString().slice(0, 7);
/** Le 1er du mois prochain (minuit UTC) : la fin des paliers en cours. */
function debutMoisSuivant() {
  const d = new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
}

function voteDe(uuid) {
  if (!votes[uuid]) votes[uuid] = { points: 0, total: 0, sites: {}, mois: {}, enAttente: 0 };
  return votes[uuid];
}

/** Les 10 joueurs qui ont le plus voté ce mois-ci (pour le site). */
function classementDuMois() {
  const mois = moisActuel();
  return Object.entries(votes)
    .map(([uuid, v]) => ({ compte: compteParUuid(uuid), n: v.mois[mois] || 0 }))
    .filter((x) => x.compte && x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 10)
    .map((x) => ({ name: x.compte.pseudo, votes: x.n }));
}

/** Garde les 30 derniers mouvements du distributeur d'un joueur. */
function noterAtm(v, type, montant) {
  v.atm = [...(v.atm || []), { type, montant, quand: Date.now() }].slice(-30);
}

function dureeLisible(ms) {
  const minutes = Math.ceil(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  return minutes % 60 ? `${h} h ${minutes % 60} min` : `${h} h`;
}

/** Donne en jeu les récompenses des votes en attente (commandes RCON de votes.json).
 *  « donnee » : c'est fait ; « en_attente » : joueur hors ligne ou serveur injoignable ;
 *  « points » : pas de RCON, seuls les points comptent. */
async function donnerRecompensesVote(compte, v) {
  const paliers = v.commandesEnAttente || [];
  if ((!CONFIG_VOTES.commandes.length && !paliers.length) || !process.env.RCON_HOTE) {
    v.enAttente = 0;
    v.commandesEnAttente = [];
    sauverVotes();
    return "points";
  }
  let n = 0;
  let enPlus = [];
  try {
    if (!(await enJeu(compte.pseudo))) return "en_attente";
    n = v.enAttente;
    enPlus = v.commandesEnAttente || [];
    if (!n && !enPlus.length) return "donnee";
    // pris tout de suite : un second appel en même temps ne redonne pas la même chose
    v.enAttente = 0;
    v.commandesEnAttente = [];
    const commandes = [];
    for (let i = 0; i < n; i++) commandes.push(...CONFIG_VOTES.commandes.map((c) => remplir(c, { pseudo: compte.pseudo, points: v.points })));
    commandes.push(...enPlus);
    await rcon(commandes);
    v.retraitsEnAttente = 0;
    sauverVotes();
    return "donnee";
  } catch {
    v.enAttente += n; // pas donné : on garde pour la prochaine fois
    v.commandesEnAttente = [...enPlus, ...(v.commandesEnAttente || [])];
    sauverVotes();
    return "en_attente";
  }
}

const sontAmis = (a, b) => social.amities.some((p) => p.includes(a) && p.includes(b));

function statutDe(uuid) {
  const p = presences.get(uuid);
  if (!p || Date.now() - p.vu > PRESENCE_MS) return { statut: "hors_ligne", detail: "" };
  return { statut: p.enJeu ? "en_jeu" : "en_ligne", detail: p.detail };
}

// ───────────────────────── Fichiers (site, skins) ─────────────────────────

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

/** Envoie un fichier (404 s'il n'existe pas). `racine` empêche de sortir du dossier. */
function envoyerFichier(res, racine, relatif, cache) {
  const fichier = path.resolve(racine, "." + path.sep + relatif);
  if (!fichier.startsWith(path.resolve(racine) + path.sep) || !fs.existsSync(fichier) || !fs.statSync(fichier).isFile()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Introuvable.");
  }
  res.setHeader("X-Authlib-Injector-API-Location", API_YGGDRASIL + "/");
  res.writeHead(200, {
    "Content-Type": TYPES[path.extname(fichier).toLowerCase()] || "application/octet-stream",
    "Cache-Control": cache,
    "X-Content-Type-Options": "nosniff",
  });
  fs.createReadStream(fichier).pipe(res);
}

// ───── Troc de cosmétiques entre joueurs (troc.js) ─────
const troc = require("./troc").creer({
  comptes,
  cosmetiques,
  voteDe,
  sauverComptes,
  sauverVotes,
  lireJson,
  ecrireJson,
  joueurConnecte,
  interdit,
  invalide,
  urlTexture,
  urlModele,
  compteParUuid,
  notifier: (...a) => progression.notifier(...a),
});
Object.assign(routes, troc.routes);

// ───── Progression : coffres, saisons, succès, parrainage, fil d'activité, notifications ─────
const prevenus = new Map(); // « tel joueur est en ligne » : déjà dit à tel ami (moment)
const progression = require("./progression").creer({
  comptes,
  compteParUuid,
  cosmetiques,
  votes,
  voteDe,
  social,
  peutPorter,
  porte,
  coiffure,
  lotsLoterie,
  resume,
  urlTexture,
  urlModele,
  sauverComptes,
  sauverVotes,
  lireJson,
  ecrireJson,
  joueurConnecte,
  interdit,
  invalide,
  introuvable: (m) => new Refus(404, "NotFound", m),
  trocsFaits: (uuid) => troc.faitsPar(uuid),
  serieActuelle: (c) => communaute.serieActuelle(c),
});
Object.assign(routes, progression.routes);

// ───── Le market : les joueurs vendent leurs objets du jeu contre des jetons (market.js) ─────
const market = require("./market").creer({
  comptes,
  compteParUuid,
  voteDe,
  sauverVotes,
  joueurConnecte,
  lireJson,
  ecrireJson,
  interdit,
  invalide,
  introuvable: (m) => new Refus(404, "NotFound", m),
  progression,
  // la taxe baisse avec un grade ou le Club (soutien.js, créé juste après)
  taxeDe: (c) => soutien.taxeDe(c),
});
Object.assign(routes, market.routes);

// ───── Les entreprises : /entreprise en jeu, métiers, contrats, trésorerie (entreprises.js) ─────
/** Le visage d'un joueur (8 × 8, le calque du chapeau par-dessus) : 64 couleurs « rrggbb » à la
 *  suite, pour le dessiner en jeu. Steve sans skin. Gardé en mémoire par skin. */
const visages = new Map();
function visageDe(uuid) {
  const compte = compteParUuid(uuid);
  const cle = compte && compte.skin ? compte.skin.hash : "steve";
  if (visages.has(cle)) return visages.get(cle);
  let v = "";
  try {
    const fichier = cle === "steve" ? path.join(DOSSIER_SITE, "steve.png") : path.join(DOSSIER_TEXTURES, cle + ".png");
    const { pixels: px } = en64(png.decoder(fs.readFileSync(fichier)));
    for (let y = 8; y < 16; y++)
      for (let x = 8; x < 16; x++) {
        const o = (y * 64 + x) * 4, h = (y * 64 + x + 32) * 4;
        const k = px[h + 3] > 0 ? h : o;
        v += [px[k], px[k + 1], px[k + 2]].map((n) => n.toString(16).padStart(2, "0")).join("");
      }
  } catch {
    v = "";
  }
  visages.set(cle, v);
  return v;
}

const entreprises = require("./entreprises").creer({
  comptes,
  compteParUuid,
  visageDe,
  voteDe,
  sauverVotes,
  joueurConnecte,
  lireJson,
  ecrireJson,
  interdit,
  invalide,
  introuvable: (m) => new Refus(404, "NotFound", m),
  progression,
  sauverComptes,
  market,
});
Object.assign(routes, entreprises.routes);

// ───── Soutenir le serveur : grades, packs et Étoiles, payés en euros (soutien.js) ─────
const soutien = require("./soutien").creer({
  comptes,
  compteParUuid,
  cosmetiques,
  resume,
  lireJson,
  ecrireJson,
  sauverComptes,
  joueurConnecte,
  interdit,
  invalide,
  introuvable: (m) => new Refus(404, "NotFound", m),
  progression,
  peutPorter,
  Refus,
  voteDe,
  sauverVotes,
});
Object.assign(routes, soutien.routes);

// ───── Le panneau d'administration de l'équipe (admin.js) ─────
const panneau = require("./admin").creer({
  market,
  soutien,
  comptes,
  compteParUuid,
  cosmetiques,
  votes,
  voteDe,
  sauverComptes,
  sauverVotes,
  joueurConnecte,
  lireJson,
  ecrireJson,
  interdit,
  invalide,
  introuvable: (m) => new Refus(404, "NotFound", m),
  verifierAdmin,
  ipDe,
  progression,
  Refus,
});
Object.assign(routes, panneau.routes);

// ───── Le support : la bulle « Brume » du site, et les demandes à l'équipe (support.js) ─────
const support = require("./support").creer({
  comptes,
  compteParUuid,
  joueurConnecte,
  lireJson,
  ecrireJson,
  interdit,
  invalide,
  introuvable: (m) => new Refus(404, "NotFound", m),
  ipDe,
  tropDEssais,
  progression,
  sauverComptes,
  equipe: panneau.equipe,
  noter: panneau.noter,
});
Object.assign(routes, support.routes);

// ───── Communauté : articles, classements, profils publics, série de jours (communaute.js) ─────
const communaute = require("./communaute").creer({
  comptes,
  compteParUuid,
  cosmetiques,
  votes,
  social,
  moisActuel,
  peutPorter,
  porte,
  coiffure,
  resume,
  urlSkin,
  statutDe,
  sontAmis,
  joueurConnecte,
  verifierAdmin,
  lireJson,
  ecrireJson,
  invalide,
  introuvable: (m) => new Refus(404, "NotFound", m),
  progression,
});
Object.assign(routes, communaute.routes);

const serveur = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  let chemin = url.pathname.replace(/\/+$/, "") || "/";
  if (process.env.LOG_REQUETES === "1") {
    res.on("finish", () => console.log(`${new Date().toISOString()} ${req.method} ${req.url} → ${res.statusCode}`));
  }

  // connexion avec Google, Discord, Microsoft : des redirections
  const pageO = req.method === "GET" && chemin.match(/^\/oauth\/([a-z]+)\/(debut|retour)$/);
  if (pageO) {
    try {
      return await pageOauth(req, res, url, pageO[1], pageO[2]);
    } catch (e) {
      console.error(e);
      res.writeHead(302, { Location: `${URL_PUBLIQUE}/#connexion?erreur=${encodeURIComponent("Erreur du serveur.")}` });
      return res.end();
    }
  }

  // le site, et les skins (fichiers statiques)
  const api = ["/api/", API_YGGDRASIL, "/authserver/", "/sessionserver/", "/discovery/", "/minecraftservices/", "/v1/"];
  if (req.method === "GET" && !api.some((p) => chemin.startsWith(p))) {
    const texture = chemin.match(/^\/textures\/([0-9a-f]{64})$/);
    if (texture) return envoyerFichier(res, DOSSIER_TEXTURES, texture[1] + ".png", "public, max-age=31536000, immutable");
    // les modèles 3D des cosmétiques (site, launcher, mod en jeu)
    const modele3d = chemin.match(/^\/modeles\/([a-z0-9-]{1,64})\.json$/);
    if (modele3d && modele3d[1].includes("--perso-")) return envoyerFichier(res, DOSSIER_MODELES_PERSO, modele3d[1] + ".json", "public, max-age=31536000, immutable");
    if (modele3d) return envoyerFichier(res, path.join(DOSSIER_COSMETIQUES, "modeles"), modele3d[1] + ".json", "no-cache");
    return envoyerFichier(res, DOSSIER_SITE, chemin === "/" ? "index.html" : chemin.slice(1), "no-cache");
  }

  // API Yggdrasil : sous /yggdrasil (et à la racine, pour les anciennes versions du launcher)
  if (chemin === API_YGGDRASIL || chemin.startsWith(API_YGGDRASIL + "/")) chemin = chemin.slice(API_YGGDRASIL.length) || "/";

  let route = routes[`${req.method} ${chemin}`];
  let parametre = null;
  // service de cosmétiques d'Horizon : ce que portent les joueurs, puis chaque objet en 3D
  if (!route && req.method === "POST" && chemin === "/v1/worn") route = horizon["POST /v1/worn"];
  const objetHorizon = chemin.match(/^\/v1\/items\/([A-Za-z0-9_]{1,64})$/);
  if (!route && req.method === "GET" && objetHorizon) {
    route = async () => {
      const id = objetHorizon[1];
      let json = horizon.objetParId(id);
      if (!json) {
        // un cosmétique, dans l'un de ses styles
        const { idHorizon } = require("./horizon");
        for (const x of cosmetiques.values()) {
          if (!x.modele || json) continue;
          const style = Object.keys(x.variantes || {}).find((s) => idHorizon(x.variantes[s].cle) === id);
          if (style) json = horizon.convertir(enStyle(x, style)).json;
          else if (idHorizon(x.id) === id) json = horizon.convertir(x).json;
        }
      }
      if (!json) throw new Refus(404, "NotFound", "Cet objet n'existe pas.");
      return JSON.parse(json);
    };
  }
  const profil = chemin.match(/^\/sessionserver\/session\/minecraft\/profile\/([0-9a-fA-F-]{32,36})$/);
  if (!route && req.method === "GET" && profil) {
    parametre = profil[1].replace(/-/g, "").toLowerCase();
    route = async (req, corps, url) => {
      const compte = compteOuSolo(parametre);
      if (!compte) return undefined;
      return profilComplet(compte, url.searchParams.get("unsigned") === "false");
    };
  }
  // skin d'un joueur par son UUID (public : le launcher affiche les têtes, même en solo)
  const skinPublic = chemin.match(/^\/api\/skin\/([0-9a-fA-F-]{32,36})$/);
  if (!route && req.method === "GET" && skinPublic) {
    const compte = compteOuSolo(skinPublic[1].replace(/-/g, "").toLowerCase());
    route = async () => {
      if (!compte) throw new Refus(404, "NotFound", "Aucun joueur.");
      const cape = capeDe(compte);
      return {
        id: compte.uuid,
        name: compte.pseudo,
        skin: compte.skin ? { url: urlSkin(compte), fin: !!compte.skin.fin } : null,
        cape: cape ? { id: cape.id, nom: cape.nom, url: urlTexture(cape.hash) } : null,
        chapeau: resume(porte(compte, "chapeau")),
        masque: resume(coiffure(compte).find((c) => c.type === "masque") || null),
        ailes: resume(porte(compte, "ailes")),
      };
    };
  }
  // un joueur par son pseudo (adresse « getByName » de Mojang)
  const parNom = chemin.match(/^\/api\/users\/profiles\/minecraft\/([A-Za-z0-9_]{1,16})$/);
  if (!route && req.method === "GET" && parNom) {
    const compte = comptes[parNom[1].toLowerCase()];
    route = async () => {
      if (!compte) throw new Refus(404, "NotFound", "Aucun joueur.");
      return { id: compte.uuid, name: compte.pseudo };
    };
  }
  try {
    if (!route) throw new Refus(404, "NotFound", "Introuvable.");
    const corps = req.method === "POST" ? await lireCorps(req, chemin === "/api/skin" || chemin === "/api/skin-solo" ? 64 * 1024 : 16 * 1024) : {};
    const reponse = await route(req, corps, url);
    repondre(res, reponse === undefined ? 204 : 200, reponse);
  } catch (e) {
    if (e instanceof Refus) return repondre(res, e.statut, { error: e.erreur, errorMessage: e.message });
    console.error(e);
    repondre(res, 500, { error: "InternalError", errorMessage: "Erreur du serveur." });
  }
});

// L'économie des cosmétiques (fin 2026) : beaucoup de pièces gratuites sont devenues payantes. Un
// joueur garde celles qu'il portait déjà, une seule fois par compte (témoin ecoCosmetiques).
{
  let n = 0;
  for (const c of Object.values(comptes)) {
    if (c.ecoCosmetiques) continue;
    c.ecoCosmetiques = 1;
    for (const type of ["cape", "chapeau", "masque", "ailes"]) {
      const cos = c[type] ? cosmetiques.get(c[type]) : null;
      if (cos && !peutPorter(c, cos) && cos.acces === "points") {
        c.debloques = [...new Set([...(c.debloques || []), cos.id])];
        n++;
      }
    }
  }
  sauverComptes();
  if (n) console.log(`Économie des cosmétiques : ${n} pièce(s) portée(s) gardée(s) par leurs joueurs`);
}

serveur.listen(PORT, () => console.log(`Serveur d'authentification « ${NOM_SERVEUR} » sur le port ${PORT}`));
