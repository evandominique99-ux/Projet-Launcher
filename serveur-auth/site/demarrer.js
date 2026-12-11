// Site SparnaCraft : la page « Bien démarrer » du wiki (#wiki?p=demarrer). Les bases, en trois étapes
// et en quelques cartes : le compte, le launcher, le jeu, puis ce que fait le site (cosmétiques, jetons,
// coffres, communauté). Les blocs 3D viennent des articles (articles3d.js, window.blocArticle).
// Chargé après app.js et articles3d.js.
"use strict";
(() => {
  const bloc3d = (ligne) => (window.blocArticle ? window.blocArticle(ligne) : null);
  const html = (balise, cls, contenu) => {
    const e = el(balise, cls);
    e.innerHTML = contenu; // textes écrits ici même
    return e;
  };
  const bouton = (lien, texte, secondaire = false) => {
    const a = el("a", secondaire ? "bouton secondaire petit" : "bouton petit", texte);
    a.href = lien;
    return a;
  };

  const ETAPES = [
    {
      titre: "Crée ton compte",
      texte: "Un pseudo et un mot de passe, <b>ici sur le site</b> ou dans le launcher : c'est le même compte partout. Ton pseudo est protégé, personne d'autre ne peut le prendre. <b>Pas besoin de compte Microsoft</b>, ni d'acheter Minecraft.",
      actions: [["#inscription", "Créer mon compte"], ["#connexion", "J'en ai déjà un", true]],
    },
    {
      titre: "Installe le launcher",
      texte: "Il installe tout seul Minecraft, Java et tous les mods du serveur. Rien à faire à la main. Sur un petit PC, active le <b>mode performance</b> (l'éclair en haut) pour gagner des images par seconde.",
      actions: [["#telecharger", "Télécharger le launcher"], ["#wiki?p=launcher", "Le guide du launcher", true]],
    },
    {
      titre: "Lance une partie",
      texte: "Connecte-toi dans le launcher, puis clique sur <b>JOUER</b> : le jeu se lance avec tous les mods, prêt pour le serveur SparnaCraft. Tu peux aussi jouer en solo, ou essayer <b>Horizon</b>, une version de Minecraft très rapide.",
      actions: [["#wiki?p=create", "Débuter avec Create", true]],
    },
  ];

  const SITE = [
    ["#cosmetiques", "M8.5 4 4 7l2 3.2 2-1V20h8V9.2l2 1L20 7l-4.5-3c-.6 1.6-1.9 2.5-3.5 2.5S9.1 5.6 8.5 4z", "Cosmétiques", "Le vestiaire en 3D : capes, chapeaux, masques et objets de dos. Un clic pour les porter, des styles de couleur, et les masques se règlent sur tes yeux."],
    ["#boutique", "M4 11h16v9H4z M3 7.5h18V11H3z M12 7.5V20 M12 7.5C10.5 4.5 7.5 4 7.5 6s3 1.5 4.5 1.5 M12 7.5c1.5-3 4.5-3.5 4.5-1.5s-3 1.5-4.5 1.5", "Boutique", "Un <b>tour de loterie gratuit chaque jour</b> : coffres, cosmétiques, tours en plus… Les coffres s'ouvrent avec le temps."],
    ["#voter", "M5 12h14v8H5z M8 12V4h8v8 M10 8.2l1.6 1.6L14.4 7", "Voter", "Vote pour le serveur : chaque vote rapporte des <b>jetons</b> et fait monter tes paliers de récompenses."],
    ["#succes", "M7 4h10v4a5 5 0 0 1-10 0z M7 6H4a3 3 0 0 0 3 4 M17 6h3a3 3 0 0 1-3 4 M12 13v4 M8 20h8", "Succès", "Des dizaines d'objectifs qui donnent jetons et coffres, un titre à afficher sous ton pseudo, et des secrets cachés sur le site."],
    ["#top", "M4 17 3 8l5 4 4-7 4 7 5-4-1 9z M4 20h16", "Top et saisons", "Les classements, et chaque mois une saison : le top 3 gagne des récompenses exclusives."],
    ["#joueurs", "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5 M16 4.5a3.3 3.3 0 0 1 0 6.4 M18 14.8c2 .8 3.2 2.5 3.6 5.2", "Joueurs et trocs", "Les profils, les amis, et les échanges de cosmétiques entre joueurs."],
  ];

  function rendre(conteneur) {
    const page = el("div", "demarrer");

    // l'accueil : ce qu'est SparnaCraft, en une phrase, et ses machines en 3D
    const tete = el("section", "dem-tete");
    const texte = el("div", "dem-tete-texte");
    texte.append(
      el("p", "sur-titre", "BIEN DÉMARRER"),
      el("h2", null, "Bienvenue sur SparnaCraft"),
      html("p", "dem-intro", "Un serveur Minecraft survie moddé : des machines avec <b>Create</b>, des dirigeables avec <b>Aeronautics</b>, du commerce et des <b>factions</b>. Trois étapes et tu es en jeu.")
    );
    tete.append(texte);
    const machines = bloc3d("[3d-rangee: engrenage, roue-hydraulique, presse | Quelques machines de Create : fais-les tourner]");
    if (machines) tete.append(machines);
    page.append(tete);

    // les trois étapes
    const etapes = el("ol", "dem-etapes");
    ETAPES.forEach((e, i) => {
      const li = el("li", "dem-etape panneau");
      li.style.setProperty("--i", i);
      li.append(el("span", "dem-numero", String(i + 1)), el("h3", null, e.titre), html("p", null, e.texte));
      const actions = el("div", "dem-actions");
      for (const [lien, t, sec] of e.actions) actions.append(bouton(lien, t, sec));
      li.append(actions);
      etapes.append(li);
    });
    page.append(etapes);

    // les cosmétiques : ils se voient en jeu sans aucun mod
    const cos = el("section", "dem-section panneau");
    const cosTexte = el("div", "dem-section-texte");
    cosTexte.append(
      el("h3", null, "Tes cosmétiques, visibles partout"),
      html("p", null, "Choisis-les sur le site : ils te suivent sur le serveur, en solo et dans le launcher. <b>Ça marche sans aucun mod</b> : ta cape, ton chapeau et ton masque sont posés sur ton skin, donc tout le monde les voit. Avec le client SparnaCraft ou Horizon, ils passent en <b>vraie 3D</b>."),
      html("p", "dem-astuce", "💡 8 cosmétiques t'attendent dès ton inscription : 2 capes, 2 chapeaux, 2 masques et 2 sacs à dos. Les autres se gagnent ou s'achètent, et les plus rares demandent des mois."),
      bouton("#cosmetiques", "Ouvrir le vestiaire")
    );
    cos.append(cosTexte);
    const vitrine = bloc3d("[cosmetiques: couronne-globe, lunettes-aeronaute, dirigeable-poche | Quelques pièces en 3D]");
    if (vitrine) cos.append(vitrine);
    page.append(cos);

    // les jetons et les coffres
    const jet = el("section", "dem-section panneau inverse");
    const jetTexte = el("div", "dem-section-texte");
    jetTexte.append(
      el("h3", null, "Jetons et coffres"),
      html("p", null, "Les <b>jetons</b> sont la monnaie du site. Tu en gagnes en votant, en jouant (succès, saisons), à la loterie et en ouvrant des coffres, et tu les dépenses dans la boutique."),
      html("p", null, "Les <b>coffres</b> vont du commun au mythique. Plus ils sont rares, plus ils mettent de temps à s'ouvrir, et plus ce qu'ils contiennent est beau."),
      bouton("#economie", "Le cours du jeton", true)
    );
    jet.append(jetTexte);
    const coffres = bloc3d("[coffres]");
    if (coffres) jet.append(coffres);
    page.append(jet);

    // le reste du site, en cartes de même taille
    const site = el("section", "dem-site");
    site.append(el("h3", null, "Tout ce que tu trouves sur le site"));
    const grille = el("div", "dem-cartes");
    SITE.forEach(([lien, icone, titre, t], i) => {
      const a = el("a", "dem-carte panneau");
      a.href = lien;
      a.style.setProperty("--i", i);
      // l'icône : un dessin au trait, comme celles du menu Communauté
      const ico = el("span", "dem-icone");
      ico.setAttribute("aria-hidden", "true");
      ico.innerHTML = `<svg viewBox="0 0 24 24"><path d="${icone}"/></svg>`;
      a.append(ico, el("b", null, titre), html("p", null, t));
      grille.append(a);
    });
    site.append(grille);
    page.append(site);

    // de l'aide
    const aide = el("section", "dem-aide panneau");
    aide.append(
      html("p", null, "<b>Une question ?</b> Regarde les questions fréquentes, ou demande directement à l'équipe sur Discord."),
      (() => { const d = el("div", "dem-actions"); d.append(bouton("#wiki?p=faq", "Questions fréquentes", true), bouton("#reglement", "Le règlement", true)); return d; })()
    );
    page.append(aide);
    conteneur.replaceChildren(page);
  }
  window.rendreDemarrer = rendre;
})();
