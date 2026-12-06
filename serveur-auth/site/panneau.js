// Site SparnaCraft : le panneau d'administration de l'équipe (#panneau). Réservé aux comptes admin et
// staff, et verrouillé par un code personnel (en plus de la connexion). Vue d'ensemble de l'économie
// (jetons en circulation, répartition des soldes, cosmétiques, coffres), fiches des joueurs (donner
// ou retirer jetons, coffres, cosmétiques et avantages), qui possède et qui porte chaque cosmétique,
// les récompenses des prochaines saisons, les annonces et cadeaux pour tous, l'équipe et le journal. Chargé après app.js (api, el, $, RENDUS, moi, message, nombre).
"use strict";
(() => {
  const CLE_SESSION = "sc-panneau";
  const RARETES = ["commun", "rare", "epique", "legendaire", "mythique"];
  const NOMS_RARETE = { commun: "Commun", rare: "Rare", epique: "Épique", legendaire: "Légendaire", mythique: "Mythique" };
  const NOMS_TYPE = { cape: "Cape", chapeau: "Chapeau", masque: "Masque", ailes: "Dos" };
  const ACTIONS = {
    "code-choisi": "a choisi son code", "code-change": "a changé son code", "code-faux": "code faux", ouverture: "a ouvert le panneau",
    jetons: "jetons", coffres: "coffres donnés", "cosmetique-donne": "cosmétique donné", "cosmetique-retire": "cosmétique retiré",
    role: "rôle changé", "code-reinitialise": "code réinitialisé",
    recompense: "récompense donnée", "market-depot": "dépôt market", "soutien-livre": "commande livrée", "soutien-offert": "offre offerte", "cadeau-tous": "cadeau à tous", annonce: "annonce envoyée", saison: "saison préparée", "support-reponse": "réponse au support", "support-statut": "demande de support classée",
  };
  const TYPES_RECOMPENSE = [["cosmetique", "✨ Cosmétique"], ["jetons", "🪙 Jetons"], ["coffre", "🎁 Coffres"], ["tours", "🗝️ Tours de loterie"], ["emplacement", "📦 Emplacement de coffre"], ["express", "⚡ Ouverture express"]];
  const zone = () => $("panneau-contenu");
  const etat = { onglet: "ensemble", role: null, cosmetiques: null, joueurs: null, tri: { joueurs: ["derniere", -1], cosmetiques: ["possedes", -1] } };

  // ───── les appels : le jeton du panneau en plus de la connexion ─────
  async function appel(methode, chemin, corps) {
    const entetes = { "Content-Type": "application/json", "X-Panneau": sessionStorage.getItem(CLE_SESSION) || "" };
    const jeton = localStorage.getItem(CLE_JETON);
    if (jeton) entetes.Authorization = "Bearer " + jeton;
    const r = await fetch(chemin, { method: methode, headers: entetes, body: corps === undefined ? undefined : JSON.stringify(corps) });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401 && d.error === "PanneauFerme") {
      sessionStorage.removeItem(CLE_SESSION);
      verrou();
      throw new Error(d.errorMessage);
    }
    if (!r.ok) throw new Error(d.errorMessage || "Le serveur ne répond pas comme prévu.");
    return d;
  }
  const date = (t) => (t ? new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—");
  const dateHeure = (t) => (t ? new Date(t).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");
  const depuis = (t) => {
    if (!t) return "jamais";
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 2) return "à l'instant";
    if (m < 60) return `il y a ${m} min`;
    if (m < 48 * 60) return `il y a ${Math.round(m / 60)} h`;
    return `il y a ${Math.round(m / 1440)} j`;
  };
  const heures = (ms) => `${Math.round((ms || 0) / 3600000)} h`;
  const bouton = (texte, classe = "bouton", type = "button") => Object.assign(el("button", classe, texte), { type });
  const champ = (attrs) => Object.assign(document.createElement("input"), attrs);
  const choix = (options, valeur) => {
    const s = document.createElement("select");
    for (const [v, t] of options) s.append(Object.assign(document.createElement("option"), { value: v, textContent: t, selected: v === valeur }));
    return s;
  };

  // ───── le verrou : choisir son code, ou l'entrer ─────
  async function verrou() {
    let e;
    try {
      e = await api("GET", "/api/panneau/etat");
    } catch (err) {
      zone().replaceChildren(el("p", "pn-vide", err.statut === 401 ? "Connecte-toi d'abord." : err.message));
      return;
    }
    etat.role = e.role;
    if (e.ouvert) return tableau();
    const carte = el("form", "panneau pn-verrou");
    const msg = el("p", "message");
    carte.append(el("p", "sur-titre", e.role === "admin" ? "ADMIN" : "STAFF"));
    if (!e.codeDefini) {
      carte.append(el("h2", null, "Choisis ton code du panneau"), el("p", "pn-aide", "Il protège le panneau même si quelqu'un entre sur ton compte. De 6 à 32 caractères, garde-le pour toi : il n'est jamais affiché ni envoyé par e-mail."));
      const a = champ({ type: "password", autocomplete: "new-password", placeholder: "Ton code", minLength: 6, maxLength: 32, required: true });
      const b = champ({ type: "password", autocomplete: "new-password", placeholder: "Encore une fois", minLength: 6, maxLength: 32, required: true });
      carte.append(a, b, bouton("Enregistrer et ouvrir", "bouton", "submit"), msg);
      carte.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        if (a.value !== b.value) return message(msg, "Les deux codes ne sont pas pareils.");
        try {
          await api("POST", "/api/panneau/code", { code: a.value });
          const r = await api("POST", "/api/panneau/ouvrir", { code: a.value });
          sessionStorage.setItem(CLE_SESSION, r.jeton);
          tableau();
        } catch (err) { message(msg, err.message); }
      });
    } else {
      carte.append(el("h2", null, "Panneau verrouillé"), el("p", "pn-aide", "Entre ton code du panneau. Il se referme tout seul après 30 minutes sans rien faire."));
      const a = champ({ type: "password", autocomplete: "current-password", placeholder: "Ton code", maxLength: 32, required: true });
      carte.append(a, bouton("Ouvrir", "bouton", "submit"), msg);
      carte.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        try {
          const r = await api("POST", "/api/panneau/ouvrir", { code: a.value });
          sessionStorage.setItem(CLE_SESSION, r.jeton);
          tableau();
        } catch (err) { a.value = ""; message(msg, err.message); }
      });
      setTimeout(() => a.focus(), 50);
    }
    zone().replaceChildren(carte);
  }

  // ───── le tableau de bord : ses onglets ─────
  const ONGLETS = [["ensemble", "Vue d'ensemble"], ["joueurs", "Joueurs"], ["cosmetiques", "Cosmétiques"], ["saisons", "Saisons"], ["quetes", "Quêtes"], ["soutien", "Soutien"], ["support", "Support"], ["outils", "Outils"], ["equipe", "Équipe"], ["journal", "Journal"], ["code", "Mon code"]];
  function tableau(onglet = etat.onglet) {
    etat.onglet = onglet;
    const haut = el("div", "pn-haut");
    const seg = el("div", "seg pn-onglets");
    for (const [id, nom] of ONGLETS) {
      const b = bouton(nom, id === onglet ? "actif" : "");
      // les demandes de support à traiter : une pastille sur l'onglet
      if (id === "support" && moi && moi.support) b.append(el("span", "pastille-troc pn-pastille", String(moi.support)));
      b.addEventListener("click", () => tableau(id));
      seg.append(b);
    }
    const fermer = bouton("Verrouiller", "bascule");
    fermer.addEventListener("click", async () => { await appel("POST", "/api/panneau/fermer").catch(() => {}); sessionStorage.removeItem(CLE_SESSION); verrou(); });
    haut.append(seg, el("span", "pn-role", etat.role === "admin" ? "Admin" : "Staff"), fermer);
    const corps = el("div", "pn-corps");
    corps.append(el("p", "pn-vide", "Chargement…"));
    zone().replaceChildren(haut, corps);
    ({ ensemble, joueurs, cosmetiques, saisons, quetes, soutien, support, outils, equipe, journal, code })[onglet](corps).catch((e) => corps.replaceChildren(el("p", "pn-vide", e.message)));
  }

  // ───── les graphiques (canvas) : une courbe, des barres, une infobulle au survol ─────
  const COUL = { trait: "#7FA6FF", aire: "rgba(127, 166, 255, .16)", grille: "rgba(157, 187, 255, .12)", texte: "#9AA9C9", fort: "#E8EEFF" };
  function toile(parent, hauteur = 220) {
    const boite = el("div", "pn-graphe");
    const c = document.createElement("canvas");
    const bulle = el("div", "pn-bulle");
    bulle.hidden = true;
    boite.append(c, bulle);
    parent.append(boite);
    const dpr = window.devicePixelRatio || 1;
    const L = Math.max(280, boite.clientWidth || 560);
    c.width = L * dpr;
    c.height = hauteur * dpr;
    c.style.height = hauteur + "px";
    const ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);
    return { c, ctx, L, H: hauteur, bulle, boite };
  }
  const arrondi = (v) => { if (v <= 10) return 10; const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / p) * p; };
  function axes(ctx, L, H, m, max, etiquette = (v) => nombre(v)) {
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillStyle = COUL.texte;
    ctx.strokeStyle = COUL.grille;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = m.h + ((H - m.h - m.b) * i) / 4;
      ctx.beginPath(); ctx.moveTo(m.g, y); ctx.lineTo(L - m.d, y); ctx.stroke();
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.fillText(etiquette(Math.round(max * (1 - i / 4))), m.g - 6, y);
    }
  }
  /** La courbe d'une série dans le temps : points [{ x: temps, y }], survol : la valeur au plus près. */
  function courbe(parent, points, { titre = "", unite = "" } = {}) {
    const t = toile(parent);
    const { ctx, L, H, c, bulle } = t;
    const m = { g: 56, d: 14, h: 12, b: 26 };
    if (points.length < 2) {
      ctx.fillStyle = COUL.texte; ctx.font = "13px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("L'historique se remplit : un point par heure.", L / 2, H / 2);
      return;
    }
    const x0 = points[0].x, x1 = points[points.length - 1].x;
    const max = arrondi(Math.max(...points.map((p) => p.y)) * 1.1);
    const px = (x) => m.g + ((x - x0) / (x1 - x0 || 1)) * (L - m.g - m.d);
    const py = (y) => H - m.b - (y / max) * (H - m.h - m.b);
    const dessiner = (survol) => {
      ctx.clearRect(0, 0, L, H);
      axes(ctx, L, H, m, max);
      // les dates en bas : début, milieu, fin
      ctx.fillStyle = COUL.texte; ctx.textBaseline = "top";
      for (const [k, a] of [[0, "left"], [0.5, "center"], [1, "right"]]) { ctx.textAlign = a; ctx.fillText(date(x0 + (x1 - x0) * k), m.g + (L - m.g - m.d) * k, H - m.b + 8); }
      // l'aire, puis le trait de 2 px
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(px(p.x), py(p.y)) : ctx.moveTo(px(p.x), py(p.y))));
      ctx.lineTo(px(x1), H - m.b); ctx.lineTo(px(x0), H - m.b); ctx.closePath();
      ctx.fillStyle = COUL.aire; ctx.fill();
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(px(p.x), py(p.y)) : ctx.moveTo(px(p.x), py(p.y))));
      ctx.strokeStyle = COUL.trait; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.stroke();
      // la dernière valeur, écrite au bout
      const d = points[points.length - 1];
      ctx.fillStyle = COUL.fort; ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.font = "600 12px system-ui, sans-serif";
      ctx.fillText(nombre(d.y) + unite, px(d.x), py(d.y) - 6);
      if (survol) {
        ctx.strokeStyle = "rgba(232, 238, 255, .35)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px(survol.x), m.h); ctx.lineTo(px(survol.x), H - m.b); ctx.stroke();
        ctx.beginPath(); ctx.arc(px(survol.x), py(survol.y), 4.5, 0, Math.PI * 2);
        ctx.fillStyle = COUL.trait; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#0B1226"; ctx.stroke();
      }
    };
    dessiner(null);
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      const x = x0 + ((e.clientX - r.left - m.g) / (L - m.g - m.d)) * (x1 - x0);
      let p = points[0];
      for (const q of points) if (Math.abs(q.x - x) < Math.abs(p.x - x)) p = q;
      dessiner(p);
      bulle.hidden = false;
      bulle.replaceChildren(el("b", null, nombre(p.y) + unite), el("span", null, (titre ? titre + " · " : "") + dateHeure(p.x)));
      bulle.style.left = Math.min(L - 170, Math.max(0, px(p.x) + 10)) + "px";
      bulle.style.top = Math.max(0, py(p.y) - 50) + "px";
    });
    c.addEventListener("pointerleave", () => { bulle.hidden = true; dessiner(null); });
  }
  /** Des barres verticales (une série) : [{ nom, valeur, detail }], survol : la valeur. */
  function barres(parent, donnees, { unite = "" } = {}) {
    const t = toile(parent, 200);
    const { ctx, L, H, c, bulle } = t;
    const m = { g: 44, d: 10, h: 12, b: 30 };
    const max = arrondi(Math.max(1, ...donnees.map((d) => d.valeur)));
    const pas = (L - m.g - m.d) / donnees.length;
    const larg = Math.min(56, pas - 2); // 2 px d'écart entre les barres, au moins
    const geo = donnees.map((d, i) => {
      const h = (d.valeur / max) * (H - m.h - m.b);
      return { x: m.g + i * pas + (pas - larg) / 2, y: H - m.b - h, w: larg, h, d };
    });
    const dessiner = (survol) => {
      ctx.clearRect(0, 0, L, H);
      axes(ctx, L, H, m, max);
      for (const g of geo) {
        ctx.fillStyle = g === survol ? "#A9C4FF" : COUL.trait;
        const r = Math.min(4, g.w / 2, g.h); // le haut arrondi de 4 px, posé sur la ligne de base
        ctx.beginPath();
        ctx.moveTo(g.x, g.y + g.h); ctx.lineTo(g.x, g.y + r); ctx.quadraticCurveTo(g.x, g.y, g.x + r, g.y);
        ctx.lineTo(g.x + g.w - r, g.y); ctx.quadraticCurveTo(g.x + g.w, g.y, g.x + g.w, g.y + r); ctx.lineTo(g.x + g.w, g.y + g.h);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = COUL.texte; ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
        ctx.fillText(g.d.nom, g.x + g.w / 2, H - m.b + 8);
      }
    };
    dessiner(null);
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      const x = e.clientX - r.left;
      const g = geo.find((q) => x >= q.x - (pas - larg) / 2 && x <= q.x + q.w + (pas - larg) / 2);
      dessiner(g);
      bulle.hidden = !g;
      if (!g) return;
      bulle.replaceChildren(el("b", null, nombre(g.d.valeur) + unite), el("span", null, g.d.detail || g.d.nom));
      bulle.style.left = Math.min(L - 170, Math.max(0, g.x)) + "px";
      bulle.style.top = Math.max(0, g.y - 52) + "px";
    });
    c.addEventListener("pointerleave", () => { bulle.hidden = true; dessiner(null); });
  }
  /** Une carte de chiffre : un grand nombre, son nom, une précision. */
  const tuile = (valeur, nom, precision = "") => {
    const t = el("div", "pn-tuile");
    t.append(el("b", null, valeur), el("span", null, nom));
    if (precision) t.append(el("small", null, precision));
    return t;
  };
  const bloc = (titre, sous = "") => {
    const b = el("section", "panneau pn-bloc");
    b.append(el("h3", null, titre));
    if (sous) b.append(el("p", "pn-aide", sous));
    return b;
  };

  // ───── l'éditeur d'une récompense : son type, puis ce qu'il faut (cosmétique, nombre, rareté, durée) ─────
  async function chargerCosmetiques() {
    if (!etat.cosmetiques) etat.cosmetiques = (await appel("GET", "/api/panneau/cosmetiques")).cosmetiques;
    let l = document.getElementById("pn-liste-cos");
    if (!l) {
      l = document.createElement("datalist");
      l.id = "pn-liste-cos";
      for (const c of etat.cosmetiques) l.append(Object.assign(document.createElement("option"), { value: `${c.nom} · ${c.id}` }));
      document.body.append(l);
    }
    return etat.cosmetiques;
  }
  /** Le cosmétique tapé (« Nom · id », un nom exact ou un id). */
  const idCosmetique = (v) => {
    v = v.trim();
    const m = v.match(/·\s*([a-z0-9-]+)$/);
    if (m) return m[1];
    const c = (etat.cosmetiques || []).find((x) => x.nom.toLowerCase() === v.toLowerCase());
    return c ? c.id : v;
  };
  /** Une ligne pour composer une récompense ; valeur() la renvoie, prête pour le serveur. */
  function editeurRecompense(typeDepart = "jetons") {
    const ligne = el("div", "pn-ligne pn-editeur");
    const type = choix(TYPES_RECOMPENSE, typeDepart);
    const cos = champ({ type: "text", placeholder: "Nom du cosmétique", className: "pn-large" });
    cos.setAttribute("list", "pn-liste-cos");
    const n = champ({ type: "number", value: 100, min: 1, step: 1, className: "pn-nombre" });
    const rar = choix(RARETES.map((r) => [r, NOMS_RARETE[r]]), "legendaire");
    const h = choix([["24", "1 jour"], ["72", "3 jours"], ["168", "7 jours"], ["336", "14 jours"], ["720", "30 jours"]], "168");
    const montrer = () => {
      const t = type.value;
      cos.hidden = t !== "cosmetique";
      n.hidden = !["jetons", "coffre", "tours", "emplacement"].includes(t);
      rar.hidden = t !== "coffre";
      h.hidden = t !== "express";
      n.max = t === "emplacement" ? 4 : t === "coffre" ? 20 : t === "tours" ? 100 : 100000;
      if (t === "coffre" || t === "emplacement") n.value = 1;
      else if (t === "tours") n.value = 5;
      else if (t === "jetons") n.value = 100;
    };
    type.addEventListener("change", montrer);
    ligne.append(type, cos, rar, n, h);
    montrer();
    return {
      ligne,
      valeur: () => {
        const t = type.value;
        if (t === "cosmetique") return { type: t, id: idCosmetique(cos.value) };
        if (t === "coffre") return { type: t, rarete: rar.value, n: Number(n.value) };
        if (t === "express") return { type: t, heures: Number(h.value) };
        return { type: t, n: Number(n.value) };
      },
    };
  }
  /** Une puce de récompense (avec, si on veut, une croix pour l'enlever). */
  function puceRecompense(r, retirer) {
    const p = el("span", "pn-puce" + (r.cosmetique ? " rarete-" + r.cosmetique.rarete : r.rarete ? " rarete-" + r.rarete : ""));
    p.append(document.createTextNode(`${r.icone || "•"} ${r.texte}`));
    if (retirer) {
      const x = bouton("×", "pn-retirer");
      x.title = "Enlever";
      x.addEventListener("click", retirer);
      p.append(x);
    }
    return p;
  }

  // ───── Vue d'ensemble ─────
  async function ensemble(corps) {
    const d = await appel("GET", "/api/panneau/resume");
    const tuiles = el("div", "pn-tuiles");
    tuiles.append(
      tuile(nombre(d.joueurs), "joueurs", `${d.actifs24h} actifs aujourd'hui · ${d.actifs7j} cette semaine · ${d.nouveaux7j} nouveaux`),
      tuile(nombre(d.jetons.total), "jetons en circulation", `moyenne ${nombre(d.jetons.moyenne)} · médiane ${nombre(d.jetons.mediane)} · max ${nombre(d.jetons.max)} · hors équipe (${nombre(d.jetons.equipe)} chez l’équipe)`),
      tuile(nombre(d.cosmetiques.possedes), "cosmétiques débloqués", `sur ${d.cosmetiques.total} cosmétiques au catalogue`),
      tuile(nombre(d.coffres.ouverts), "coffres ouverts", `${nombre(Object.values(d.coffres.enAttente).reduce((a, b) => a + b, 0))} en attente`),
      tuile(nombre(d.votes), "votes au total"),
    );
    const b1 = bloc("Jetons en circulation", "La somme des soldes de tous les joueurs, heure par heure. Survole la courbe pour voir chaque point.");
    const b2 = bloc("Répartition des soldes", "Combien de joueurs ont tant de jetons.");
    const b3 = bloc("Cosmétiques débloqués, par rareté");
    const b4 = bloc("Coffres en attente, par rareté");
    const b5 = bloc("Les plus riches");
    const grille = el("div", "pn-grille");
    grille.append(b2, b3, b4, b5);
    corps.replaceChildren(tuiles, b1, grille);
    courbe(b1, d.historique.map((h) => ({ x: h.quand, y: h.jetons })), { titre: "jetons", unite: "" });
    barres(b2, d.repartition.map((r) => ({ nom: r.a === null ? `${r.de}+` : r.de === r.a ? String(r.de) : `${r.de}–${r.a}`, valeur: r.n, detail: `joueurs avec ${r.a === null ? r.de + " jetons ou plus" : r.de + " à " + r.a + " jetons"}` })), { unite: " joueurs" });
    barres(b3, RARETES.map((r) => ({ nom: NOMS_RARETE[r], valeur: d.cosmetiques.parRarete[r], detail: `cosmétiques ${NOMS_RARETE[r].toLowerCase()}s débloqués` })));
    barres(b4, RARETES.map((r) => ({ nom: NOMS_RARETE[r], valeur: d.coffres.enAttente[r], detail: `coffres ${NOMS_RARETE[r].toLowerCase()}s pas encore ouverts` })));
    b5.append(tableauJoueurs(d.riches, false));
  }

  // ───── Joueurs ─────
  function tableauJoueurs(liste, triable = true) {
    const COLS = [["pseudo", "Joueur"], ["jetons", "Jetons"], ["cosmetiques", "Cosmétiques"], ["coffres", "Coffres"], ["votes", "Votes"], ["tempsJeuMs", "En jeu"], ["derniere", "Vu"]];
    const t = el("table", "pn-table");
    const tete = el("tr");
    for (const [k, n] of COLS) {
      const th = el("th", null, n);
      if (triable) {
        th.tabIndex = 0;
        th.classList.add("triable");
        if (etat.tri.joueurs[0] === k) th.classList.add(etat.tri.joueurs[1] > 0 ? "monte" : "descend");
        th.addEventListener("click", () => { etat.tri.joueurs = [k, etat.tri.joueurs[0] === k ? -etat.tri.joueurs[1] : -1]; tableau("joueurs"); });
      }
      tete.append(th);
    }
    t.append(el("thead"), el("tbody"));
    t.tHead.append(tete);
    for (const j of liste) {
      const tr = el("tr", "cliquable");
      const nom = el("td");
      nom.append(el("b", null, j.pseudo));
      if (j.role) nom.append(el("span", "pn-pastille", j.role));
      tr.append(nom, el("td", "nb", nombre(j.jetons)), el("td", "nb", nombre(j.cosmetiques)), el("td", "nb", nombre(j.coffres)), el("td", "nb", nombre(j.votes)), el("td", "nb", heures(j.tempsJeuMs)), el("td", null, depuis(j.derniere)));
      tr.addEventListener("click", () => fiche(j.pseudo));
      t.tBodies[0].append(tr);
    }
    if (!liste.length) t.tBodies[0].append(Object.assign(el("tr"), { innerHTML: "<td colspan=7 class=pn-vide>Personne.</td>" }));
    return t;
  }
  async function joueurs(corps) {
    const d = await appel("GET", "/api/panneau/joueurs");
    etat.joueurs = d.joueurs;
    const recherche = champ({ type: "search", placeholder: "Chercher un joueur…", value: etat.rechercheJoueur || "", className: "pn-recherche" });
    const liste = el("div");
    const afficher = () => {
      const q = recherche.value.trim().toLowerCase();
      etat.rechercheJoueur = recherche.value;
      const [k, s] = etat.tri.joueurs;
      const l = d.joueurs.filter((j) => !q || j.pseudo.toLowerCase().includes(q)).sort((a, b) => (k === "pseudo" ? a.pseudo.localeCompare(b.pseudo) : (a[k] || 0) - (b[k] || 0)) * (k === "pseudo" ? -s : s));
      liste.replaceChildren(el("p", "pn-aide", `${l.length} joueur${l.length > 1 ? "s" : ""} · clique sur une ligne pour sa fiche`), tableauJoueurs(l));
    };
    recherche.addEventListener("input", afficher);
    corps.replaceChildren(recherche, liste);
    afficher();
  }
  /** La fiche d'un joueur, et tout ce qu'on peut lui faire. */
  async function fiche(pseudo) {
    etat.onglet = "joueurs";
    const corps = el("div", "pn-corps");
    zone().lastChild.replaceWith(corps);
    corps.append(el("p", "pn-vide", "Chargement…"));
    const j = await appel("GET", "/api/panneau/joueur?pseudo=" + encodeURIComponent(pseudo));
    const retour = bouton("← Tous les joueurs", "bascule");
    retour.addEventListener("click", () => tableau("joueurs"));
    const entete = el("div", "pn-fiche-tete");
    entete.append(el("h2", null, j.pseudo));
    if (j.role) entete.append(el("span", "pn-pastille", j.role));
    const msg = el("p", "message");
    const tuiles = el("div", "pn-tuiles");
    tuiles.append(
      tuile(nombre(j.jetons), "jetons"), tuile(nombre(j.cosmetiques), "cosmétiques"), tuile(nombre(j.coffres), "coffres en attente", `${j.coffresOuverts} ouverts`),
      tuile(nombre(j.votes), "votes"), tuile(heures(j.tempsJeuMs), "en jeu", `${heures(j.tempsLauncherMs)} de launcher · ${j.parties} parties`),
      tuile(String(j.succes), "succès", `${j.secrets} secrets trouvés`),
      tuile(String(j.emplacements), "emplacements de coffres", `${j.tours} tour${j.tours > 1 ? "s" : ""} de loterie${j.express ? " · ⚡ express jusqu'au " + dateHeure(j.express) : ""}`),
    );
    const infos = el("p", "pn-aide", `Inscrit le ${date(j.cree)} · vu ${depuis(j.derniere)} · ${j.connexions} connexions${j.email ? " · " + j.email : ""}`);
    const agir = (fn) => async () => {
      try { await fn(); message(msg, "C'est fait.", true); setTimeout(() => fiche(pseudo), 600); } catch (e) { message(msg, e.message); }
    };
    // les jetons
    const bJ = bloc("Jetons", "Un nombre positif en donne, un négatif en retire. Le joueur est prévenu d'un don.");
    const montant = champ({ type: "number", value: 100, step: 1, className: "pn-nombre" });
    const raison = champ({ type: "text", placeholder: "Raison (facultatif)", maxLength: 120 });
    const donner = bouton("Appliquer");
    donner.addEventListener("click", agir(() => appel("POST", "/api/panneau/jetons", { pseudo, montant: Number(montant.value), raison: raison.value })));
    const ligneJ = el("div", "pn-ligne");
    ligneJ.append(montant, raison, donner);
    for (const n of [10, 100, 1000]) { const b = bouton("+" + n, "bascule"); b.addEventListener("click", () => (montant.value = n)); ligneJ.append(b); }
    bJ.append(ligneJ);
    // les coffres
    const bC = bloc("Coffres", "Ils passent même si ses emplacements sont pleins.");
    const rar = choix(RARETES.map((r) => [r, NOMS_RARETE[r]]), "legendaire");
    const nb = champ({ type: "number", value: 1, min: 1, max: 20, className: "pn-nombre" });
    const donnerC = bouton("Donner");
    donnerC.addEventListener("click", agir(() => appel("POST", "/api/panneau/coffres", { pseudo, rarete: rar.value, nombre: Number(nb.value) })));
    const ligneC = el("div", "pn-ligne");
    ligneC.append(rar, nb, donnerC);
    bC.append(ligneC);
    if (j.coffresListe.length) bC.append(el("p", "pn-aide", "En attente : " + j.coffresListe.map((k) => NOMS_RARETE[k.rarete] + (k.fin ? (k.fin <= Date.now() ? " (prêt)" : " (s'ouvre)") : "")).join(", ")));
    // une récompense de n'importe quel type (tours de loterie, emplacement, ouverture express…)
    await chargerCosmetiques();
    const bR = bloc("Récompense spéciale", "Tours de loterie, emplacement de coffre en plus, ouverture express des coffres, ou n'importe quelle récompense. Le joueur reçoit une notification.");
    const ed = editeurRecompense("tours");
    const raisonR = champ({ type: "text", placeholder: "Raison (facultatif)", maxLength: 120 });
    const donnerR = bouton("Donner");
    donnerR.addEventListener("click", agir(() => appel("POST", "/api/panneau/recompense", { pseudo, recompense: ed.valeur(), raison: raisonR.value })));
    ed.ligne.append(raisonR, donnerR);
    bR.append(ed.ligne);
    // le dépôt market : des objets du jeu, pour tester le market tant que le mod ne les envoie pas
    const bM = bloc("Dépôt du market", "Les objets du jeu que ce joueur peut vendre sur le market. Le mod Horizon les enverra depuis le jeu ; en attendant, ajoute-en ici (un nombre négatif en retire).");
    const dm = await appel("GET", "/api/panneau/market?pseudo=" + encodeURIComponent(pseudo));
    const objM = choix(dm.objets.map((o) => [o.id, o.nom]), "v:diamant");
    const nbM = champ({ type: "number", value: 64, step: 1, className: "pn-nombre" });
    const okM = bouton("Appliquer");
    okM.addEventListener("click", agir(() => appel("POST", "/api/panneau/market-depot", { pseudo, objet: objM.value, quantite: Number(nbM.value) })));
    const ligneM = el("div", "pn-ligne");
    ligneM.append(objM, nbM, okM);
    bM.append(ligneM);
    const nomsM = Object.fromEntries(dm.objets.map((o) => [o.id, o.nom]));
    const contenuM = Object.entries(dm.depot || {});
    bM.append(el("p", "pn-aide", contenuM.length ? "Dans son dépôt : " + contenuM.map(([id, n]) => `${nombre(n)} × ${nomsM[id] || id}`).join(", ") : "Son dépôt est vide."));
    // les cosmétiques
    const bK = bloc(`Cosmétiques (${j.debloques.length})`, "Débloque un cosmétique par son nom, ou retire-en un.");
    const cos = champ({ type: "text", placeholder: "Nom ou identifiant du cosmétique", className: "pn-large" });
    cos.setAttribute("list", "pn-liste-cos");
    const idDe = () => idCosmetique(cos.value);
    const donnerK = bouton("Débloquer");
    donnerK.addEventListener("click", agir(() => appel("POST", "/api/panneau/cosmetique", { pseudo, id: idDe() })));
    const ligneK = el("div", "pn-ligne");
    ligneK.append(cos, donnerK);
    bK.append(ligneK);
    const portes = Object.entries(j.portes).filter(([, v]) => v).map(([t, v]) => `${NOMS_TYPE[t]} : ${v.nom}`);
    if (portes.length) bK.append(el("p", "pn-aide", "Porte : " + portes.join(" · ")));
    const puces = el("div", "pn-puces");
    for (const c of j.debloques) {
      const p = el("span", `pn-puce rarete-${c.rarete}`);
      const x = bouton("×", "pn-retirer");
      x.title = "Retirer " + c.nom;
      x.addEventListener("click", agir(() => appel("POST", "/api/panneau/cosmetique", { pseudo, id: c.id, retirer: true })));
      p.append(document.createTextNode(c.nom), x);
      puces.append(p);
    }
    bK.append(puces);
    // les mouvements de jetons et les actions de l'équipe sur ce joueur
    const bH = bloc("Historique");
    const h = el("table", "pn-table");
    h.innerHTML = "<thead><tr><th>Quand</th><th>Quoi</th><th>Détail</th></tr></thead><tbody></tbody>";
    const lignes = [
      ...j.mouvements.map((m) => ({ quand: m.quand, quoi: "Jetons (" + m.type + ")", detail: (m.montant > 0 ? "+" : "") + nombre(m.montant) })),
      ...j.actions.map((a) => ({ quand: a.quand, quoi: `${a.qui} : ${ACTIONS[a.action] || a.action}`, detail: detailAction(a) })),
    ].sort((a, b) => b.quand - a.quand).slice(0, 40);
    for (const l of lignes) { const tr = el("tr"); tr.append(el("td", null, dateHeure(l.quand)), el("td", null, l.quoi), el("td", null, l.detail)); h.tBodies[0].append(tr); }
    if (!lignes.length) h.tBodies[0].append(Object.assign(el("tr"), { innerHTML: "<td colspan=3 class=pn-vide>Rien pour l'instant.</td>" }));
    bH.append(h);
    const grille = el("div", "pn-grille");
    grille.append(bJ, bC);
    corps.replaceChildren(retour, entete, infos, msg, tuiles, grille, bR, bM, bK, bH);
  }
  function detailAction(a) {
    const d = a.details || {};
    if (a.action === "jetons") return `${d.montant > 0 ? "+" : ""}${nombre(d.montant)} (solde ${nombre(d.solde)})${d.raison ? " · " + d.raison : ""}`;
    if (a.action === "coffres") return `${d.nombre} × ${NOMS_RARETE[d.rarete] || d.rarete}`;
    if (a.action.startsWith("cosmetique")) return d.nom || d.id || "";
    if (a.action === "role") return d.role + (d.par ? " (clé du serveur)" : "");
    if (a.action === "code-faux") return `encore ${d.restants} essai(s)`;
    if (a.action === "recompense" || a.action === "cadeau-tous") return (d.texte || d.type || "") + (d.jours ? ` · venus ces ${d.jours} j` : "") + (d.raison ? " · " + d.raison : "");
    if (a.action === "annonce") return d.titre || "";
    if (a.action === "market-depot") return `${d.quantite > 0 ? "+" : ""}${nombre(d.quantite)} × ${d.objet} (reste ${nombre(d.reste)})`;
    if (a.action === "saison") return Array.isArray(d.recompenses) ? d.recompenses.map((x, i) => ["🥇", "🥈", "🥉"][i] + " " + x).join("  ") : d.recompenses || "";
    return "";
  }

  // ───── Cosmétiques ─────
  async function cosmetiques(corps) {
    const d = await appel("GET", "/api/panneau/cosmetiques");
    etat.cosmetiques = d.cosmetiques;
    const recherche = champ({ type: "search", placeholder: "Chercher un cosmétique…", className: "pn-recherche" });
    const type = choix([["", "Tous les types"], ...Object.entries(NOMS_TYPE)], "");
    const rar = choix([["", "Toutes les raretés"], ...RARETES.map((r) => [r, NOMS_RARETE[r]])], "");
    const filtres = el("div", "pn-ligne");
    filtres.append(recherche, type, rar);
    const resume = el("p", "pn-aide");
    const t = el("table", "pn-table");
    const COLS = [["nom", "Cosmétique"], ["type", "Type"], ["rarete", "Rareté"], ["acces", "Obtention"], ["possedes", "Possédé par"], ["portes", "Porté par"]];
    const afficher = () => {
      const q = recherche.value.trim().toLowerCase();
      const [k, s] = etat.tri.cosmetiques;
      const l = d.cosmetiques
        .filter((c) => (!q || c.nom.toLowerCase().includes(q) || c.id.includes(q)) && (!type.value || c.type === type.value) && (!rar.value || c.rarete === rar.value))
        .sort((a, b) => (typeof a[k] === "string" ? a[k].localeCompare(b[k]) * -s : (a[k] - b[k]) * s));
      const totalPortes = l.reduce((n, c) => n + c.portes, 0);
      resume.textContent = `${l.length} cosmétiques · ${nombre(l.reduce((n, c) => n + (c.acces === "libre" ? 0 : c.possedes), 0))} débloqués en tout · ${nombre(totalPortes)} portés en ce moment · clique sur une ligne pour voir qui l'a`;
      const tete = el("tr");
      for (const [cle, n] of COLS) {
        const th = el("th", "triable", n);
        if (cle === k) th.classList.add(s > 0 ? "monte" : "descend");
        th.addEventListener("click", () => { etat.tri.cosmetiques = [cle, cle === k ? -s : -1]; afficher(); });
        tete.append(th);
      }
      const corpsT = el("tbody");
      for (const c of l.slice(0, 400)) {
        const tr = el("tr", "cliquable");
        const part = d.joueurs ? Math.round((c.possedes / d.joueurs) * 100) : 0;
        const barre = el("td", "nb");
        const jauge = el("span", "pn-jauge");
        jauge.style.setProperty("--p", part + "%");
        barre.append(jauge, document.createTextNode(` ${nombre(c.possedes)} (${part} %)`));
        tr.append(el("td", null, c.nom), el("td", null, NOMS_TYPE[c.type] || c.type), el("td", null, NOMS_RARETE[c.rarete] || c.rarete), el("td", null, c.acces), barre, el("td", "nb", nombre(c.portes)));
        tr.addEventListener("click", () => detailCosmetique(c.id, tr));
        corpsT.append(tr);
      }
      t.replaceChildren(el("thead"), corpsT);
      t.tHead.append(tete);
    };
    for (const x of [recherche, type, rar]) x.addEventListener("input", afficher);
    corps.replaceChildren(filtres, resume, t);
    afficher();
  }
  async function detailCosmetique(id, ligne) {
    const suivante = ligne.nextElementSibling;
    if (suivante && suivante.classList.contains("pn-detail")) return suivante.remove();
    const d = await appel("GET", "/api/panneau/cosmetique?id=" + encodeURIComponent(id));
    const tr = el("tr", "pn-detail");
    const td = el("td");
    td.colSpan = 6;
    const liste = (titre, noms) => {
      const p = el("div", "pn-qui");
      p.append(el("b", null, titre));
      if (noms === null) p.append(el("span", null, " tout le monde (en accès libre)"));
      else if (!noms.length) p.append(el("span", null, " personne"));
      else for (const n of noms) { const a = bouton(n, "pn-lien"); a.addEventListener("click", () => fiche(n)); p.append(a); }
      return p;
    };
    td.append(liste(`Possédé par ${d.proprietaires ? d.proprietaires.length : "tous"} :`, d.proprietaires), liste(`Porté par ${d.porteurs.length} :`, d.porteurs));
    tr.append(td);
    ligne.after(tr);
  }

  // ───── Saisons : le classement du mois, et les récompenses des prochaines saisons ─────
  const MEDAILLES = ["🥇", "🥈", "🥉"];
  async function saisons(corps) {
    const [d] = await Promise.all([appel("GET", "/api/panneau/saisons"), chargerCosmetiques()]);
    const admin = etat.role === "admin";
    const parts = [];
    // le classement en cours
    const bC = bloc("Classement de la saison en cours", "Points de saison : 1 par 10 min de jeu, 10 par vote, 3 par coffre ouvert, et les points des succès.");
    const t = el("table", "pn-table");
    t.innerHTML = "<thead><tr><th>#</th><th>Joueur</th><th>Points</th></tr></thead><tbody></tbody>";
    for (const j of d.classement) {
      const tr = el("tr", "cliquable");
      tr.append(el("td", null, MEDAILLES[j.rang - 1] || "#" + j.rang), el("td", null, j.pseudo), el("td", "nb", nombre(j.points)));
      tr.addEventListener("click", () => fiche(j.pseudo));
      t.tBodies[0].append(tr);
    }
    if (!d.classement.length) t.tBodies[0].append(Object.assign(el("tr"), { innerHTML: "<td colspan=3 class=pn-vide>Personne n'a encore de points ce mois-ci.</td>" }));
    bC.append(t);
    parts.push(bC);
    // les prochaines saisons : trois places, et leurs récompenses
    parts.push(el("p", "pn-aide", admin
      ? "Prépare les récompenses du podium de chaque saison : des cosmétiques, mais aussi des jetons, des coffres, des tours de loterie, des emplacements de coffres ou l'ouverture express. Sans rien de préparé, le podium reçoit les pièces de saison habituelles. Elles sont données le 1er du mois suivant."
      : "Les récompenses prévues pour chaque saison. Seul un admin peut les changer."));
    for (const s of d.mois) {
      const b = bloc(`${s.enCours ? "Saison en cours · " : ""}${s.nom}`, s.personnalise ? "Récompenses préparées par l'équipe." : "Récompenses par défaut (les pièces de saison).");
      b.classList.add("pn-saison");
      if (s.enCours) b.classList.add("en-cours");
      const listes = s.recompenses.map((l) => l.slice());
      const msg = el("p", "message");
      const colonnes = el("div", "pn-podium");
      const dessiner = () => {
        colonnes.replaceChildren(...listes.map((liste, i) => {
          const col = el("div", "pn-place");
          col.append(el("b", "pn-place-titre", `${MEDAILLES[i]} ${i === 0 ? "1er" : i + 1 + "e"}`));
          const puces = el("div", "pn-puces");
          liste.forEach((r, k) => puces.append(puceRecompense(r, admin ? () => { liste.splice(k, 1); dessiner(); } : null)));
          if (!liste.length) puces.append(el("span", "pn-aide", "Rien (le défaut sera donné)"));
          col.append(puces);
          if (admin) {
            const ed = editeurRecompense(i === 0 ? "cosmetique" : "jetons");
            const ajouter = bouton("Ajouter", "bascule");
            ajouter.addEventListener("click", () => {
              const v = ed.valeur();
              const cos = v.type === "cosmetique" && etat.cosmetiques.find((c) => c.id === v.id);
              if (v.type === "cosmetique" && !cos) return message(msg, "Ce cosmétique n'existe pas : choisis-le dans la liste.");
              const texte = v.type === "cosmetique" ? cos.nom : TYPES_RECOMPENSE.find(([t]) => t === v.type)[1].replace(/^\S+\s/, "") + (v.n ? " × " + v.n : "") + (v.rarete ? " " + NOMS_RARETE[v.rarete].toLowerCase() : "") + (v.heures ? ` (${v.heures / 24} j)` : "");
              liste.push({ ...v, icone: TYPES_RECOMPENSE.find(([t]) => t === v.type)[1].split(" ")[0], texte, cosmetique: cos ? { rarete: cos.rarete } : null });
              message(msg, "");
              dessiner();
            });
            ed.ligne.append(ajouter);
            col.append(ed.ligne);
          }
          return col;
        }));
      };
      dessiner();
      b.append(colonnes);
      if (admin) {
        const l = el("div", "pn-ligne");
        const sauver = bouton("Enregistrer cette saison");
        sauver.addEventListener("click", async () => {
          try {
            await appel("POST", "/api/panneau/saison", { mois: s.mois, recompenses: listes.map((liste) => liste.map(({ type, id, n, rarete, heures }) => ({ type, id, n, rarete, heures }))) });
            message(msg, "Saison enregistrée.", true);
            setTimeout(() => tableau("saisons"), 700);
          } catch (e) { message(msg, e.message); }
        });
        l.append(sauver);
        if (s.personnalise) {
          const defaut = bouton("Revenir au défaut", "bascule");
          defaut.addEventListener("click", async () => { try { await appel("POST", "/api/panneau/saison", { mois: s.mois, recompenses: null }); tableau("saisons"); } catch (e) { message(msg, e.message); } });
          l.append(defaut);
        }
        b.append(l, msg);
      }
      parts.push(b);
    }
    // les podiums passés
    const bP = bloc("Podiums des saisons passées");
    if (!d.podiums.length) bP.append(el("p", "pn-vide", "Aucune saison terminée pour l'instant."));
    else {
      const tp = el("table", "pn-table");
      tp.innerHTML = "<thead><tr><th>Saison</th><th>Podium</th></tr></thead><tbody></tbody>";
      for (const p of d.podiums) {
        const tr = el("tr");
        tr.append(el("td", null, p.nom), el("td", null, p.podium.map((j) => `${MEDAILLES[j.rang - 1]} ${j.pseudo} (${nombre(j.points)} pts${j.recompenses.length ? " · " + j.recompenses.join(" + ") : ""})`).join("   ")));
        tp.tBodies[0].append(tr);
      }
      bP.append(tp);
    }
    parts.push(bP);
    corps.replaceChildren(...parts);
  }

  // ───── Quêtes : tous les succès et secrets, et comment les réussir ─────
  const NOMS_PALIER = { bronze: "Bronze", argent: "Argent", or: "Or", platine: "Platine", legendaire: "Légendaire" };
  async function quetes(corps) {
    const d = await appel("GET", "/api/panneau/quetes");
    const parts = [el("p", "pn-aide", `${d.succes.length} succès et ${d.secrets.length} secrets. Pour chacun : comment le réussir, ce qu'il rapporte, et combien de joueurs l'ont (sur ${d.joueurs}). Garde les solutions des secrets pour l'équipe.`)];
    const recherche = champ({ type: "search", placeholder: "Chercher une quête…", className: "pn-recherche" });
    parts.push(recherche);
    // les secrets d'abord : ce sont eux qu'on demande le plus
    const bS = bloc("🥚 Les secrets du site", `Tous trouvés : ${d.tousLesSecrets}.`);
    const tS = el("table", "pn-table");
    tS.innerHTML = "<thead><tr><th>Secret</th><th>Indice donné aux joueurs</th><th>Solution</th><th>Récompense</th><th>Trouvé par</th></tr></thead><tbody></tbody>";
    for (const s of d.secrets) {
      const tr = el("tr");
      tr.dataset.texte = (s.nom + " " + s.indice + " " + s.solution).toLowerCase();
      tr.append(el("td", null, s.nom), el("td", "pn-doux", s.indice), el("td", null, s.solution), el("td", null, s.recompense), el("td", "nb", `${nombre(s.trouves)} (${d.joueurs ? Math.round((s.trouves / d.joueurs) * 100) : 0} %)`));
      tS.tBodies[0].append(tr);
    }
    bS.append(tS);
    parts.push(bS);
    // les succès, par catégorie
    const lignes = [tS];
    for (const cat of d.categories.filter((c) => c.id !== "secrets")) {
      const liste = d.succes.filter((s) => s.cat === cat.id);
      if (!liste.length) continue;
      const b = bloc(cat.nom);
      const t = el("table", "pn-table");
      t.innerHTML = "<thead><tr><th>Succès</th><th>Objectif</th><th>Comment le réussir</th><th>Palier · récompense</th><th>Obtenu par</th></tr></thead><tbody></tbody>";
      for (const s of liste) {
        const tr = el("tr");
        tr.dataset.texte = (s.nom + " " + s.desc + " " + s.comment).toLowerCase();
        const nomTd = el("td");
        nomTd.append(el("b", null, s.nom));
        if (s.secret) nomTd.append(el("span", "pn-pastille", "caché"));
        tr.append(nomTd, el("td", null, s.desc), el("td", "pn-doux", s.comment), el("td", null, `${NOMS_PALIER[s.palier] || s.palier} · ${s.recompense}`), el("td", "nb", `${nombre(s.obtenus)} (${d.joueurs ? Math.round((s.obtenus / d.joueurs) * 100) : 0} %)`));
        t.tBodies[0].append(tr);
      }
      b.append(t);
      lignes.push(t);
      parts.push(b);
    }
    recherche.addEventListener("input", () => {
      const q = recherche.value.trim().toLowerCase();
      for (const t of lignes) {
        let vus = 0;
        for (const tr of t.tBodies[0].rows) { const ok = !q || tr.dataset.texte.includes(q); tr.hidden = !ok; vus += ok; }
        t.closest(".pn-bloc").hidden = !vus;
      }
    });
    corps.replaceChildren(...parts);
  }

  // ───── Soutien : les commandes payées en euros, les grades en cours ─────
  async function soutien(corps) {
    const d = await appel("GET", "/api/panneau/soutien");
    const admin = etat.role === "admin";
    const msg = el("p", "message");
    const tuiles = el("div", "pn-tuiles");
    tuiles.append(tuile((d.total / 100).toFixed(2).replace(".", ",") + " €", "payés par carte ou PayPal", "depuis l'ouverture"), tuile(String(d.actifs.length), "grades en cours"), tuile(String(d.commandes.length), "commandes", "les 200 dernières"));
    const parts = [tuiles];
    if (admin) {
      const b = bloc("Offrir une offre", "Un grade, un pack ou des Étoiles, sans paiement : un concours, un remboursement, un geste.");
      const p = champ({ type: "text", placeholder: "Pseudo", maxLength: 16 });
      const o = choix(d.offres.map((x) => [x.id, x.nom]), "aeronaute");
      const ok = bouton("Offrir");
      ok.addEventListener("click", async () => { if (!confirm(`Offrir ${o.selectedOptions[0].textContent} à ${p.value} ?`)) return; try { await appel("POST", "/api/panneau/soutien-offrir", { pseudo: p.value.trim(), offre: o.value }); tableau("soutien"); } catch (e) { message(msg, e.message); } });
      const l = el("div", "pn-ligne");
      l.append(p, o, ok);
      b.append(l, msg);
      parts.push(b);
    }
    const bA = bloc("Grades en cours");
    const tA = el("table", "pn-table");
    tA.innerHTML = "<thead><tr><th>Joueur</th><th>Grade</th><th>Jusqu'au</th></tr></thead><tbody></tbody>";
    for (const a of d.actifs) { const tr = el("tr"); tr.append(el("td", null, a.pseudo), el("td", null, a.grade), el("td", null, date(a.fin))); tA.tBodies[0].append(tr); }
    if (!d.actifs.length) tA.tBodies[0].append(Object.assign(el("tr"), { innerHTML: "<td colspan=3 class=pn-vide>Aucun pour l'instant.</td>" }));
    bA.append(tA);
    const bC = bloc("Commandes", "Livrée : le joueur a tout reçu. En attente : pas encore payée (ou paiements fermés). Un admin peut livrer à la main une commande payée autrement.");
    const tC = el("table", "pn-table");
    tC.innerHTML = "<thead><tr><th>Quand</th><th>Joueur</th><th>Offre</th><th>Prix</th><th>État</th><th></th></tr></thead><tbody></tbody>";
    for (const c of d.commandes) {
      const tr = el("tr");
      const act = el("td");
      if (!c.livree && admin) { const b = bouton("Livrer", "bascule"); b.addEventListener("click", async () => { if (!confirm("Livrer cette commande ? Fais-le seulement si elle a bien été payée.")) return; try { await appel("POST", "/api/panneau/soutien-livrer", { id: c.id }); tableau("soutien"); } catch (e) { alert(e.message); } }); act.append(b); }
      tr.append(el("td", null, dateHeure(c.quand)), el("td", null, c.pseudo), el("td", null, c.offreNom || c.offre), el("td", "nb", c.prixTexte), el("td", null, c.livree ? "livrée (" + (c.livreePar || "") + ")" : c.attente === "paiement-ferme" ? "demande (paiements fermés)" : "en attente"), act);
      tC.tBodies[0].append(tr);
    }
    bC.append(tC);
    parts.push(bA, bC);
    corps.replaceChildren(...parts);
  }

  // ───── Outils : annonces, cadeaux pour tous, export ─────
  async function outils(corps) {
    await chargerCosmetiques();
    const admin = etat.role === "admin";
    const parts = [];
    // une annonce : une notification sur le site et dans le launcher
    const bA = bloc("Envoyer une annonce", admin ? "Une notification sur le site et dans le launcher. Laisse le pseudo vide pour l'envoyer à tout le monde." : "Une notification sur le site et dans le launcher, à un joueur (seul un admin écrit à tout le monde).");
    const fA = el("form", "pn-formulaire");
    const titre = champ({ type: "text", placeholder: "Titre", maxLength: 80, required: true, className: "pn-large" });
    const texte = Object.assign(document.createElement("textarea"), { placeholder: "Message (facultatif)", maxLength: 400, rows: 3 });
    const lien = choix([["", "Sans lien"], ["#boutique", "Boutique"], ["#cosmetiques", "Cosmétiques"], ["#articles", "Articles"], ["#top", "Top"], ["#economie", "Économie"], ["#voter", "Voter"], ["#telecharger", "Télécharger"]], "");
    const pseudoA = champ({ type: "text", placeholder: admin ? "Pseudo (vide : tout le monde)" : "Pseudo du joueur", maxLength: 16, required: !admin });
    const msgA = el("p", "message");
    const l1 = el("div", "pn-ligne");
    l1.append(pseudoA, lien, bouton("Envoyer", "bouton", "submit"));
    fA.append(titre, texte, l1, msgA);
    fA.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!pseudoA.value.trim() && !confirm("Envoyer cette annonce à tous les joueurs ?")) return;
      try {
        const r = await appel("POST", "/api/panneau/annonce", { titre: titre.value, texte: texte.value, lien: lien.value, pseudo: pseudoA.value.trim() || undefined });
        message(msgA, `Envoyée à ${nombre(r.joueurs)} joueur${r.joueurs > 1 ? "s" : ""}.`, true);
        fA.reset();
      } catch (err) { message(msgA, err.message); }
    });
    bA.append(fA);
    parts.push(bA);
    // un cadeau pour tout le monde (admin)
    if (admin) {
      const bT = bloc("Un cadeau pour tout le monde", "Pour un événement, une excuse après une panne, une fête… Chaque joueur reçoit la récompense et une notification. Choisis « venus ces N jours » pour ne viser que les joueurs actifs.");
      const ed = editeurRecompense("coffre");
      const jours = choix([["0", "Tous les joueurs"], ["7", "Venus ces 7 jours"], ["30", "Venus ces 30 jours"], ["90", "Venus ces 90 jours"]], "30");
      const mot = champ({ type: "text", placeholder: "Un mot (ex. « Merci pour les 100 joueurs ! »)", maxLength: 200, className: "pn-large" });
      const go = bouton("Offrir");
      const msgT = el("p", "message");
      go.addEventListener("click", async () => {
        const v = ed.valeur();
        if (!confirm("Offrir cette récompense à tous les joueurs choisis ? C'est immédiat.")) return;
        try {
          const r = await appel("POST", "/api/panneau/cadeau-tous", { recompense: v, jours: Number(jours.value), message: mot.value });
          message(msgT, `${r.texte} offert à ${nombre(r.joueurs)} joueurs.`, true);
        } catch (err) { message(msgT, err.message); }
      });
      const l2 = el("div", "pn-ligne");
      l2.append(jours, mot, go);
      bT.append(ed.ligne, l2, msgT);
      parts.push(bT);
    }
    // l'export des joueurs (tableur)
    const bE = bloc("Exporter les joueurs", "Un fichier CSV (tableur) avec les chiffres de chaque joueur : jetons, cosmétiques, coffres, votes, temps de jeu, dates. Sans e-mail ni mot de passe.");
    const ex = bouton("Télécharger le CSV", "bascule");
    ex.addEventListener("click", async () => {
      const d = await appel("GET", "/api/panneau/joueurs");
      const cols = ["pseudo", "role", "jetons", "cosmetiques", "coffres", "coffresOuverts", "votes", "succes", "tempsJeuMs", "cree", "derniere"];
      const cellule = (v) => {
        const s = v === null || v === undefined ? "" : String(v);
        return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const lignes = [cols.join(";"), ...d.joueurs.map((j) => cols.map((k) => (k === "cree" || k === "derniere") && j[k] ? new Date(j[k]).toISOString().slice(0, 19).replace("T", " ") : k === "tempsJeuMs" ? Math.round((j[k] || 0) / 60000) + " min" : cellule(j[k])).join(";"))];
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff" + lignes.join("\n")], { type: "text/csv;charset=utf-8" }));
      a.download = `joueurs-sparnacraft-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    bE.append(ex);
    parts.push(bE);
    corps.replaceChildren(...parts);
  }

  // ───── Équipe ─────
  async function equipe(corps) {
    const d = await appel("GET", "/api/panneau/equipe");
    const msg = el("p", "message");
    const t = el("table", "pn-table");
    t.innerHTML = "<thead><tr><th>Membre</th><th>Rôle</th><th>Code</th><th>Vu</th><th></th></tr></thead><tbody></tbody>";
    for (const m of d.equipe) {
      const tr = el("tr");
      const actions = el("td");
      if (etat.role === "admin" && m.role === "staff") {
        const reinit = bouton("Réinitialiser son code", "bascule");
        reinit.addEventListener("click", async () => { try { await appel("POST", "/api/panneau/reinitialiser-code", { pseudo: m.pseudo }); message(msg, `${m.pseudo} devra choisir un nouveau code.`, true); } catch (e) { message(msg, e.message); } });
        const retirer = bouton("Retirer du staff", "bascule");
        retirer.addEventListener("click", async () => { try { await appel("POST", "/api/panneau/role", { pseudo: m.pseudo, role: "aucun" }); tableau("equipe"); } catch (e) { message(msg, e.message); } });
        actions.append(reinit, retirer);
      }
      tr.append(el("td", null, m.pseudo), el("td", null, m.role === "admin" ? "Admin" : "Staff"), el("td", null, m.code ? "choisi" : "pas encore"), el("td", null, depuis(m.derniere)), actions);
      t.tBodies[0].append(tr);
    }
    const parts = [el("p", "pn-aide", "Le staff voit tout et peut donner ou retirer jetons, coffres et cosmétiques. Seul un admin gère l'équipe. Chaque membre choisit son propre code à sa première visite."), t, msg];
    if (etat.role === "admin") {
      const b = bloc("Ajouter au staff");
      const p = champ({ type: "text", placeholder: "Pseudo du joueur", maxLength: 16 });
      const ok = bouton("Donner l'accès");
      ok.addEventListener("click", async () => { try { await appel("POST", "/api/panneau/role", { pseudo: p.value.trim(), role: "staff" }); tableau("equipe"); } catch (e) { message(msg, e.message); } });
      const l = el("div", "pn-ligne");
      l.append(p, ok);
      b.append(l);
      parts.splice(1, 0, b);
    }
    corps.replaceChildren(...parts);
  }

  // ───── Journal ─────
  async function journal(corps) {
    const d = await appel("GET", "/api/panneau/journal");
    const t = el("table", "pn-table");
    t.innerHTML = "<thead><tr><th>Quand</th><th>Qui</th><th>Action</th><th>Sur</th><th>Détail</th></tr></thead><tbody></tbody>";
    for (const a of d.journal) {
      const tr = el("tr", a.action === "code-faux" ? "pn-alerte" : "");
      tr.append(el("td", null, dateHeure(a.quand)), el("td", null, a.qui), el("td", null, ACTIONS[a.action] || a.action), el("td", null, a.cible || ""), el("td", null, detailAction(a)));
      t.tBodies[0].append(tr);
    }
    corps.replaceChildren(el("p", "pn-aide", "Les 300 dernières actions de l'équipe. Les codes faux sont en rouge."), t);
  }

  // ───── Support : les demandes écrites depuis la bulle de Brume (support.js) ─────
  const NOMS_STATUT = { ouverte: "En attente", repondue: "Répondue", fermee: "Fermée" };
  async function support(corps, filtre = "ouverte") {
    const d = await appel("GET", "/api/panneau/support");
    // la pastille de l'onglet et celle du menu suivent les demandes traitées
    if (moi) {
      moi.support = d.ouvertes;
      if (typeof afficherMenuCompte === "function") afficherMenuCompte();
      const ong = [...document.querySelectorAll(".pn-onglets button")].find((b) => b.textContent.startsWith("Support"));
      if (ong) {
        ong.querySelector(".pn-pastille")?.remove();
        if (d.ouvertes) ong.append(el("span", "pastille-troc pn-pastille", String(d.ouvertes)));
      }
    }
    const seg = el("div", "seg");
    for (const [id, nom] of [["ouverte", `En attente (${d.ouvertes})`], ["repondue", "Répondues"], ["fermee", "Fermées"], ["toutes", "Toutes"]]) {
      const b = bouton(nom, id === filtre ? "actif" : "");
      b.addEventListener("click", () => support(corps, id).catch((e) => corps.replaceChildren(el("p", "pn-vide", e.message))));
      seg.append(b);
    }
    const liste = d.demandes.filter((x) => filtre === "toutes" || x.statut === filtre);
    const blocs = liste.map((x) => {
      const b = el("article", "panneau pn-bloc pn-support statut-" + x.statut);
      const qui = x.pseudo ? x.pseudo : `Visiteur · ${x.contact || "sans contact"}`;
      const tete = el("div", "pn-support-tete");
      tete.append(el("b", null, `${x.nomSujet} — ${qui}`), el("span", "pn-role", NOMS_STATUT[x.statut] || x.statut), el("small", null, dateHeure(x.quand)));
      b.append(tete);
      if (x.pseudo && x.contact) b.append(el("p", "pn-aide", "Contact laissé : " + x.contact));
      if (x.questions.length) b.append(el("p", "pn-aide", "Demandé à Brume avant : « " + x.questions.join(" » · « ") + " »"));
      for (const m of x.fils) {
        const l = el("div", "pn-support-msg" + (m.equipe ? " equipe" : ""));
        l.append(el("small", null, `${m.qui} · ${dateHeure(m.quand)}`), el("p", null, m.texte));
        b.append(l);
      }
      const f = el("form", "pn-support-reponse");
      const t = el("textarea");
      t.rows = 3;
      t.maxLength = 2000;
      t.placeholder = x.pseudo ? "Ta réponse (le joueur la verra sur le site et en notification)" : "Ta réponse (un visiteur sans compte ne la voit pas : réponds-lui aussi par son contact)";
      const msg = el("p", "message");
      const actions = el("div", "pn-actions");
      const envoyer = bouton("Répondre", "bouton petit", "submit");
      const classer = bouton(x.statut === "fermee" ? "Rouvrir" : "Fermer", "bouton secondaire petit");
      classer.addEventListener("click", async () => {
        try {
          await appel("POST", "/api/panneau/support/statut", { id: x.id, statut: x.statut === "fermee" ? "ouverte" : "fermee" });
          support(corps, filtre);
        } catch (err) { message(msg, err.message); }
      });
      actions.append(envoyer, classer);
      f.append(t, actions, msg);
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
          await appel("POST", "/api/panneau/support/repondre", { id: x.id, texte: t.value });
          support(corps, filtre);
        } catch (err) { message(msg, err.message); }
      });
      b.append(f);
      return b;
    });
    corps.replaceChildren(el("p", "pn-aide", "Les demandes écrites à l'équipe depuis la bulle de Brume, en bas du site. Une réponse prévient le joueur (notification du launcher)."), seg, ...(blocs.length ? blocs : [el("p", "pn-vide", "Aucune demande ici.")]));
  }

  // ───── Mon code ─────
  async function code(corps) {
    const f = el("form", "panneau pn-bloc");
    const msg = el("p", "message");
    const ancien = champ({ type: "password", placeholder: "Code actuel", autocomplete: "current-password", required: true });
    const a = champ({ type: "password", placeholder: "Nouveau code (6 à 32 caractères)", autocomplete: "new-password", minLength: 6, maxLength: 32, required: true });
    const b = champ({ type: "password", placeholder: "Encore une fois", autocomplete: "new-password", minLength: 6, maxLength: 32, required: true });
    f.append(el("h3", null, "Changer mon code du panneau"), ancien, a, b, bouton("Changer", "bouton", "submit"), msg);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (a.value !== b.value) return message(msg, "Les deux codes ne sont pas pareils.");
      try {
        await appel("POST", "/api/panneau/code", { ancien: ancien.value, code: a.value });
        sessionStorage.removeItem(CLE_SESSION);
        message(msg, "Code changé : ouvre à nouveau le panneau avec le nouveau.", true);
        setTimeout(verrou, 1200);
      } catch (err) { message(msg, err.message); }
    });
    corps.replaceChildren(f);
  }

  RENDUS.panneau = (params) => {
    const voulu = params && params.get("onglet");
    if (voulu && ONGLETS.some(([id]) => id === voulu)) etat.onglet = voulu;
    if (!moi) { zone().replaceChildren(el("p", "pn-vide", "Connecte-toi d'abord.")); return; }
    if (!moi.role) { zone().replaceChildren(el("p", "pn-vide", "Ce panneau est réservé à l'équipe.")); return; }
    if (sessionStorage.getItem(CLE_SESSION)) tableau();
    else verrou();
  };
})();
