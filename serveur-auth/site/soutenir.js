// Site SparnaCraft : les offres en euros de la Boutique (#boutique ; #soutenir y mène aussi). Le Club SparnaCraft (abonnement mensuel), les
// grades d'un an (l'offre du milieu en avant), les bundles de cosmétiques exclusifs, les Étoiles, le
// tableau qui compare tout, le paiement (Stripe : carte et PayPal) et le retour après paiement.
// Le serveur : soutien.js. Chargé après app.js (api, el, $, RENDUS, moi, message, nombre).
"use strict";
(() => {
  // avant la loterie : le Club, les grades, les bundles ; après : les Étoiles, le comparatif, les questions
  const zone = () => $("soutenir-contenu");
  const suite = () => $("soutenir-suite");
  let donnees = null;
  const NOMS_RARETE = { commun: "commun", rare: "rare", epique: "épique", legendaire: "légendaire", mythique: "mythique" };
  const vignette = (c, taille = 72) => {
    const t = el("canvas", "st-vignette");
    t.width = taille;
    t.height = Math.round(taille * 1.125);
    try { dessinerVignette(t, c); } catch { /* pas de vignette */ }
    return t;
  };
  const etoile = () => el("span", "st-etoile", "★");

  // ───── la fenêtre de commande : ce qu'on reçoit, les choix, le récapitulatif, l'accord, le paiement ─────
  /** Ce que l'offre donne, en lignes courtes (le haut de la fenêtre de commande). */
  function ceQueTuRecois(offre) {
    if (offre.genre === "club" || offre.genre === "grade") return offre.avantages;
    if (offre.genre === "pack") return [...offre.cosmetiques.map((k) => `${k.nom} (${NOMS_RARETE[k.rarete]})`), ...lignesBonus(offre.bonus).map((l) => l.replace(/^\+ /, ""))];
    return [`${nombre(offre.etoiles)} Étoiles${offre.bonus ? ` (dont ${offre.bonus} offerts)` : ""}`, "À dépenser en cosmétiques et en styles, quand tu veux"];
  }

  async function commander(offre) {
    if (!moi) { location.hash = "#connexion"; return; }
    const voile = el("div", "st-voile");
    const boite = el("div", "st-boite panneau");
    boite.style.setProperty("--g", offre.couleur || "#7FA6FF");
    boite.setAttribute("role", "dialog");
    boite.setAttribute("aria-modal", "true");
    voile.append(boite);
    const fermer = () => { voile.classList.add("part"); setTimeout(() => voile.remove(), 200); };
    voile.addEventListener("click", (e) => { if (e.target === voile) fermer(); });
    document.addEventListener("keydown", function echap(e) { if (e.key === "Escape") { document.removeEventListener("keydown", echap); fermer(); } });
    const x = el("button", "st-fermer", "✕");
    x.type = "button";
    x.setAttribute("aria-label", "Fermer");
    x.addEventListener("click", fermer);

    // 1. l'en-tête : les pièces à gauche, le nom et le prix à droite
    const tete = el("header", "st-boite-tete");
    const pieces = el("div", "st-boite-pieces");
    if (offre.cosmetiques && offre.cosmetiques.length) for (const k of offre.cosmetiques.slice(0, 3)) pieces.append(vignette(k, offre.cosmetiques.length > 2 ? 64 : 80));
    else pieces.append(el("span", "st-boite-ico", offre.genre === "etoiles" ? "★" : "✦"));
    const nom = el("div", "st-boite-nom");
    const genre = offre.genre === "club" ? "Abonnement mensuel" : offre.genre === "grade" ? "Grade · 1 an" : offre.genre === "pack" ? (offre.collection ? "Collection" : "Bundle exclusif") : "Étoiles";
    nom.append(el("p", "sur-titre", genre.toUpperCase()), el("h2", null, offre.nom), el("p", "st-boite-resume", offre.resume || (offre.genre === "pack" ? "Des pièces exclusives qui vont ensemble, à toi pour toujours." : offre.genre === "etoiles" ? "La monnaie des cosmétiques et des styles." : "")));
    tete.append(pieces, nom);

    // 2. ce que tu reçois
    const recois = el("section", "st-boite-bloc");
    const ul = el("ul", "st-boite-liste");
    for (const l of ceQueTuRecois(offre)) ul.append(el("li", null, l));
    recois.append(el("h3", null, "Ce que tu reçois"), ul);
    boite.append(x, tete, recois);

    // 3. les cosmétiques au choix du grade
    const choisis = new Set();
    if (offre.genre === "grade" && offre.choix) {
      const c = await api("GET", "/api/soutien/choix?grade=" + offre.id);
      const bloc = el("section", "st-boite-bloc");
      const titre = el("h3");
      const compte = el("span", "st-choix-compte");
      titre.append(document.createTextNode(`Choisis ${c.n} cosmétiques, jusqu'à ${NOMS_RARETE[c.rareteMax]} `), compte);
      const majTitre = () => (compte.textContent = `${choisis.size} / ${c.n}`);
      majTitre();
      const rech = Object.assign(document.createElement("input"), { type: "search", placeholder: "Chercher un cosmétique…", className: "mk-recherche" });
      const grille = el("div", "st-choix");
      // les quatre types, chacun son onglet (sinon les capes et les chapeaux prenaient toute la place)
      const TYPES = [["cape", "Capes"], ["chapeau", "Chapeaux"], ["masque", "Masques"], ["ailes", "Sacs à dos"]];
      let type = "cape";
      const onglets = el("nav", "st-choix-types");
      const majOnglets = () => onglets.querySelectorAll("button").forEach((b) => {
        b.classList.toggle("actif", b.dataset.type === type);
        const pris = [...choisis].filter((id) => (c.cosmetiques.find((k) => k.id === id) || {}).type === b.dataset.type).length;
        b.querySelector("small").textContent = pris ? `✓ ${pris}` : String(c.cosmetiques.filter((k) => k.type === b.dataset.type).length);
      });
      for (const [id, nomType] of TYPES) {
        const b = el("button", "puce");
        b.type = "button";
        b.dataset.type = id;
        b.append(document.createTextNode(nomType + " "), el("small"));
        b.addEventListener("click", () => { type = id; majOnglets(); afficher(); });
        onglets.append(b);
      }
      const afficher = () => {
        const q = rech.value.trim().toLowerCase();
        // une recherche cherche dans tous les types ; sinon, ceux de l'onglet choisi
        grille.replaceChildren(...c.cosmetiques.filter((k) => (q ? k.nom.toLowerCase().includes(q) : k.type === type)).map((k) => {
          const b = el("button", "st-choix-case rarete-" + k.rarete + (choisis.has(k.id) ? " choisi" : ""));
          b.type = "button";
          b.title = k.nom;
          b.append(vignette(k, 56), el("span", null, k.nom));
          b.addEventListener("click", () => {
            if (choisis.has(k.id)) choisis.delete(k.id);
            else if (choisis.size < c.n) choisis.add(k.id);
            b.classList.toggle("choisi", choisis.has(k.id));
            majTitre();
            majOnglets();
          });
          return b;
        }));
      };
      rech.addEventListener("input", afficher);
      majOnglets();
      afficher();
      bloc.append(titre, onglets, rech, grille);
      boite.append(bloc);
    }

    // 4. le récapitulatif : la ligne, le total
    const recap = el("section", "st-recap");
    const ligne = (g, d, cls) => { const l = el("div", "st-recap-ligne" + (cls ? " " + cls : "")); l.append(el("span", null, g), el("b", null, d)); return l; };
    recap.append(ligne(offre.nom, offre.prixTexte));
    if (offre.collection && offre.valeur) recap.append(ligne(`Économie sur les 4 bundles (${offre.valeur})`, `−${offre.economie} %`, "economie"));
    recap.append(ligne(offre.genre === "club" ? "À payer aujourd'hui" : "Total", offre.prixTexte, "total"));
    if (offre.genre === "club") recap.append(el("p", "st-recap-note", `Puis ${offre.prixTexte} chaque mois. Sans engagement : tu l'arrêtes en un clic depuis la Boutique.`));
    else if (offre.genre === "grade") recap.append(el("p", "st-recap-note", "Un seul paiement pour l'année, pas de renouvellement automatique."));
    else recap.append(el("p", "st-recap-note", "Un seul paiement. Tout arrive sur ton compte dès qu'il est validé."));
    boite.append(recap);

    // 5. l'accord (case et texte sur la même ligne), puis le paiement
    const accord = el("label", "st-accord");
    const coche = Object.assign(document.createElement("input"), { type: "checkbox" });
    const texteAccord = el("span");
    texteAccord.innerHTML = "J'accepte les <a href=\"#legal?p=cgv\" target=\"_blank\">conditions de vente</a> et je veux recevoir mon achat tout de suite : je renonce donc au délai de rétractation de 14 jours (contenu numérique)."; // texte écrit ici même
    accord.append(coche, texteAccord);
    // le Club : un abonnement qui se renouvelle, il faut être majeur ou avoir l'accord d'un parent
    const club = offre.genre === "club";
    const accordParent = el("label", "st-accord");
    const cocheParent = Object.assign(document.createElement("input"), { type: "checkbox" });
    accordParent.append(cocheParent, el("span", null, "J'ai 18 ans ou plus. Si je suis mineur, un parent ou mon tuteur est d'accord pour cet abonnement mensuel et pour son paiement."));
    const pret = () => coche.checked && (!club || cocheParent.checked);
    const msg = el("p", "message");
    const payer = el("button", "bouton st-payer", !donnees.ouvert ? "Paiements bientôt ouverts" : offre.genre === "club" ? `S'abonner · ${offre.prixTexte} par mois` : `Payer ${offre.prixTexte}`);
    payer.type = "button";
    const majPayer = () => payer.classList.toggle("pret", pret());
    coche.addEventListener("change", () => { majPayer(); accord.classList.remove("a-cocher"); });
    cocheParent.addEventListener("change", () => { majPayer(); accordParent.classList.remove("a-cocher"); });
    payer.addEventListener("click", async () => {
      if (!coche.checked) { accord.classList.remove("a-cocher"); void accord.offsetWidth; accord.classList.add("a-cocher"); return message(msg, "Coche d'abord la case des conditions de vente."); }
      if (!pret()) { accordParent.classList.remove("a-cocher"); void accordParent.offsetWidth; accordParent.classList.add("a-cocher"); return message(msg, "Coche la case de l'accord parental (ou de tes 18 ans) pour t'abonner."); }
      payer.disabled = true;
      payer.textContent = "Ouverture du paiement sécurisé…";
      try {
        const r = await api("POST", "/api/soutien/commander", { offre: offre.id, choix: [...choisis], accepte: true, parent: club ? cocheParent.checked : undefined });
        location.href = r.url; // la page de paiement sécurisée de Stripe
      } catch (e) {
        payer.disabled = false;
        payer.textContent = offre.genre === "club" ? `S'abonner · ${offre.prixTexte} par mois` : `Payer ${offre.prixTexte}`;
        message(msg, e.message, /notée/.test(e.message));
      }
    });
    const pied = el("footer", "st-boite-pied");
    pied.append(el("span", null, "🔒 Paiement sécurisé par Stripe"), el("span", "st-moyens", "Carte bancaire · PayPal"), el("span", null, "SparnaCraft ne voit jamais ta carte"));
    boite.append(accord, ...(club ? [accordParent] : []), payer, msg, pied);
    document.body.append(voile);
    requestAnimationFrame(() => voile.classList.add("lance"));
  }

  // ───── après le paiement : l'animation « c'est à toi » (app.js, celebrerAchat) ─────
  function celebrerCommande(recap) {
    const coffres = recap.recu.some((l) => /coffre/.test(l));
    celebrerAchat({
      titre: recap.genre === "club" ? "Bienvenue au Club !" : "C'est à toi !",
      sousTitre: recap.nom,
      couleur: recap.genre === "club" ? "#F2C14E" : recap.couleur,
      cosmetiques: recap.cosmetiques,
      lignes: recap.recu.filter((l) => !recap.cosmetiques.length || !/^(le |Bundle|Collection)/.test(l)),
      liens: [
        ...(recap.cosmetiques.length ? [["Porter mes nouveautés", "#cosmetiques"]] : []),
        ...(coffres ? [["Ouvrir mes coffres", "#coffres"]] : []),
      ],
    });
  }

  // ───── une carte de grade ─────
  function carteGrade(g, i) {
    const c = el("article", "st-grade panneau" + (g.vedette ? " vedette" : ""));
    c.style.setProperty("--g", g.couleur);
    c.style.setProperty("--i", i);
    if (g.vedette) c.append(el("span", "st-ruban", "★ Le plus choisi"));
    c.append(el("h3", null, g.nom), el("p", "st-resume", g.resume));
    const prix = el("p", "st-prix");
    prix.append(el("b", null, g.prixTexte), el("small", null, ` · soit ${g.parMois} par mois, pendant 1 an`));
    c.append(prix);
    if (g.cosmetiques.length) {
      const r = el("div", "st-exclus");
      for (const k of g.cosmetiques) {
        const f = el("figure");
        f.title = k.nom;
        f.append(vignette(k, 64), el("figcaption", null, k.nom));
        r.append(f);
      }
      c.append(r);
    }
    const ul = el("ul", "st-avantages");
    for (const a of g.avantages) ul.append(el("li", null, a));
    c.append(ul);
    const b = el("button", g.vedette ? "bouton" : "bouton secondaire", donnees.moi && donnees.moi.grade && donnees.moi.grade.id === g.id ? "Prolonger d'un an" : `Devenir ${g.nom}`);
    b.type = "button";
    b.addEventListener("click", () => commander(g));
    c.append(b);
    return c;
  }

  /** Le rythme d’un coffre offert, en clair. */
  const RYTHME = { 7: "par semaine", 14: "tous les 15 j", 30: "par mois", 90: "tous les 3 mois" };
  const dateLongue = (t) => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

  // ───── la fidélité du Club : ce que gagnent ceux qui restent ─────
  function blocFidelite(club, membre) {
    const b = el("div", "st-fidelite");
    const tete = el("div", "st-fidelite-tete");
    tete.append(el("b", null, "★ Reste au Club, gagne encore plus"), el("span", null, membre ? `Mois ${membre.mois} au Club` : "Chaque mois d'affilée compte"));
    const ol = el("ol", "st-paliers");
    for (const p of club.fidelite) {
      const fait = !!membre && membre.mois >= p.mois;
      const prochain = !!membre && !!membre.prochain && membre.prochain.mois === p.mois;
      const li = el("li", fait ? "fait" : prochain ? "prochain" : "");
      li.append(el("span", "st-palier-mois", fait ? "✓" : `${p.mois} mois`), el("span", "st-palier-texte", p.texte));
      if (prochain) li.append(el("small", null, `le ${dateLongue(membre.prochain.quand)}`));
      ol.append(li);
    }
    b.append(tete, ol, el("p", "st-aide", "Les pièces gagnées par fidélité restent à toi, même si tu quittes le Club ensuite. Si l'abonnement s'arrête, la série repart de zéro."));
    return b;
  }

  // ───── le Club : la grande carte en tête de page ─────
  function blocClub(club) {
    const d = donnees;
    const s = el("section", "st-club panneau");
    s.style.setProperty("--g", club.couleur);
    const texte = el("div", "st-club-texte");
    const membre = d.moi && d.moi.club;
    texte.append(
      el("p", "sur-titre", "LE CLUB SPARNACRAFT"),
      el("h2", null, "Deviens Sparnacraftien"),
      el("p", "st-resume", club.resume)
    );
    const prix = el("p", "st-prix");
    prix.append(el("b", null, club.prixTexte), el("small", null, " par mois · sans engagement"));
    texte.append(prix);
    const ul = el("ul", "st-avantages st-avantages-club");
    for (const a of club.avantages) ul.append(el("li", null, a));
    texte.append(ul, blocFidelite(club, membre));
    const actions = el("div", "dem-actions");
    if (membre) {
      if (membre.resilie) {
        // arrêté : la date de fin, et ce qu'on perd en partant
        const fin = el("div", "st-fin-club");
        fin.append(el("b", null, `Ton abonnement est arrêté : tu restes membre jusqu'au ${dateLongue(membre.fin)}.`));
        const perte = [];
        if (membre.aPerdre.length) perte.push(`tu ne pourras plus porter ${membre.aPerdre.join(", ")}`);
        perte.push(`ta série de ${membre.mois} mois repart de zéro`);
        if (membre.prochain) perte.push(`tu rates « ${membre.prochain.texte} » (mois ${membre.prochain.mois})`);
        fin.append(el("span", null, `Après cette date, ${perte.join(", ")}.`));
        actions.append(fin);
      } else actions.append(el("p", "st-actuel", `Tu es Sparnacraftien depuis ${membre.mois} mois ! Prochain renouvellement vers le ${dateLongue(membre.fin)}.`));
      if (membre.abonnement) {
        const g = el("button", "bouton secondaire", "Gérer mon abonnement");
        g.type = "button";
        g.addEventListener("click", async () => {
          g.disabled = true;
          try { location.href = (await api("POST", "/api/soutien/club/gerer")).url; } catch (e) { g.disabled = false; alert(e.message); }
        });
        // revenu en arrière depuis le portail : le bouton remarche
        addEventListener("pageshow", () => (g.disabled = false), { once: true });
        actions.append(g);
      }
      if (membre.resilie) {
        const b = el("button", "bouton", "Reprendre le Club");
        b.type = "button";
        b.addEventListener("click", () => commander(club));
        actions.append(b);
      }
    } else {
      const b = el("button", "bouton st-club-bouton", `Rejoindre le Club · ${club.prixTexte} / mois`);
      b.type = "button";
      b.addEventListener("click", () => commander(club));
      actions.append(b);
    }
    texte.append(actions);
    // les deux pièces du Club, en grand
    const vitrine = el("div", "st-club-vitrine");
    for (const k of club.cosmetiques) {
      const f = el("figure");
      f.append(vignette(k, 120), el("figcaption", null, k.nom));
      vitrine.append(f);
    }
    vitrine.append(el("span", "st-badge-club", "★ Sparnacraftien"));
    s.append(texte, vitrine);
    return s;
  }

  // ───── une carte de bundle ─────
  /** Les bonus d'un bundle, en clair : « + 150 ★ Étoiles », « + 1 coffre épique »… */
  const lignesBonus = (bonus) => {
    if (!bonus) return [];
    const parRarete = {};
    for (const k of bonus.coffres || []) parRarete[k.rarete] = (parRarete[k.rarete] || 0) + k.n;
    return [
      ...(bonus.etoiles ? [`+ ${nombre(bonus.etoiles)} ★ Étoiles`] : []),
      ...Object.entries(parRarete).map(([r, n]) => `+ ${n} coffre${n > 1 ? "s" : ""} ${NOMS_RARETE[r]}${n > 1 ? "s" : ""}`),
    ];
  };

  // ───── une carte de bundle : ses pièces, ses bonus, son prix ─────
  function carteBundle(p, i) {
    const c = el("article", "st-pack st-bundle panneau" + (p.collection ? " collection" : ""));
    c.style.setProperty("--g", p.couleur || "#7FE3FF");
    c.style.setProperty("--i", i);
    if (p.collection) c.append(el("span", "st-ruban", `−${p.economie} % · les 4 bundles d'un coup`));
    const r = el("div", "st-pack-vignettes" + (!p.collection && p.cosmetiques.length > 3 ? " quatre" : ""));
    for (const k of p.collection ? p.cosmetiques.filter((k) => (p.vitrine || []).includes(k.id)) : p.cosmetiques) r.append(vignette(k, p.collection ? 56 : p.cosmetiques.length > 3 ? 64 : 72));
    const texte = el("div", "st-bundle-texte");
    texte.append(el("h3", null, p.nom), el("p", "st-aide", p.collection ? `Les ${p.cosmetiques.length} cosmétiques exclusifs des 4 bundles, tous leurs bonus, et un coffre mythique en plus.` : p.cosmetiques.map((k) => k.nom).join(" · ")));
    const bonus = el("ul", "st-bonus-liste");
    for (const l of lignesBonus(p.bonus)) bonus.append(el("li", null, l));
    texte.append(bonus);
    const prix = el("p", "st-bundle-prix");
    // la Collection : le vrai prix des 4 bundles achetés un par un, barré
    if (p.collection) prix.append(el("s", null, p.valeur), document.createTextNode(" "));
    prix.append(el("b", null, p.prixTexte));
    const b = el("button", p.collection ? "bouton" : "bouton petit", p.possede ? "Déjà à toi ✓" : p.collection ? "Tout prendre" : "Acheter");
    b.type = "button";
    b.disabled = !!p.possede;
    b.addEventListener("click", () => commander(p));
    c.append(r, texte, prix, b);
    return c;
  }

  // ───── le tableau qui compare tout ─────
  function comparatif() {
    const d = donnees;
    const cols = [...d.grades, d.club];
    const t = el("table", "st-comparatif");
    const tete = el("tr");
    tete.append(el("th", null, ""), ...cols.map((g) => { const h = el("th", g.genre === "club" ? "club" : g.vedette ? "vedette" : ""); h.style.setProperty("--g", g.couleur); h.append(el("b", null, g.nom), el("small", null, g.genre === "club" ? g.prixTexte + " / mois" : g.prixTexte + " / an")); return h; }));
    t.append(tete);
    const virgule = (n) => String(n).replace(".", ",");
    const lignes = [
      ["Remise sur les cosmétiques en jetons", (g) => `−${g.remise} %`],
      ["Taxe du market", (g) => `${virgule(g.taxe)} %`],
      ["Étoiles", (g) => (g.genre === "club" ? `${nombre(g.etoiles)} / mois` : nombre(g.etoiles))],
      ["Coffres offerts", (g) => g.coffres.map((k) => `${k.n} ${NOMS_RARETE[k.rarete]} ${RYTHME[k.jours] || `tous les ${k.jours} jours`}${k.apresJours ? " (dès le 3e mois)" : ""}`).join(" + ")],
      ["Tours de loterie en plus, par mois", (g) => (g.tours ? String(g.tours) : "—")],
      ["Emplacements de coffre", (g) => `+${g.emplacements}`],
      ["Coffres 2× plus rapides", (g) => (g.express ? "✓" : "—")],
      ["Cosmétiques exclusifs", (g) => (g.cosmetiques.length ? String(g.cosmetiques.length) : "—")],
      ["Cosmétiques au choix", (g) => (g.choix ? `${g.choix} (jusqu'à ${NOMS_RARETE[g.rareteMax]})` : "—")],
    ];
    for (const [nom, f] of lignes) {
      const tr = el("tr");
      tr.append(el("th", null, nom), ...cols.map((g) => el("td", g.genre === "club" ? "club" : g.vedette ? "vedette" : "", f(g))));
      t.append(tr);
    }
    const boite = el("div", "st-comparatif-boite");
    boite.append(t);
    return boite;
  }

  function rendre() {
    const d = donnees;
    const parts = [];
    // pourquoi soutenir : le coût du serveur, aucun bénéfice
    const pourquoi = el("section", "st-pourquoi panneau");
    const g = el("div");
    g.append(
      el("h2", null, "On paie le serveur ensemble"),
      Object.assign(el("p"), { innerHTML: `Le serveur coûte <b>${d.cout}</b> à faire tourner. Chaque euro sert à le payer : <b>nous ne gardons aucun bénéfice</b>.` }),
      Object.assign(el("p"), { innerHTML: "On ne vend ni objets ni jetons : du <b>style</b>, des <b>coffres de cosmétiques</b> et des <b>remises</b> pour remercier ceux qui font vivre le serveur." })
    );
    // la jauge : le nombre de soutiens du mois ; la barre et la part payée seulement à partir de 35 %,
    // pour ne pas afficher un « 3 € sur 100 € » qui décourage
    const jauge = el("div", "st-jauge");
    const part = Math.min(100, Math.round((d.mois.collecte / d.mois.objectif) * 100));
    const n = d.mois.soutiens || 0;
    const qui = n === 0 ? "Sois le premier soutien du mois" : n === 1 ? "1 joueur soutient le serveur ce mois-ci" : `${n} joueurs soutiennent le serveur ce mois-ci`;
    jauge.append(el("b", null, qui));
    if (part >= 35) {
      const barre = el("div", "st-jauge-barre");
      barre.style.setProperty("--p", part + "%");
      jauge.append(barre, el("small", null, part >= 100 ? "Le serveur est payé ce mois-ci : merci à tous ! 💙" : `Le serveur est déjà payé à ${part} % ce mois-ci.`));
    } else jauge.append(el("small", null, "Chaque soutien du mois aide à garder le serveur en ligne. 💙"));
    // l'édition limitée : la cape Pionnier, pour les 100 premiers soutiens
    const p = d.pionniers;
    if (p) {
      const reste = Math.max(0, p.places - p.pris);
      const lim = el("div", "st-pionnier");
      lim.append(
        el("b", null, "Édition limitée · la cape Pionnier"),
        el("span", null, p.moi ? `Tu es le Pionnier n° ${p.moi} sur ${p.places}. Merci d'avoir été là parmi les premiers !` : reste ? `Réservée aux ${p.places} premiers soutiens, quelle que soit l'offre : encore ${reste} place${reste > 1 ? "s" : ""}. Elle ne sera jamais remise en vente.` : `Les ${p.places} places sont prises : la cape Pionnier ne reviendra jamais.`)
      );
      jauge.append(lim);
    }
    pourquoi.append(g, jauge);
    if (d.test) parts.push(el("p", "st-test", "Mode test : les paiements passent par Stripe en test, aucune vraie carte n'est débitée."));
    if (!d.ouvert) parts.push(el("p", "st-test", "Les paiements ouvrent bientôt. Tu peux déjà regarder les offres."));
    if (d.moi && d.moi.grade) parts.push(el("p", "st-actuel", `Tu es ${d.moi.grade.nom} jusqu'au ${dateLongue(d.moi.grade.fin)} · ${nombre(d.moi.etoiles)} ★ Étoiles. Merci !`));

    // le sommaire : sauter à chaque partie
    const nav = el("nav", "st-sommaire");
    for (const [ancre, nom] of [["st-club", "Le Club"], ["st-grades", "Grades"], ["st-bundles", "Bundles"], ["bloc-loterie", "Loterie"], ["st-etoiles", "Étoiles"], ["st-compare", "Comparer"]]) {
      const a = el("button", "puce", nom);
      a.type = "button";
      a.addEventListener("click", () => document.getElementById(ancre).scrollIntoView({ behavior: "smooth", block: "start" }));
      nav.append(a);
    }
    parts.push(nav);

    // 1. le Club
    const club = blocClub(d.club);
    club.id = "st-club";
    parts.push(club);

    // 2. les grades
    const s1 = el("section", "st-bloc");
    s1.id = "st-grades";
    s1.append(el("h2", null, "Les grades · un an"), el("p", "st-aide", "Payés une fois pour toute l'année : un badge, des remises, des cosmétiques exclusifs, des coffres offerts chaque semaine ou tous les 15 jours, et des Étoiles. Plus le grade est haut, plus les remises sont fortes."));
    const grades = el("div", "st-grades");
    d.grades.forEach((x, i) => grades.append(carteGrade(x, i)));
    s1.append(grades);
    parts.push(s1);

    // 3. les bundles exclusifs
    const s2 = el("section", "st-bloc");
    s2.id = "st-bundles";
    s2.append(el("h2", null, "Les bundles · des cosmétiques exclusifs"), el("p", "st-aide", "Trois ou quatre pièces qui vont ensemble (chapeaux, capes, objets de dos), avec des Étoiles et des coffres en bonus. Ils ne s'obtiennent qu'ici : ni coffres, ni loterie, ni jetons. Ils sont à toi pour toujours."));
    const packs = el("div", "st-packs st-bundles");
    d.packs.forEach((p, i) => packs.append(carteBundle(p, i)));
    s2.append(packs);
    parts.push(s2);

    // 4. les Étoiles
    const s3 = el("section", "st-bloc");
    s3.id = "st-etoiles";
    const prixE = d.prixEtoiles;
    s3.append(el("h2", null, "Les Étoiles"), el("p", "st-aide", `Une monnaie à part, rien que pour les cosmétiques et les styles : ${prixE.commun} ★ un commun, ${prixE.rare} ★ un rare, ${prixE.epique} ★ un épique, ${prixE.legendaire} ★ un légendaire, ${prixE.mythique} ★ un mythique. Elle ne se change pas en jetons.`));
    const etoiles = el("div", "st-etoiles");
    d.etoiles.forEach((e, i) => {
      const vedette = i === 1;
      const c = el("article", "st-etoile-carte panneau" + (vedette ? " vedette" : ""));
      c.style.setProperty("--i", i);
      if (vedette) c.append(el("span", "st-ruban", "Le plus pris"));
      const pile = el("div", "st-etoile-pile", "★".repeat(i + 1));
      const grande = el("p", "st-etoiles-nombre", nombre(e.etoiles));
      const bonus = el("span", "st-bonus" + (e.bonus ? "" : " base"), e.bonus ? e.bonus + " offerts" : "Le prix de base");
      const rares = Math.floor(e.etoiles / prixE.rare);
      const b = el("button", vedette ? "bouton" : "bouton secondaire", e.prixTexte);
      b.type = "button";
      b.addEventListener("click", () => commander(e));
      c.append(pile, grande, el("small", "st-etoiles-unite", "Étoiles"), bonus, el("p", "st-etoile-valeur", `De quoi prendre ${rares} cosmétiques rares`), b);
      etoiles.append(c);
    });
    s3.append(etoiles);
    const apres = [s3];

    // 5. comparer
    const s4 = el("section", "st-bloc");
    s4.id = "st-compare";
    s4.append(el("h2", null, "Tout comparer"), comparatif(), el("p", "st-aide", `Sans grade, la taxe du market est de ${d.taxeBase} %. Avec un grade et le Club en même temps, tu gardes le meilleur des deux.`));
    apres.push(s4);

    // les questions
    const faq = el("section", "st-bloc st-faq panneau");
    faq.append(el("h2", null, "Questions"));
    for (const [q, r] of [
      ["Où va l'argent ?", "Dans le serveur : l'hébergement, le nom de domaine et les outils, entre 50 et 100 € par mois. Personne ne se paie."],
      ["Est-ce que ça donne un avantage en jeu ?", "On ne vend ni objets, ni jetons, ni pouvoirs. Les grades et le Club donnent du style, des coffres de cosmétiques et des remises (cosmétiques moins chers, taxe du market plus basse)."],
      ["Comment je paie ?", "Par carte bancaire ou PayPal, sur la page sécurisée de Stripe. Tu reçois ton achat dès que le paiement est validé."],
      ["Comment j'arrête le Club ?", "Bouton « Gérer mon abonnement » dans le Club, en haut de la Boutique : tu l'arrêtes en un clic. Tu restes membre jusqu'à la fin du mois payé, puis les pièces du Club se rangent. Tu gardes tes Étoiles et ce que tu as gagné dans les coffres."],
      ["Que se passe-t-il après un an de grade ?", "Ton grade s'arrête (badge, remises, coffres du mois, emplacements). Tu gardes pour toujours tes cosmétiques et tes Étoiles. Tu peux le prolonger quand tu veux."],
      ["Et si je change de grade ?", "Un grade plus haut remplace le tien et repart pour un an. Le même grade est prolongé d'un an."],
    ]) {
      const det = el("details");
      det.append(el("summary", null, q), el("p", null, r));
      faq.append(det);
    }
    apres.push(pourquoi, faq);
    zone().replaceChildren(...parts);
    if (suite()) suite().replaceChildren(...apres);
  }

  RENDUS.soutenir = async (params) => {
    // les paramètres de l'adresse (#boutique?vers=…&portail=1) ; rien : aucun paramètre
    if (!(params instanceof URLSearchParams)) params = new URLSearchParams();
    try {
      // au retour du portail Stripe : relire l’abonnement tout de suite (arrêté, repris…)
      donnees = await api("GET", "/api/soutien" + (params.get("portail") ? "?relire=1" : ""));
    } catch (e) {
      zone().replaceChildren(el("p", "chargement", e.message));
      return;
    }
    rendre();
    // venu de la Boutique : aller droit à la partie choisie (le Club, les grades, les bundles)
    const vers = params.get("vers") && document.getElementById(params.get("vers"));
    if (vers) requestAnimationFrame(() => vers.scrollIntoView({ behavior: "smooth", block: "start" }));
    // le retour de Stripe : le serveur relit le paiement avant de livrer, puis l'animation « c'est à toi »
    if (params.get("retour") && moi) {
      const attente = el("div", "st-verif");
      attente.append(el("span", "st-verif-anneau"), el("b", null, "Vérification de ton paiement…"), el("small", null, "Stripe confirme, ça ne prend que quelques secondes."));
      document.body.append(attente);
      try {
        let r = { livree: false };
        for (let i = 0; i < 6 && !r.livree; i++) {
          r = await api("POST", "/api/soutien/verifier", { commande: params.get("retour") });
          if (!r.livree) await new Promise((ok) => setTimeout(ok, 1500));
        }
        attente.remove();
        history.replaceState(null, "", "#boutique"); // un rechargement ne rejoue pas l'animation
        if (r.livree) {
          await chargerMoi();
          afficherMenuCompte();
          donnees = await api("GET", "/api/soutien");
          rendre();
          celebrerCommande(r.recap || { genre: "", nom: "", cosmetiques: [], recu: [] });
        } else zone().prepend(el("p", "st-actuel", "Ton paiement n'est pas encore confirmé : reviens sur la Boutique dans une minute, il arrivera tout seul."));
      } catch (e) {
        attente.remove();
        zone().prepend(el("p", "st-actuel", e.message));
      }
    } else if (params.get("annule")) {
      history.replaceState(null, "", "#boutique");
      zone().prepend(el("p", "st-actuel", "Paiement annulé : rien n'a été débité."));
    }
  };
})();
