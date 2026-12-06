/* Wiki SparnaCraft : le guide complet du launcher (page « Le launcher »). Un écran en 3D qui suit la
   souris, le parcours en 4 étapes, puis chaque fonction du launcher avec sa vraie capture d'écran
   (images/launcher/, faites avec MISTY_CAPTURE), le personnage en 3D pour les cosmétiques, et une
   foire aux questions. Chargé après app.js (el, studio, moi, tenueDe). */
"use strict";
(() => {
  const IMG = (n) => `/images/launcher/${n}.jpg`;
  const reduit = () => (typeof calme === "function" ? calme() : false);

  /** Les fonctions du launcher, dans l'ordre où on les découvre. */
  const SECTIONS = [
    {
      id: "entree", image: "entree", sur: "Au premier lancement", titre: "Serveur ou solo : tu choisis",
      texte: "Le launcher te demande comment tu veux jouer. Tu pourras changer à tout moment depuis la tuile de ton compte, en bas de la fenêtre.",
      points: [
        ["🌐", "Serveur SparnaCraft", "ton compte (pseudo + mot de passe), ton pseudo protégé, tes amis et tous les mods du serveur."],
        ["🎮", "Solo, hors ligne", "juste un pseudo, sans connexion : les mêmes mods dans tes mondes à toi, idéal pour découvrir."],
        ["🤝", "Parrainage", "à la création du compte, il te demande qui t'a invité : vous gagnez tous les deux un coffre."],
      ],
    },
    {
      id: "accueil", image: "accueil", sur: "L'écran principal", titre: "Un seul bouton : JOUER",
      texte: "Tout est prêt avant même que tu cliques : Minecraft, Java, les mods du serveur et leurs mises à jour. Le launcher vérifie, télécharge ce qui manque et lance la partie.",
      points: [
        ["▶️", "JOUER", "installe ce qui manque, met les mods à jour et te connecte directement au serveur."],
        ["🧩", "La version", "en bas à gauche : la version du profil choisi (vanilla, Fabric, Forge, NeoForge…)."],
        ["👤", "Ton compte", "en bas à droite : connecté, changer de compte ou de mode en un clic."],
        ["🔗", "Le site et Discord", "en haut : « Aller au site » te connecte au site sans retaper ton mot de passe."],
        ["📜", "Logs", "le journal de la partie, pour comprendre un plantage ou l'envoyer à l'équipe."],
      ],
    },
    {
      id: "skin", image: "skin", studio: true, sur: "Skin et cosmétiques", titre: "Ton personnage, en 3D",
      texte: "Le même studio 3D que sur le site : ton skin, tes capes, chapeaux, masques et sacs à dos, que tu vois bouger avant de les porter. Ce que tu choisis ici te suit en jeu et sur le site.",
      points: [
        ["🧍", "Classique ou fin", "le modèle Steve (bras de 4 px) ou Alex (3 px), et ton propre fichier PNG."],
        ["🎩", "Chapeaux, masques, dos, capes", "tes cosmétiques par catégorie, avec leurs styles ; ceux qui sont verrouillés montrent comment les obtenir."],
        ["🏃", "Animations", "repos, marche, course, vol, accroupi : vérifie que la cape flotte bien."],
        ["🖱️", "Clique sur le personnage", "sur sa tête, son dos… pour aller droit à la bonne catégorie."],
      ],
    },
    {
      id: "amis", image: "amis", sur: "Social", titre: "Tes amis, en direct",
      texte: "Ajoute un joueur par son pseudo : il reçoit une demande, dans le launcher et sur le site. Tu vois ensuite qui est en ligne, qui joue, et sur quoi.",
      points: [
        ["➕", "Ajouter", "tape un pseudo, clique sur Ajouter : la demande part tout de suite."],
        ["🟢", "En ligne, en jeu", "la liste se met à jour chaque minute, avec ce que tes amis font en ce moment."],
        ["🔔", "Notifications Windows", "un ami se connecte, une demande arrive, un troc t'est proposé : une notification s'affiche, même launcher réduit."],
        ["🔁", "Trocs", "échange des cosmétiques avec tes amis depuis le site (menu Communauté → Joueurs)."],
      ],
    },
    {
      id: "perf", image: "perf", perf3d: true, sur: "Le bouton ⚡", titre: "Mode performance : pour tous les PC",
      texte: "De la plus petite configuration à la plus puissante : le mode performance règle Windows et le jeu pour gagner des images par seconde, seulement pendant la partie. Tout revient comme avant ensuite.",
      points: [
        ["🧹", "Fermer les applications en arrière-plan", "proprement, comme avec leur croix ; tu choisis celles à garder (Discord, par exemple). Windows, l'antivirus, le son et les pilotes ne sont jamais touchés."],
        ["📉", "Graphismes au plus bas", "tous les réglages rapides d'un coup, distance de rendu à 5 chunks, sans brouillard ni LOD ; avec Horizon, le préréglage Full Performance. Pour tous les chargeurs."],
        ["🚀", "Débrider le processeur", "plan d'alimentation « Performances élevées » pendant la partie et le jeu en priorité haute."],
        ["🖥️", "Plein écran, sans V-Sync", "Windows laisse toute la carte graphique au jeu, et les images ne sont plus bloquées à la fréquence de l'écran."],
        ["💡", "Des conseils", "PC portable sur secteur, pilotes à jour, mémoire bien réglée… et jamais d'overclock risqué."],
      ],
    },
    {
      id: "options", image: "comptes", sur: "La roue crantée", titre: "Les options, rangées par thème",
      texte: "Tout se règle sans fouiller : une recherche en haut à droite trouve n'importe quel réglage.",
      points: [
        ["🎨", "Apparence", "thème clair ou sombre, langue (6 langues), animations."],
        ["👥", "Comptes", "ton compte serveur et tes pseudos pour le solo."],
        ["🧠", "Mémoire", "la RAM donnée au jeu : pas plus de la moitié de celle de ton PC."],
        ["⚙️", "Comportement, ressources, dépannage", "que faire au lancement du jeu, où sont les fichiers, et les outils de dépannage."],
      ],
    },
    {
      id: "packs", image: "packs", sur: "Packs de textures et profils", titre: "Crée tes propres textures",
      texte: "Un éditeur de packs de textures est intégré : choisis une version, modifie ses textures pixel par pixel, puis exporte ton pack en .zip. Les shaders s'activent d'un interrupteur.",
      points: [
        ["🖌️", "Créer un pack", "pixel par pixel, à partir des textures de la version choisie."],
        ["📦", "Importer un .zip", "un pack que tu as déjà, pour le modifier."],
        ["✨", "Shaders", "le launcher lance la version avec Fabric, Iris et Sodium ; il ne reste qu'à choisir tes shaders en jeu."],
        ["🗂️", "Profils", "chaque profil a sa version, son chargeur de mods et son dossier (mods, packs, mondes). Installe aussi des modpacks Modrinth ou CurseForge."],
      ],
    },
  ];

  const FAQ = [
    ["Sur quels PC le launcher fonctionne-t-il ?", "Windows 10 et 11, en 64 bits. Il installe lui-même Java et Minecraft : rien à préparer. Sur un petit PC, active le mode performance (le bouton ⚡)."],
    ["Faut-il un compte Microsoft ?", "Non : ton compte SparnaCraft suffit pour le serveur, et un simple pseudo pour le solo."],
    ["Windows affiche « Windows a protégé votre ordinateur »", "C'est l'avertissement SmartScreen pour les logiciels récents : clique sur « Informations complémentaires » puis « Exécuter quand même »."],
    ["Comment se fait la mise à jour ?", "Le launcher te propose d'activer les mises à jour automatiques : il se met alors à jour tout seul. Les mods du serveur, eux, sont toujours mis à jour avant chaque partie. Les nouveautés sont dans « Patch notes »."],
    ["Où sont mes fichiers ?", "Dans %LOCALAPPDATA%\\Misty (mondes, captures, packs, profils). Les options (onglet Ressources) te montrent ces dossiers."],
    ["Le jeu plante au lancement", "Ouvre les Logs (en haut) : la dernière erreur y est. L'onglet Dépannage des options aide à réparer l'installation. Si ça continue, envoie les logs à l'équipe sur Discord."],
  ];

  /** Une capture dans un cadre de fenêtre ; un clic l'affiche en grand. */
  function capture(nom, legende) {
    const f = el("figure", "guide-capture");
    const cadre = el("div", "guide-fenetre");
    const barre = el("div", "guide-fenetre-barre");
    barre.append(el("i"), el("i"), el("i"), el("span", null, "SparnaCraft Launcher"));
    const img = el("img");
    img.src = IMG(nom);
    img.alt = legende;
    img.loading = "lazy";
    img.decoding = "async";
    cadre.append(barre, img);
    f.append(cadre, el("figcaption", null, legende));
    f.tabIndex = 0;
    f.setAttribute("role", "button");
    f.setAttribute("aria-label", "Agrandir : " + legende);
    const grand = () => agrandir(nom, legende);
    f.addEventListener("click", grand);
    f.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); grand(); } });
    // la capture s'incline un peu vers la souris
    if (!reduit()) {
      f.addEventListener("pointermove", (e) => {
        const r = f.getBoundingClientRect();
        f.style.setProperty("--rx", `${((e.clientY - r.top) / r.height - 0.5) * -6}deg`);
        f.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
      });
      f.addEventListener("pointerleave", () => { f.style.setProperty("--rx", "0deg"); f.style.setProperty("--ry", "0deg"); });
    }
    return f;
  }
  function agrandir(nom, legende) {
    const d = el("dialog", "guide-loupe");
    const img = el("img");
    img.src = IMG(nom);
    img.alt = legende;
    const x = el("button", "fiche-fermer", "✕");
    x.type = "button";
    x.setAttribute("aria-label", "Fermer");
    d.append(img, el("p", null, legende), x);
    document.body.append(d);
    const fermer = () => { d.close(); d.remove(); };
    x.addEventListener("click", fermer);
    d.addEventListener("click", (e) => e.target === d && fermer());
    d.addEventListener("close", () => d.remove());
    d.showModal();
  }

  /** L'en-tête : l'écran du launcher en 3D, qui suit la souris, entouré de modèles qui flottent. */
  function heros() {
    const h = el("header", "guide-heros");
    const texte = el("div", "guide-heros-texte");
    texte.append(
      el("p", "sur-titre", "LE LAUNCHER OFFICIEL"),
      el("h2", null, "Tout SparnaCraft, en un clic"),
      el("p", "guide-accroche", "Minecraft, Java, les mods du serveur, ton skin, tes cosmétiques, tes amis et un mode performance : le launcher installe et règle tout pour toi. Tu n'as qu'à cliquer sur JOUER.")
    );
    const puces = el("div", "guide-puces");
    for (const t of ["Windows 10 et 11", "Java installé tout seul", "Mods toujours à jour", "Gratuit"]) puces.append(el("span", null, t));
    const actions = el("div", "guide-actions");
    const dl = el("a", "bouton grand aimant", "Télécharger le launcher");
    dl.href = "#telecharger";
    const voir = el("a", "bouton grand secondaire", "Voir ce qu'il fait ↓");
    voir.href = "#";
    voir.addEventListener("click", (e) => { e.preventDefault(); document.getElementById("guide-etapes")?.scrollIntoView({ behavior: reduit() ? "auto" : "smooth", block: "start" }); });
    actions.append(dl, voir);
    texte.append(puces, actions);

    // l'écran : un vrai cadre en 3D (CSS) avec la capture de l'accueil, posé sur son pied
    const scene = el("div", "guide-scene");
    const ecran = el("div", "guide-ecran");
    const vitre = el("div", "guide-ecran-vitre");
    const img = el("img");
    img.src = IMG("accueil");
    img.alt = "L'écran d'accueil du launcher";
    vitre.append(img, el("span", "guide-reflet"));
    const pied = el("div", "guide-pied");
    pied.append(el("span", "guide-pied-cou"), el("span", "guide-pied-base"));
    // le pied est accroché à l'écran : il s'incline avec lui
    ecran.append(pied, vitre, el("span", "guide-ecran-tranche"));
    // des objets en 3D qui flottent autour (moteur du wiki)
    const flottants = el("div", "guide-flottants");
    const objets = [["heros", "a", 1.1], ["coffre-legendaire", "b", 1], ["engrenage", "c", 1.1], ["coffre-epique", "d", 1]];
    scene.append(flottants, ecran);
    h.append(texte, scene);
    requestAnimationFrame(() => {
      if (window.WIKI3D) for (const [id, pos, zoom] of objets) {
        const c = el("canvas", "guide-flottant " + pos);
        flottants.append(c);
        try { new WIKI3D.Vue(c, id, { auto: !reduit(), zoom }); } catch (e) { c.remove(); }
      }
    });
    if (!reduit()) {
      h.addEventListener("pointermove", (e) => {
        const r = h.getBoundingClientRect();
        scene.style.setProperty("--rx", `${((e.clientY - r.top) / r.height - 0.5) * -10}deg`);
        scene.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 18 - 14}deg`);
      });
      h.addEventListener("pointerleave", () => { scene.style.removeProperty("--rx"); scene.style.removeProperty("--ry"); });
    }
    return h;
  }

  /** Le parcours : de rien à en jeu, en 4 étapes. */
  function etapes() {
    const s = el("section", "guide-etapes");
    s.id = "guide-etapes";
    s.append(el("h3", "guide-titre-section", "De zéro à en jeu, en 4 étapes"));
    const liste = el("ol");
    const E = [
      ["⬇️", "Télécharge", "Le fichier d'installation, depuis la page Télécharger."],
      ["🧰", "Installe", "Quelques clics : il s'installe et crée son raccourci dans le menu Démarrer."],
      ["🔐", "Connecte-toi", "Avec ton compte SparnaCraft, ou crée-le dans le launcher."],
      ["⛏️", "Joue", "JOUER : il installe tout ce qui manque et te pose sur le serveur."],
    ];
    E.forEach(([ico, t, x], i) => {
      const li = el("li");
      li.style.setProperty("--i", i);
      li.append(el("span", "guide-etape-ico", ico), el("b", null, `${i + 1}. ${t}`), el("p", null, x));
      liste.append(li);
    });
    s.append(liste);
    return s;
  }

  /** Le mode performance en 3D : le vrai bouton ⚡ du launcher, en volume, et son menu qui en
   *  descend, posé en relief (la vraie capture du menu, seule). Il suit la souris ; un clic sur le
   *  bouton replie ou déplie le menu. */
  function perfEn3d() {
    const scene = el("div", "perf3d");
    const objet = el("div", "perf3d-objet");
    const bouton = el("button", "perf3d-bouton");
    bouton.type = "button";
    bouton.setAttribute("aria-label", "Ouvrir ou fermer le menu du mode performance");
    const face = el("span", "perf3d-face");
    face.append(window.icone ? icone("eclair", "perf3d-eclair") : document.createTextNode("⚡"));
    bouton.append(face, el("span", "perf3d-cote bas"), el("span", "perf3d-cote droite"));
    const menu = el("div", "perf3d-menu");
    const img = el("img");
    img.src = "/images/launcher/perf-menu.jpg";
    img.alt = "Le menu du mode performance";
    img.loading = "lazy";
    menu.append(img, el("span", "perf3d-tranche"));
    objet.append(bouton, menu);
    scene.append(objet, el("p", "perf3d-aide", "Clique sur l'éclair pour replier le menu · bouge la souris pour le faire pivoter"));
    bouton.addEventListener("click", () => scene.classList.toggle("ferme"));
    if (!(typeof calme === "function" && calme())) {
      scene.addEventListener("pointermove", (e) => {
        const b = scene.getBoundingClientRect();
        objet.style.setProperty("--rx", `${12 - ((e.clientY - b.top) / b.height - 0.5) * 14}deg`);
        objet.style.setProperty("--ry", `${-18 + ((e.clientX - b.left) / b.width - 0.5) * 30}deg`);
      });
      scene.addEventListener("pointerleave", () => {
        objet.style.removeProperty("--rx");
        objet.style.removeProperty("--ry");
      });
    }
    return scene;
  }

  /** Une section : la capture d'un côté, l'explication de l'autre (on alterne). */
  function section(d, i) {
    const s = el("section", "guide-section" + (i % 2 ? " inverse" : "") + (d.grande ? " grande" : ""));
    s.id = "guide-" + d.id;
    const texte = el("div", "guide-section-texte");
    texte.append(el("p", "sur-titre", d.sur.toUpperCase()), el("h3", null, d.titre), el("p", "guide-section-intro", d.texte));
    const ul = el("ul", "guide-points");
    for (const [ico, t, x] of d.points) {
      const li = el("li");
      const corps = el("span");
      corps.append(el("b", null, t), document.createTextNode(" : " + x));
      li.append(el("span", "guide-point-ico", ico), corps);
      ul.append(li);
    }
    texte.append(ul);
    const visuel = el("div", "guide-section-visuel");
    visuel.append(d.perf3d ? perfEn3d() : capture(d.image, d.titre));
    // pour le skin : le vrai personnage en 3D à côté de la capture
    if (d.studio) {
      const p = el("div", "panneau studio-panneau guide-studio");
      p.id = "guide-studio";
      visuel.append(p);
      visuel.classList.add("avec-studio");
      requestAnimationFrame(() => {
        try {
          delete studios["guide-studio"];
          const st = studio("guide-studio");
          st.definir(moi && typeof tenueDe === "function" ? tenueDe(moi) : { skin: null, fin: false });
        } catch (e) { console.warn(e); p.remove(); visuel.classList.remove("avec-studio"); }
      });
    }
    s.append(texte, visuel);
    return s;
  }

  /** Les notifications Windows : une démo animée de ce que le launcher affiche. */
  function notifications() {
    const s = el("section", "guide-notifs");
    const texte = el("div");
    texte.append(el("p", "sur-titre", "MÊME LAUNCHER RÉDUIT"), el("h3", null, "Les notifications Windows"), el("p", "guide-section-intro", "Le launcher te prévient de ce qui se passe sur le serveur, comme n'importe quelle application. Tu peux les couper dans Paramètres Windows → Notifications."));
    const pile = el("div", "guide-toasts");
    const T = [
      ["🏆", "Succès débloqué : Une semaine sans faute", "Jouer 7 jours d'affilée. Récompense : 15 jetons + un coffre commun."],
      ["🎁", "Ton coffre épique est prêt", "Va l'ouvrir dans la Boutique."],
      ["🟢", "Bob_2 vient de se connecter", "Rejoins-le sur le serveur !"],
      ["🔁", "Nouvelle offre de troc", "Un joueur te propose un échange de cosmétiques."],
    ];
    T.forEach(([ico, t, x], i) => {
      const n = el("div", "guide-toast");
      n.style.setProperty("--i", i);
      const c = el("div");
      c.append(el("small", null, "SparnaCraft Launcher · maintenant"), el("b", null, t), el("span", null, x));
      n.append(el("span", "guide-toast-ico", ico), c);
      pile.append(n);
    });
    s.append(texte, pile);
    return s;
  }

  function faq() {
    const s = el("section", "guide-faq");
    s.append(el("h3", "guide-titre-section", "Questions fréquentes sur le launcher"));
    for (const [q, r] of FAQ) {
      const d = el("details");
      d.append(el("summary", null, q), el("p", null, r));
      s.append(d);
    }
    return s;
  }

  function fin() {
    const s = el("section", "guide-fin panneau");
    const a = el("a", "bouton grand aimant", "Télécharger le launcher");
    a.href = "#telecharger";
    s.append(el("h3", null, "Prêt à jouer ?"), el("p", "sous", "Télécharge le launcher, crée ton compte, et rejoins-nous sur SparnaCraft."), a);
    return s;
  }

  /** Le sommaire collant : saute à une fonction. */
  function sommaire() {
    const n = el("nav", "guide-sommaire");
    for (const d of SECTIONS) {
      const a = el("a", null, d.titre.replace(/ :.*$/, ""));
      a.href = "#";
      a.addEventListener("click", (e) => { e.preventDefault(); document.getElementById("guide-" + d.id)?.scrollIntoView({ behavior: reduit() ? "auto" : "smooth", block: "start" }); });
      n.append(a);
    }
    return n;
  }

  window.rendreGuideLauncher = (conteneur) => {
    const racine = el("div", "guide-launcher");
    racine.append(heros(), etapes(), sommaire(), ...SECTIONS.map(section));
    racine.insertBefore(notifications(), racine.querySelector("#guide-options"));
    racine.append(faq(), fin());
    conteneur.replaceChildren(racine);
    // les sections apparaissent en montant quand on y arrive
    const obs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("vu"); obs.unobserve(e.target); } }), { threshold: 0.15 });
    racine.querySelectorAll(".guide-etapes, .guide-section, .guide-notifs, .guide-faq, .guide-fin").forEach((x) => obs.observe(x));
  };
})();
