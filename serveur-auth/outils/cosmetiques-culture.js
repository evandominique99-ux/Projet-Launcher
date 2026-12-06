// Cosmétiques « culture » : l'histoire, les mythes, l'art, et des clins d'œil à la pop culture.

/** Le sac du livreur : fond et bordure de chaque couleur, et son petit lapin (lignes v 2 à 7, colonnes u 1 à 6). */
const SAC_LIVREUR = { vert: ["#2BB673", "#1B7F4E"], orange: ["#F08A24", "#B85E0C"], bleu: ["#3F6FD8", "#23448F"] };
const LAPIN_LIVREUR = [".X..X.", ".X..X.", "XXXXXX", "X.XX.X", "XXXXXX", ".XXXX."];
// Les personnages d'œuvres protégées (mangas, films, jeux) ne sont pas nommés ni copiés : ce sont
// des hommages (« Chapeau de paille du pirate »…), sans logo ni nom de marque.
//
// Même format que generer-cosmetiques.js : capes face(u, v) ; chapeaux et masques dessin(face, u, v)
// sur le calque de la tête (sur le devant : les yeux de Steve sont en v = 4, la bouche en v = 6) ;
// ailes dessin(u, v), u = 0 au bout de l'aile, u = 9 contre le dos. Les sacs, carquois et fourreaux
// sont des « ailes » : dessinés sur les élytres, ils se portent dans le dos.
"use strict";

const { deTravers, sangle, eclair, eclairCote } = require("./formes");

module.exports = ({ C, hex, mel, sombre, degrade, bruit, motif, borne, cote, tour, COTES, plume, membrane, os, papillon }) => {
  const sur = (lignes) => motif(lignes, 0, 0);

  // ───────────────────────── Capes ─────────────────────────
  const capes = [
    {
      id: "napoleon", nom: "Cape de Napoléon", rarete: "legendaire", acces: "points", categorie: "Histoire",
      description: "Le manteau impérial : velours bleu, abeilles d'or et bordure brodée. Austerlitz te va bien.",
      face: (u, v) => {
        if (u === 0 || u === 9 || v === 15) return C("#E3B341");
        if (u === 1 || u === 8) return C("#B98A22");
        if (((u + 1) % 3 === 0 && v % 4 === 2) || (u % 3 === 0 && v % 4 === 0 && v > 0)) return C("#FFD45C");
        return degrade([[0, "#1F3C8F"], [1, "#0E1F55"]], v / 15);
      },
    },
    {
      id: "toge-cesar", nom: "Toge de César", rarete: "epique", acces: "points", categorie: "Histoire",
      description: "La pourpre impériale de Rome et sa bande d'or. Veni, vidi, vici.",
      face: (u, v) => (u === 7 || u === 8 ? C("#E8C35A") : mel("#6A1B4D", "#4A0E35", (v + bruit(u, v, 81) * 3) / 18)),
    },
    {
      id: "dracula", nom: "Cape de Dracula", rarete: "epique", acces: "points", categorie: "Légendes",
      description: "Noire comme la nuit de Transylvanie, avec son grand col doublé de rouge.",
      face: (u, v) => {
        if (v <= 1) return u <= 1 || u >= 8 ? C("#B0141E") : C("#7A0A12");
        if (v === 2 && (u === 0 || u === 9)) return C("#B0141E");
        return mel("#0B0B10", "#17141C", bruit(u, v, 82) * 0.8);
      },
    },
    {
      id: "justicier", nom: "Cape du justicier nocturne", rarete: "epique", acces: "points", categorie: "Clins d'œil",
      description: "Pour veiller sur la ville depuis les toits, une chauve-souris dans le dos.",
      face: (u, v) => {
        const chauve = sur(["..........", "..........", "..........", "..........", "..........", "#........#", "##.#..#.##", "##########", ".########.", "..##..##..", "...#..#..."]);
        if (chauve(u, v)) return C("#0A0A0C");
        if (v >= 5 && v <= 10) return C("#F2D04A");
        return degrade([[0, "#2A2D35"], [1, "#15171C"]], v / 15);
      },
    },
    {
      id: "heros-volant", nom: "Cape du héros volant", rarete: "rare", acces: "points", categorie: "Clins d'œil",
      description: "Rouge vif, longue, parfaite pour voler plus vite qu'une flèche.",
      face: (u, v) => (v === 15 ? C("#8E0F14") : mel("#E3262E", "#B5161D", Math.abs(u - 4.5) / 6 + v / 40)),
    },
    {
      id: "viking", nom: "Cape viking", rarete: "rare", acces: "points", categorie: "Histoire",
      description: "Laine teinte et col de fourrure, avec des runes cousues au bas.",
      face: (u, v) => {
        if (v <= 2) return mel("#8D6E52", "#C9AE8C", bruit(u, v, 83));
        if (v >= 12 && v <= 13 && (u + v) % 3 === 0) return C("#E8D7A6");
        if (v === 11 || v === 14) return C("#3E2A1B");
        return mel("#7A2E22", "#5C2018", bruit(u, v, 84) * 0.6);
      },
    },
    {
      id: "samourai", nom: "Haori du samouraï", rarete: "epique", acces: "points", categorie: "Japon",
      description: "Indigo profond et le blason de la famille, un cercle blanc dans le dos.",
      face: (u, v) => {
        const d = Math.hypot(u - 4.5, v - 5);
        if (d < 2.6 && d > 1.6) return C("#F5F1E6");
        if (d < 0.9) return C("#F5F1E6");
        if (v === 15) return C("#F5F1E6");
        return mel("#1D2A4D", "#141D38", bruit(u, v, 85) * 0.5);
      },
    },
    {
      id: "pharaon", nom: "Cape du pharaon", rarete: "legendaire", acces: "loterie", categorie: "Égypte",
      description: "Rayures d'or et de lapis-lazuli, comme les trésors des tombes de la Vallée des Rois.",
      face: (u, v) => (v === 0 || v === 15 ? C("#2B3A8F") : Math.floor(v / 2) % 2 ? C("#1F4FB8") : C("#E8B738")),
    },
    {
      id: "moine", nom: "Bure du moine guerrier", rarete: "rare", acces: "points", categorie: "Clins d'œil",
      description: "La simple bure brune d'un maître qui sent la force autour de lui.",
      face: (u, v) => (u === 4 || u === 5 ? mel("#5A4330", "#4A3626", v / 15) : mel("#7A5C40", "#5E4630", bruit(u, v, 86) * 0.4 + v / 40)),
    },
    {
      id: "merlin", nom: "Cape de Merlin", rarete: "epique", acces: "points", categorie: "Légendes",
      description: "Le manteau de l'enchanteur de la Table ronde, semé d'étoiles et d'une lune.",
      face: (u, v) => {
        if ((u - 6) ** 2 + (v - 4) ** 2 < 3.2 && (u - 6.9) ** 2 + (v - 3.4) ** 2 > 2.2) return C("#F7E9A0");
        if (bruit(u, v, 87) > 0.9) return C("#FFF6C8");
        return degrade([[0, "#2B2A8C"], [1, "#16154F"]], v / 15);
      },
    },
    {
      id: "tricolore", nom: "Cape tricolore", rarete: "commun", acces: "libre", categorie: "Drapeaux",
      description: "Bleu, blanc, rouge : pour les grands jours.",
      face: (u) => C(u < 3 ? "#1F3C99" : u < 7 ? "#F5F5F5" : "#E1262E"),
    },
    {
      id: "nuit-etoilee", nom: "La Nuit étoilée", rarete: "legendaire", acces: "points", categorie: "Art",
      description: "Les tourbillons du ciel de Van Gogh, son village et son cyprès.",
      face: (u, v) => {
        if (u <= 1 && v >= 6) return v % 2 ? C("#1B2B1A") : C("#273D22");
        if ((u - 7) ** 2 + (v - 2) ** 2 < 2) return C("#F7D560");
        if (v >= 12) return (u + v) % 3 === 0 ? C("#F2C94C") : C("#1E2D5C");
        const s = Math.sin(Math.hypot(u - 5, v - 6) * 1.6 - Math.atan2(v - 6, u - 5) * 2);
        return s > 0.5 ? C("#9FC4F0") : s > 0 ? C("#3F6FC4") : C("#20367A");
      },
    },
    {
      id: "grande-vague", nom: "La Grande Vague", rarete: "epique", acces: "loterie", categorie: "Art",
      description: "La vague d'Hokusai qui se dresse au large de Kanagawa, écume en griffes.",
      face: (u, v) => {
        const crete = 6 + Math.sin(u * 0.8) * 2.5;
        if (Math.abs(v - crete) < 0.7) return C("#F4F1E4");
        if (v > crete) return (u + v) % 4 === 0 ? C("#8FB4D6") : degrade([[0, "#2B5C99"], [1, "#16335E"]], (v - crete) / 9);
        return v < 2 ? C("#E8DCC0") : C("#D9CBA8");
      },
    },
  ];

  // ───────────────────────── Chapeaux ─────────────────────────
  const chapeaux = [
    {
      id: "laurier", nom: "Couronne de laurier", rarete: "rare", acces: "points", categorie: "Histoire",
      description: "Les feuilles d'or des vainqueurs et des empereurs, de César à Napoléon.",
      dessin: (f, u, v) => (cote(f) && v === 2 ? (tour(f, u) % 2 ? C("#E3C05A") : C("#B8922E")) : cote(f) && v === 1 && tour(f, u) % 2 === 0 ? C("#F2D27A") : null),
    },
    {
      id: "bicorne", nom: "Bicorne de l'Empereur", rarete: "legendaire", acces: "points", categorie: "Histoire",
      description: "Le célèbre chapeau noir de Napoléon, avec sa cocarde bleu-blanc-rouge.",
      dessin: (f, u, v) => {
        if (f === "dessus") return C("#141418");
        if (f === "droite" && v <= 2 && u >= 2 && u <= 5) return [C("#1F3C99"), C("#F5F5F5"), C("#E1262E")][Math.min(2, Math.abs(u - 3.5) | 0)];
        if (cote(f) && v <= 1) return C("#141418");
        if (cote(f) && v === 2) return C("#C9A24B");
        return null;
      },
    },
    {
      id: "paille", nom: "Chapeau de paille du pirate", rarete: "epique", acces: "points", categorie: "Clins d'œil",
      description: "Un chapeau de paille tressée, bien enfoncé sur la tête, et son ruban rouge : celui de quelqu'un qui veut devenir roi des pirates.",
      // en vrai volume : la calotte ronde enfoncée jusqu'au front, le grand bord à hauteur des sourcils
      forme3d: (vx) => {
        const paille = (x, y, z) => ((x * 3 + z * 5 + y) % 7 === 0 ? "#C9A04A" : (x + z + y) % 3 === 0 ? "#D9B45C" : "#EBCB78");
        // le grand bord, un peu plus clair dessous, et son bord tressé
        vx.rond(6, 7.6, (x, z, d) => (d > 6.8 ? "#D9B45C" : paille(x, 6, z)), 1, 0, 0, 4.2);
        // la calotte ronde, du front jusqu'au-dessus de la tête
        for (const [y, r] of [[6, 5.2], [7, 5.2], [8, 5.1], [9, 4.8], [10, 4.2], [11, 3.2]]) vx.rond(y, r, (x, z) => paille(x, y, z), 1, 0, 0, y <= 8 ? 4.2 : 0);
        // le ruban rouge, tout autour de la calotte, juste au-dessus du bord
        vx.rond(7, 5.25, (x, z) => ((x + z) % 4 === 0 ? "#B71C1C" : "#D32F2F"), 1, 0, 0, 4.4);
      },
    },
    {
      id: "sherlock", nom: "Casquette de Sherlock", rarete: "rare", acces: "points", categorie: "Littérature",
      description: "Le deerstalker en tweed du plus grand détective de Baker Street. Élémentaire.",
      dessin: (f, u, v) => {
        const tweed = (a, b) => ((a + b) % 2 ? C("#8A6A44") : (a % 3 === 0 ? C("#5E4630") : C("#7A5C3A")));
        if (f === "dessus") return tweed(u, v);
        if (cote(f) && v <= 2) return tweed(tour(f, u), v);
        if ((f === "droite" || f === "gauche") && v >= 3 && v <= 4 && u >= 3 && u <= 4) return C("#5E4630");
        return null;
      },
    },
    {
      id: "sombrero", nom: "Sombrero", rarete: "commun", acces: "libre", categorie: "Monde",
      description: "Paille tressée et galon brodé de toutes les couleurs. ¡Olé!",
      dessin: (f, u, v) => {
        if (f === "dessus") return (u + v) % 2 ? C("#E8C780") : C("#D7B064");
        if (cote(f) && v <= 1) return C("#D7B064");
        if (cote(f) && v === 2) return C(["#E53935", "#43A047", "#FDD835", "#1E88E5"][tour(f, u) % 4]);
        return null;
      },
    },
    {
      id: "casque-viking", nom: "Casque viking", rarete: "rare", acces: "points", categorie: "Histoire",
      description: "Le fer martelé et les cornes blanches des guerriers du Nord.",
      dessin: (f, u, v) => {
        const fer = mel("#8D949C", "#5F666E", bruit(u + COTES.indexOf(f) * 7, v, 89));
        if (f === "dessus") return u === 3 || u === 4 ? C("#C9A24B") : fer;
        if ((f === "droite" || f === "gauche") && v <= 2 && (u === 3 || u === 4)) return v === 0 ? C("#FFFFFF") : C("#EDE6D3");
        if (cote(f) && v <= 2) return v === 2 ? C("#C9A24B") : fer;
        if (f === "devant" && v >= 3 && v <= 5 && (u === 3 || u === 4)) return fer;
        return null;
      },
    },
    {
      id: "cowboy", nom: "Chapeau de cowboy", rarete: "commun", acces: "libre", categorie: "Monde",
      description: "Cuir marron et cordon : prêt pour le Far West.",
      dessin: (f, u, v) => {
        if (f === "dessus") return u === 3 || u === 4 ? C("#5C3A1E") : C("#7A4E2A");
        if (cote(f) && v <= 1) return C("#7A4E2A");
        if (cote(f) && v === 2) return tour(f, u) % 4 === 0 ? C("#E3C05A") : C("#3E2412");
        return null;
      },
    },
    {
      id: "nemes", nom: "Némès de Toutânkhamon", rarete: "legendaire", acces: "loterie", categorie: "Égypte",
      description: "La coiffe rayée d'or et de bleu des pharaons, et son cobra sur le front.",
      dessin: (f, u, v) => {
        const raye = (b) => (b % 2 ? C("#1F4FB8") : C("#E8B738"));
        if (f === "dessus") return raye(u);
        if (f === "devant") return v <= 1 ? (u >= 3 && u <= 4 ? C("#E8B738") : raye(v)) : (u === 0 || u === 7) && v <= 7 ? raye(v) : null;
        if (cote(f)) return v <= 7 ? raye(v) : null;
        return null;
      },
    },
    {
      id: "kabuto", nom: "Kabuto du samouraï", rarete: "epique", acces: "points", categorie: "Japon",
      description: "Le casque laqué noir et son croissant d'or, symbole du rang.",
      dessin: (f, u, v) => {
        if (f === "dessus") return (u + v) % 2 ? C("#1B1B1F") : C("#26262C");
        if (f === "devant" && v <= 1) return (u >= 1 && u <= 6 && v === 0) || u === 0 || u === 7 ? C("#E8B738") : C("#1B1B1F");
        if (cote(f) && v <= 3) return v === 3 ? C("#7A1D1D") : C("#1B1B1F");
        return null;
      },
    },
    {
      id: "turban", nom: "Turban du sultan", rarete: "rare", acces: "points", categorie: "Monde",
      description: "Soie blanche enroulée, et un rubis au milieu du front.",
      dessin: (f, u, v) => {
        if (f === "dessus") return (u + v) % 3 === 0 ? C("#E6E1D3") : C("#F7F4EA");
        if (f === "devant" && v === 1 && (u === 3 || u === 4)) return C("#C2185B");
        if (f === "devant" && v === 0 && (u === 3 || u === 4)) return C("#FFFFFF");
        if (cote(f) && v <= 2) return (tour(f, u) + v) % 3 === 0 ? C("#E6E1D3") : C("#F7F4EA");
        return null;
      },
    },
    {
      id: "haut-de-forme", nom: "Haut-de-forme du magicien", rarete: "rare", acces: "points", categorie: "Spectacle",
      description: "Noir et soyeux, avec un ruban rouge. Un lapin dedans ? Peut-être.",
      dessin: (f, u, v) => {
        if (f === "dessus") return C("#141418");
        if (cote(f) && v <= 1) return C("#141418");
        if (cote(f) && v === 2) return C("#B71C1C");
        return null;
      },
    },
    {
      id: "beret", nom: "Béret", rarete: "commun", acces: "libre", categorie: "Monde",
      description: "Le béret noir, légèrement penché. Baguette non fournie.",
      dessin: (f, u, v) => {
        if (f === "dessus") return u === 3 && v === 3 ? C("#3A3A40") : C("#1E1E22");
        if (f === "gauche" && v <= 1) return C("#1E1E22");
        if (cote(f) && v === 0) return C("#1E1E22");
        return null;
      },
    },
    {
      id: "legionnaire", nom: "Casque de légionnaire", rarete: "epique", acces: "points", categorie: "Histoire",
      description: "Le casque de bronze des légions romaines, et son cimier rouge.",
      dessin: (f, u, v) => {
        if (f === "dessus") return u === 3 || u === 4 ? C("#C62828") : C("#B8862B");
        if (cote(f) && v <= 2) return v === 2 ? C("#8C6420") : C("#C9963A");
        if ((f === "droite" || f === "gauche") && v >= 3 && v <= 6 && u >= 5) return C("#B8862B");
        if (f === "arriere" && v >= 3 && v <= 4) return C("#B8862B");
        return null;
      },
    },
    {
      id: "toque", nom: "Toque du chef", rarete: "commun", acces: "libre", categorie: "Métiers",
      description: "Toute blanche, bien plissée : la cuisine est ouverte.",
      dessin: (f, u, v) => {
        if (f === "dessus") return (u + v) % 2 ? C("#FFFFFF") : C("#EDEDED");
        if (cote(f) && v <= 2) return tour(f, u) % 2 ? C("#FFFFFF") : C("#E6E6E6");
        return null;
      },
    },
  ];

  // ───────────────────────── Masques ─────────────────────────
  // Surtout sur le devant ; par-dessus le chapeau (sauf sous un casque qui couvre le visage).
  const flanc = (f) => f === "droite" || f === "gauche";
  // la branche d'une paire de lunettes, de la monture jusqu'à l'oreille, des deux côtés : sur la joue
  // droite u va de la nuque (0) au visage (7), sur la gauche c'est l'inverse (u = 0 près du visage)
  const branche = (f, u) => (f === "droite" && u >= 3) || (f === "gauche" && u <= 4);
  // les drapeaux du maquillage du supporter, en 3 × 3 pixels (rangées du haut vers le bas)
  const B = "#FFFFFF", R = "#D62828", V = "#1E8C45", J = "#F7C31A", N = "#141414", O = "#F28C1E", BL = "#1E3FA8", CI = "#6CACE4";
  const rayV = (a, b, c) => [[a, b, c], [a, b, c], [a, b, c]];
  const rayH = (a, b, c) => [[a, a, a], [b, b, b], [c, c, c]];
  const DRAPEAUX = [
    { id: "france", nom: "France", d: rayV(BL, B, R) },
    { id: "italie", nom: "Italie", d: rayV(V, B, R) },
    { id: "belgique", nom: "Belgique", d: rayV(N, J, R) },
    { id: "irlande", nom: "Irlande", d: rayV(V, B, O) },
    { id: "cote-ivoire", nom: "Côte d'Ivoire", d: rayV(O, B, V) },
    { id: "cameroun", nom: "Cameroun", d: [[V, R, J], [V, J, J], [V, R, J]] },
    { id: "senegal", nom: "Sénégal", d: [[V, J, R], [V, V, R], [V, J, R]] },
    { id: "mexique", nom: "Mexique", d: [[V, B, R], [V, "#8A5A2B", R], [V, B, R]] },
    { id: "allemagne", nom: "Allemagne", d: rayH(N, R, J) },
    { id: "pays-bas", nom: "Pays-Bas", d: rayH(R, B, BL) },
    { id: "russie", nom: "Russie", d: rayH(B, BL, R) },
    { id: "espagne", nom: "Espagne", d: rayH(R, J, R) },
    { id: "argentine", nom: "Argentine", d: [[CI, CI, CI], [B, J, B], [CI, CI, CI]] },
    { id: "ukraine", nom: "Ukraine", d: [[BL, BL, BL], [BL, BL, BL], [J, J, J]] },
    { id: "pologne", nom: "Pologne", d: [[B, B, B], [B, B, B], [R, R, R]] },
    { id: "portugal", nom: "Portugal", d: [[V, R, R], [V, J, R], [V, R, R]] },
    { id: "bresil", nom: "Brésil", d: [[V, J, V], [J, BL, J], [V, J, V]] },
    { id: "japon", nom: "Japon", d: [[B, B, B], [B, R, B], [B, B, B]] },
    { id: "suisse", nom: "Suisse", d: [[R, B, R], [B, B, B], [R, B, R]] },
    { id: "maroc", nom: "Maroc", d: [[R, R, R], [R, V, R], [R, R, R]] },
    { id: "algerie", nom: "Algérie", d: [[V, B, B], [V, R, B], [V, B, B]] },
    { id: "tunisie", nom: "Tunisie", d: [[R, R, R], [R, B, R], [R, R, R]] },
    { id: "canada", nom: "Canada", d: [[R, B, R], [R, R, R], [R, B, R]] },
    { id: "royaume-uni", nom: "Royaume-Uni", d: [[BL, R, BL], [R, R, R], [BL, R, BL]] },
  ];
  const masques = [
    {
      id: "venitien", nom: "Masque vénitien", rarete: "epique", acces: "points", categorie: "Carnaval",
      description: "Or, velours et arabesques : le carnaval de Venise rien que pour toi.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return null; // les yeux
        if (v === 3 || v === 4 || (v === 5 && (u <= 2 || u >= 5))) return (u + v) % 3 === 0 ? C("#FFF1B0") : C("#D9A62E");
        if (v === 2 && (u === 0 || u === 7)) return C("#7B1FA2");
        return null;
      },
    },
    {
      id: "conspirateur", nom: "Masque du conspirateur", rarete: "rare", acces: "points", categorie: "Histoire",
      description: "Le visage blanc souriant de Guy Fawkes, l'homme de la Conspiration des poudres de 1605.",
      dessin: (f, u, v) => {
        if (f !== "devant" || v < 2) return null;
        if (v === 3 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#1A1A1A"); // sourcils
        if (v === 4 && (u === 1 || u === 6)) return C("#2A2A2A");
        if (v === 6 && u >= 1 && u <= 6) return u === 1 || u === 6 ? C("#1A1A1A") : C("#3A3A3A"); // moustache
        if (v === 7 && (u === 3 || u === 4)) return C("#1A1A1A");
        return (u + v) % 4 === 0 ? C("#E8DFD0") : C("#F5EEE3");
      },
    },
    {
      id: "ninja", nom: "Masque de ninja", rarete: "commun", acces: "libre", categorie: "Japon",
      description: "Un tissu noir noué sur le bas du visage : on ne voit que ton regard.",
      // seulement le bas du visage, du nez au menton, et le tour des joues
      dessin: (f, u, v) => ((f === "devant" || f === "droite" || f === "gauche") && v >= 5 ? (v === 5 && f === "devant" && (u === 0 || u === 7) ? null : C("#141418")) : null),
    },
    {
      id: "hockey", nom: "Masque de gardien de hockey", rarete: "rare", acces: "points", categorie: "Clins d'œil",
      description: "Blanc, troué, et un peu inquiétant un vendredi 13 au bord d'un lac.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#141414");
        if ((v === 6 || v === 2) && u % 2 === 1) return C("#3A3A3A");
        if ((u === 3 || u === 4) && v >= 1 && v <= 3) return C("#C62828");
        return C("#EEEBE3");
      },
    },
    {
      id: "kitsune", nom: "Masque de kitsune", rarete: "epique", acces: "points", categorie: "Japon",
      description: "Le renard blanc des sanctuaires, et ses marques rouges.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return u === 2 || u === 5 ? C("#141414") : C("#D32F2F");
        if (v === 0 && (u === 0 || u === 7)) return C("#D32F2F");
        if (v === 6 && (u === 3 || u === 4)) return C("#141414");
        if ((v === 2 || v === 3) && (u === 3 || u === 4)) return C("#D32F2F");
        return C("#FAF7F0");
      },
    },
    {
      id: "oni", nom: "Masque d'oni", rarete: "epique", acces: "points", categorie: "Japon",
      description: "Le démon rouge des légendes japonaises, crocs et sourcils froncés.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 3 && u >= 1 && u <= 6) return C("#1A1A1A");
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#FFD54F");
        if (v === 6 && u >= 1 && u <= 6) return u === 1 || u === 6 ? C("#FFFFFF") : C("#4A0B0B");
        if (v === 7 && (u === 2 || u === 5)) return C("#FFFFFF");
        return mel("#C62828", "#8E1515", bruit(u, v, 90) * 0.6);
      },
    },
    {
      id: "peste", nom: "Masque de médecin de peste", rarete: "legendaire", acces: "points", categorie: "Histoire",
      description: "Le long bec et les verres ronds des médecins de Venise, au XVIIᵉ siècle.",
      dessin: (f, u, v) => {
        if (f === "devant") {
          if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return u === 1 || u === 6 ? C("#2B2B2B") : C("#9AD0E8");
          if (v >= 5 && u >= 2 && u <= 5) return v === 7 ? C("#2B2B2B") : C("#3E3A33");
          if (v >= 3) return C("#4A453D");
          return null;
        }
        if ((f === "droite" || f === "gauche") && v >= 3 && v <= 6) return C("#3E3A33");
        return null;
      },
    },
    {
      id: "luchador", nom: "Masque de luchador", rarete: "rare", acces: "points", categorie: "Sport",
      description: "Les couleurs flamboyantes des catcheurs de la lucha libre mexicaine.",
      dessin: (f, u, v) => {
        if (f === "dessous") return null;
        if (f === "devant") {
          if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#FFFFFF");
          if (v === 6 && u >= 2 && u <= 5) return C("#FFFFFF");
          if ((v === 3 || v === 5) && (u <= 1 || u >= 6)) return C("#FDD835");
          return u === 3 || u === 4 ? C("#FDD835") : C("#1565C0");
        }
        if (f === "dessus") return u === 3 || u === 4 ? C("#FDD835") : C("#1565C0");
        return v % 3 === 1 ? C("#FDD835") : C("#1565C0");
      },
    },
    {
      id: "masque-or", nom: "Masque d'or du pharaon", rarete: "mythique", acces: "loterie", categorie: "Égypte",
      description: "Le visage d'or massif et de lapis-lazuli du roi enfant. Le trésor des trésors.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return u === 2 || u === 5 ? C("#0D1A3A") : C("#FFFFFF");
        if (v === 3 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#1F4FB8");
        if (v === 7 && (u === 3 || u === 4)) return C("#1F4FB8");
        return (u + v) % 4 === 0 ? C("#FFE8A0") : C("#E8B738");
      },
    },
    {
      id: "masque-gaz", nom: "Masque à gaz", rarete: "rare", acces: "points", categorie: "Histoire",
      description: "Caoutchouc, verres ronds et filtre : souvenir des tranchées de 1914.",
      dessin: (f, u, v) => {
        if (f === "devant") {
          if (v >= 3 && v <= 5 && ((u >= 1 && u <= 2) || (u >= 5 && u <= 6))) return v === 4 ? C("#B7D3C4") : C("#3A3F36");
          if (v >= 6 && u >= 2 && u <= 5) return v === 7 ? C("#2B2E27") : C("#6B6F5C");
          if (v >= 2) return C("#4F5545");
          return null;
        }
        if ((f === "droite" || f === "gauche") && v >= 3 && v <= 6) return v === 4 ? C("#2B2E27") : C("#4F5545");
        if (f === "arriere" && v === 4) return C("#2B2E27");
        return null;
      },
    },
    {
      id: "lunettes-soleil", nom: "Lunettes de soleil", rarete: "commun", acces: "libre", categorie: "Quotidien",
      description: "Verres noirs et monture fine. La classe, tout simplement.",
      dessin: (f, u, v) => {
        if (f === "devant" && v === 4) return u === 3 || u === 4 ? C("#2B2B2B") : C("#0E0E10");
        if (f === "devant" && v === 3 && u !== 3 && u !== 4) return C("#2B2B2B");
        if (flanc(f) && v === 4 && branche(f, u)) return C("#2B2B2B");
        return null;
      },
    },
    {
      id: "moustache", nom: "Moustache surréaliste", rarete: "rare", acces: "points", categorie: "Art",
      description: "Fine, cirée et dressée vers le ciel, comme celle de Dalí.",
      dessin: (f, u, v) => (f === "devant" && ((v === 6 && u >= 1 && u <= 6) || (v === 5 && (u === 0 || u === 7))) ? C("#1A120B") : null),
    },
    {
      id: "loup-justicier", nom: "Loup du justicier masqué", rarete: "commun", acces: "libre", categorie: "Clins d'œil",
      description: "Un bandeau noir sur les yeux, et le reste est un mystère.",
      dessin: (f, u, v) => {
        if (f === "devant" && v === 4) return u === 1 || u === 2 || u === 5 || u === 6 ? null : C("#111114");
        if (f === "devant" && v === 3) return C("#111114");
        if (cote(f) && v === 3) return C("#111114");
        return null;
      },
    },
    {
      id: "cache-oeil", nom: "Cache-œil du pirate", rarete: "commun", acces: "libre", categorie: "Aventure",
      description: "Un bandeau noir et son cuir sur l'œil gauche. Arrr !",
      dessin: (f, u, v) => {
        if (f === "devant") return (u === 5 || u === 6) && v === 4 ? C("#141414") : (v === 3 && u >= 4) || (v === 2 && u <= 3) ? C("#2A2A2A") : null;
        if (f === "gauche" && v === 3) return C("#2A2A2A");
        if (f === "droite" && v === 2) return C("#2A2A2A");
        if (f === "arriere" && (v === 2 || v === 3)) return C("#2A2A2A");
        return null;
      },
    },

    // ── Braquages et grande ville (clins d'œil aux jeux de gangsters en monde ouvert) ──
    {
      id: "cagoule-braqueur", nom: "Cagoule du braqueur", rarete: "commun", acces: "libre", categorie: "Braquages",
      description: "Laine noire, trois trous, et un fourgon blindé qui passe au coin de la rue.",
      dessin: (f, u, v) => {
        if (f === "dessous") return null;
        if (f === "devant" && v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return null;
        if (f === "devant" && v === 6 && (u === 3 || u === 4)) return null;
        return mel("#1B1B1F", "#2A2A30", bruit(u, v, 201) * 0.9);
      },
    },
    {
      id: "clown-casse", nom: "Masque de clown du casse", rarete: "rare", acces: "points", categorie: "Braquages",
      description: "Le sourire peint de la bande qui fait sauter le coffre de la banque.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 4 && (u === 2 || u === 5)) return C("#101010");
        if (v === 3 && (u === 2 || u === 5)) return C("#1E5BD8");
        if (v === 5 && (u === 3 || u === 4)) return C("#E01B24");
        if (v === 6 && u >= 1 && u <= 6) return C("#C4151D");
        if (v === 5 && (u === 1 || u === 6)) return C("#C4151D");
        if (v <= 1 && (u <= 1 || u >= 6)) return C("#FF6F00");
        return C("#F4F1EA");
      },
    },
    {
      id: "cochon-casse", nom: "Masque de cochon du braquage", rarete: "epique", acces: "loterie", categorie: "Braquages",
      description: "Le masque en caoutchouc le plus célèbre des braqueurs de jeu vidéo. Groin compris.",
      dessin: (f, u, v) => {
        if (f === "dessous") return null;
        if (f === "devant") {
          if (v === 3 && (u === 1 || u === 6)) return C("#141414");
          if (v >= 5 && v <= 6 && u >= 2 && u <= 5) return v === 5 && (u === 3 || u === 4) ? C("#7A2E3A") : C("#E07A8C");
          if (v === 7 && u >= 2 && u <= 5) return C("#B94F63");
          return mel("#F4A6B4", "#EE93A4", bruit(u, v, 202) * 0.6);
        }
        if (f === "dessus" && (v <= 1) && (u <= 1 || u >= 6)) return C("#D9768A");
        return mel("#F4A6B4", "#EE93A4", bruit(u, v, 203) * 0.6);
      },
    },
    {
      id: "aviateurs-neon", nom: "Aviateurs de la côte néon", rarete: "rare", acces: "points", categorie: "Braquages",
      description: "Années 80, palmiers, chemise à fleurs et coucher de soleil rose sur l'océan.",
      dessin: (f, u, v) => {
        if (f === "devant" && v === 4) return u === 3 || u === 4 ? C("#E8C35A") : degrade([[0, "#FF4FA3"], [1, "#7B2FF7"]], u / 7);
        if (f === "devant" && v === 3 && u !== 3 && u !== 4) return C("#E8C35A");
        if (f === "devant" && v === 5 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#5B1FB8");
        if (flanc(f) && v === 4 && branche(f, u)) return C("#E8C35A");
        return null;
      },
    },
    {
      id: "bandana-quartier", nom: "Bandana vert du quartier", rarete: "commun", acces: "libre", categorie: "Braquages",
      description: "Les couleurs de ta rue, de ta famille, de Grove… euh, de ton quartier.",
      dessin: (f, u, v) => {
        // une rangée de moins qu'avant : le bandana part sous le nez, les yeux restent bien visibles
        if (f === "dessus" || f === "dessous" || v < 6) return null;
        if (f === "arriere" && v === 6 && (u === 3 || u === 4)) return C("#1E7A33");
        if (f === "arriere") return null;
        return (u + v) % 3 === 0 ? C("#E9F5EC") : C("#2E9E46");
      },
    },
    {
      id: "lunettes-cavale", nom: "Lunettes de la cavale", rarete: "legendaire", acces: "points", categorie: "Braquages",
      description: "Pour un couple en fuite sous le soleil de l'État le plus fou du Sud. La suite tant attendue.",
      dessin: (f, u, v) => {
        if (f === "devant" && (v === 3 || v === 4) && u !== 3 && u !== 4) {
          if (v === 3 && (u === 0 || u === 7)) return C("#FF8A3D");
          return degrade([[0, "#FF5E8A"], [1, "#FFB347"]], (v - 3) * 0.6 + (u % 4) / 8);
        }
        if (f === "devant" && v === 4 && (u === 3 || u === 4)) return C("#F2C14E");
        if (f === "devant" && v === 5 && (u === 1 || u === 6)) return C("#E0457B");
        if (flanc(f) && v === 3 && branche(f, u)) return C("#F2C14E");
        return null;
      },
    },
    {
      id: "gardien-jeu", nom: "Masque du gardien du jeu", rarete: "epique", acces: "points", categorie: "Séries",
      description: "Noir, lisse, un cercle blanc dessus. Lumière rouge, lumière verte…",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        const d = Math.hypot(u - 3.5, v - 3.8);
        if (d >= 1.6 && d <= 2.5) return C("#F5F5F5");
        return v % 2 === 0 && u === 6 ? C("#2C2C30") : C("#121214");
      },
    },
    {
      id: "fabrique", nom: "Masque du braqueur de la fabrique", rarete: "rare", acces: "points", categorie: "Séries",
      description: "Combinaison rouge et visage du peintre à moustache : le plus grand casse de la monnaie.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return u === 2 || u === 5 ? C("#141414") : C("#FFFFFF");
        if (v === 3 && (u === 0 || u === 3 || u === 4 || u === 7)) return C("#2A1A10");
        if (v === 6 && u >= 1 && u <= 6) return C("#1A100A");
        if (v === 5 && (u === 0 || u === 7)) return C("#1A100A");
        if (v === 7 && (u === 3 || u === 4)) return C("#B23A3A");
        return (u + v) % 4 === 0 ? C("#E8C7A8") : C("#F1D6BB");
      },
    },

    // ── L'histoire du monde ──
    {
      id: "agamemnon", nom: "Masque d'Agamemnon", rarete: "legendaire", acces: "points", categorie: "Grèce antique",
      description: "La feuille d'or martelée trouvée à Mycènes, il y a plus de 3 500 ans.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#8C6414");
        if (v === 3 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#B88A22");
        if (v >= 6 && (u + v) % 2 === 0) return C("#A57A1C");
        return mel("#F2C94C", "#D9A62E", bruit(u, v, 204));
      },
    },
    {
      id: "theatre-grec", nom: "Masque du théâtre grec", rarete: "rare", acces: "points", categorie: "Grèce antique",
      description: "Le masque de la comédie, sourire jusqu'aux oreilles, sur la scène d'Épidaure.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#1A1A1A");
        if (v === 3 && (u === 0 || u === 3 || u === 4 || u === 7)) return C("#7A6A55");
        if (v === 6 && u >= 2 && u <= 5) return C("#1A1A1A");
        if (v === 5 && (u === 1 || u === 6)) return C("#1A1A1A");
        return (u + v) % 5 === 0 ? C("#E6DDC8") : C("#F3EDDD");
      },
    },
    {
      id: "azteque", nom: "Masque de turquoise aztèque", rarete: "epique", acces: "points", categorie: "Mésoamérique",
      description: "Une mosaïque de turquoise, de nacre et de coquillage offerte aux dieux de Tenochtitlan.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return u === 2 || u === 5 ? C("#141414") : C("#F7F3E8");
        if (v === 6 && u >= 2 && u <= 5) return u % 2 === 0 ? C("#FFFFFF") : C("#D8D2C4");
        if (v === 5 && (u === 3 || u === 4)) return C("#B23A2A");
        return mel("#1FA6A0", "#0D7A86", bruit(u, v, 205));
      },
    },
    {
      id: "masque-fer", nom: "Masque de fer", rarete: "legendaire", acces: "loterie", categorie: "France",
      description: "Le prisonnier mystère de Louis XIV, enfermé à la Bastille sans que personne ne voie son visage.",
      dessin: (f, u, v) => {
        if (f === "dessus" || f === "dessous") return null;
        if (f === "devant") {
          if (v === 4 && u !== 3 && u !== 4) return C("#141416");
          if (v === 6 && u >= 2 && u <= 5) return u % 2 === 0 ? C("#141416") : C("#5E6168");
          if ((u === 0 || u === 7) && v % 3 === 1) return C("#B8BCC4");
          return mel("#6E727A", "#585C63", bruit(u, v, 206));
        }
        if (flanc(f) && v >= 2 && v <= 6) return v === 4 ? C("#3A3C40") : mel("#6E727A", "#585C63", bruit(u, v, 207));
        if (f === "arriere" && v === 4) return C("#3A3C40");
        return null;
      },
    },
    {
      id: "menpo", nom: "Menpo de samouraï", rarete: "rare", acces: "points", categorie: "Japon",
      description: "Le demi-masque laqué qui protégeait le bas du visage des guerriers, avec sa moustache de fer.",
      dessin: (f, u, v) => {
        // il part sous le nez (les yeux restent visibles) : la moustache de fer, puis les dents
        if (v < 6 || f === "dessus" || f === "dessous" || f === "arriere") return null;
        if (f === "devant" && v === 6 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#1A1A1A");
        if (f === "devant" && v === 7 && u >= 2 && u <= 5) return C("#F2EEE5");
        return mel("#8E1B1B", "#5E0F0F", bruit(u, v, 208) * 0.7);
      },
    },
    {
      id: "calavera", nom: "Maquillage du jour des morts", rarete: "epique", acces: "points", categorie: "Mexique",
      description: "La calavera de la fête des morts : fleurs, couleurs et sourire éternel.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v >= 3 && v <= 5 && ((u >= 1 && u <= 2) || (u >= 5 && u <= 6))) return v === 4 && (u === 2 || u === 5) ? C("#E53965") : C("#141414");
        if (v === 6 && u >= 1 && u <= 6) return u % 2 === 0 ? C("#141414") : C("#FFFFFF");
        if (v === 5 && (u === 3 || u === 4)) return C("#141414");
        if (v === 1 && (u === 3 || u === 4)) return C("#F4B400");
        if (v === 0 && (u === 2 || u === 5)) return C("#E53965");
        return C("#F7F4EE");
      },
    },
    {
      id: "punu", nom: "Masque punu", rarete: "rare", acces: "points", categorie: "Afrique",
      description: "Le visage blanc et serein des masques du Gabon, symbole des ancêtres.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#3A2A1E");
        if (v === 3 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#141414");
        if (v === 1 && u >= 2 && u <= 5) return C("#B23A2A");
        if (v === 6 && (u === 3 || u === 4)) return C("#B23A2A");
        return (u + v) % 4 === 0 ? C("#E9E2D4") : C("#F6F1E7");
      },
    },

    // ── Au pays : la France ──
    {
      id: "moustache-gauloise", nom: "Moustache du Gaulois", rarete: "commun", acces: "libre", categorie: "France",
      description: "Longue, tombante et rousse. Le ciel ne nous tombera pas sur la tête !",
      // posée sur la bouche du skin (rangée 6), et les deux pointes qui tombent de chaque côté du menton
      dessin: (f, u, v) => (f === "devant" && ((v === 6 && u >= 1 && u <= 6) || (v === 7 && (u <= 1 || u >= 6))) ? (v === 6 && (u === 3 || u === 4) ? C("#C46E1E") : C("#D9822B")) : null),
      relief: (vx) => {
        // les longues pointes qui pendent sous le menton
        for (const x of [-5, 4]) vx.boite(x, -2, 4, x + 1, 0, 5, "#C46E1E");
      },
    },
    {
      id: "mime", nom: "Maquillage du mime", rarete: "rare", acces: "points", categorie: "France",
      description: "Visage blanc, sourcils noirs et larme dessinée : les boulevards de Paris en silence.",
      dessin: (f, u, v) => {
        if (f !== "devant") return null;
        if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return null;
        if (v === 2 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#141414");
        if (v === 5 && u === 6) return C("#141414");
        if (v === 6 && (u === 3 || u === 4)) return C("#C4151D");
        return C("#FAFAF7");
      },
    },
    {
      id: "supporter-bleu", nom: "Maquillage du supporter", rarete: "commun", acces: "libre", categorie: "France",
      description: "Le drapeau peint sur les deux joues, pour encourager ton équipe : 24 pays au choix, de la France au Japon en passant par le Brésil.",
      // chaque pays : son drapeau en 3 × 3 pixels, peint sur chaque joue (sous les yeux)
      styles: DRAPEAUX,
      dessin: (f, u, v, s) => {
        if (f !== "devant" || v < 5) return null;
        const d = (s && s.d) || DRAPEAUX[0].d;
        const col = u <= 2 ? u : u >= 5 ? u - 5 : -1;
        if (col < 0) return null;
        return C(d[v - 5][col]);
      },
    },

    // ── Films et sagas (hommages, sans nom ni logo) ──
    {
      id: "soldat-empire", nom: "Casque du soldat de l'Empire", rarete: "epique", acces: "points", categorie: "Films",
      description: "Blanc immaculé, et une visée… perfectible.",
      dessin: (f, u, v) => {
        if (f === "dessous") return null;
        if (f === "devant") {
          if ((v === 3 || v === 4) && ((u >= 1 && u <= 2) || (u >= 5 && u <= 6))) return C("#141414");
          if (v === 6 && u >= 2 && u <= 5) return u === 2 || u === 5 ? C("#141414") : C("#6E6E78");
          if (v === 5 && (u === 3 || u === 4)) return C("#9AA0AA");
        }
        if (flanc(f) && v === 5) return C("#3A3A42");
        return C("#F4F4F2");
      },
    },
    {
      id: "chasseur-primes", nom: "Casque du chasseur de primes", rarete: "legendaire", acces: "points", categorie: "Séries",
      description: "Un métal que rien ne transperce, et une visière en T. C'est la voie.",
      dessin: (f, u, v) => {
        if (f === "dessous") return null;
        if (f === "devant" && ((v === 3 && u >= 1 && u <= 6) || (v >= 4 && v <= 6 && (u === 3 || u === 4)))) return C("#0C0C10");
        return mel("#C9CED6", "#9AA0AA", bruit(u, v, 209));
      },
    },
    {
      id: "fantome-hurlant", nom: "Masque du fantôme hurlant", rarete: "rare", acces: "points", categorie: "Films",
      description: "Un visage blanc étiré, une capuche noire, et le téléphone qui sonne…",
      dessin: (f, u, v) => {
        if (f === "dessous") return null;
        if (f === "devant") {
          if (v <= 0 || u === 0 || u === 7) return C("#0C0C0E");
          if ((v >= 2 && v <= 4) && (u === 2 || u === 5)) return C("#0C0C0E");
          if (v >= 5 && v <= 7 && (u === 3 || u === 4)) return C("#0C0C0E");
          return C("#F6F6F4");
        }
        return mel("#0C0C0E", "#1C1C20", bruit(u, v, 210));
      },
    },
    {
      id: "lunettes-matrice", nom: "Lunettes de la matrice", rarete: "rare", acces: "points", categorie: "Films",
      description: "Petits verres ovales et noirs. Pilule bleue ou pilule rouge ?",
      dessin: (f, u, v) => {
        if (f === "devant" && v === 4) return u === 0 || u === 7 ? null : u === 3 || u === 4 ? C("#3A3A3A") : C("#050507");
        if (flanc(f) && v === 4 && branche(f, u)) return C("#3A3A3A");
        return null;
      },
    },
    {
      id: "lunettes-sorcier", nom: "Lunettes rondes du jeune sorcier", rarete: "commun", acces: "libre", categorie: "Films",
      description: "Monture ronde et cicatrice en éclair. Ta lettre est arrivée par hibou.",
      dessin: (f, u, v) => {
        if (f !== "devant" && !flanc(f)) return null;
        if (flanc(f)) return v === 4 && branche(f, u) ? C("#1A1A1A") : null;
        if ((v === 3 || v === 5) && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#1A1A1A");
        if (v === 4 && (u === 0 || u === 3 || u === 4 || u === 7)) return C("#1A1A1A");
        if ((v === 0 && u === 5) || (v === 1 && u === 4)) return C("#B0413E");
        return null;
      },
    },
    {
      id: "homme-fer", nom: "Masque de l'homme de fer", rarete: "legendaire", acces: "points", categorie: "Super-héros",
      description: "Armure rouge et plaque d'or, et des yeux qui brillent. Génie, milliardaire, et cubique.",
      dessin: (f, u, v) => {
        if (f === "dessous") return null;
        if (f === "devant") {
          if (v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return C("#D8F6FF");
          if (v === 6 && u >= 2 && u <= 5) return C("#A07A1C");
          if (v >= 2 && u >= 1 && u <= 6) return C("#E8B738");
        }
        return mel("#B3121B", "#8A0D14", bruit(u, v, 211) * 0.7);
      },
    },
    {
      id: "bandeau-tortue", nom: "Bandeau de la tortue d'égout", rarete: "commun", acces: "libre", categorie: "Séries",
      description: "Bleu, noué derrière la tête, pour le plus calme des quatre frères ninjas.",
      dessin: (f, u, v) => {
        if (f === "dessus" || f === "dessous" || v < 3 || v > 4) return null;
        if (f === "devant" && v === 4 && (u === 1 || u === 2 || u === 5 || u === 6)) return null;
        return C("#1E5BD8");
      },
    },
  ];

  // ───────────────────────── Dans le dos : sacs, armes, boucliers… et ailes ─────────────────────────
  // « dos(f, u, v) » dessine sur le calque du corps (la « veste » du skin) : arriere 8 × 12 (le dos),
  // devant 8 × 12 (les bretelles sur la poitrine), droite / gauche 4 × 12, dessus 8 × 4 (les épaules,
  // v = 0 côté dos). Ça se voit en jeu sans mod, même sans élytres.
  // Les vraies ailes gardent « dessin(u, v) » (texture d'élytres) : repliées sur le dos, ouvertes
  // quand le joueur porte des élytres.
  const dosF = (f) => f === "arriere";
  const disque = (u, v, cx, cy, r) => Math.hypot(u - cx, v - cy) <= r;
  /** Le pixel (u, v) est-il à moins de w du segment a → b ? */
  const trait = (u, v, [ax, ay], [bx, by], w) => {
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(u - (ax + t * dx), v - (ay + t * dy)) <= w;
  };
  /** Les bretelles d'un sac : sur les épaules et sur la poitrine. */
  const bretelles = (f, u, v, c, bas = 7) => ((f === "devant" && (u === 1 || u === 6) && v <= bas) || (f === "dessus" && (u === 1 || u === 6)) ? C(c) : null);
  /** Une sangle en travers de la poitrine (épée, carquois, bouclier portés en bandoulière). */
  const bandouliere = (f, u, v, c) => ((f === "devant" && Math.abs(u - v * 0.6 - 0.5) < 0.6 && v <= 11) || (f === "dessus" && u === 0) ? C(c) : null);

  const ailes = [
    // ── Un chapeau de paille dans le dos, retenu par sa cordelette ──
    {
      id: "paille-dos", nom: "Chapeau de paille dans le dos", rarete: "rare", acces: "points", categorie: "Clins d'œil",
      description: "Le chapeau de paille tressée et son ruban rouge, rejeté dans le dos et retenu par une cordelette autour du cou : pour quand le soleil se cache.",
      forme3d: (vx) => {
        const paille = (x, y, z) => ((x * 3 + y * 5 + z) % 7 === 0 ? "#C9A04A" : (x + y + z) % 3 === 0 ? "#D9B45C" : "#EBCB78");
        const cx = -0.5, cy = 6.5;
        for (let x = -8; x <= 7; x++)
          for (let y = -1; y <= 14; y++) {
            const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
            // le grand bord, à plat contre le dos, et son bord tressé
            if (d <= 6.6) vx.mettre(x, y, -3, d > 5.9 ? "#D9B45C" : paille(x, y, -3));
            // la calotte ronde qui dépasse vers l'arrière, avec le ruban rouge à sa base
            if (d <= 4.4) vx.mettre(x, y, -4, d > 3.6 ? ((x + y) % 4 === 0 ? "#B71C1C" : "#D32F2F") : paille(x, y, -4));
            if (d <= 3.8) vx.mettre(x, y, -5, paille(x, y, -5));
            if (d <= 3.2) vx.mettre(x, y, -6, paille(x, y, -6));
            if (d <= 2) vx.mettre(x, y, -7, paille(x, y, -7));
          }
        // la cordelette : du haut du bord, par-dessus les épaules, jusqu'au cou
        for (const x of [-3, 2]) {
          for (let z = -2; z <= 1; z++) vx.mettre(x, 12, z, "#8D6E63");
          for (let y = 9; y <= 12; y++) vx.mettre(x + (x < 0 ? Math.floor((12 - y) / 2) : -Math.floor((12 - y) / 2)), y, 2, "#8D6E63");
        }
      },
    },
    // ── Sacs ──
    {
      id: "sac-aventurier", nom: "Sac à dos de l'aventurier", rarete: "commun", acces: "libre", categorie: "Sacs",
      description: "Cuir, boucles et une couverture roulée dessus : prêt pour le voyage.",
      dos: (f, u, v) => {
        if (!dosF(f)) return bretelles(f, u, v, "#4A3020");
        if (v <= 1) return (u + v) % 2 ? C("#5C7A3A") : C("#4A6630");
        if (u < 1 || u > 6 || v > 10) return null;
        if (v === 2 || u === 1 || u === 6 || v === 10) return C("#4A3020");
        if (v === 5 && (u === 3 || u === 4)) return C("#E3B341");
        return mel("#8A5A34", "#6E4626", bruit(u, v, 91));
      },
    },
    {
      id: "sac-parachute", nom: "Sac du parachutiste", rarete: "rare", acces: "points", categorie: "Sacs",
      description: "Saute du bus volant, ouvre le parachute, atterris en beauté : le sac des battle royales.",
      dos: (f, u, v) => {
        if (!dosF(f)) return bretelles(f, u, v, "#2B2B33", 9);
        if (u < 1 || u > 6 || v < 1 || v > 10) return null;
        if (u === 1 || u === 6 || v === 1 || v === 10) return C("#2B2B33");
        if (v === 4) return C("#FDD835");
        if (v === 8 && (u === 3 || u === 4)) return C("#E0E0E0");
        return mel("#7E57C2", "#5E35B1", v / 10);
      },
    },
    {
      id: "sac-randonnee", nom: "Sac de randonnée", rarete: "rare", acces: "points", categorie: "Sacs",
      description: "Grand, orange vif, avec son tapis de sol roulé et sa gourde sur le côté.",
      dos: (f, u, v) => {
        if (f === "gauche" && v >= 5 && v <= 8 && u >= 2) return v === 5 ? C("#1E88E5") : C("#90CAF9"); // la gourde
        if (!dosF(f)) return bretelles(f, u, v, "#37474F", 9);
        if (v >= 10) return (u + v) % 2 ? C("#26A69A") : C("#00897B"); // le tapis roulé
        if (u < 1 || u > 6) return null;
        if (v === 0 || u === 1 || u === 6) return C("#BF360C");
        if (v === 3) return C("#37474F");
        if (v === 6 && u >= 2 && u <= 5) return C("#FF8A65");
        return mel("#FF7043", "#F4511E", bruit(u, v, 140));
      },
    },
    {
      id: "cartable", nom: "Cartable d'écolier", rarete: "commun", acces: "libre", categorie: "Quotidien",
      description: "Bleu, carré, avec sa bande qui brille dans les phares. La rentrée, c'est maintenant.",
      dos: (f, u, v) => {
        if (!dosF(f)) return bretelles(f, u, v, "#1A237E");
        if (u < 1 || u > 6 || v < 1 || v > 9) return null;
        if (v === 1 || v === 9 || u === 1 || u === 6) return C("#1A237E");
        if (v === 4) return C("#E0E0E0");
        if (v === 6 && (u === 3 || u === 4)) return C("#FDD835");
        return C("#3949AB");
      },
    },
    {
      id: "sac-livreur", nom: "Sac du livreur", rarete: "rare", acces: "points", categorie: "Quotidien",
      description: "Le gros cube isotherme et son petit lapin pressé : ta pizza arrive chaude, même à l'autre bout de la carte.",
      styles: [
        { id: "vert", nom: "Vert" },
        { id: "orange", nom: "Orange" },
        { id: "bleu", nom: "Bleu" },
      ],
      stylesCouleur: true,
      dos: (f, u, v, s) => {
        const [fond, bord] = SAC_LIVREUR[(s && s.id) || "vert"] || SAC_LIVREUR.vert;
        if (f === "devant") return bretelles(f, u, v, "#212121", 8);
        if (f === "dessus") return v <= 1 ? C(fond) : bretelles(f, u, v, "#212121");
        if ((f === "droite" || f === "gauche") && v <= 8) return v === 0 || v === 8 ? C(bord) : C(fond);
        if (!dosF(f) || v > 8) return null;
        if (v === 0 || v === 8 || u === 0 || u === 7) return C(bord);
        if (LAPIN_LIVREUR[v - 2] && LAPIN_LIVREUR[v - 2][u - 1] === "X") return C("#FFFFFF");
        return C(fond);
      },
    },
    {
      id: "jetpack", nom: "Jetpack", rarete: "legendaire", acces: "points", categorie: "Tech",
      description: "Deux réservoirs chromés et des flammes en bas : décollage immédiat.",
      dos: (f, u, v) => {
        if (!dosF(f)) return bretelles(f, u, v, "#3A3F45");
        if (u === 0 || u === 7 || u === 3 || u === 4) return v >= 2 && v <= 8 && (u === 3 || u === 4) ? C("#3A3F45") : null;
        if (v <= 8) return v === 0 ? C("#6B737C") : v % 4 === 2 ? C("#D94A2B") : mel("#E3E8ED", "#9AA4AE", (u % 3) / 2);
        if (v === 9) return C("#3A3F45");
        return v === 10 ? C("#FFB74D") : C("#FF5722");
      },
    },
    {
      id: "bouteilles-plongee", nom: "Bouteilles de plongée", rarete: "rare", acces: "points", categorie: "Sport",
      description: "Deux bouteilles jaunes et leurs robinets : de quoi explorer les temples sous-marins.",
      dos: (f, u, v) => {
        if (f === "dessus" && v <= 1 && (u === 2 || u === 5)) return C("#9E9E9E");
        if (!dosF(f)) return bretelles(f, u, v, "#212121", 9);
        if (u === 0 || u === 7 || u === 3 || u === 4) return null;
        if (v === 0) return C("#757575");
        if (v === 11) return null;
        return v === 4 ? C("#212121") : mel("#FFEB3B", "#FBC02D", (u % 3) / 2);
      },
    },
    {
      id: "coffre-dos", nom: "Coffre de l'aventurier", rarete: "rare", acces: "points", categorie: "Sacs",
      description: "Un coffre en bois sanglé dans le dos : ton inventaire te suit partout.",
      dos: (f, u, v) => {
        if (f === "devant") return bretelles(f, u, v, "#3E2723", 8);
        if (f === "dessus") return v <= 1 ? mel("#A1887F", "#8D6E63", bruit(u, v, 141)) : bretelles(f, u, v, "#3E2723");
        if ((f === "droite" || f === "gauche") && v <= 8) return v === 3 ? C("#3E2723") : mel("#A1887F", "#8D6E63", bruit(u, v, 142));
        if (!dosF(f) || v > 8) return null;
        if (v === 0 || v === 8 || u === 0 || u === 7 || v === 3) return C("#5D4037");
        if (v === 4 && (u === 3 || u === 4)) return C("#CFD8DC");
        return (v + (u % 2)) % 3 === 0 ? C("#8D6E63") : C("#A1887F");
      },
    },
    {
      id: "hotte-noel", nom: "Hotte du Père Noël", rarete: "epique", acces: "points", categorie: "Hiver",
      description: "Un grand sac rouge plein à craquer : les cadeaux dépassent par le haut.",
      dos: (f, u, v) => {
        if (f === "dessus" && v <= 1) return [C("#43A047"), C("#1E88E5"), C("#FDD835"), C("#8E24AA")][u % 4];
        if (!dosF(f)) return bretelles(f, u, v, "#5D4037");
        if (v <= 1) return u % 3 === 0 ? C("#FDD835") : [C("#43A047"), C("#1E88E5"), C("#8E24AA")][u % 3];
        if (v === 2) return C("#F5F5F5");
        if (u < 1 || u > 6 || v > 10) return null;
        return mel("#D32F2F", "#B71C1C", bruit(u, v, 143) + v / 30);
      },
    },
    {
      id: "peluche", nom: "Ours en peluche", rarete: "commun", acces: "libre", categorie: "Mignon",
      description: "Un nounours accroché dans le dos, qui regarde derrière toi.",
      dos: (f, u, v) => {
        if (!dosF(f)) return f === "dessus" && (u === 2 || u === 5) ? C("#8D6E63") : null;
        if (v === 0) return u === 1 || u === 2 || u === 5 || u === 6 ? C("#6D4C41") : null;
        if (v <= 4) {
          if (u < 1 || u > 6) return null;
          if (v === 2 && (u === 2 || u === 5)) return C("#1A1A1A");
          if (v === 3 && (u === 3 || u === 4)) return C("#D7CCC8");
          return C("#8D6E63");
        }
        if (v <= 10 && u >= 1 && u <= 6) return (u === 1 || u === 6) && v >= 6 ? C("#795548") : v >= 6 && v <= 8 && u >= 3 && u <= 4 ? C("#D7CCC8") : C("#8D6E63");
        return null;
      },
    },
    {
      id: "carapace", nom: "Carapace de tortue", rarete: "epique", acces: "points", categorie: "Nature",
      description: "Verte, dure et écaillée. Les égouts de la ville n'ont plus de secret pour toi.",
      dos: (f, u, v) => {
        if ((f === "droite" || f === "gauche") && v <= 10) return u < 2 ? null : v % 4 === 0 && v > 0 ? C("#33691E") : C("#558B2F");
        if (!dosF(f) || v > 10) return null;
        if ((v % 4 === 0 && v > 0) || (u + Math.floor(v / 4)) % 3 === 0) return C("#33691E");
        return ((3 - u) * 7 + (11 - v) * 3) % 5 ? C("#7CB342") : C("#689F38");
      },
    },

    // ── Armes ──
    {
      id: "claymore", nom: "Épée à deux mains", rarete: "rare", acces: "points", categorie: "Médiéval",
      description: "La grande lame des Highlands, la garde au-dessus de l'épaule.",
      dos: (f, u, v) => {
        if (f === "dessus") return (u === 3 || u === 4) && v <= 1 ? C("#5D4037") : bandouliere(f, u, v, "#4E342E");
        if (!dosF(f)) return bandouliere(f, u, v, "#4E342E");
        if (v === 0 && (u === 3 || u === 4)) return C("#E3B341");
        if (v === 1 && (u === 3 || u === 4)) return C("#5D4037");
        if (v === 2) return u >= 1 && u <= 6 ? (u === 1 || u === 6 ? C("#E3B341") : C("#8D6E63")) : null;
        if (u === 3) return C("#ECEFF1");
        if (u === 4) return C("#B0BEC5");
        return null;
      },
    },
    {
      id: "fourreau", nom: "Fourreau du samouraï", rarete: "legendaire", acces: "points", categorie: "Japon",
      description: "Le katana dans son fourreau laqué, porté en travers du dos.",
      dos: (f, u, v) => {
        if (f === "dessus") return u >= 6 && v <= 1 ? C("#1B1B1F") : bandouliere(f, u, v, "#7A1D1D");
        if (!dosF(f)) return bandouliere(f, u, v, "#7A1D1D");
        if (!trait(u, v, [7, 0], [0, 11], 0.75)) return null;
        if (v <= 2) return (u + v) % 2 ? C("#F5F1E6") : C("#1B1B1F"); // la poignée tressée
        if (v === 3) return C("#E8B738"); // la garde
        return v % 4 === 0 ? C("#E8B738") : C("#7A1D1D");
      },
    },
    {
      id: "katanas-croises", nom: "Katanas croisés", rarete: "epique", acces: "points", categorie: "Japon",
      description: "Deux sabres en croix dans le dos : un pour attaquer, un pour parer.",
      dos: (f, u, v) => {
        if (f === "dessus") return (u === 0 || u === 7) && v <= 1 ? C("#ECEFF1") : null;
        if (!dosF(f)) return f === "devant" && (u === 0 || u === 7) && v <= 4 ? C("#212121") : null;
        const a = trait(u, v, [0, 0], [7, 11], 0.7);
        const b = trait(u, v, [7, 0], [0, 11], 0.7);
        if (!a && !b) return null;
        if (v <= 1) return (u + v) % 2 ? C("#ECEFF1") : C("#212121");
        if (v === 2) return C("#B0BEC5");
        return a ? C("#212121") : C("#37474F");
      },
    },
    {
      id: "epee-geante", nom: "Épée géante du mercenaire", rarete: "legendaire", acces: "points", categorie: "Clins d'œil",
      description: "Une lame aussi large qu'une porte, et deux trous ronds près de la garde. Énorme.",
      dos: (f, u, v) => {
        if (f === "dessus") return (u === 3 || u === 4) && v <= 1 ? C("#3E2723") : bandouliere(f, u, v, "#3E2723");
        if (!dosF(f)) return bandouliere(f, u, v, "#3E2723");
        if (v === 0 && (u === 3 || u === 4)) return C("#3E2723");
        if (v === 1 && u >= 1 && u <= 6) return C("#78909C");
        if (u < 1 || u > 6 || v < 2) return null;
        if (v === 4 && (u === 2 || u === 5)) return C("#263238"); // les deux trous
        if (u === 1) return C("#ECEFF1");
        return v === 11 && (u === 1 || u === 6) ? null : mel("#B0BEC5", "#90A4AE", (u - 1) / 5);
      },
    },
    {
      id: "epee-legende", nom: "Lame du héros légendaire", rarete: "mythique", acces: "loterie", categorie: "Clins d'œil",
      description: "La lame qui repousse le mal, sa garde en ailes bleues et son fourreau violet. Seul un cœur pur la porte.",
      dos: (f, u, v) => {
        if (f === "dessus") return (u === 3 || u === 4) && v <= 1 ? C("#3949AB") : bandouliere(f, u, v, "#4E342E");
        if (!dosF(f)) return bandouliere(f, u, v, "#4E342E");
        if (v === 0 && (u === 3 || u === 4)) return C("#E3B341");
        if (v === 1 && (u === 3 || u === 4)) return C("#3949AB");
        if (v === 2) return u >= 1 && u <= 6 ? (u === 1 || u === 6 ? C("#5C6BC0") : C("#3949AB")) : null;
        if (u === 3 || u === 4) return v % 3 === 0 ? C("#E3B341") : u === 3 ? C("#5E35B1") : C("#4527A0");
        return null;
      },
    },
    {
      id: "hache-bucheron", nom: "Hache du bûcheron", rarete: "commun", acces: "libre", categorie: "Métiers",
      description: "Le manche en frêne et la lame bien affûtée : la forêt n'a qu'à bien se tenir.",
      dos: (f, u, v) => {
        if (!dosF(f)) return bandouliere(f, u, v, "#5D4037");
        if (v <= 3 && u >= 4 && u <= 7) return u === 7 || v === 0 ? C("#ECEFF1") : C("#90A4AE");
        if (trait(u, v, [4, 1], [2, 11], 0.6)) return C("#A1887F");
        return null;
      },
    },
    {
      id: "pioche-diamant", nom: "Pioche de diamant", rarete: "rare", acces: "points", categorie: "Minecraft",
      description: "L'outil le plus précieux du mineur, à portée de main pour la prochaine descente.",
      dos: (f, u, v) => {
        if (!dosF(f)) return bandouliere(f, u, v, "#5D4037");
        if (v === 0 && u >= 1 && u <= 6) return C("#4DD0E1");
        if (v === 1 && (u === 0 || u === 1 || u === 6 || u === 7)) return C("#26C6DA");
        if (v === 1 && (u === 3 || u === 4)) return C("#4DD0E1");
        if ((u === 3 || u === 4) && v >= 2 && v <= 11) return u === 3 ? C("#8D6E63") : C("#6D4C41");
        return null;
      },
    },
    {
      id: "trident", nom: "Trident de Poséidon", rarete: "epique", acces: "points", categorie: "Mythes",
      description: "Trois pointes d'or et un manche de corail : le maître des océans, c'est toi.",
      dos: (f, u, v) => {
        if (f === "dessus") return v <= 1 && (u === 1 || u === 3 || u === 5) ? C("#FFD54F") : null;
        if (!dosF(f)) return bandouliere(f, u, v, "#00695C");
        if (v <= 2 && (u === 1 || u === 3 || u === 5)) return C("#FFD54F");
        if (v === 3 && u >= 1 && u <= 5) return C("#E3B341");
        if (u === 3 && v >= 4) return v % 3 === 0 ? C("#4DB6AC") : C("#00897B");
        return null;
      },
    },
    {
      id: "marteau-tonnerre", nom: "Marteau du dieu du tonnerre", rarete: "legendaire", acces: "loterie", categorie: "Mythes",
      description: "Porté de travers dans le dos : la tête d'acier gravée de runes qui luisent, le manche gainé de cuir et sa dragonne. Seuls les dignes peuvent le soulever. En style Éclairs, la foudre crépite autour du marteau et le long des flancs.",
      styles: [
        { id: "origine", nom: "Original" },
        { id: "ombre", auto: true },
        { id: "givre", auto: true },
        { id: "eclairs", nom: "Éclairs" },
      ],
      forme3d: (vx, st) => {
        const foudre = st && st.id === "eclairs";
        const ACIER = ["#EEF2F6", "#C3CBD4", "#97A1AD", "#68717D"];
        const RUNE = foudre ? "#D8FAFF" : "#4FC3F7";
        const CUIR = ["#6A4428", "#4A2C18", "#3A2010"];
        sangle(vx, "#4E342E");
        // le manche part de la hanche droite et monte vers l'épaule gauche ; la tête reste sous la
        // tête du joueur (y ≤ 11) et dépasse sur l'épaule
        deTravers(vx, [-3.6, -0.6], 0.7, [-8, 10, -5, 13], [-7, -6, -5, -4], (u, v, z) => {
          const au = Math.abs(u);
          // la dragonne de cuir, en boucle sous le pommeau
          if (v < -0.2 && v > -2.8 && z === -5) return Math.abs(au - 0.9) < 0.5 || (v < -2.2 && au < 1.3) ? CUIR[2] : null;
          if (v < -0.2) return null;
          // le pommeau, puis la poignée gainée de cuir en spirale, et la bague d'acier
          if (v < 1.2) return au <= 1.3 && z >= -5 ? (v < 0.6 ? ACIER[2] : ACIER[1]) : null;
          if (v < 8.2) return au <= 0.85 && z >= -5 ? (Math.floor(v * 1.5 + u * 0.8) % 2 ? CUIR[0] : CUIR[1]) : null;
          if (v < 9) return au <= 1.1 && z >= -5 ? ACIER[2] : null;
          // la tête : un bloc d'acier aux arêtes cassées, les deux faces de frappe plus claires
          if (v >= 13 || au > 3.6) return null;
          const bout = au > 2.9;
          if (au > 3.1 && (v < 9.5 || v > 12.5) && (z === -7 || z === -4)) return null;
          if (z === -7) {
            const ru = Math.round(u), rv = Math.floor(v);
            if (!bout && (rv === 10 || rv === 11) && [-2, 0, 2].includes(ru) && (ru + rv) % 2) return RUNE;
            if (!bout && rv === 12 && ru === 1) return RUNE;
            return bout ? ACIER[0] : v > 12.2 ? ACIER[0] : ACIER[1];
          }
          if (z === -4) return ACIER[3];
          return bout ? ACIER[1] : v > 12.2 ? ACIER[0] : ACIER[2];
        });
        if (!foudre) return;
        // la foudre autour du marteau, et un éclair le long de chaque flanc, des épaules à la taille ;
        // sous la tête dans le dos (y ≤ 11)
        eclair(vx, [[7, 8], [9, 10], [8, 11], [10, 13], [9, 15]], -8);
        eclair(vx, [[7, 4], [9, 4], [8, 2], [11, 1], [10, -1]], -8);
        eclair(vx, [[-3, 2], [-5, 3], [-6, 1], [-8, 3]], -6);
        eclairCote(vx, -10, [[-1, 11], [1, 9], [-1, 7], [1, 5], [0, 3]]);
        eclairCote(vx, 9, [[1, 11], [-1, 9], [1, 7], [-1, 5], [0, 3]]);
        for (const [x, y, z] of [[6, 12, -8], [11, 4, -8], [-7, 5, -8], [10, 9, -8]]) vx.mettre(x, y, z, "#BFF0FF");
      },
    },
    {
      id: "arc-chasseur", nom: "Arc du chasseur", rarete: "commun", acces: "libre", categorie: "Aventure",
      description: "Un arc long en if et sa corde tendue, porté en bandoulière.",
      dos: (f, u, v) => {
        if (!dosF(f)) return bandouliere(f, u, v, "#6D4C41");
        const x = Math.round(5 - Math.abs(v - 5.5) * 0.55);
        if (u === x || u === x + 1) return C("#8D6E63");
        if (u === 1 && v >= 1 && v <= 10) return C("#ECEFF1"); // la corde
        return null;
      },
    },
    {
      id: "carquois", nom: "Carquois de Robin des Bois", rarete: "rare", acces: "points", categorie: "Légendes",
      description: "Les flèches du hors-la-loi de la forêt de Sherwood, empennées de vert.",
      dos: (f, u, v) => {
        if (f === "dessus") return u >= 5 && v <= 1 ? (u % 2 ? C("#43A047") : C("#2E7D32")) : bandouliere(f, u, v, "#5C3A1E");
        if (!dosF(f)) return bandouliere(f, u, v, "#5C3A1E");
        if (v <= 1 && u >= 4) return u % 2 ? C("#43A047") : C("#2E7D32"); // les plumes des flèches
        if (!trait(u, v, [6, 2], [2, 11], 1.1)) return null;
        return v === 2 || v === 11 ? C("#3E2412") : mel("#7A4E2A", "#5C3A1E", bruit(u, v, 92));
      },
    },

    // ── Boucliers ──
    {
      id: "bouclier-spartiate", nom: "Bouclier spartiate", rarete: "epique", acces: "points", categorie: "Histoire",
      description: "Le grand bouclier de bronze et son lambda rouge. Reviens avec, ou dessus.",
      dos: (f, u, v) => {
        if (!dosF(f)) return bandouliere(f, u, v, "#5D4037");
        const d = Math.hypot(u - 3.5, v - 5);
        if (d > 4.3) return null;
        if (d > 3.5) return C("#8C6420");
        const lambda = (Math.abs(u - (3.5 - (v - 2) * 0.45)) < 0.6 && v >= 2 && v <= 8) || (Math.abs(u - (3.5 + (v - 2) * 0.45)) < 0.6 && v >= 2 && v <= 8);
        if (lambda) return C("#B71C1C");
        return mel("#D4A247", "#B8862B", bruit(u, v, 94));
      },
    },
    {
      id: "bouclier-viking", nom: "Bouclier viking", rarete: "commun", acces: "libre", categorie: "Histoire",
      description: "Des planches peintes, un umbo de fer au milieu : prêt pour le mur de boucliers.",
      dos: (f, u, v) => {
        if (!dosF(f)) return bandouliere(f, u, v, "#5D4037");
        const d = Math.hypot(u - 3.5, v - 5);
        if (d > 4.3) return null;
        if (d > 3.6) return C("#616161");
        if (d < 1.1) return C("#9E9E9E");
        return (u < 4) === (v < 5) ? C("#C62828") : mel("#D7B98E", "#BC9A6C", (u % 2) * 0.5);
      },
    },
    {
      id: "bouclier-croise", nom: "Bouclier du croisé", rarete: "rare", acces: "points", categorie: "Médiéval",
      description: "L'écu blanc à la croix rouge des chevaliers en route pour l'Orient.",
      dos: (f, u, v) => {
        if (!dosF(f)) return bandouliere(f, u, v, "#5D4037");
        if (v < 1 || v > 11) return null;
        const demi = v <= 6 ? 3.5 : 3.5 - (v - 6) * 0.65;
        if (Math.abs(u - 3.5) > demi) return null;
        if (Math.abs(u - 3.5) > demi - 1 || v === 1) return C("#9E9E9E");
        if (u === 3 || u === 4 || v === 4) return C("#C62828");
        return C("#F5F5F5");
      },
    },
    {
      id: "bouclier-etoile", nom: "Bouclier étoilé du capitaine", rarete: "legendaire", acces: "points", categorie: "Super-héros",
      description: "Le bouclier rond et bombé du capitaine : ses anneaux rouges et blancs, le disque bleu au centre et l'étoile blanche en relief. Il tient au dos par deux sangles, sous la tête. Il revient toujours quand on le lance.",
      forme3d: (vx) => {
        sangle(vx, "#5D4037");
        // les poignées de cuir qui le tiennent au dos
        for (const x of [-3, 2]) for (let y = 2; y <= 8; y++) vx.mettre(x, y, -3, "#4E342E");
        // un disque de 13 px centré sur un pixel (x = 0, y = 5), de y = -1 à 11 : il reste sous la tête
        const R = 6.9;
        // l'étoile à cinq branches, dessinée pixel par pixel (de y = 8 en haut à y = 2)
        const ETOILE = ["...X...", "...X...", "XXXXXXX", ".XXXXX.", "..XXX..", ".XX.XX.", ".X...X."];
        const etoile = (x, y) => (ETOILE[8 - y] || "")[x + 3] === "X";
        for (let x = -6; x <= 6; x++)
          for (let y = -1; y <= 11; y++) {
            const X = x, Y = y - 5;
            const d = Math.hypot(X, Y);
            if (d > R) continue;
            // la lumière vient d'en haut à gauche
            const clair = Y - X > 1.5, ombre = X - Y > 4;
            const anneau = d > 5.9 ? 0 : d > 4.9 ? 1 : d > 3.9 ? 2 : 3;
            const COUL = [
              clair ? "#E0283F" : ombre ? "#A00C24" : "#C8102E",
              clair ? "#FFFFFF" : ombre ? "#D5D9DF" : "#F1F2F4",
              clair ? "#E0283F" : ombre ? "#A00C24" : "#C8102E",
              clair ? "#2F64C8" : ombre ? "#163C88" : "#1F4FB0",
            ][anneau];
            // bombé : le disque bleu avance de deux pixels, l'anneau rouge du milieu d'un
            const devant = -5 - (d <= 3.9 ? 2 : d <= 4.9 ? 1 : 0);
            vx.mettre(x, y, -4, "#8A8F98");
            for (let z = -5; z >= devant; z--) vx.mettre(x, y, z, COUL);
            // l'étoile blanche, en relief sur le disque bleu
            if (etoile(x, y)) vx.mettre(x, y, devant - 1, y >= 6 ? "#FFFFFF" : "#EEF1F6");
          }
      },
    },
    {
      id: "banniere-faction", nom: "Bannière de faction", rarete: "rare", acces: "points", categorie: "Factions",
      description: "Les couleurs de ta faction à plat dans ton dos, tenues par une barre dorée sur les épaules. Dessine dessus l'emblème de ton clan, pixel par pixel, sur le site.",
      // sans manche ; le joueur la dessine sur le site (8 × 12 pixels), comme la cape sur mesure :
      // voir drapeau.js (le serveur en tire le modèle 3D et le calque du skin de chaque joueur)
      surMesure: true,
      forme3d: (vx) => require("../drapeau").voxels(vx),
    },

    // ── Musique, sport ──
    {
      id: "guitare", nom: "Guitare électrique", rarete: "rare", acces: "points", categorie: "Musique",
      description: "Rouge cerise, en bandoulière : prête pour le concert au spawn.",
      dos: (f, u, v) => {
        if (!dosF(f)) return bandouliere(f, u, v, "#212121");
        if (v <= 5 && trait(u, v, [6, 0], [4, 6], 0.55)) return v <= 1 ? C("#212121") : C("#8D6E63");
        if (v >= 6 && disque(u, v, 3, 8.5, 2.7)) return disque(u, v, 3, 8.5, 0.8) ? C("#212121") : C("#C62828");
        return null;
      },
    },
    {
      id: "planche-surf", nom: "Planche de surf", rarete: "commun", acces: "libre", categorie: "Sport",
      description: "Une longue planche à rayure, pour attraper la vague du siècle.",
      dos: (f, u, v) => {
        if (f === "dessus") return (u === 3 || u === 4) && v <= 1 ? C("#4FC3F7") : null;
        if (!dosF(f)) return null;
        const demi = v <= 1 || v >= 10 ? 1 : 2;
        if (Math.abs(u - 3.5) > demi) return null;
        if (u === 3 || u === 4) return C("#FF7043");
        return C("#4FC3F7");
      },
    },

    // ── Ailes (texture d'élytres ; repliées sur le dos sans élytres) ──
    {
      id: "icare", nom: "Ailes d'Icare", rarete: "epique", acces: "points", categorie: "Mythes",
      description: "Des plumes collées à la cire. Ne vole pas trop près du soleil.",
      dessin: (u, v) => (plume(u, v) ? (v % 4 === 0 ? C("#E8C77A") : bruit(u, v, 93) > 0.85 ? C("#C9A24B") : C("#F3E6C4")) : null),
    },
    {
      id: "pegase", nom: "Ailes de Pégase", rarete: "legendaire", acces: "loterie", categorie: "Mythes",
      description: "Les ailes blanches du cheval des dieux, bordées d'or.",
      dessin: (u, v) => {
        if (!plume(u, v)) return null;
        if (!plume(u, v + 1)) return C("#F2C14E");
        return v % 5 === 4 ? C("#E3E8EF") : C("#FFFFFF");
      },
    },
    {
      id: "valkyrie", nom: "Ailes de valkyrie", rarete: "epique", acces: "points", categorie: "Mythes",
      description: "Argent et acier : celles qui guident les héros jusqu'au Valhalla.",
      dessin: (u, v) => (plume(u, v) ? (v % 4 === 3 ? C("#7E8792") : mel("#E6EBF0", "#AEB7C2", v / 19)) : null),
    },
    {
      id: "ange-dechu", nom: "Ailes de l'ange déchu", rarete: "mythique", acces: "loterie", categorie: "Mythes",
      description: "Des plumes noires qui s'embrasent de rouge au bout. Chassé du ciel, mais toujours là.",
      dessin: (u, v) => {
        if (!plume(u, v)) return null;
        if (!plume(u, v + 2)) return degrade([[0, "#FF7043"], [1, "#B71C1C"]], u / 9);
        return v % 4 === 3 ? C("#2A0F14") : C("#120A0C");
      },
    },
  ];

  return { capes, chapeaux, masques, ailes };
};
