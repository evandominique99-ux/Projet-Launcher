// Les genres des cosmétiques, pour les trier sur le site et dans le launcher (Mangas & animés,
// Séries, Films…). Chaque cosmétique a une catégorie fine (« Braquages », « Grèce antique »…) ;
// son genre en découle, sauf exceptions par identifiant (un clin d'œil à un manga va dans Mangas).
"use strict";

/** Les genres, dans l'ordre du menu. */
const GENRES = [
  { id: "mangas", nom: "Mangas & animés", icone: "🍥" },
  { id: "series", nom: "Séries", icone: "📺" },
  { id: "films", nom: "Films", icone: "🎬" },
  { id: "heros", nom: "Super-héros", icone: "🦸" },
  { id: "jeux", nom: "Jeux vidéo", icone: "🎮" },
  { id: "monde", nom: "Cultures & histoire", icone: "🌍" },
  { id: "fantastique", nom: "Fantastique", icone: "🔮" },
  { id: "nature", nom: "Nature & mignon", icone: "🌿" },
  { id: "fetes", nom: "Fêtes & saisons", icone: "🎉" },
  { id: "style", nom: "Style & quotidien", icone: "🧢" },
  { id: "exclusifs", nom: "Exclusifs", icone: "💎" },
];

const PAR_CATEGORIE = {
  Mangas: "mangas",
  "Séries": "series",
  Braquages: "series",
  Films: "films",
  "Super-héros": "heros",
  "Jeux vidéo": "jeux",
  Minecraft: "jeux",
  Create: "jeux",
  Aeronautics: "jeux",
  Japon: "monde",
  "Égypte": "monde",
  "Grèce antique": "monde",
  "Mésoamérique": "monde",
  France: "monde",
  Mexique: "monde",
  Afrique: "monde",
  Monde: "monde",
  Drapeaux: "monde",
  "Médiéval": "monde",
  Histoire: "monde",
  "Royauté": "monde",
  "Légendes": "fantastique",
  Mythes: "fantastique",
  Magie: "fantastique",
  Dimensions: "fantastique",
  "Céleste": "fantastique",
  Espace: "fantastique",
  Ciel: "fantastique",
  "Éléments": "fantastique",
  Nuit: "fantastique",
  Factions: "fantastique",
  Nature: "nature",
  Insectes: "nature",
  Plumes: "nature",
  Mignon: "nature",
  "Brume & merveilles": "nature",
  Saison: "fetes",
  "Fêtes": "fetes",
  Carnaval: "fetes",
  Hiver: "fetes",
  "Sur mesure": "exclusifs",
  Soutien: "exclusifs",
  "Équipe": "exclusifs",
  Uniques: "exclusifs",
  Parrainage: "exclusifs",
  Secrets: "exclusifs",
};

// les clins d'œil qui ont un vrai genre
const PAR_ID = {
  "super-guerrier": "mangas",
  paille: "mangas",
  "epee-geante": "mangas",
  moine: "films",
  justicier: "heros",
  "heros-volant": "heros",
  "loup-justicier": "heros",
  hockey: "films",
  "epee-legende": "jeux",
};

/** Le genre d'un cosmétique (« style » par défaut). */
function genreDe(c) {
  if (c.genre) return c.genre;
  if (PAR_ID[c.id]) return PAR_ID[c.id];
  if (PAR_CATEGORIE[c.categorie]) return PAR_CATEGORIE[c.categorie];
  if (c.categorie === "Clins d'œil") return "films";
  return "style";
}

module.exports = { GENRES, genreDe };
