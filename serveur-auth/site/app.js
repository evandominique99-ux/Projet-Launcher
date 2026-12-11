// Site SparnaCraft : les pages (une seule page HTML, l'adresse après # choisit la page), le compte
// (même API que le launcher, session gardée dans le navigateur) et les animations.
"use strict";

const CLE_JETON = "projet.jeton";
const CLE_CLIENT = "projet.client";
const CLE_CALME = "sparnacraft.calme";
let moi = null;
let infosSite = null;

const $ = (id) => document.getElementById(id);

// ───────────────────────── API ─────────────────────────

function clientToken() {
  let t = localStorage.getItem(CLE_CLIENT);
  if (!t) {
    t = "site-" + crypto.getRandomValues(new Uint32Array(4)).join("");
    localStorage.setItem(CLE_CLIENT, t);
  }
  return t;
}

async function api(methode, chemin, corps) {
  const entetes = { "Content-Type": "application/json" };
  const jeton = localStorage.getItem(CLE_JETON);
  if (jeton) entetes.Authorization = "Bearer " + jeton;
  const r = await fetch(chemin, { method: methode, headers: entetes, body: corps === undefined ? undefined : JSON.stringify(corps) });
  if (r.status === 204) return null;
  const donnees = await r.json().catch(() => ({}));
  if (!r.ok) {
    const erreur = new Error(donnees.errorMessage || "Le serveur ne répond pas comme prévu.");
    erreur.statut = r.status;
    throw erreur;
  }
  return donnees;
}

async function connecter(pseudo, mdp) {
  const r = await api("POST", "/yggdrasil/authserver/authenticate", {
    agent: { name: "Minecraft", version: 1 },
    username: pseudo,
    password: mdp,
    clientToken: clientToken(),
  });
  localStorage.setItem(CLE_JETON, r.accessToken);
  await chargerMoi();
}

async function chargerMoi() {
  if (!localStorage.getItem(CLE_JETON)) {
    moi = null;
    return;
  }
  try {
    moi = await api("GET", "/api/moi");
  } catch (e) {
    if (e.statut === 401) localStorage.removeItem(CLE_JETON);
    moi = null;
  }
}

async function deconnecter() {
  const jeton = localStorage.getItem(CLE_JETON);
  if (jeton) await api("POST", "/yggdrasil/authserver/invalidate", { accessToken: jeton, clientToken: clientToken() }).catch(() => {});
  localStorage.removeItem(CLE_JETON);
  moi = null;
  // déjà sur l'accueil : pas de changement d'adresse, donc on redessine soi-même
  if (adresse().page === "accueil") afficher();
  else location.hash = "#accueil";
}

function message(el, texte, ok = false) {
  const m = el.classList && el.classList.contains("message") ? el : el.querySelector(".message");
  if (!m) return;
  m.textContent = texte;
  m.classList.toggle("ok", ok);
}

function occupe(form, oui) {
  form.querySelectorAll("button, input").forEach((e) => (e.disabled = oui));
}

// ───────────────────────── Pages ─────────────────────────

const INVITE_SEULEMENT = ["connexion", "inscription"];
const ALIAS = { compte: "profil", soutien: "boutique", soutenir: "boutique", jouer: "telecharger", rejoindre: "telecharger", "mentions-legales": "legal", cgv: "legal", confidentialite: "legal" };
const RENDUS = {};

/** « #page?a=1&b=2 » → { page, params } */
function adresse() {
  const [page, requete] = (location.hash || "#accueil").slice(1).split("?");
  return { page: ALIAS[page] || page || "accueil", params: new URLSearchParams(requete || "") };
}

function afficher() {
  let { page, params } = adresse();
  // #support (notification du launcher) : la bulle de Brume s'ouvre sur « Mes demandes » (site/support.js)
  if (page === "support") {
    page = "accueil";
    history.replaceState(null, "", location.pathname + "#accueil");
    window.dispatchEvent(new CustomEvent("ouvrir-support"));
  }
  if (!$("page-" + page)) {
    // une adresse qui ne mène nulle part : c'est un des secrets du site (site/secrets.js)
    if (/^[a-z0-9-]{2,40}$/.test(page) && page !== "code") window.dispatchEvent(new CustomEvent("secret-trouve", { detail: "perdu" }));
    page = "accueil";
  }
  const section = $("page-" + page);
  if (section.hasAttribute("data-protegee") && !moi) page = "connexion";
  if (INVITE_SEULEMENT.includes(page) && moi) page = "profil";

  document.querySelectorAll(".page").forEach((p) => p.classList.toggle("visible", p.id === "page-" + page));
  // les pages du menu « Communauté » allument son onglet
  const groupe = { articles: "communaute", carte: "communaute", top: "communaute", economie: "communaute", market: "communaute", joueurs: "communaute" }[page];
  document.querySelectorAll("[data-lien]").forEach((a) => a.classList.toggle("actif", a.dataset.lien === page || a.dataset.lien === groupe));
  document.querySelectorAll("[data-sous]").forEach((a) => a.classList.toggle("actif", a.dataset.sous === page));
  document.querySelectorAll("[data-si]").forEach((e) => (e.style.display = (e.dataset.si === "connecte") === !!moi ? "" : "none"));
  $("nav-pseudo").replaceChildren(el("span", "nom-pseudo", moi ? moi.name : "Mon compte")); // le pseudo se coupe, la pastille reste entière
  // le grade de soutien : une petite pastille de sa couleur à côté du pseudo
  // la pastille du grade, ou celle du Club (Sparnacraftien) qui passe avant
  const titre = moi && (moi.club ? { nom: "★ Club", couleur: "#F2C14E" } : moi.grade); // court : la barre reste sur une ligne
  if (titre) { const g = el("span", "pastille-grade" + (moi.club ? " club" : ""), titre.nom); g.title = moi.club ? moi.club.titre + " · membre du Club SparnaCraft" : "Grade " + titre.nom; g.style.setProperty("--g", titre.couleur); $("nav-pseudo").append(g); }
  afficherMenuCompte(); // jetons et offres de troc reçues
  // la tête du skin, avec le chapeau et le masque portés
  if (moi) composerSkin(moi.skin ? moi.skin.url : null, moi.chapeau && moi.chapeau.url, moi.masque && moi.masque.url, null, (moi.masque && moi.masque.hauteur) || 0, (moi.masque && moi.masque.ecart) || 0).then((url) => dessinerTete($("tete-barre"), url));
  fermerMenus();
  placerPastille();
  window.scrollTo({ top: 0, behavior: "instant" });
  if (RENDUS[page]) RENDUS[page](params);
  observerApparitions();
}

window.addEventListener("hashchange", () => {
  // un lien du launcher (ou de Google & co) ouvert dans une page déjà chargée
  if (location.hash.startsWith("#code=")) connexionParCode().then(chargerMoi).then(afficher);
  else afficher();
});

/** #code=… (launcher, ou connexion Google & co d'un joueur déjà inscrit) : la session du site. */
async function connexionParCode() {
  const m = location.hash.match(/^#code=([A-Za-z0-9_-]+)$/);
  if (!m) return;
  history.replaceState(null, "", location.pathname + "#profil"); // le code ne reste pas dans l'historique
  try {
    const r = await api("POST", "/api/lien-site/echange", { code: m[1], clientToken: clientToken() });
    localStorage.setItem(CLE_JETON, r.accessToken);
  } catch (e) {
    history.replaceState(null, "", location.pathname + "#connexion?erreur=" + encodeURIComponent(e.message));
  }
}

// ───────────────────────── Barre du haut ─────────────────────────

/** Le rectangle qui glisse sous l'onglet actif. */
function placerPastille() {
  const pastille = $("pastille");
  const actif = document.querySelector(".onglets a.actif:not(.onglet-boutique)");
  if (!actif || getComputedStyle(pastille).display === "none") {
    pastille.style.opacity = "0";
    return;
  }
  pastille.style.opacity = "1";
  pastille.style.width = actif.offsetWidth + "px";
  // mesuré par rapport à la barre : l'onglet « Communauté » est dans son propre bloc (menu déroulant)
  const gauche = actif.getBoundingClientRect().left - $("onglets").getBoundingClientRect().left - $("onglets").clientLeft;
  pastille.style.transform = `translateX(${gauche}px)`;
}
window.addEventListener("resize", placerPastille);

function fermerMenus() {
  $("deroulant").classList.remove("ouvert");
  $("bouton-compte").setAttribute("aria-expanded", "false");
  $("onglets").classList.remove("ouvert");
  $("menu-communaute").classList.remove("ouvert");
  $("bouton-communaute").setAttribute("aria-expanded", "false");
}
$("bouton-compte").addEventListener("click", (ev) => {
  ev.stopPropagation();
  const ouvert = $("deroulant").classList.toggle("ouvert");
  $("bouton-compte").setAttribute("aria-expanded", String(ouvert));
});
$("bouton-menu").addEventListener("click", (ev) => {
  ev.stopPropagation();
  $("onglets").classList.toggle("ouvert");
});
document.addEventListener("click", (ev) => {
  if (!ev.target.closest(".menu-compte") && !ev.target.closest("#onglets")) fermerMenus();
});
document.addEventListener("keydown", (ev) => ev.key === "Escape" && fermerMenus());
$("deconnexion").addEventListener("click", deconnecter);
$("deconnexion-ici").addEventListener("click", deconnecter);
$("deconnexion-partout").addEventListener("click", async () => {
  if (!confirm("Fermer toutes tes sessions (site et launcher) ?")) return;
  try {
    await api("POST", "/api/deconnexion-partout");
  } catch (e) {
    return message($("panneau-sessions"), e.message);
  }
  localStorage.removeItem(CLE_JETON);
  moi = null;
  location.hash = "#accueil";
});

// ───────────────────────── Animations ─────────────────────────

const calme = () => localStorage.getItem(CLE_CALME) === "1" || matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.toggle("calme", localStorage.getItem(CLE_CALME) === "1");

// apparitions au défilement
const observateur = new IntersectionObserver(
  (entrees) => {
    for (const e of entrees) {
      // 15 % de l'élément à l'écran… ou, pour un élément plus haut que l'écran (la liste des
      // cosmétiques, un long article), un cinquième de l'écran : sinon il resterait invisible
      if (!e.isIntersecting || (e.intersectionRatio < 0.15 && e.intersectionRect.height < innerHeight * 0.2)) continue;
      e.target.classList.add("vu");
      if (e.target.classList.contains("chiffres")) lancerCompteurs();
      observateur.unobserve(e.target);
    }
  },
  { threshold: [0, 0.02, 0.05, 0.1, 0.15], rootMargin: "0px 0px -8% 0px" }
);
function observerApparitions() {
  document.querySelectorAll(".page.visible .revele:not(.vu)").forEach((el) => observateur.observe(el));
}

// le grand titre : les lettres arrivent une à une
{
  const titre = $("titre-geant");
  titre.innerHTML = [...titre.textContent].map((l, i) => `<span class="lettre" style="animation-delay:${0.08 + i * 0.03}s">${l}</span>`).join("");
}

// la phrase du manifeste : un mot de plus s'allume à mesure qu'on descend
const motsManifeste = (() => {
  const p = $("manifeste");
  p.innerHTML = p.textContent.split(" ").map((m) => `<span>${m}</span>`).join(" ");
  return [...p.querySelectorAll("span")];
})();

// défilement : barre réduite, parallaxe, manifeste
let enAttente = false;
function auDefilement() {
  enAttente = false;
  const y = scrollY;
  $("barre").classList.toggle("reduite", y > 30);
  if (!calme()) {
    document.querySelectorAll("[data-parallaxe]").forEach((el) => {
      el.style.transform = `translate3d(0, ${y * parseFloat(el.dataset.parallaxe)}px, 0)`;
    });
  }
  const zone = $("manifeste").getBoundingClientRect();
  if (zone.height) {
    const avance = Math.min(1, Math.max(0, (innerHeight * 0.85 - zone.top) / (zone.height + innerHeight * 0.4)));
    const n = Math.round(avance * motsManifeste.length);
    motsManifeste.forEach((m, i) => m.classList.toggle("allume", i < n));
  }
}
addEventListener("scroll", () => {
  if (!enAttente) {
    enAttente = true;
    requestAnimationFrame(auDefilement);
  }
}, { passive: true });

// la souris : lueur dans les cartes, boutons « aimantés »
addEventListener("pointermove", (ev) => {
  const carte = ev.target.closest(".carte-lumiere");
  if (carte) {
    const r = carte.getBoundingClientRect();
    carte.style.setProperty("--x", ev.clientX - r.left + "px");
    carte.style.setProperty("--y", ev.clientY - r.top + "px");
  }
});
document.querySelectorAll(".aimant").forEach((b) => {
  b.addEventListener("pointermove", (ev) => {
    if (calme()) return;
    const r = b.getBoundingClientRect();
    b.style.transform = `translate(${(ev.clientX - r.left - r.width / 2) * 0.18}px, ${(ev.clientY - r.top - r.height / 2) * 0.25}px)`;
  });
  b.addEventListener("pointerleave", () => (b.style.transform = ""));
});

// le ciel : étoiles qui scintillent, et des montagnes en pixels (dessinées une fois)
(function ciel() {
  const toile = $("etoiles");
  const ctx = toile.getContext("2d");
  let etoiles = [];
  const taille = () => {
    toile.width = innerWidth;
    toile.height = innerHeight;
    etoiles = Array.from({ length: Math.round((innerWidth * innerHeight) / 7000) }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight * 0.7,
      t: Math.random() < 0.85 ? 2 : 3,
      p: Math.random() * Math.PI * 2,
      v: 0.5 + Math.random() * 1.5,
    }));
  };
  const dessiner = (temps) => {
    ctx.clearRect(0, 0, toile.width, toile.height);
    for (const e of etoiles) {
      ctx.globalAlpha = calme() ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(e.p + (temps / 1000) * e.v));
      ctx.fillStyle = "#fff";
      ctx.fillRect(Math.round(e.x), Math.round(e.y), e.t, e.t);
    }
    requestAnimationFrame(dessiner);
  };
  taille();
  addEventListener("resize", taille);
  requestAnimationFrame(dessiner);

  // une crête de montagnes en marches de pixels, répétée en largeur
  const crete = (hauteur, pas, couleur, graine) => {
    const c = document.createElement("canvas");
    c.width = 800;
    c.height = hauteur;
    const g = c.getContext("2d");
    g.fillStyle = couleur;
    let s = graine;
    const hasard = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let x = 0; x < c.width; x += pas) {
      const t = (x / c.width) * Math.PI * 2;
      const h = hauteur * (0.45 + 0.25 * Math.sin(t * 2 + graine) + 0.15 * Math.sin(t * 5 + graine * 2) + 0.08 * hasard());
      const y = Math.round((hauteur - h) / pas) * pas;
      g.fillRect(x, y, pas, hauteur - y);
    }
    return `url(${c.toDataURL()})`;
  };
  const fixer = (cls, h, pas, couleur, graine) => {
    const el = document.querySelector(".montagnes." + cls);
    el.style.backgroundImage = crete(h, pas, couleur, graine);
    el.style.backgroundSize = `800px ${h}px`;
  };
  fixer("loin", 420, 10, "#1B2B57", 3);
  fixer("milieu", 320, 8, "#14214A", 7);
  fixer("pres", 200, 8, "#0B1430", 11);
})();

// les compteurs de l'accueil
let comptes = false;
function lancerCompteurs() {
  if (comptes || !infosSite) return;
  comptes = true;
  document.querySelectorAll("[data-compteur]").forEach((el) => {
    const fin = infosSite[el.dataset.compteur] || 0;
    const debut = performance.now();
    const duree = calme() ? 1 : 1600;
    const pas = (t) => {
      const a = Math.min(1, (t - debut) / duree);
      el.textContent = Math.round(fin * (1 - Math.pow(1 - a, 3)));
      if (a < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  });
}

// ───────────────────────── Têtes et skins ─────────────────────────

/** La tête du skin (face et chapeau) dans une toile de 8 × 8. */
function dessinerTete(toile, url) {
  const ctx = toile.getContext("2d");
  const image = new Image();
  image.onload = () => {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 8, 8);
    ctx.drawImage(image, 8, 8, 8, 8, 0, 0, 8, 8);
    ctx.drawImage(image, 40, 8, 8, 8, 0, 0, 8, 8);
  };
  image.src = url;
}

// ───── Le studio 3D (Skin, Cosmétiques) : le personnage et ses commandes, comme dans le launcher ─────

/** Un élément avec sa classe et son texte. */
function el(balise, classe, texte) {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}

/** Groupe de boutons collés : un seul actif. */
function segment(choix, actif, auChoix) {
  const s = el("div", "seg");
  for (const [id, texte] of choix) {
    const b = el("button", id === actif ? "actif" : "", texte);
    b.type = "button";
    b.addEventListener("click", () => {
      s.querySelectorAll("button").forEach((x) => x.classList.toggle("actif", x === b));
      auChoix(id);
    });
    s.append(b);
  }
  return s;
}

const studios = {};
/** Le studio de cet élément (créé la première fois) : vues, rotation, animations. */
function studio(id) {
  if (studios[id]) return studios[id];
  const conteneur = $(id);
  const p = new Personnage3D(conteneur);
  const haut = el("div", "studio-haut");
  const vues = segment([["face", "Face"], ["cote", "Côté"], ["dos", "Dos"]], "", (v) => {
    p.vue(v);
    rotation.classList.remove("actif");
  });
  const outils = el("div", "studio-outils");
  const reset = el("button", "bascule", "↺ Réinitialiser");
  reset.type = "button";
  const rotation = el("button", "bascule", "⟳ Rotation");
  rotation.type = "button";
  reset.addEventListener("click", () => {
    p.reinitialiser();
    rotation.classList.remove("actif");
    anims.querySelectorAll("button").forEach((b, i) => b.classList.toggle("actif", i === 0));
    vues.querySelectorAll("button").forEach((b) => b.classList.remove("actif"));
  });
  rotation.addEventListener("click", () => {
    p.tourne = !p.tourne;
    rotation.classList.toggle("actif", p.tourne);
  });
  outils.append(reset, rotation);
  haut.append(vues, outils);
  const bas = el("div", "studio-bas");
  const anims = segment([["repos", "Repos"], ["marche", "Marche"], ["course", "Course"], ["vol", "Vol"], ["accroupi", "Accroupi"]], "repos", (a) => (p.anim = a));
  if (id === "studio-cosmetiques") {
    // le vestiaire : les ailes restent ouvertes, et l'interrupteur « par-dessus l'armure » prend
    // la place du bouton Élytres (réglé par armureStudio, avec le compte)
    const armure = el("div", "armure-studio");
    const inter = el("label", "interrupteur-mini");
    const caseA = el("input");
    caseA.type = "checkbox";
    caseA.setAttribute("role", "switch");
    // une petite icône de bouclier, l'interrupteur et son texte court (le détail est dans la bulle)
    const ico = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    ico.setAttribute("viewBox", "0 0 24 24");
    ico.setAttribute("class", "ico-armure");
    ico.innerHTML = '<path d="M12 3l7 3v5.5c0 4.4-3 7.8-7 9.5-4-1.7-7-5.1-7-9.5V6z" fill="none" stroke="url(#g-brume)" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 11.5l2.2 2.2 4-4.2" fill="none" stroke="#9cc0ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
    inter.append(ico, caseA, el("span", "piste"), el("span", "texte", "Armure"));
    inter.title = "Tes cosmétiques par-dessus le casque et le plastron (en jeu avec Horizon)";
    const aide = el("button", "aide-armure", "?");
    aide.type = "button";
    aide.title = "Comment ça marche ?";
    aide.setAttribute("aria-label", "Comment marche « par-dessus l'armure » ?");
    aide.addEventListener("click", () => window.expliquerArmure && expliquerArmure());
    armure.append(inter, aide);
    bas.append(anims, armure);
  } else bas.append(anims);
  const aide = el("p", "studio-aide", "Glisse pour tourner · molette pour zoomer");
  conteneur.append(haut, bas, aide);
  studios[id] = p;
  return p;
}

/** Ce que porte le joueur connecté (adresses des textures), pour le studio. */
function tenueDe(m) {
  return habiller(
    { skin: m && m.skin ? m.skin.url : null, fin: !!(m && m.skin && m.skin.fin), cape: m && m.cape ? m.cape.url : null },
    { chapeau: m && m.chapeau, masque: m && m.masque, ailes: m && m.ailes }
  );
}

/** Ce que montre le personnage pour ces cosmétiques portés : leur vrai modèle 3D quand ils en ont
 *  un, sinon leur dessin sur le skin (et les élytres des ailes qui n'ont pas de modèle). */
function habiller(tenue, { chapeau, masque, ailes }) {
  const dessin = (c) => (c && !c.modele ? c.url : null);
  return {
    ...tenue,
    chapeau: dessin(chapeau),
    masque: dessin(masque),
    dos: dessin(ailes),
    ailes: ailes && !ailes.modele ? ailes.elytres : null,
    // un masque monté ou descendu par le joueur : son modèle décalé d'autant (#dy=)
    modeles: [chapeau, masque, ailes].map((c) => c && c.modele && (c.hauteur || c.ecart ? `${c.modele}#dy=${c.hauteur || 0}&dx=${c.ecart || 0}` : c.modele)).filter(Boolean),
  };
}

/** Le personnage de la page Skin : ce skin (ou celui du compte), avec les cosmétiques portés. */
function dessinerSkin(source, fin) {
  studio("studio-skin").definir({ ...tenueDe(moi), skin: source, fin });
}

function lireSkin(fichier) {
  return new Promise((ok, ko) => {
    if (!fichier) return ko(new Error("Choisis d'abord un fichier PNG."));
    if (fichier.type !== "image/png") return ko(new Error("Le skin doit être une image PNG."));
    if (fichier.size > 32 * 1024) return ko(new Error("Ce fichier est trop lourd pour un skin (32 Ko au plus)."));
    const lecteur = new FileReader();
    lecteur.onload = () => {
      const image = new Image();
      image.onload = () => {
        if (image.width !== 64 || (image.height !== 64 && image.height !== 32)) return ko(new Error("Un skin fait 64 × 64 pixels (ou 64 × 32)."));
        ok({ base64: String(lecteur.result).split(",")[1], url: lecteur.result });
      };
      image.onerror = () => ko(new Error("Image illisible."));
      image.src = lecteur.result;
    };
    lecteur.onerror = () => ko(new Error("Fichier illisible."));
    lecteur.readAsDataURL(fichier);
  });
}

// ───────────────────────── Cosmétiques ─────────────────────────

const RARETES = { commun: "Commun", rare: "Rare", epique: "Épique", legendaire: "Légendaire", mythique: "Mythique" };
const ORDRE_RARETE = Object.keys(RARETES);
const NOMS_TYPES = { cape: "Capes", chapeau: "Chapeaux", masque: "Masques", ailes: "Sacs à dos" };
const NOMS_UN = { cape: "cape", chapeau: "chapeau", masque: "masque", ailes: "sac à dos" };
/** Comment l'obtenir, en une étiquette courte, puis en une phrase. */
function etiquetteAcces(c) {
  if (c.acces === "libre") return "Offert";
  // le prix bouge avec la demande : une petite flèche dit s'il monte ou baisse depuis hier
  if (c.acces === "points") return `${c.prestige ? "Prestige · " : ""}${nombre(c.prixMembre || c.prix)} jetons${c.tendance > 0 ? " ▲" : c.tendance < 0 ? " ▼" : ""}`;
  if (c.acces === "vote") return "Palier de vote";
  if (c.acces === "loterie") return "Loterie";
  if (c.acces === "saison") return "Saison";
  if (c.acces === "parrainage") return "Parrainage";
  if (c.acces === "secret") return "Secret";
  if (c.acces === "donateur") return "Soutien";
  if (c.acces === "boutique") return "Bundle exclusif";
  if (c.acces === "club") return "Club";
  if (c.acces === "equipe") return "Équipe";
  if (c.acces === "unique") return c.pris ? "Unique · pris" : "Pièce unique";
  return "";
}
/** L'accueil : une bannière discrète vers la Boutique, avec trois pièces exclusives. */
async function offresSoutien() {
  const zone = $("accueil-pieces");
  if (!zone) return;
  let d;
  try { d = await api("GET", "/api/soutien"); } catch { return; }
  const pieces = [d.club.cosmetiques[1], ...d.packs.filter((p) => !p.collection).map((p) => p.cosmetiques[0])].filter(Boolean).slice(0, 3);
  zone.replaceChildren(...pieces.map((k) => {
    const t = el("canvas", "bq-vignette");
    t.width = 44;
    t.height = 50;
    try { dessinerVignette(t, k); } catch { /* pas de vignette */ }
    return t;
  }));
}
offresSoutien();
/**
 * L'animation « c'est à toi » après un achat (Boutique, vestiaire) : un éclat de la couleur de
 * l'offre, les pièces qui arrivent une à une, ce qui a été reçu en plus, des confettis. On la ferme
 * d'un clic à côté, avec Échap ou le bouton.
 */
function celebrerAchat({ titre = "C'est à toi !", sousTitre = "", couleur = "#7FA6FF", cosmetiques = [], lignes = [], liens = [] } = {}) {
  const voile = el("div", "fete");
  voile.style.setProperty("--g", couleur);
  voile.setAttribute("role", "dialog");
  voile.setAttribute("aria-modal", "true");
  const confettis = el("canvas", "fete-confettis");
  const carte = el("div", "fete-carte");
  carte.append(el("p", "fete-sur", "ACHAT REÇU"), el("h2", "fete-titre", titre));
  if (sousTitre) carte.append(el("p", "fete-sous", sousTitre));
  const n = Math.min(cosmetiques.length, 12);
  if (n) {
    const rang = el("div", "fete-pieces" + (n === 1 ? " seule" : ""));
    const taille = n === 1 ? 150 : n <= 3 ? 112 : 78;
    cosmetiques.slice(0, 12).forEach((k, i) => {
      const f = el("figure", "fete-piece rarete-" + (k.rarete || "commun"));
      f.style.setProperty("--i", i);
      const t = el("canvas");
      t.width = taille;
      t.height = Math.round(taille * 1.125);
      try { dessinerVignette(t, k); } catch { /* pas de vignette */ }
      f.append(el("span", "fete-halo"), t, el("figcaption", null, k.nom), el("span", "fete-rarete", RARETES[k.rarete] || ""));
      rang.append(f);
    });
    carte.append(rang);
  }
  if (lignes.length) {
    const ul = el("ul", "fete-lignes");
    lignes.forEach((l, i) => {
      const li = el("li", null, "+ " + l.replace(/^\+\s*/, ""));
      li.style.setProperty("--i", n + i);
      ul.append(li);
    });
    carte.append(ul);
  }
  const actions = el("div", "fete-actions");
  const fermer = () => {
    document.removeEventListener("keydown", echap);
    voile.classList.add("part");
    setTimeout(() => voile.remove(), 300);
  };
  function echap(e) { if (e.key === "Escape") fermer(); }
  for (const [texte, lien] of liens) {
    const a = Object.assign(el("a", "bouton plein", texte), { href: lien });
    a.addEventListener("click", fermer);
    actions.append(a);
  }
  const ok = el("button", liens.length ? "bouton secondaire" : "bouton plein", "Super !");
  ok.type = "button";
  ok.addEventListener("click", fermer);
  actions.append(ok);
  actions.style.setProperty("--i", n + lignes.length);
  carte.append(actions);
  voile.append(el("span", "fete-rayons"), confettis, carte);
  voile.addEventListener("click", (e) => { if (e.target === voile || e.target === confettis) fermer(); });
  document.addEventListener("keydown", echap);
  document.body.append(voile);
  requestAnimationFrame(() => voile.classList.add("lance"));
  if (window.COFFRES3D && COFFRES3D.sonActif && COFFRES3D.sonActif()) try { COFFRES3D.son("legendaire", "ouvre"); } catch { /* pas de son */ }
  if (typeof calme === "function" && calme()) return;
  // les confettis : deux gerbes depuis le bas, puis ils retombent en tournant
  const ctx = confettis.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  confettis.width = innerWidth * dpr;
  confettis.height = innerHeight * dpr;
  const teintes = [couleur, "#FFE38A", "#FFFFFF", "#9DBBFF", "#FF8FB1", "#8CF0B8"];
  const bouts = [];
  for (const depart of [0.15, 0.85])
    for (let i = 0; i < 90; i++) {
      const a = -Math.PI / 2 + (depart < 0.5 ? 0.35 : -0.35) + (Math.random() - 0.5) * 0.9;
      const v = (9 + Math.random() * 9) * dpr;
      bouts.push({ x: confettis.width * depart, y: confettis.height, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, l: (5 + Math.random() * 6) * dpr, c: teintes[i % teintes.length] });
    }
  const t0 = performance.now();
  (function image(ms) {
    if (!voile.isConnected || ms - t0 > 6000) return;
    ctx.clearRect(0, 0, confettis.width, confettis.height);
    for (const b of bouts) {
      b.vy += 0.22 * dpr;
      b.vx *= 0.99;
      b.vy = Math.min(b.vy, 4 * dpr);
      b.x += b.vx;
      b.y += b.vy;
      b.r += b.vr;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.r);
      ctx.globalAlpha = Math.max(0, 1 - (ms - t0 - 4000) / 2000);
      ctx.fillStyle = b.c;
      ctx.fillRect(-b.l / 2, -b.l / 4, b.l, b.l / 2 * Math.abs(Math.cos(b.r * 2)) + dpr);
      ctx.restore();
    }
    requestAnimationFrame(image);
  })(t0);
}
function phraseAcces(c) {
  if (c.acces === "libre") return "Offert à tous les joueurs dès l'inscription.";
  if (c.prestige) return `Pièce de prestige de la collection SparnaCraft : elle ne sort d'aucun coffre ni de la loterie et ne s'achète pas en Étoiles. Seulement ${nombre(c.prixMembre || c.prix)} jetons, et son prix ne baisse jamais : il faut du temps pour l'avoir.`;
  if (c.acces === "points") return `S'achète ${nombre(c.prix)} jetons en ce moment${c.prixMembre ? ` (${nombre(c.prixMembre)} pour toi, avec ta remise de membre)` : ""}${c.tendance ? ` (${c.tendance > 0 ? "+" : ""}${String(c.tendance).replace(".", ",")} % depuis hier)` : ""}. Le prix bouge avec la demande : plus une pièce se vend, plus elle monte. Elle peut aussi sortir d'un coffre ou de la loterie.`;
  if (c.acces === "vote") return "Se gagne avec les paliers de vote du mois (page Voter).";
  if (c.jackpot) return "Le gros lot de la loterie (0,2 % à chaque tour) : la cape que tu dessines toi-même, pixel par pixel. Elle ne s'échange pas.";
  if (c.acces === "loterie") return "Ne s'obtient qu'à la loterie de la Boutique : un tour gratuit par jour.";
  if (c.acces === "saison") return "Récompense de saison : réservée au podium du classement du mois (page Top). Elle ne s'échange pas.";
  if (c.acces === "parrainage") return "Récompense de parrainage : invite des joueurs (Succès → Parrainage). Elle ne s'échange pas.";
  if (c.acces === "secret") return "Récompense secrète : un easter egg est caché quelque part sur le site. Les indices sont dans Succès → Secrets du site. Elle ne s'échange pas.";
  if (c.acces === "donateur") return "Offert aux donateurs, pour remercier ceux qui font vivre le serveur.";
  if (c.acces === "boutique") return "Exclusif : il ne s'obtient que dans un bundle de la Boutique (ni coffres, ni loterie, ni jetons).";
  if (c.acces === "club") return "Réservé aux membres du Club SparnaCraft : il se porte tant que tu es membre, et devient à toi pour toujours avec les paliers de fidélité du Club.";
  if (c.acces === "equipe") return "Réservé à l'équipe du serveur.";
  if (c.acces === "unique") return c.pris ? `Pièce unique : elle appartient à ${c.pris}.` : "Pièce unique : un seul joueur au monde pourra la porter. Elle est offerte par l'équipe.";
  return "";
}

/** La case d'un cosmétique : sa vignette, son nom, sa rareté, comment l'avoir. */
function caseCosmetique(c, { porte = false, verrou = false, cliquable = false, choisi = false, badge, styles = true } = {}) {
  const e = el(cliquable ? "button" : "div", `cosmetique rarete-${c.rarete || "commun"}${porte ? " porte" : ""}${verrou ? " verrou" : ""}${choisi ? " choisi" : ""}`);
  if (cliquable) e.type = "button";
  e.title = c.description || c.nom;
  const toile = el("canvas");
  toile.width = 80;
  toile.height = 96;
  dessinerVignette(toile, c);
  e.append(el("span", "lueur"), toile, el("span", "nom", c.nom), el("span", "rarete", RARETES[c.rarete] || ""));
  const etiquette = el("span", "badge", badge !== undefined ? badge : porte ? "✓ Porté" : verrou ? "🔒 " + etiquetteAcces(c) : c.acces === "libre" ? "" : "✓ À toi");
  if (etiquette.textContent) e.append(etiquette);
  // le nombre de styles : une petite pastille en haut à gauche, loin du nom et de la rareté
  if (styles && c.styles && c.styles.length > 1) {
    const p = el("span", "nb-styles");
    const rares = c.styles.filter((s) => s.acces === "vote").length;
    p.title = `${c.styles.length} styles${rares ? `, dont ${rares} à gagner aux paliers de vote` : ""}`;
    p.innerHTML = '<svg aria-hidden="true"><use href="#i-styles"/></svg>';
    p.append(el("b", "", String(c.styles.length)));
    if (rares) p.classList.add("avec-rares");
    e.append(p);
  }
  return e;
}
// l'ancienne case (ruban de l'accueil)
const caseCape = (c, o) => caseCosmetique(c, o);

/** Le cosmétique montré dans l'un de ses styles (sa texture et son modèle). */
function avecStyle(c, id) {
  const s = c.styles && c.styles.find((x) => x.id === id);
  return s ? { ...c, style: s.id, url: s.url, modele: s.modele } : c;
}

let donneesCosmetiques = null;
async function chargerCosmetiques(force = false) {
  if (!donneesCosmetiques || force) {
    donneesCosmetiques = await api("GET", "/api/cosmetiques");
    // chaque cosmétique dans le style choisi par le joueur
    donneesCosmetiques.cosmetiques = donneesCosmetiques.cosmetiques.map((c) => avecStyle(c, c.style));
  }
  return donneesCosmetiques;
}
/** Le catalogue complet, trié par type, puis rareté. */
async function catalogue(force = false) {
  const d = await chargerCosmetiques(force);
  return [...d.cosmetiques].sort((a, b) => ORDRE_RARETE.indexOf(a.rarete) - ORDRE_RARETE.indexOf(b.rarete));
}

/** La légende des cinq raretés. */
function legendeRaretes(zone) {
  zone.replaceChildren(...ORDRE_RARETE.map((r) => el("span", `puce-rarete rarete-${r}`, RARETES[r])));
}

// ───────────────────────── Rendu de chaque page ─────────────────────────

RENDUS.accueil = async () => {
  try {
    const liste = await catalogue();
    const libres = liste.filter((c) => c.acces !== "equipe");
    // une sélection de 24 (les quatre types à tour de rôle, qui change chaque jour), pas tout le
    // catalogue : 600 cartes avec leur vignette 3D faisaient ramer l’accueil. Construite une fois.
    const ruban = $("ruban-capes");
    if (!ruban.childElementCount) {
      const jour = Math.floor(Date.now() / 86400000);
      const melange = (l) => l.map((c, i) => [((i + 1) * 2654435761 + jour * 40503) % 4294967296, c]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
      const parType = ["cape", "chapeau", "masque", "ailes"].map((ty) => melange(libres.filter((c) => c.type === ty)));
      const choix = [];
      for (let i = 0; choix.length < 24 && parType.some((l) => l.length > i); i++) for (const l of parType) if (l[i] && choix.length < 24) choix.push(l[i]);
      // deux fois la sélection : le ruban boucle sans à-coup
      ruban.replaceChildren(...[...choix, ...choix].map((c) => caseCape(c)));
    }
    if (infosSite) infosSite.capes = libres.length;
  } catch {
    /* serveur injoignable : pas de ruban */
  }
  setTimeout(auDefilement, 50);
};

RENDUS.telecharger = () => {
  if (infosSite) $("lien-telechargement").href = infosSite.telechargement;
};

const WIKI = [
  // les bases du compte, du launcher et du site, avec des modèles 3D : site/demarrer.js
  { id: "demarrer", titre: "Bien démarrer", special: "demarrer" },
  // le guide complet du launcher, écran par écran et option par option : site/tuto-launcher.js
  { id: "launcher", titre: "Guide du launcher", special: "tuto" },
  { id: "objets", titre: "Objets du jeu", special: "encyclo" },
  { id: "create", titre: "Create", contenu: `
    <h2>Create</h2>
    <p>Create apporte des engrenages, des axes, des moulins, des presses, des tapis roulants et des trains : de quoi automatiser toute une production.</p>
    <p>Tous ses blocs et objets, en 3D, avec à quoi ils servent et comment les obtenir : <a href="#wiki?p=objets&m=create">Objets du jeu → Create</a>.</p>
    <h3>Apprendre en jeu avec Ponder</h3><p>Passe la souris sur un bloc dans ton inventaire ou dans JEI / EMI, puis appuie sur <b>W</b> : une petite scène animée t'explique son fonctionnement. Commence par l'arbre, la roue dentée et la roue à eau.</p>
    <p class="a-completer">À compléter par l'équipe : les recettes modifiées et les limites du serveur.</p>` },
  { id: "aeronautics", titre: "Aeronautics", contenu: `
    <h2>Aeronautics</h2>
    <p>Construis des dirigeables et des navires volants, propulsés par tes machines Create, pour explorer et transporter tes marchandises.</p>
    <p class="a-completer">À compléter par l'équipe : les règles de vol et de combat aérien.</p>` },
  // les jetons, les cosmétiques, les prix qui bougent et le market, avec des modèles 3D : site/wiki-economie.js
  { id: "economie", titre: "Économie", special: "economie" },
  { id: "factions", titre: "Factions", contenu: `
    <h2>Factions</h2>
    <p>Fonde ou rejoins une faction, défends ta base, noue des alliances et des rivalités.</p>
    <p class="a-completer">À compléter par l'équipe : création, territoires, guerres.</p>` },
  { id: "regles", titre: "Règlement", contenu: `
    <h2>Règlement</h2>
    <ul><li>Respecte les autres joueurs : pas d'insulte, de harcèlement ni de discrimination.</li><li>Pas de triche : client modifié, x-ray, duplication ou exploitation de bugs.</li>
    <li>Pas de publicité pour d'autres serveurs.</li><li>Un compte par personne ; ne partage pas ton mot de passe.</li></ul>
    <p class="a-completer">À compléter par l'équipe : sanctions et règles propres aux factions.</p>` },
  { id: "faq", titre: "Questions fréquentes", contenu: `
    <h2>Questions fréquentes</h2>
    <h3>Faut-il un compte Microsoft ?</h3><p>Non : un compte SparnaCraft suffit.</p>
    <h3>Mon skin n'apparaît pas en jeu</h3><p>Vérifie que tu as bien cliqué sur « Appliquer le skin », puis relance une partie depuis le launcher.</p>
    <h3>J'ai oublié mon mot de passe</h3><p>Si ton compte est lié à Google, Discord ou Microsoft, connecte-toi avec lui et choisis un nouveau mot de passe dans Paramètres → Comptes. Sinon, contacte l'équipe sur Discord.</p>` },
];
RENDUS.wiki = (params) => {
  // l'ancienne adresse du tuto (#wiki?p=tuto) mène au guide
  const choisi = WIKI.find((w) => w.id === (params.get("p") === "tuto" ? "launcher" : params.get("p"))) || WIKI[0];
  $("wiki-sommaire").replaceChildren(
    ...WIKI.map((w) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = w.titre;
      b.classList.toggle("actif", w === choisi);
      b.addEventListener("click", () => (location.hash = "#wiki?p=" + w.id));
      return b;
    })
  );
  const contenu = $("wiki-contenu");
  contenu.classList.toggle("avec-encyclo", !!choisi.special && !["demarrer", "economie"].includes(choisi.special));
  contenu.classList.toggle("avec-demarrer", ["demarrer", "economie"].includes(choisi.special));
  $("page-wiki").classList.toggle("large", !!choisi.special);
  if (choisi.special === "economie") {
    if (window.rendreEconomieWiki) window.rendreEconomieWiki(contenu);
    else window.addEventListener("load", () => window.rendreEconomieWiki && RENDUS.wiki(params), { once: true });
  } else if (choisi.special === "demarrer") {
    if (window.rendreDemarrer) window.rendreDemarrer(contenu);
    // la page ouverte directement : demarrer.js arrive juste après app.js, on attend qu'il soit là
    else window.addEventListener("load", () => window.rendreDemarrer && RENDUS.wiki(params), { once: true });
  } else if (choisi.special === "guide") {
    if (window.rendreGuideLauncher) window.rendreGuideLauncher(contenu);
    else contenu.textContent = "Guide indisponible.";
  } else if (choisi.special === "tuto") {
    if (window.rendreTutoLauncher) window.rendreTutoLauncher(contenu);
    else contenu.textContent = "Tuto indisponible.";
  } else if (choisi.special === "encyclo") {
    if (window.rendreEncyclo) window.rendreEncyclo(contenu, params);
    else contenu.textContent = "Encyclopédie indisponible.";
  } else contenu.innerHTML = choisi.contenu; // contenu écrit ici même, pas venu de l'extérieur
};

RENDUS.carte = () => {
  if (!infosSite || !infosSite.carte || $("carte-cadre").querySelector("iframe")) return;
  const cadre = document.createElement("iframe");
  cadre.src = infosSite.carte;
  cadre.title = "Carte du monde SparnaCraft";
  cadre.loading = "lazy";
  $("carte-cadre").replaceChildren(cadre);
};

// ───── Voter ─────

const MESSAGES_RECOMPENSE = {
  donnee: "Ta récompense t'a été donnée en jeu.",
  en_attente: "Ta récompense t'attend : connecte-toi sur le serveur, puis clique sur « Récupérer mes récompenses en jeu ».",
  points: "",
  aucune: "Rien à récupérer pour le moment.",
};

function delaiLisible(ms) {
  const minutes = Math.ceil(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  return minutes % 60 ? `${h} h ${minutes % 60}` : `${h} h`;
}

function ligne(titre, sousTitre, actions) {
  const el = document.createElement("div");
  el.className = "ligne";
  const infos = document.createElement("div");
  const t = document.createElement("strong");
  t.textContent = titre;
  infos.append(t);
  if (sousTitre) {
    const s = document.createElement("span");
    s.className = "sous-ligne";
    s.textContent = sousTitre;
    infos.append(s);
  }
  const a = document.createElement("div");
  a.className = "actions-ligne";
  a.append(...actions);
  el.append(infos, a);
  return el;
}

function bouton(texte, classe, auClic) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "bouton petit " + (classe || "");
  b.textContent = texte;
  if (auClic) b.addEventListener("click", auClic);
  return b;
}

RENDUS.voter = async () => {
  const msg = $("vote-message");
  let d;
  try {
    d = await api("GET", "/api/votes");
  } catch (e) {
    return message(msg, e.message);
  }
  $("sites-vote").replaceChildren(
    ...d.sites.map((s) => {
      const actions = [];
      if (s.prochain > 0) {
        const attente = document.createElement("span");
        attente.className = "attente";
        attente.textContent = "Dans " + delaiLisible(s.prochain);
        actions.push(attente);
      } else {
        const voter = document.createElement("a");
        voter.className = "bouton petit";
        voter.href = s.url;
        voter.target = "_blank";
        voter.rel = "noopener";
        voter.textContent = "Voter";
        actions.push(voter);
        if (moi) {
          const valider = bouton("J'ai voté", "secondaire", async () => {
            valider.disabled = true;
            try {
              const r = await api("POST", "/api/votes/valider", { site: s.id });
              message(msg, `Merci ! +${r.gagnes} point${r.gagnes > 1 ? "s" : ""}. ${MESSAGES_RECOMPENSE[r.recompense] || ""}`, true);
              RENDUS.voter();
            } catch (e) {
              valider.disabled = false;
              message(msg, e.message);
            }
          });
          actions.push(valider);
        }
      }
      return ligne(s.nom, `+${s.points} point${s.points > 1 ? "s" : ""} · toutes les ${s.delaiHeures} h`, actions);
    })
  );
  if (!d.sites.length) $("sites-vote").textContent = "Aucun site de vote pour le moment.";
  if (d.moi) {
    $("mes-points").textContent = d.moi.points;
    $("mes-votes").textContent = `${d.moi.mois} vote${d.moi.mois > 1 ? "s" : ""} ce mois-ci · ${d.moi.total} au total`;
    $("recuperer-votes").hidden = !d.moi.enAttente;
  }
  const classement = $("classement");
  classement.replaceChildren(
    ...d.classement.map((c) => {
      const li = document.createElement("li");
      li.textContent = `${c.name} — ${c.votes} vote${c.votes > 1 ? "s" : ""}`;
      return li;
    })
  );
  if (!d.classement.length) classement.innerHTML = '<li class="vide">Sois le premier à voter ce mois-ci !</li>';
  afficherPaliers(d);
};

/** Les paliers du mois : la barre de progression, chaque palier et sa récompense. */
function afficherPaliers(d) {
  const faits = d.moi ? d.moi.mois : 0;
  const max = Math.max(1, ...d.paliers.map((p) => p.votes));
  $("progression-paliers").style.width = Math.min(100, (faits / max) * 100) + "%";
  const jours = Math.max(0, Math.ceil((d.finDuMois - Date.now()) / 86400000));
  $("fin-paliers").textContent = `${faits} vote${faits > 1 ? "s" : ""} ce mois · remise à zéro dans ${jours} jour${jours > 1 ? "s" : ""}`;
  $("paliers").replaceChildren(
    ...d.paliers.map((p) => {
      const carte = el("div", `palier${p.atteint ? " atteint" : ""}${p.recupere ? " recupere" : ""}${p.cosmetique ? " rarete-" + p.cosmetique.rarete : ""}`);
      carte.append(el("span", "palier-votes", `${p.votes} votes`), el("strong", "", p.nom));
      if (p.tours) carte.append(el("span", "palier-cle", `🗝️ ${p.tours} tour${p.tours > 1 ? "s" : ""} de loterie`));
      if (p.cosmetique) {
        const t = el("canvas", "palier-vignette");
        t.width = 64;
        t.height = 72;
        dessinerVignette(t, p.cosmetique);
        carte.append(t);
      }
      carte.append(el("span", "palier-recompense", p.recompense || `${p.points} points`));
      if (!d.moi) carte.append(el("span", "palier-etat", "Connecte-toi"));
      else if (p.recupere) carte.append(el("span", "palier-etat", "✓ Récupéré"));
      else if (!p.atteint) carte.append(el("span", "palier-etat", `Encore ${p.votes - faits}`));
      else {
        carte.append(
          bouton("Récupérer", "", async (ev) => {
            ev.target.disabled = true;
            try {
              const r = await api("POST", "/api/votes/palier", { index: p.index });
              message($("paliers-message"), `${p.nom} récupéré : +${r.gagnes} points${r.cosmetique ? `, et ${r.cosmetique.nom} est à toi (Cosmétiques)` : ""}. ${MESSAGES_RECOMPENSE[r.recompense] || ""}`, true);
              RENDUS.voter();
            } catch (e) {
              ev.target.disabled = false;
              message($("paliers-message"), e.message);
            }
          })
        );
      }
      return carte;
    })
  );
}

$("recuperer-votes").addEventListener("click", async () => {
  try {
    const r = await api("POST", "/api/votes/recuperer");
    message($("vote-message"), MESSAGES_RECOMPENSE[r.recompense] || "", r.recompense === "donnee");
    RENDUS.voter();
  } catch (e) {
    message($("vote-message"), e.message);
  }
});

{
  const zone = $("message-partage");
  zone.value = zone.value.replace("{adresse}", location.origin);
  $("copier-partage").addEventListener("click", async () => {
    await navigator.clipboard.writeText(zone.value).catch(() => zone.select());
    $("copier-partage").textContent = "Copié !";
    setTimeout(() => ($("copier-partage").textContent = "Copier le message"), 2000);
  });
}

// ───── Boutique ─────

// ───── Boutique : la loterie ─────

let loterie = null;
const LARGEUR_CASE = 104; // largeur d'une case de la roulette + l'écart (style.css)

/** Une case de la roulette : un cosmétique, ou des points. */
function caseRoulette(lot) {
  const e = el("div", `case-roulette rarete-${lot.rarete || "points"}`);
  if (lot.bonus) {
    // un gain bonus : des tours, l'ouverture express, un emplacement de coffre
    e.classList.add("case-bonus");
    e.append(el("span", "piece piece-bonus", lot.bonus.icone), el("span", "nom", lot.bonus.texte));
  } else if (lot.coffre) {
    // un coffre de cette rareté (progression.js le dessine)
    const piece = el("span", "piece piece-coffre");
    piece.append(window.coffreSvg ? window.coffreSvg(lot.rarete) : el("span", "", "🎁"));
    e.append(piece, el("span", "nom", `Coffre ${RARETES[lot.rarete].toLowerCase()}`));
  } else if (lot.points) {
    const piece = el("span", "piece");
    piece.append(jetonSvg("grand"));
    e.append(piece, el("span", "nom", `+${lot.points} jetons`));
  } else {
    const t = el("canvas");
    t.width = 64;
    t.height = 72;
    dessinerVignette(t, lot);
    e.append(t, el("span", "nom", lot.nom));
  }
  return e;
}

/** Un lot au hasard, avec les vraies chances : pour remplir la roulette autour du gain. */
function lotAuHasard() {
  let x = Math.random() * 100;
  for (const b of loterie.bonus || []) {
    if (x < b.chance) return { bonus: b, rarete: "bonus" };
    x -= b.chance;
  }
  x = Math.random() * 100;
  for (const [r, p] of Object.entries(loterie.chances)) {
    // une rareté tirée donne un coffre de cette rareté
    if (x < p) return { coffre: true, rarete: r };
    x -= p;
  }
  return { points: 5, rarete: null };
}

async function afficherLoterie() {
  try {
    loterie = await api("GET", "/api/loterie");
  } catch {
    $("bloc-loterie").hidden = true;
    return;
  }
  const d = loterie;
  const reste = Math.max(0, 100 - Object.values(d.chances).reduce((a, b) => a + b, 0));
  $("loterie-chances").replaceChildren(
    ...Object.entries(d.chances).map(([r, p]) => el("span", `puce-rarete rarete-${r}`, `${RARETES[r]} · ${String(p).replace(".", ",")} %`)),
    el("span", "puce-rarete", `Points · ${String(Math.round(reste * 10) / 10).replace(".", ",")} %`)
  );
  // les gains bonus, tirés à part : des avantages, pas des cosmétiques
  for (const b of d.bonus || []) {
    const p = el("span", "puce-rarete bonus", `${b.icone} ${b.texte} · ${String(b.chance).replace(".", ",")} %`);
    p.title = "Tiré à part, juste après le gros lot.";
    $("loterie-chances").append(p);
  }
  // le gros lot : la cape sur mesure, tirée à part
  if (d.jackpot) {
    const j = el("span", "puce-rarete gros-lot", `Gros lot · ${d.jackpot.nom} · ${String(d.jackpot.chance).replace(".", ",")} %`);
    j.title = "Tiré à part, avant tout le reste : la cape que tu dessines toi-même sur le site.";
    if (d.jackpot.possede) j.textContent += " · gagnée ✓";
    $("loterie-chances").append(j);
  }
  const etat = $("loterie-etat");
  const bouton = $("lancer-loterie");
  if (!d.connecte) {
    etat.textContent = "Connecte-toi pour jouer";
    bouton.textContent = "Se connecter pour jouer";
    bouton.disabled = false;
    bouton.onclick = () => (location.hash = "#connexion");
  } else {
    const prochain = delaiLisible(Math.max(0, d.prochainGratuit - Date.now()));
    etat.replaceChildren(
      el("strong", d.gratuit ? "dispo" : "", d.gratuit ? "🎁 Tour gratuit disponible !" : `Prochain tour gratuit dans ${prochain}`),
      el("span", "", `🗝️ ${d.tours} tour${d.tours > 1 ? "s" : ""} de clé`)
    );
    bouton.disabled = !d.gratuit && !d.tours;
    bouton.textContent = d.gratuit ? "Lancer — gratuit" : d.tours ? `Lancer — 1 tour de clé (${d.tours})` : "Reviens demain";
    bouton.onclick = lancerLoterie;
  }
  // la roulette au repos : des lots au hasard
  const piste = $("roulette-piste");
  if (!piste.children.length) {
    piste.style.transition = "none";
    piste.style.transform = "translateX(0)";
    piste.replaceChildren(...Array.from({ length: 14 }, () => caseRoulette(lotAuHasard())));
  }
}

async function lancerLoterie() {
  const bouton = $("lancer-loterie");
  const msg = $("loterie-message");
  bouton.disabled = true;
  message(msg, "");
  let r;
  try {
    r = await api("POST", "/api/loterie/tirer");
  } catch (e) {
    bouton.disabled = false;
    return message(msg, e.message);
  }
  const gain = r.bonus ? { bonus: r.bonus, rarete: "bonus" } : r.coffre ? { coffre: true, rarete: r.rarete } : r.cosmetique ? { ...r.cosmetique } : { points: r.points, rarete: r.rarete };
  // 50 cases, le gain à la 44e ; la piste file puis ralentit jusqu'à lui
  const N = 50;
  const ICI = 44;
  const lots = Array.from({ length: N }, (_, i) => (i === ICI ? gain : lotAuHasard()));
  const piste = $("roulette-piste");
  piste.style.transition = "none";
  piste.style.transform = "translateX(0)";
  piste.replaceChildren(...lots.map(caseRoulette));
  piste.getBoundingClientRect(); // repart bien de zéro
  const largeur = piste.parentElement.clientWidth;
  const decalage = ICI * LARGEUR_CASE + LARGEUR_CASE / 2 - largeur / 2 + (Math.random() - 0.5) * 60;
  const duree = calme() ? 1.2 : 6;
  piste.style.transition = `transform ${duree}s cubic-bezier(0.1, 0.75, 0.12, 1)`;
  piste.style.transform = `translateX(${-decalage}px)`;
  await new Promise((ok) => setTimeout(ok, duree * 1000 + 150));
  const gagnee = piste.children[ICI];
  gagnee.classList.add("gagnee");
  if (r.jackpot) {
    gagnee.classList.add("gros-lot");
    message(msg, `GROS LOT ! ${r.cosmetique.nom} est à toi : va la dessiner pixel par pixel dans Cosmétiques. Personne n'aura la même.`, true);
  } else if (r.bonus) {
    message(msg, `Bonus ! ${r.bonus.recu} : ${r.bonus.type === "express" ? "tes coffres s'ouvrent deux fois plus vite pendant ce temps." : r.bonus.type === "emplacement" ? "un coffre de plus peut t'attendre, pour toujours." : "relance la roulette quand tu veux."}`, true);
    if (window.afficherCoffres) window.afficherCoffres();
  } else if (r.coffre) {
    message(msg, `Coffre ${RARETES[r.rarete].toLowerCase()} ! Il t'attend juste en dessous : déverrouille-le (${delaiLisible(r.coffre.minutes * 60000)}) pour découvrir le cosmétique qu'il contient.`, true);
    if (window.afficherCoffres) window.afficherCoffres(r.coffre.id);
  } else if (r.cosmetique) {
    message(msg, `${RARETES[r.rarete]} ! ${r.cosmetique.nom} est à toi : va le porter dans Cosmétiques (tes emplacements de coffres étaient pleins).`, true);
  } else if (r.deja) {
    message(msg, `${RARETES[r.rarete]}, mais tu as déjà tous ceux-là : +${r.points} points à la place.`, true);
  } else {
    message(msg, `+${r.points} points de vote. Retente ta chance demain !`, true);
  }
  donneesCosmetiques = null; // le catalogue a changé (cosmétique gagné)
  await afficherLoterie();
}

let typeBoutique = "cape";
document.querySelectorAll("#types-boutique button").forEach((b) =>
  b.addEventListener("click", () => {
    typeBoutique = b.dataset.type;
    document.querySelectorAll("#types-boutique button").forEach((x) => x.classList.toggle("actif", x === b));
    RENDUS.boutique();
  })
);

RENDUS.boutique = async (params) => {
  if (params && RENDUS.soutenir) RENDUS.soutenir(params); // venu d'un lien ou d'un retour de paiement
  legendeRaretes($("legende-raretes"));
  afficherLoterie();
  try {
    const liste = await catalogue(true);
    $("vitrine-capes").replaceChildren(
      ...liste
        .filter((c) => c.type === typeBoutique && c.acces !== "equipe")
        .map((c) => {
          const e = caseCosmetique(c, { cliquable: true, verrou: !c.possede && !!moi });
          const prix = el("span", "prix", etiquetteAcces(c));
          e.append(prix);
          e.addEventListener("click", () => (location.hash = `#cosmetiques?id=${encodeURIComponent(c.id)}`));
          return e;
        })
    );
  } catch {
    /* serveur injoignable */
  }
  const msg = $("boutique-message");
  try {
    const d = await api("GET", "/api/votes");
    $("boutique-etat").textContent = d.boutiqueOuverte
      ? `Connecte-toi sur le serveur, puis échange tes points : l'objet t'est donné en jeu.${d.moi ? ` Tu as ${d.moi.points} point${d.moi.points > 1 ? "s" : ""}.` : ""}`
      : "La boutique des points ouvre avec le serveur. Tes points sont déjà gardés.";
    $("boutique-points").replaceChildren(
      ...d.boutique.map((b) => {
        const acheter = bouton(`${b.prix} pts`, "secondaire", async () => {
          try {
            await api("POST", "/api/votes/acheter", { id: b.id });
            message(msg, `${b.nom} : c'est dans ton inventaire !`, true);
            RENDUS.boutique();
          } catch (e) {
            message(msg, e.message);
          }
        });
        acheter.disabled = !d.boutiqueOuverte || !d.moi || d.moi.points < b.prix;
        return ligne(b.nom, "", [acheter]);
      })
    );
  } catch (e) {
    message(msg, e.message);
  }
};

// ───── Distributeur (ATM) : crédits du site, retirés en jeu ─────

let atm = null;
let atmSaisie = "";
const nombre = (n) => Number(n).toLocaleString("fr-FR");
const MOUVEMENTS = { bonus: "Bonus du jour", echange: "Échange de points", retrait: "Retrait en jeu", "market-boutique": "Achat à l'admin shop", "market-achat": "Achat au market", "market-vente": "Vente au market", "enchere-mise": "Mise aux enchères", "enchere-rendue": "Mise rendue", "enchere-vente": "Enchère vendue" };

function majSaisieAtm() {
  const m = atm ? atm.monnaie : "crédits";
  $("atm-saisie").textContent = atmSaisie ? `Retrait : ${nombre(atmSaisie)} ${m}` : "Choisis un montant";
}

function toucheAtm(t) {
  if (t === "C") atmSaisie = "";
  else if (t === "⌫") atmSaisie = atmSaisie.slice(0, -1);
  else if (atmSaisie.length < 6) atmSaisie = (atmSaisie + t).replace(/^0+/, "");
  majSaisieAtm();
}

async function retirerAtm() {
  const msg = $("atm-message");
  const montant = Number(atmSaisie);
  if (!montant) return message(msg, "Tape d'abord un montant.");
  try {
    const r = await api("POST", "/api/distributeur/retirer", { montant });
    atmSaisie = "";
    message(
      msg,
      r.recompense === "donnee"
        ? `💸 ${nombre(montant)} ${atm.monnaie} versés sur ton compte en jeu !`
        : `💸 ${nombre(montant)} ${atm.monnaie} débités : tu les recevras à ta prochaine connexion au serveur.`,
      true
    );
    const fente = document.querySelector(".atm-fente");
    fente.classList.remove("sort");
    void fente.offsetWidth;
    fente.classList.add("sort");
  } catch (e) {
    message(msg, e.message);
  }
  RENDUS.distributeur(new URLSearchParams(), true);
}

RENDUS.distributeur = async (_params, garderMessage) => {
  const msg = $("atm-message");
  if (!garderMessage) message(msg, "");
  try {
    atm = await api("GET", "/api/distributeur");
  } catch (e) {
    return message(msg, e.message);
  }
  const d = atm;
  $("atm-monnaie").textContent = d.monnaie;
  $("atm-solde").textContent = nombre(d.credits);
  $("atm-voyant").classList.toggle("on", d.relie);
  $("atm-bonjour").textContent = d.connecte ? `Bonjour ${moi ? moi.name : ""} 👋` : "Insère ta carte… euh, connecte-toi";
  $("atm-points").textContent = d.connecte ? `${nombre(d.points)} point${d.points > 1 ? "s" : ""} de vote` : "";
  $("atm-taux").textContent = `1 point de vote = ${d.creditsParPoint} ${d.monnaie}.`;
  $("atm-note").textContent = d.relie
    ? `Retraits de ${nombre(d.retraitMin)} à ${nombre(d.retraitMax)} ${d.monnaie}. Connecte-toi au serveur pour les recevoir tout de suite, sinon ils t'attendent.`
    : `Le distributeur n'est pas encore relié au serveur de jeu : tu peux déjà amasser des ${d.monnaie}, les retraits ouvriront bientôt.`;
  // montants rapides et clavier
  const montants = [100, 500, 1000, 5000].filter((m) => m <= d.retraitMax);
  $("atm-montants").replaceChildren(
    ...montants.map((m) => {
      const b = el("button", "atm-touche montant", nombre(m));
      b.type = "button";
      b.onclick = () => ((atmSaisie = String(m)), majSaisieAtm());
      return b;
    }),
    (() => {
      const b = el("button", "atm-touche montant", "Tout");
      b.type = "button";
      b.onclick = () => ((atmSaisie = String(Math.min(d.credits, d.retraitMax) || "")), majSaisieAtm());
      return b;
    })()
  );
  $("atm-clavier").replaceChildren(
    ...["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"].map((t) => {
      const b = el("button", "atm-touche" + (t === "C" ? " annuler" : ""), t);
      b.type = "button";
      b.onclick = () => toucheAtm(t);
      return b;
    }),
    (() => {
      const b = el("button", "atm-touche valider", d.connecte ? "Retirer" : "Se connecter");
      b.type = "button";
      b.onclick = d.connecte ? retirerAtm : () => (location.hash = "#connexion");
      return b;
    })()
  );
  majSaisieAtm();
  // bonus du jour
  const bonus = $("atm-bonus");
  $("atm-bonus-texte").textContent = d.bonusDispo
    ? `${nombre(d.bonusJour)} ${d.monnaie} t'attendent aujourd'hui.`
    : d.connecte
      ? `Déjà pris aujourd'hui. Prochain bonus dans ${delaiLisible(Math.max(0, d.prochainBonus - Date.now()))}.`
      : `${nombre(d.bonusJour)} ${d.monnaie} offerts chaque jour aux joueurs connectés.`;
  bonus.disabled = d.connecte && !d.bonusDispo;
  bonus.textContent = d.connecte ? "Prendre mon bonus" : "Se connecter";
  bonus.onclick = d.connecte
    ? async () => {
        try {
          const r = await api("POST", "/api/distributeur/bonus");
          message(msg, `🎁 +${nombre(r.gagnes)} ${d.monnaie} !`, true);
        } catch (e) {
          message(msg, e.message);
        }
        RENDUS.distributeur(null, true);
      }
    : () => (location.hash = "#connexion");
  // échange de points
  const champ = $("atm-points-echange");
  champ.max = Math.max(1, d.points);
  $("atm-convertir").disabled = !d.connecte || d.points < 1;
  $("atm-convertir").onclick = async () => {
    try {
      const r = await api("POST", "/api/distributeur/convertir", { points: Number(champ.value) });
      message(msg, `🔁 +${nombre(r.gagnes)} ${d.monnaie} contre ${nombre(champ.value)} point(s).`, true);
    } catch (e) {
      message(msg, e.message);
    }
    RENDUS.distributeur(null, true);
  };
  // historique
  $("atm-historique").replaceChildren(
    ...(d.historique.length
      ? d.historique.map((h) => {
          const li = el("li", h.montant < 0 ? "moins" : "plus");
          li.append(el("span", "", MOUVEMENTS[h.type] || h.type), el("small", "", dateCourte(h.quand)), el("strong", "", `${h.montant > 0 ? "+" : ""}${nombre(h.montant)}`));
          return li;
        })
      : [el("li", "vide", d.connecte ? "Aucun mouvement pour l'instant." : "Connecte-toi pour voir ton relevé.")])
  );
};

// ───────────────────────── Troc ─────────────────────────
// Deux joueurs s'échangent des cosmétiques, avec des jetons (les points de vote) pour équilibrer.
// Chaque cosmétique reçu coûte une taxe en jetons, selon sa rareté (payée par celui qui le reçoit).

const SVG = "http://www.w3.org/2000/svg";
/** Le jeton dessiné (symbole #i-jeton de la page). */
function jetonSvg(classe = "") {
  const s = document.createElementNS(SVG, "svg");
  s.setAttribute("class", ("jeton " + classe).trim());
  s.setAttribute("aria-hidden", "true");
  const u = document.createElementNS(SVG, "use");
  u.setAttribute("href", "#i-jeton");
  s.append(u);
  return s;
}
/** « [jeton] 12 » */
function montantJetons(n, classe = "") {
  const e = el("span", ("montant-jetons " + classe).trim());
  e.append(jetonSvg(), el("b", "", nombre(n)));
  return e;
}

const etatTroc = { liste: "recues", donne: new Set(), demande: new Set(), autre: null, d: null };
const ETATS_TROC = { attente: "En attente", accepte: "Échangé", refuse: "Refusé", annule: "Annulé", expire: "Expiré" };
const taxeDes = (ids, objets) => [...ids].reduce((s, id) => s + (objets.find((o) => o.id === id)?.taxe || 0), 0);
const champJetons = (id) => Math.max(0, Math.floor(Number($(id).value) || 0));

/** Les cosmétiques d'un côté de l'échange : un clic les met dans l'offre (ou les retire). */
function grilleTroc(zone, objets, choix, dejaChezLautre, vide) {
  if (!objets.length) return zone.replaceChildren(el("p", "sous vide", vide));
  zone.replaceChildren(
    ...objets.map((c) => {
      const bloque = dejaChezLautre.has(c.id);
      const b = caseCosmetique(c, { cliquable: !bloque, choisi: choix.has(c.id), badge: bloque ? "Déjà chez l'autre" : "", styles: false });
      if (bloque) {
        b.classList.add("verrou");
        b.title = "L'autre joueur a déjà ce cosmétique.";
      } else {
        const taxe = el("span", "taxe-case");
        taxe.append(jetonSvg(), el("b", "", String(c.taxe)));
        taxe.title = `Taxe : ${c.taxe} jeton${c.taxe > 1 ? "s" : ""}`;
        b.append(taxe);
        b.onclick = () => {
          if (choix.has(c.id)) choix.delete(c.id);
          else if (choix.size < etatTroc.d.maxObjets) choix.add(c.id);
          else message($("troc-message"), `${etatTroc.d.maxObjets} cosmétiques au plus de chaque côté.`);
          b.classList.toggle("choisi", choix.has(c.id));
          bilanTroc();
        };
      }
      return b;
    })
  );
}

/** Ce que chacun paie et reçoit, recalculé à chaque changement. */
function bilanTroc() {
  const d = etatTroc.d;
  const a = etatTroc.autre;
  if (!d || !a) return;
  const donnes = champJetons("troc-jetons-donnes");
  const demandes = champJetons("troc-jetons-demandes");
  const maTaxe = taxeDes(etatTroc.demande, a.inventaire);
  const saTaxe = taxeDes(etatTroc.donne, d.inventaire);
  const apres = d.jetons - donnes - maTaxe + demandes;
  const ligne = (titre, taxe, donne, recoit) => {
    const l = el("div", "bilan-ligne");
    const detail = el("span", "bilan-detail");
    detail.append(`Taxe `, montantJetons(taxe), donne ? " · donne " : "", donne ? montantJetons(donne) : "", recoit ? " · reçoit " : "", recoit ? montantJetons(recoit) : "");
    l.append(el("strong", "", titre), detail);
    return l;
  };
  const solde = el("div", "bilan-ligne total" + (apres < 0 ? " manque" : ""));
  solde.append(el("strong", "", "Ton solde après l'échange"), montantJetons(apres));
  $("troc-bilan").replaceChildren(ligne("Toi", maTaxe, donnes, demandes), ligne(a.pseudo, saTaxe, demandes, donnes), solde);
  $("troc-proposer").disabled = (!etatTroc.donne.size && !etatTroc.demande.size) || apres < 0;
}

async function choisirJoueurTroc(pseudo) {
  const msg = $("troc-message");
  message(msg, "");
  try {
    etatTroc.autre = await api("GET", "/api/troc/joueur?pseudo=" + encodeURIComponent(pseudo.trim()));
  } catch (e) {
    $("troc-table").hidden = true;
    return message(msg, e.message);
  }
  const a = etatTroc.autre;
  const d = etatTroc.d;
  etatTroc.donne.clear();
  etatTroc.demande.clear();
  $("troc-jetons-donnes").value = 0;
  $("troc-jetons-demandes").value = 0;
  $("troc-nom-autre").textContent = a.pseudo;
  const lesSiens = new Set(a.sesIds);
  const lesMiens = new Set(d.inventaire.map((c) => c.id));
  grilleTroc($("troc-mes-objets"), d.inventaire, etatTroc.donne, lesSiens, "Tu n'as pas encore de cosmétique à échanger : les gratuits ne s'échangent pas.");
  grilleTroc($("troc-ses-objets"), a.inventaire, etatTroc.demande, lesMiens, `${a.pseudo} n'a pas de cosmétique à échanger.`);
  // pour l'autre côté, « déjà à lui » veut dire « déjà à toi »
  $("troc-ses-objets").querySelectorAll(".badge").forEach((b) => b.textContent === "Déjà chez l'autre" && (b.textContent = "Déjà à toi"));
  $("troc-table").hidden = false;
  bilanTroc();
}

/** Une offre : qui, quoi contre quoi, la taxe, et les boutons. */
function carteOffre(t) {
  const carte = el("article", `offre etat-${t.etat}`);
  const haut = el("div", "offre-haut");
  haut.append(el("strong", "", t.envoye ? `À ${t.a}` : `De ${t.de}`), el("span", `offre-etat etat-${t.etat}`, ETATS_TROC[t.etat] || t.etat), el("small", "", dateCourte(t.fini || t.cree)));
  carte.append(haut);
  if (t.message) carte.append(el("p", "offre-mot", `« ${t.message} »`));
  // du point de vue de l'autre ou du mien : « tu donnes » / « tu reçois »
  const jeDonne = t.envoye ? t.donne : t.demande;
  const jeRecois = t.envoye ? t.demande : t.donne;
  const jetonsDonnes = t.envoye ? t.jetonsDonnes : t.jetonsDemandes;
  const jetonsRecus = t.envoye ? t.jetonsDemandes : t.jetonsDonnes;
  const maTaxe = t.envoye ? t.taxeDe : t.taxeA;
  const colonne = (titre, objets, jetons) => {
    const c = el("div", "offre-cote");
    c.append(el("h4", "", titre));
    const g = el("div", "offre-objets");
    g.append(...objets.map((o) => caseCosmetique(o, { badge: "", styles: false })));
    if (jetons) g.append(montantJetons(jetons, "gros"));
    if (!objets.length && !jetons) g.append(el("span", "sous", "Rien"));
    c.append(g);
    return c;
  };
  const corps = el("div", "offre-corps");
  const fleche = document.createElementNS(SVG, "svg");
  fleche.setAttribute("class", "offre-fleche");
  const u = document.createElementNS(SVG, "use");
  u.setAttribute("href", "#i-troc");
  fleche.append(u);
  corps.append(colonne("Tu donnes", jeDonne, jetonsDonnes), fleche, colonne("Tu reçois", jeRecois, jetonsRecus));
  carte.append(corps);
  const bas = el("div", "offre-bas");
  const taxe = el("span", "sous");
  taxe.append("Ta taxe : ", montantJetons(maTaxe));
  bas.append(taxe);
  const action = (texte, classe, chemin, ok) => {
    const b = el("button", "bouton petit " + classe, texte);
    b.type = "button";
    b.onclick = async () => {
      b.disabled = true;
      try {
        await api("POST", chemin, { id: t.id });
        message($("troc-message"), ok, true);
      } catch (e) {
        message($("troc-message"), e.message);
      }
      await chargerMoi();
      afficherMenuCompte();
      RENDUS.troc(new URLSearchParams(), true);
    };
    return b;
  };
  if (t.etat === "attente" && !t.envoye) {
    bas.append(action("Refuser", "secondaire", "/api/troc/refuser", "Offre refusée."), action("Accepter l'échange", "", "/api/troc/accepter", "Échange fait ! Tes nouveaux cosmétiques t'attendent dans Cosmétiques."));
  } else if (t.etat === "attente") {
    bas.append(action("Annuler", "secondaire", "/api/troc/annuler", "Offre annulée."));
  }
  carte.append(bas);
  return carte;
}

function afficherOffres() {
  const d = etatTroc.d;
  const filtres = {
    recues: (t) => !t.envoye && t.etat === "attente",
    envoyees: (t) => t.envoye && t.etat === "attente",
    historique: (t) => t.etat !== "attente",
  };
  const liste = d.offres.filter(filtres[etatTroc.liste]);
  const vides = { recues: "Aucune offre reçue pour l'instant.", envoyees: "Tu n'as aucune offre en attente.", historique: "Aucun échange terminé." };
  $("troc-offres").replaceChildren(...(liste.length ? liste.map(carteOffre) : [el("p", "sous vide", vides[etatTroc.liste])]));
  const nRecues = d.offres.filter(filtres.recues).length;
  $("troc-onglets").querySelector('[data-liste="recues"]').textContent = nRecues ? `Reçues (${nRecues})` : "Reçues";
}

/** Met à jour les jetons et la pastille du menu du compte. */
function afficherMenuCompte() {
  // admin ou staff : le lien du panneau d'administration (qui demande encore son code)
  if ($("menu-panneau")) $("menu-panneau").hidden = !(moi && moi.role);
  if ($("pastille-support")) {
    $("pastille-support").hidden = !(moi && moi.role && moi.support);
    $("pastille-support").textContent = moi && moi.support ? String(moi.support) : "";
  }
  $("menu-jetons").textContent = moi ? nombre(moi.jetons || 0) : "0";
  $("pastille-troc").hidden = !(moi && moi.trocs);
  $("pastille-troc").textContent = moi && moi.trocs ? String(moi.trocs) : "";
  // un coffre prêt à ouvrir : une pastille sur Mes coffres
  $("pastille-succes").hidden = true;
  $("pastille-coffres").hidden = !(moi && moi.coffresPrets);
  $("pastille-coffres").textContent = moi && moi.coffresPrets ? String(moi.coffresPrets) : "";
  // la chasse aux secrets : combien sont trouvés
  const pc = $("pastille-chasse");
  if (pc) {
    const s = moi && moi.secrets;
    pc.hidden = !s;
    pc.textContent = s ? `${s.trouves}/${s.total}` : "";
    pc.classList.toggle("finie", !!s && s.trouves === s.total);
  }
  // le titre porté (un succès), en tête du menu ; sans titre : une invitation à en choisir un
  const t = $("menu-titre");
  if (t) {
    const b = moi && moi.titre && window.badgeTitre ? badgeTitre(moi.titre) : null;
    t.replaceChildren(b || el("span", "titre-aucun", "✦ Choisir un titre"));
  }
}

RENDUS.troc = async (params, garderMessage) => {
  const msg = $("troc-message");
  if (!garderMessage) message(msg, "");
  try {
    etatTroc.d = await api("GET", "/api/troc");
  } catch (e) {
    return message(msg, e.message);
  }
  const d = etatTroc.d;
  $("troc-jetons").textContent = nombre(d.jetons);
  $("troc-taxes").replaceChildren(
    ...ORDRE_RARETE.map((r) => {
      const li = el("li", `rarete-${r}`);
      li.append(el("span", `puce-rarete rarete-${r}`, RARETES[r]), montantJetons(d.taxe[r]));
      return li;
    })
  );
  // les amis en suggestion
  api("GET", "/api/amis")
    .then((a) => $("troc-amis").replaceChildren(...a.amis.map((x) => Object.assign(el("option"), { value: x.name }))))
    .catch(() => {});
  afficherOffres();
  const avec = params && params.get("avec");
  if (avec) $("troc-pseudo").value = avec;
  if (etatTroc.autre && !avec) choisirJoueurTroc(etatTroc.autre.pseudo);
  else if (avec) choisirJoueurTroc(avec);
};

$("troc-form-joueur").addEventListener("submit", (ev) => {
  ev.preventDefault();
  if ($("troc-pseudo").value.trim()) choisirJoueurTroc($("troc-pseudo").value);
});
$("troc-jetons-donnes").addEventListener("input", bilanTroc);
$("troc-jetons-demandes").addEventListener("input", bilanTroc);
$("troc-onglets").addEventListener("click", (ev) => {
  const b = ev.target.closest("button");
  if (!b) return;
  etatTroc.liste = b.dataset.liste;
  $("troc-onglets").querySelectorAll("button").forEach((x) => x.classList.toggle("actif", x === b));
  afficherOffres();
});
$("troc-proposer").addEventListener("click", async () => {
  const msg = $("troc-message");
  const a = etatTroc.autre;
  try {
    await api("POST", "/api/troc/proposer", {
      pseudo: a.pseudo,
      donne: [...etatTroc.donne],
      demande: [...etatTroc.demande],
      jetonsDonnes: champJetons("troc-jetons-donnes"),
      jetonsDemandes: champJetons("troc-jetons-demandes"),
      message: $("troc-mot").value,
    });
  } catch (e) {
    return message(msg, e.message);
  }
  $("troc-mot").value = "";
  message(msg, `Offre envoyée à ${a.pseudo} ! Elle l'attend dans son onglet Troc.`, true);
  etatTroc.liste = "envoyees";
  $("troc-onglets").querySelectorAll("button").forEach((x) => x.classList.toggle("actif", x.dataset.liste === "envoyees"));
  RENDUS.troc(new URLSearchParams(), true);
});

// ───── Connexion, inscription ─────

const ICONES = {
  google: '<svg viewBox="0 0 24 24"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"/></svg>',
  discord: '<svg viewBox="0 0 24 24"><path fill="#5865F2" d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18 18 0 0 0-5.6 0L8.6 3a19.5 19.5 0 0 0-4.9 1.5C.6 9.1-.3 13.7.1 18.2a19.7 19.7 0 0 0 6 3l1.3-2a12.8 12.8 0 0 1-2-1l.5-.4a14 14 0 0 0 12.2 0l.5.4c-.7.4-1.3.7-2 1l1.3 2a19.6 19.6 0 0 0 6-3c.5-5.2-.9-9.8-3.6-13.8zM8.5 15.4c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4zm7 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4z"/></svg>',
  microsoft: '<svg viewBox="0 0 24 24"><path fill="#F25022" d="M2 2h9.5v9.5H2z"/><path fill="#7FBA00" d="M12.5 2H22v9.5h-9.5z"/><path fill="#00A4EF" d="M2 12.5h9.5V22H2z"/><path fill="#FFB900" d="M12.5 12.5H22V22h-9.5z"/></svg>',
};
const NOMS_FOURNISSEURS = { google: "Google", discord: "Discord", microsoft: "Microsoft" };
let fournisseursActifs = null;

async function afficherFournisseurs(page) {
  if (!fournisseursActifs) {
    try {
      fournisseursActifs = (await api("GET", "/api/oauth")).fournisseurs.map((f) => f.id);
    } catch {
      fournisseursActifs = [];
    }
  }
  const zone = document.querySelector(`#page-${page} [data-fournisseurs]`);
  zone.replaceChildren(
    ...Object.keys(NOMS_FOURNISSEURS).map((f) => {
      const actif = fournisseursActifs.includes(f);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "fournisseur" + (actif ? "" : " bientot");
      b.innerHTML = ICONES[f];
      b.append(`Continuer avec ${NOMS_FOURNISSEURS[f]}`);
      b.addEventListener("click", () => {
        if (actif) location.href = `/oauth/${f}/debut`;
        else message(document.querySelector(`#page-${page} .message`), `La connexion avec ${NOMS_FOURNISSEURS[f]} arrive bientôt.`);
      });
      return b;
    })
  );
}

RENDUS.connexion = (params) => {
  afficherFournisseurs("connexion");
  message($("form-connexion"), params.get("erreur") || "");
};
RENDUS.inscription = () => afficherFournisseurs("inscription");
RENDUS.launcher = (params) => {
  if (params.get("erreur")) {
    $("launcher-titre").textContent = "Connexion impossible";
    $("launcher-texte").textContent = params.get("erreur") + " Retourne dans le launcher pour réessayer.";
    return;
  }
  const pseudo = params.get("pseudo") || "";
  $("launcher-titre").textContent = params.get("nouveau") ? `Bienvenue, ${pseudo} !` : `Content de te revoir, ${pseudo} !`;
  $("launcher-texte").textContent = params.get("nouveau")
    ? "Ton compte est créé. Retourne dans le launcher : tu es déjà connecté, il ne reste qu'à jouer. Un ami t'a fait venir ? Le launcher te demande son pseudo : vous gagnerez tous les deux un coffre."
    : "Tu es connecté. Tu peux fermer cette page et retourner dans le launcher.";
};

// ───── Admin : la clé reste le temps de l'onglet (sessionStorage), jamais dans l'adresse ─────

const CLE_ADMIN_SESSION = "sparnacraft.admin";
const dateCourte = (t) => (t ? new Date(t).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—");
let comptesAdmin = [];

async function apiAdmin(chemin, corps) {
  const r = await fetch(chemin, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Cle-Admin": sessionStorage.getItem(CLE_ADMIN_SESSION) || "" },
    body: JSON.stringify(corps || {}),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.errorMessage || "Le serveur ne répond pas comme prévu.");
  return d;
}

function lignesAdmin() {
  const q = $("admin-recherche").value.trim().toLowerCase();
  const liste = comptesAdmin.filter((c) => !q || c.pseudo.toLowerCase().includes(q) || (c.email || "").toLowerCase().includes(q));
  $("admin-lignes").replaceChildren(
    ...liste.map((c) => {
      const tr = document.createElement("tr");
      const cellule = (t) => {
        const td = document.createElement("td");
        td.textContent = t;
        return td;
      };
      const via = [c.motDePasse ? "mot de passe" : null, ...c.liens.map((l) => NOMS_FOURNISSEURS[l] || l)].filter(Boolean).join(", ");
      const action = document.createElement("td");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bouton petit";
      b.textContent = "Nouveau mot de passe";
      b.addEventListener("click", async () => {
        if (!confirm(`Donner un nouveau mot de passe à ${c.pseudo} ? L'ancien ne marchera plus et ses sessions seront fermées.`)) return;
        try {
          const r = await apiAdmin("/api/admin/motdepasse", { pseudo: c.pseudo });
          c.motDePasse = true;
          lignesAdmin();
          message($("admin-message"), `Nouveau mot de passe de ${r.pseudo} : ${r.motDePasse} (note-le, il ne sera plus affiché).`, true);
        } catch (e) {
          message($("admin-message"), e.message);
        }
      });
      action.append(b);
      tr.append(cellule(c.pseudo), cellule(c.email || "—"), cellule(via || "—"), cellule(dateCourte(c.cree)), cellule(dateCourte(c.derniere)), action);
      return tr;
    })
  );
}

async function ouvrirAdmin() {
  try {
    comptesAdmin = (await apiAdmin("/api/admin/comptes")).comptes;
    $("form-admin-cle").hidden = true;
    $("admin-contenu").hidden = false;
    message($("admin-message"), "");
    lignesAdmin();
  } catch (e) {
    sessionStorage.removeItem(CLE_ADMIN_SESSION);
    $("form-admin-cle").hidden = false;
    $("admin-contenu").hidden = true;
    message($("admin-message"), e.message);
  }
}

RENDUS.admin = () => {
  if (sessionStorage.getItem(CLE_ADMIN_SESSION)) ouvrirAdmin();
  else {
    $("form-admin-cle").hidden = false;
    $("admin-contenu").hidden = true;
  }
};
$("form-admin-cle").addEventListener("submit", (ev) => {
  ev.preventDefault();
  sessionStorage.setItem(CLE_ADMIN_SESSION, ev.target.cle.value);
  ev.target.reset();
  ouvrirAdmin();
});
$("admin-recherche").addEventListener("input", lignesAdmin);
$("admin-fermer").addEventListener("click", () => {
  sessionStorage.removeItem(CLE_ADMIN_SESSION);
  comptesAdmin = [];
  $("admin-lignes").replaceChildren();
  message($("admin-message"), "");
  RENDUS.admin();
});

$("form-connexion").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  occupe(f, true);
  message(f, "");
  try {
    await connecter(f.pseudo.value.trim(), f.mdp.value);
    f.reset();
    location.hash = "#profil";
  } catch (e) {
    message(f, e.message);
  } finally {
    occupe(f, false);
  }
});

$("form-inscription").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  if (f.mdp.value !== f.mdp2.value) return message(f, "Les deux mots de passe ne sont pas identiques.");
  occupe(f, true);
  message(f, "");
  try {
    await api("POST", "/api/register", { username: f.pseudo.value.trim(), password: f.mdp.value, parrain: f.parrain.value.trim() || undefined });
    localStorage.setItem("sparnacraft.parrain-demande", "1"); // le parrain est déjà donné : pas de question ensuite
    await connecter(f.pseudo.value.trim(), f.mdp.value);
    f.reset();
    location.hash = "#skin";
  } catch (e) {
    message(f, e.message);
  } finally {
    occupe(f, false);
  }
});

// ───── Mon compte ─────

RENDUS.skin = () => {
  $("sans-skin").hidden = !!moi.skin;
  const modele = moi.skin && moi.skin.fin ? "fin" : "classique";
  document.querySelector(`#form-skin input[value="${modele}"]`).checked = true;
  dessinerSkin(moi.skin ? moi.skin.url + "?v=" + Date.now() : "/steve.png", moi.skin && moi.skin.fin);
};

const formSkin = $("form-skin");
formSkin.fichier.addEventListener("change", async () => {
  message(formSkin, "");
  const fichier = formSkin.fichier.files[0];
  formSkin.querySelector(".fichier span").textContent = fichier ? fichier.name : "Choisir un fichier…";
  try {
    const { url } = await lireSkin(fichier);
    dessinerSkin(url, formSkin.modele.value === "fin");
  } catch (e) {
    message(formSkin, e.message);
  }
});
formSkin.querySelectorAll('input[name="modele"]').forEach((r) =>
  r.addEventListener("change", () => {
    const fichier = formSkin.fichier.files[0];
    if (fichier) lireSkin(fichier).then(({ url }) => dessinerSkin(url, formSkin.modele.value === "fin")).catch(() => {});
    else dessinerSkin(moi && moi.skin ? moi.skin.url : "/steve.png", formSkin.modele.value === "fin");
  })
);
formSkin.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  occupe(formSkin, true);
  message(formSkin, "");
  try {
    const fin = formSkin.modele.value === "fin";
    const fichier = formSkin.fichier.files[0];
    if (fichier) {
      const { base64 } = await lireSkin(fichier);
      await api("POST", "/api/skin", { png: base64, fin });
    } else if (moi.skin) {
      const png = await fetch(moi.skin.url).then((r) => r.arrayBuffer());
      await api("POST", "/api/skin", { png: btoa(String.fromCharCode(...new Uint8Array(png))), fin });
    } else {
      throw new Error("Choisis d'abord un fichier PNG.");
    }
    await chargerMoi();
    formSkin.reset();
    formSkin.querySelector(".fichier span").textContent = "Choisir un fichier…";
    RENDUS.skin();
    dessinerTete($("tete-barre"), moi.skin.url + "?v=" + Date.now());
    message(formSkin, "Skin appliqué ! Il apparaîtra à ta prochaine partie.", true);
  } catch (e) {
    message(formSkin, e.message);
  } finally {
    occupe(formSkin, false);
  }
});
$("retirer-skin").addEventListener("click", async () => {
  occupe(formSkin, true);
  try {
    await api("POST", "/api/skin/supprimer");
    await chargerMoi();
    RENDUS.skin();
    dessinerTete($("tete-barre"), "/steve.png");
    message(formSkin, "Tu as retrouvé le skin par défaut.", true);
  } catch (e) {
    message(formSkin, e.message);
  } finally {
    occupe(formSkin, false);
  }
});

// ───── Mon compte : Cosmétiques (le vestiaire) ─────

const vestiaire = { type: "cape", rarete: "", genre: "", recherche: "", tri: "possedes", essai: null };

// ── le menu de tri du vestiaire ──
/** Les icônes des genres, au trait comme celles du site (24 × 24, couleur du texte). */
const ICONES_GENRES = {
  "": '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  mangas: '<path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z"/><circle cx="12" cy="11" r="1.6"/>',
  series: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M8 21h8M9 2.5l3 3.5 3-3.5"/>',
  films: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 9l2.6-5 15 2.4L18 9M8.5 4.5L7 8.6M13.5 5.3L12 9"/>',
  heros: '<path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z"/><path d="M8.5 11.5h7M10 9v5M14 9v5"/>',
  jeux: '<path d="M7 8h10a4 4 0 014 4.5l-.6 3.4a2.5 2.5 0 01-4.3 1.3L14.5 15h-5l-1.6 2.2a2.5 2.5 0 01-4.3-1.3L3 12.5A4 4 0 017 8z"/><path d="M7.5 11v3M6 12.5h3"/><circle cx="16" cy="11.5" r=".8"/><circle cx="17.5" cy="13.5" r=".8"/>',
  monde: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.5 3.8 5.3 3.8 8.5s-1.2 6-3.8 8.5c-2.6-2.5-3.8-5.3-3.8-8.5s1.2-6 3.8-8.5z"/>',
  fantastique: '<path d="M12 2.5l4.5 6-4.5 13-4.5-13z"/><path d="M7.5 8.5h9M12 2.5v19"/>',
  nature: '<path d="M5 19c0-8 5-13.5 14-14-.5 9-6 14-14 14z"/><path d="M5 19l8-8"/>',
  fetes: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M12 9v11M4 13h16M12 9c-1.5-3-5-4-5.5-1.5S10 9 12 9zm0 0c1.5-3 5-4 5.5-1.5S14 9 12 9z"/>',
  style: '<path d="M4 15c0-5 3.6-9 8-9s8 4 8 9"/><path d="M2.5 15h19M12 6V4"/>',
  exclusifs: '<path d="M6 4h12l3.5 5L12 20.5 2.5 9z"/><path d="M2.5 9h19M9 4l3 16.5L15 4"/>',
};
// « SparnaCraft » : le filtre des pièces créées pour le serveur (bundles, Club, grades, prestige,
// engrenages) ; son icône est le jeton, l'engrenage et le globe du logo
const GENRE_SPARNA = "sparnacraft";
const deGenre = (c, g) => (g === GENRE_SPARNA ? !!c.sparnacraft : c.genre === g);
function iconeGenre(id) {
  if (id === GENRE_SPARNA) {
    const j = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    j.setAttribute("viewBox", "0 0 32 32");
    j.setAttribute("aria-hidden", "true");
    j.classList.add("icone-genre", "sparna");
    j.innerHTML = '<use href="#i-jeton"/>';
    return j;
  }
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  s.classList.add("icone-genre");
  s.innerHTML = ICONES_GENRES[id] || ICONES_GENRES[""]; // icônes écrites ici même
  return s;
}
// Les icônes des raretés, au trait, de plus en plus précieuses : un galet, une gemme, une gemme qui
// brille, une couronne, une flamme ; « toutes » : les cinq couleurs en dégradé.
const CHEMINS_RARETE = {
  "": "M12 3.5l7.5 7.5-7.5 9.5L4.5 11z M4.5 11h15",
  commun: "M6.5 8.5c1.6-2.6 7.4-3.4 10.3-.8 2.6 2.3 2 7.4-1.4 9.1-3.3 1.7-8.6 1.1-9.9-2.2-.7-1.8-.2-4.4 1-6.1z",
  rare: "M7.5 4.5h9l4 5.2L12 20 3.5 9.7z M3.5 9.7h17 M9.5 4.5 12 20l2.5-15.5",
  epique: "M7.5 6.5h9l3.5 4.5L12 20 4 11z M4 11h16 M9.5 6.5 12 20l2.5-13.5 M19 2.5v3 M17.5 4h3",
  legendaire: "M4.5 18.5h15 M5 18.5 3.5 8l5 4 3.5-6.5 3.5 6.5 5-4-1.5 10.5z M12 13.2v.1",
  mythique: "M12 2.8c.8 3.5 5.6 5 5.6 10.6a5.6 5.6 0 0 1-11.2 0c0-2.4 1.2-3.8 2.4-4.6 0 2 1 3.3 2.3 3.4-.9-3.8.7-6.8.9-9.4z",
};
const COULEURS_RARETE = { "": "url(#g-brume)", commun: "#c9b08a", rare: "#5d9cff", epique: "#b57bff", legendaire: "#f2c14e", mythique: "#ff5c8a" };
function iconeRarete(r) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("class", "ico-rarete" + (r ? " rarete-" + r : " toutes"));
  s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", CHEMINS_RARETE[r] || CHEMINS_RARETE[""]);
  p.setAttribute("stroke", COULEURS_RARETE[r] || COULEURS_RARETE[""]);
  s.append(p);
  return s;
}

/** Un menu déroulant compact : le bouton montre le choix actuel, la liste s'ouvre en dessous.
 *  items : { id, nom, icone?, pastille?, n? } ; `simple` : sans compteur (l'ordre). */
function menuTri(boite, titre, valeur, items, auChoix, simple) {
  const actuel = items.find((x) => x.id === valeur) || items[0];
  const decor = (x) => (x.icone ? x.icone.cloneNode(true) : x.pastille !== undefined ? iconeRarete(x.pastille) : null);
  const bouton = el("button", "tri-bouton" + (valeur ? " filtre-actif" : ""));
  bouton.type = "button";
  bouton.setAttribute("aria-haspopup", "listbox");
  bouton.setAttribute("aria-expanded", "false");
  bouton.append(...[decor(actuel), el("span", "tri-titre", valeur || simple ? actuel.nom : titre), el("span", "tri-fleche", "▾")].filter(Boolean));
  const liste = el("div", "tri-liste");
  liste.setAttribute("role", "listbox");
  for (const x of items) {
    const o = el("button", "tri-choix" + (x.id === valeur ? " actif" : ""));
    o.type = "button";
    o.setAttribute("role", "option");
    o.append(...[decor(x), el("span", null, x.nom), simple ? null : el("small", null, String(x.n ?? ""))].filter(Boolean));
    // le choix ferme le menu tout de suite (la boîte est reconstruite, elle garderait sinon « ouvert »)
    o.addEventListener("click", (e) => {
      e.stopPropagation();
      fermer();
      auChoix(x.id);
    });
    liste.append(o);
  }
  function fermer() {
    boite.classList.remove("ouvert");
    bouton.setAttribute("aria-expanded", "false");
  }
  bouton.addEventListener("click", (e) => {
    e.stopPropagation();
    const ouvrir = !boite.classList.contains("ouvert");
    document.querySelectorAll(".tri-menu.ouvert").forEach((m) => m.classList.remove("ouvert"));
    boite.classList.toggle("ouvert", ouvrir);
    bouton.setAttribute("aria-expanded", String(ouvrir));
  });
  liste.addEventListener("keydown", (e) => e.key === "Escape" && (fermer(), bouton.focus()));
  boite.replaceChildren(bouton, liste);
}
document.addEventListener("click", (e) => {
  if (!e.target.closest(".tri-menu")) document.querySelectorAll(".tri-menu.ouvert").forEach((m) => m.classList.remove("ouvert"));
});

/** L'interrupteur « par-dessus l'armure », dans le studio du vestiaire (à la place d'Élytres),
 *  et son bouton ? qui explique la différence en 3D. */
function armureStudio(d) {
  const zone = document.querySelector("#studio-cosmetiques .armure-studio");
  if (!zone) return;
  const caseA = zone.querySelector("input");
  caseA.checked = !!d.surArmure;
  caseA.disabled = !d.connecte;
  zone.title = d.connecte ? "En jeu avec Horizon : tes cosmétiques passent par-dessus le casque et le plastron" : "Connecte-toi pour choisir";
  caseA.onchange = async () => {
    caseA.disabled = true;
    try {
      const r = await api("POST", "/api/cosmetiques/armure", { actif: caseA.checked });
      d.surArmure = r.surArmure;
      message($("vestiaire-gauche"), r.surArmure ? "Tes cosmétiques passent par-dessus l'armure à ta prochaine partie." : "Tes cosmétiques reprennent leur taille normale, sous l'armure.", true);
    } catch (e) {
      caseA.checked = !caseA.checked;
      message($("vestiaire-gauche"), e.message);
    } finally {
      caseA.disabled = false;
    }
  };
}

/** Le personnage du vestiaire : ce qui est porté, et le cosmétique essayé par-dessus. */
function habillerVestiaire(d) {
  const tenue = tenueDe(moi);
  const portes = { cape: d.cape, chapeau: d.chapeau, masque: d.masque, ailes: d.ailes };
  const montres = {};
  for (const type of Object.keys(NOMS_TYPES)) montres[type] = d.cosmetiques.find((x) => x.id === portes[type]) || null;
  const e = vestiaire.essai;
  if (e) montres[e.type] = e.aucun ? null : e;
  // un casque qui couvre le visage ne laisse pas de place à un masque (comme en jeu)
  if (montres.chapeau && montres.chapeau.visage) montres.masque = null;
  const habille = habiller({ ...tenue, cape: montres.cape ? montres.cape.url : null }, montres);
  // on essaie quelque chose pour le dos : la cape s'enlève le temps de l'essai, pour bien le voir
  if (e && e.type === "ailes" && !e.aucun) habille.cape = null;
  studio("studio-cosmetiques").definir(habille);
}

// ───── L'atelier de la cape sur mesure (« Toile du créateur ») : 10 × 16 pixels, vue de dos ─────

const CAPE_L = 10;
const CAPE_H = 16;
const TOILE_VIERGE = "#f4eee2";
const PALETTE_ATELIER = [
  "#000000", "#3a3f45", "#8e9491", "#ffffff", "#f4eee2", "#5c3a1a", "#8a5a2b", "#e3b341",
  "#e53935", "#ff7a1a", "#fdd835", "#43a047", "#1fa968", "#4fc3f7", "#1e88e5", "#1a237e",
  "#8e24aa", "#e86aa6",
];
/** L'état de l'atelier : il survit aux nouveaux affichages de la fiche, jusqu'à l'enregistrement. */
const atelier = { pixels: null, couleur: "#e53935", outil: "crayon", miroir: false, historique: [], pour: null };

/** La texture 64 × 32 de la cape depuis sa face (comme le serveur : doublure, tranches, élytres). */
function textureCapeAtelier(pixels) {
  const toile = el("canvas");
  toile.width = 64;
  toile.height = 32;
  const g = toile.getContext("2d");
  const img = g.createImageData(64, 32);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const face = (u, v) => rgb(pixels[Math.min(CAPE_H - 1, Math.max(0, v)) * CAPE_L + Math.min(CAPE_L - 1, Math.max(0, u))]);
  const sombre = (c, f) => c.map((k) => Math.round(k * f));
  const poser = (x, y, c) => img.data.set([c[0], c[1], c[2], 255], (y * 64 + x) * 4);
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
  for (let y = 0; y < 22; y++)
    for (let x = 22; x < 46; x++) {
      const u = x < 24 ? 0 : x < 34 ? x - 24 : x < 36 ? 9 : 9 - (x - 36);
      const v = Math.round((Math.max(0, y - 2) / 19) * 15);
      poser(x, y, x >= 36 ? sombre(face(u, v), 0.6) : x < 24 || (x >= 34 && x < 36) || y < 2 ? tranche(u, v) : face(u, v));
    }
  g.putImageData(img, 0, 0);
  return toile.toDataURL("image/png");
}

// le drapeau de faction : 8 × 12 pixels dans le dos (comme drapeau.js sur le serveur)
const DRAPEAU_L = 8;
const DRAPEAU_H = 12;
let blobDrapeau = null;
/** L'aperçu du drapeau en train d'être dessiné : son modèle 3D (une adresse blob:) et le calque du
 *  skin (data:), construits comme le serveur le fera. Pixel (u, v) vu de dos → x = 3 - u, y = 11 - v. */
function apercuDrapeau(pixels) {
  const cubes = [];
  const cube = (x, y, z, c) => cubes.push([x, y, z, x + 1, y + 1, z + 1, c]);
  for (let v = 0; v < DRAPEAU_H; v++) for (let u = 0; u < DRAPEAU_L; u++) cube(3 - u, 11 - v, -4, pixels[v * DRAPEAU_L + u]);
  for (let u = 0; u < DRAPEAU_L; u += 2) cube(3 - u, -1, -4, "#E3B341");
  for (let x = -6; x <= 5; x++) cube(x, 12, -4, x === -5 || x === 4 ? "#9C6E1E" : "#E3B341");
  for (const x of [-3, 2]) for (let z = -3; z <= 1; z++) cube(x, 12, z, "#9C6E1E");
  if (blobDrapeau) URL.revokeObjectURL(blobDrapeau);
  blobDrapeau = URL.createObjectURL(new Blob([JSON.stringify({ parties: [{ os: "corps", cubes }] })], { type: "application/json" }));
  const t = el("canvas");
  t.width = 64;
  t.height = 64;
  const g = t.getContext("2d");
  pixels.forEach((p, i) => {
    g.fillStyle = p;
    g.fillRect(32 + (i % DRAPEAU_L), 36 + Math.floor(i / DRAPEAU_L), 1, 1);
  });
  return { url: t.toDataURL("image/png"), modele: blobDrapeau };
}

/** Le dessin enregistré, lu sur sa texture : la face d'une cape (1..10 × 1..16), ou le dos du
 *  calque du skin pour le drapeau (32..39 × 36..47). En couleurs « #rrggbb ». */
function lireDessin(url, cape) {
  const [x0, y0, L, H] = cape ? [1, 1, CAPE_L, CAPE_H] : [32, 36, DRAPEAU_L, DRAPEAU_H];
  return new Promise((ok) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const t = el("canvas");
      t.width = img.width;
      t.height = img.height;
      const g = t.getContext("2d");
      g.drawImage(img, 0, 0);
      const px = g.getImageData(x0, y0, L, H).data;
      const hex = (i) => "#" + [0, 1, 2].map((k) => px[i * 4 + k].toString(16).padStart(2, "0")).join("");
      ok(Array.from({ length: L * H }, (_, i) => (px[i * 4 + 3] ? hex(i) : TOILE_VIERGE)));
    };
    img.onerror = () => ok(Array(L * H).fill(TOILE_VIERGE));
    img.src = url;
  });
}

/** L'atelier dans la fiche : la grille à dessiner, les outils, la palette, et l'enregistrement.
 *  Chaque coup de crayon s'essaie tout de suite sur le personnage. */
function atelierCape(d, c, panneau) {
  const bloc = el("div", "atelier-cape");
  // la cape : 10 × 16 ; le drapeau de faction (dans le dos) : 8 × 12
  const cape = c.type === "cape";
  const L = cape ? CAPE_L : DRAPEAU_L;
  const H = cape ? CAPE_H : DRAPEAU_H;
  if (!c.possede) {
    bloc.append(
      el("strong", "", cape ? "Une cape que tu dessines toi-même" : "Le drapeau de ton clan"),
      el("p", "note", cape ? "Gagne-la au gros lot de la loterie : tu la dessineras ici, pixel par pixel (10 × 16), avec tes couleurs. Elle se voit en jeu comme les autres capes." : "Achète-le, puis dessine ici l'emblème de ta faction, pixel par pixel (8 × 12). Il se voit en jeu dans ton dos.")
    );
    return bloc;
  }
  const ECHELLE = 22;
  const grille = el("canvas", "atelier-grille");
  grille.width = L * ECHELLE;
  grille.height = H * ECHELLE;
  grille.setAttribute("aria-label", cape ? "La face de ta cape, vue de dos : clique ou glisse pour dessiner" : "Ton drapeau, vu de dos : clique ou glisse pour dessiner");
  const g = grille.getContext("2d");
  const dessiner = () => {
    if (!atelier.pixels) {
      g.fillStyle = "#1b2140";
      g.fillRect(0, 0, grille.width, grille.height);
      return;
    }
    atelier.pixels.forEach((p, i) => {
      g.fillStyle = p;
      g.fillRect((i % L) * ECHELLE, Math.floor(i / L) * ECHELLE, ECHELLE, ECHELLE);
    });
    // le quadrillage, et l'axe du miroir
    g.strokeStyle = "rgba(0, 0, 0, 0.18)";
    g.lineWidth = 1;
    for (let u = 1; u < L; u++) g.strokeRect(u * ECHELLE - 0.5, -1, 0, grille.height + 2);
    for (let v = 1; v < H; v++) g.strokeRect(-1, v * ECHELLE - 0.5, grille.width + 2, 0);
    if (atelier.miroir) {
      g.strokeStyle = "rgba(127, 166, 255, 0.9)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(grille.width / 2, 0);
      g.lineTo(grille.width / 2, grille.height);
      g.stroke();
    }
  };
  // l'essai sur le personnage, au plus une fois par image
  let prevu = false;
  const essayer = () => {
    if (prevu) return;
    prevu = true;
    requestAnimationFrame(() => {
      prevu = false;
      vestiaire.essai = cape ? { ...c, url: textureCapeAtelier(atelier.pixels) } : { ...c, ...apercuDrapeau(atelier.pixels) };
      habillerVestiaire(d);
    });
  };
  const changer = () => {
    dessiner();
    essayer();
    enregistrer.disabled = false;
  };
  const memoriser = () => {
    atelier.historique.push(atelier.pixels.slice());
    if (atelier.historique.length > 60) atelier.historique.shift();
    annuler.disabled = false;
  };
  const peindre = (u, v) => {
    const p = atelier.pixels;
    const couleur = atelier.outil === "gomme" ? TOILE_VIERGE : atelier.couleur;
    if (atelier.outil === "pipette") {
      atelier.couleur = p[v * L + u];
      atelier.outil = "crayon";
      return afficherOutils();
    }
    const cases = atelier.miroir ? [u, L - 1 - u] : [u];
    for (const x of cases) {
      if (atelier.outil === "pot") {
        // remplit la zone de la même couleur (4 voisins)
        const avant = p[v * L + x];
        if (avant === couleur) continue;
        const pile = [[x, v]];
        while (pile.length) {
          const [a, b] = pile.pop();
          if (a < 0 || b < 0 || a >= L || b >= H || p[b * L + a] !== avant) continue;
          p[b * L + a] = couleur;
          pile.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
        }
      } else p[v * L + x] = couleur;
    }
    changer();
  };
  const caseSous = (e) => {
    const r = grille.getBoundingClientRect();
    const u = Math.floor(((e.clientX - r.left) / r.width) * L);
    const v = Math.floor(((e.clientY - r.top) / r.height) * H);
    return u >= 0 && v >= 0 && u < L && v < H ? [u, v] : null;
  };
  let appuye = false;
  let derniere = "";
  grille.addEventListener("pointerdown", (e) => {
    const k = caseSous(e);
    if (!k || !atelier.pixels) return;
    e.preventDefault();
    grille.setPointerCapture(e.pointerId);
    memoriser();
    appuye = atelier.outil === "crayon" || atelier.outil === "gomme";
    derniere = k.join(",");
    peindre(...k);
  });
  grille.addEventListener("pointermove", (e) => {
    if (!appuye) return;
    const k = caseSous(e);
    if (!k || k.join(",") === derniere) return;
    derniere = k.join(",");
    peindre(...k);
  });
  const lacher = () => (appuye = false);
  grille.addEventListener("pointerup", lacher);
  grille.addEventListener("pointercancel", lacher);

  // les outils
  const outils = el("div", "atelier-outils");
  const OUTILS = [["crayon", "Crayon"], ["gomme", "Gomme"], ["pot", "Pot de peinture"], ["pipette", "Pipette"]];
  const afficherOutils = () => {
    outils.replaceChildren(
      ...OUTILS.map(([id, nom]) => {
        const b = el("button", "bouton petit " + (atelier.outil === id ? "plein" : "secondaire"), nom);
        b.type = "button";
        b.onclick = () => {
          atelier.outil = id;
          afficherOutils();
        };
        return b;
      }),
      (() => {
        const b = el("button", "bouton petit " + (atelier.miroir ? "plein" : "secondaire"), "Miroir");
        b.type = "button";
        b.title = "Dessine des deux côtés à la fois";
        b.onclick = () => {
          atelier.miroir = !atelier.miroir;
          afficherOutils();
          dessiner();
        };
        return b;
      })()
    );
    afficherPalette();
  };
  // la palette, et une couleur au choix
  const palette = el("div", "atelier-palette");
  const afficherPalette = () => {
    const choix = el("input");
    choix.type = "color";
    choix.value = atelier.couleur;
    choix.title = "Une autre couleur";
    choix.addEventListener("input", () => {
      atelier.couleur = choix.value.toLowerCase();
      if (atelier.outil === "gomme" || atelier.outil === "pipette") atelier.outil = "crayon";
      afficherOutils();
    });
    palette.replaceChildren(
      ...PALETTE_ATELIER.map((p) => {
        const b = el("button", "atelier-couleur" + (p === atelier.couleur ? " actif" : ""));
        b.type = "button";
        b.style.background = p;
        b.setAttribute("aria-label", "Couleur " + p);
        b.onclick = () => {
          atelier.couleur = p;
          if (atelier.outil === "gomme" || atelier.outil === "pipette") atelier.outil = "crayon";
          afficherOutils();
        };
        return b;
      }),
      choix
    );
  };
  // annuler, tout effacer, enregistrer
  const actions = el("div", "rangee");
  const annuler = el("button", "bouton petit secondaire", "Annuler");
  annuler.type = "button";
  annuler.disabled = !atelier.historique.length;
  annuler.onclick = () => {
    if (!atelier.historique.length) return;
    atelier.pixels = atelier.historique.pop();
    annuler.disabled = !atelier.historique.length;
    changer();
  };
  const effacer = el("button", "bouton petit secondaire", "Toile vierge");
  effacer.type = "button";
  effacer.onclick = () => {
    memoriser();
    atelier.pixels = Array(L * H).fill(TOILE_VIERGE);
    changer();
  };
  const enregistrer = el("button", "bouton petit plein", cape ? "Enregistrer ma cape" : "Enregistrer mon drapeau");
  enregistrer.type = "button";
  enregistrer.disabled = true;
  enregistrer.onclick = async () => {
    enregistrer.disabled = true;
    try {
      const r = await api("POST", "/api/sur-mesure", { id: c.id, pixels: atelier.pixels });
      const i = d.cosmetiques.findIndex((x) => x.id === c.id);
      if (i >= 0) {
        d.cosmetiques[i] = { ...d.cosmetiques[i], url: r.url, modele: r.modele || d.cosmetiques[i].modele };
        const caseC = document.querySelector(`#mes-capes .cosmetique[data-id="${c.id}"] canvas`);
        if (caseC) dessinerVignette(caseC, d.cosmetiques[i]);
      }
      vestiaire.essai = { ...c, url: r.url, modele: r.modele || c.modele };
      atelier.historique = [];
      annuler.disabled = true;
      await chargerMoi();
      message(panneau, r.porte ? `${cape ? "Ta cape est enregistrée" : "Ton drapeau est enregistré"} : il se voit en jeu à ta prochaine partie.` : `${cape ? "Ta cape est enregistrée. Porte-la" : "Ton drapeau est enregistré. Porte-le"} pour le montrer en jeu !`, true);
    } catch (e) {
      message(panneau, e.message);
      enregistrer.disabled = false;
    }
  };
  actions.append(annuler, effacer, enregistrer);

  bloc.append(
    el("div", "styles-entete", ""),
    el("p", "note", "Vue de dos, comme les autres joueurs la verront. Clique ou glisse pour dessiner : chaque pixel s'essaie tout de suite sur ton personnage.")
  );
  bloc.firstChild.append(el("strong", "", cape ? "Atelier de la cape" : "Atelier du drapeau"), el("span", "style-nom", `${L} × ${H} pixels`));
  const zone = el("div", "atelier-zone");
  const cote = el("div", "atelier-cote");
  cote.append(outils, palette, actions);
  zone.append(grille, cote);
  bloc.append(zone);
  afficherOutils();
  dessiner();
  // le dessin de départ : celui enregistré (ou la toile d'origine), lu sur la texture
  if (atelier.pour !== c.id || !atelier.pixels) {
    atelier.pour = c.id;
    atelier.historique = [];
    const enregistree = d.cosmetiques.find((x) => x.id === c.id);
    lireDessin((enregistree || c).url, cape).then((px) => {
      atelier.pixels = px;
      dessiner();
    });
  } else if (atelier.historique.length) {
    // un dessin pas encore enregistré : on le remet sur le personnage
    enregistrer.disabled = false;
    if (!String(c.url).startsWith("data:")) essayer();
  }
  return bloc;
}

/** La fiche du cosmétique choisi : rareté, description, comment l'avoir, et le bon bouton. */
function ficheVestiaire(d) {
  const fiche = $("fiche-cosmetique");
  const c = vestiaire.essai;
  if (!c) return (fiche.hidden = true);
  fiche.hidden = false;
  fiche.className = `fiche-cosmetique rarete-${c.rarete || "commun"}`;
  const panneau = $("vestiaire-gauche");
  const porte = c.aucun ? !d[c.type] : d[c.type] === c.id;
  const actions = el("div", "rangee");
  const agir = (texte, classe, f) => {
    const b = el("button", "bouton " + classe, texte);
    b.type = "button";
    b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await f();
      } catch (e) {
        message(panneau, e.message);
        b.disabled = false;
      }
    });
    actions.append(b);
  };
  const porter = async (id) => {
    await api("POST", "/api/cosmetiques/porter", { id, type: c.type });
    await chargerMoi();
    message(panneau, id ? `Tu portes maintenant ${c.nom}. Il se voit en jeu à ta prochaine partie.` : `${NOMS_TYPES[c.type]} : plus rien de porté.`, true);
    vestiaire.essai = null;
    RENDUS.cosmetiques();
  };
  if (c.aucun) {
    if (!porte) agir(`Ne rien porter`, "plein", () => porter(null));
  } else if (c.possede) {
    if (porte) agir("Retirer", "secondaire", () => porter(null));
    else agir("Porter", "plein", () => porter(c.id));
  } else if (c.acces === "boutique" || c.acces === "club") {
    agir(c.acces === "club" ? "Rejoindre le Club" : "Voir le bundle", "plein", async () => { location.hash = c.acces === "club" ? "#boutique?vers=st-club" : "#boutique?vers=st-bundles"; });
  } else if (c.acces === "points") {
    const prixMoi = c.prixMembre || c.prix;
    agir(c.prixMembre ? `Acheter pour ${prixMoi} jetons (au lieu de ${c.prix})` : `Acheter pour ${c.prix} jetons`, d.points >= prixMoi ? "plein" : "secondaire", async () => {
      const r = await api("POST", "/api/cosmetiques/acheter", { id: c.id, prixVu: c.prix });
      message(panneau, `${c.nom} est à toi ! Il te reste ${r.points} jetons.`, true);
      c.possede = true;
      await porter(c.id);
      celebrerAchat({ sousTitre: "Tu le portes déjà : il se voit en jeu à ta prochaine partie.", couleur: COULEURS_RARETE[c.rarete], cosmetiques: [c], lignes: [`${nombre(r.points)} jetons restants`] });
    });
    // ou avec ses Étoiles (la monnaie des cosmétiques, achetée pour soutenir le serveur)
    if (c.prixEtoiles && d.etoiles >= c.prixEtoiles)
      agir(`ou ${nombre(c.prixEtoiles)} ★ Étoiles`, "secondaire", async () => {
        const r = await api("POST", "/api/soutien/cosmetique", { id: c.id });
        message(panneau, `${c.nom} est à toi ! Il te reste ${nombre(r.etoiles)} Étoiles.`, true);
        c.possede = true;
        d.etoiles = r.etoiles;
        await porter(c.id);
        celebrerAchat({ sousTitre: "Tu le portes déjà : il se voit en jeu à ta prochaine partie.", couleur: COULEURS_RARETE[c.rarete], cosmetiques: [c], lignes: [`${nombre(r.etoiles)} Étoiles restantes`] });
      });
  } else if (c.acces === "vote") {
    const lien = el("a", "bouton secondaire", "Voir les paliers de vote");
    lien.href = "#voter";
    actions.append(lien);
  }
  const titre = el("div", "fiche-titre");
  titre.append(el("strong", "", c.aucun ? `Aucun ${NOMS_UN[c.type]}` : c.nom));
  if (!c.aucun) titre.append(el("span", `puce-rarete rarete-${c.rarete}`, RARETES[c.rarete]));
  fiche.replaceChildren(titre);
  if (!c.aucun) {
    fiche.append(el("p", "sous", c.description || ""));
    fiche.append(el("p", "acces", (c.possede ? "✓ Il est à toi. " : "") + phraseAcces(c)));
  }
  // la hauteur d'un masque à toi (lunettes, moustache…) : monté ou descendu jusqu'à tes yeux, partout
  if (!c.aucun && c.type === "masque" && c.possede) {
    const bloc = el("div", "hauteur-masque");
    const valeur = el("span", "hauteur-valeur");
    const montrer = (h) => (valeur.textContent = h === 0 ? "Hauteur d'origine" : `${h > 0 ? "+" : "−"}${Math.abs(h)} px ${h > 0 ? "plus haut" : "plus bas"}`);
    montrer(c.hauteur || 0);
    const regler = async (delta) => {
      const h = Math.max(-2, Math.min(2, (c.hauteur || 0) + delta));
      if (h === (c.hauteur || 0)) return;
      try {
        await api("POST", "/api/cosmetiques/hauteur", { id: c.id, hauteur: h });
      } catch (e) {
        return message(panneau, e.message);
      }
      c.hauteur = h;
      const i = d.cosmetiques.findIndex((x) => x.id === c.id);
      if (i >= 0) d.cosmetiques[i] = { ...d.cosmetiques[i], hauteur: h };
      montrer(h);
      bas.disabled = h <= -2;
      haut.disabled = h >= 2;
      await chargerMoi();
      habillerVestiaire(d);
    };
    const bouton = (texte, aide, delta) => {
      const b = el("button", "hauteur-bouton", texte);
      b.type = "button";
      b.title = aide;
      b.setAttribute("aria-label", aide);
      b.addEventListener("click", () => regler(delta));
      return b;
    };
    const bas = bouton("▼", "Descendre d'un pixel", -1);
    const haut = bouton("▲", "Monter d'un pixel", 1);
    bas.disabled = (c.hauteur || 0) <= -2;
    haut.disabled = (c.hauteur || 0) >= 2;
    bloc.append(el("strong", "", "Hauteur"), bas, valeur, haut);
    fiche.append(bloc);
    // un regard (seulement des yeux) : écarter ou resserrer les yeux, pour tomber sur ceux du skin
    if (c.yeux) {
      const blocE = el("div", "hauteur-masque");
      const valeurE = el("span", "hauteur-valeur");
      const montrerE = (e) => (valeurE.textContent = e === 0 ? "Écart d'origine" : e > 0 ? `+${e} px de chaque côté` : `${-e} px plus serrés`);
      montrerE(c.ecart || 0);
      const reglerE = async (delta) => {
        const e = Math.max(-1, Math.min(2, (c.ecart || 0) + delta));
        if (e === (c.ecart || 0)) return;
        try {
          await api("POST", "/api/cosmetiques/ecart", { id: c.id, ecart: e });
        } catch (err) {
          return message(panneau, err.message);
        }
        c.ecart = e;
        const i = d.cosmetiques.findIndex((x) => x.id === c.id);
        if (i >= 0) d.cosmetiques[i] = { ...d.cosmetiques[i], ecart: e };
        montrerE(e);
        serrer.disabled = e <= -1;
        ecarter.disabled = e >= 2;
        await chargerMoi();
        habillerVestiaire(d);
      };
      const boutonE = (texte, aide, delta) => {
        const b = el("button", "hauteur-bouton", texte);
        b.type = "button";
        b.title = aide;
        b.setAttribute("aria-label", aide);
        b.addEventListener("click", () => reglerE(delta));
        return b;
      };
      const serrer = boutonE("▶◀", "Resserrer les yeux d'un pixel", -1);
      const ecarter = boutonE("◀▶", "Écarter les yeux d'un pixel", 1);
      serrer.disabled = (c.ecart || 0) <= -1;
      ecarter.disabled = (c.ecart || 0) >= 2;
      blocE.append(el("strong", "", "Écart"), serrer, valeurE, ecarter);
      fiche.append(blocE);
    }
    fiche.append(el("p", "sous petit", c.yeux ? "Monte, descends, écarte ou resserre les yeux pour les caler sur ceux de ton skin : c'est enregistré, sur le site, dans le launcher et en jeu." : "Monte ou descends-le pour le caler sur tes yeux : c'est enregistré, sur le site, dans le launcher et en jeu."));
  }
  // les styles : un clic l'essaie sur le personnage ; si le cosmétique est à toi, c'est enregistré
  if (!c.aucun && c.styles && c.styles.length > 1) {
    const bloc = el("div", "styles-cosmetique");
    const actuel = c.styles.find((s) => s.id === c.style) || c.styles[0];
    const entete = el("div", "styles-entete");
    entete.append(el("strong", "", `Styles · ${c.styles.length}`), el("span", "style-nom", actuel.nom));
    const rangee = el("div", "styles-rangee");
    const i = d.cosmetiques.findIndex((x) => x.id === c.id);
    const enregistre = i >= 0 ? d.cosmetiques[i].style : null;
    /** Le style devient celui du cosmétique : enregistré, sur la case et sur le personnage. */
    const garder = async (s) => {
      await api("POST", "/api/cosmetiques/style", { id: c.id, style: s.id });
      if (i >= 0) d.cosmetiques[i] = avecStyle(d.cosmetiques[i], s.id);
      vestiaire.essai = avecStyle(c, s.id);
      const caseC = document.querySelector(`#mes-capes .cosmetique[data-id="${c.id}"] canvas`);
      if (caseC) dessinerVignette(caseC, d.cosmetiques[i]);
      await chargerMoi();
      message(panneau, `Style « ${s.nom} » enregistré${porte ? " : il se voit en jeu à ta prochaine partie" : ""}.`, true);
    };
    const ETIQUETTE = { jetons: (s) => `${s.prix}`, vote: () => "Vote" };
    for (const s of c.styles) {
      const verrouille = !s.possede;
      const b = el("button", `pastille-style acces-${s.acces}` + (s.id === actuel.id ? " actif" : "") + (verrouille ? " verrouille" : "") + (s.id === enregistre ? " enregistre" : ""));
      b.type = "button";
      b.title = s.nom + (verrouille ? (s.acces === "jetons" ? ` · ${s.prix} jetons` : ` · à gagner${s.palier ? ` au palier « ${s.palier} »` : " aux paliers de vote"}`) : "");
      b.setAttribute("aria-label", "Style " + s.nom);
      b.style.setProperty("--t", s.teinte || "#888");
      const toile = el("canvas");
      toile.width = 48;
      toile.height = 48;
      dessinerVignette(toile, { ...c, url: s.url, modele: s.modele });
      b.append(toile);
      if (verrouille) {
        const tag = el("span", "tag-style");
        if (s.acces === "jetons") tag.append(jetonSvg());
        tag.append(ETIQUETTE[s.acces] ? ETIQUETTE[s.acces](s) : "");
        b.append(tag);
      }
      b.addEventListener("click", async () => {
        // l'essai d'abord, tout de suite sur le personnage
        vestiaire.essai = avecStyle(c, s.id);
        habillerVestiaire(d);
        ficheVestiaire(d);
        if (!c.possede || verrouille) return;
        try {
          await garder(s);
          ficheVestiaire(d);
        } catch (e) {
          message(panneau, e.message);
        }
      });
      rangee.append(b);
    }
    bloc.append(entete, rangee);
    // le style essayé est verrouillé : comment l'avoir
    if (actuel && !actuel.possede) {
      const info = el("div", "style-verrou");
      if (actuel.acces === "jetons") {
        info.append(el("span", "", `« ${actuel.nom} » se débloque pour `), montantJetons(actuel.prix), el("span", "", "."));
        if (c.possede) {
          const acheter = el("button", "bouton petit", "Débloquer ce style");
          acheter.type = "button";
          acheter.disabled = d.points < actuel.prix;
          acheter.onclick = async () => {
            acheter.disabled = true;
            try {
              const r = await api("POST", "/api/cosmetiques/acheter-style", { id: c.id, style: actuel.id });
              d.points = r.jetons;
              actuel.possede = true;
              if (i >= 0) d.cosmetiques[i].styles.find((x) => x.id === actuel.id).possede = true;
              await garder(actuel);
              $("cos-points").replaceChildren(jetonSvg(), `${nombre(d.points)} jeton${d.points > 1 ? "s" : ""}`);
              afficherMenuCompte();
              ficheVestiaire(d);
            } catch (e) {
              message(panneau, e.message);
              acheter.disabled = false;
            }
          };
          info.append(acheter);
        }
      } else {
        info.append(el("span", "", `« ${actuel.nom} » est un style rare : il se gagne ${actuel.palier ? `au palier de vote « ${actuel.palier} »` : "aux paliers de vote"}.`));
        const lien = el("a", "bouton petit secondaire", "Voir les paliers");
        lien.href = "#voter";
        info.append(lien);
      }
      bloc.append(info);
    }
    if (!c.possede) bloc.append(el("p", "note", "Essaie les styles ici. Les styles inclus sont à toi dès que tu as le cosmétique."));
    fiche.append(bloc);
  }
  if (c.surMesure && !c.aucun) fiche.append(atelierCape(d, c, panneau));
  if (c.type === "ailes" && !c.aucun) fiche.append(el("p", "note", c.elytres ? "Repliées dans ton dos en jeu, sans aucun mod. Avec des élytres, ces ailes s'ouvrent en grand." : "Il se porte dans ton dos, visible en jeu sans aucun mod (sous une cape, il est caché)."));
  if (c.visage) fiche.append(el("p", "note", "Ce casque couvre tout le visage : ton masque ne se voit pas par-dessus."));
  if (c.type === "masque" && !c.aucun) {
    const casque = d.cosmetiques.find((x) => x.id === d.chapeau && x.visage);
    if (casque) fiche.append(el("p", "note", `Ton ${casque.nom} couvre le visage : retire-le pour voir ce masque.`));
  }
  fiche.append(actions);
}

RENDUS.cosmetiques = async (params) => {
  const panneau = $("panneau-capes");
  let d;
  try {
    d = await chargerCosmetiques(true);
  } catch (e) {
    return message(panneau, e.message);
  }
  // arrivé depuis la boutique avec un cosmétique à essayer : #cosmetiques?id=…
  const voulu = params && params.get("id") ? d.cosmetiques.find((c) => c.id === params.get("id")) : null;
  if (voulu) {
    vestiaire.type = voulu.type;
    vestiaire.essai = voulu;
    history.replaceState(null, "", location.pathname + "#cosmetiques");
  }
  // venu du launcher (bouton ? de « Sur l'armure ») : l'explication en 3D s'ouvre tout de suite
  if (params && params.get("aide") === "armure") {
    history.replaceState(null, "", location.pathname + "#cosmetiques");
  }
  document.querySelectorAll("#types-cosmetiques button").forEach((b) => b.classList.toggle("actif", b.dataset.type === vestiaire.type));
  $("cos-points").replaceChildren(jetonSvg(), `${nombre(d.points)} jeton${d.points > 1 ? "s" : ""}`);
  // l'interrupteur « par-dessus l'armure » vit dans le studio, à la place du bouton Élytres
  armureStudio(d);

  // le menu de tri : une seule ligne (recherche, genre, rareté, ordre)
  const duType = d.cosmetiques.filter((c) => c.type === vestiaire.type && (c.possede || c.acces !== "equipe"));
  const recherche = $("cos-recherche");
  recherche.value = vestiaire.recherche || "";
  recherche.oninput = () => {
    vestiaire.recherche = recherche.value;
    clearTimeout(vestiaire.minuteur);
    vestiaire.minuteur = setTimeout(() => RENDUS.cosmetiques(), 160);
  };
  const normaliser = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const mot = normaliser(vestiaire.recherche).trim();
  // chaque mot tapé doit se retrouver (nom, description, catégorie ou vrais noms cachés de l'hommage) ;
  // « spiderman », « spider-man » et « spider man » trouvent tous le masque du héros araignée
  const mots = mot.split(/[\s-]+/).filter(Boolean);
  const garde = (c, sauf) =>
    (sauf === "genre" || !vestiaire.genre || deGenre(c, vestiaire.genre)) &&
    (sauf === "rarete" || !vestiaire.rarete || c.rarete === vestiaire.rarete) &&
    (!mot || mots.every((m) => normaliser(c.nom + " " + (c.description || "") + " " + (c.categorie || "") + " " + (c.motsCles || "")).replace(/[-\s]+/g, " ").includes(m) || normaliser(c.motsCles || "").replace(/[-\s]+/g, "").includes(m)));
  const nGenre = (g) => duType.filter((c) => (!g || deGenre(c, g)) && garde(c, "genre")).length;
  const nRarete = (r) => duType.filter((c) => (!r || c.rarete === r) && garde(c, "rarete")).length;
  const genres = (d.genres || []).filter((g) => nGenre(g.id) > 0 || g.id === vestiaire.genre);
  if (vestiaire.genre && vestiaire.genre !== GENRE_SPARNA && !genres.some((g) => g.id === vestiaire.genre)) vestiaire.genre = "";
  menuTri($("menu-genre"), "Genre", vestiaire.genre, [
    { id: "", nom: "Tous les genres", icone: iconeGenre(""), n: nGenre("") },
    { id: GENRE_SPARNA, nom: "SparnaCraft", icone: iconeGenre(GENRE_SPARNA), n: nGenre(GENRE_SPARNA) },
    ...genres.map((g) => ({ id: g.id, nom: g.nom, icone: iconeGenre(g.id), n: nGenre(g.id) })),
  ], (v) => {
    vestiaire.genre = v;
    RENDUS.cosmetiques();
  });
  menuTri($("menu-rarete"), "Rareté", vestiaire.rarete, [
    { id: "", nom: "Toutes les raretés", pastille: "", n: nRarete("") },
    ...ORDRE_RARETE.map((r) => ({ id: r, nom: RARETES[r], pastille: r, n: nRarete(r) })),
  ], (v) => {
    vestiaire.rarete = v;
    RENDUS.cosmetiques();
  });
  const ORDRES = [["possedes", "Les miens d'abord"], ["rarete", "Rareté"], ["rarete-inv", "Les plus rares"], ["prix", "Prix"], ["nom", "Nom (A → Z)"]];
  menuTri($("menu-ordre"), "Trier", vestiaire.tri || "possedes", ORDRES.map(([id, nom]) => ({ id, nom })), (v) => {
    vestiaire.tri = v;
    RENDUS.cosmetiques();
  }, true);
  const portes = { cape: d.cape, chapeau: d.chapeau, masque: d.masque, ailes: d.ailes };
  const rang = (c) => ORDRE_RARETE.indexOf(c.rarete);
  const ordres = {
    possedes: (a, b) => b.possede - a.possede || rang(a) - rang(b),
    rarete: (a, b) => rang(a) - rang(b) || a.nom.localeCompare(b.nom, "fr"),
    "rarete-inv": (a, b) => rang(b) - rang(a) || a.nom.localeCompare(b.nom, "fr"),
    prix: (a, b) => (a.prix || 0) - (b.prix || 0) || rang(a) - rang(b),
    nom: (a, b) => a.nom.localeCompare(b.nom, "fr"),
  };
  const liste = duType.filter((c) => garde(c)).sort(ordres[vestiaire.tri] || ordres.possedes);
  const filtre = vestiaire.genre || vestiaire.rarete || mot;
  $("cos-compte").textContent = filtre ? `${liste.length} sur ${duType.length}` : `${liste.length} cosmétique${liste.length > 1 ? "s" : ""}`;
  const montrer = (c) => {
    vestiaire.essai = c;
    habillerVestiaire(d);
    ficheVestiaire(d);
    document.querySelectorAll("#mes-capes .cosmetique").forEach((x) => x.classList.toggle("choisi", !!c && x.dataset.id === (c.aucun ? "" : c.id)));
  };
  // un clic sur un cosmétique à soi le porte tout de suite, un second clic l'enlève ; un cosmétique
  // qu'on n'a pas s'essaie seulement (sa fiche dit comment l'avoir)
  const choisir = async (c) => {
    if (innerWidth < 900) $("vestiaire-gauche").scrollIntoView({ behavior: calme() ? "auto" : "smooth", block: "start" });
    const t = c.type;
    const deja = c.aucun ? !portes[t] : portes[t] === c.id;
    if (!d.connecte || (!c.aucun && !c.possede) || (c.aucun && deja)) return montrer(c);
    const id = c.aucun || deja ? null : c.id;
    const avant = portes[t];
    // tout de suite à l'écran, enregistré ensuite (remis comme avant si le serveur refuse)
    const marquer = (v) => {
      portes[t] = v;
      d[t] = v;
      document.querySelectorAll("#mes-capes .cosmetique").forEach((x) => x.classList.toggle("porte", x.dataset.id === (v || "")));
    };
    marquer(id);
    montrer(id ? c : null);
    try {
      await api("POST", "/api/cosmetiques/porter", { id, type: t });
      chargerMoi().catch(() => {});
      message($("vestiaire-gauche"), id ? `Tu portes ${c.nom}.` : `${c.aucun ? "Plus rien" : c.nom + " retiré"} : ça se voit en jeu à ta prochaine partie.`, true);
    } catch (e) {
      marquer(avant);
      montrer(c);
      message($("vestiaire-gauche"), e.message);
    }
  };
  const aucun = el("button", `cosmetique aucun${!portes[vestiaire.type] ? " porte" : ""}`);
  aucun.type = "button";
  aucun.dataset.id = "";
  aucun.append(el("span", "rien", "∅"), el("span", "nom", "Aucun"), el("span", "rarete", ""));
  aucun.addEventListener("click", () => choisir({ aucun: true, type: vestiaire.type }));
  $("mes-capes").replaceChildren(
    aucun,
    ...liste.map((c) => {
      const e = caseCosmetique(c, { porte: c.id === portes[c.type], verrou: !c.possede, cliquable: true, choisi: vestiaire.essai && vestiaire.essai.id === c.id });
      e.dataset.id = c.id;
      e.addEventListener("click", () => choisir(c));
      return e;
    })
  );
  if (!liste.length) {
    const vide = el("div", "grille-vide");
    vide.append(el("p", null, "Aucun cosmétique ne correspond à ces filtres."));
    // une recherche qui trouve quelque chose dans un autre onglet : on y emmène
    if (mot) {
      const NOMS_TYPES = { cape: "Capes", chapeau: "Chapeaux", masque: "Masques", ailes: "Sacs à dos" };
      const autres = Object.keys(NOMS_TYPES)
        .filter((t) => t !== vestiaire.type)
        .map((t) => [t, d.cosmetiques.filter((c) => c.type === t && (c.possede || c.acces !== "equipe") && garde(c)).length])
        .filter(([, n]) => n > 0);
      for (const [t, n] of autres) {
        const b = el("button", "bouton petit", `${n} dans ${NOMS_TYPES[t]} →`);
        b.type = "button";
        b.addEventListener("click", () => {
          vestiaire.type = t;
          vestiaire.essai = null;
          RENDUS.cosmetiques();
        });
        vide.append(b);
      }
    }
    $("mes-capes").append(vide);
  }
  if (vestiaire.essai && vestiaire.essai.type !== vestiaire.type) vestiaire.essai = null;
  habillerVestiaire(d);
  ficheVestiaire(d);
};
document.querySelectorAll("#types-cosmetiques button").forEach((b) =>
  b.addEventListener("click", () => {
    vestiaire.type = b.dataset.type;
    vestiaire.essai = null;
    RENDUS.cosmetiques();
  })
);

function duree(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  return h < 48 ? `${h} h ${String(minutes % 60).padStart(2, "0")}` : `${Math.floor(h / 24)} j`;
}
const dateLongue = (t) => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

RENDUS.profil = async () => {
  $("profil-pseudo").textContent = moi.name;
  $("profil-depuis").textContent = moi.cree ? "Membre depuis le " + dateLongue(moi.cree) : "";
  composerSkin(moi.skin ? moi.skin.url : null, moi.chapeau && moi.chapeau.url, moi.masque && moi.masque.url, null, (moi.masque && moi.masque.hauteur) || 0, (moi.masque && moi.masque.ecart) || 0).then((url) => dessinerTete($("tete-profil"), url));
  let s;
  try {
    s = await api("GET", "/api/moi/stats");
  } catch (e) {
    $("stats").textContent = e.message;
    return;
  }
  const cartes = [
    [duree(s.tempsJeuMin), "de jeu (lancé depuis le launcher)"],
    [s.parties, s.parties > 1 ? "parties lancées" : "partie lancée"],
    [duree(s.tempsLauncherMin), "sur le launcher"],
    [s.amis, s.amis > 1 ? "amis" : "ami"],
    [s.votes, `vote${s.votes > 1 ? "s" : ""} (${s.votesMois} ce mois-ci)`],
    [s.points, "points de vote", "or"],
    [`${s.capes}/${s.capesTotal}`, "capes débloquées"],
    [s.connexions, s.connexions > 1 ? "connexions" : "connexion"],
  ];
  $("stats").replaceChildren(
    ...cartes.map(([valeur, libelle, classe], i) => {
      const el = document.createElement("div");
      el.className = "stat revele carte-lumiere " + (classe || "");
      el.style.setProperty("--d", i * 0.06 + "s");
      el.innerHTML = '<span class="valeur"></span><span class="libelle"></span>';
      el.querySelector(".valeur").textContent = valeur;
      el.querySelector(".libelle").textContent = libelle;
      return el;
    })
  );
  observerApparitions();
};

// ───── Paramètres ─────

function choisirOnglet(onglet) {
  document.querySelectorAll("#sous-onglets button").forEach((b) => b.classList.toggle("actif", b.dataset.onglet === onglet));
  document.querySelectorAll(".onglet-param").forEach((p) => (p.hidden = p.dataset.param !== onglet));
  observerApparitions();
}
document.querySelectorAll("#sous-onglets button").forEach((b) => b.addEventListener("click", () => choisirOnglet(b.dataset.onglet)));

RENDUS.parametres = (params) => {
  choisirOnglet(params.get("onglet") || (params.get("lie") || params.get("erreur") ? "comptes" : "general"));
  $("param-pseudo").textContent = moi.name;
  $("param-email").textContent = moi.email || "—";
  $("param-depuis").textContent = moi.cree ? dateLongue(moi.cree) : "—";
  $("param-animations").checked = localStorage.getItem(CLE_CALME) === "1";

  // mot de passe : un compte venu de Google & co n'en a pas encore (il en faut un pour le launcher)
  const f = $("form-mdp");
  $("mdp-ancien").hidden = !moi.motDePasse;
  f.ancien.required = moi.motDePasse;
  $("mdp-titre").textContent = moi.motDePasse ? "Mot de passe" : "Choisis un mot de passe";
  $("mdp-aide").textContent = moi.motDePasse
    ? "C'est le mot de passe à utiliser dans le launcher."
    : "Ton compte n'a pas encore de mot de passe : choisis-en un pour te connecter dans le launcher.";
  if (params.get("bienvenue")) message(f, "Bienvenue sur SparnaCraft ! Choisis un mot de passe pour le launcher.", true);

  afficherLiens(params);
};

async function afficherLiens(params) {
  const panneau = $("panneau-liens");
  if (!fournisseursActifs) {
    try {
      fournisseursActifs = (await api("GET", "/api/oauth")).fournisseurs.map((x) => x.id);
    } catch {
      fournisseursActifs = [];
    }
  }
  $("liste-liens").replaceChildren(
    ...Object.keys(NOMS_FOURNISSEURS).map((f) => {
      const lie = (moi.liens || []).includes(f);
      const actif = fournisseursActifs.includes(f);
      const action = lie
        ? bouton("Délier", "secondaire", async () => {
            try {
              await api("POST", "/api/oauth/delier", { fournisseur: f });
              await chargerMoi();
              afficherLiens(new URLSearchParams());
              message(panneau, `${NOMS_FOURNISSEURS[f]} n'est plus lié.`, true);
            } catch (e) {
              message(panneau, e.message);
            }
          })
        : bouton(actif ? "Lier" : "Bientôt", "secondaire", async () => {
            try {
              const r = await api("POST", "/api/oauth/lier", { fournisseur: f });
              location.href = r.url;
            } catch (e) {
              message(panneau, e.message);
            }
          });
      if (!lie && !actif) action.disabled = true;
      return ligne(NOMS_FOURNISSEURS[f], lie ? "Lié à ton compte" : "Non lié", [action]);
    })
  );
  if (params.get("lie")) message(panneau, `${NOMS_FOURNISSEURS[params.get("lie")] || "Le compte"} est maintenant lié.`, true);
  if (params.get("erreur")) message(panneau, params.get("erreur"));
}

$("form-mdp").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  occupe(f, true);
  message(f, "");
  try {
    await api("POST", "/api/motdepasse", { ancien: f.ancien.value, nouveau: f.nouveau.value });
    f.reset();
    await chargerMoi();
    RENDUS.parametres(new URLSearchParams("onglet=comptes"));
    message(f, "Mot de passe enregistré. Tes autres sessions ont été déconnectées.", true);
  } catch (e) {
    message(f, e.message);
  } finally {
    occupe(f, false);
  }
});

$("param-animations").addEventListener("change", (ev) => {
  localStorage.setItem(CLE_CALME, ev.target.checked ? "1" : "0");
  document.documentElement.classList.toggle("calme", ev.target.checked);
});

// ───────────────────────── Démarrage ─────────────────────────

(async () => {
  try {
    infosSite = await api("GET", "/api/site");
    if (infosSite.discord) {
      document.querySelectorAll("[data-discord]").forEach((a) => (a.href = infosSite.discord));

    }
  } catch {
    infosSite = null;
  }
  await connexionParCode();
  await chargerMoi();
  afficher();
})();