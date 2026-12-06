// Lire et écrire des PNG sans dépendance (zlib de Node) : assez pour les skins et les cosmétiques.
// decoder : couleurs 8 bits (gris, RVB, palette, avec ou sans transparence), sans entrelacement.
// encoder : RVBA 8 bits.
"use strict";

const zlib = require("zlib");

const TABLE_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(octets) {
  let c = 0xffffffff;
  for (const o of octets) c = TABLE_CRC[(c ^ o) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function bloc(type, donnees) {
  const longueur = Buffer.alloc(4);
  longueur.writeUInt32BE(donnees.length);
  const corps = Buffer.concat([Buffer.from(type, "ascii"), donnees]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(corps));
  return Buffer.concat([longueur, corps, crc]);
}

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** PNG RVBA à partir de pixels (Uint8Array de largeur × hauteur × 4). */
function encoder(largeur, hauteur, pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(largeur, 0);
  ihdr.writeUInt32BE(hauteur, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const ligne = largeur * 4;
  const brut = Buffer.alloc((ligne + 1) * hauteur);
  for (let y = 0; y < hauteur; y++) {
    brut[y * (ligne + 1)] = 0;
    for (let i = 0; i < ligne; i++) brut[y * (ligne + 1) + 1 + i] = pixels[y * ligne + i];
  }
  return Buffer.concat([SIGNATURE, bloc("IHDR", ihdr), bloc("IDAT", zlib.deflateSync(brut, { level: 9 })), bloc("IEND", Buffer.alloc(0))]);
}

/** { largeur, hauteur, pixels } (RVBA) d'un PNG ; une erreur s'il n'est pas d'un type géré. */
function decoder(octets) {
  if (!octets.subarray(0, 8).equals(SIGNATURE)) throw new Error("Pas un PNG");
  let pos = 8;
  let largeur, hauteur, profondeur, type, entrelace;
  let palette = null;
  let transparence = null;
  const idat = [];
  while (pos < octets.length) {
    const n = octets.readUInt32BE(pos);
    const t = octets.toString("ascii", pos + 4, pos + 8);
    const d = octets.subarray(pos + 8, pos + 8 + n);
    if (t === "IHDR") {
      largeur = d.readUInt32BE(0);
      hauteur = d.readUInt32BE(4);
      profondeur = d[8];
      type = d[9];
      entrelace = d[12];
    } else if (t === "PLTE") palette = d;
    else if (t === "tRNS") transparence = d;
    else if (t === "IDAT") idat.push(d);
    else if (t === "IEND") break;
    pos += 12 + n;
  }
  if (entrelace) throw new Error("PNG entrelacé non géré");
  if (profondeur !== 8 && !(type === 3 && [1, 2, 4].includes(profondeur))) throw new Error("Profondeur non gérée");
  const canaux = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  if (!canaux) throw new Error("Type de PNG non géré");
  const bitsParPixel = canaux * profondeur;
  const octetsParPixel = Math.max(1, bitsParPixel >> 3);
  const ligne = Math.ceil((largeur * bitsParPixel) / 8);
  const brut = zlib.inflateSync(Buffer.concat(idat));
  const lignes = Buffer.alloc(ligne * hauteur);
  let precedente = Buffer.alloc(ligne);
  for (let y = 0; y < hauteur; y++) {
    const filtre = brut[y * (ligne + 1)];
    const src = brut.subarray(y * (ligne + 1) + 1, (y + 1) * (ligne + 1));
    const dest = lignes.subarray(y * ligne, (y + 1) * ligne);
    for (let i = 0; i < ligne; i++) {
      const a = i >= octetsParPixel ? dest[i - octetsParPixel] : 0;
      const b = precedente[i];
      const c = i >= octetsParPixel ? precedente[i - octetsParPixel] : 0;
      let v = src[i];
      if (filtre === 1) v += a;
      else if (filtre === 2) v += b;
      else if (filtre === 3) v += (a + b) >> 1;
      else if (filtre === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      dest[i] = v & 0xff;
    }
    precedente = dest;
  }
  const pixels = new Uint8Array(largeur * hauteur * 4);
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const o = (y * largeur + x) * 4;
      const l = y * ligne;
      if (type === 3) {
        const bit = x * profondeur;
        const indice = (lignes[l + (bit >> 3)] >> (8 - profondeur - (bit & 7))) & ((1 << profondeur) - 1);
        pixels[o] = palette[indice * 3];
        pixels[o + 1] = palette[indice * 3 + 1];
        pixels[o + 2] = palette[indice * 3 + 2];
        pixels[o + 3] = transparence && indice < transparence.length ? transparence[indice] : 255;
      } else {
        const p = l + x * canaux;
        if (type === 0 || type === 4) {
          pixels[o] = pixels[o + 1] = pixels[o + 2] = lignes[p];
          pixels[o + 3] = type === 4 ? lignes[p + 1] : 255;
        } else {
          pixels[o] = lignes[p];
          pixels[o + 1] = lignes[p + 1];
          pixels[o + 2] = lignes[p + 2];
          pixels[o + 3] = type === 6 ? lignes[p + 3] : 255;
        }
      }
    }
  }
  return { largeur, hauteur, pixels };
}

module.exports = { encoder, decoder };
