// Site SparnaCraft : le market (Communauté → Market, #market). Les objets du jeu se vendent contre
// des jetons : la liste des objets avec leur dernier prix, la fiche d'un objet (la courbe de son
// prix, les offres de la moins chère à la plus chère, acheter, mettre en vente), et « Mon market »
// (mon dépôt, mes annonces, mes ventes et mes achats), et les enchères. Le serveur : market.js.
// Chargé après app.js et economie.js (window.GRAPHES pour les courbes).
"use strict";
(() => {
  const zone = () => $("market-contenu");
  const etat = { categorie: "", recherche: "", donnees: null };
  // pas de modèle 3D pour cet objet : son initiale
  const icone = (id, taille = 64, nom = "") => {
    if (!WIKI3D.modeles[id]) return el("span", "mk-icone mk-initiale", (nom || "?").slice(0, 1).toUpperCase());
    const i = el("img", "mk-icone");
    i.alt = "";
    i.decoding = "async";
    try { i.src = WIKI3D.icone(id, taille); } catch { /* modèle illisible : pas d'icône */ }
    return i;
  };
  const DUREES = [[1, "1 heure"], [6, "6 heures"], [24, "24 heures"], [72, "3 jours"]];
  const lot = (e) => (e.quantite > 1 ? `${nombre(e.quantite)} × ${e.nom}` : e.nom);
  const reste = (ms) => {
    const t = Math.max(0, Math.floor(ms / 1000));
    if (!t) return "terminée";
    if (t < 60) return `${t} s`;
    if (t < 3600) return `${Math.floor(t / 60)} min`;
    if (t < 86400) return `${Math.floor(t / 3600)} h ${String(Math.floor((t % 3600) / 60)).padStart(2, "0")}`;
    return `${Math.floor(t / 86400)} j ${Math.floor((t % 86400) / 3600)} h`;
  };
  const prix = (n) => (n === null || n === undefined ? "—" : `${nombre(Math.round(n * 10) / 10)}`);
  const piece = () => (window.jetonSvg ? jetonSvg("petit") : document.createTextNode(""));
  const avecJeton = (texte, cls = "mk-prix") => {
    const s = el("span", cls);
    s.append(document.createTextNode(texte + " "), piece());
    return s;
  };
  const quand = (t) => new Date(t).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const variation = (v) => {
    if (v === null || v === undefined) return el("span", "eco-var neutre", "— 24 h");
    return el("span", "eco-var " + (v > 0 ? "hausse" : v < 0 ? "baisse" : "neutre"), `${v > 0 ? "▲ +" : v < 0 ? "▼ " : "■ "}${String(v).replace(".", ",")} % 24 h`);
  };
  const lien = (href, texte, cls = "bouton petit secondaire") => Object.assign(el("a", cls, texte), { href });

  // ───── les onglets du haut : tous les objets, mon market ─────
  function haut(actif) {
    const barre = el("div", "mk-haut");
    const seg = el("div", "seg");
    for (const [id, nom, href] of [["objets", "Tous les objets", "#market"], ["encheres", "Enchères", "#market?v=encheres"], ["moi", "Mon market", "#market?v=moi"]]) {
      const a = el("a", id === actif ? "actif" : "", nom);
      a.href = href;
      seg.append(a);
    }
    barre.append(seg);
    const aide = el("p", "mk-aide", "Achète les objets des autres contre des jetons, ou mise aux enchères : ils arrivent dans ton dépôt du market. En jeu, /market vend directement depuis ton inventaire et te rend ce qui est dans ton dépôt.");
    return [barre, aide];
  }

  // ───── la liste des objets ─────
  async function liste() {
    const d = (etat.donnees = await api("GET", "/api/market/objets"));
    const filtres = el("div", "mk-filtres");
    const rech = Object.assign(document.createElement("input"), { type: "search", placeholder: "Chercher un objet…", value: etat.recherche, className: "mk-recherche" });
    const cats = el("div", "seg");
    for (const [id, nom] of [["", "Tout"], ...Object.entries(d.categories)]) {
      const b = el("button", id === etat.categorie ? "actif" : "", nom);
      b.type = "button";
      b.addEventListener("click", () => { etat.categorie = id; afficher(); cats.querySelectorAll("button").forEach((x) => x.classList.toggle("actif", x === b)); });
      cats.append(b);
    }
    filtres.append(rech, cats);
    const grille = el("div", "mk-grille");
    const afficher = () => {
      const q = rech.value.trim().toLowerCase();
      etat.recherche = rech.value;
      const l = d.objets.filter((o) => (!etat.categorie || o.cat === etat.categorie) && (!q || o.nom.toLowerCase().includes(q)));
      // d'abord ce qui est en vente, puis ce qui s'est vendu, puis le reste
      l.sort((a, b) => (b.offres > 0) - (a.offres > 0) || b.ventes - a.ventes || a.nom.localeCompare(b.nom));
      grille.replaceChildren(...l.map((o, i) => {
        const a = el("a", "mk-carte panneau");
        a.href = "#market?o=" + encodeURIComponent(o.id);
        a.style.setProperty("--i", Math.min(i, 20));
        const info = el("div", "mk-carte-info");
        info.append(el("b", null, o.nom), o.dernier !== null ? avecJeton(prix(o.dernier)) : el("span", "mk-doux", "Pas encore vendu"));
        const bas = el("div", "mk-carte-bas");
        bas.append(o.offres ? el("span", "mk-offres", `${nombre(o.offres)} en vente · dès ${prix(o.plusBas)}`) : el("span", "mk-doux", "Aucune offre"), variation(o.variation24h));
        a.append(icone(o.id, 64, o.nom), info, bas);
        return a;
      }));
      if (!l.length) grille.append(el("p", "chargement", "Aucun objet ne correspond."));
    };
    rech.addEventListener("input", afficher);
    zone().replaceChildren(...haut("objets"), filtres, grille);
    afficher();
  }

  // ───── la fiche d'un objet ─────
  async function fiche(id) {
    const d = await api("GET", "/api/market/objet?id=" + encodeURIComponent(id));
    const o = d.objet;
    const msg = el("p", "message");
    const retour = lien("#market", "← Tous les objets", "mk-retour");
    const tete = el("div", "mk-fiche-tete panneau");
    const titre = el("div");
    titre.append(el("p", "sur-titre", "MARKET"), el("h2", null, o.nom));
    if (o.details && o.details.length) titre.append(el("p", "mk-details", o.details.join(" · ")));
    titre.append(variation(o.variation24h));
    tete.append(icone(o.id, 112, o.nom), titre);
    const tuiles = el("div", "eco-tuiles");
    const tuile = (v, nom, petit) => { const t = el("div", "eco-tuile"); t.append(v, el("span", null, nom)); if (petit) t.append(el("small", null, petit)); return t; };
    tuiles.append(
      tuile(avecJeton(prix(o.dernier), "mk-gros"), "dernier prix", "par objet"),
      tuile(avecJeton(prix(o.moyenne24h), "mk-gros"), "prix moyen 24 h", "pondéré par la quantité"),
      tuile(el("b", null, nombre(o.volume24h)), "vendus en 24 h", `${nombre(o.ventes)} ventes en tout`),
      tuile(avecJeton(prix(o.plusBas), "mk-gros"), "offre la moins chère", `${nombre(o.offres)} en vente`),
    );
    // la courbe du prix : chaque vente, dans le temps
    const bC = el("section", "panneau eco-bloc");
    bC.append(el("h2", null, "Le prix dans le temps"), el("p", "eco-aide", "Chaque point est une vente : son prix par objet. Survole la courbe pour voir le détail."));
    // les offres, et acheter
    const bO = el("section", "panneau eco-bloc");
    bO.append(el("h2", null, "En vente"), el("p", "eco-aide", `Les offres, de la moins chère à la plus chère. Les objets achetés arrivent dans ton dépôt. Le vendeur reçoit le prix moins ${d.taxe} % de taxe du market.`));
    if (!d.offres.length) bO.append(el("p", "chargement", "Personne ne vend cet objet pour l'instant."));
    else {
      const t = el("table", "mk-table");
      t.innerHTML = "<thead><tr><th>Vendeur</th><th>Prix par objet</th><th>Disponible</th><th></th></tr></thead><tbody></tbody>";
      for (const a of d.offres) {
        const tr = el("tr");
        const action = el("td", "mk-action");
        if (a.aMoi) {
          const b = el("button", "bouton petit secondaire", "Retirer");
          b.type = "button";
          b.addEventListener("click", async () => { try { await api("POST", "/api/market/retirer", { id: a.id }); RENDUS.market(new URLSearchParams("o=" + o.id)); } catch (e) { message(msg, e.message); } });
          action.append(b);
        } else if (d.moi) {
          const n = Object.assign(document.createElement("input"), { type: "number", min: 1, max: a.reste, value: Math.min(a.reste, 1), className: "mk-quantite" });
          const total = el("span", "mk-doux");
          const majTotal = () => { total.replaceChildren(document.createTextNode(`= ${nombre(a.prix * (Number(n.value) || 0))} `), piece()); };
          n.addEventListener("input", majTotal);
          majTotal();
          const b = el("button", "bouton petit", "Acheter");
          b.type = "button";
          b.addEventListener("click", async () => {
            const q = Number(n.value);
            if (!confirm(`Acheter ${q} × ${o.nom} à ${a.vendeur} pour ${nombre(a.prix * q)} jetons ?`)) return;
            try {
              const r = await api("POST", "/api/market/acheter", { id: a.id, quantite: q });
              message(msg, `Acheté : ${r.achete} × ${o.nom} pour ${nombre(r.paye)} jetons. Ils sont dans ton dépôt (${nombre(r.enDepot)}).`, true);
              chargerMoi().then(afficherMenuCompte);
              setTimeout(() => RENDUS.market(new URLSearchParams("o=" + o.id)), 900);
            } catch (e) { message(msg, e.message); }
          });
          action.append(n, total, b);
        } else action.append(lien("#connexion", "Se connecter pour acheter"));
        tr.append(el("td", null, a.vendeur + (a.aMoi ? " (toi)" : "")), el("td", null, ""), el("td", null, nombre(a.reste)), action);
        tr.children[1].append(avecJeton(prix(a.prix)));
        t.tBodies[0].append(tr);
      }
      bO.append(t);
    }
    // mettre en vente (si le joueur en a dans son dépôt)
    const parts = [retour, tete, msg, tuiles, bC, bO];
    if (d.moi) {
      const bV = el("section", "panneau eco-bloc");
      bV.append(el("h2", null, "Vendre"));
      if (!d.moi.enDepot) bV.append(el("p", "eco-aide", `Tu n'as pas de ${o.nom} dans ton dépôt. En jeu, /market vend directement depuis ton inventaire.`));
      else {
        bV.append(el("p", "eco-aide", `Tu en as ${nombre(d.moi.enDepot)} dans ton dépôt. Choisis combien tu en vends et à quel prix par objet.`));
        const f = el("form", "mk-vendre");
        const q = Object.assign(document.createElement("input"), { type: "number", min: 1, max: d.moi.enDepot, value: d.moi.enDepot, required: true });
        const p = Object.assign(document.createElement("input"), { type: "number", min: 1, step: 1, value: Math.max(1, Math.round(o.plusBas || o.dernier || 10)), required: true });
        const recu = el("span", "mk-doux");
        let enchere = false;
        const maj = () => {
          const total = (enchere ? 1 : Number(q.value) || 0) * (Number(p.value) || 0);
          recu.replaceChildren(document.createTextNode(`Tu recevras ${enchere ? "au moins " : ""}${nombre(total - Math.round((total * d.taxe) / 100))} `), piece(), document.createTextNode(` (après ${d.taxe} % de taxe)${enchere ? ", si quelqu'un mise" : ""}`));
        };
        q.addEventListener("input", maj);
        p.addEventListener("input", maj);
        maj();
        const l1 = el("label", null, "Quantité");
        l1.append(q);
        const nomPrix = el("span", null, "Prix par objet (jetons)");
        const l2 = el("label");
        l2.append(nomPrix, p);
        const d2 = el("select");
        for (const [h, nom] of DUREES) d2.append(Object.assign(el("option", null, nom), { value: h, selected: h === 24 }));
        const l3 = el("label", null, "Durée");
        l3.append(d2);
        l3.hidden = true;
        const ok = el("button", "bouton", "Mettre en vente");
        ok.type = "submit";
        // prix fixe ou enchère
        const mode = el("div", "seg");
        for (const [val, nom] of [[false, "Prix fixe"], [true, "Enchère"]]) {
          const b = el("button", val ? "" : "actif", nom);
          b.type = "button";
          b.addEventListener("click", () => {
            enchere = val;
            mode.querySelectorAll("button").forEach((x) => x.classList.toggle("actif", x === b));
            nomPrix.textContent = val ? "Mise de départ du lot (jetons)" : "Prix par objet (jetons)";
            l3.hidden = !val;
            ok.textContent = val ? "Lancer l'enchère" : "Mettre en vente";
            maj();
          });
          mode.append(b);
        }
        f.append(mode, l1, l2, l3, ok, recu);
        f.addEventListener("submit", async (e) => {
          e.preventDefault();
          try {
            await api("POST", "/api/market/vendre", { objet: o.id, quantite: Number(q.value), ...(enchere ? { mode: "enchere", depart: Number(p.value), duree: Number(d2.value) } : { prix: Number(p.value) }) });
            message(msg, enchere ? "Ton enchère est lancée." : "Ton annonce est en ligne.", true);
            setTimeout(() => RENDUS.market(new URLSearchParams("o=" + o.id)), 700);
          } catch (err) { message(msg, err.message); }
        });
        bV.append(f);
      }
      parts.push(bV);
    }
    // les dernières ventes
    if (d.dernieres.length) {
      const bD = el("section", "panneau eco-bloc");
      bD.append(el("h2", null, "Dernières ventes"));
      const t = el("table", "mk-table");
      t.innerHTML = "<thead><tr><th>Quand</th><th>Quantité</th><th>Prix par objet</th><th>Vendeur → acheteur</th></tr></thead><tbody></tbody>";
      for (const v of d.dernieres) {
        const tr = el("tr");
        tr.append(el("td", null, quand(v.quand)), el("td", null, nombre(v.quantite)), el("td"), el("td", null, `${v.vendeur} → ${v.acheteur}`));
        tr.children[2].append(avecJeton(prix(v.prix)));
        t.tBodies[0].append(tr);
      }
      bD.append(t);
      parts.push(bD);
    }
    zone().replaceChildren(...parts);
    // la courbe une fois le bloc en place (elle prend sa largeur)
    if (window.GRAPHES) GRAPHES.courbe(bC, d.historique.map((v) => ({ x: v.quand, y: v.prix, detail: `${nombre(v.quantite)} vendu${v.quantite > 1 ? "s" : ""}` })), { unite: " jetons", nom: "Prix de " + o.nom, decimales: 0 });
  }

  // ───── les enchères ─────
  async function encheres(texte) {
    const d = await api("GET", "/api/market/encheres");
    const msg = el("p", "message");
    if (texte) message(msg, texte, true);
    const aide = el("p", "mk-aide", "Chaque mise dépasse la précédente d'au moins 5 %. Tes jetons sont retenus tant que tu es en tête, et rendus dès qu'un autre mise plus. Une mise dans les deux dernières minutes prolonge l'enchère.");
    const grille = el("div", "mk-grille mk-encheres");
    const finies = [];
    for (const e of d.encheres) {
      const c = el("div", "mk-carte mk-enchere panneau");
      const info = el("div", "mk-carte-info");
      info.append(el("b", null, lot(e)), el("span", "mk-doux", e.aMoi ? "Ton enchère" : "par " + e.vendeur));
      const temps = el("b", "mk-temps", reste(e.restant));
      finies.push([temps, Date.now() + e.restant]);
      c.append(icone(e.objet, 64, e.nom), info);
      if (e.details.length) c.append(el("p", "mk-details", e.details.join(" · ")));
      const etat = el("div", "mk-enchere-etat");
      const g = el("div");
      g.append(avecJeton(prix(e.mise === null ? e.depart : e.mise), "mk-gros"), el("span", "mk-doux", e.mise === null ? "mise de départ" : `${nombre(e.mises)} mise${e.mises > 1 ? "s" : ""}`));
      const t = el("div");
      t.append(temps, el("span", "mk-doux", "restant"));
      etat.append(g, t);
      c.append(etat, el("p", "mk-doux" + (e.jeMene ? " mk-tete" : ""), e.jeMene ? "Tu es en tête." : e.meneur ? e.meneur + " est en tête." : "Personne n'a encore misé."));
      const action = el("form", "mk-action");
      if (e.aMoi) {
        if (!e.mises) {
          const b = el("button", "bouton petit secondaire", "Retirer");
          b.type = "button";
          b.addEventListener("click", async () => { try { await api("POST", "/api/market/encheres/retirer", { id: e.id }); encheres("Enchère retirée : le lot est revenu dans ton dépôt."); } catch (er) { message(msg, er.message); } });
          action.append(b);
        }
      } else if (d.jetons !== null) {
        const n = Object.assign(document.createElement("input"), { type: "number", min: e.mini, max: 1000000, value: e.mini, required: true, className: "mk-quantite" });
        n.setAttribute("aria-label", "Ta mise, en jetons");
        const b = el("button", "bouton petit", "Miser");
        b.type = "submit";
        action.append(n, b);
        action.addEventListener("submit", async (ev) => {
          ev.preventDefault();
          if (!confirm(`Miser ${nombre(n.value)} jetons sur ${lot(e)} ?`)) return;
          try {
            await api("POST", "/api/market/encherir", { id: e.id, montant: Number(n.value) });
            chargerMoi().then(afficherMenuCompte);
            encheres(`Tu es en tête sur ${lot(e)} avec ${nombre(n.value)} jetons.`);
          } catch (er) { message(msg, er.message); }
        });
      } else action.append(lien("#connexion", "Se connecter pour miser"));
      c.append(action);
      grille.append(c);
    }
    if (!d.encheres.length) grille.append(el("p", "chargement", "Aucune enchère en cours."));
    zone().replaceChildren(...haut("encheres"), aide, msg, grille);
    const horloge = setInterval(() => {
      if (!grille.isConnected) return clearInterval(horloge);
      for (const [b, fin] of finies) b.textContent = reste(fin - Date.now());
    }, 1000);
  }

  // ───── mon market ─────
  async function monMarket() {
    if (!moi) {
      zone().replaceChildren(...haut("moi"), el("p", "chargement", "Connecte-toi pour voir ton dépôt et tes annonces."), lien("#connexion", "Se connecter", "bouton"));
      return;
    }
    const d = await api("GET", "/api/market/moi");
    const parts = [...haut("moi")];
    const tuiles = el("div", "eco-tuiles");
    const t1 = el("div", "eco-tuile");
    t1.append(avecJeton(nombre(d.jetons), "mk-gros"), el("span", null, "tes jetons"));
    const t2 = el("div", "eco-tuile");
    t2.append(el("b", null, nombre(d.depot.reduce((s, x) => s + x.quantite, 0))), el("span", null, "objets dans ton dépôt"));
    const t3 = el("div", "eco-tuile");
    t3.append(el("b", null, `${d.annonces.length + d.encheres.length} / ${d.annoncesMax}`), el("span", null, "annonces en cours"));
    tuiles.append(t1, t2, t3);
    parts.push(tuiles);
    // le dépôt
    const bD = el("section", "panneau eco-bloc");
    bD.append(el("h2", null, "Mon dépôt"), el("p", "eco-aide", "Les objets que tu peux vendre, et ceux que tu as achetés. Clique sur un objet pour le mettre en vente."));
    if (!d.depot.length) bD.append(el("p", "chargement", "Ton dépôt est vide : tes achats et tes enchères gagnées arrivent ici."));
    else {
      const g = el("div", "mk-depot");
      for (const x of d.depot) {
        const a = el(x.vendable ? "a" : "div", "mk-case");
        if (x.vendable) a.href = "#market?o=" + encodeURIComponent(x.id);
        a.title = [x.nom, ...(x.details || [])].join(" · ");
        a.append(icone(x.id, 56, x.nom), el("b", "mk-case-nombre", nombre(x.quantite)), el("span", null, x.nom));
        g.append(a);
      }
      bD.append(g);
    }
    parts.push(bD);
    // mes annonces
    const bA = el("section", "panneau eco-bloc");
    bA.append(el("h2", null, "Mes annonces"));
    if (!d.annonces.length) bA.append(el("p", "chargement", "Aucune annonce en cours."));
    else {
      const t = el("table", "mk-table");
      t.innerHTML = "<thead><tr><th>Objet</th><th>Prix par objet</th><th>Reste</th><th>Depuis</th><th></th></tr></thead><tbody></tbody>";
      for (const a of d.annonces) {
        const tr = el("tr");
        const nom = el("td");
        nom.append(lien("#market?o=" + encodeURIComponent(a.objet), a.nom, "mk-lien"));
        const b = el("button", "bouton petit secondaire", "Retirer");
        b.type = "button";
        b.addEventListener("click", async () => { try { await api("POST", "/api/market/retirer", { id: a.id }); monMarket(); } catch (e) { alert(e.message); } });
        const act = el("td", "mk-action");
        act.append(b);
        tr.append(nom, el("td"), el("td", null, `${nombre(a.reste)} / ${nombre(a.quantite)}`), el("td", null, quand(a.quand)), act);
        tr.children[1].append(avecJeton(prix(a.prix)));
        t.tBodies[0].append(tr);
      }
      bA.append(t);
    }
    parts.push(bA);
    // mes enchères : celles que je vends, celles où je suis en tête, celles qui sont finies
    const mesEncheres = [...d.encheres.map((e) => [e, "Tu vends", e.mise === null ? e.depart : e.mise]), ...d.mises.map((e) => [e, "Tu es en tête", e.mise])];
    if (mesEncheres.length || d.encheresFinies.length) {
      const bE = el("section", "panneau eco-bloc");
      bE.append(el("h2", null, "Mes enchères"));
      const t = el("table", "mk-table");
      t.innerHTML = "<thead><tr><th>Lot</th><th></th><th>Jetons</th><th>Fin</th></tr></thead><tbody></tbody>";
      const ligne = (e, quoi, montant, fin) => {
        const tr = el("tr");
        tr.append(el("td", null, lot(e)), el("td", null, quoi), el("td"), el("td", null, fin));
        tr.children[2].append(avecJeton(nombre(montant)));
        t.tBodies[0].append(tr);
      };
      for (const [e, quoi, montant] of mesEncheres) ligne(e, quoi, montant, "dans " + reste(e.restant));
      for (const e of d.encheresFinies) ligne(e, e.vendue ? "Vendue à " + e.avec : "Remportée", e.montant, quand(e.quand));
      bE.append(t);
      parts.push(bE);
    }
    // mes ventes et mes achats
    const histo = (titre, l, sens) => {
      const b = el("section", "panneau eco-bloc");
      b.append(el("h2", null, titre));
      if (!l.length) { b.append(el("p", "chargement", "Rien pour l'instant.")); return b; }
      const t = el("table", "mk-table");
      t.innerHTML = `<thead><tr><th>Quand</th><th>Objet</th><th>Quantité</th><th>${sens === "vente" ? "Reçu" : "Payé"}</th><th>${sens === "vente" ? "Acheteur" : "Vendeur"}</th></tr></thead><tbody></tbody>`;
      for (const v of l) {
        const tr = el("tr");
        tr.append(el("td", null, quand(v.quand)), el("td", null, v.nom), el("td", null, nombre(v.quantite)), el("td"), el("td", null, v.avec));
        tr.children[3].append(avecJeton(nombre(sens === "vente" ? v.recu : v.prix * v.quantite)));
        t.tBodies[0].append(tr);
      }
      b.append(t);
      return b;
    };
    const grille = el("div", "eco-grille");
    grille.append(histo("Mes ventes", d.ventes, "vente"), histo("Mes achats", d.achats, "achat"));
    parts.push(grille);
    zone().replaceChildren(...parts);
  }

  RENDUS.market = async (params) => {
    try {
      if (params.get("o")) await fiche(params.get("o"));
      else if (params.get("v") === "moi") await monMarket();
      else if (params.get("v") === "encheres") await encheres();
      else await liste();
    } catch (e) {
      zone().replaceChildren(el("p", "chargement", e.message));
    }
  };
})();
