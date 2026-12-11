// Copie des comptes joueurs dans la base Notion « 👤 Comptes joueurs » du QG.
//
// Activé avec NOTION_TOKEN (le jeton d'une intégration interne Notion, avec accès à la base) et
// NOTION_BASE (l'identifiant de la base). Quelques secondes après chaque changement (inscription,
// skin, cape, votes, amis), seuls les comptes qui ont changé sont envoyés. Jamais de mot de passe.
// Les colonnes « Rôle » et « Statut » sont posées à la création, puis laissées à l'équipe.

"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const API = "https://api.notion.com/v1";
const VERSION = "2022-06-28";
const NOMS_FOURNISSEURS = { google: "Google", discord: "Discord", microsoft: "Microsoft" };

function creer({ dossier, lireDonnees, lireRares = () => [] }) {
  const jeton = process.env.NOTION_TOKEN || "";
  const base = (process.env.NOTION_BASE || "").replace(/-/g, "");
  // facultatif : la base « ✨ Cosmétiques » ; ses colonnes « Détenteurs » et « Nombre de
  // détenteurs » disent qui a les cosmétiques les plus rares (ligne retrouvée par « Identifiant »)
  const baseCosmetiques = (process.env.NOTION_COSMETIQUES || "").replace(/-/g, "");
  const actif = !!(jeton && base);
  const fichier = path.join(dossier, "notion.json");
  /** uuid → { page, empreinte } : la page Notion du compte et ce qui y a été envoyé */
  let suivi = {};
  try {
    suivi = JSON.parse(fs.readFileSync(fichier, "utf8"));
  } catch {
    suivi = {};
  }
  let minuterie = null;
  let enCours = false;

  const appel = async (methode, chemin, corps) => {
    const r = await fetch(API + chemin, {
      method: methode,
      headers: { Authorization: "Bearer " + jeton, "Notion-Version": VERSION, "Content-Type": "application/json" },
      body: corps ? JSON.stringify(corps) : undefined,
      signal: AbortSignal.timeout(15000),
    });
    const donnees = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Notion ${r.status} : ${donnees.message || "erreur"}`);
    return donnees;
  };

  const texte = (t) => ({ rich_text: t ? [{ text: { content: String(t).slice(0, 2000) } }] : [] });

  /** Les colonnes de la base pour un compte. */
  function proprietes(c, nouveau) {
    const p = {
      Pseudo: { title: [{ text: { content: c.pseudo } }] },
      UUID: texte(c.uuid),
      Inscription: { date: { start: new Date(c.cree).toISOString().slice(0, 10) } },
      "Connexion via": { select: { name: NOMS_FOURNISSEURS[c.fournisseur] || "Mot de passe" } },
      "E-mail": { email: c.email || null },
      Skin: { checkbox: !!c.skin },
      Cape: texte(c.capeNom),
      "Points de vote": { number: c.points },
      "Crédits": { number: c.credits || 0 },
      "Cosmétiques portés": texte(c.portes),
      Votes: { number: c.votes },
      Amis: { number: c.amis },
    };
    if (nouveau) {
      p["Rôle"] = { select: { name: "Joueur" } };
      p.Statut = { select: { name: "Actif" } };
    }
    return p;
  }

  async function envoyer(c) {
    const empreinte = crypto.createHash("sha1").update(JSON.stringify(c)).digest("hex");
    const s = suivi[c.uuid] || {};
    if (s.empreinte === empreinte) return false;
    let page = s.page;
    if (!page) {
      // déjà dans la base (ajouté à la main) ? on le retrouve par son UUID
      const r = await appel("POST", `/databases/${base}/query`, { filter: { property: "UUID", rich_text: { equals: c.uuid } }, page_size: 1 });
      page = r.results && r.results[0] ? r.results[0].id : null;
    }
    if (page) {
      await appel("PATCH", `/pages/${page}`, { properties: proprietes(c, false) });
    } else {
      const r = await appel("POST", "/pages", { parent: { database_id: base }, properties: proprietes(c, true) });
      page = r.id;
    }
    suivi[c.uuid] = { page, empreinte };
    return true;
  }

  /** Les détenteurs d'un cosmétique rare, sur sa ligne de la base Cosmétiques. */
  async function envoyerRare(r) {
    const empreinte = r.detenteurs.join(",");
    const s = (suivi.cosmetiques = suivi.cosmetiques || {})[r.id] || {};
    if (s.empreinte === empreinte) return false;
    let page = s.page;
    if (!page) {
      const q = await appel("POST", `/databases/${baseCosmetiques}/query`, { filter: { property: "Identifiant", rich_text: { equals: r.id } }, page_size: 1 });
      page = q.results && q.results[0] ? q.results[0].id : null;
      if (!page) return false; // pas (encore) de ligne pour ce cosmétique
    }
    await appel("PATCH", `/pages/${page}`, { properties: { "Détenteurs": texte(r.detenteurs.join(", ")), "Nombre de détenteurs": { number: r.detenteurs.length } } });
    suivi.cosmetiques[r.id] = { page, empreinte };
    return true;
  }

  async function synchroniser() {
    if (enCours) return planifier();
    enCours = true;
    let n = 0;
    try {
      for (const c of lireDonnees()) {
        try {
          if (await envoyer(c)) n++;
        } catch (e) {
          console.warn(`Notion : ${c.pseudo} non envoyé (${e.message})`);
        }
      }
      if (n) console.log(`Notion : ${n} compte(s) mis à jour`);
      if (baseCosmetiques) {
        let k = 0;
        for (const r of lireRares()) {
          try {
            if (await envoyerRare(r)) k++;
          } catch (e) {
            console.warn(`Notion : détenteurs de ${r.id} non envoyés (${e.message})`);
          }
        }
        if (k) console.log(`Notion : détenteurs de ${k} cosmétique(s) rare(s) mis à jour`);
      }
      fs.writeFileSync(fichier, JSON.stringify(suivi, null, 2));
    } finally {
      enCours = false;
    }
  }

  /** À appeler après chaque changement : un envoi groupé part 5 secondes plus tard. */
  function planifier() {
    if (!actif) return;
    clearTimeout(minuterie);
    minuterie = setTimeout(() => synchroniser().catch((e) => console.warn("Notion :", e.message)), 5000);
    minuterie.unref?.();
  }

  if (actif) {
    console.log("Notion : copie des comptes activée");
    planifier(); // au démarrage : rattrape ce qui a changé serveur éteint
  }
  return { planifier, actif };
}

module.exports = { creer };
