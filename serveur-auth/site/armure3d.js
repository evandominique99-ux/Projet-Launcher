/* Site SparnaCraft : « par-dessus l'armure », expliqué en 3D (moteur du wiki, wiki3d.js).
   Deux personnages Minecraft côte à côte, avec un casque et un plastron de fer, un chapeau et un sac
   à dos : à gauche comme d'habitude (le casque coupe le chapeau, le plastron avale le sac), à droite
   par-dessus l'armure (les cosmétiques 15 % plus grands, posés sur l'armure). Un bouton enlève
   l'armure pour comparer. window.expliquerArmure() ouvre la fenêtre. */
"use strict";
(() => {
  if (!window.WIKI3D) return;
  const { T, B } = WIKI3D;
  const M = WIKI3D.modeles;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const uni = (h) => T.uni(h);

  // Le moteur dessine un pixel de texture par unité : le personnage est donc à l'échelle du skin
  // (1 unité = 1 pixel), sinon le visage 8 × 8 se tasse en 4 × 4 et devient illisible.
  // Une « carte » : des lignes de lettres (du haut vers le bas), une couleur par lettre.
  const carte = (lignes, coul) => (i, j, nu, nv) => {
    const l = lignes[Math.min(lignes.length - 1, Math.floor((j * lignes.length) / nv))];
    return hex(coul[l[Math.min(l.length - 1, Math.floor((i * l.length) / nu))]]);
  };
  const C = {
    C: "#3d2616", c: "#4f321d", P: "#d19a72", p: "#b98260", W: "#f4f4f4", E: "#3858c8", N: "#a8714f", M: "#7a3e2c",
    T: "#2fa9b9", t: "#258d9b", L: "#5cc6d3", J: "#3b3a9e", j: "#2f2e86", S: "#4a4a52", s: "#5c5c66",
  };
  const VISAGE = carte(["CCCCCCCC", "CcCCCCcC", "CPPPPPPC", "PPPPPPPP", "PWEPPEWP", "PPPNNPPP", "PPMMMMPP", "PPPPPPPP"], C);
  const TETE_COTE = carte(["CCCCCCCC", "CCCCCCCc", "CCPPPPPP", "CPPPPPPP", "CPPPPPPP", "PPPPPPPP", "PPPPPPPP", "pPPPPPPp"], C);
  const TETE_DOS = carte(["CCCCCCCC", "CcCCCCcC", "CCCCCCCC", "CCCcCCCC", "CCCCCCCC", "CCCCCcCC", "CCCCCCCC", "pCCCCCCp"], C);
  const CHEVEUX = carte(["CCCCCCCC", "CcCCCCCC", "CCCCcCCC", "CCCCCCCC", "CCcCCCCC", "CCCCCCcC", "CCCCCCCC", "CCCCCCCC"], C);
  const TORSE = carte(["TTTPPTTT", "TTTTTTTT", "TTLTTTTT", "TTTTTTTT", "TTTTTTTT", "TTTTTLTT", "TTTTTTTT", "TTTTTTTT", "TTTTTTTT", "TTTTTTTT", "tttttttt", "tttttttt"], C);
  const DOS = carte(["TTTTTTTT", "TTTTTTTT", "TTTTTTTT", "TTTTTTTT", "TTTTTTTT", "TTTTTTTT", "TTTTTTTT", "TTTTTTTT", "TTTTTTTT", "TTTTTTTT", "tttttttt", "tttttttt"], C);
  const BRAS = carte(["TTTT", "TTTT", "TTTT", "tttt", "PPPP", "PPPP", "PPPP", "PPPP", "PPPP", "PPPP", "pPPp", "pppp"], C);
  const JAMBE = carte(["JJJJ", "JJJJ", "JJJJ", "JJJJ", "JJJJ", "JjJJ", "JJJJ", "JJJJ", "jjjj", "jjjj", "SSSS", "ssss"], C);

  // le fer, à la façon de l'armure du jeu : clair, une ligne plus sombre et quelques reflets
  const FER = { F: "#d9dee4", f: "#c3c9d1", R: "#f4f6f8", O: "#9aa2ad" };
  const fer = (i, j, nu, nv) => hex(FER[(i + j * 3) % 11 === 0 ? "R" : j === nv - 1 ? "O" : (i * 7 + j * 5) % 13 === 0 ? "f" : "F"]);
  const VIOLET = "#7a52e0";

  /** Le personnage (1 unité = 1 pixel du skin), son armure de fer et deux cosmétiques. */
  function personnage(armure, dessus) {
    const b = [
      // tête 8 × 8 × 8, corps 8 × 12 × 4, bras et jambes 4 × 12 × 4 (comme un skin Minecraft)
      B([-4, 24, -4], [4, 32, 4], { avant: VISAGE, cotes: TETE_COTE, arriere: TETE_DOS, haut: CHEVEUX, bas: uni(C.P) }),
      B([-4, 12, -2], [4, 24, 2], { avant: TORSE, arriere: DOS, cotes: DOS, haut: uni(C.T), bas: uni(C.t) }),
      B([-8, 12, -2], [-4, 24, 2], { tout: BRAS, haut: uni(C.T), bas: uni(C.p) }),
      B([4, 12, -2], [8, 24, 2], { tout: BRAS, haut: uni(C.T), bas: uni(C.p) }),
      B([-4, 0, -2], [0, 12, 2], { tout: JAMBE, haut: uni(C.J), bas: uni(C.s) }),
      B([0, 0, -2], [4, 12, 2], { tout: JAMBE, haut: uni(C.J), bas: uni(C.s) }),
    ];
    if (armure) {
      // le casque : une coque un peu plus grande que la tête (dessus, nuque, côtés, bandeau du front)
      const e = 0.7;
      b.push(B([-4 - e, 32, -4 - e], [4 + e, 32 + e, 4 + e], fer));
      b.push(B([-4 - e, 25, -4 - e], [4 + e, 32, -4 + 0.2], fer));
      b.push(B([-4 - e, 26, -4 + 0.2], [-4 + 0.2, 32, 4 + e], fer), B([4 - 0.2, 26, -4 + 0.2], [4 + e, 32, 4 + e], fer));
      b.push(B([-4 + 0.2, 30, 4 - 0.2], [4 - 0.2, 32, 4 + e], fer));
      // le plastron (le torse et le haut des bras) : il recouvre ce qui est collé au corps
      b.push(B([-4 - e, 11.4, -2 - e], [4 + e, 24 + e, 2 + e], fer));
      b.push(B([-8 - e, 17, -2 - e], [-4 - e, 24 + e, 2 + e], fer), B([4 + e, 17, -2 - e], [8 + e, 24 + e, 2 + e], fer));
    }
    // Par-dessus l'armure : chapeau et sac 15 % plus grands, posés sur le casque et le plastron.
    // Sinon, à leur taille normale, le casque traverse le chapeau et le plastron avale les bretelles.
    const k = dessus ? 1.15 : 1;
    const haut = armure ? 32.7 : 32;
    // le haut-de-forme : un bord, une calotte, un ruban doré
    const yb = dessus ? haut + 0.05 : 31.4;
    const ch = (x1, y1, z1, x2, y2, z2) => [[x1 * k, yb + y1 * k, z1 * k], [x2 * k, yb + y2 * k, z2 * k]];
    b.push(B(...ch(-6, 0, -6, 6, 1, 6), { tout: uni("#6a44cc"), haut: uni(VIOLET) }));
    b.push(B(...ch(-3.5, 1, -3.5, 3.5, 7, 3.5), { tout: uni("#8e6cff"), haut: uni("#a88bff") }));
    b.push(B(...ch(-3.55, 1, -3.55, 3.55, 2.4, 3.55), uni("#ffd166"), [], { contour: false }));
    // le sac à dos et ses bretelles
    const dos = dessus && armure ? -2 - 0.75 : -2;
    const avant = dessus && armure ? 2 + 0.75 : 2;
    const ep = dessus ? 3 * k : 2.2;
    b.push(B([-3.4 * k, 13, dos - ep], [3.4 * k, 13 + 9.5 * k, dos], { tout: T.bruit("#8a5a30", 0.1), arriere: T.bruit("#a06a38", 0.08) }));
    b.push(B([-2.4 * k, 14, dos - ep - 1], [2.4 * k, 18 * k, dos - ep], { tout: uni("#6a4424") }));
    for (const x of [-2.6, 1.4]) {
      b.push(B([x * k, 13.5, avant], [(x + 1.2) * k, 24.2, avant + 0.3], uni("#5a3a1e"), [], { contour: false }));
      b.push(B([x * k, 24, dos], [(x + 1.2) * k, 24.3 + (dessus && armure ? 0.75 : 0), avant], uni("#5a3a1e"), [], { contour: false }));
    }
    return { pieces: [{ boites: b }], lacet: 2.55, tangage: 0.2, zoom: 1.08 };
  }
  for (const a of [true, false]) for (const d of [true, false]) M[`armure-${a ? "avec" : "sans"}-${d ? "dessus" : "sous"}`] = personnage(a, d);

  window.expliquerArmure = () => {
    const voile = el("div", "armure-explication");
    const boite = el("div", "armure-boite");
    boite.setAttribute("role", "dialog");
    boite.setAttribute("aria-label", "Par-dessus l'armure : ce qui change");
    const fermer = el("button", "armure-fermer", "✕");
    fermer.type = "button";
    fermer.setAttribute("aria-label", "Fermer");
    boite.append(fermer, el("h2", null, "Par-dessus l'armure : ce qui change"), el("p", "sous", "Tourne les personnages à la souris. À gauche, comme d'habitude ; à droite, avec l'interrupteur allumé."));
    const scenes = el("div", "armure-scenes");
    const vues = [];
    for (const [d, titre, legende] of [
      [false, "Normal", "À leur taille normale, le casque traverse le chapeau et le plastron cache les bretelles du sac."],
      [true, "Par-dessus l'armure", "Chapeau, masque et objet de dos grandissent de 15 % et se posent sur le casque et le plastron."],
    ]) {
      const f = el("figure", "armure-scene" + (d ? " dessus" : ""));
      const t = el("canvas");
      t.width = 300;
      t.height = 360;
      f.append(t, el("b", null, titre), el("figcaption", null, legende));
      scenes.append(f);
      vues.push([d, t]);
    }
    let armure = true;
    const bascule = el("button", "bouton petit secondaire", "Enlever l'armure");
    bascule.type = "button";
    bascule.addEventListener("click", () => {
      armure = !armure;
      bascule.textContent = armure ? "Enlever l'armure" : "Remettre l'armure";
      for (const [d, v] of vues) v.changer(`armure-${armure ? "avec" : "sans"}-${d ? "dessus" : "sous"}`);
    });
    const points = el("ul", "armure-points");
    for (const t of [
      "Sans armure, la différence est légère : tes cosmétiques ont juste l'air un peu plus grands.",
      "Ça marche en jeu avec Horizon, où les cosmétiques sont de vrais modèles 3D. Les cosmétiques dessinés sur le skin (jeu sans mod) ne changent pas.",
      "Le choix est gardé sur ton compte serveur : le même sur le site, dans le launcher et sur tous tes PC.",
    ])
      points.append(el("li", null, t));
    boite.append(scenes, el("p", "armure-actions"), points);
    boite.querySelector(".armure-actions").append(bascule);
    voile.append(boite);
    const quitter = () => {
      for (const [, v] of vues) v.arreter && v.arreter();
      voile.remove();
      document.removeEventListener("keydown", esc);
    };
    const esc = (e) => e.key === "Escape" && quitter();
    fermer.addEventListener("click", quitter);
    voile.addEventListener("click", (e) => e.target === voile && quitter());
    document.addEventListener("keydown", esc);
    document.body.append(voile);
    // les vues se créent une fois la fenêtre à l'écran (le moteur lit la taille de la toile)
    for (const v of vues) v[1] = new WIKI3D.Vue(v[1], `armure-avec-${v[0] ? "dessus" : "sous"}`, { auto: !(typeof calme === "function" && calme()), glisser: true, zoom: 1 });
    fermer.focus();
  };
  // le lien du launcher ou d'un article (…?aide=armure) ouvre l'explication, connecté ou non
  const depuisLien = () => {
    if (!/[?&]aide=armure\b/.test(location.hash) || document.querySelector(".armure-explication")) return;
    setTimeout(() => window.expliquerArmure(), 350);
  };
  addEventListener("hashchange", depuisLien);
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", depuisLien);
  else depuisLien();})();
