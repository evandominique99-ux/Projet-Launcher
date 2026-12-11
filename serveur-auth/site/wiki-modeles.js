/* Wiki SparnaCraft : les modèles 3D des objets (Create et les ingrédients vanilla des recettes).
   Unités : 1/16 de bloc ; l'avant d'un bloc regarde +z, son côté droit +x. Voir wiki3d.js. */
(function () {
  "use strict";
  const { T, B, tourner, deplacer, echelle } = WIKI3D;
  const M = WIKI3D.modeles;

  // ───────────── palette ─────────────
  const C = {
    andesite: "#9c9f98", andesiteF: "#6f726c", andesiteC: "#c3c6be", bois: "#b48c5a", boisF: "#76583a", boisS: "#5a3d24", planche: "#a8814e",
    laiton: "#e2ad45", laitonF: "#9c6a22", laitonC: "#f7dc88", cuivre: "#d4774a", cuivreF: "#8a4628", cuivreC: "#f0a57a",
    zinc: "#bed4c6", zincF: "#7f9c8c", fer: "#dadde0", ferF: "#8c9298", or: "#f6d043", orF: "#b98d14",
    pierre: "#7f7f7f", ardoise: "#4d4d55", noir: "#2a2a30", cuir: "#6e4428", rouge: "#c8382e", vert: "#4caf50",
    blaze: "#f7a52b", feu: "#ffe46a", eau: "#3f76e4", verre: "#cfe9f2", violet: "#9b4fd8", rose: "#f08fb4", train: "#4a3f52",
  };
  const metal = (c) => T.metal(c);
  const casingA = T.casing(C.andesite, C.bois, C.andesiteC);
  const casingL = T.casing(C.laiton, C.boisS, C.laitonC);
  const casingC = T.casing(C.cuivre, C.bois, C.cuivreC);
  const casingT = T.casing("#5d4f66", "#2f2a35", "#a693b4");
  const plein = (t) => [B([0, 0, 0], [16, 16, 16], t)];
  const blocMetal = (c) => T.cadre(T.metal(c), T.bruit(c, 0.07), 1);
  const arbreY = (y1 = 0, y2 = 16, t = metal(C.andesite)) => B([6, y1, 6], [10, y2, 10], t);
  const arbreX = (x1 = 0, x2 = 16, t = metal(C.andesite)) => B([x1, 6, 6], [x2, 10, 10], t);
  const arbreZ = (z1 = 0, z2 = 16, t = metal(C.andesite)) => B([6, 6, z1], [10, 10, z2], t);

  /** Une roue (disque à 12 côtés + dents) couchée, d'axe Y, centrée sur c. */
  function roue({ c = [8, 8, 8], r = 5, ep = 4, dents = 8, long = 3, larg = 2, disque, dent, cotes = 3, decal = 0 }) {
    const [x, y, z] = c;
    const out = [];
    for (let i = 0; i < cotes; i++) out.push(B([x - r, y - ep / 2 - i * 0.02, z - r], [x + r, y + ep / 2 + i * 0.02, z + r], disque, [["y", (90 / cotes) * i, c]]));
    const n = dents / 2;
    const R = r + long;
    for (let i = 0; i < n; i++)
      out.push(B([x - larg / 2, y - ep / 2 + 0.4 + i * 0.01, z - R], [x + larg / 2, y + ep / 2 - 0.4 - i * 0.01, z + R], dent || disque, [["y", (180 / n) * i + decal, c]]));
    return out;
  }
  /** Un engrenage de Create (bois clair, moyeu d'andésite), d'axe y, x ou z. */
  const engrenage = (c = [8, 8, 8], grand = false, axe = "y") => {
    const b = grand
      ? [...roue({ c, r: 9, ep: 4, dents: 16, long: 3, larg: 2.4, disque: T.planches(C.planche), dent: T.bruit(C.boisF), cotes: 4 }), B([c[0] - 3, c[1] - 2.6, c[2] - 3], [c[0] + 3, c[1] + 2.6, c[2] + 3], metal(C.andesite))]
      : [...roue({ c, r: 5, ep: 4, dents: 8, long: 2.6, larg: 2, disque: T.planches(C.planche), dent: T.bruit(C.boisF) }), B([c[0] - 2.5, c[1] - 2.4, c[2] - 2.5], [c[0] + 2.5, c[1] + 2.4, c[2] + 2.5], metal(C.andesite))];
    return axe === "y" ? b : tourner(b, axe === "x" ? "z" : "x", 90, c);
  };
  const cylindre = (c, r, h, t, axe = "y", cotes = 3) => {
    const b = [];
    for (let i = 0; i < cotes; i++) b.push(B([c[0] - r, c[1] - h / 2 - i * 0.02, c[2] - r], [c[0] + r, c[1] + h / 2 + i * 0.02, c[2] + r], t, [["y", (90 / cotes) * i, c]]));
    return axe === "y" ? b : tourner(b, axe === "x" ? "z" : "x", 90, c);
  };

  // formes d'objets (tenus en main)
  const lingot = (c, cl) => [B([2, 0, 5], [14, 3, 11], metal(c)), B([3, 3, 6], [13, 4.5, 10], T.metal(cl || c))];
  const pepites = (c) => [B([4, 0, 5], [8, 3, 9], metal(c)), B([9, 0, 7], [12, 2.5, 10], metal(c)), B([6, 0, 10], [9, 2, 13], metal(c)), B([5, 2.5, 6], [7, 4, 8], metal(c))];
  const tole = (c) => [B([1, 0, 2], [15, 1, 14], T.cadre(T.uni(c), T.metal(c), 1)), B([3, 1, 4], [13, 1.4, 12], T.lignes(c, T.bruit(c, 0.04), 1, "u"), [], { contour: false })];
  const tas = (c1, c2) => {
    const t = c2 ? T.minerai(c1, c2, 11) : T.pierre(c1, 12);
    return [B([2, 0, 2], [14, 3, 14], t), B([4, 3, 3], [12, 6, 12], t), B([6, 6, 5], [11, 8, 10], t)];
  };
  const cristal = (c) => [
    B([6, 0, 6], [10, 12, 10], T.metal(c), [["z", 8, [8, 0, 8]]]),
    B([3, 0, 7], [6, 8, 10], T.metal(c), [["z", -22, [4.5, 0, 8]]]),
    B([10, 0, 5], [13, 9, 8], T.metal(c), [["z", 24, [11.5, 0, 6.5]], ["x", -8, [11.5, 0, 6.5]]]),
    B([2, 0, 2], [14, 2, 14], T.pierre("#5c5c60")),
  ];
  const pierre = (c, g) => plein(T.pierre(c, g));
  const tuyauY = (y1 = 0, y2 = 16, c = C.cuivre) => [B([5, y1, 5], [11, y2, 11], metal(c)), B([4, y1, 4], [12, y1 + 2, 12], metal(C.cuivreF)), B([4, y2 - 2, 4], [12, y2, 12], metal(C.cuivreF))];
  const tuyauX = (x1 = 0, x2 = 16) => tourner(tuyauY(x1, x2), "z", 90, [8, 8, 8]);
  /** une plaque posée au sol (filtres, schémas, papier) */
  const feuille = (t, ep = 1) => [B([2, 0, 2], [14, ep, 14], t)];

  // ───────────── minerais et matériaux ─────────────
  Object.assign(M, {
    "minerai-zinc": plein(T.minerai(C.pierre, C.zinc)),
    "minerai-zinc-ardoise": plein(T.minerai(C.ardoise, C.zinc, 7)),
    "zinc-brut": [B([3, 0, 4], [12, 6, 12], T.pierre(C.zinc, 3)), B([5, 5, 5], [10, 9, 10], T.pierre(C.zincF, 4)), B([10, 1, 6], [14, 6, 10], T.pierre(C.zinc, 5))],
    "bloc-zinc-brut": plein(T.minerai(C.zincF, C.zinc, 9)),
    "lingot-zinc": lingot(C.zinc),
    "pepite-zinc": pepites(C.zinc),
    "bloc-zinc": plein(blocMetal(C.zinc)),
    "zinc-broye": tas("#8b8b86", C.zinc),
    "fer-broye": tas("#8b8b86", "#d8b49a"),
    "or-broye": tas("#8b8b86", C.or),
    "cuivre-broye": tas("#8b8b86", C.cuivre),
    "lingot-cuivre": lingot(C.cuivre, C.cuivreC),
    "pepite-cuivre": pepites(C.cuivre),
    "alliage-andesite": [B([2, 0, 5], [14, 3, 11], T.pierre(C.andesite, 21)), B([3, 3, 6], [13, 4.5, 10], T.pierre(C.andesiteC, 22))],
    "bloc-alliage-andesite": plein(T.cadre(T.metal(C.andesiteF), T.pierre(C.andesite, 23), 1)),
    "lingot-laiton": lingot(C.laiton, C.laitonC),
    "pepite-laiton": pepites(C.laiton),
    "bloc-laiton": plein(blocMetal(C.laiton)),
    "tole-cuivre": tole(C.cuivre),
    "tole-fer": tole(C.fer),
    "tole-or": tole(C.or),
    "tole-laiton": tole(C.laiton),
    "tole-solide": tole("#4b3c5c"),
    "quartz-rose": cristal(C.rose),
    "quartz-rose-poli": [B([4, 0, 4], [12, 3, 12], T.metal("#f5a3c4")), B([5, 3, 5], [11, 6, 11], T.metal("#ffc6dc")), B([6.5, 6, 6.5], [9.5, 7.5, 9.5], T.lueur("#ffe3ee"))],
    "papier-de-verre": feuille(T.cadre(T.uni("#e9dfc6"), T.pierre("#d2b67c", 31), 1)),
    "farine-ble": tas("#efe9da"),
    "pate": [B([3, 0, 4], [13, 5, 12], T.bruit("#e8d3a2", 0.08)), B([5, 5, 5], [11, 7, 11], T.bruit("#f0dfb6", 0.08))],
    "farine-cendre": tas("#8b5a54"),
    "obsidienne-poudre": tas("#2d2140"),
    "pepite-experience": [B([5, 0, 5], [11, 5, 11], T.lueur("#b8f04a", 0.25)), B([6.5, 5, 6.5], [9.5, 7, 9.5], T.lueur("#e8ff8c"))],
    carton: [B([1, 0, 2], [15, 2, 14], T.cadre(T.uni("#8f6c40"), T.bruit("#bf9862", 0.1), 1)), B([1, 2, 7.5], [15, 2.3, 8.5], T.uni("#7a5a33"))],
    calcaire: pierre("#c4bc9f", 11),
    scoria: pierre("#5b4a43", 12),
    crimsite: pierre("#94302f", 13),
    ochrum: pierre("#c9a456", 14),
    asurine: pierre("#3e6ea6", 15),
    veridium: pierre("#3e8b69", 16),
  });

  // ───────────── génération de force ─────────────
  Object.assign(M, {
    manivelle: { pieces: [
      { boites: [B([3, 0, 3], [13, 4, 13], casingA), arbreY(4, 7)] },
      { boites: [B([7, 7, 7], [9, 9, 9], metal(C.andesite)), B([7, 7, 6.5], [15, 9, 9.5], metal(C.andesite)), B([12.5, 9, 6.5], [15, 15, 9.5], T.planches(C.boisF))], tourne: ["y", 2.4, [8, 8, 8]] },
    ] },
    "poignee-vanne": { pieces: [
      { boites: [B([3, 0, 3], [13, 4, 13], casingA), arbreY(4, 8)] },
      { boites: [...roue({ c: [8, 9, 8], r: 1.8, ep: 2, dents: 0, disque: metal(C.ferF) }), B([1, 8.3, 7.2], [15, 9.7, 8.8], metal(C.rouge)), B([7.2, 8.3, 1], [8.8, 9.7, 15], metal(C.rouge)), B([1, 8, 1], [15, 10, 2.5], metal("#a92b23")), B([1, 8, 13.5], [15, 10, 15], metal("#a92b23")), B([1, 8, 2.5], [2.5, 10, 13.5], metal("#a92b23")), B([13.5, 8, 2.5], [15, 10, 13.5], metal("#a92b23"))], tourne: ["y", 1.5, [8, 8, 8]] },
    ] },
    "roue-hydraulique": { pieces: [
      { boites: tourner([...roue({ r: 6, ep: 6, dents: 12, long: 2, larg: 1.5, disque: T.planches(C.planche), dent: T.planches(C.boisF), cotes: 3 }), arbreY(-2, 18)], "z", 90), tourne: ["x", 1.2, [8, 8, 8]] },
    ], lacet: 0.9 },
    "grande-roue-hydraulique": { pieces: [
      { boites: tourner([...roue({ r: 11, ep: 8, dents: 16, long: 4, larg: 2, disque: T.planches(C.planche), dent: T.planches(C.boisF), cotes: 4 }), B([5, -3, 5], [11, 19, 11], metal(C.andesite))], "z", 90), tourne: ["x", 0.7, [8, 8, 8]] },
    ], lacet: 0.9 },
    "roulement-moulin": { pieces: [
      { boites: [B([0, 0, 0], [16, 12, 16], { tout: casingA, haut: T.uni(C.andesiteF) })] },
      { boites: [...cylindre([8, 13.5, 8], 7, 3, T.planches(C.planche)), B([6, 15, 6], [10, 17, 10], metal(C.andesite))], tourne: ["y", 0.8, [8, 8, 8]] },
    ] },
    "cadre-voile": [B([0, 0, 7], [16, 16, 9], T.cadre(T.planches(C.boisF), null, 2))],
    voile: [B([0, 0, 7], [16, 16, 9], T.cadre(T.planches(C.boisF), T.bruit("#ece6d6", 0.06), 2))],
    "moteur-vapeur": { pieces: [
      { boites: [B([2, 0, 3], [14, 3, 13], metal(C.cuivreF)), ...cylindre([8, 7, 8], 4, 8, T.lignes(C.cuivre, C.cuivreF, 2)), B([3.5, 6, 3.5], [12.5, 7.5, 12.5], metal(C.laiton)), B([5, 10.8, 5], [11, 11.6, 11], metal(C.laiton))] },
      { boites: [B([7, 11, 7], [9, 16, 9], metal(C.fer)), B([5, 15, 7], [11, 16.5, 9], metal(C.ferF))], tourne: ["y", 0, [8, 8, 8]] },
    ] },
    "moteur-creatif": { pieces: [
      { boites: [B([1, 0, 2], [15, 3, 14], T.metal("#3d3445")), B([2, 3, 4], [4, 8, 12], T.metal("#3d3445")), B([12, 3, 4], [14, 8, 12], T.metal("#3d3445")),
        B([3, 4, 4], [13, 14, 12], { tout: T.lignes("#8b45cf", "#b878ee", 2, "u"), haut: T.lignes("#9b55df", "#c88cf3", 2, "v") }),
        B([2.5, 7, 5], [13.5, 11, 11], T.metal("#5a3a7a")),
        B([2.5, 3.5, 2], [13.5, 14.5, 4], T.metal("#4a3f55")), B([2.5, 3.5, 12], [13.5, 14.5, 14], T.metal("#4a3f55")),
        B([5.5, 6.5, 14], [10.5, 11.5, 14.6], T.lueur("#e7a6ff"))] },
      { boites: [B([6.5, 7.5, 14.6], [9.5, 10.5, 18], metal(C.andesite))], tourne: ["z", 4, [8, 9, 8]] },
    ], lacet: 0.6 },
  });

  // ───────────── transmission ─────────────
  Object.assign(M, {
    arbre: { pieces: [{ boites: [arbreY()], tourne: ["y", 2, [8, 8, 8]] }], tangage: 0.35 },
    engrenage: { pieces: [{ boites: [...engrenage(), arbreY()], tourne: ["y", 1.6, [8, 8, 8]] }] },
    "grand-engrenage": { pieces: [{ boites: [...engrenage([8, 8, 8], true), arbreY(-2, 18)], tourne: ["y", 0.8, [8, 8, 8]] }] },
    courroie: { pieces: [
      { boites: [B([0, 8.5, 3], [32, 10.5, 13], T.rayures("#2d2d2d", "#444444", 2)), B([0, -0.5, 3], [32, 1.5, 13], T.bruit("#2d2d2d")), B([-2, 1.5, 3], [0, 8.5, 13], T.bruit("#2d2d2d")), B([32, 1.5, 3], [34, 8.5, 13], T.bruit("#2d2d2d"))] },
      { boites: [B([1, 1.5, -1], [5, 8.5, 17], metal(C.andesite))] },
      { boites: [B([27, 1.5, -1], [31, 8.5, 17], metal(C.andesite))] },
    ], lacet: 0.5 },
    "casing-andesite": plein(casingA),
    "casing-laiton": plein(casingL),
    "casing-cuivre": plein(casingC),
    "casing-train": plein(casingT),
    "boite-vitesses": [B([0, 0, 0], [16, 16, 16], { tout: T.trou(casingA, 0.18), haut: casingA, bas: casingA }), B([6, 6, -1], [10, 10, 17], metal(C.andesite)), B([-1, 6, 6], [17, 10, 10], metal(C.andesite))],
    "boite-vitesses-verticale": [B([0, 0, 0], [16, 16, 16], { tout: T.trou(casingA, 0.18), droite: casingA, gauche: casingA }), B([6, -1, 6], [10, 17, 10], metal(C.andesite)), B([6, 6, -1], [10, 10, 17], metal(C.andesite))],
    embrayage: [B([0, 0, 0], [16, 16, 16], { cotes: T.cadre(T.casing(C.andesite, C.bois, C.andesiteC), T.motif(T.bruit(C.boisF), "barres", C.rouge), 4), haut: casingA, bas: casingA }), B([6, 6, -1], [10, 10, 17], metal(C.andesite))],
    "changement-vitesse": [B([0, 0, 0], [16, 16, 16], { cotes: T.cadre(T.casing(C.andesite, C.bois, C.andesiteC), T.motif(T.bruit(C.boisF), "fleche", C.rouge), 4), haut: casingA, bas: casingA }), B([6, 6, -1], [10, 10, 17], metal(C.andesite))],
    "changement-vitesse-sequence": [B([0, 0, 0], [16, 16, 16], { cotes: T.cadre(T.casing(C.laiton, C.boisS, C.laitonC), T.motif(T.bruit("#2a2420"), "barres", "#7fd0ff"), 4), haut: casingL, bas: casingL }), B([6, 6, -1], [10, 10, 17], metal(C.andesite))],
    "transmission-chaine": [B([0, 0, 0], [16, 16, 16], { tout: casingA, avant: T.cadre(T.casing(C.andesite, C.bois, C.andesiteC), T.lignes("#3c3c40", "#6a6a70", 1, "u"), 4), arriere: T.cadre(T.casing(C.andesite, C.bois, C.andesiteC), T.lignes("#3c3c40", "#6a6a70", 1, "u"), 4) }), B([6, -1, 6], [10, 17, 10], metal(C.andesite))],
    "changement-chaine-reglable": [B([0, 0, 0], [16, 16, 16], { tout: casingA, avant: T.cadre(T.casing(C.andesite, C.bois, C.andesiteC), T.lignes("#3c3c40", "#6a6a70", 1, "u"), 4), arriere: T.cadre(T.casing(C.andesite, C.bois, C.andesiteC), T.lignes("#3c3c40", "#6a6a70", 1, "u"), 4) }), B([6, -1, 6], [10, 17, 10], metal(C.andesite)), B([12, 12, 16], [14, 14, 16.6], T.lueur("#ff5a4a"))],
    "controleur-vitesse": { pieces: [
      { boites: [B([0, 0, 0], [16, 9, 16], casingL), B([-1, 2, 6], [17, 6, 10], metal(C.andesite)), B([2, 4, 16], [6, 7, 16.5], T.lueur("#7fd0ff"))] },
      { boites: engrenage([8, 11.5, 8]), tourne: ["y", 1.6, [8, 8, 8]] },
    ] },
    vitessometre: { pieces: [
      { boites: [B([0, 0, 0], [16, 16, 16], casingA), arbreX(-1, 17)] },
      { boites: [B([3, 3, 16], [13, 13, 16.8], T.cadran("#f1efe6", "#d23b2e", C.laitonF))] },
    ] },
    stressometre: [B([0, 0, 0], [16, 16, 16], casingA), B([3, 3, 16], [13, 13, 16.8], T.cadran("#e7f3e3", "#1f7a3a", C.laitonF)), arbreX(-1, 17)],
    "convoyeur-chaine": { pieces: [
      { boites: [B([2, 0, 2], [14, 6, 14], casingA), B([-6, 7.5, 7], [22, 8.5, 9], T.lignes("#3c3c40", "#7a7a80", 1, "u"))] },
      { boites: engrenage([8, 8, 8], true).map((b) => ({ ...b })), tourne: ["y", 0.8, [8, 8, 8]] },
    ], lacet: 0.5 },
  });

  // ───────────── traitement ─────────────
  Object.assign(M, {
    meule: { pieces: [
      { boites: [B([0, 0, 0], [16, 6, 16], casingA)] },
      { boites: [...cylindre([8, 9, 8], 7, 6, T.pierre("#9b9b98", 21)), ...cylindre([8, 14, 8], 6, 4, T.pierre("#b1b1ad", 22)), B([7, 16, 7], [9, 16.5, 9], T.uni("#3a3a3a"))], tourne: ["y", 0.9, [8, 8, 8]] },
    ] },
    "roue-concassage": { pieces: [
      { boites: tourner([...roue({ r: 10, ep: 12, dents: 16, long: 1.6, larg: 2, disque: T.pierre("#8d8f8b", 31), dent: T.bruit("#5f615d", 0.12), cotes: 4 }), B([3, 1, 3], [13, 15, 13], metal(C.andesite))], "x", 90), tourne: ["z", 1.4, [8, 8, 8]] },
    ], lacet: 0.4 },
    presse: { pieces: [
      { boites: [B([0, 5, 0], [16, 16, 16], { tout: casingA, haut: T.trou(T.casing(C.andesite, C.bois, C.andesiteC), 0.16) }), B([-1, 9, 6], [17, 13, 10], metal(C.andesite))] },
      { boites: [B([6.5, 2, 6.5], [9.5, 5, 9.5], metal(C.fer)), B([2, 0, 2], [14, 2.5, 14], T.metal(C.ferF))], tourne: ["y", 0, [8, 8, 8]] },
    ] },
    melangeur: { pieces: [
      { boites: [B([0, 4, 0], [16, 14, 16], casingA), B([4, 2, 4], [12, 4, 12], metal(C.andesiteF))] },
      { boites: engrenage([8, 15.5, 8]), tourne: ["y", 2, [8, 8, 8]] },
      // le fouet : un axe épais et deux arceaux croisés bien visibles
      { boites: [B([6.5, -8, 6.5], [9.5, 2, 9.5], T.lignes(C.fer, C.ferF, 2)),
        B([1.5, -8, 7], [3.5, 0, 9], metal(C.ferF)), B([12.5, -8, 7], [14.5, 0, 9], metal(C.ferF)), B([1.5, -10, 7], [14.5, -8, 9], metal(C.ferF)), B([1.5, 0, 7], [14.5, 2, 9], metal(C.ferF)),
        B([7, -8, 1.5], [9, 0, 3.5], metal(C.fer)), B([7, -8, 12.5], [9, 0, 14.5], metal(C.fer)), B([7, -10.2, 1.5], [9, -8.2, 14.5], metal(C.fer)), B([7, 0.2, 1.5], [9, 2.2, 14.5], metal(C.fer))], tourne: ["y", 5, [8, 8, 8]] },
    ] },
    bassin: [B([0, 0, 0], [16, 2, 16], T.pierre(C.andesiteF)), B([0, 2, 0], [16, 13, 2], metal(C.andesite)), B([0, 2, 14], [16, 13, 16], metal(C.andesite)), B([0, 2, 2], [2, 13, 14], metal(C.andesite)), B([14, 2, 2], [16, 13, 14], metal(C.andesite)), B([0, 13, 0], [16, 14, 16], T.cadre(T.metal(C.andesiteC), null, 2)), B([2, 2, 2], [14, 6, 14], T.lueur("#3f76e4", 0.08))],
    "bruleur-blaze": { pieces: [
      { boites: [B([1, 0, 1], [15, 3, 15], T.metal("#4a4a52")), B([1, 3, 1], [2.5, 13, 2.5], metal("#5a5a62")), B([13.5, 3, 1], [15, 13, 2.5], metal("#5a5a62")), B([1, 3, 13.5], [2.5, 13, 15], metal("#5a5a62")), B([13.5, 3, 13.5], [15, 13, 15], metal("#5a5a62")), B([1, 12, 1], [15, 13, 15], T.cadre(T.metal("#5a5a62"), null, 1.5))] },
      { boites: [B([4, 4, 4], [12, 11, 12], { tout: T.lueur(C.blaze), avant: T.face(T.lueur(C.blaze), "#3a1d05") }), B([5.5, 11, 5.5], [10.5, 14, 10.5], T.lueur(C.feu))], tourne: ["y", 0.6, [8, 8, 8]] },
    ] },
    "bruleur-vide": [B([1, 0, 1], [15, 3, 15], T.pierre("#7a2a2a", 3)), B([1, 3, 1], [2.5, 13, 2.5], metal("#5a5a62")), B([13.5, 3, 1], [15, 13, 2.5], metal("#5a5a62")), B([1, 3, 13.5], [2.5, 13, 15], metal("#5a5a62")), B([13.5, 3, 13.5], [15, 13, 15], metal("#5a5a62")), B([1, 12, 1], [15, 13, 15], T.cadre(T.metal("#5a5a62"), null, 1.5))],
    depot: [B([1, 0, 1], [15, 4, 15], metal(C.andesite)), B([1, 4, 1], [15, 6, 15], T.cadre(T.metal(C.andesiteC), null, 2)), B([3, 4, 3], [13, 4.6, 13], T.bruit("#4a4a4a"))],
    ejecteur: { pieces: [
      { boites: [B([1, 0, 1], [15, 5, 15], casingA), arbreX(-1, 17)] },
      { boites: [B([2, 5, 2], [14, 7, 14], T.cadre(T.metal(C.laiton), T.lignes(C.laitonF, C.laiton, 1), 1)), B([3, 7, 3], [13, 7.5, 13], T.bruit("#3a3a3a"))], tourne: ["x", 0, [8, 5, 2]] },
    ] },
    ventilateur: { pieces: [
      { boites: [B([0, 0, 0], [16, 16, 2], casingA), B([0, 0, 14], [16, 16, 16], { tout: casingA, avant: T.grille("#3a3a3a", null, 3), arriere: T.grille("#3a3a3a", null, 3) }), B([0, 0, 2], [2, 16, 14], casingA), B([14, 0, 2], [16, 16, 14], casingA), B([2, 0, 2], [14, 2, 14], casingA), B([2, 14, 2], [14, 16, 14], casingA), B([6, 6, -1], [10, 10, 2], metal(C.andesite))] },
      { boites: [B([7, 1.5, 7.5], [9, 14.5, 8.5], metal(C.ferF), [["z", 15, [8, 8, 8]]]), B([1.5, 7, 7.5], [14.5, 9, 8.5], metal(C.ferF), [["z", 15, [8, 8, 8]]]), B([6.5, 6.5, 7], [9.5, 9.5, 10], metal(C.andesite))], tourne: ["z", 9, [8, 8, 8]] },
    ] },
    verseur: [B([1, 7, 1], [15, 16, 15], { tout: T.casing(C.cuivre, C.cuivreF, C.cuivreC), haut: T.trou(T.metal(C.cuivre), 0.3) }), B([5, 3, 5], [11, 7, 11], metal(C.cuivre)), B([6.5, 0, 6.5], [9.5, 3, 9.5], metal(C.cuivreF))],
    "evier-objets": [B([0, 0, 0], [16, 13, 16], { tout: casingC, haut: T.grille(C.ferF, "#1c2a3c", 3) })],
    "etabli-mecanique": [B([0, 0, 0], [16, 16, 16], { tout: casingL, avant: T.cadre(T.casing(C.laiton, C.boisS, C.laitonC), T.motif(T.grille(C.laitonF, "#3b2a1a", 3), "fleche", "#7fd0ff"), 3) })],
  });

  // ───────────── contraptions ─────────────
  Object.assign(M, {
    foreuse: { pieces: [
      { boites: [B([0, 0, 0], [16, 16, 8], casingA)] },
      { boites: [B([2, 2, 8], [14, 14, 11], metal(C.fer)), B([4, 4, 11], [12, 12, 14], T.rayures(C.fer, C.ferF, 2)), B([5.5, 5.5, 14], [10.5, 10.5, 17], T.rayures(C.fer, C.ferF, 1)), B([7, 7, 17], [9, 9, 19], metal(C.ferF))], tourne: ["z", 5, [8, 8, 8]] },
    ], lacet: 0.75 },
    scie: { pieces: [
      { boites: [B([0, 0, 0], [16, 11, 16], { tout: casingA, haut: T.cadre(T.metal(C.andesite), T.uni("#2c2c2c"), 2) })] },
      { boites: tourner(roue({ c: [8, 12, 8], r: 6, ep: 1, dents: 16, long: 1.5, larg: 1, disque: T.metal(C.fer), dent: T.metal(C.ferF), cotes: 3 }), "z", 90, [8, 12, 8]), tourne: ["x", 10, [8, 12, 8]] },
    ] },
    charrue: [B([0, 0, 0], [16, 16, 10], casingA), B([1, 2, 10], [4, 14, 13], metal(C.fer)), B([6.5, 2, 10], [9.5, 14, 13], metal(C.fer)), B([12, 2, 10], [15, 14, 13], metal(C.fer)), B([1, 0, 13], [4, 4, 17], metal(C.ferF)), B([6.5, 0, 13], [9.5, 4, 17], metal(C.ferF)), B([12, 0, 13], [15, 4, 17], metal(C.ferF))],
    moissonneuse: { pieces: [
      { boites: [B([0, 0, 0], [16, 16, 8], casingA)] },
      { boites: [B([7, 7, 8], [9, 9, 15], metal(C.andesite)), B([1, 7.3, 9], [15, 8.7, 10.5], metal(C.fer)), B([7.3, 1, 11], [8.7, 15, 12.5], metal(C.fer)), B([1, 7.3, 13], [15, 8.7, 14.5], metal(C.ferF))], tourne: ["z", 3, [8, 8, 8]] },
    ], lacet: 0.75 },
    rouleau: { pieces: [
      { boites: [B([0, 8, 0], [16, 16, 16], casingA), B([1, 4, 1], [3, 8, 15], metal(C.andesiteF)), B([13, 4, 1], [15, 8, 15], metal(C.andesiteF))] },
      { boites: cylindre([8, 4, 8], 4, 10, T.lignes("#7d7f7b", "#5f615d", 1, "u"), "x"), tourne: ["x", 3, [8, 4, 8]] },
    ] },
    deployeur: [
      B([0, 0, 0], [16, 16, 12], { tout: casingA, avant: T.trou(T.casing(C.andesite, C.bois, C.andesiteC), 0.3), droite: T.trou(casingA, 0.14), gauche: T.trou(casingA, 0.14) }),
      B([2, 2, 12], [14, 14, 13], T.cadre(T.metal(C.andesiteF), null, 2)),
      B([6.5, 6.5, 12], [9.5, 9.5, 18], metal(C.fer)),
      B([5, 5.5, 18], [11, 10.5, 20], metal(C.laiton)),
      B([5, 10.5, 19], [11, 12, 24], metal(C.laitonC)), B([5, 11.5, 23], [11, 12.5, 25], metal(C.laitonF)),
      B([5, 4, 19], [11, 5.5, 24], metal(C.laitonC)), B([5, 3.5, 23], [11, 4.5, 25], metal(C.laitonF)),
    ],
    "bras-mecanique": { pieces: [
      { boites: [B([0, 0, 0], [16, 2, 16], metal(C.laitonF)), B([1, 2, 1], [15, 5, 15], casingL)] },
      // tourelle, épaule, bras montant, coude, avant-bras horizontal, tête et pince (en L, bien lisible)
      { boites: [
        ...cylindre([8, 6.5, 8], 5.5, 3, T.metal(C.laiton)),
        B([4.5, 8, 4.5], [11.5, 12, 11.5], { tout: metal(C.laitonF), haut: T.motif(T.metal(C.laitonF), "anneau", C.laitonC) }),
        B([6.3, 11, 6.3], [9.7, 24, 9.7], T.lignes(C.andesite, C.andesiteF, 3)),
        B([5, 22, 5], [11, 27, 11], metal(C.laiton)),
        B([6.3, 23, 10], [9.7, 26, 24], T.lignes(C.andesite, C.andesiteF, 3, "u")),
        B([5, 21, 22], [11, 27, 27], { tout: metal(C.laitonF), bas: T.trou(T.metal(C.laitonF), 0.25) }),
        B([5, 16, 23], [6.6, 21, 26], metal(C.fer)), B([9.4, 16, 23], [11, 21, 26], metal(C.fer)),
        B([5, 15, 22.5], [6.6, 16.5, 24], metal(C.ferF)), B([9.4, 15, 22.5], [11, 16.5, 24], metal(C.ferF)),
      ], tourne: ["y", 1, [8, 8, 8]] },
    ], lacet: 1.25, tangage: 0.42 },
    "roulement-mecanique": { pieces: [
      { boites: [B([0, 0, 0], [16, 12, 16], { tout: casingA, haut: T.uni(C.andesiteF) })] },
      { boites: [B([1, 12, 1], [15, 16, 15], { tout: T.planches(C.planche), haut: T.motif(T.planches(C.planche), "anneau", C.boisF) })], tourne: ["y", 0.7, [8, 8, 8]] },
    ] },
    "piston-mecanique": [B([0, 0, 0], [16, 12, 16], { tout: casingA, haut: T.trou(casingA, 0.2) }), B([0, 12, 0], [16, 16, 16], { tout: T.planches(C.planche), haut: T.cadre(T.planches(C.boisF), T.planches(C.planche), 2) }), arbreX(-1, 17)],
    "piston-collant": [B([0, 0, 0], [16, 12, 16], { tout: casingA, haut: T.trou(casingA, 0.2) }), B([0, 12, 0], [16, 16, 16], { tout: T.planches(C.planche), haut: T.cadre(T.planches(C.boisF), T.bruit("#7cc35b", 0.1), 3) }), arbreX(-1, 17)],
    "perche-piston": [B([6, 0, 6], [10, 16, 10], T.lignes(C.planche, C.andesite, 2)), B([5, 0, 5], [11, 2, 11], metal(C.andesite)), B([5, 14, 5], [11, 16, 11], metal(C.andesite))],
    "poulie-corde": { pieces: [
      { boites: [B([0, 4, 0], [16, 16, 16], { tout: casingA, bas: T.trou(casingA, 0.18) }), arbreX(-1, 17)] },
      { boites: [B([7, -8, 7], [9, 4, 9], T.lignes("#c9b37c", "#8f7a45", 1)), B([5, -10, 5], [11, -8, 11], metal(C.ferF))] },
    ] },
    "arbre-portique": [B([5, 0, 5], [11, 16, 11], { tout: T.lignes(C.andesite, C.andesiteF, 2), haut: metal(C.andesiteC), bas: metal(C.andesiteC) }), B([4, 0, 4], [12, 1.5, 12], metal(C.rouge)), B([4, 14.5, 4], [12, 16, 12], metal(C.rouge))],
    "chariot-portique": [B([2, 2, 0], [14, 14, 12], { tout: casingA, avant: T.trou(casingA, 0.2) }), B([5, -2, 5], [11, 18, 11], T.lignes(C.andesite, C.andesiteF, 2)), B([6, 6, 12], [10, 10, 15], metal(C.andesite))],
    "chassis-lineaire": plein({ tout: T.cadre(T.metal(C.andesite), T.planches(C.bois), 2), haut: T.cadre(T.metal(C.andesite), T.motif(T.planches(C.bois), "croix", C.andesiteF), 2), bas: T.cadre(T.metal(C.andesite), T.motif(T.planches(C.bois), "croix", C.andesiteF), 2) }),
    "chassis-radial": plein({ tout: T.cadre(T.metal(C.andesite), T.motif(T.planches(C.bois), "anneau", C.andesiteF), 2), haut: T.cadre(T.metal(C.andesite), T.planches(C.boisF), 3) }),
    "assembleur-wagon": [B([0, 0, 0], [16, 6, 16], { tout: casingA, haut: T.lignes(C.ferF, "#5a4630", 2, "u") }), B([1, 6, 1], [15, 7, 15], T.lignes(C.ferF, C.boisF, 2, "u")), B([2, 0, 16], [14, 4, 16.6], T.lueur("#ff5a4a"))],
    "commandes-contraption": [B([0, 0, 0], [16, 10, 16], casingA), B([2, 10, 2], [14, 12, 14], T.metal(C.andesiteF)), B([4, 12, 5], [7, 14, 8], T.lueur("#ff4d40")), B([9, 12, 5], [12, 14, 8], T.lueur("#4dff6a")), B([4, 12, 10], [12, 13, 12], T.uni("#222"))],
  });

  // ───────────── fluides ─────────────
  Object.assign(M, {
    tuyau: tuyauY(),
    pompe: { pieces: [
      { boites: [...tuyauX(), B([4, 3, 3], [12, 13, 13], T.casing(C.cuivre, C.cuivreF, C.cuivreC))] },
      { boites: engrenage([8, 13.6, 8]), tourne: ["y", 2, [8, 8, 8]] },
    ] },
    "tuyau-intelligent": [...tuyauX(), B([4, 4, 4], [12, 12, 12], { tout: T.casing(C.laiton, C.boisS, C.laitonC), avant: T.motif(T.metal(C.laiton), "point", "#7fd0ff") })],
    "vanne-fluide": { pieces: [
      { boites: [...tuyauX(), B([4.5, 4.5, 4.5], [11.5, 11.5, 11.5], metal(C.cuivreF)), B([7, 11.5, 7], [9, 14, 9], metal(C.ferF))] },
      { boites: [B([4, 14, 7], [12, 15.5, 9], metal(C.rouge)), B([7, 14, 4], [9, 15.5, 12], metal(C.rouge))], tourne: ["y", 1.5, [8, 8, 8]] },
    ] },
    reservoir: [B([1, 1, 1], [15, 9, 15], T.lueur(C.eau, 0.08)), B([0, 0, 0], [16, 16, 16], { tout: T.cadre(T.metal(C.cuivre), T.verre(C.verre, 0.22), 2), haut: T.cadre(T.metal(C.cuivre), T.metal(C.cuivreF), 2), bas: T.metal(C.cuivreF) }, [], { contour: false })],
    "poulie-tuyau": [B([0, 4, 0], [16, 16, 16], { tout: casingC, bas: T.trou(casingC, 0.2) }), arbreX(-1, 17), B([7, -6, 7], [9, 4, 9], T.lignes("#344a5a", "#4f6a80", 1)), B([5, -8, 5], [11, -6, 11], metal(C.cuivreF))],
    "interface-fluide": [B([0, 0, 0], [16, 12, 16], { tout: casingC, haut: T.cadre(T.metal(C.cuivre), T.lueur("#3f76e4", 0.06), 3) }), B([3, 12, 3], [13, 14, 13], metal(C.cuivreF))],
  });

  // ───────────── logistique ─────────────
  const entonnoir = (c, cf) => [B([0, 10, 0], [16, 16, 16], { tout: metal(c), haut: T.cadre(T.metal(c), T.uni("#2a2a2a"), 3) }), B([3, 4, 3], [13, 10, 13], metal(cf)), B([5, 0, 5], [11, 4, 11], metal(c))];
  const tunnel = (c, haut) => [B([0, 0, 0], [16, 2, 16], T.lignes("#3a3a3a", "#4a4a4a", 2, "u")), B([0, 2, 0], [2, 14, 16], metal(c)), B([14, 2, 0], [16, 14, 16], metal(c)), B([0, 14, 0], [16, 16, 16], { tout: metal(c), haut: haut || metal(c) }), B([2, 2, 15], [14, 14, 15.5], T.lignes("#5a4630", "#3a2c1e", 1, "u"), [], { contour: false })];
  Object.assign(M, {
    "entonnoir-andesite": entonnoir(C.andesite, C.andesiteF),
    "entonnoir-laiton": [...entonnoir(C.laiton, C.laitonF), B([6.5, 12, 16], [9.5, 14, 16.4], T.lueur("#7fd0ff"))],
    "tunnel-andesite": tunnel(C.andesite),
    "tunnel-laiton": tunnel(C.laiton, T.motif(T.metal(C.laiton), "point", "#7fd0ff")),
    goulotte: [B([1, 0, 1], [15, 16, 15], { tout: T.lignes(C.ferF, "#a6abb0", 2), haut: T.cadre(T.metal(C.fer), T.uni("#1e1e22"), 2) })],
    "goulotte-intelligente": [B([1, 0, 1], [15, 16, 15], { tout: T.lignes(C.laitonF, C.laiton, 2), haut: T.cadre(T.metal(C.laiton), T.uni("#1e1e22"), 2), avant: T.motif(T.lignes(C.laitonF, C.laiton, 2), "point", "#7fd0ff") })],
    "coffre-fort": plein({ tout: T.cadre(T.metal("#7d828a"), T.lignes("#5d636b", "#6f757d", 2), 2), avant: T.cadre(T.metal("#7d828a"), T.motif(T.lignes("#5d636b", "#6f757d", 2), "anneau", "#c9ced6"), 2) }),
    "interface-stockage": [B([0, 0, 0], [16, 12, 16], { tout: casingA, haut: T.cadre(T.metal(C.andesite), T.uni("#2c2c2c"), 3) }), B([3, 12, 3], [13, 14, 13], metal(C.andesiteF))],
    emballeur: plein({ tout: casingA, avant: T.cadre(T.casing(C.andesite, C.bois, C.andesiteC), T.bruit("#b8915e", 0.1), 4), haut: T.cadre(T.metal(C.andesite), T.lignes("#8f6c40", "#bf9862", 2, "u"), 3) }),
    "port-grenouille": { pieces: [
      { boites: [B([2, 0, 2], [14, 3, 14], casingA), B([6, 3, 6], [10, 7, 10], metal(C.andesiteF))] },
      { boites: [B([3, 7, 3], [13, 13, 13], T.bruit("#5fae4a", 0.12)), B([3.5, 13, 4], [6.5, 15.5, 7], T.metal("#e9f2e0")), B([9.5, 13, 4], [12.5, 15.5, 7], T.metal("#e9f2e0")), B([4.5, 13.5, 3.8], [5.5, 14.5, 4], T.uni("#111")), B([10.5, 13.5, 3.8], [11.5, 14.5, 4], T.uni("#111")), B([4, 7, 2], [12, 9, 3], T.bruit("#cf6a6a"))], tourne: ["y", 0.6, [8, 8, 8]] },
    ], lacet: 2.6 },
    "lien-stock": [B([3, 0, 3], [13, 8, 13], { tout: T.casing(C.laiton, C.boisS, C.laitonC), haut: T.motif(T.metal(C.laiton), "anneau", "#7fd0ff") }), B([7, 8, 7], [9, 14, 9], metal(C.ferF)), B([6, 14, 6], [10, 16, 10], T.lueur("#7fd0ff"))],
    "gestionnaire-stock": [B([0, 0, 0], [16, 10, 16], casingA), B([2, 10, 2], [14, 16, 14], { tout: metal(C.andesiteF), avant: T.cadre(T.metal(C.andesiteF), T.lueur("#2f7d6a", 0.1), 1) })],
    "boite-aux-lettres": [B([5, 0, 5], [11, 9, 11], T.planches(C.boisF)), B([2, 9, 3], [14, 16, 13], { tout: T.metal("#3e5f9a"), avant: T.cadre(T.metal("#3e5f9a"), T.uni("#1a1a22"), 3) }), B([13, 12, 6], [14.5, 17, 7.5], T.metal(C.rouge))],
    "jauge-usine": [B([2, 0, 2], [14, 2, 14], T.metal(C.andesiteF)), B([3, 2, 3], [13, 4, 13], { tout: metal(C.laiton), haut: T.cadran("#f1efe6", "#3f76e4", C.laitonF) })],
  });

  // ───────────── redstone ─────────────
  const plaque = (dessus) => [B([0, 0, 0], [16, 3, 16], { tout: T.pierre("#a9a9a9", 41), haut: dessus })];
  Object.assign(M, {
    "lien-redstone": [B([3, 0, 3], [13, 4, 13], { tout: T.casing(C.laiton, C.boisS, C.laitonC) }), B([4, 4, 6], [6, 8, 10], T.lueur("#ff4d40")), B([10, 4, 6], [12, 8, 10], T.lueur("#4d8cff")), B([7, 4, 7], [9, 10, 9], metal(C.ferF))],
    "observateur-intelligent": plein({ tout: casingA, avant: T.cadre(T.casing(C.andesite, C.bois, C.andesiteC), T.motif(T.uni("#2c2c2c"), "point", "#ff4d40"), 4) }),
    "interrupteur-seuil": plein({ tout: casingA, avant: T.cadre(T.casing(C.andesite, C.bois, C.andesiteC), T.lignes("#2e7d32", "#c62828", 3), 4) }),
    verrou: [...plaque(T.motif(T.pierre("#a9a9a9", 42), "point", "#ff4d40")), B([6, 3, 6], [10, 6, 10], metal(C.andesiteF)), B([7, 6, 7], [9, 10, 9], T.planches(C.boisF))],
    "verrou-bascule": [...plaque(T.motif(T.pierre("#a9a9a9", 43), "anneau", "#ff4d40")), B([6, 3, 6], [10, 6, 10], metal(C.laiton)), B([7, 6, 7], [9, 10, 9], T.planches(C.boisF))],
    "repeteur-impulsion": [...plaque(T.lignes("#a9a9a9", "#8a2a22", 3, "u")), B([3, 3, 7], [5, 7, 9], T.lueur("#ff4d40")), B([11, 3, 7], [13, 7, 9], T.lueur("#ff4d40")), B([6.5, 3, 6.5], [9.5, 5, 9.5], metal(C.laiton))],
    "prolongateur-impulsion": [...plaque(T.lignes("#a9a9a9", "#8a2a22", 2, "u")), B([3, 3, 7], [5, 7, 9], T.lueur("#ff4d40")), B([11, 3, 7], [13, 7, 9], T.lueur("#ff8a40")), B([6.5, 3, 6.5], [9.5, 5, 9.5], metal(C.cuivre))],
    "tube-nixie": [B([1, 0, 4], [15, 2, 12], metal(C.laitonF)), B([2, 2, 5], [7.5, 14, 11], T.verre("#ffb36b", 0.25), [], { contour: false }), B([8.5, 2, 5], [14, 14, 11], T.verre("#ffb36b", 0.25), [], { contour: false }), B([3.5, 5, 7.5], [6, 11, 8.5], T.lueur("#ff8c2a")), B([10, 5, 7.5], [12.5, 11, 8.5], T.lueur("#ff8c2a")), B([1, 14, 4], [15, 15, 12], metal(C.laiton))],
    "lien-affichage": [B([3, 0, 3], [13, 6, 13], { tout: T.casing(C.cuivre, C.cuivreF, C.cuivreC) }), B([7, 6, 7], [9, 12, 9], metal(C.ferF)), B([5, 12, 5], [11, 14, 11], T.lueur("#7fd0ff"))],
    "tableau-affichage": [B([0, 0, 6], [16, 16, 10], { tout: metal(C.andesiteF), avant: T.cadre(T.metal(C.andesite), T.lignes("#1d1d1d", "#2c2c2c", 1), 1) }), B([2, 9, 10], [8, 12, 10.4], T.lueur("#f2f2f2")), B([9, 9, 10], [14, 12, 10.4], T.lueur("#f2f2f2")), B([2, 4, 10], [12, 7, 10.4], T.lueur("#f2f2f2"))],
  });

  // ───────────── outils et équipement ─────────────
  Object.assign(M, {
    lunettes: [B([0, 7, 6], [16, 9.5, 7.5], T.lignes(C.cuir, "#593620", 1, "u")), B([1.5, 4.5, 7.5], [7, 11, 10], T.cadre(T.metal(C.laiton), T.verre("#9fe3ff", 0.65), 1)), B([9, 4.5, 7.5], [14.5, 11, 10], T.cadre(T.metal(C.laiton), T.verre("#9fe3ff", 0.65), 1)), B([7, 7, 8], [9, 8.5, 9.5], metal(C.laitonF))],
    cle: tourner([
      B([7, 0, 7], [9, 7, 9], T.lignes(C.cuir, "#4a2c18", 1)),
      B([7.3, 7, 7.3], [8.7, 12, 8.7], metal(C.or)),
      ...tourner(roue({ c: [8, 14, 8], r: 2.6, ep: 2, dents: 8, long: 1.3, larg: 1, disque: T.metal(C.laiton), dent: T.metal(C.laitonF), cotes: 2 }), "x", 90, [8, 14, 8]),
      B([7.2, 13.2, 7.2], [8.8, 14.8, 8.8], T.uni("#2a2a2a")),
      B([5, 16, 7.2], [6.6, 19, 8.8], metal(C.laiton)), B([9.4, 16, 7.2], [11, 19, 8.8], metal(C.laiton)),
    ], "z", -35, [8, 9, 8]),
    "colle-forte": [B([5, 0, 5], [11, 10, 11], { tout: T.cadre(T.bruit("#f2f2ee"), T.bruit("#6fcf4f"), 2), haut: T.bruit("#f2f2ee") }), B([6.5, 10, 6.5], [9.5, 12, 9.5], T.bruit("#e0e0da")), B([7.3, 12, 7.3], [8.7, 15, 8.7], T.bruit("#6fcf4f"))],
    schematicannon: { pieces: [
      { boites: [B([0, 0, 0], [16, 5, 16], T.cadre(T.metal("#3c3c44"), T.pierre("#55555f"), 2)), B([0, 5, 0], [16, 6, 16], T.cadre(T.metal(C.or), null, 1))] },
      { boites: [...cylindre([8, 8, 8], 5, 4, T.metal("#4a4a54")), ...tourner([B([5.5, 8, 5.5], [10.5, 13, 20], T.cadre(T.metal("#3a3a42"), T.metal("#5a5a66"), 1)), B([5, 7.5, 18], [11, 13.5, 20], metal(C.or))], "x", -22, [8, 10, 8])], tourne: ["y", 0.5, [8, 8, 8]] },
    ] },
    "table-schemas": [B([1, 0, 1], [3, 10, 3], T.planches(C.boisF)), B([13, 0, 1], [15, 10, 3], T.planches(C.boisF)), B([1, 0, 13], [3, 12, 15], T.planches(C.boisF)), B([13, 0, 13], [15, 12, 15], T.planches(C.boisF)), ...tourner([B([0, 10, 0], [16, 12, 16], { tout: T.planches(C.planche), haut: T.cadre(T.planches(C.planche), T.grille("#a9c8f5", "#2f5fa8", 3), 2) })], "x", 12, [8, 11, 8])],
    "schema-vierge": feuille(T.cadre(T.uni("#e7ecf5"), T.bruit("#c9d6ea", 0.05), 1)),
    "schema-plume": [...feuille(T.cadre(T.uni("#e7ecf5"), T.grille("#a9c8f5", "#2f5fa8", 3), 1)), B([9, 1, 3], [10.5, 2, 15], T.bruit("#f4f4f4"), [["y", -30, [9.7, 1, 9]]]), B([8.5, 1, 11], [11, 1.8, 15], T.bruit("#dcdcdc"), [["y", -30, [9.7, 1, 9]]])],
    "bras-extensible": [B([7, 0, 7], [9, 5, 9], T.lignes(C.cuir, "#4a2c18", 1)), B([6, 5, 6], [10, 7, 10], metal(C.laiton)), B([7.3, 7, 7.3], [8.7, 13, 8.7], T.rayures(C.andesite, C.andesiteF, 1)), B([5.5, 13, 6.5], [10.5, 15, 9.5], metal(C.laiton)), B([5.5, 15, 7], [6.8, 18, 9], metal(C.laitonC)), B([9.2, 15, 7], [10.5, 18, 9], metal(C.laitonC))],
    "canon-patates": tourner([B([6, 0, 4], [10, 6, 8], T.planches(C.boisF)), B([5.5, 5, 2], [10.5, 10, 14], metal(C.cuivre)), B([6.5, 6, 14], [9.5, 9, 19], metal(C.cuivreF)), B([5, 4.5, 18], [11, 10.5, 19.5], metal(C.laiton)), B([7, 10, 5], [9, 12, 9], metal(C.andesite))], "y", 30),
    "baguette-symetrie": [B([7.3, 0, 7.3], [8.7, 11, 8.7], T.lignes(C.andesiteC, C.andesiteF, 1)), B([5.5, 11, 5.5], [10.5, 16, 10.5], T.verre("#a9f2ff", 0.5), [], { contour: false }), B([7, 12.5, 7], [9, 14.5, 9], T.lueur("#d8fbff")), B([6, 9, 6], [10, 11, 10], metal(C.or))],
    "reservoir-dorsal": [...cylindre([8, 8, 8], 5, 14, T.lignes(C.cuivre, C.cuivreF, 3)), B([4, 15, 4], [12, 17, 12], metal(C.cuivreF)), B([7, 17, 7], [9, 19, 9], metal(C.laiton)), B([2, 4, 8], [14, 6, 13.5], T.lignes(C.cuir, "#4a2c18", 1, "u")), B([2, 10, 8], [14, 12, 13.5], T.lignes(C.cuir, "#4a2c18", 1, "u"))],
    "casque-plongee": [B([2, 0, 2], [14, 13, 14], { tout: T.metal(C.cuivre), avant: T.cadre(T.metal(C.cuivre), T.verre("#9fd8ff", 0.55), 3) }), B([3, 13, 3], [13, 15, 13], metal(C.cuivreF)), B([1, 0, 1], [15, 2, 15], metal(C.laiton)), B([4, 4, 14], [12, 10, 15], T.cadre(T.metal(C.laiton), null, 1))],
    "bottes-plongee": [B([1, 0, 3], [7, 3, 14], metal(C.cuivreF)), B([1.5, 3, 7], [6.5, 11, 13], metal(C.cuivre)), B([9, 0, 3], [15, 3, 14], metal(C.cuivreF)), B([9.5, 3, 7], [14.5, 11, 13], metal(C.cuivre)), B([1, 10, 6.5], [7, 11.5, 13.5], metal(C.laiton)), B([9, 10, 6.5], [15, 11.5, 13.5], metal(C.laiton))],
    "filtre-liste": feuille(T.cadre(T.metal(C.andesite), T.grille(C.andesiteF, "#e9e3d3", 3), 1), 2),
    "filtre-attributs": feuille(T.cadre(T.metal(C.laiton), T.grille(C.laitonF, "#e9e3d3", 3), 1), 2),
    "presse-papiers": [B([2, 0, 1], [14, 1.5, 15], T.planches(C.boisF)), B([3, 1.5, 2], [13, 2, 14], T.lignes("#f2f0ea", "#b9c2cf", 1)), B([5, 1.5, 0.5], [11, 3, 3], metal(C.fer))],
  });

  // ───────────── composants ─────────────
  Object.assign(M, {
    "mecanisme-precision": [B([2, 0, 2], [14, 3, 14], T.cadre(T.metal(C.orF), T.metal(C.or), 1)), ...roue({ c: [6, 4, 6], r: 2.2, ep: 2, dents: 6, long: 1.2, larg: 1, disque: T.metal(C.laiton), cotes: 2 }), ...roue({ c: [10.5, 4, 10], r: 1.6, ep: 2, dents: 6, long: 1, larg: 1, disque: T.metal(C.fer), cotes: 2 }), B([9, 3, 4], [12, 4, 7], metal(C.cuivre))],
    "tube-electrons": [B([5.5, 0, 5.5], [10.5, 3, 10.5], metal(C.fer)), B([7, 4, 7], [9, 9, 9], T.lueur("#ff5f8f")), B([5, 3, 5], [11, 11, 11], T.verre("#ffd0e0", 0.22), [], { contour: false })],
    helice: { pieces: [{ boites: [B([6, 6, 6], [10, 10, 10], metal(C.andesite)), B([7, 7.3, 0], [9, 8.7, 6], metal(C.fer), [["z", 18, [8, 8, 3]]]), B([7, 7.3, 10], [9, 8.7, 16], metal(C.fer), [["z", -18, [8, 8, 13]]]), B([0, 7.3, 7], [6, 8.7, 9], metal(C.fer), [["x", -18, [3, 8, 8]]]), B([10, 7.3, 7], [16, 8.7, 9], metal(C.fer), [["x", 18, [13, 8, 8]]])], tourne: ["y", 6, [8, 8, 8]] }] },
    fouet: [B([7, 0, 7], [9, 16, 9], metal(C.andesite)), B([3, 0, 7.3], [4.4, 9, 8.7], metal(C.fer)), B([11.6, 0, 7.3], [13, 9, 8.7], metal(C.fer)), B([3, 0, 7.3], [13, 1.4, 8.7], metal(C.fer)), B([7.3, 0, 3], [8.7, 9, 4.4], metal(C.ferF)), B([7.3, 0, 11.6], [8.7, 9, 13], metal(C.ferF)), B([7.3, 0, 3], [8.7, 1.4, 13], metal(C.ferF))],
    "main-laiton": [B([4, 0, 6], [12, 7, 10], metal(C.laiton)), B([4, 7, 6.5], [6, 13, 9.5], metal(C.laitonC)), B([7, 7, 6.5], [9, 14, 9.5], metal(C.laitonC)), B([10, 7, 6.5], [12, 13, 9.5], metal(C.laitonC)), B([12, 2, 6.5], [15, 4, 9.5], metal(C.laitonC))],
  });

  // ───────────── trains ─────────────
  Object.assign(M, {
    "rail-train": [B([0, 0, 1], [16, 2, 4], T.planches(C.boisF)), B([0, 0, 6.5], [16, 2, 9.5], T.planches(C.boisF)), B([0, 0, 12], [16, 2, 15], T.planches(C.boisF)), B([3, 2, -2], [5, 4, 18], metal(C.ferF)), B([11, 2, -2], [13, 4, 18], metal(C.ferF))],
    station: [B([0, 0, 0], [16, 14, 16], { tout: casingT, avant: T.cadre(T.casing("#5d4f66", "#2f2a35", "#a693b4"), T.motif(T.uni("#1f1b25"), "fleche", "#ffd27f"), 4) }), B([2, 14, 2], [14, 16, 14], T.metal("#8a7a96"))],
    "signal-train": [B([6, 0, 6], [10, 12, 10], T.metal("#4a4452")), B([4, 12, 5], [12, 20, 11], T.metal("#2f2a35")), B([5.5, 16, 11], [10.5, 19, 11.6], T.lueur("#4dff6a")), B([5.5, 12.8, 11], [10.5, 15.5, 11.6], T.lueur("#ff4d40"))],
    "observateur-train": [B([0, 0, 0], [16, 4, 16], { tout: casingT, haut: T.motif(T.metal("#5d4f66"), "point", "#ff4d40") })],
    "commandes-train": [B([0, 0, 2], [16, 8, 14], casingT), B([2, 8, 3], [14, 10, 13], T.metal("#3c3442")), B([4, 10, 7], [5.5, 16, 8.5], metal(C.ferF)), B([3.5, 15, 6.5], [6, 17, 9], T.lueur("#ff4d40")), B([10.5, 10, 7], [12, 14, 8.5], metal(C.ferF)), B([10, 13.5, 6.5], [12.5, 15.5, 9], metal(C.laiton))],
    "horaire-train": feuille(T.cadre(T.uni("#5d4f66"), T.lignes("#f2efe6", "#c9c1b0", 1), 1)),
  });

  // ───────────── ingrédients vanilla (pour les recettes) ─────────────
  Object.assign(M, {
    "v:planche": plein(T.planches(C.planche)),
    "v:tronc-ecorce": plein({ tout: T.planches("#c7a26b", 6, "v"), haut: T.motif(T.bruit("#d8b47a"), "anneau", "#a8834e"), bas: T.motif(T.bruit("#d8b47a"), "anneau", "#a8834e") }),
    "v:baton": [B([7.3, 0, 7.3], [8.7, 16, 8.7], T.bruit("#8a6a3e"), [["z", -35, [8, 8, 8]]])],
    "v:lingot-fer": lingot(C.fer, "#f2f2f2"),
    "v:pepite-fer": pepites(C.fer),
    "v:lingot-or": lingot(C.or, "#fff1a0"),
    "v:pepite-or": pepites(C.or),
    "v:bloc-fer": plein(blocMetal(C.fer)),
    "v:bloc-cuivre": plein(blocMetal(C.cuivre)),
    "v:andesite": pierre("#8a8b88", 51),
    "v:pierre": pierre("#7d7d7d", 52),
    "v:pierre-lisse": plein(T.cadre(T.uni("#8f8f8f"), T.bruit("#a3a3a3", 0.04), 1)),
    "v:dalle-pierre": [B([0, 0, 0], [16, 8, 16], T.cadre(T.uni("#8f8f8f"), T.bruit("#a3a3a3", 0.05), 1))],
    "v:dalle-bois": [B([0, 0, 0], [16, 8, 16], T.planches(C.planche))],
    "v:verre": [B([0, 0, 0], [16, 16, 16], T.verre("#d6f0f7", 0.25), [], { contour: false })],
    "v:vitre": [B([0, 0, 7], [16, 16, 9], T.verre("#d6f0f7", 0.3), [], { contour: false })],
    "v:redstone": tas("#8a1d16", "#ff3b2e"),
    "v:torche-redstone": [B([7, 0, 7], [9, 10, 9], T.bruit("#8a6a3e")), B([6.5, 10, 6.5], [9.5, 13, 9.5], T.lueur("#ff3b2e"))],
    "v:levier": [B([4, 0, 3], [12, 3, 13], T.pierre("#7d7d7d")), B([7, 3, 7], [9, 12, 9], T.bruit("#8a6a3e"), [["x", 25, [8, 3, 8]]])],
    "v:comparateur": [B([0, 0, 0], [16, 2, 16], T.cadre(T.uni("#8f8f8f"), T.bruit("#a3a3a3", 0.04), 1)), B([3, 2, 3], [5, 6, 5], T.lueur("#ff3b2e")), B([11, 2, 3], [13, 6, 5], T.lueur("#ff3b2e")), B([7, 2, 11], [9, 6, 13], T.bruit("#6a2a22"))],
    "v:repeteur": [B([0, 0, 0], [16, 2, 16], T.cadre(T.uni("#8f8f8f"), T.bruit("#a3a3a3", 0.04), 1)), B([7, 2, 3], [9, 6, 5], T.lueur("#ff3b2e")), B([7, 2, 10], [9, 6, 12], T.lueur("#ff3b2e"))],
    "v:observateur": plein({ tout: T.pierre("#5f5f5f", 61), avant: T.motif(T.pierre("#5f5f5f", 62), "barres", "#3a3a3a"), arriere: T.motif(T.pierre("#5f5f5f", 63), "point", "#8a1d16") }),
    "v:piston": [B([0, 0, 0], [16, 12, 16], T.pierre("#7d7d7d", 64)), B([0, 12, 0], [16, 16, 16], T.planches(C.planche))],
    "v:boussole": [B([3, 0, 3], [13, 1.5, 13], T.cadran("#c9c9c9", "#c62828", "#7d7d7d"))],
    "v:algue-sechee": [B([6, 0, 2], [10, 1, 14], T.lignes("#3d5a2a", "#2e4520", 1))],
    "v:bloc-algue": plein(T.lignes("#3d5a2a", "#2e4520", 2)),
    "v:laine": plein(T.bruit("#eeeeee", 0.06)),
    "v:ficelle": [B([7.5, 0, 2], [8.5, 1, 14], T.bruit("#f2f2f2"), [["y", 30, [8, 0, 8]]]), B([4, 0, 7.5], [12, 1, 8.5], T.bruit("#e5e5e5"), [["y", 30, [8, 0, 8]]])],
    "v:cuir": [B([3, 0, 3], [13, 1.5, 13], T.bruit("#8a5a32", 0.12))],
    "v:tonneau": plein({ tout: T.planches("#8a6a3e", 7, "v"), haut: T.cadre(T.planches("#6b5030"), T.uni("#3a2c1a"), 3) }),
    "v:table-craft": plein({ tout: T.planches(C.planche), haut: T.grille("#6b5030", "#b48c5a", 5) }),
    "v:netherrack": pierre("#7a2a2a", 71),
    "v:barreaux-fer": [B([0, 0, 7], [16, 16, 9], T.grille(C.ferF, null, 4), [], { contour: false })],
    "v:papier": feuille(T.bruit("#f2f0ea", 0.03)),
    "v:sable": pierre("#dbcf9c", 72),
    "v:colorant-bleu": [B([5, 0, 5], [11, 5, 11], T.bruit("#2f4fd8", 0.1))],
    "v:plume": [B([7, 0, 2], [9, 1, 14], T.bruit("#f4f4f4"), [["y", -30, [8, 0, 8]]])],
    "v:slime": [B([4, 0, 4], [12, 7, 12], T.bruit("#7cc35b", 0.1)), B([5, 1, 11.5], [7, 3, 12], T.uni("#3a6a2a")), B([9, 1, 11.5], [11, 3, 12], T.uni("#3a6a2a"))],
    "v:quartz": cristal("#f1ece4"),
    "v:obsidienne": pierre("#24182f", 73),
    "v:ble": [B([7, 0, 7], [9, 10, 9], T.bruit("#c8a64a")), B([5, 8, 6], [11, 14, 10], T.bruit("#dcc06a", 0.15))],
    "v:seau-eau": [B([4, 0, 4], [12, 9, 12], { tout: T.metal("#c9c9c9"), haut: T.cadre(T.metal("#c9c9c9"), T.lueur(C.eau), 1) })],
    "v:seau-lave": [B([4, 0, 4], [12, 9, 12], { tout: T.metal("#c9c9c9"), haut: T.cadre(T.metal("#c9c9c9"), T.lueur("#ff7a1a"), 1) })],
    "v:baton-blaze": [B([7.3, 0, 7.3], [8.7, 16, 8.7], T.lueur(C.blaze), [["z", -35, [8, 8, 8]]])],
    "v:poudre-canon": tas("#5a5a5a"),
    "v:plaque-pression": [B([1, 0, 1], [15, 1.5, 15], T.metal("#c9c9c9"))],
    "v:bouton": [B([5, 0, 6], [11, 2, 10], T.pierre("#8f8f8f"))],
    "v:chaine": [B([7, 0, 7], [9, 16, 9], T.lignes("#3c3c48", "#6a6a78", 2))],
    "v:chaudron": [B([0, 3, 0], [16, 16, 2], metal("#4a4a52")), B([0, 3, 14], [16, 16, 16], metal("#4a4a52")), B([0, 3, 2], [2, 16, 14], metal("#4a4a52")), B([14, 3, 2], [16, 16, 14], metal("#4a4a52")), B([2, 3, 2], [14, 5, 14], metal("#3a3a42")), B([0, 0, 0], [4, 3, 4], metal("#3a3a42")), B([12, 0, 0], [16, 3, 4], metal("#3a3a42")), B([0, 0, 12], [4, 3, 16], metal("#3a3a42")), B([12, 0, 12], [16, 3, 16], metal("#3a3a42"))],
    "v:fer-brut": [B([3, 0, 4], [12, 6, 12], T.pierre("#d8b49a", 81)), B([5, 5, 5], [10, 9, 10], T.pierre("#b8907a", 82)), B([10, 1, 6], [14, 6, 10], T.pierre("#d8b49a", 83))],
    "v:or-brut": [B([3, 0, 4], [12, 6, 12], T.pierre(C.or, 84)), B([5, 5, 5], [10, 9, 10], T.pierre(C.orF, 85)), B([10, 1, 6], [14, 6, 10], T.pierre(C.or, 86))],
    "v:cuivre-brut": [B([3, 0, 4], [12, 6, 12], T.pierre(C.cuivre, 87)), B([5, 5, 5], [10, 9, 10], T.pierre(C.cuivreF, 88)), B([10, 1, 6], [14, 6, 10], T.pierre(C.cuivre, 89))],
    "v:distributeur": plein({ tout: T.pierre("#7d7d7d", 74), avant: T.trou(T.pierre("#7d7d7d", 75), 0.22) }),
    "v:livre": [B([3, 0, 2], [13, 3, 14], { tout: T.bruit("#8a4a2a"), cotes: T.lignes("#f2f0ea", "#d8d4c6", 1, "u") })],
    "v:coffre": plein({ tout: T.planches("#a06a2a"), avant: T.motif(T.planches("#a06a2a"), "point", "#c9c9c9") }),
    "v:bucheron": plein(T.planches("#6b5030")),
    "v:boule-neige": [B([5, 0, 5], [11, 6, 11], T.bruit("#f4f8ff", 0.04))],
    "v:miel": [B([4, 0, 4], [12, 10, 12], T.verre("#f4a82a", 0.65), [], { contour: false })],
    "v:chocolat": [B([3, 0, 4], [13, 2, 12], T.grille("#3e2414", "#5a361e", 3))],
    "v:lave": plein(T.lueur("#ff7a1a", 0.2)),
    "v:eau": plein(T.lueur(C.eau, 0.1)),
    "v:poisson": [B([3, 0, 6], [13, 4, 10], T.bruit("#7fa6c9"))],
    inconnu: plein(T.motif(T.uni("#3a3a48"), "point", "#ff00ff")),
  });

  // la scène d'en-tête : un grand engrenage qui en entraîne un petit
  M.heros = { pieces: [
    { boites: [...engrenage([8, 8, 8], true), arbreY(-6, 20)], tourne: ["y", 0.5, [8, 8, 8]] },
    { boites: [...engrenage([8 + 18.6, 8, 8]), B([8 + 18.6 - 2, -6, 6], [8 + 18.6 + 2, 20, 10], metal(C.andesite))], tourne: ["y", -1.25, [8 + 18.6, 8, 8], 0.39] },
    { boites: [B([8 + 18.6 - 4, -10, 4], [8 + 18.6 + 4, -6, 12], casingA), B([4, -10, 4], [12, -6, 12], casingA)] },
  ], lacet: 0.55, tangage: 0.42 };

  // le secret du wiki : un œuf de Pâques mécanique (cerclé de laiton, un engrenage sur le dessus)
  M["oeuf-mecanique"] = () => {
    const profil = [3, 4.6, 5.6, 6.2, 6.4, 6.3, 5.9, 5.2, 4.2, 2.8];
    const coquille = [];
    profil.forEach((r, i) => {
      const y = i * 1.6;
      const bande = i === 3 || i === 6;
      const t = bande ? metal(C.laiton) : T.bruit(i % 2 ? "#cfdcff" : "#e3ebff", 0.06);
      coquille.push(...cylindre([8, y + 0.8, 8], r, 1.7, t, "y", 3));
      if (bande) for (let k = 0; k < 8; k++) coquille.push(B([7.4, y + 0.3, 8 - r - 0.4], [8.6, y + 1.3, 8 - r + 0.6], metal(C.cuivre), [["y", k * 45, [8, 0, 8]]]));
    });
    return { pieces: [
      { boites: coquille },
      { boites: [...engrenage([8, 17.5, 8]), B([7, 15.5, 7], [9, 17, 9], metal(C.andesite))], tourne: ["y", 1.6, [8, 8, 8]] },
    ], lacet: 0.6, tangage: 0.35 };
  };
})();
