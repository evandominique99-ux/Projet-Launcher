// Site SparnaCraft : la page Économie (Communauté → Économie, #economie), ouverte à tous. Le cours
// du jeton dans le temps (son pouvoir d'achat, base 100 au premier relevé), les jetons en
// circulation et la répartition des soldes. Rien de personnel : seulement des totaux.
// Chargé après app.js (api, el, $, RENDUS, nombre).
"use strict";
(() => {
  const COUL = { trait: "#7FA6FF", aire: "rgba(127, 166, 255, .16)", base: "rgba(232, 238, 255, .32)", grille: "rgba(157, 187, 255, .10)", texte: "#9AA9C9", fort: "#E8EEFF", fond: "#0B1226" };
  const PERIODES = [["jour", "24 h", 86400000], ["semaine", "7 jours", 7 * 86400000], ["mois", "30 jours", 30 * 86400000], ["tout", "Tout", Infinity]];
  let donnees = null;
  let periode = "mois";

  const virgule = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString("fr-FR");
  const dateCourte = (t, ecart) => new Date(t).toLocaleString("fr-FR", ecart <= 2 * 86400000 ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short" });
  const dateLongue = (t) => new Date(t).toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  /** Une variation en pour cent : flèche, signe et mot (jamais la couleur seule). */
  function variation(v, libelle) {
    const e = el("span", "eco-var");
    if (v === null || v === undefined) {
      e.classList.add("neutre");
      e.textContent = `— ${libelle}`;
      return e;
    }
    e.classList.add(v > 0 ? "hausse" : v < 0 ? "baisse" : "neutre");
    e.textContent = `${v > 0 ? "▲ +" : v < 0 ? "▼ " : "■ "}${virgule(v)} % ${libelle}`;
    e.title = v > 0 ? "Le jeton vaut plus qu'avant" : v < 0 ? "Le jeton vaut moins qu'avant" : "Stable";
    return e;
  }

  /** Une toile à la taille de son bloc (nette sur les écrans à haute densité). */
  function toile(parent, hauteur) {
    const boite = el("div", "eco-graphe");
    const c = document.createElement("canvas");
    const bulle = el("div", "eco-bulle");
    bulle.hidden = true;
    bulle.setAttribute("role", "status");
    boite.append(c, bulle);
    parent.append(boite);
    const dpr = window.devicePixelRatio || 1;
    const L = Math.max(280, boite.clientWidth || 640);
    c.width = L * dpr;
    c.height = hauteur * dpr;
    c.style.height = hauteur + "px";
    const ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);
    return { c, ctx, L, H: hauteur, bulle };
  }
  /** Des bornes rondes pour l'axe, autour des valeurs. */
  function bornes(vals, { base = null, zero = false } = {}) {
    let min = Math.min(...vals, ...(base !== null ? [base] : []));
    let max = Math.max(...vals, ...(base !== null ? [base] : []));
    if (zero) min = 0;
    if (max === min) { max += 1; min = zero ? 0 : min - 1; }
    const marge = (max - min) * 0.08;
    // un pas rond (1, 2, 2,5 ou 5 × 10ⁿ) pour 4 graduations
    const bas0 = zero ? 0 : min - marge, haut0 = max + marge;
    const p10 = Math.pow(10, Math.floor(Math.log10((haut0 - bas0) / 4)));
    for (const k of zero ? [1, 2, 3, 5, 10, 20, 30, 50] : [1, 2, 2.5, 5, 10, 20, 25, 50]) {
      const pas = k * p10;
      const bas = Math.floor(bas0 / pas) * pas;
      if (bas + 4 * pas >= haut0) return [bas, bas + 4 * pas];
    }
    return [bas0, haut0];
  }

  /** Une courbe dans le temps, avec un viseur et une bulle au survol (ou au doigt). */
  function courbe(parent, points, { unite = "", base = null, zero = false, decimales = 0, nom = "" } = {}) {
    const { c, ctx, L, H, bulle } = toile(parent, 280);
    const m = { g: 52, d: 16, h: 16, b: 28 };
    if (points.length < 2) {
      ctx.fillStyle = COUL.texte;
      ctx.font = "14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Pas encore assez de relevés sur cette période : un point par heure.", L / 2, H / 2);
      return;
    }
    const x0 = points[0].x, x1 = points[points.length - 1].x;
    const [bas, haut] = bornes(points.map((p) => p.y), { base, zero });
    const px = (x) => m.g + ((x - x0) / (x1 - x0 || 1)) * (L - m.g - m.d);
    const py = (y) => H - m.b - ((y - bas) / (haut - bas)) * (H - m.h - m.b);
    const fmt = (v) => (decimales ? virgule(v, decimales) : nombre(Math.round(v)));
    const dessiner = (survol) => {
      ctx.clearRect(0, 0, L, H);
      // la grille, discrète, et les valeurs à gauche
      ctx.font = "11px system-ui, sans-serif";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const v = bas + ((haut - bas) * i) / 4;
        const y = py(v);
        ctx.strokeStyle = COUL.grille;
        ctx.beginPath(); ctx.moveTo(m.g, y); ctx.lineTo(L - m.d, y); ctx.stroke();
        ctx.fillStyle = COUL.texte; ctx.textAlign = "right"; ctx.textBaseline = "middle";
        ctx.fillText(fmt(v), m.g - 8, y);
      }
      // les dates en bas
      ctx.textBaseline = "top";
      for (const [k, a] of [[0, "left"], [0.5, "center"], [1, "right"]]) {
        ctx.textAlign = a;
        ctx.fillText(dateCourte(x0 + (x1 - x0) * k, x1 - x0), m.g + (L - m.g - m.d) * k, H - m.b + 9);
      }
      // la ligne de base (100 = la valeur du départ), en pointillés
      if (base !== null && base >= bas && base <= haut) {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = COUL.base;
        ctx.beginPath(); ctx.moveTo(m.g, py(base)); ctx.lineTo(L - m.d, py(base)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = COUL.texte; ctx.textAlign = "left"; ctx.textBaseline = "bottom";
        ctx.fillText("base " + base, m.g + 4, py(base) - 3);
      }
      // l'aire puis le trait de 2 px
      const chemin = () => { ctx.beginPath(); points.forEach((p, i) => (i ? ctx.lineTo(px(p.x), py(p.y)) : ctx.moveTo(px(p.x), py(p.y)))); };
      chemin();
      ctx.lineTo(px(x1), H - m.b); ctx.lineTo(px(x0), H - m.b); ctx.closePath();
      const grad = ctx.createLinearGradient(0, m.h, 0, H - m.b);
      grad.addColorStop(0, "rgba(127, 166, 255, .26)");
      grad.addColorStop(1, "rgba(127, 166, 255, 0)");
      ctx.fillStyle = grad; ctx.fill();
      chemin();
      ctx.strokeStyle = COUL.trait; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
      // la dernière valeur, au bout
      const d = points[points.length - 1];
      ctx.beginPath(); ctx.arc(px(d.x), py(d.y), 4, 0, Math.PI * 2);
      ctx.fillStyle = COUL.trait; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = COUL.fond; ctx.stroke();
      ctx.fillStyle = COUL.fort; ctx.font = "600 12px system-ui, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "bottom";
      ctx.fillText(fmt(d.y) + unite, px(d.x) - 6, py(d.y) - 8);
      if (survol) {
        ctx.strokeStyle = "rgba(232, 238, 255, .35)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px(survol.x), m.h); ctx.lineTo(px(survol.x), H - m.b); ctx.stroke();
        ctx.beginPath(); ctx.arc(px(survol.x), py(survol.y), 5, 0, Math.PI * 2);
        ctx.fillStyle = COUL.trait; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = COUL.fond; ctx.stroke();
      }
    };
    dessiner(null);
    const viser = (clientX) => {
      const r = c.getBoundingClientRect();
      const x = x0 + ((clientX - r.left - m.g) / (L - m.g - m.d)) * (x1 - x0);
      let p = points[0];
      for (const q of points) if (Math.abs(q.x - x) < Math.abs(p.x - x)) p = q;
      dessiner(p);
      bulle.hidden = false;
      const lignes = [el("b", null, fmt(p.y) + unite), el("span", null, dateLongue(p.x))];
      if (p.detail) lignes.push(el("span", null, p.detail));
      bulle.replaceChildren(...lignes);
      bulle.style.left = Math.min(L - 200, Math.max(0, px(p.x) + 12)) + "px";
      bulle.style.top = Math.max(0, py(p.y) - 70) + "px";
    };
    c.addEventListener("pointermove", (e) => viser(e.clientX));
    c.addEventListener("pointerdown", (e) => viser(e.clientX));
    c.addEventListener("pointerleave", () => { bulle.hidden = true; dessiner(null); });
    c.setAttribute("role", "img");
    c.setAttribute("aria-label", `${nom} : de ${fmt(points[0].y)}${unite} à ${fmt(points[points.length - 1].y)}${unite}`);
  }

  /** Des barres (une seule série) : [{ nom, valeur, detail }], avec une bulle au survol. */
  function barres(parent, liste) {
    const { c, ctx, L, H, bulle } = toile(parent, 220);
    const m = { g: 40, d: 10, h: 14, b: 30 };
    const [, haut] = bornes(liste.map((d) => d.valeur), { zero: true });
    const pas = (L - m.g - m.d) / liste.length;
    const larg = Math.min(64, pas - 6);
    const geo = liste.map((d, i) => {
      const h = (d.valeur / haut) * (H - m.h - m.b);
      return { x: m.g + i * pas + (pas - larg) / 2, y: H - m.b - h, w: larg, h, d };
    });
    const dessiner = (survol) => {
      ctx.clearRect(0, 0, L, H);
      ctx.font = "11px system-ui, sans-serif";
      for (let i = 0; i <= 4; i++) {
        const v = (haut * i) / 4;
        const y = H - m.b - (v / haut) * (H - m.h - m.b);
        ctx.strokeStyle = COUL.grille; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(m.g, y); ctx.lineTo(L - m.d, y); ctx.stroke();
        ctx.fillStyle = COUL.texte; ctx.textAlign = "right"; ctx.textBaseline = "middle";
        ctx.fillText(nombre(Math.round(v)), m.g - 8, y);
      }
      for (const g of geo) {
        ctx.fillStyle = g === survol ? "#A9C4FF" : COUL.trait;
        const r = Math.min(4, g.w / 2, g.h);
        ctx.beginPath();
        ctx.moveTo(g.x, g.y + g.h); ctx.lineTo(g.x, g.y + r); ctx.quadraticCurveTo(g.x, g.y, g.x + r, g.y);
        ctx.lineTo(g.x + g.w - r, g.y); ctx.quadraticCurveTo(g.x + g.w, g.y, g.x + g.w, g.y + r); ctx.lineTo(g.x + g.w, g.y + g.h);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = COUL.texte; ctx.textAlign = "center"; ctx.textBaseline = "top";
        ctx.fillText(g.d.nom, g.x + g.w / 2, H - m.b + 9);
      }
    };
    dessiner(null);
    c.addEventListener("pointermove", (e) => {
      const x = e.clientX - c.getBoundingClientRect().left;
      const g = geo.find((q) => x >= q.x - (pas - larg) / 2 && x <= q.x + q.w + (pas - larg) / 2);
      dessiner(g);
      bulle.hidden = !g;
      if (!g) return;
      bulle.replaceChildren(el("b", null, `${nombre(g.d.valeur)} joueur${g.d.valeur > 1 ? "s" : ""}`), el("span", null, g.d.detail));
      bulle.style.left = Math.min(L - 200, Math.max(0, g.x)) + "px";
      bulle.style.top = Math.max(0, g.y - 58) + "px";
    });
    c.addEventListener("pointerleave", () => { bulle.hidden = true; dessiner(null); });
  }

  const tuile = (valeur, nom, ...plus) => {
    const t = el("div", "eco-tuile");
    t.append(el("b", null, valeur), el("span", null, nom), ...plus);
    return t;
  };
  const bloc = (titre, aide) => {
    const b = el("section", "panneau eco-bloc");
    const tete = el("div", "eco-bloc-tete");
    const h = el("div");
    h.append(el("h2", null, titre));
    if (aide) h.append(el("p", "eco-aide", aide));
    tete.append(h);
    b.append(tete);
    return { b, tete };
  };

  /** Le tableau des chiffres, pour qui préfère lire (ou ne voit pas le graphique). */
  function tableauChiffres(points) {
    const d = el("details", "eco-chiffres");
    d.append(el("summary", null, "Voir les chiffres"));
    const t = el("table");
    t.innerHTML = "<thead><tr><th>Relevé</th><th>Cours</th><th>Jetons en circulation</th><th>Par joueur</th><th>Joueurs</th></tr></thead><tbody></tbody>";
    for (const p of points.slice(-48).reverse()) {
      const tr = el("tr");
      tr.append(el("td", null, dateLongue(p.quand)), el("td", null, virgule(p.cours)), el("td", null, nombre(p.jetons)), el("td", null, virgule(p.parJoueur)), el("td", null, nombre(p.joueurs)));
      t.tBodies[0].append(tr);
    }
    d.append(t);
    return d;
  }

  function dessinerPage() {
    const d = donnees;
    const zone = $("economie-contenu");
    const duree = PERIODES.find((p) => p[0] === periode)[2];
    const debut = d.maintenant - duree;
    const pts = d.historique.filter((p) => p.quand >= debut);

    // les filtres de période, au-dessus des graphiques
    const filtres = el("div", "seg eco-periodes");
    filtres.setAttribute("role", "group");
    filtres.setAttribute("aria-label", "Période");
    for (const [id, nom] of PERIODES) {
      const b = el("button", id === periode ? "actif" : "", nom);
      b.type = "button";
      b.setAttribute("aria-pressed", String(id === periode));
      b.addEventListener("click", () => { periode = id; dessinerPage(); });
      filtres.append(b);
    }

    // le cours en grand
    const vars = el("div", "eco-vars");
    vars.append(variation(d.variations.jour, "en 24 h"), variation(d.variations.semaine, "en 7 jours"), variation(d.variations.mois, "en 30 jours"));
    const cours = el("div", "panneau eco-cours");
    const gauche = el("div");
    gauche.append(el("p", "sur-titre", "COURS DU JETON"), el("p", "eco-cours-valeur", virgule(d.cours)), vars);
    const explique = el("p", "eco-aide", "Le cours suit le pouvoir d'achat du jeton : quand il y a plus de jetons par joueur, chacun vaut un peu moins (comme l'inflation). Base 100 : le premier relevé. Au-dessus de 100, ton jeton vaut plus qu'au départ.");
    cours.append(gauche, explique);

    const tuiles = el("div", "eco-tuiles");
    tuiles.append(
      tuile(nombre(d.jetons.total), "jetons en circulation"),
      tuile(nombre(d.jetons.moyenne), "jetons par joueur, en moyenne", el("small", null, `médiane ${nombre(d.jetons.mediane)}`)),
      tuile(nombre(d.joueurs), "joueurs", el("small", null, `${nombre(d.actifs7j)} venus cette semaine`)),
      tuile(nombre(d.cosmetiques.possedes), "cosmétiques débloqués", el("small", null, `${nombre(d.coffresOuverts)} coffres ouverts`)),
      tuile(nombre(d.votes), "votes pour le serveur"),
    );

    const g1 = bloc("Le cours du jeton", "Survole la courbe (ou touche-la) pour voir chaque relevé.");
    g1.tete.append(filtres);
    const g2 = bloc("Jetons en circulation", "La somme des jetons de tous les joueurs. Ils entrent par les votes, la loterie, les succès et les coffres, et sortent dans la boutique.");
    const g3 = bloc("Qui a combien ?", "Le nombre de joueurs par tranche de solde.");
    const grille = el("div", "eco-grille");
    grille.append(g2.b, g3.b);
    // les blocs d'abord dans la page : les graphiques prennent la largeur de leur bloc
    zone.replaceChildren(cours, tuiles, g1.b, grille);
    courbe(g1.b, pts.map((p) => ({ x: p.quand, y: p.cours, detail: `${virgule(p.parJoueur)} jetons par joueur` })), { base: 100, decimales: 1, nom: "Cours du jeton" });
    g1.b.append(tableauChiffres(d.historique));
    courbe(g2.b, pts.map((p) => ({ x: p.quand, y: p.jetons, detail: `${nombre(p.joueurs)} joueurs` })), { zero: true, nom: "Jetons en circulation", unite: " jetons" });
    barres(g3.b, d.repartition.map((r) => ({ nom: r.a === null ? `${r.de}+` : r.de === r.a ? String(r.de) : `${r.de}–${r.a}`, valeur: r.n, detail: r.a === null ? `${r.de} jetons ou plus` : r.de === r.a ? `${r.de} jeton` : `de ${r.de} à ${r.a} jetons` })));
  }

  // les graphiques, pour les autres pages (market.js)
  window.GRAPHES = { courbe, barres, virgule };

  RENDUS.economie = async () => {
    const zone = $("economie-contenu");
    if (!donnees) zone.replaceChildren(el("p", "chargement", "Chargement…"));
    try {
      donnees = await api("GET", "/api/economie");
    } catch (e) {
      zone.replaceChildren(el("p", "chargement", e.message));
      return;
    }
    dessinerPage();
  };
  let minuterie;
  window.addEventListener("resize", () => {
    clearTimeout(minuterie);
    minuterie = setTimeout(() => { if (donnees && $("page-economie").classList.contains("visible")) dessinerPage(); }, 200);
  });
})();
