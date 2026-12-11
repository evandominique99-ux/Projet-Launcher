// Connexion au site avec un compte Google, Discord ou Microsoft (OAuth 2, côté serveur).
//
// Chaque fournisseur s'active avec son identifiant et son secret, créés sur sa console développeur,
// avec comme adresse de retour <URL_PUBLIQUE>/oauth/<fournisseur>/retour :
//   GOOGLE_ID / GOOGLE_SECRET        console.cloud.google.com → API et services → Identifiants
//   DISCORD_ID / DISCORD_SECRET      discord.com/developers/applications → OAuth2
//   MICROSOFT_ID / MICROSOFT_SECRET  portal.azure.com → Inscriptions d'applications
// (OAUTH_FAUX=<adresse> : un faux fournisseur, pour les tests seulement.)

"use strict";

const FOURNISSEURS = {
  google: {
    nom: "Google",
    autorisation: "https://accounts.google.com/o/oauth2/v2/auth",
    jeton: "https://oauth2.googleapis.com/token",
    identite: "https://openidconnect.googleapis.com/v1/userinfo",
    portee: "openid email profile",
    lire: (u) => ({ id: u.sub, email: u.email_verified === false ? null : u.email, nom: u.given_name || u.name }),
  },
  discord: {
    nom: "Discord",
    autorisation: "https://discord.com/oauth2/authorize",
    jeton: "https://discord.com/api/oauth2/token",
    identite: "https://discord.com/api/users/@me",
    portee: "identify email",
    lire: (u) => ({ id: u.id, email: u.verified ? u.email : null, nom: u.global_name || u.username }),
  },
  microsoft: {
    nom: "Microsoft",
    autorisation: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
    jeton: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    identite: "https://graph.microsoft.com/oidc/userinfo",
    portee: "openid email profile",
    lire: (u) => ({ id: u.sub, email: u.email, nom: u.given_name || u.name }),
  },
};

function config(f) {
  if (f === "faux" && process.env.OAUTH_FAUX) {
    const b = process.env.OAUTH_FAUX;
    return { nom: "Test", autorisation: b + "/auth", jeton: b + "/token", identite: b + "/userinfo", portee: "test", lire: (u) => u, id: "faux", secret: "faux" };
  }
  const p = FOURNISSEURS[f];
  const cle = f.toUpperCase();
  if (!p || !process.env[cle + "_ID"] || !process.env[cle + "_SECRET"]) return null;
  return { ...p, id: process.env[cle + "_ID"], secret: process.env[cle + "_SECRET"] };
}

/** Les fournisseurs configurés : [{ id, nom }]. */
function disponibles() {
  return [...Object.keys(FOURNISSEURS), "faux"].filter((f) => config(f)).map((f) => ({ id: f, nom: config(f).nom }));
}

/** L'adresse où envoyer le joueur pour qu'il se connecte chez le fournisseur. */
function adresseAutorisation(f, state, retour) {
  const p = config(f);
  const q = new URLSearchParams({ client_id: p.id, redirect_uri: retour, response_type: "code", scope: p.portee, state });
  if (f === "google" || f === "microsoft") q.set("prompt", "select_account"); // choisir le compte à chaque fois
  return `${p.autorisation}?${q}`;
}

/** Échange le code du retour contre l'identité du joueur : { id, email, nom }. */
async function identite(f, code, retour) {
  const p = config(f);
  if (!p) throw new Error("Fournisseur non configuré");
  const r = await fetch(p.jeton, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({ client_id: p.id, client_secret: p.secret, code, grant_type: "authorization_code", redirect_uri: retour }),
    signal: AbortSignal.timeout(10000),
  });
  const jeton = await r.json().catch(() => ({}));
  if (!r.ok || !jeton.access_token) throw new Error(`${p.nom} a refusé la connexion`);
  const u = await fetch(p.identite, { headers: { Authorization: "Bearer " + jeton.access_token }, signal: AbortSignal.timeout(10000) });
  if (!u.ok) throw new Error(`${p.nom} n'a pas donné ton profil`);
  const id = p.lire(await u.json());
  if (!id.id) throw new Error(`${p.nom} n'a pas donné d'identifiant`);
  return { id: String(id.id), email: id.email || null, nom: id.nom || "" };
}

module.exports = { disponibles, config, adresseAutorisation, identite, FOURNISSEURS };
