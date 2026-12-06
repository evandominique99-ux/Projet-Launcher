// Site SparnaCraft : le menu « Communauté » (Articles, Carte, Top, Joueurs). Chargé après app.js,
// dont il reprend les outils ($, api, el, RENDUS, moi, dessinerTete, studio, habiller, apiAdmin).
// Tout ce qui vient du serveur est écrit avec textContent : jamais de HTML venu d'ailleurs.
"use strict";
// tout est dans une portée à part : aucun nom ne se mélange avec ceux d'app.js
(() => {

// ───────────────────────── Le menu déroulant ─────────────────────────

(() => {
  const menu = $("menu-communaute");
  const bouton = $("bouton-communaute");
  const ouvrir = (oui) => {
    menu.classList.toggle("ouvert", oui);
    bouton.setAttribute("aria-expanded", String(oui));
  };
  // un clic ouvre le menu (sans changer de page) ; un 2e clic va aux articles
  // (sur petit écran, les 4 pages sont déjà listées dans le menu : le clic mène aux articles)
  bouton.addEventListener("click", (ev) => {
    if (!menu.classList.contains("ouvert") && matchMedia("(min-width: 981px)").matches) {
      ev.preventDefault();
      ev.stopPropagation();
      $("deroulant").classList.remove("ouvert");
      ouvrir(true);
    }
  });
  // au survol sur ordinateur
  const survol = matchMedia("(hover: hover) and (min-width: 900px)");
  let minuterie;
  menu.addEventListener("pointerenter", () => survol.matches && (clearTimeout(minuterie), ouvrir(true)));
  menu.addEventListener("pointerleave", () => survol.matches && (minuterie = setTimeout(() => ouvrir(false), 180)));
  menu.querySelectorAll(".deroulant-communaute a").forEach((a) => a.addEventListener("click", () => ouvrir(false)));
})();

// ───────────────────────── Outils ─────────────────────────

const RARETES_COM = { commun: "Commun", rare: "Rare", epique: "Épique", legendaire: "Légendaire", mythique: "Mythique" };
const CATEGORIES_ARTICLE = { annonce: "Annonce", "mise-a-jour": "Mise à jour", evenement: "Événement", guide: "Guide", communaute: "Communauté" };
const STATUTS = { en_jeu: "En jeu", en_ligne: "Sur le launcher", hors_ligne: "Hors ligne" };

const nombre = (n) => Number(n || 0).toLocaleString("fr-FR");
const dateLongue = (t) => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
function depuis(t) {
  if (!t) return "jamais";
  const j = Math.floor((Date.now() - t) / 86400000);
  if (j < 1) return "aujourd'hui";
  if (j === 1) return "hier";
  if (j < 30) return `il y a ${j} jours`;
  if (j < 365) return `il y a ${Math.floor(j / 30)} mois`;
  return `il y a ${Math.floor(j / 365)} an${j >= 730 ? "s" : ""}`;
}
const dureeJeu = (min) => (min < 60 ? `${min} min` : `${nombre(Math.floor(min / 60))} h ${min % 60 ? String(min % 60).padStart(2, "0") : ""}`.trim());

/** Une tête de joueur (8 × 8 agrandie en pixels nets). */
function tete(url, taille = 40) {
  const t = el("canvas", "tete-joueur");
  t.width = t.height = 8;
  t.style.width = t.style.height = taille + "px";
  dessinerTete(t, url || "/steve.png");
  return t;
}
const pastilleStatut = (statut) => {
  const s = el("span", "statut-point " + (statut || "hors_ligne"));
  s.title = STATUTS[statut] || STATUTS.hors_ligne;
  return s;
};

// ───────────────────────── Articles ─────────────────────────

let cacheArticles = null;
async function chargerArticles() {
  if (!cacheArticles) cacheArticles = (await api("GET", "/api/articles")).articles;
  return cacheArticles;
}

/** Le texte d'un article en paragraphes : ligne vide = paragraphe, « ## » = intertitre, « - » = liste. */
function texteArticle(texte) {
  const corps = el("div", "article-texte");
  for (const bloc of texte.split(/\n\s*\n/)) {
    const lignes = bloc.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lignes.length) continue;
    // un bloc en 3D (coffres, modèles, cosmétiques, recette, image, bouton) : site/articles3d.js
    if (lignes.length === 1 && lignes[0].startsWith("[") && window.blocArticle) {
      const b = window.blocArticle(lignes[0]);
      if (b) { corps.append(b); continue; }
    }
    if (lignes[0].startsWith("## ")) {
      corps.append(el("h3", null, lignes.shift().slice(3)));
      if (!lignes.length) continue;
    }
    if (lignes.every((l) => l.startsWith("- "))) {
      const ul = el("ul");
      lignes.forEach((l) => ul.append(el("li", null, l.slice(2))));
      corps.append(ul);
    } else corps.append(el("p", null, lignes.join(" ")));
  }
  return corps;
}

/** Le bandeau de la saison (au-dessus du podium des classements du mois) : la fin, les 3 récompenses,
 *  le barème, et les podiums des saisons passées (sous la liste). */
async function bandeauSaison(montrer) {
  document.querySelectorAll(".saison-bandeau, .saisons-passees").forEach((e) => e.remove());
  if (!montrer) return;
  let s;
  try {
    s = await api("GET", "/api/saison");
  } catch {
    return;
  }
  const b = el("div", "saison-bandeau");
  const gauche = el("div");
  const reste = Math.max(0, s.fin - Date.now());
  const j = Math.floor(reste / 86400000);
  const h = Math.floor((reste % 86400000) / 3600000);
  gauche.append(el("p", "sur-titre", "SAISON EN COURS"), el("h2", null, "Saison " + s.nom), el("p", "saison-compte", `Fin dans ${j} j ${h} h`));
  if (s.moi) gauche.append(el("p", "sous", s.moi.rang ? `Tu es ${s.moi.rang}${s.moi.rang === 1 ? "er" : "e"} avec ${nombre(s.moi.points)} points.` : "Joue, vote et ouvre des coffres pour entrer au classement !"));
  gauche.append(el("p", "saison-bareme", "Points de saison : " + s.bareme));
  const droite = el("div", "saison-recompenses");
  const medailles = ["🥇", "🥈", "🥉"];
  for (const r of s.recompenses) {
    const lots = r.lots || (r.cosmetique ? [{ type: "cosmetique", cosmetique: r.cosmetique, texte: r.cosmetique.nom }] : []);
    if (!lots.length) continue;
    const c = el("div", `saison-recompense r${r.rang}` + (r.cosmetique ? ` rarete-${r.cosmetique.rarete}` : " sans-cosmetique"));
    c.append(el("span", "medaille-rang", medailles[r.rang - 1]));
    if (r.cosmetique) {
      const t = el("canvas");
      t.width = 64;
      t.height = 72;
      dessinerVignette(t, r.cosmetique);
      c.title = r.cosmetique.description;
      c.append(t, el("b", null, r.cosmetique.nom));
    }
    // les autres récompenses de la place : jetons, coffres, tours, avantages
    const premier = lots.findIndex((l) => l.type === "cosmetique" && l.cosmetique);
    const autres = lots.filter((l, i) => !(r.cosmetique && i === premier));
    if (autres.length) {
      const ul = el("ul", "saison-lots");
      for (const l of autres) ul.append(el("li", null, `${l.icone || "•"} ${l.texte}`));
      c.append(ul);
    }
    c.append(el("small", null, `${r.rang === 1 ? "1er" : r.rang + "e"} du mois · exclusif`));
    droite.append(c);
  }
  b.append(gauche, droite);
  $("top-podium").before(b);
  if (s.precedentes.length) {
    const p = el("div", "saisons-passees panneau");
    p.append(el("h3", null, "Les podiums des saisons passées"));
    for (const x of s.precedentes) {
      const ligne = el("div", "saison-passee");
      ligne.append(el("b", null, x.nom), ...x.podium.map((j) => {
        const a = el("a", "badge-saison r" + j.rang, `${medailles[j.rang - 1]} ${j.name}`);
        a.href = "#joueurs?p=" + encodeURIComponent(j.name);
        return a;
      }));
      p.append(ligne);
    }
    $("top-liste").after(p);
  }
}

/** Le fil d'activité : ce qui vient de se passer sur le serveur. */
const ICONES_FIL = { nouveau: "👋", succes: "🏆", cosmetique: "✨", coffre: "🎁", saison: "👑", parrainage: "🤝", "gros-lot": "🎰", secret: "🥚" };
async function filActivite() {
  let d;
  try {
    d = await api("GET", "/api/communaute/activite");
  } catch {
    return null;
  }
  if (!d.activite.length) return null;
  const bloc = el("section", "fil-activite");
  bloc.append(el("h2", null, "En direct sur SparnaCraft"));
  const liste = el("div", "fil-liste");
  d.activite.slice(0, 15).forEach((a, i) => {
    const l = el("div", "fil-ligne" + (a.rarete ? " rarete-" + a.rarete : ""));
    l.style.setProperty("--i", i);
    const qui = el("a", null, a.pseudo || "Quelqu'un");
    qui.href = "#joueurs?p=" + encodeURIComponent(a.pseudo || "");
    const texte = el("span");
    texte.append(qui, document.createTextNode(" " + a.texte));
    l.append(el("span", "fil-ico", ICONES_FIL[a.type] || "•"), texte, el("small", null, depuis(a.quand)));
    liste.append(l);
  });
  bloc.append(liste);
  return bloc;
}

RENDUS.articles = async (params) => {
  const zone = $("articles-contenu");
  zone.replaceChildren(el("p", "chargement", "Chargement…"));
  let liste;
  try {
    liste = await chargerArticles();
  } catch (e) {
    return zone.replaceChildren(el("p", "message", e.message));
  }
  const choisi = params.get("a") && liste.find((a) => a.id === params.get("a"));
  if (choisi) {
    const art = el("article", "article-plein panneau");
    const retour = el("a", "retour", "← Tous les articles");
    retour.href = "#articles";
    const meta = el("p", "article-meta");
    meta.append(el("span", "article-cat " + choisi.categorie, CATEGORIES_ARTICLE[choisi.categorie] || "Annonce"), document.createTextNode(" " + dateLongue(choisi.date)));
    art.append(retour);
    // la bannière : les modèles 3D de la couverture, en grand
    if (choisi.couverture && choisi.couverture.length && window.couvertureArticle) {
      const b = couvertureArticle(choisi.couverture);
      b.classList.add("entete");
      art.append(b);
    }
    art.append(meta, el("h2", null, choisi.titre), texteArticle(choisi.texte));
    return zone.replaceChildren(art);
  }
  if (!liste.length) return zone.replaceChildren(el("p", "vide", "Pas encore d'article : reviens bientôt !"));
  const grille = el("div", "articles-grille");
  liste.forEach((a, i) => {
    const carte = el("a", "carte-article" + (i === 0 ? " une" : "") + (a.epingle ? " epingle" : ""));
    carte.href = "#articles?a=" + encodeURIComponent(a.id);
    carte.style.setProperty("--i", i);
    const meta = el("p", "article-meta");
    meta.append(el("span", "article-cat " + a.categorie, CATEGORIES_ARTICLE[a.categorie] || "Annonce"), document.createTextNode(" " + dateLongue(a.date)));
    if (a.epingle) meta.append(el("span", "article-epingle", "Épinglé"));
    if (a.couverture && a.couverture.length && window.couvertureArticle) carte.append(couvertureArticle(a.couverture));
    carte.append(meta, el("h2", null, a.titre), el("p", "article-resume", a.resume), el("span", "article-lire", "Lire l'article →"));
    grille.append(carte);
  });
  zone.replaceChildren(grille);
  const fil = await filActivite();
  if (fil && !params.get("a")) zone.append(fil);
};

// ───────────────────────── Top ─────────────────────────

RENDUS.top = async (params) => {
  const type = params.get("type") || "saison";
  let d;
  try {
    d = await api("GET", "/api/communaute/top?type=" + encodeURIComponent(type));
  } catch (e) {
    return $("top-liste").replaceChildren(el("li", "vide", e.message));
  }
  // deux rangées : ce qui repart à zéro chaque mois (la saison), et ce qui compte depuis toujours
  const rangee = (periode, titre) => {
    const bloc = el("div", "top-periode");
    const nav = el("nav", "top-types");
    nav.append(
      ...d.types.filter((t) => t.periode === periode).map((t) => {
        const a = el("a", "top-type" + (t.id === d.type ? " actif" : ""), t.titre);
        a.href = "#top?type=" + t.id;
        return a;
      })
    );
    bloc.append(el("p", "top-periode-titre", titre), nav);
    return bloc;
  };
  const periodes = el("div", "top-periodes");
  periodes.append(rangee("mois", "CE MOIS-CI · REPART À ZÉRO LE 1ER"), rangee("toujours", "DEPUIS TOUJOURS"));
  $("top-types").replaceChildren(periodes);
  $("top-types").classList.remove("top-types");
  bandeauSaison(d.periode === "mois");
  const valeur = (j) => `${nombre(j.valeur)} ${d.unite}`;
  const lienJoueur = (j, cls) => {
    const a = el("a", cls);
    a.href = "#joueurs?p=" + encodeURIComponent(j.name);
    return a;
  };
  // le podium : 2e, 1er, 3e
  const podium = [d.joueurs[1], d.joueurs[0], d.joueurs[2]].filter(Boolean).map((j) => {
    const a = lienJoueur(j, "podium-place rang-" + j.rang);
    const socle = el("div", "podium-socle");
    socle.append(el("span", "podium-rang", String(j.rang)));
    const t = tete(j.skin, j.rang === 1 ? 84 : 64);
    if (j.rang === 1) a.append(el("span", "podium-couronne", "♛"));
    a.append(t, el("b", null, j.name), ...[window.badgeTitre && badgeTitre(j.titre, true)].filter(Boolean), el("span", "podium-valeur", valeur(j)), socle);
    return a;
  });
  $("top-podium").replaceChildren(...podium);
  const lignes = d.joueurs.slice(3).map((j) => {
    const li = el("li", "top-ligne");
    li.style.setProperty("--i", Math.min(j.rang, 20));
    const a = lienJoueur(j, "top-lien");
    a.append(el("span", "top-rang", "#" + j.rang), tete(j.skin, 32), (() => { const n = el("span", "top-nom", j.name); const b = window.badgeTitre && badgeTitre(j.titre, true); if (b) n.append(b); return n; })(), pastilleStatut(j.statut), el("span", "top-valeur", valeur(j)));
    li.append(a);
    return li;
  });
  if (!d.joueurs.length) lignes.push(el("li", "vide", "Personne n'est encore classé ici : sois le premier !"));
  else if (d.joueurs.length <= 3) lignes.push(el("li", "vide", "Le podium est encore ouvert à tous."));
  $("top-liste").replaceChildren(...lignes);
  // ma place, collée en bas de l'écran
  const zone = $("top-moi");
  zone.hidden = !d.moi;
  if (d.moi) {
    zone.replaceChildren(
      tete(moi && moi.skin ? moi.skin.url : null, 32),
      el("span", null, d.moi.rang ? `Ta place : #${d.moi.rang} sur ${nombre(d.total)}` : "Tu n'es pas encore classé ici"),
      el("b", null, `${nombre(d.moi.valeur)} ${d.unite}`)
    );
  }
};

// ───────────────────────── Joueurs : recherche et profil ─────────────────────────

let minuterieRecherche;
async function chercherJoueurs() {
  const q = $("joueurs-q").value.trim();
  let d;
  try {
    d = await api("GET", "/api/communaute/joueurs?q=" + encodeURIComponent(q));
  } catch (e) {
    return $("joueurs-grille").replaceChildren(el("p", "message", e.message));
  }
  $("joueurs-compte").textContent = q ? `${d.joueurs.length} résultat${d.joueurs.length > 1 ? "s" : ""}` : `${nombre(d.total)} joueurs`;
  $("joueurs-grille").replaceChildren(
    ...d.joueurs.map((j, i) => {
      const a = el("a", "carte-joueur");
      a.href = "#joueurs?p=" + encodeURIComponent(j.name);
      a.style.setProperty("--i", i);
      const t = el("div", "carte-joueur-tete");
      t.append(tete(j.skin, 56), pastilleStatut(j.statut));
      a.append(t, el("b", null, j.name), ...[window.badgeTitre && badgeTitre(j.titre, true)].filter(Boolean), el("small", null, STATUTS[j.statut] || STATUTS.hors_ligne));
      return a;
    }),
    ...(d.joueurs.length ? [] : [el("p", "vide", q ? `Aucun joueur ne s'appelle « ${q} ».` : "Aucun joueur pour l'instant.")])
  );
}
$("joueurs-q").addEventListener("input", () => {
  clearTimeout(minuterieRecherche);
  minuterieRecherche = setTimeout(chercherJoueurs, 200);
});
$("joueurs-form").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const premier = $("joueurs-grille").querySelector("a");
  if (premier) location.hash = premier.getAttribute("href");
});

RENDUS.joueurs = async (params) => {
  const pseudo = params.get("p");
  $("joueurs-recherche-zone").hidden = !!pseudo;
  $("profil-public").hidden = !pseudo;
  $("joueurs-titre").textContent = pseudo ? pseudo : "Les joueurs";
  $("joueurs-sous").hidden = !!pseudo;
  if (!pseudo) return chercherJoueurs();
  const zone = $("profil-public");
  zone.replaceChildren(el("p", "chargement", "Chargement du profil…"));
  let p;
  try {
    p = await api("GET", "/api/communaute/joueur?pseudo=" + encodeURIComponent(pseudo));
  } catch (e) {
    const retour = el("a", "retour", "← Chercher un autre joueur");
    retour.href = "#joueurs";
    return zone.replaceChildren(retour, el("p", "message", e.message));
  }
  $("joueurs-titre").textContent = "Profil de " + p.name;
  zone.replaceChildren(profilPublic(p));
  // le personnage en 3D, avec ce qu'il porte
  try {
    studio("profil-studio").definir(habiller({ skin: p.skin, fin: p.fin, cape: p.porte.cape ? p.porte.cape.url : null }, p.porte));
  } catch (e) {
    console.warn(e);
  }
};

function profilPublic(p) {
  const racine = el("div", "profil-public");
  const retour = el("a", "retour", "← Tous les joueurs");
  retour.href = "#joueurs";

  // à gauche : le personnage ; à droite : l'identité, les actions, les stats
  const gauche = el("div", "profil-gauche");
  // le studio est recréé à chaque profil (l'ancien est retiré de la page)
  delete studios["profil-studio"];
  const scene = el("div", "panneau studio-panneau profil-scene");
  scene.id = "profil-studio";
  gauche.append(scene);

  const droite = el("div", "profil-droite");
  const identite = el("div", "profil-identite panneau");
  const nom = el("div", "profil-nom");
  nom.append(tete(p.skin, 48));
  const bloc = el("div");
  const statut = el("p", "profil-statut");
  statut.append(pastilleStatut(p.statut), document.createTextNode(" " + (STATUTS[p.statut] || STATUTS.hors_ligne) + (p.detail ? " · " + p.detail : "")));
  bloc.append(el("h2", null, p.name), ...[window.badgeTitre && p.succes && badgeTitre(p.succes.titre)].filter(Boolean), statut, el("p", "profil-depuis", `Membre depuis le ${dateLongue(p.inscription)}` + (p.derniereConnexion ? ` · vu ${depuis(p.derniereConnexion)}` : "")));
  nom.append(bloc);
  identite.append(nom, actionsProfil(p));

  const tuiles = el("div", "profil-tuiles");
  const tuile = (valeur, legende, cls = "") => {
    const t = el("div", "tuile " + cls);
    t.append(el("b", null, valeur), el("span", null, legende));
    return t;
  };
  tuiles.append(
    tuile(dureeJeu(p.tempsJeuMin), "de jeu"),
    tuile(`${p.serie} 🔥`, p.serieRecord > p.serie ? `jours d'affilée (record ${p.serieRecord})` : "jours d'affilée", p.serie >= 3 ? "chaude" : ""),
    tuile(nombre(p.votes), "votes"),
    tuile(nombre(p.jetons), "jetons"),
    tuile(nombre(p.cosmetiques), "cosmétiques"),
    tuile(nombre(p.collection), "pts de collection"),
    tuile(nombre(p.amis), "amis"),
    tuile(nombre(p.parties), "parties")
  );

  // ses meilleurs rangs
  const noms = { saison: "Saison", "temps-mois": "Temps du mois", "coffres-mois": "Coffres du mois", succes: "Succès", temps: "Temps de jeu", serie: "Série", jetons: "Jetons", votes: "Votes", "votes-mois": "Votes du mois", cosmetiques: "Cosmétiques", collection: "Collection", amis: "Amis", parties: "Parties", parrainages: "Parrainages", "parrainages-mois": "Parrainages du mois" };
  const rangs = Object.entries(p.rangs).filter(([, r]) => r && r <= 50).sort((a, b) => a[1] - b[1]).slice(0, 4);
  const badges = el("div", "profil-rangs");
  for (const [id, r] of rangs) {
    const a = el("a", "badge-rang" + (r <= 3 ? " podium-" + r : ""));
    a.href = "#top?type=" + id;
    a.append(el("b", null, "#" + r), document.createTextNode(" " + noms[id]));
    badges.append(a);
  }

  const vitrine = el("div", "profil-vitrine panneau");
  vitrine.append(el("h3", null, "Vitrine"));
  if (p.vitrine.length) {
    const liste = el("div", "vitrine-liste");
    p.vitrine.forEach((c) => {
      const puce = el("span", "puce-rarete rarete-" + c.rarete, c.nom);
      puce.title = RARETES_COM[c.rarete] || "";
      liste.append(puce);
    });
    vitrine.append(liste);
  } else vitrine.append(el("p", "vide", "Pas encore de cosmétique rare."));

  droite.append(identite);
  // les 3 succès qu'il a épinglés, en grand, juste sous son nom
  const epingles = (p.succes && p.succes.epingles) || [];
  if (epingles.length && window.medailleSvg) {
    const bloc = el("div", "profil-epingles");
    const nomsPalier = { bronze: "Bronze", argent: "Argent", or: "Or", platine: "Platine", legendaire: "Légendaire" };
    epingles.forEach((s, i) => {
      const c = el("div", "profil-epingle palier-" + s.palier);
      c.style.setProperty("--i", i);
      c.title = s.desc;
      c.append(medailleSvg(s.palier, "obtenu"), el("b", null, s.nom), el("small", null, `${nomsPalier[s.palier] || ""} · ${dateLongue(s.obtenu)}`));
      bloc.append(c);
    });
    droite.append(bloc);
  }
  droite.append(tuiles);
  if (rangs.length) droite.append(badges);
  droite.append(vitrine);
  // ses succès les plus prestigieux, et ses podiums de saison
  if (p.succes) {
    const bloc = el("div", "profil-vitrine panneau");
    bloc.append(el("h3", null, `Succès · ${p.succes.obtenus} / ${p.succes.total}`));
    const l = el("div", "profil-succes");
    if (p.saisons && p.saisons.length) for (const s of p.saisons.slice(-4).reverse()) l.append(el("span", "badge-saison r" + s.rang, `${["🥇", "🥈", "🥉"][s.rang - 1]} ${s.rang === 1 ? "Champion" : s.rang + "e"} · ${s.nom}`));
    for (const s of p.succes.vitrine) l.append(el("span", "badge-succes palier-" + s.palier, s.nom));
    if (!l.children.length) l.append(el("p", "vide", "Pas encore de succès."));
    bloc.append(l);
    droite.append(bloc);
  }
  const corps = el("div", "profil-corps");
  corps.append(gauche, droite);
  racine.append(retour, corps);
  return racine;
}

/** Les boutons du profil selon notre relation : ami, demande, troc, ou se connecter. */
function actionsProfil(p) {
  const zone = el("div", "profil-actions");
  const msg = el("p", "message");
  const bouton = (texte, cls, action) => {
    const b = el("button", "bouton " + cls, texte);
    b.type = "button";
    b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await action();
        RENDUS.joueurs(new URLSearchParams("p=" + encodeURIComponent(p.name)));
      } catch (e) {
        msg.textContent = e.message;
        b.disabled = false;
      }
    });
    return b;
  };
  if (!p.relation) {
    const a = el("a", "bouton", "Connecte-toi pour l'ajouter en ami");
    a.href = "#connexion";
    zone.append(a);
  } else if (p.relation === "moi") {
    const a = el("a", "bouton secondaire", "Modifier mon skin et mes cosmétiques");
    a.href = "#cosmetiques";
    zone.append(a);
  } else {
    if (p.relation === "aucune") zone.append(bouton("Ajouter en ami", "", () => api("POST", "/api/amis/demande", { pseudo: p.name })));
    if (p.relation === "recue") zone.append(bouton("Accepter sa demande d'ami", "", () => api("POST", "/api/amis/accepter", { id: p.id })));
    if (p.relation === "envoyee") zone.append(bouton("Demande envoyée · annuler", "secondaire", () => api("POST", "/api/amis/refuser", { id: p.id })));
    if (p.relation === "ami") {
      zone.append(el("span", "deja-ami", "✓ Vous êtes amis"));
      zone.append(bouton("Retirer", "secondaire petit", () => (confirm(`Retirer ${p.name} de tes amis ?`) ? api("POST", "/api/amis/retirer", { id: p.id }) : Promise.reject(new Error("")))));
    }
    const troc = el("a", "bouton secondaire", "Proposer un troc");
    troc.href = "#troc?avec=" + encodeURIComponent(p.name);
    zone.append(troc);
  }
  zone.append(msg);
  return zone;
}

// ───────────────────────── Admin : les articles ─────────────────────────

/** Tous les articles, brouillons compris (l'espace admin seulement). */
async function listeArticlesAdmin() {
  afficherArticlesAdmin((await apiAdmin("/api/admin/articles", { liste: true })).articles);
}
function afficherArticlesAdmin(articles) {
  const zone = $("admin-articles");
  zone.replaceChildren(
    ...articles
      .slice()
      .sort((a, b) => b.date - a.date)
      .map((a) => {
        const ligne = el("div", "admin-article-item");
        ligne.append(el("b", null, a.titre), el("small", null, `${CATEGORIES_ARTICLE[a.categorie] || ""} · ${dateLongue(a.date)}${a.brouillon ? " · brouillon" : ""}${a.epingle ? " · épinglé" : ""}`));
        const modifier = el("button", "bouton petit secondaire", "Modifier");
        modifier.type = "button";
        modifier.addEventListener("click", () => {
          const f = $("admin-article");
          f.id.value = a.id;
          f.titre.value = a.titre;
          f.categorie.value = a.categorie;
          f.resume.value = a.resume || "";
          f.texte.value = a.texte;
          f.epingle.checked = !!a.epingle;
          f.brouillon.checked = !!a.brouillon;
          f.scrollIntoView({ behavior: "smooth", block: "center" });
        });
        const suppr = el("button", "bouton petit secondaire", "Supprimer");
        suppr.type = "button";
        suppr.addEventListener("click", async () => {
          if (!confirm(`Supprimer l'article « ${a.titre} » ?`)) return;
          const r = await apiAdmin("/api/admin/articles", { supprimer: true, id: a.id });
          cacheArticles = null;
          afficherArticlesAdmin(r.articles);
        });
        ligne.append(modifier, suppr);
        return ligne;
      })
  );
}
$("admin-article").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  try {
    const r = await apiAdmin("/api/admin/articles", {
      id: f.id.value || undefined,
      titre: f.titre.value,
      categorie: f.categorie.value,
      resume: f.resume.value,
      texte: f.texte.value,
      epingle: f.epingle.checked,
      brouillon: f.brouillon.checked,
    });
    cacheArticles = null;
    f.reset();
    f.id.value = "";
    afficherArticlesAdmin(r.articles);
    message($("admin-message"), "Article publié.", true);
  } catch (e) {
    message($("admin-message"), e.message);
  }
});
$("admin-article").addEventListener("reset", () => setTimeout(() => ($("admin-article").id.value = ""), 0));
// quand l'espace admin s'ouvre, on charge aussi les articles
const ouvrirAdminAvantCommunaute = ouvrirAdmin;
ouvrirAdmin = async (...args) => {
  const r = await ouvrirAdminAvantCommunaute(...args);
  if (!$("admin-contenu").hidden) listeArticlesAdmin().catch(() => {});
  return r;
};
})();
