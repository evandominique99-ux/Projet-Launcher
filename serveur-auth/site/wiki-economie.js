// Site SparnaCraft : la page « Économie » du wiki (#wiki?p=economie). L'essentiel pour un nouveau
// joueur, sans tout détailler : les jetons (gagner, dépenser), les cosmétiques (offerts, raretés,
// prix qui bougent), les coffres et la loterie, le market. Les blocs 3D viennent des articles
// (articles3d.js) ; les styles sont ceux de Bien démarrer (demarrer.js, style.css).
"use strict";
(() => {
  const bloc3d = (ligne) => (window.blocArticle ? window.blocArticle(ligne) : null);
  const html = (balise, cls, contenu) => {
    const e = el(balise, cls);
    e.innerHTML = contenu; // textes écrits ici même
    return e;
  };
  const bouton = (lien, texte, secondaire = false) => Object.assign(el("a", secondaire ? "bouton secondaire petit" : "bouton petit", texte), { href: lien });
  const icone = (chemin) => {
    const s = el("span", "dem-icone");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = `<svg viewBox="0 0 24 24"><path d="${chemin}"/></svg>`;
    return s;
  };
  /** Une section : son texte à gauche, son visuel 3D à droite (ou l'inverse). */
  function section(titre, paragraphes, actions, visuel, inverse = false) {
    const s = el("section", "dem-section panneau" + (inverse ? " inverse" : ""));
    const t = el("div", "dem-section-texte");
    t.append(el("h3", null, titre), ...paragraphes.map((p) => html("p", null, p)));
    if (actions.length) {
      const a = el("div", "dem-actions");
      a.append(...actions);
      t.append(a);
    }
    s.append(t);
    if (visuel) s.append(visuel);
    return s;
  }

  /** Trois vrais cosmétiques du vestiaire, avec leur prix du moment et sa tendance depuis hier
   *  (de préférence un qui monte, un qui baisse, un rare). */
  function prixDuJour() {
    const rangee = el("div", "art3d-rangee cosmetiques eco-prix-jour");
    const f = el("figure", "art3d rangee");
    f.append(rangee, el("figcaption", null, "Les prix du jour, en direct du vestiaire"));
    (async () => {
      let d;
      try { d = await chargerCosmetiques(); } catch { return; }
      const achetables = d.cosmetiques.filter((c) => c.acces === "points" && c.prix && !c.surMesure);
      const choix = [
        achetables.filter((c) => c.tendance > 0).sort((a, b) => b.tendance - a.tendance)[0],
        achetables.filter((c) => c.tendance < 0).sort((a, b) => a.tendance - b.tendance)[0],
        achetables.filter((c) => c.rarete === "legendaire" || c.rarete === "mythique").sort((a, b) => b.prix - a.prix)[0],
      ].filter((c, i, l) => c && l.indexOf(c) === i);
      for (const [i, c] of [...choix, ...achetables].filter((c, i, l) => l.indexOf(c) === i).slice(0, 3).entries()) {
        const carte = el("a", "art3d-objet cosmetique rarete-" + c.rarete);
        carte.href = "#cosmetiques";
        carte.style.setProperty("--i", i);
        const t = el("canvas");
        t.width = 120;
        t.height = 135;
        const prix = el("span", "eco-prix-carte");
        prix.append(document.createTextNode(`${nombre(c.prix)} `), jetonSvg("petit"));
        const tend = c.tendance
          ? el("span", "eco-var " + (c.tendance > 0 ? "hausse" : "baisse"), `${c.tendance > 0 ? "▲ +" : "▼ "}${String(c.tendance).replace(".", ",")} %`)
          : el("span", "eco-var neutre", "■ stable");
        carte.append(el("span", "art3d-halo"), t, el("b", null, c.nom), prix, tend);
        rangee.append(carte);
        try { dessinerVignette(t, c); } catch (e) { console.warn(e); }
      }
    })();
    return f;
  }

  const GAGNER = [
    ["M5 12h14v8H5z M8 12V4h8v8 M10 8.2l1.6 1.6L14.4 7", "Voter", "Chaque vote pour le serveur rapporte des jetons."],
    ["M4 11h16v9H4z M3 7.5h18V11H3z M12 7.5V20", "Loterie et coffres", "Un tour gratuit par jour, et un bonus de jetons à chaque coffre ouvert."],
    ["M7 4h10v4a5 5 0 0 1-10 0z M12 13v4 M8 20h8", "Succès et saisons", "Les objectifs et le podium du mois en donnent beaucoup."],
    ["M4 9l1.5-5h13L20 9 M4 9h16v2a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0A2.7 2.7 0 0 1 4 11z M5 12.5V20h14v-7.5", "Le market", "Vends tes objets du jeu aux autres joueurs."],
  ];

  function rendre(conteneur) {
    const page = el("div", "demarrer");

    // l'en-tête : en une phrase
    const tete = el("section", "dem-tete");
    const texte = el("div", "dem-tete-texte");
    texte.append(
      el("p", "sur-titre", "ÉCONOMIE"),
      el("h2", null, "Comment marche l'économie"),
      html("p", "dem-intro", "Sur SparnaCraft, tout tourne autour d'une monnaie : le <b>jeton</b>. Tu en gagnes en jouant, tu les dépenses en cosmétiques ou sur le market. Ce sont les joueurs qui font les prix.")
    );
    tete.append(texte);
    const coffres = bloc3d("[3d-rangee: coffre-rare, coffre-legendaire, coffre-mythique | Les coffres : passe la souris dessus pour les entrouvrir]");
    if (coffres) tete.append(coffres);
    page.append(tete);

    // 1. gagner des jetons : quatre cartes
    const gagner = el("section", "dem-site");
    gagner.append(el("h3", null, "Gagner des jetons"));
    const cartes = el("div", "dem-cartes dem-cartes-4");
    GAGNER.forEach(([chemin, titre, t], i) => {
      const c = el("div", "dem-carte panneau");
      c.style.setProperty("--i", i);
      c.append(icone(chemin), el("b", null, titre), el("p", null, t));
      cartes.append(c);
    });
    gagner.append(cartes);
    page.append(gagner);

    // 2. les cosmétiques
    const raretes = el("div", "eco-raretes");
    for (const [r, nom, prix] of [["commun", "Commun", "~40"], ["rare", "Rare", "~100"], ["epique", "Épique", "~250"], ["legendaire", "Légendaire", "~600"], ["mythique", "Mythique", "~1 500"]]) {
      const p = el("span", `puce-rarete rarete-${r}`, `${nom} · ${prix}`);
      raretes.append(p);
    }
    const cos = section(
      "Les cosmétiques",
      [
        "Tu reçois <b>8 cosmétiques offerts</b> à l'inscription. Les autres se gagnent dans les coffres ou s'achètent en jetons.",
        "Plus une pièce est détaillée, plus elle est rare et chère. Les plus belles demandent <b>plusieurs mois</b> : c'est ce qui les rend précieuses.",
      ],
      [bouton("#cosmetiques", "Ouvrir le vestiaire")],
      bloc3d("[cosmetiques: neon, audio, sac-livreur | Trois des pièces offertes]")
    );
    cos.querySelector(".dem-section-texte").insertBefore(raretes, cos.querySelector(".dem-actions"));
    page.append(cos);

    // 3. des prix qui bougent
    page.append(section(
      "Des prix qui bougent",
      [
        "Le prix d'un cosmétique suit la demande : <b>plus il se vend, plus il monte</b>. Une pièce que personne n'achète finit soldée, et tous les prix varient un peu chaque jour.",
        "Dans le vestiaire, la petite flèche <b>▲</b> ou <b>▼</b> te dit s'il a monté ou baissé depuis hier. Guette le bon moment !",
      ],
      [bouton("#cosmetiques", "Voir les prix du jour"), bouton("#economie", "Le cours du jeton", true)],
      prixDuJour(),
      true
    ));

    // 4. le market
    page.append(section(
      "Le market",
      [
        "Achète et vends tes <b>objets du jeu</b> (diamants, lingots, pièces de Create…) aux autres joueurs, contre des jetons. Tu fixes ton prix, l'acheteur prend ce qu'il veut.",
        "Chaque objet a sa <b>courbe de prix</b> : tu vois tout de suite s'il vaut cher en ce moment. Une petite taxe de 5 % sur chaque vente sort de l'économie, pour que le jeton garde sa valeur.",
        "Tes objets passent par ton <b>dépôt</b>. Bientôt, le mod SparnaCraft d'Horizon les y enverra directement depuis le jeu.",
      ],
      [bouton("#market", "Ouvrir le market"), bouton("#market?v=moi", "Mon market", true)],
      bloc3d("[3d-rangee: v:diamant, lingot-laiton, mecanisme-precision | Quelques objets qui s'échangent]")
    ));

    // l'essentiel, en trois phrases
    const resume = el("section", "dem-aide panneau");
    resume.append(
      html("p", null, "<b>En bref</b> : gagne des jetons en jouant et en votant, ouvre ton coffre du jour, et achète au bon moment. Sur le market, ce sont les joueurs qui font les prix."),
      (() => { const d = el("div", "dem-actions"); d.append(bouton("#boutique", "Boutique et loterie", true), bouton("#voter", "Voter", true)); return d; })()
    );
    page.append(resume);
    conteneur.replaceChildren(page);
  }
  window.rendreEconomieWiki = rendre;
})();
