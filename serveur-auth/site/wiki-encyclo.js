/* Wiki SparnaCraft : l'encyclopédie des objets (page « Objets du jeu »). Un onglet par mod, une
   scène 3D en tête, une recherche instantanée (français ou anglais, sans se soucier des accents),
   les chapitres avec leurs objets en 3D, et une fiche détaillée qu'on fait tourner à la souris.
   Données : wiki-objets.js ; modèles et rendu : wiki3d.js. */
(function () {
  "use strict";

  const el = (tag, cls, texte) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (texte != null) e.textContent = texte;
    return e;
  };
  const normaliser = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’'`\-_.()]/g, " ").replace(/\s+/g, " ").trim();
  const reduit = () => (typeof calme === "function" ? calme() : matchMedia("(prefers-reduced-motion: reduce)").matches);

  let vues = [];
  const oublierVues = () => { vues.forEach((v) => v.arreter()); vues = []; };

  /** Le nom, avec les mots cherchés surlignés (texte sûr : on ne passe jamais par innerHTML). */
  function surligner(cible, texte, mots) {
    cible.replaceChildren();
    if (!mots.length) { cible.textContent = texte; return; }
    const norm = normaliser(texte);
    // la normalisation garde la longueur caractère pour caractère, sauf les espaces fusionnés : on
    // repère les zones sur une version qui garde les longueurs
    const plat = texte.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’'`\-_.()]/g, " ");
    const marques = new Array(texte.length).fill(false);
    for (const m of mots) {
      let i = plat.indexOf(m);
      while (i >= 0) { for (let k = i; k < i + m.length && k < texte.length; k++) marques[k] = true; i = plat.indexOf(m, i + 1); }
    }
    let i = 0;
    while (i < texte.length) {
      const dans = marques[i];
      let j = i;
      while (j < texte.length && marques[j] === dans) j++;
      const morceau = texte.slice(i, j);
      cible.append(dans ? el("mark", null, morceau) : document.createTextNode(morceau));
      i = j;
    }
    return norm;
  }

  // ───────────── vignettes 3D paresseuses ─────────────
  const observateur3d = new IntersectionObserver(
    (entrees) => {
      for (const e of entrees) {
        if (!e.isIntersecting) continue;
        observateur3d.unobserve(e.target);
        const carte = e.target;
        const toile = carte.querySelector("canvas");
        try {
          const v = new WIKI3D.Vue(toile, carte.dataset.modele);
          carte._vue = v;
          vues.push(v);
          carte.classList.add("prete");
        } catch (err) {
          console.warn("modèle 3D", carte.dataset.modele, err);
        }
      }
    },
    { rootMargin: "200px" }
  );

  function carteObjet(o, chap, i, ouvrir) {
    const b = el("button", "carte-objet");
    b.type = "button";
    b.dataset.id = o.id;
    b.dataset.modele = o.modele || o.id;
    b.style.setProperty("--i", i);
    const scene = el("div", "carte-objet-scene");
    scene.append(el("span", "carte-objet-halo"), el("canvas"));
    const nom = el("span", "carte-objet-nom", o.fr);
    const en = el("span", "carte-objet-en", `(${o.en})`);
    b.append(scene, nom, en, el("span", "carte-objet-chap", chap.titre));
    b.setAttribute("aria-label", `${o.fr} (${o.en})`);
    b.addEventListener("click", () => ouvrir(o.id, b));
    b.addEventListener("pointerenter", () => b._vue && b._vue.survoler(true));
    b.addEventListener("pointerleave", () => {
      b._vue && b._vue.survoler(false);
      b.style.removeProperty("--rx");
      b.style.removeProperty("--ry");
    });
    // inclinaison 3D qui suit la souris, et reflet
    b.addEventListener("pointermove", (e) => {
      if (reduit()) return;
      const r = b.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      b.style.setProperty("--rx", `${(-y * 10).toFixed(2)}deg`);
      b.style.setProperty("--ry", `${(x * 12).toFixed(2)}deg`);
      b.style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(1)}%`);
      b.style.setProperty("--my", `${((y + 0.5) * 100).toFixed(1)}%`);
    });
    observateur3d.observe(b);
    return b;
  }

  // ───────────── les recettes en images ─────────────
  // le nom d'un objet (Create ou vanilla), pour les infobulles
  let noms = null;
  function nomDe(id) {
    if (!noms) {
      noms = new Map();
      for (const m of window.WIKI_MODS || []) for (const c of m.chapitres) for (const o of c.objets) noms.set(o.id, [o.fr, o.en]);
      for (const [k, v] of Object.entries(window.WIKI_VANILLE || {})) noms.set(k, v);
      noms.set(OEUF.id, [OEUF.fr, OEUF.en]);
    }
    return noms.get(id) || [id, id];
  }
  // quelle machine dessiner pour chaque type de recette, et son libellé
  const MACHINES = {
    melange: ["melangeur", "Mélange (mélangeur + bassin)"],
    compactage: ["presse", "Compactage (presse + bassin)"],
    pressage: ["presse", "Pressage (presse mécanique)"],
    concassage: ["roue-concassage", "Concassage (roues de concassage)"],
    meule: ["meule", "Broyage (meule)"],
    lavage: ["ventilateur", "Lavage (ventilateur + eau)"],
    fonte: ["ventilateur", "Fonte (four, ou ventilateur + lave)"],
    fumage: ["ventilateur", "Fumage (ventilateur + feu)"],
    hantise: ["ventilateur", "Hantise (ventilateur + feu d'âme)"],
    remplissage: ["verseur", "Remplissage (verseur)"],
    vidage: ["evier-objets", "Vidage (évier d'objets)"],
    coupe: ["scie", "Découpe (scie)"],
    polissage: ["deployeur", "Polissage (papier de verre, ou déployeur)"],
  };
  /** L'objet secret du wiki (un easter egg du site, voir site/secrets.js). */
  const OEUF = {
    id: "oeuf-mecanique", fr: "Œuf mécanique", en: "Mechanical Egg",
    role: "Un œuf de Pâques en laiton et en quartz, avec son petit engrenage qui tourne tout seul. Il n'existe pas dans Create : tu viens de trouver un des secrets du site SparnaCraft !",
    utilisation: ["Garde-le précieusement : il ne sert à rien, et c'est très bien comme ça.", "Il y a d'autres secrets cachés sur le site. Les indices sont dans ton onglet Succès → Secrets du site."],
    astuces: ["Les engrenages, la lune, les étoiles… tout ce qui brille sur ce site mérite qu'on s'y attarde."],
    ou: "Nulle part en jeu. Seulement ici, pour ceux qui cherchent.",
    craft: [{ t: "atelier", g: [" L ", "LTL", " E "], k: { L: "lingot-laiton", T: "tube-electrons", E: "engrenage" }, n: 1 }],
  };
  const CHALEUR = { chauffe: "Chauffé (brûleur à blaze)", surchauffe: "Surchauffé (gâteau de blaze)" };

  // ── l'infobulle « comme en jeu » (fond violet sombre, liseré violet, nom du mod en bleu) ──
  let bulle = null;
  function montrerBulle(c, id) {
    if (!bulle) { bulle = el("div", "bulle-mc"); bulle.setAttribute("role", "tooltip"); }
    // dans une fiche ouverte (dialog modal), la bulle doit vivre dans le dialog pour passer devant
    const hote = c.closest("dialog") || document.body;
    if (bulle.parentNode !== hote) hote.append(bulle);
    const [fr, en] = nomDe(id);
    const vanille = id.startsWith("v:");
    bulle.replaceChildren(el("b", null, fr));
    if (en !== fr) bulle.append(el("span", "bulle-en", en));
    bulle.append(el("i", "bulle-mod", vanille ? "Minecraft" : "Create"));
    if (c.tagName === "BUTTON") bulle.append(el("span", "bulle-clic", "Clic : ouvrir sa fiche"));
    bulle.hidden = false;
    const r = c.getBoundingClientRect(), h = hote.getBoundingClientRect();
    const base = hote === document.body ? { left: 0, top: 0 } : h;
    bulle.style.left = `${r.right - base.left + 8}px`;
    bulle.style.top = `${r.top - base.top - 6}px`;
    // ne pas sortir de l'écran à droite
    requestAnimationFrame(() => {
      const b = bulle.getBoundingClientRect();
      if (b.right > innerWidth - 8) bulle.style.left = `${r.left - base.left - b.width - 8}px`;
    });
  }
  const cacherBulle = () => { if (bulle) bulle.hidden = true; };

  /** Un emplacement d'objet (case d'inventaire) : icône 3D, nombre, chance ; tout objet ouvre sa fiche au clic. */
  function emplacement(entree, courant, ouvrir, grand) {
    const [id, n, chance] = Array.isArray(entree) ? entree : [entree, 1];
    const cliquable = !!id && id !== courant;
    const c = el(cliquable ? "button" : "span", "case-recette" + (grand ? " grande" : "") + (id ? "" : " case-vide"));
    if (cliquable) { c.type = "button"; c.addEventListener("click", (e) => { e.stopPropagation(); cacherBulle(); ouvrir(id, null, courant); }); }
    if (!id) return c;
    const [fr, en] = nomDe(id);
    c.setAttribute("aria-label", fr === en ? fr : `${fr} (${en})`);
    c.addEventListener("pointerenter", () => montrerBulle(c, id));
    c.addEventListener("pointerleave", cacherBulle);
    c.addEventListener("focus", () => montrerBulle(c, id));
    c.addEventListener("blur", cacherBulle);
    const img = el("img");
    img.alt = "";
    img.decoding = "async";
    try { img.src = WIKI3D.icone(id, 72); } catch (err) { console.warn("icône", id, err); }
    c.append(img);
    if (n > 1) c.append(el("b", "case-nombre", String(n)));
    if (chance && chance < 100) c.append(el("i", "case-chance", `${chance} %`));
    return c;
  }
  /** La flèche de progression de l'interface du jeu (en pixels), avec un libellé dessous. */
  const fleche = (texte) => {
    const f = el("span", "recette-fleche");
    f.append(el("span", "fleche-mc"));
    if (texte) f.append(el("small", null, texte));
    return f;
  };
  /** Numérote les cases pour qu'elles se remplissent l'une après l'autre. */
  const numeroter = (boite) => boite.querySelectorAll(".case-recette").forEach((c, i) => c.style.setProperty("--i", i));

  /** Une recette, dessinée selon son type (voir le format en tête de wiki-objets.js). */
  function recette(r, courant, ouvrir) {
    const boite = el("div", "recette gui-mc");
    const titre = el("p", "recette-type");
    const corps = el("div", "recette-corps");
    boite.append(titre, corps);
    const poste = (id, texte) => {
      // l'en-tête : la petite icône du poste de travail et son nom, comme dans JEI
      const i = el("img", "poste-mc");
      i.alt = "";
      try { i.src = WIKI3D.icone(id, 40); } catch {}
      titre.append(i, el("span", null, texte));
    };
    if (r.t === "atelier" || r.t === "sans-forme") {
      boite.classList.add("etabli-mc");
      poste("v:table-craft", r.t === "atelier" ? "Établi" : "Établi · sans forme");
      const g = el("div", "grille-recette");
      if (r.t === "atelier") {
        // une recette plus petite que 3×3 est centrée dans la grille
        const dx = Math.floor((3 - Math.max(...r.g.map((l) => l.length))) / 2), dy = Math.floor((3 - r.g.length) / 2);
        for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const ch = (r.g[y - dy] || "")[x - dx]; g.append(emplacement(ch && ch !== " " ? r.k[ch] : null, courant, ouvrir)); }
      } else {
        for (let i = 0; i < 9; i++) g.append(emplacement(r.e[i] || null, courant, ouvrir));
        const sf = el("span", "sans-forme-mc", "⇄");
        sf.title = "Sans forme : les ingrédients peuvent être placés n'importe où dans la grille";
        boite.append(sf);
      }
      corps.append(g, fleche(), emplacement([courant, r.n || 1], courant, ouvrir, true));
    } else if (r.t === "application") {
      poste(Array.isArray(r.avec) ? r.avec[0] : r.avec, "Application · clic droit");
      corps.append(emplacement(r.sur, courant, ouvrir), el("span", "recette-plus", "+"), emplacement(r.avec, courant, ouvrir), fleche("clic droit"), emplacement([courant, r.n || 1], courant, ouvrir, true));
    } else if (MACHINES[r.t]) {
      const [machine, libelle] = MACHINES[r.t];
      poste(machine, libelle);
      const e = el("div", "rangee-recette");
      for (const x of r.e || []) e.append(emplacement(x, courant, ouvrir));
      const m = el("div", "recette-machine");
      m.append(emplacement(machine, courant, ouvrir));
      if (r.chaleur) m.append(el("span", "badge-chaleur" + (r.chaleur === "surchauffe" ? " fort" : ""), CHALEUR[r.chaleur] || r.chaleur));
      const s = el("div", "rangee-recette");
      for (const x of r.s || []) s.append(emplacement(x, courant, ouvrir, true));
      corps.append(e, fleche(), m, fleche(), s);
    } else if (r.t === "assemblage") {
      poste("deployeur", `Assemblage séquencé · ${r.boucles || 1} passage${(r.boucles || 1) > 1 ? "s" : ""}`);
      const etapes = el("div", "recette-etapes");
      for (const [machine, objet] of r.etapes) {
        const et = el("div", "recette-etape");
        et.append(emplacement(machine, courant, ouvrir), el("span", "recette-plus", "+"), emplacement(objet, courant, ouvrir));
        etapes.append(et);
      }
      corps.append(emplacement(r.base, courant, ouvrir), fleche(), etapes, fleche(`× ${r.boucles || 1}`), emplacement(r.s, courant, ouvrir, true));
    } else {
      boite.classList.add("texte-mc");
      titre.append(el("span", null, "Comment l'obtenir"));
      corps.append(el("p", "recette-texte", r.x || ""));
    }
    numeroter(boite);
    return boite;
  }

  // ── index inverse : qui sert à fabriquer quoi ──
  let usages = null;
  /** Les objets fabriqués avec `id` (comme la touche U de JEI). */
  function usagesDe(id) {
    if (!usages) {
      usages = new Map();
      const ajout = (ing, prod) => {
        if (!ing || !prod || ing === prod) return;
        if (!usages.has(ing)) usages.set(ing, new Set());
        usages.get(ing).add(prod);
      };
      const idDe = (x) => (Array.isArray(x) ? x[0] : x);
      for (const m of window.WIKI_MODS || []) for (const c of m.chapitres) for (const o of c.objets) for (const r of o.craft || []) {
        const ings = [];
        if (r.k) ings.push(...Object.values(r.k));
        if (r.t === "sans-forme" || MACHINES[r.t]) ings.push(...(r.e || []));
        if (r.t === "application") ings.push(r.sur, r.avec);
        if (r.t === "assemblage") { ings.push(r.base); for (const [, x] of r.etapes) ings.push(x); }
        const prods = MACHINES[r.t] ? (r.s || []).map(idDe) : r.t === "assemblage" ? [idDe(r.s)] : [o.id];
        for (const i of ings) for (const p of prods) ajout(idDe(i), p);
      }
    }
    return [...(usages.get(id) || [])];
  }

  // ───────────── la fiche détaillée ─────────────
  let fiche = null;
  function preparerFiche() {
    if (fiche) return fiche;
    const d = el("dialog", "fiche-objet");
    d.innerHTML = `
      <button type="button" class="fiche-fermer" aria-label="Fermer">✕</button>
      <div class="fiche-scene">
        <div class="fiche-socle"></div>
        <canvas></canvas>
        <p class="fiche-astuce">Fais glisser pour tourner</p>
      </div>
      <div class="fiche-texte">
        <p class="fiche-chap"></p>
        <h2 class="fiche-nom"></h2>
        <p class="fiche-en"><span></span><small>nom anglais d'origine, si la traduction du jeu diffère</small></p>
        <div class="fiche-bloc"><h3>À quoi ça sert</h3><p class="fiche-role"></p></div>
        <div class="fiche-bloc fiche-util"><h3>Comment l'utiliser</h3><ul class="fiche-utilisation"></ul></div>
        <div class="fiche-bloc fiche-astuces"><h3>Astuces</h3><ul class="fiche-astuces-liste"></ul></div>
        <div class="fiche-bloc fiche-ou"><h3>Où le trouver</h3><p class="fiche-ou-texte"></p></div>
        <div class="fiche-fabrication"><h3>Fabrication</h3><div class="fiche-recettes"></div></div>
        <div class="fiche-lies fiche-usages"><h3>Sert à fabriquer</h3><div class="fiche-usages-liste"></div></div>
        <div class="fiche-lies fiche-voir"><h3>Voir aussi</h3><div class="fiche-lies-liste"></div></div>
        <p class="fiche-note"></p>
        <div class="fiche-nav"><button type="button" class="bouton secondaire fiche-prec">← Précédent</button><button type="button" class="bouton fiche-retour" hidden>↩ Retour</button><button type="button" class="bouton secondaire fiche-suiv">Suivant →</button></div>
      </div>`;
    document.body.append(d);
    d.querySelector(".fiche-fermer").addEventListener("click", () => d.close());
    d.querySelector(".fiche-texte").addEventListener("scroll", cacherBulle, { passive: true });
    // on quitte le wiki (lien, bouton Précédent du navigateur) : la fiche se ferme
    window.addEventListener("hashchange", () => { if (d.open && !location.hash.startsWith("#wiki")) d.close(); });
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    d.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") d.querySelector(".fiche-suiv").click();
      if (e.key === "ArrowLeft") d.querySelector(".fiche-prec").click();
    });
    fiche = d;
    return d;
  }

  // ───────────── la page ─────────────
  function rendre(conteneur, params) {
    oublierVues();
    const mods = window.WIKI_MODS || [];
    const mod = mods.find((m) => m.id === params.get("m")) || mods[0];
    if (!mod) { conteneur.textContent = "Encyclopédie indisponible."; return; }
    const tous = [];
    for (const ch of mod.chapitres) for (const o of ch.objets) tous.push({ o, ch });
    const parId = new Map(tous.map((x) => [x.o.id, x]));

    const racine = el("div", "encyclo");

    // onglets des mods
    const onglets = el("div", "encyclo-mods");
    for (const m of mods) {
      const b = el("button", "encyclo-mod" + (m === mod ? " actif" : ""), m.nom);
      b.type = "button";
      b.addEventListener("click", () => (location.hash = `#wiki?p=objets&m=${m.id}`));
      onglets.append(b);
    }
    const bientot = el("span", "encyclo-mod bientot", "Autres mods · bientôt");
    onglets.append(bientot);

    // en-tête : la scène d'engrenages et le titre
    const heros = el("header", "encyclo-heros");
    const scene = el("div", "encyclo-scene");
    const toileHeros = el("canvas");
    scene.append(el("span", "encyclo-scene-halo"), toileHeros);
    const titre = el("div", "encyclo-titre");
    titre.append(el("p", "sur-titre", `ENCYCLOPÉDIE · ${mod.tome.toUpperCase()}`), el("h2", null, mod.nom), el("p", "encyclo-accroche", mod.accroche));
    const stats = el("div", "encyclo-stats");
    const stat = (n, mot) => {
      const s = el("span");
      const b = el("b", null, "0");
      b.dataset.cible = n;
      s.append(b, document.createTextNode(" " + mot));
      return s;
    };
    stats.append(stat(tous.length, "objets"), stat(mod.chapitres.length, "chapitres"), stat(1, "mod"));
    titre.append(stats);
    heros.append(scene, titre);

    // recherche
    const zone = el("div", "encyclo-recherche");
    zone.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>`;
    const champ = el("input");
    champ.type = "search";
    champ.placeholder = "Cherche un bloc ou un objet : engrenage, cogwheel, presse…";
    champ.setAttribute("aria-label", "Chercher un objet");
    champ.autocomplete = "off";
    champ.spellcheck = false;
    const compte = el("span", "encyclo-compte");
    const touche = el("kbd", null, "/");
    zone.append(champ, compte, touche);

    // puces des chapitres
    const puces = el("div", "encyclo-puces");
    let chapActif = null;
    const puce = (id, texte, n) => {
      const b = el("button", "encyclo-puce" + (id === null ? " actif" : ""));
      b.type = "button";
      b.append(document.createTextNode(texte), el("small", null, String(n)));
      b.addEventListener("click", () => {
        chapActif = id;
        puces.querySelectorAll(".encyclo-puce").forEach((p) => p.classList.toggle("actif", p === b));
        filtrer(true);
        if (id) document.getElementById("chap-" + id)?.scrollIntoView({ behavior: reduit() ? "auto" : "smooth", block: "start" });
      });
      return b;
    };
    puces.append(puce(null, "Tout", tous.length), ...mod.chapitres.map((c) => puce(c.id, c.titre, c.objets.length)));

    const avert = el("p", "encyclo-avert");
    avert.append(el("span", null, "!"), document.createTextNode(mod.avertissement));

    // Ponder
    const ponder = el("section", "encyclo-ponder");
    if (mod.ponder) {
      const p = mod.ponder;
      const g = el("div", "ponder-touche");
      g.append(el("kbd", null, "W"));
      const t = el("div");
      t.append(el("h3", null, p.titre), el("p", null, p.texte));
      const ol = el("ol");
      p.etapes.forEach((e) => ol.append(el("li", null, e)));
      t.append(ol, el("p", "ponder-conseil", "Conseil : " + p.conseil));
      ponder.append(g, t);
    }

    // chapitres
    const chapitres = el("div", "encyclo-chapitres");
    let n = 0;
    const cartes = [];
    mod.chapitres.forEach((ch, ci) => {
      const s = el("section", "encyclo-chapitre");
      s.id = "chap-" + ch.id;
      s.dataset.chap = ch.id;
      const tete = el("div", "encyclo-chap-tete");
      const icone = el("canvas", "encyclo-chap-icone");
      const textes = el("div");
      const h = el("h3");
      h.append(el("span", "encyclo-num", String(ci + 1).padStart(2, "0")), document.createTextNode(ch.titre));
      textes.append(h, el("p", null, ch.intro));
      tete.append(icone, textes);
      const grille = el("div", "encyclo-grille");
      ch.objets.forEach((o, i) => {
        const c = carteObjet(o, ch, i, ouvrir);
        c._texte = { fr: normaliser(o.fr), en: normaliser(o.en), tout: normaliser(`${o.fr} ${o.en} ${o.id} ${ch.titre} ${o.role} ${(o.utilisation || []).join(" ")} ${o.ou || ""}`) };
        c._objet = o;
        cartes.push(c);
        grille.append(c);
        n++;
      });
      s.append(tete, grille);
      s._icone = { toile: icone, modele: ch.icone };
      chapitres.append(s);
    });
    const vide = el("div", "encyclo-vide");
    vide.hidden = true;
    // le secret du wiki : une carte qui n'apparaît qu'en cherchant « œuf » ou « Pâques »
    const zoneOeuf = el("section", "encyclo-chapitre encyclo-oeuf");
    zoneOeuf.hidden = true;
    let carteOeuf = null;

    const avenir = el("div", "encyclo-avenir");
    avenir.append(el("p", "sur-titre", "TOMES À VENIR"));
    const liste = el("div");
    (mod.aVenir || []).forEach((t) => liste.append(el("span", null, t)));
    avenir.append(liste);

    racine.append(onglets, heros, zone, puces, avert, ponder, zoneOeuf, chapitres, vide, avenir);
    conteneur.replaceChildren(racine);

    // la scène d'en-tête : les engrenages tournent, la caméra se balance et suit la souris
    try {
      const v = new WIKI3D.Vue(toileHeros, "heros", { osciller: true });
      vues.push(v);
      heros.addEventListener("pointermove", (e) => {
        const r = heros.getBoundingClientRect();
        v.decal = [((e.clientX - r.left) / r.width - 0.5) * 0.5, ((e.clientY - r.top) / r.height - 0.5) * 0.3];
      });
      heros.addEventListener("pointerleave", () => (v.decal = [0, 0]));
    } catch (err) { console.warn(err); }
    chapitres.querySelectorAll(".encyclo-chapitre").forEach((s) => {
      try { vues.push(new WIKI3D.Vue(s._icone.toile, s._icone.modele, { tangage: 0.55 })); } catch (err) { console.warn(err); }
    });

    // compteurs qui montent
    stats.querySelectorAll("b").forEach((b) => {
      const cible = Number(b.dataset.cible);
      if (reduit()) { b.textContent = cible; return; }
      const debut = performance.now();
      const pas = (ms) => {
        const k = Math.min(1, (ms - debut) / 1100);
        b.textContent = Math.round(cible * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    });

    // ── recherche et filtres ──
    function filtrer(rejouer) {
      const q = normaliser(champ.value);
      const mots = q ? q.split(" ") : [];
      let visibles = 0;
      const parNom = (c) => mots.every((m) => c._texte.fr.includes(m) || c._texte.en.includes(m));
      // d'abord les noms ; si rien ne correspond, on cherche aussi dans les descriptions
      let critere = parNom;
      if (mots.length && !cartes.some(parNom)) critere = (c) => mots.every((m) => c._texte.tout.includes(m));
      const parChap = new Map();
      for (const c of cartes) {
        const chap = c.closest(".encyclo-chapitre").dataset.chap;
        const ok = (!chapActif || chap === chapActif) && (!mots.length || critere(c));
        c.hidden = !ok;
        surligner(c.querySelector(".carte-objet-nom"), c._objet.fr, ok ? mots : []);
        surligner(c.querySelector(".carte-objet-en"), `(${c._objet.en})`, ok ? mots : []);
        if (ok) {
          const k = parChap.get(chap) || 0;
          parChap.set(chap, k + 1);
          c.style.setProperty("--i", k);
          visibles++;
          if (rejouer) { c.classList.remove("entre"); void c.offsetWidth; c.classList.add("entre"); }
        }
      }
      chapitres.querySelectorAll(".encyclo-chapitre").forEach((s) => (s.hidden = !parChap.get(s.dataset.chap)));
      // l'œuf caché
      const oeuf = /(oeuf|paques|easter|egg)/.test(q.replace(/œ/g, "oe"));
      if (oeuf && !carteOeuf) {
        carteOeuf = carteObjet(OEUF, { titre: "???" }, 0, ouvrir);
        carteOeuf.classList.add("oeuf-secret");
        const g = el("div", "encyclo-grille");
        g.append(carteOeuf);
        const tete = el("div", "encyclo-chap-tete");
        const t = el("div");
        t.append(el("h3", null, "Tiens, qu'est-ce que c'est ?"), el("p", null, "Cet objet n'existe pas dans Create… Ouvre-le."));
        tete.append(t);
        zoneOeuf.append(tete, g);
      }
      zoneOeuf.hidden = !oeuf;
      if (oeuf) visibles++;
      ponder.hidden = !!mots.length || (chapActif !== null);
      racine.classList.toggle("cherche", !!mots.length);
      vide.hidden = visibles > 0;
      if (!visibles) vide.textContent = `Aucun objet ne correspond à « ${champ.value.trim()} ». Essaie le nom anglais, ou un mot plus court.`;
      compte.textContent = mots.length || chapActif ? `${visibles} résultat${visibles > 1 ? "s" : ""}` : `${tous.length} objets`;
      return cartes.filter((c) => !c.hidden);
    }
    let minuterie;
    champ.addEventListener("input", () => { clearTimeout(minuterie); minuterie = setTimeout(() => filtrer(true), 60); });
    champ.addEventListener("keydown", (e) => {
      // sans preventDefault, la touche Entrée « clique » ensuite le bouton Fermer de la fiche
      if (e.key === "Enter") { e.preventDefault(); const premier = filtrer(false)[0]; if (premier) ouvrir(premier.dataset.id, premier); }
      if (e.key === "Escape") { champ.value = ""; filtrer(true); }
    });
    filtrer(false);
    // « / » place le curseur dans la recherche
    if (!window._encycloRaccourci) {
      window._encycloRaccourci = true;
      document.addEventListener("keydown", (e) => {
        const c = document.querySelector(".encyclo-recherche input");
        if (!c || e.key !== "/" || /input|textarea|select/i.test(document.activeElement.tagName)) return;
        e.preventDefault();
        c.focus();
        c.scrollIntoView({ block: "center", behavior: reduit() ? "auto" : "smooth" });
      });
    }

    // ── fiche détaillée ──
    let vueFiche = null;
    // les fiches ouvertes depuis une recette : « Retour » revient à la précédente
    const pile = [];
    let ficheCourante = null;
    /** Un objet vanilla n'a pas de fiche écrite : on lui en compose une (nom, et ce qu'il sert à fabriquer). */
    function ficheVanille(id) {
      const [fr, en] = nomDe(id);
      const n = usagesDe(id).length;
      return {
        o: {
          id, fr, en, modele: id,
          role: `Un objet de Minecraft de base (vanilla), pas de Create. Il entre dans ${n} recette${n > 1 ? "s" : ""} de Create : elles sont juste en dessous.`,
          ou: "Voir le wiki officiel de Minecraft pour savoir où le trouver et comment le fabriquer.",
          lienMc: `https://fr.minecraft.wiki/w/Sp%C3%A9cial:Recherche?search=${encodeURIComponent(fr)}`,
        },
        ch: { titre: "Objet vanilla" },
        vanille: true,
      };
    }
    function ouvrir(id, depuis, venantDe) {
      const x = parId.get(id) || (id === OEUF.id ? { o: OEUF, ch: { titre: "Secret" }, vanille: true, marque: "SparnaCraft" } : id && id.startsWith("v:") ? ficheVanille(id) : null);
      if (id === OEUF.id) window.dispatchEvent(new CustomEvent("secret-trouve", { detail: "oeuf" }));
      if (!x) return;
      const { o, ch } = x;
      const d = preparerFiche();
      // venu d'un clic dans une recette : on retient d'où l'on vient
      if (venantDe === "retour") { /* la pile a déjà été dépilée */ }
      else if (venantDe && d.open && ficheCourante && ficheCourante !== id) pile.push(ficheCourante);
      else if (!venantDe) pile.length = 0;
      ficheCourante = id;
      const retour = d.querySelector(".fiche-retour");
      retour.hidden = !pile.length;
      retour.onclick = () => { const p = pile.pop(); if (p) ouvrir(p, null, "retour"); };
      if (pile.length) {
        const [frP] = nomDe(pile[pile.length - 1]);
        retour.textContent = `↩ ${frP}`;
        retour.title = `Revenir à : ${frP}`;
      }
      d.querySelector(".fiche-texte").scrollTop = 0;
      const toile = d.querySelector(".fiche-scene canvas");
      d.querySelector(".fiche-chap").textContent = `${x.marque || (x.vanille ? "Minecraft" : mod.nom)} · ${ch.titre}`;
      d.querySelector(".fiche-nom").textContent = o.fr;
      d.querySelector(".fiche-en span").textContent = `(${o.en})`;
      d.querySelector(".fiche-role").textContent = o.role;
      const liste2 = (sel, bloc, items) => {
        const ul = d.querySelector(sel);
        ul.replaceChildren(...(items || []).map((t) => el("li", null, t)));
        d.querySelector(bloc).hidden = !(items && items.length);
      };
      liste2(".fiche-utilisation", ".fiche-util", o.utilisation);
      liste2(".fiche-astuces-liste", ".fiche-astuces", o.astuces);
      const ou = d.querySelector(".fiche-ou-texte");
      ou.textContent = o.ou || "";
      if (o.lienMc) {
        const a = el("a", "fiche-lien-mc", "Ouvrir le wiki Minecraft ↗");
        a.href = o.lienMc;
        a.target = "_blank";
        a.rel = "noopener";
        ou.append(" ", a);
      }
      d.querySelector(".fiche-ou").hidden = !o.ou;
      const recettes = d.querySelector(".fiche-recettes");
      recettes.replaceChildren(...(o.craft || []).map((r) => recette(r, id, ouvrir)));
      d.querySelector(".fiche-fabrication").hidden = !(o.craft && o.craft.length);
      d.querySelector(".fiche-note").textContent = mod.avertissement;
      /** Une rangée de boutons vers d'autres fiches, avec leur petit modèle 3D. */
      const boutons = (sel, bloc, ids) => {
        const zone = d.querySelector(sel);
        zone.replaceChildren();
        d.querySelector(bloc).hidden = !ids.length;
        for (const l of ids) {
          const lo = parId.get(l) ? parId.get(l).o : { fr: nomDe(l)[0], en: nomDe(l)[1], id: l };
          const b = el("button", "fiche-lie");
          b.type = "button";
          const mini = el("canvas");
          b.append(mini, el("span", null, lo.fr));
          b.title = `${lo.fr} (${lo.en})`;
          b.addEventListener("click", () => ouvrir(l, null, id));
          zone.append(b);
          requestAnimationFrame(() => { try { new WIKI3D.Vue(mini, lo.modele || lo.id, { zoom: 1.05 }); } catch (err) { console.warn(err); } });
        }
      };
      boutons(".fiche-usages-liste", ".fiche-usages", usagesDe(id).filter((l) => parId.has(l)).slice(0, 24));
      boutons(".fiche-lies-liste", ".fiche-voir", (o.lie || []).filter((l) => parId.has(l)));
      // précédent / suivant parmi les objets visibles (pas pour un objet vanilla)
      const ordre = cartes.filter((c) => !c.hidden).map((c) => c.dataset.id);
      const liste = ordre.includes(id) ? ordre : tous.map((t) => t.o.id);
      const k = liste.indexOf(id);
      d.querySelector(".fiche-prec").hidden = d.querySelector(".fiche-suiv").hidden = !!x.vanille;
      d.querySelector(".fiche-prec").onclick = () => ouvrir(liste[(k - 1 + liste.length) % liste.length]);
      d.querySelector(".fiche-suiv").onclick = () => ouvrir(liste[(k + 1) % liste.length]);

      if (depuis) {
        const r = depuis.getBoundingClientRect();
        d.style.setProperty("--ox", `${r.left + r.width / 2 - innerWidth / 2}px`);
        d.style.setProperty("--oy", `${r.top + r.height / 2 - innerHeight / 2}px`);
      }
      if (!d.open) {
        d.showModal();
        d.classList.remove("ouvre");
        void d.offsetWidth;
        d.classList.add("ouvre");
        d.onclose = () => {
          cacherBulle();
          pile.length = 0;
          ficheCourante = null;
          if (vueFiche) vueFiche.arreter();
          vueFiche = null;
          history.replaceState(null, "", `#wiki?p=objets${mod === mods[0] ? "" : "&m=" + mod.id}`);
        };
      } else {
        const t = d.querySelector(".fiche-texte");
        t.classList.remove("change");
        void t.offsetWidth;
        t.classList.add("change");
      }
      // la toile a sa taille une fois la fiche affichée ; une seule vue, qui change de modèle
      requestAnimationFrame(() => {
        if (!toile._vue) toile._vue = new WIKI3D.Vue(toile, o.modele || o.id, { auto: true, glisser: true });
        else toile._vue.changer(o.modele || o.id);
        vueFiche = toile._vue;
      });
      history.replaceState(null, "", `#wiki?p=objets${mod === mods[0] ? "" : "&m=" + mod.id}&o=${id}`);
    }
    const direct = params.get("o");
    if (direct && (parId.has(direct) || direct.startsWith("v:"))) setTimeout(() => ouvrir(direct, cartes.find((c) => c.dataset.id === direct)), 120);
  }

  window.rendreEncyclo = rendre;
  /** La première recette d'un objet, dans son établi (pour les articles) ; un clic ouvre la fiche dans le wiki. */
  window.WIKI_RECETTE = (id) => {
    for (const m of window.WIKI_MODS || []) for (const c of m.chapitres) for (const o of c.objets)
      if (o.id === id && o.craft && o.craft.length) return recette(o.craft[0], id, (x) => (location.hash = `#wiki?p=objets&o=${x}`));
    return null;
  };
})();
