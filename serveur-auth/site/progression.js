// Site SparnaCraft : la progression du joueur. Les coffres (Boutique), la page Succès et son onglet
// Parrainage, et la question « As-tu été parrainé ? » posée une fois aux nouveaux comptes (ceux
// créés avec Google & co n'ont pas eu le formulaire d'inscription). Chargé après app.js.
"use strict";
(() => {
  const SVGNS = "http://www.w3.org/2000/svg";
  const NOMS_RARETE = { commun: "commun", rare: "rare", epique: "épique", legendaire: "légendaire", mythique: "mythique" };
  /** Les couleurs d'un coffre : bois / métal clair / métal sombre / serrure / lueur. */
  const TEINTES = {
    commun: ["#8A5A2B", "#B9C1CB", "#6E7782", "#D8DEE6", null],
    rare: ["#2E4F8F", "#8FC3FF", "#3B6FC2", "#E3F1FF", "#4FA3FF"],
    epique: ["#4B2A7A", "#D2A8FF", "#8A4FD8", "#F3E6FF", "#B57BFF"],
    legendaire: ["#7A4A12", "#FFE08A", "#E0A21A", "#FFF6C2", "#FFC44D"],
    mythique: ["#5A0F2E", "#FF9AC0", "#E0195E", "#FFE3EE", "#FF5C8A"],
  };

  /** Un coffre : son modèle 3D en petite image (coffres3d.js), ou à défaut un dessin SVG. */
  function coffreSvg(rarete, ouvert = false) {
    if (window.COFFRES3D) {
      const i = document.createElement("img");
      i.className = `coffre-svg coffre-3d rarete-${rarete}`;
      i.alt = "";
      i.decoding = "async";
      try { i.src = COFFRES3D.icone(rarete, 128); return i; } catch (e) { console.warn("coffre 3D", e); }
    }
    const [bois, clair, sombre, serrure, lueur] = TEINTES[rarete] || TEINTES.commun;
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("viewBox", "0 0 32 30");
    s.setAttribute("class", `coffre-svg rarete-${rarete}${ouvert ? " ouvert" : ""}`);
    s.setAttribute("shape-rendering", "crispEdges");
    s.setAttribute("aria-hidden", "true");
    const r = (x, y, w, h, c, cls) => {
      const e = document.createElementNS(SVGNS, "rect");
      Object.entries({ x, y, width: w, height: h, fill: c }).forEach(([k, v]) => e.setAttribute(k, v));
      if (cls) e.setAttribute("class", cls);
      s.append(e);
      return e;
    };
    if (lueur) {
      const g = document.createElementNS(SVGNS, "ellipse");
      Object.entries({ cx: 16, cy: 18, rx: 15, ry: 11, fill: lueur, opacity: 0.28, class: "coffre-lueur" }).forEach(([k, v]) => g.setAttribute(k, v));
      s.append(g);
    }
    // le corps
    r(3, 15, 26, 13, sombre);
    r(4, 16, 24, 11, bois);
    for (let y = 18; y < 27; y += 3) r(4, y, 24, 1, sombre);
    r(3, 15, 2, 13, clair);
    r(27, 15, 2, 13, clair);
    r(3, 26, 26, 2, sombre);
    // le couvercle (il se soulève à l'ouverture)
    const couvercle = document.createElementNS(SVGNS, "g");
    couvercle.setAttribute("class", "coffre-couvercle");
    const rc = (x, y, w, h, c) => {
      const e = document.createElementNS(SVGNS, "rect");
      Object.entries({ x, y, width: w, height: h, fill: c }).forEach(([k, v]) => e.setAttribute(k, v));
      couvercle.append(e);
    };
    rc(4, 6, 24, 9, sombre);
    rc(5, 7, 22, 7, bois);
    rc(5, 5, 22, 2, clair);
    rc(3, 7, 2, 8, clair);
    rc(27, 7, 2, 8, clair);
    rc(5, 9, 22, 1, sombre);
    rc(5, 12, 22, 1, sombre);
    s.append(couvercle);
    // la serrure
    r(13, 12, 6, 7, clair);
    r(14, 13, 4, 5, serrure);
    r(15, 15, 2, 2, sombre);
    return s;
  }
  window.coffreSvg = coffreSvg;

  // ───── La médaille d'un succès : un engrenage (le logo) serti d'une nuit de lune et de brume ─────
  /** Les métaux des paliers : clair, moyen, sombre. */
  const METAUX = {
    bronze: ["#ffd2a8", "#cf8648", "#6e3a18"],
    argent: ["#ffffff", "#c3cedd", "#66717f"],
    or: ["#fff4b8", "#f2c14e", "#8a5a0c"],
    platine: ["#eafcff", "#8fe3ee", "#2f7482"],
    legendaire: ["#ffe0f6", "#c48cff", "#5a2aa8"],
  };
  let idMedaille = 0;
  /**
   * La médaille SVG d'un succès. etat : "obtenu", "verrouille" ou "secret". Le palier se lit à son
   * métal et à son emblème : 1, 2 ou 3 étoiles (bronze, argent, or), une gemme (platine), une couronne
   * (légendaire).
   */
  function medailleSvg(palier, etat = "obtenu") {
    const [clair, moyen, sombre] = METAUX[palier] || METAUX.bronze;
    const n = ++idMedaille;
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("viewBox", "0 0 64 64");
    s.setAttribute("class", `medaille-svg palier-${palier} ${etat}`);
    s.setAttribute("aria-hidden", "true");
    // l'engrenage : 10 dents autour d'un anneau
    const dents = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 30 : 25.5;
      const da = 0.13;
      dents.push(`${32 + Math.cos(a - da) * r},${32 + Math.sin(a - da) * r}`, `${32 + Math.cos(a + da) * r},${32 + Math.sin(a + da) * r}`);
    }
    const etoile = (cx, cy, r) => {
      const p = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = i % 2 ? r * 0.45 : r;
        p.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`);
      }
      return `<polygon points="${p.join(" ")}" fill="url(#mc${n})" stroke="${sombre}" stroke-width=".8"/>`;
    };
    const emblemes = {
      bronze: etoile(32, 41, 6.5),
      argent: etoile(26.5, 41.5, 5.5) + etoile(37.5, 41.5, 5.5),
      or: etoile(22.5, 42, 4.8) + etoile(32, 39.5, 5.8) + etoile(41.5, 42, 4.8),
      platine: `<polygon points="32,32 39,38.5 32,48 25,38.5" fill="url(#mc${n})" stroke="${sombre}" stroke-width=".9"/><polygon points="32,32 35,38.5 32,48" fill="#fff" opacity=".45"/>`,
      legendaire: `<path d="M22 46 L22 36 L27 40.5 L32 33 L37 40.5 L42 36 L42 46 Z" fill="url(#mc${n})" stroke="${sombre}" stroke-width=".9"/><circle cx="32" cy="42.5" r="1.8" fill="#ff5c8a"/><circle cx="26" cy="43" r="1.2" fill="#9ef0ff"/><circle cx="38" cy="43" r="1.2" fill="#9ef0ff"/>`,
    };
    const secret = etat === "secret";
    s.innerHTML = `
      <defs>
        <linearGradient id="mm${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${clair}"/><stop offset=".45" stop-color="${moyen}"/><stop offset="1" stop-color="${sombre}"/></linearGradient>
        <linearGradient id="mc${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${clair}"/><stop offset="1" stop-color="${moyen}"/></linearGradient>
        <radialGradient id="mn${n}" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#2a4280"/><stop offset=".6" stop-color="#14224a"/><stop offset="1" stop-color="#070b1a"/></radialGradient>
        <mask id="ml${n}"><circle cx="24" cy="24" r="6.5" fill="#fff"/><circle cx="27.5" cy="21.5" r="5.6" fill="#000"/></mask>
        <clipPath id="mk${n}"><circle cx="32" cy="32" r="19.5"/></clipPath>
      </defs>
      <polygon points="${dents.join(" ")}" fill="url(#mm${n})" stroke="${sombre}" stroke-width="1"/>
      <circle cx="32" cy="32" r="22" fill="${sombre}"/>
      <circle cx="32" cy="32" r="21" fill="url(#mm${n})"/>
      <circle cx="32" cy="32" r="19.5" fill="url(#mn${n})"/>
      <g clip-path="url(#mk${n})">
        <circle cx="41" cy="20" r=".9" fill="#fff" class="med-scintille"/><circle cx="46" cy="27" r=".6" fill="#cfe0ff"/><circle cx="17" cy="33" r=".6" fill="#cfe0ff" class="med-scintille b"/>
        <circle cx="24" cy="24" r="6.5" fill="#e3ebff" mask="url(#ml${n})"/>
        <ellipse cx="22" cy="49" rx="20" ry="6" fill="#c8d8ff" opacity=".22" class="med-brume"/>
        <ellipse cx="44" cy="52" rx="18" ry="5" fill="#c8d8ff" opacity=".16" class="med-brume b"/>
        ${secret ? `<text x="32" y="45" text-anchor="middle" font-family="Silkscreen, monospace" font-size="18" fill="#cfe0ff">?</text>` : emblemes[palier] || ""}
      </g>
      <circle cx="32" cy="32" r="19.5" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1"/>
      <path d="M14 18 A21 21 0 0 1 30 11" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>
      ${etat === "verrouille" ? `<g transform="translate(43 43)"><rect x="-6" y="-2" width="12" height="10" rx="2" fill="#1b2440" stroke="#8b98be" stroke-width="1.2"/><path d="M-3.5 -2 v-3 a3.5 3.5 0 0 1 7 0 v3" fill="none" stroke="#8b98be" stroke-width="1.6"/><circle r="1.4" cy="3" fill="#8b98be"/></g>` : ""}`;
    return s;
  }
  window.medailleSvg = medailleSvg;

  const duree = (min) => (min < 60 ? `${min} min` : min % 60 ? `${Math.floor(min / 60)} h ${min % 60}` : `${min / 60} h`);
  function compteARebours(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min ${String(sec).padStart(2, "0")} s`;
  }

  // ───────────────────────── Les coffres (Mes coffres, menu du profil) ─────────────────────────

  let coffres = null;
  let minuterie = null;
  async function afficherCoffres(nouveau) {
    const zone = $("coffres-liste");
    if (!zone) return;
    if (!moi) {
      $("bloc-coffres").hidden = true;
      return;
    }
    $("bloc-coffres").hidden = false;
    try {
      coffres = await api("GET", "/api/coffres");
    } catch (e) {
      return message($("coffres-message"), e.message);
    }
    $("coffres-durees").replaceChildren(
      ...Object.entries(coffres.durees).map(([r, m]) => {
        const p = el("span", "puce-rarete rarete-" + r, `${RARETES[r]} · ${duree(m)}`);
        return p;
      })
    );
    // ouverture express (gagnée à la loterie ou en récompense de saison) : deux fois plus vite
    if (coffres.express) {
      const p = el("span", "puce-rarete bonus", `⚡ Ouverture express jusqu'au ${new Date(coffres.express).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} : durées divisées par 2`);
      $("coffres-durees").append(p);
    }
    const enCours = coffres.coffres.some((k) => k.etat === "en_cours");
    const cases = [];
    for (let i = 0; i < coffres.emplacements; i++) {
      const k = coffres.coffres[i];
      cases.push(k ? caseCoffre(k, enCours, k.id === nouveau) : caseVide());
    }
    zone.replaceChildren(...cases);
    clearInterval(minuterie);
    // les comptes à rebours, chaque seconde tant que la page est ouverte
    minuterie = setInterval(() => {
      if (!document.body.contains(zone) || !$("page-coffres").classList.contains("visible")) return clearInterval(minuterie);
      let fini = false;
      zone.querySelectorAll("[data-fin]").forEach((e) => {
        const reste = Number(e.dataset.fin) - Date.now();
        if (reste <= 0) fini = true;
        e.querySelector(".coffre-temps").textContent = compteARebours(reste);
        const total = Number(e.dataset.duree);
        e.style.setProperty("--avance", `${Math.min(100, 100 - (reste / total) * 100)}%`);
        const prix = Math.ceil(reste / 60000 / coffres.minutesParJeton);
        const b = e.querySelector(".coffre-accelerer");
        if (b) b.textContent = `Ouvrir maintenant · ${prix} jeton${prix > 1 ? "s" : ""}`;
      });
      if (fini) afficherCoffres();
    }, 1000);
  }
  window.afficherCoffres = afficherCoffres;

  function caseVide() {
    const e = el("div", "case-coffre vide");
    e.append(el("span", "coffre-vide-ico", "＋"), el("small", null, "Emplacement libre"), el("small", "doux", "Gagne des coffres à la loterie"));
    return e;
  }
  function bouton(texte, cls, action) {
    const b = el("button", "bouton " + cls, texte);
    b.type = "button";
    b.addEventListener("click", async () => {
      b.disabled = true;
      message($("coffres-message"), "");
      try {
        await action();
      } catch (e) {
        message($("coffres-message"), e.message);
        b.disabled = false;
      }
    });
    return b;
  }
  function caseCoffre(k, unEnCours, nouveau) {
    const e = el("div", `case-coffre rarete-${k.rarete} ${k.etat}${nouveau ? " nouveau" : ""}`);
    const image = el("div", "coffre-image");
    // le coffre en 3D : il s'entrouvre quand on passe la souris sur sa case
    if (window.COFFRES3D) {
      const t = el("canvas");
      image.append(t);
      requestAnimationFrame(() => { try { COFFRES3D.vue(t, k.rarete, { survol: e, zoom: 1.05 }); } catch (err) { console.warn(err); image.replaceChildren(coffreSvg(k.rarete)); } });
    } else image.append(coffreSvg(k.rarete));
    e.append(image, el("b", "coffre-nom", `Coffre ${NOMS_RARETE[k.rarete]}`));
    if (k.etat === "ferme") {
      e.append(el("small", "doux", `S'ouvre en ${duree(Math.round(k.duree / 60000))}`));
      if (unEnCours) e.append(el("small", "attente", "Un autre coffre s'ouvre déjà"));
      else e.append(bouton("Déverrouiller", "petit", async () => {
        await api("POST", "/api/coffres/deverrouiller", { id: k.id });
        afficherCoffres();
      }));
    } else if (k.etat === "en_cours") {
      e.dataset.fin = k.fin;
      e.dataset.duree = k.duree;
      e.style.setProperty("--avance", `${Math.min(100, 100 - ((k.fin - Date.now()) / k.duree) * 100)}%`);
      e.append(el("span", "coffre-barre"), el("span", "coffre-temps", compteARebours(k.fin - Date.now())));
      e.append(bouton("Ouvrir maintenant", "petit secondaire coffre-accelerer", async () => {
        const reste = Math.max(0, k.fin - Date.now());
        const prix = Math.ceil(reste / 60000 / coffres.minutesParJeton);
        if (!confirm(`Ouvrir ce coffre tout de suite pour ${prix} jetons ?`)) throw new Error("");
        await api("POST", "/api/coffres/accelerer", { id: k.id });
        await chargerMoi();
        afficherMenuCompte();
        afficherCoffres();
      }));
    } else {
      e.append(el("small", "pret-texte", "Prêt à ouvrir !"));
      e.append(bouton("Ouvrir !", "petit", () => ouvrirCoffre(k)));
    }
    return e;
  }

  /** L'ouverture : le coffre tremble, s'ouvre dans un éclat de lumière, et montre ce qu'il contient. */
  async function ouvrirCoffre(k) {
    const r = await api("POST", "/api/coffres/ouvrir", { id: k.id });
    if (window.COFFRES3D) return ouverture3d(k, r);
    const voile = el("div", `ouverture-coffre rarete-${k.rarete}`);
    const scene = el("div", "ouverture-scene");
    const image = el("div", "ouverture-image");
    image.append(coffreSvg(k.rarete));
    const eclat = el("div", "ouverture-eclat");
    const gain = el("div", "ouverture-gain");
    if (r.cosmetique) {
      const t = el("canvas");
      t.width = 96;
      t.height = 108;
      dessinerVignette(t, r.cosmetique);
      gain.append(t, el("span", "puce-rarete rarete-" + r.cosmetique.rarete, RARETES[r.cosmetique.rarete]), el("h2", null, r.cosmetique.nom), el("p", null, `Il est à toi : va le porter dans Cosmétiques. Bonus : +${r.bonus} jetons.`));
    } else {
      gain.append(el("h2", null, `+${r.points + r.bonus} jetons`), el("p", null, "Tu avais déjà tous les cosmétiques de cette rareté : des jetons à la place."));
    }
    const ok = el("button", "bouton", "Super !");
    ok.type = "button";
    ok.addEventListener("click", () => voile.remove());
    gain.append(ok);
    scene.append(eclat, image, gain);
    voile.append(scene);
    voile.addEventListener("click", (ev) => ev.target === voile && voile.remove());
    document.body.append(voile);
    requestAnimationFrame(() => voile.classList.add("lance"));
    setTimeout(() => voile.classList.add("ouvert"), calme() ? 50 : 1300);
    if (r.succes && r.succes.length) message($("coffres-message"), `Succès débloqué ! Va voir l'onglet Succès.`, true);
    donneesCosmetiques = null;
    await chargerMoi();
    afficherMenuCompte();
    afficherCoffres();
  }

  /**
   * L'ouverture en 3D, plein écran : le coffre tombe, tremble (plus il est rare, plus c'est long et
   * fort), le couvercle saute dans une colonne de lumière, puis le gain monte du coffre. Un clic
   * pendant l'attente passe directement à l'ouverture.
   */
  function ouverture3d(k, r) {
    const voile = el("div", `ouverture3d rarete-${k.rarete}`);
    const rayons = el("div", "ouverture3d-rayons");
    const scene = el("div", "ouverture3d-scene");
    const toile = el("canvas", "ouverture3d-coffre");
    const fx = el("canvas", "ouverture3d-fx");
    const titre = el("p", "ouverture3d-titre", `COFFRE ${NOMS_RARETE[k.rarete].toUpperCase()}`);
    // le suspense : il faut forcer la serrure, plus de coups pour les plus rares
    const COUPS = { commun: 3, rare: 4, epique: 5, legendaire: 6, mythique: 7 };
    const coups = calme() ? 0 : COUPS[k.rarete] || 3;
    const astuce = el("div", "ouverture3d-astuce");
    const consigne = el("p", null, "Clique sur le coffre pour forcer la serrure");
    const verrous = el("div", "ouverture3d-verrous");
    for (let i = 0; i < coups; i++) verrous.append(el("span", "verrou"));
    astuce.append(consigne, verrous);
    const gain = el("div", "ouverture3d-gain");
    if (r.cosmetique) {
      const t = el("canvas");
      t.width = 120;
      t.height = 135;
      dessinerVignette(t, r.cosmetique);
      const p = el("p");
      p.append(document.createTextNode("Il est à toi : va le porter dans "), Object.assign(el("a", null, "Cosmétiques"), { href: "#cosmetiques" }), document.createTextNode(r.bonus ? `. Bonus : +${r.bonus} jetons.` : "."));
      gain.append(el("span", "puce-rarete rarete-" + r.cosmetique.rarete, RARETES[r.cosmetique.rarete]), t, el("h2", null, r.cosmetique.nom), p);
    } else if (r.etoiles) {
      gain.append(el("span", "ouverture3d-jetons", `+${r.etoiles} ★`), el("h2", null, "Étoiles"), el("p", null, "Tu avais déjà tous les cosmétiques de cette rareté : des Étoiles à la place."));
    } else {
      gain.append(el("span", "ouverture3d-jetons", `+${r.points + r.bonus}`), el("h2", null, "jetons"), el("p", null, "Tu avais déjà tous les cosmétiques de cette rareté : des jetons à la place."));
    }
    const ok = el("button", "bouton", "Super !");
    ok.type = "button";
    gain.append(ok);
    scene.append(fx, toile, gain);
    voile.append(rayons, titre, scene, astuce);
    document.body.append(voile);
    const fermer = () => { anim.arreter(); voile.classList.add("part"); setTimeout(() => voile.remove(), 350); };
    ok.addEventListener("click", (e) => { e.stopPropagation(); fermer(); });
    document.addEventListener("keydown", function echap(e) { if (e.key === "Escape") { document.removeEventListener("keydown", echap); fermer(); } });
    // le bouton du son : coupé ou non, gardé pour les prochaines ouvertures
    const bSon = el("button", "ouverture3d-son", COFFRES3D.sonActif() ? "🔊" : "🔇");
    bSon.type = "button";
    bSon.title = "Couper ou remettre le son";
    bSon.addEventListener("click", (e) => { e.stopPropagation(); localStorage.setItem("sc-son", COFFRES3D.sonActif() ? "0" : "1"); bSon.textContent = COFFRES3D.sonActif() ? "🔊" : "🔇"; });
    voile.append(bSon);
    const anim = COFFRES3D.ouverture(toile, fx, k.rarete, (moment) => {
      if (moment === "choc") voile.classList.add("pret");
      if (["choc", "ouvre", "eclair"].includes(moment)) COFFRES3D.son(k.rarete, moment);
      if (moment === "eclair") { voile.classList.remove("eclair"); void voile.offsetWidth; voile.classList.add("eclair"); }
      if (moment === "choc") voile.classList.add("choc");
      if (moment === "ouvre") { voile.classList.add("ouvert"); astuce.remove(); }
      if (moment === "fin") voile.classList.add("gain");
    }, { coups });
    const PHRASES = ["Encore !", "Ça craque…", "Elle cède !", "Presque…", "Plus fort !", "Le dernier coup !"];
    voile.addEventListener("click", (e) => {
      if (!voile.classList.contains("ouvert")) {
        if (!coups) return anim.passer();
        if (!voile.classList.contains("pret")) return; // il tombe encore
        const reste = anim.coup();
        const faits = coups - reste;
        verrous.children[faits - 1] && verrous.children[faits - 1].classList.add("casse");
        consigne.textContent = reste === 0 ? "" : reste === 1 ? "Le dernier coup !" : PHRASES[(faits - 1) % (PHRASES.length - 1)];
        voile.style.setProperty("--tension", String(faits / coups));
        voile.classList.remove("coup"); void voile.offsetWidth; voile.classList.add("coup");
        COFFRES3D.son(k.rarete, "choc");
        return;
      }
      if (voile.classList.contains("gain") && !gain.contains(e.target)) fermer();
    });
    requestAnimationFrame(() => voile.classList.add("lance"));
    if (r.succes && r.succes.length) message($("coffres-message"), `Succès débloqué ! Va voir l'onglet Succès.`, true);
    donneesCosmetiques = null;
    chargerMoi().then(() => { afficherMenuCompte(); afficherCoffres(); });
  }

  // ───── La galerie des coffres (Boutique) : chaque coffre en 3D, ce qu'il contient, comment l'avoir ─────
  let infosCoffres = null;
  async function afficherGalerie() {
    const zone = $("coffres-galerie");
    if (!zone || !window.COFFRES3D) return;
    if (!infosCoffres) {
      try { infosCoffres = await api("GET", "/api/coffres/infos"); } catch { return; }
    }
    if (zone.dataset.pret) return;
    zone.dataset.pret = "1";
    const d = infosCoffres;
    zone.replaceChildren(
      ...d.coffres.map((c, i) => {
        const carte = el("article", `galerie-coffre rarete-${c.rarete}`);
        carte.style.setProperty("--i", i);
        const scene = el("div", "galerie-coffre-scene");
        const t = el("canvas");
        scene.append(el("span", "galerie-coffre-halo"), t);
        const corps = el("div", "galerie-coffre-texte");
        corps.append(el("span", "puce-rarete rarete-" + c.rarete, RARETES[c.rarete]), el("h3", null, `Coffre ${NOMS_RARETE[c.rarete]}`));
        const faits = el("ul", "galerie-coffre-faits");
        const fait = (ico, texte) => { const li = el("li"); li.append(el("span", "galerie-ico", ico), el("span", null, texte)); faits.append(li); };
        fait("⏳", `S'ouvre en ${duree(c.minutes)} (ou plus vite avec des jetons : 1 jeton / ${d.minutesParJeton} min)`);
        fait("✨", `Contient 1 cosmétique ${NOMS_RARETE[c.rarete]} que tu n'as pas encore, parmi ${c.cosmetiques}`);
        fait("🪙", `+${c.bonus} jetons en bonus ; ${c.compensation} jetons si tu les as déjà tous`);
        corps.append(faits, el("p", "galerie-coffre-sources", "Où l'obtenir : " + c.sources.join(" · ")));
        carte.append(scene, corps);
        requestAnimationFrame(() => { try { COFFRES3D.vue(t, c.rarete, { survol: carte, zoom: 1.08 }); } catch (err) { console.warn(err); } });
        return carte;
      })
    );
  }

  // Mes coffres (menu du profil) : tes coffres et la galerie des cinq
  RENDUS.coffres = async () => {
    afficherCoffres();
    afficherGalerie();
  };

  // ───────────────────────── La page Succès ─────────────────────────

  const PALIERS = { bronze: "Bronze", argent: "Argent", or: "Or", platine: "Platine", legendaire: "Légendaire" };
  let catSucces = "tous";
  let ongletSucces = "succes";
  document.querySelectorAll("#succes-onglets button").forEach((b) =>
    b.addEventListener("click", () => {
      ongletSucces = b.dataset.onglet;
      location.hash = ongletSucces === "succes" ? "#succes" : "#succes?onglet=" + ongletSucces;
    })
  );

  RENDUS.succes = async (params) => {
    ongletSucces = ["parrainage", "secrets"].includes(params.get("onglet")) ? params.get("onglet") : "succes";
    document.querySelectorAll("#succes-onglets button").forEach((b) => b.classList.toggle("actif", b.dataset.onglet === ongletSucces));
    $("succes-contenu").hidden = ongletSucces === "parrainage";
    $("parrainage-contenu").hidden = ongletSucces !== "parrainage";
    if (ongletSucces === "parrainage") return rendreParrainage();
    const zone = $("succes-contenu");
    zone.replaceChildren(el("p", "chargement", "Chargement…"));
    let d;
    try {
      d = await api("GET", "/api/succes");
    } catch (e) {
      return zone.replaceChildren(el("p", "message", e.message));
    }
    // l'onglet de la chasse aux secrets : la quête en grand, un œuf par secret
    if (ongletSucces === "secrets") return zone.replaceChildren(rendreChasse(d, true));
    const haut = el("div", "succes-haut panneau");
    const anneau = el("div", "succes-anneau");
    anneau.style.setProperty("--p", `${Math.round((d.obtenus / d.total) * 100)}%`);
    anneau.append(el("b", null, `${d.obtenus}`), el("small", null, `sur ${d.total}`));
    const texte = el("div");
    texte.append(el("h2", null, d.obtenus === d.total ? "Tous les succès ! Respect." : "Ta progression"), el("p", "sous", "Bronze 5 jetons · Argent 15 jetons + coffre commun · Or 40 jetons + coffre rare · Platine 100 jetons + coffre épique · Légendaire 250 jetons + coffre légendaire. Les succès donnent aussi des points de saison."));
    if (moi && moi.coffresPrets) {
      const a = el("a", "bouton petit", "🎁 Un coffre est prêt : va l'ouvrir");
      a.href = "#coffres";
      texte.append(a);
    }
    haut.append(anneau, texte);
    const cats = el("nav", "succes-cats");
    const comptes = Object.fromEntries(d.categories.map((c) => [c.id, d.succes.filter((s) => s.cat === c.id)]));
    for (const c of [{ id: "tous", nom: "Tous" }, ...d.categories]) {
      const liste = c.id === "tous" ? d.succes : comptes[c.id];
      const b = el("button", "top-type" + (c.id === catSucces ? " actif" : ""));
      b.type = "button";
      b.append(document.createTextNode(c.nom + " "), el("small", null, `${liste.filter((s) => s.obtenu).length}/${liste.length}`));
      b.addEventListener("click", () => {
        catSucces = c.id;
        RENDUS.succes(new URLSearchParams());
      });
      cats.append(b);
    }
    vitrine = d.vitrine || [];
    vitrineMax = d.vitrineMax || 3;
    titreActuel = d.titre || null;
    tousSucces = d.succes;
    const grille = el("div", "succes-grille");
    const liste = (catSucces === "tous" ? d.succes : comptes[catSucces] || []).slice().sort((a, b) => (b.obtenu ? 1 : 0) - (a.obtenu ? 1 : 0) || b.val / b.but - a.val / a.but);
    liste.forEach((s, i) => grille.append(carteSucces(s, i)));
    zone.replaceChildren(haut, rendreChasse(d, false), rendreTitre(), rendreVitrine(), cats, grille);
  };

  // ── la chasse aux secrets (les easter eggs du site, voir secrets.js) ──
  let numOeuf = 0;
  /** Un œuf dessiné : doré et fêlé quand le secret est trouvé, en pointillés avec un « ? » sinon. */
  function oeufSvg(trouve, grand) {
    const id = "oeuf-g" + ++numOeuf;
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 48 60");
    s.setAttribute("class", "chasse-svg" + (trouve ? " trouve" : "") + (grand ? " grand" : ""));
    s.setAttribute("aria-hidden", "true");
    const forme = "M24 3C13 3 5 22 5 36c0 12 8.5 21 19 21s19-9 19-21C43 22 35 3 24 3z";
    s.innerHTML = trouve
      ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1B8"/><stop offset=".5" stop-color="#F2C14E"/><stop offset="1" stop-color="#B9792A"/></linearGradient></defs><path d="${forme}" fill="url(#${id})" stroke="#FFE08A" stroke-width="1.5"/><path d="M9 30l6 4 5-5 5 5 5-5 5 5 5-4" fill="none" stroke="#7A4A12" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="17" cy="18" rx="4" ry="6" fill="#fff" opacity=".45"/>`
      : `<path d="${forme}" fill="rgba(127,166,255,.08)" stroke="#7FA6FF" stroke-width="1.6" stroke-dasharray="3 3"/><text x="24" y="42" text-anchor="middle" font-family="Silkscreen, monospace" font-size="18" fill="#9CB8FF">?</text>`;
    return s;
  }
  /** La quête : la jauge, et (en grand, dans son onglet) un œuf par secret avec son indice. */
  function rendreChasse(d, complet) {
    const oeufs = d.succes.filter((s) => s.cat === "secrets" && s.id !== "chasseur-oeufs");
    const final = d.succes.find((s) => s.id === "chasseur-oeufs");
    const n = oeufs.filter((s) => s.obtenu).length;
    const fini = oeufs.length && n === oeufs.length;
    const bloc = el("section", "chasse panneau" + (complet ? " grande" : "") + (fini ? " finie" : ""));
    const tete = el("div", "chasse-tete");
    const texte = el("div", "chasse-texte");
    texte.append(
      el("p", "sur-titre", "QUÊTE · EASTER EGGS"),
      el("h2", null, fini ? "Tous les secrets trouvés, chasseur d'œufs !" : "La chasse aux secrets"),
      el("p", "sous", `${oeufs.length} secrets sont cachés sur le site. Chacun rapporte une récompense, et les trouver tous donne ${final && final.bonus ? final.bonus : "une récompense spéciale"}.`)
    );
    const jauge = el("div", "chasse-jauge");
    const plein = el("span");
    plein.style.width = `${oeufs.length ? (n / oeufs.length) * 100 : 0}%`;
    jauge.append(plein);
    const ligne = el("div", "chasse-ligne");
    ligne.append(jauge, el("b", "chasse-compte", `${n} / ${oeufs.length}`));
    texte.append(ligne);
    if (!complet) {
      const a = el("a", "bouton petit", fini ? "Revoir mes secrets" : "Voir les indices");
      a.href = "#succes?onglet=secrets";
      texte.append(a);
    }
    tete.append(oeufSvg(fini, true), texte);
    bloc.append(tete);
    if (!complet) return bloc;
    const grille = el("div", "chasse-grille");
    oeufs.forEach((s, i) => {
      const c = el("article", "chasse-oeuf" + (s.obtenu ? " trouve" : ""));
      c.style.setProperty("--i", i);
      c.append(oeufSvg(!!s.obtenu), el("h3", null, s.nom), el("p", "chasse-indice", s.obtenu ? "Trouvé ! " + s.desc : s.desc));
      if (s.bonus) c.append(el("p", "chasse-gain", (s.obtenu ? "Gagné : " : "Récompense : ") + s.bonus));
      if (s.obtenu) c.append(el("small", "chasse-date", "Le " + new Date(s.obtenu).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })));
      grille.append(c);
    });
    bloc.append(grille);
    return bloc;
  }

  // ── la vitrine : 3 succès épinglés, montrés sur le profil public ──
  let vitrine = [], vitrineMax = 3, tousSucces = [], titreActuel = null;

  /** Le titre d'un joueur (un succès), en ruban sous son pseudo : couleur de son palier. */
  window.badgeTitre = (t, petit) => {
    if (!t || !t.nom) return null;
    const b = el("span", `titre-joueur palier-${t.palier}${petit ? " petit" : ""}`);
    b.title = `Titre gagné avec le succès « ${t.nom} » (${PALIERS[t.palier] || t.palier})`;
    b.append(el("span", "titre-etoile", "✦"), el("span", null, t.nom));
    return b;
  };

  /** Porter un succès comme titre (id vide : l'enlever). */
  async function porterTitre(id) {
    try {
      const r = await api("POST", "/api/succes/titre", { id: id || "" });
      titreActuel = r.titre ? r.titre.id : null;
      if (moi) moi.titre = r.titre;
      if (typeof afficherMenuCompte === "function") afficherMenuCompte();
      RENDUS.succes(new URLSearchParams(location.hash.split("?")[1] || ""));
    } catch (e) {
      alert(e.message);
    }
  }

  /** Mon titre : celui que je porte, et comment en changer. */
  function rendreTitre() {
    const bloc = el("div", "titre-succes-bloc panneau");
    const s = tousSucces.find((x) => x.id === titreActuel);
    const gauche = el("div", "titre-succes-texte");
    gauche.append(el("h3", null, "Mon titre"), el("p", "sous", "Porte un succès obtenu comme titre (bouton 🎖️) : il s'affiche sous ton pseudo dans les classements, la recherche de joueurs, ton profil et le menu du site. Plus le palier est rare, plus il brille."));
    const apercu = el("div", "titre-apercu");
    const nom = el("b", "titre-pseudo", moi ? moi.name : "Ton pseudo");
    apercu.append(nom, s ? badgeTitre({ nom: s.nom, palier: s.palier }) : el("span", "titre-aucun", "Aucun titre porté"));
    if (s) {
      const x = el("button", "bouton petit secondaire", "Enlever");
      x.type = "button";
      x.addEventListener("click", () => porterTitre(""));
      apercu.append(x);
    }
    bloc.append(gauche, apercu);
    return bloc;
  }

  function rendreVitrine() {
    const bloc = el("div", "vitrine-succes panneau");
    const tete = el("div", "vitrine-tete");
    const lien = moi ? Object.assign(el("a", "lien-doux", "Voir mon profil public →"), { href: "#joueurs?p=" + encodeURIComponent(moi.name) }) : null;
    tete.append(el("h3", null, `Ma vitrine · ${vitrine.length}/${vitrineMax}`), el("p", "sous", "Épingle tes 3 plus beaux succès (bouton 📌 sur un succès obtenu) : ils s'affichent en grand sur ton profil, quand on clique sur toi."));
    if (lien) tete.append(lien);
    const cases = el("div", "vitrine-cases");
    for (let i = 0; i < vitrineMax; i++) {
      const s = tousSucces.find((x) => x.id === vitrine[i]);
      const c = el("div", "vitrine-case" + (s ? " pleine palier-" + s.palier : ""));
      if (s) {
        c.append(medailleSvg(s.palier, "obtenu"), el("b", null, s.nom), el("small", null, PALIERS[s.palier]));
        const x = el("button", "vitrine-retirer", "✕");
        x.type = "button";
        x.title = "Retirer de la vitrine";
        x.addEventListener("click", () => epingler(s.id, false));
        c.append(x);
      } else c.append(el("span", "vitrine-vide", "📌"), el("small", null, "Emplacement libre"));
      cases.append(c);
    }
    bloc.append(tete, cases);
    return bloc;
  }
  async function epingler(id, oui) {
    const ids = oui ? [...vitrine.filter((x) => x !== id), id] : vitrine.filter((x) => x !== id);
    if (ids.length > vitrineMax) return alert(`Ta vitrine est pleine (${vitrineMax} succès) : retire d'abord un succès.`);
    try {
      const r = await api("POST", "/api/succes/vitrine", { ids });
      vitrine = r.vitrine;
      RENDUS.succes(new URLSearchParams(location.hash.split("?")[1] || ""));
    } catch (e) {
      alert(e.message);
    }
  }

  function carteSucces(s, i) {
    const e = el("div", `carte-succes palier-${s.palier}${s.obtenu ? " obtenu" : ""}${s.secret ? " secret" : ""}`);
    e.style.setProperty("--i", Math.min(i, 20));
    const medaille = el("div", "medaille");
    medaille.append(medailleSvg(s.palier, s.secret ? "secret" : s.obtenu ? "obtenu" : "verrouille"));
    const corps = el("div", "succes-corps");
    const titre = el("div", "succes-titre");
    titre.append(el("b", null, s.nom), el("span", "succes-palier", PALIERS[s.palier]));
    corps.append(titre, el("p", null, s.desc));
    if (s.obtenu) corps.append(el("small", "succes-date", "Débloqué le " + new Date(s.obtenu).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })));
    else {
      const barre = el("div", "succes-barre");
      barre.style.setProperty("--p", `${Math.min(100, (s.val / s.but) * 100)}%`);
      corps.append(barre, el("small", "succes-avance", `${nombre(s.val)} / ${nombre(s.but)}`));
    }
    const gain = el("div", "succes-gain");
    gain.append(el("span", null, `+${s.recompense.jetons} jetons`));
    if (s.recompense.coffre) {
      const k = el("span", "gain-coffre");
      k.append(coffreSvg(s.recompense.coffre), document.createTextNode(" " + NOMS_RARETE[s.recompense.coffre]));
      gain.append(k);
    }
    // un secret du site rapporte en plus sa récompense propre (coffre, cosmétique)
    if (s.bonus) gain.append(el("span", "gain-bonus", "+ " + s.bonus));
    corps.append(gain);
    e.append(medaille, corps);
    if (s.obtenu) {
      const dedans = vitrine.includes(s.id);
      const p = el("button", "epingle-succes" + (dedans ? " actif" : ""), "📌");
      p.type = "button";
      p.title = dedans ? "Retirer de ma vitrine" : "Épingler sur mon profil";
      p.setAttribute("aria-pressed", String(dedans));
      p.addEventListener("click", () => epingler(s.id, !dedans));
      e.append(p);
      if (dedans) e.classList.add("epinglee");
      // le porter comme titre, sous son pseudo
      const porte = titreActuel === s.id;
      const t = el("button", "titre-bouton" + (porte ? " actif" : ""), "🎖️");
      t.type = "button";
      t.title = porte ? "C'est ton titre : clique pour l'enlever" : "Porter comme titre (sous ton pseudo)";
      t.setAttribute("aria-pressed", String(porte));
      t.addEventListener("click", () => porterTitre(porte ? "" : s.id));
      e.append(t);
      if (porte) e.classList.add("titre-porte");
    }
    return e;
  }

  // ───────────────────────── Parrainage ─────────────────────────

  async function rendreParrainage() {
    const zone = $("parrainage-contenu");
    zone.replaceChildren(el("p", "chargement", "Chargement…"));
    let d;
    try {
      d = await api("GET", "/api/parrainage");
    } catch (e) {
      return zone.replaceChildren(el("p", "message", e.message));
    }
    // l'invitation à partager
    const invite = el("div", "parrain-invite panneau");
    invite.append(el("h2", null, "Invite tes amis, gagnez ensemble"));
    invite.append(el("p", "sous", `Ton ami s'inscrit (sur le site ou dans le launcher) et indique ton pseudo comme parrain. Quand il a joué ${d.heures} h, vous êtes récompensés tous les deux.`));
    const code = el("div", "parrain-code");
    code.append(el("span", null, "Ton pseudo de parrain"), el("b", null, d.pseudo));
    const texte = `Rejoins-moi sur SparnaCraft ! Télécharge le launcher sur ${location.origin}, crée ton compte et mets « ${d.pseudo} » comme parrain : on gagne tous les deux des coffres.`;
    const copier = el("button", "bouton", "Copier le message d'invitation");
    copier.type = "button";
    copier.addEventListener("click", async () => {
      await navigator.clipboard.writeText(texte).catch(() => {});
      copier.textContent = "Copié !";
      setTimeout(() => (copier.textContent = "Copier le message d'invitation"), 2000);
    });
    code.append(copier);
    const gains = el("div", "parrain-gains");
    const gainTexte = (g) => `${g.jetons} jetons + un coffre ${NOMS_RARETE[g.coffre]}`;
    gains.append(el("div", "tuile", ""), el("div", "tuile", ""));
    gains.children[0].append(el("b", null, "Toi"), el("span", null, `par filleul validé : ${gainTexte(d.recompenses.parrain)}`));
    gains.children[1].append(el("b", null, "Ton filleul"), el("span", null, `après ${d.heures} h de jeu : ${gainTexte(d.recompenses.filleul)}`));
    invite.append(code, gains);

    // les paliers, avec les cosmétiques exclusifs
    const paliers = el("div", "parrain-paliers panneau");
    paliers.append(el("h3", null, `Paliers du parrain · ${d.valides} filleul${d.valides > 1 ? "s" : ""} validé${d.valides > 1 ? "s" : ""}`));
    const frise = el("div", "frise");
    for (const p of d.paliers) {
      const c = el("div", "palier-parrain" + (p.atteint ? " atteint" : ""));
      const visuel = el("div", "palier-visuel");
      if (p.cosmetique) {
        const t = el("canvas");
        t.width = 64;
        t.height = 72;
        dessinerVignette(t, p.cosmetique);
        visuel.append(t);
      } else if (p.coffre) visuel.append(coffreSvg(p.coffre));
      c.append(el("span", "palier-n", `${p.n} filleul${p.n > 1 ? "s" : ""}`), visuel);
      if (p.cosmetique) c.append(el("b", null, p.cosmetique.nom), el("span", "puce-rarete rarete-" + p.cosmetique.rarete, RARETES[p.cosmetique.rarete] + " · exclusif"));
      else c.append(el("b", null, `Coffre ${NOMS_RARETE[p.coffre]}`), el("small", null, `+ ${p.jetons} jetons`));
      c.append(el("small", "etat", p.atteint ? "✓ Débloqué" : `Encore ${p.n - d.valides}`));
      frise.append(c);
    }
    paliers.append(frise);

    // mes filleuls
    const liste = el("div", "parrain-filleuls panneau");
    liste.append(el("h3", null, `Tes filleuls (${d.filleuls.length})`));
    if (!d.filleuls.length) liste.append(el("p", "vide", "Personne encore : partage ton message d'invitation !"));
    for (const f of d.filleuls) {
      const ligne = el("a", "filleul" + (f.valide ? " valide" : ""));
      ligne.href = "#joueurs?p=" + encodeURIComponent(f.name);
      const barre = el("span", "succes-barre");
      barre.style.setProperty("--p", `${Math.min(100, (f.heures / d.heures) * 100)}%`);
      ligne.append(el("b", null, f.name), barre, el("small", null, f.valide ? "✓ Validé" : `${f.heures} / ${d.heures} h de jeu`));
      liste.append(ligne);
    }

    // mon parrain
    const parrain = el("div", "parrain-moi panneau");
    if (d.parrain) {
      parrain.append(el("h3", null, "Ton parrain"), el("p", null, `${d.parrain.name} t'a fait venir. ${d.parrain.valide ? "✓ Parrainage validé : vous avez reçu vos récompenses." : `Encore ${Math.max(0, d.heures - d.parrain.heures).toFixed(1)} h de jeu et vous êtes récompensés tous les deux.`}`));
    } else if (d.peutDeclarer) {
      parrain.append(el("h3", null, "Tu as été parrainé ?"), el("p", "sous", `Indique le pseudo de ton parrain avant le ${new Date(d.finDeclaration).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.`));
      parrain.append(formulaireParrain(() => rendreParrainage()));
    } else {
      parrain.append(el("h3", null, "Ton parrain"), el("p", "doux", "Tu n'as pas de parrain (il se déclare dans les 7 jours après l'inscription)."));
    }
    zone.replaceChildren(invite, paliers, liste, parrain);
  }

  function formulaireParrain(ensuite) {
    const f = el("form", "form-parrain");
    const champ = el("input");
    champ.name = "parrain";
    champ.placeholder = "Pseudo de ton parrain";
    champ.maxLength = 16;
    champ.required = true;
    const b = el("button", "bouton", "Valider");
    b.type = "submit";
    const msg = el("p", "message");
    f.append(champ, b, msg);
    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      b.disabled = true;
      try {
        const r = await api("POST", "/api/parrainage", { pseudo: champ.value.trim() });
        msg.textContent = `${r.parrain} est ton parrain : joue 2 h et vous serez récompensés tous les deux !`;
        msg.classList.add("ok");
        await chargerMoi();
        setTimeout(ensuite, 1400);
      } catch (e) {
        msg.textContent = e.message;
        b.disabled = false;
      }
    });
    return f;
  }

  // ───────────────────────── Nouveau compte : « As-tu été parrainé ? » (une fois) ─────────────────────────

  function demanderParrain() {
    if (!moi || !moi.parrainPossible || localStorage.getItem("sparnacraft.parrain-demande") || document.querySelector(".question-parrain")) return;
    localStorage.setItem("sparnacraft.parrain-demande", "1");
    const voile = el("div", "ouverture-coffre question-parrain lance ouvert");
    const carte = el("div", "carte-auth question-carte");
    carte.append(el("h2", null, "Bienvenue sur SparnaCraft !"), el("p", "sous", "Un ami t'a fait venir ? Indique son pseudo : quand tu auras joué 2 h, vous gagnerez tous les deux un coffre et des jetons."));
    carte.append(formulaireParrain(() => voile.remove()));
    const non = el("button", "bouton secondaire", "Non, personne");
    non.type = "button";
    non.addEventListener("click", () => voile.remove());
    carte.append(non);
    voile.append(carte);
    document.body.append(voile);
  }
  window.addEventListener("hashchange", () => setTimeout(demanderParrain, 600));
  setTimeout(demanderParrain, 1500);
})();
