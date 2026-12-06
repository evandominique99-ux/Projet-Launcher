/* Site SparnaCraft : le guide complet du launcher, dans le wiki (#wiki?p=launcher).
   Le guide (guide-launcher.js) fait la visite ; ce tuto explique tout, écran par écran et option par
   option, avec les vraies captures du launcher (images/launcher/tuto/, faites avec MISTY_CAPTURE)
   et des maquettes 3D du launcher en CSS : une grande maquette « éclatée » dont on écarte les
   couches, et une petite maquette par chapitre où la zone dont on parle sort de la fenêtre. */
"use strict";
(() => {
  const reduit = () => (typeof calme === "function" ? calme() : false);
  const IMG = (n) => `/images/launcher/tuto-${n}.jpg`;

  // ───────────────────────── Les chapitres ─────────────────────────
  // zone : la partie de la maquette 3D qui ressort (onglets, jouer, version, perf, options, gauche, droite, console)
  // options : [nom, ce que ça fait, conseil facultatif]
  const CHAPITRES = [
    {
      id: "premier", icone: "🚀", titre: "Le premier lancement", zone: "entree",
      intro: "À la première ouverture, le launcher te demande comment tu veux jouer. Ce choix se change à tout moment (Options → Comptes → Changer de mode).",
      captures: [["entree", "Le choix du mode : Serveur ou Solo"], ["entree-formulaire", "Le compte serveur : pseudo et mot de passe, ou Google, Discord, Microsoft"], ["entree-attente", "La connexion avec Google : le launcher attend ton navigateur"]],
      options: [
        ["Mode Serveur", "Pour rejoindre SparnaCraft. Il te faut un compte serveur : un pseudo protégé (personne d'autre ne peut le prendre) et un mot de passe.", "Crée-le ici ou sur le site : c'est le même compte."],
        ["Mode Solo", "Pour jouer hors ligne, sur tes mondes ou chez des amis, avec un simple pseudo."],
        ["Google, Discord, Microsoft", "Un clic pour te connecter : ton navigateur s'ouvre, tu acceptes, et le launcher reprend la main tout seul."],
        ["Compte Microsoft", "Si tu possèdes Minecraft, ajoute ton compte Microsoft pour jouer en ligne partout (Options → Comptes)."],
      ],
    },
    {
      id: "jouer", icone: "▶️", titre: "L'accueil et le bouton JOUER", zone: "jouer",
      intro: "L'écran principal tient en un bouton. Tout ce qui est autour sert à choisir ce que tu lances.",
      captures: [["accueil", "L'accueil : le bouton JOUER, la version choisie, les nouveautés du serveur"]],
      options: [
        ["JOUER", "Installe ce qui manque (Minecraft, Java, les mods du serveur), puis lance la partie. La barre de progression dit ce qui se télécharge."],
        ["La version (à gauche de JOUER)", "Choisit ce qui se lance : la version SparnaCraft du serveur, une version de Minecraft, un de tes profils ou Horizon."],
        ["La tuile Logs", "En haut de la fenêtre : ouvre la console du jeu à tout moment (masquable dans Options → Comportement)."],
        ["⚡ Mode performance", "En haut de la fenêtre : allume le mode performance (voir son chapitre)."],
        ["La roue crantée", "En bas à gauche : toutes les options du launcher."],["Ton compte", "En bas à droite : le compte qui joue (serveur, Microsoft ou pseudo solo) ; les flèches en changent."],["Les profils", "La colonne de gauche : tes profils en un clic, et + pour en créer un."],
      ],
    },
    {
      id: "versions", icone: "🎮", titre: "Choisir sa version, son chargeur et Horizon", zone: "version",
      intro: "Un clic sur la version, à gauche de JOUER, ouvre la fenêtre de choix : versions, snapshots, bêtas et alphas, l'onglet Profils, et Horizon.",
      captures: [["versions", "Toutes les versions de Minecraft"], ["versions-fabric", "Le filtre Fabric : seules les versions compatibles restent"], ["profils-choix", "L'onglet Profils de la même fenêtre"], ["horizon", "Horizon : Minecraft réécrit, ses builds et leur état"]],
      options: [
        ["Vanilla, Fabric, Forge, NeoForge, Quilt", "Le chargeur de mods. Le filtre ne garde que les versions qui l'acceptent."],
        ["Releases et snapshots", "Les versions affichées (Options → Ressources → Versions affichées) : seulement les sorties officielles, ou aussi les versions de test."],
        ["SparnaCraft Client", "Le mod du launcher pour Fabric : le menu principal SparnaCraft, un HUD à disposer (Maj droite), le nuage devant les joueurs SparnaCraft et les cosmétiques en jeu."],
        ["Horizon", "Minecraft 26.3 réécrit en Rust, open source et très rapide. Le launcher télécharge ses builds (stables ou nightly), les prépare une fois, puis les lance avec ton compte. Tu peux en garder plusieurs."],
      ],
    },
    {
      id: "profils", icone: "📦", titre: "Profils, mods et modpacks", zone: "gauche",
      intro: "Un profil, c'est un Minecraft à part : sa version, son chargeur, ses mods, ses mondes et ses réglages. Parfait pour séparer ta survie moddée d'une partie vanilla.",
      captures: [["profils", "La page Profils, mods et modpacks"]],
      options: [
        ["Nouveau profil", "Choisis un nom, une icône, la version et le chargeur. Le profil a son propre dossier de jeu (mondes, options, mods)."],
        ["Contenu", "Tout ce qui est installé dans le profil : mods, packs de ressources, shaders, datapacks. Filtre la liste, active ou désactive un mod d'un clic, supprime-le."],
        ["Découvrir", "Cherche sur Modrinth ou CurseForge : le launcher ne montre que ce qui est compatible avec la version du profil, et installe les dépendances avec. Un datapack s'installe dans le monde que tu choisis."],
        ["Mettre à jour", "Mets à jour un mod, ou tous d'un coup (« Tout mettre à jour »)."],
        ["Modpacks", "Installe un modpack entier. « Mettre à jour le modpack » remplace ses mods et sa configuration par la nouvelle version, en gardant tes mondes, tes options et les mods que tu as ajoutés toi-même."],
        ["Exporter le modpack", "Ton profil devient un modpack à partager : il s'importe dans SparnaCraft, la Modrinth App ou Prism.", "Lance le profil une fois avant de l'exporter."],
        ["Renommer, icône, dossier", "Change le nom et l'icône du profil, ou ouvre son dossier (mondes, captures, configs)."],
        ["SparnaCraft Client", "La case du mod SparnaCraft, profil par profil (Fabric)."],
      ],
    },
    {
      id: "skin", icone: "✨", titre: "Skin et cosmétiques", zone: "droite",
      intro: "L'onglet Skin est un studio 3D : ton personnage, en direct, que tu tournes à la souris. Tout ce que tu choisis ici se voit en jeu.",
      captures: [["skin", "Le studio : le personnage en 3D et les emplacements"], ["skin-chapeaux", "La liste des chapeaux : styles, menu de tri, raretés"], ["armure", "Les cosmétiques par-dessus l'armure"], ["skin-survol", "Survole le personnage : la partie s'illumine, un clic ouvre sa liste"], ["tags", "Le style du pseudo au-dessus de la tête"], ["skin-vol", "Les animations : repos, marche, course, vol, accroupi"]],
      options: [
        ["Changer de skin", "Importe un fichier PNG (classique ou fin), ou reprends un skin de « Mes skins »."],
        ["Les emplacements", "Cape, objet de dos, tag, chapeau, masque : un clic (ou un clic sur la partie du personnage) ouvre la liste."],
        ["Les styles", "Les pastilles de couleur au-dessus de la liste : Original, Ombre, Givre, Or pur, Néon… Un style verrouillé montre son prix ou « Vote »."],
        ["Un clic pour porter, un clic pour enlever", "Clique sur un cosmétique que tu as : tu le portes tout de suite. Clique à nouveau dessus : il est enlevé. Un cosmétique que tu n'as pas s'essaie seulement sur ton personnage."],
        ["Le menu de tri", "Le bouton Genre ouvre la grille des genres, avec leurs icônes (Mangas & animés, Séries, Films, Super-héros, Jeux vidéo…). À côté : les pastilles des raretés et l'ordre (les miens d'abord, rareté, les plus rares, nom)."],
        ["Sur l'armure", "L'interrupteur en bas du studio. Allumé, tes chapeaux, masques et objets de dos grandissent de 15 % et passent au-dessus du casque et du plastron, en jeu avec Horizon. Le bouton ? l'explique, et le site le montre en 3D."],
        ["Animations", "Repos, marche, course, vol, accroupi : pour voir ta cape et tes cosmétiques en mouvement avant de jouer."],
      ],
    },
    {
      id: "amis", icone: "👥", titre: "Les amis", zone: "droite",
      intro: "Tes amis SparnaCraft, en direct : qui est en ligne, dans quel jeu, sur quel serveur.",
      captures: [["amis", "La liste d'amis"], ["demandes", "Les demandes d'amis"]],
      options: [
        ["Ajouter un ami", "Tape son pseudo : il reçoit une demande, dans le launcher et sur le site. Les amis sont liés à ton compte serveur."],
        ["En ligne, Tous, Demandes", "Trois onglets : qui est connecté maintenant, tous tes amis, et les demandes reçues (Accepter, Refuser) ou envoyées."],
        ["Statut", "En ligne, en jeu ou hors ligne, mis à jour en direct (bouton Actualiser)."],
        ["Rejoindre", "Quand un ami joue sur un serveur, rejoins sa partie en un clic."],
        ["Retirer", "Retire quelqu'un de tes amis : vous ne voyez plus quand l'autre joue."],
      ],
    },
    {
      id: "packs", icone: "🎨", titre: "Packs de textures et éditeur", zone: "gauche",
      intro: "Crée tes propres packs de textures sans quitter le launcher, ou importe ceux des autres.",
      captures: [["packs", "La page des packs de textures"]],
      options: [
        ["Nouveau pack", "Un nom, une description et une version de Minecraft : ses textures d'origine sont téléchargées une seule fois (packs possibles depuis la 1.6.1)."],
        ["Importer un .zip", "Reprends un pack que tu as déjà, pour le modifier ici."],
        ["Parcourir", "Choisis un pack sur Modrinth ou CurseForge : il est importé pour que tu le modifies."],
        ["L'éditeur", "Crayon (B), gomme (E), pot de peinture (G), pipette (I ou clic droit), couleurs récentes et couleurs de la texture, grille, zoom (Ctrl + molette), annuler (Ctrl+Z) et rétablir (Ctrl+Y). « Mes textures » montre celles que tu as modifiées."],
        ["Éditeur externe", "Ouvre la texture dans Paint.NET ou un autre logiciel : elle se recharge toute seule quand tu reviens."],
        ["Réinitialiser", "Remet la texture d'origine."],
        ["Exporter", "Ton pack en .zip, à mettre dans le dossier resourcepacks d'un profil.", "Fonction expérimentale : enregistre souvent."],
      ],
    },
    {
      id: "notes", icone: "📰", titre: "Les notes de version", zone: "onglets",
      intro: "Tout ce qui a changé dans le launcher, version par version, en clair.",
      captures: [["notes", "Les notes de version"]],
      options: [["Mises à jour", "Le launcher se met à jour tout seul (ou te le propose, selon tes options) ; les notes te disent ce qui est nouveau."]],
    },
    {
      id: "console", icone: "🖥️", titre: "La console du jeu", zone: "console",
      intro: "Les journaux du jeu en direct, pour comprendre un plantage ou suivre un modpack qui charge.",
      captures: [["console", "La console, partie par partie"], ["console-erreurs", "Seulement les erreurs"], ["console-plante", "Une partie qui a planté : elle le dit, avec sa cause"]],
      options: [
        ["Plusieurs parties côte à côte", "Chaque jeu lancé a son journal, même après sa fermeture : en cours, fermé (et combien de temps tu as joué) ou planté (avec son code)."],
        ["Filtres et recherche", "Tout, avertissements ou erreurs seulement, et « Rechercher dans les logs… ». « Suivre » garde la fin du journal à l'écran."],
        ["Copier", "Copie le journal, ou seulement la sélection."],
        ["Envoyer les logs", "Envoie le journal à l'équipe : tu reçois un code de rapport (copié tout seul) à donner sur Discord pour avoir de l'aide."],
        ["Arrêter le jeu", "Ferme une partie bloquée."],
        ["Dossier des logs", "Les fichiers du journal et les rapports de plantage."],
        ["Ouvrir au lancement", "Options → Comportement : la console s'ouvre toute seule à chaque partie."],
      ],
    },
    {
      id: "perf", icone: "⚡", titre: "Le mode performance", zone: "perf",
      intro: "Le bouton éclair, en haut de la fenêtre. Allumé, il prépare ton PC avant chaque partie, selon ce que tu coches. Fait pour les PC de bureau comme pour les machines de jeu.",
      fenetre: ["perf-menu", "Le menu du mode performance, ouvert par le bouton éclair"],
      options: [
        ["Fermer les applications en arrière-plan", "Ferme les programmes ouverts comme avec leur croix (ils demandent si un travail n'est pas enregistré). Windows, Defender, le Bluetooth, le son et les pilotes ne sont jamais touchés. Ajoute tes exceptions (Discord, musique…)."],
        ["Graphismes au plus bas", "Distance de rendu à 5 chunks, tous les réglages en rapide, pas de nuages, d'ombres ni de flou des menus. Avec Horizon : préréglage Full Performance, mise à l'échelle Ultra Performance, plus de brouillard, de météo, de LOD ni d'anticrénelage. Les LOD de Distant Horizons et de Voxy et le brouillard de Sodium Extra sont coupés s'ils sont installés.", "Marche avec tous les chargeurs : Vanilla, Fabric, Forge, NeoForge, Horizon."],
        ["Débrider le processeur", "Plan d'alimentation « Performances élevées » pendant la partie (ton plan revient après) et le jeu en priorité haute. Pas d'overclocking : il se fait dans le BIOS."],
        ["Fermer les bureaux virtuels", "Les bureaux de Windows en trop sont fermés ; leurs fenêtres passent sur le bureau restant."],
        ["Plein écran", "Le jeu démarre en plein écran : Windows lui laisse toute la carte graphique."],
        ["Désactiver la V-Sync", "Les images ne sont plus bloquées à la fréquence de l'écran."],
        ["Fermer le launcher", "Le launcher disparaît pendant la partie et se ferme avec le jeu."],
        ["Réglages posés pour tout le monde", "Une fois par dossier de jeu, même sans le mode : déplacements en ZQSD, sprint sur A, jeter sur W, luminosité au maximum pour voir dans les grottes, et des réglages qui coûtent des FPS sans différence visible. Tu peux tout changer ensuite dans le jeu."],
      ],
    },
    {
      id: "options", icone: "⚙️", titre: "Toutes les options", zone: "options",
      intro: "La roue crantée, en bas à gauche, ouvre les options, rangées en onglets (Apparence, Comptes, Mémoire, Comportement, Ressources, Dépannage), avec une barre de recherche (« Rechercher un réglage… »).",
      sections: [
        ["options-0", "Apparence", [["Thème de couleur", "Brume (le jour), Nuit (étoilé) ou comme Windows."], ["Thèmes de saison", "Halloween (28 oct. – 3 nov.) et Noël (22 – 28 déc.) s'activent tout seuls."], ["Effets de flou", "Le flou derrière les fenêtres ; désactive-le si le launcher rame."], ["Flou du fond", "Net, flou ou éteint : le paysage derrière le launcher."], ["Onglets", "Masque les onglets que tu n'utilises jamais (Skin, Notes, Packs…) et la tuile Logs."]]],
        ["options-1", "Langue", [["Langue", "Français, anglais, espagnol, italien, portugais ou russe, appliquée tout de suite."]]],
        ["options-2", "Comptes", [["Compte serveur", "Ton pseudo et ton mot de passe SparnaCraft."], ["Comptes Microsoft", "Pour jouer en ligne partout avec ton Minecraft."], ["Pseudos solo", "Les pseudos du mode hors ligne : ajoute-en, supprime-les."], ["Mode de jeu", "Revient à l'écran du premier lancement pour passer de Serveur à Solo."]]],
        ["options-4", "Mémoire", [["Mémoire allouée", "La RAM donnée à Minecraft. 4 à 6 Go suffisent pour le jeu de base, 8 Go ou plus pour les gros modpacks.", "Jamais plus de la moitié de la RAM de ton PC."]]],
        ["options-5", "Comportement", [["Raccourci", "Un raccourci SparnaCraft sur ton bureau, mis à jour tout seul."], ["Rich Presence Discord", "Affiche SparnaCraft comme activité sur Discord."], ["Console au lancement", "Ouvre les journaux du jeu à chaque partie."], ["Mêmes serveurs et barres d'objets partout", "Ta liste de serveurs et tes barres d'objets te suivent dans chaque version et chaque profil."], ["SparnaCraft Client par défaut", "Coche le mod SparnaCraft dans les nouveaux profils Fabric."]]],
        ["options-6", "Ressources", [["Stockage", "La place prise par versions, bibliothèques, Java, mods et mondes, et le bouton pour tout supprimer."], ["Dossier de SparnaCraft", "Là où sont rangés profils, fichiers du jeu et réglages."], ["Téléchargements simultanés", "Baisse-le si les téléchargements échouent sur ta connexion."], ["Versions affichées", "Releases seulement, ou aussi les snapshots."]]],
        ["options-7", "Dépannage", [["Cache du launcher", "Vide les icônes et résultats de recherche (retéléchargés au besoin)."], ["Journaux", "Les journaux du jeu et les rapports de plantage."], ["Infos de débogage", "Un fichier à joindre quand tu signales un bug."], ["Mises à jour", "Automatiques ou non, et les versions pré-release si tu veux les nouveautés en premier."], ["Données anonymes", "Aide à corriger les bugs, sans jamais ton compte, ton mot de passe ni ton e-mail."]]],
      ],
    },
  ];
  // ce qu'on apprend dans chaque chapitre, pour les cartes du sommaire
  const RESUMES = {
    premier: "Serveur ou solo, ton compte, Google, Discord, Microsoft",
    jouer: "Le bouton JOUER et tout ce qui l'entoure",
    versions: "Versions, chargeurs de mods, Horizon",
    profils: "Mods, modpacks, shaders, exporter",
    skin: "Ton skin, tes cosmétiques, le tri, l'armure",
    amis: "Ajouter, voir qui joue, rejoindre",
    packs: "Créer et modifier des textures",
    notes: "Ce qui change à chaque version",
    console: "Les journaux du jeu, les plantages",
    perf: "Gagner des images par seconde",
    options: "Apparence, comptes, mémoire, dépannage…",
  };
  const FAQ = [
    ["Le jeu ne se lance pas", "Ouvre la console (tuile Logs en haut de la fenêtre) : la dernière erreur dit souvent tout. Puis Options → Dépannage → Exporter les infos, et envoie le fichier sur Discord."],
    ["Le jeu rame", "Allume le mode performance ⚡ avec « Graphismes au plus bas », branche ton PC portable sur secteur, et ne donne pas plus de la moitié de ta RAM au jeu."],
    ["Je veux d'autres touches que ZQSD", "Le launcher pose ZQSD une seule fois par dossier de jeu. Change-les ensuite dans le jeu (Options → Contrôles) : il n'y touche plus."],
    ["Mes cosmétiques ne se voient pas en jeu", "Joue avec ton compte serveur (pas un pseudo solo) ; avec Horizon, ils sont en 3D, sans mod. Pour les voir par-dessus ton casque : Skin → « Par-dessus l'armure »."],
    ["Où sont mes mondes ?", "Dans le dossier de ton profil (bouton « Ouvrir le dossier »), ou %LOCALAPPDATA%\\Misty pour le jeu rapide."],
  ];

  // ───────────────────────── Maquettes 3D du launcher ─────────────────────────
  // Elles sont découpées dans la vraie capture de l'accueil (1180 × 720) : chaque morceau de la
  // fenêtre (barre du haut, colonne des profils, page, barre du bas) est un calque posé à sa place,
  // qu'on peut écarter (la grande maquette) ou faire ressortir (celle de chaque chapitre).
  const W = 1180, H = 720;
  const ZONES = {
    logo: [14, 14, 64, 64, 2, ""],
    onglets: [90, 14, 680, 64, 2, "Les onglets"],
    console: [782, 14, 94, 64, 2.6, "Logs (la console)"],
    perf: [888, 14, 64, 64, 3, "Mode performance"],
    fenetre: [964, 14, 202, 64, 2, ""],
    gauche: [14, 128, 64, 502, 2, "Tes profils"],
    page: [90, 90, 1076, 540, 1, "La page (Jouer, Skin, Profils…)"],
    options: [14, 642, 64, 64, 3, "Options"],
    version: [90, 642, 383, 64, 3, "La version"],
    jouer: [485, 642, 250, 64, 3.6, "JOUER"],
    compte: [747, 642, 419, 64, 3, "Ton compte"],
  };
  // la zone d'un chapitre → les morceaux qui ressortent
  const CIBLES = { entree: ["compte"], jouer: ["jouer"], version: ["version"], perf: ["perf"], options: ["options"], gauche: ["gauche"], droite: ["page"], console: ["console"], onglets: ["onglets"] };
  function morceau(nom) {
    const [x, y, w, h, z, etiquette] = ZONES[nom];
    const d = el("div", "vr-couche vr-" + nom);
    Object.assign(d.style, {
      left: `${(x / W) * 100}%`,
      top: `${(y / H) * 100}%`,
      width: `${(w / W) * 100}%`,
      height: `${(h / H) * 100}%`,
      backgroundImage: `url(${IMG("accueil")})`,
      backgroundSize: `${(W / w) * 100}% ${(H / h) * 100}%`,
      backgroundPosition: `${(x / (W - w)) * 100}% ${(y / (H - h)) * 100}%`,
    });
    d.style.setProperty("--z", z);
    if (etiquette) d.dataset.nom = etiquette;
    return d;
  }
  /** La fenêtre du launcher en 3D ; `zone` : ce qui ressort, `eclatee` : la grande maquette. */
  function maquette(zone, eclatee) {
    const scene = el("div", "tuto-scene" + (eclatee ? " eclatee" : ""));
    const fen = el("div", "vr-fenetre");
    const base = el("div", "vr-base");
    base.style.backgroundImage = `url(${IMG("accueil")})`;
    fen.append(base);
    if (eclatee) for (const nom of Object.keys(ZONES)) fen.append(morceau(nom));
    else if (CIBLES[zone]) {
      fen.append(el("div", "vr-voile"));
      for (const nom of CIBLES[zone]) fen.append(Object.assign(morceau(nom), { className: `vr-couche vr-${nom} ressort` }));
    }    scene.append(fen);
    // elle suit la souris ; glisser la fait tourner davantage
    let rx = eclatee ? 24 : 14, ry = eclatee ? -22 : -16;
    const appliquer = () => fen.style.setProperty("transform", `rotateX(${rx}deg) rotateY(${ry}deg)`);
    appliquer();
    if (!reduit()) {
      scene.addEventListener("pointermove", (e) => {
        if (scene.dataset.glisse) return;
        const b = scene.getBoundingClientRect();
        rx = (eclatee ? 24 : 14) - ((e.clientY - b.top) / b.height - 0.5) * 12;
        ry = (eclatee ? -22 : -16) + ((e.clientX - b.left) / b.width - 0.5) * 22;
        appliquer();
      });
      let depart = null;
      scene.addEventListener("pointerdown", (e) => {
        depart = [e.clientX, e.clientY, rx, ry];
        scene.dataset.glisse = "1";
        scene.setPointerCapture(e.pointerId);
      });
      scene.addEventListener("pointermove", (e) => {
        if (!depart) return;
        rx = Math.max(-10, Math.min(60, depart[2] - (e.clientY - depart[1]) * 0.3));
        ry = Math.max(-75, Math.min(75, depart[3] + (e.clientX - depart[0]) * 0.4));
        appliquer();
      });
      const fin = () => {
        depart = null;
        delete scene.dataset.glisse;
      };
      scene.addEventListener("pointerup", fin);
      scene.addEventListener("pointercancel", fin);
    }
    return scene;
  }

  /** Une capture dans un cadre de fenêtre ; un clic l'agrandit. Absente : rien. */
  function capture(nom, legende) {
    const f = el("figure", "tuto-capture");
    const cadre = el("div", "tuto-cadre");
    cadre.append(el("span", "points"));
    const i = el("img");
    i.src = IMG(nom);
    i.alt = legende;
    i.loading = "lazy";
    i.onerror = () => f.remove();
    cadre.append(i);
    f.append(cadre, el("figcaption", null, legende));
    f.addEventListener("click", () => agrandir(nom, legende));
    return f;
  }
  function agrandir(nom, legende) {
    const voile = el("div", "tuto-loupe");
    const i = el("img");
    i.src = IMG(nom);
    i.alt = legende;
    voile.append(i, el("p", null, legende + " · clique pour fermer"));
    voile.addEventListener("click", () => voile.remove());
    document.addEventListener("keydown", function esc(e) {
      if (e.key === "Escape") voile.remove(), document.removeEventListener("keydown", esc);
    });
    document.body.append(voile);
  }
  /** Une grille sans élément orphelin : 2 colonnes pour 2 ou 4 éléments, 3 sinon ; une dernière
   *  rangée incomplète est centrée. */
  function equilibrer(grille) {
    const n = grille.children.length;
    grille.classList.add("equilibree");
    grille.style.setProperty("--cols", n <= 1 ? 1 : n === 2 || n === 4 ? 2 : 3);
    return grille;
  }
  function listeOptions(options) {
    const dl = el("dl", "tuto-options");
    for (const [nom, texte, conseil] of options) {
      const d = el("div", "tuto-option");
      d.append(el("dt", null, nom), el("dd", null, texte));
      if (conseil) d.append(el("dd", "conseil", "💡 " + conseil));
      dl.append(d);
    }
    return dl;
  }

  // ───────────────────────── La page ─────────────────────────
  window.rendreTutoLauncher = (zone) => {
    const page = el("div", "tuto");
    // le haut : la grande maquette éclatée, et son curseur
    const heros = el("section", "tuto-heros");
    const texte = el("div", "tuto-heros-texte");
    texte.append(el("span", "tuto-sur", "Guide du launcher"), el("h2", null, "Le launcher SparnaCraft, de A à Z"), el("p", null, "Chaque écran, chaque bouton et chaque option expliqués, avec les vraies captures du launcher. La maquette à côté est le vrai launcher : écarte ses couches pour voir de quoi la fenêtre est faite, puis choisis un chapitre."));
    // le réglage « éclater » : une piste remplie, une icône de chaque côté (assemblée / éclatée),
    // deux boutons, et une démonstration au premier affichage pour montrer qu'on peut le faire
    const grande = maquette(null, true);
    const reglage = el("div", "tuto-eclater");
    const tete = el("div", "tuto-eclater-tete");
    tete.append(el("b", null, "Éclate la maquette"), el("span", "tuto-eclater-valeur"));
    const ligne = el("div", "tuto-eclater-ligne");
    const assembler = el("button", "tuto-eclater-bout", "");
    assembler.type = "button";
    assembler.title = "Assembler la fenêtre";
    assembler.setAttribute("aria-label", "Assembler la fenêtre");
    assembler.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="url(#g-brume)" stroke-width="1.7" stroke-linejoin="round"><path d="M4 8l8-4 8 4-8 4z"/><path d="M4 11l8 4 8-4"/><path d="M4 14l8 4 8-4"/></g></svg>';
    const eclater = el("button", "tuto-eclater-bout", "");
    eclater.type = "button";
    eclater.title = "Écarter toutes les couches";
    eclater.setAttribute("aria-label", "Écarter toutes les couches");
    eclater.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="url(#g-brume)" stroke-width="1.7" stroke-linejoin="round"><path d="M4 6l8-3.5L20 6l-8 3.5z"/><path d="M4 12l8 3.5 8-3.5" opacity=".75"/><path d="M4 18l8 3.5 8-3.5" opacity=".5"/><path d="M12 9.5v2M12 15.5v2" stroke-dasharray="1 1.5"/></g></svg>';
    const curseur = el("input");
    curseur.type = "range";
    curseur.min = "0";
    curseur.max = "100";
    curseur.value = "0";
    curseur.className = "tuto-eclater-piste";
    curseur.setAttribute("aria-label", "Écarter les couches de la maquette");
    ligne.append(assembler, curseur, eclater);
    const aideEclater = el("p", "tuto-eclater-aide", "Fais glisser : la fenêtre se sépare en couches (onglets, page, boutons…). Survole une couche pour voir son nom, tourne la fenêtre à la souris.");
    reglage.append(tete, ligne, aideEclater);
    texte.append(reglage);
    const ecarter = () => {
      const v = curseur.value / 100;
      grande.style.setProperty("--ecart", v);
      curseur.style.setProperty("--rempli", curseur.value + "%");
      tete.querySelector(".tuto-eclater-valeur").textContent = v < 0.05 ? "assemblée" : v > 0.95 ? "complètement éclatée" : `${Math.round(v * 100)} %`;
    };
    let animation = null;
    const aller = (cible) => {
      cancelAnimationFrame(animation);
      const depart = +curseur.value;
      const t0 = performance.now();
      const pas = (t) => {
        const k = Math.min(1, (t - t0) / 700);
        curseur.value = String(depart + (cible - depart) * (1 - (1 - k) ** 3));
        ecarter();
        if (k < 1) animation = requestAnimationFrame(pas);
      };
      animation = requestAnimationFrame(pas);
    };
    curseur.addEventListener("input", () => {
      cancelAnimationFrame(animation);
      reglage.classList.add("touche");
      ecarter();
    });
    assembler.addEventListener("click", () => aller(0));
    eclater.addEventListener("click", () => aller(100));
    ecarter();
    // la démonstration : une fois, quand la maquette arrive à l'écran
    new IntersectionObserver((es, o) => {
      if (!es[0].isIntersecting) return;
      o.disconnect();
      if (typeof calme === "function" && calme()) return void ((curseur.value = "55"), ecarter());
      setTimeout(() => aller(80), 500);
      setTimeout(() => !reglage.classList.contains("touche") && aller(50), 1500);
    }).observe(grande);
    heros.append(texte, grande);
    page.append(heros);

    // le sommaire : une carte par chapitre (icône, titre, ce qu'on y apprend)
    const nav = el("nav", "tuto-sommaire");
    nav.id = "tuto-sommaire";
    nav.append(el("h3", null, "Sommaire"));
    const cartes = el("div", "tuto-sommaire-cartes");
    CHAPITRES.forEach((c, i) => {
      const a = el("a", "tuto-carte");
      a.href = "#wiki?p=launcher&c=" + c.id;
      a.append(el("span", "num", String(i + 1)), el("b", null, c.icone + " " + c.titre), el("small", null, RESUMES[c.id] || ""));
      a.addEventListener("click", (e) => {
        e.preventDefault();
        document.getElementById("tuto-" + c.id)?.scrollIntoView({ behavior: reduit() ? "auto" : "smooth", block: "start" });
      });
      cartes.append(a);
    });
    nav.append(cartes);
    page.append(nav);
    // les chapitres
    CHAPITRES.forEach((c, i) => {
      const s = el("section", "tuto-chapitre");
      s.id = "tuto-" + c.id;
      const tete = el("div", "tuto-tete");
      const titre = el("div", "tuto-titre");
      titre.append(el("span", "tuto-num", `Chapitre ${i + 1}`), el("h3", null, c.icone + " " + c.titre), el("p", null, c.intro));
      tete.append(titre, maquette(c.zone, false));
      s.append(tete);
      if (c.captures) {
        const g = el("div", "tuto-captures" + (c.captures.length === 1 ? " seule" : ""));
        for (const [n, l] of c.captures) g.append(capture(n, l));
        s.append(c.captures.length > 1 ? equilibrer(g) : g);
      }
      if (c.fenetre) {
        const corps = el("div", "tuto-fenetre-option");
        const f = el("figure", "tuto-fenetre-img");
        const i = el("img");
        i.src = `/images/launcher/${c.fenetre[0]}.jpg`;
        i.alt = c.fenetre[1];
        i.loading = "lazy";
        f.append(i, el("figcaption", null, c.fenetre[1]));
        corps.append(f, listeOptions(c.options));
        s.append(corps);
      } else if (c.options) s.append(equilibrer(listeOptions(c.options)));
      const haut = el("a", "tuto-haut", "↑ Sommaire");
      haut.href = "#wiki?p=launcher";
      haut.addEventListener("click", (e) => {
        e.preventDefault();
        document.getElementById("tuto-sommaire")?.scrollIntoView({ behavior: reduit() ? "auto" : "smooth", block: "start" });
      });
      if (c.sections)
        for (const [img, nom, opts] of c.sections) {
          const b = el("div", "tuto-section");
          b.append(el("h4", null, nom));
          const corps = el("div", "tuto-section-corps");
          corps.append(capture(img, "Options → " + nom), listeOptions(opts));
          b.append(corps);
          s.append(b);
        }
      // le retour au sommaire, toujours à la fin du chapitre
      s.append(haut);
      page.append(s);
    });

    // les questions
    const faq = el("section", "tuto-chapitre tuto-faq");
    faq.id = "tuto-faq";
    faq.append(el("h3", null, "❓ Les questions qu'on nous pose"));
    for (const [q, r] of FAQ) {
      const d = el("details");
      d.append(el("summary", null, q), el("p", null, r));
      faq.append(d);
    }
    const fin = el("p", "tuto-fin");
    const a = el("a", "bouton", "Télécharger le launcher");
    a.href = "#telecharger";
    fin.append(a);
    faq.append(fin);
    page.append(faq);

    zone.replaceChildren(page);
    // arrivé sur un chapitre précis : #wiki?p=launcher&c=perf
    const voulu = new URLSearchParams(location.hash.split("?")[1] || "").get("c");
    if (voulu) requestAnimationFrame(() => document.getElementById("tuto-" + voulu)?.scrollIntoView({ block: "start" }));
  };
})();
