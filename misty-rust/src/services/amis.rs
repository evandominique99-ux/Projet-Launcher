//! Amis : le système social du serveur d'authentification du projet (voir serveur-auth/).
//!
//! - On ajoute un joueur par son pseudo : il reçoit une demande, qu'il accepte ou refuse depuis
//!   son launcher. Deux demandes croisées font directement des amis.
//! - « En ligne » : le launcher signale au serveur qu'il est ouvert (et si une partie tourne)
//!   chaque minute ; sans signe depuis 3 minutes, le joueur est hors ligne.
//! - Il faut être connecté avec un compte serveur : le jeton de ce compte identifie le joueur.

use super::{compte_serveur, http, loc};
use serde::Deserialize;
use serde_json::json;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Statut {
    EnJeu,
    EnLigne,
    HorsLigne,
}

#[derive(Clone, Debug)]
pub struct Ami {
    pub uuid: String,
    pub nom: String,
    pub statut: Statut,
    /// « Minecraft 1.21.11 » pendant une partie
    pub detail: String,
}

#[derive(Clone, Debug, Deserialize)]
pub struct Profil {
    #[serde(rename = "id")]
    pub uuid: String,
    #[serde(rename = "name")]
    pub nom: String,
}

/// Ce que le serveur sait de nous : amis, demandes reçues, demandes envoyées.
#[derive(Clone, Debug, Default)]
pub struct Liste {
    pub amis: Vec<Ami>,
    pub recues: Vec<Profil>,
    pub envoyees: Vec<Profil>,
}

/// Le joueur peut-il utiliser les amis (compte serveur connecté) ?
pub fn disponible() -> bool {
    compte_serveur::session().is_some()
}

/// Requête authentifiée. Jeton refusé : il est renouvelé une fois, puis la requête est refaite.
async fn requete(get: bool, chemin: &str, corps: serde_json::Value) -> anyhow::Result<reqwest::Response> {
    let Some(session) = compte_serveur::session() else { anyhow::bail!(loc::t("Amis_SansCompte")) };
    let envoyer = |jeton: String| {
        let url = compte_serveur::adresse(chemin);
        let corps = corps.clone();
        async move {
            let r = if get { http::client().get(url) } else { http::client().post(url).json(&corps) };
            r.bearer_auth(jeton).timeout(std::time::Duration::from_secs(10)).send().await
        }
    };
    let mut r = envoyer(session.jeton).await?;
    if r.status() == reqwest::StatusCode::UNAUTHORIZED {
        let nouvelle = compte_serveur::session_pour_jouer().await?;
        r = envoyer(nouvelle.jeton).await?;
    }
    if r.status().is_success() {
        return Ok(r);
    }
    anyhow::bail!(compte_serveur::message_erreur(r).await)
}

pub async fn liste() -> anyhow::Result<Liste> {
    #[derive(Deserialize)]
    struct AmiJson {
        id: String,
        name: String,
        #[serde(default)]
        statut: String,
        #[serde(default)]
        detail: String,
    }
    #[derive(Deserialize)]
    struct Reponse {
        #[serde(default)]
        amis: Vec<AmiJson>,
        #[serde(default)]
        recues: Vec<Profil>,
        #[serde(default)]
        envoyees: Vec<Profil>,
    }
    let r: Reponse = requete(true, "/api/amis", json!({})).await?.json().await?;
    let mut amis: Vec<Ami> = r
        .amis
        .into_iter()
        .map(|a| Ami {
            uuid: a.id,
            nom: a.name,
            statut: match a.statut.as_str() {
                "en_jeu" => Statut::EnJeu,
                "en_ligne" => Statut::EnLigne,
                _ => Statut::HorsLigne,
            },
            detail: a.detail,
        })
        .collect();
    // en jeu, puis en ligne, puis hors ligne ; par nom dans chaque groupe
    amis.sort_by_key(|a| (a.statut as u8, a.nom.to_lowercase()));
    Ok(Liste { amis, recues: r.recues, envoyees: r.envoyees })
}

/// Envoie une demande. `true` : l'autre nous avait déjà demandé, nous sommes amis.
pub async fn demander(pseudo: &str) -> anyhow::Result<(bool, String)> {
    #[derive(Deserialize)]
    struct Reponse {
        etat: String,
        name: String,
    }
    let r: Reponse = requete(false, "/api/amis/demande", json!({ "pseudo": pseudo })).await?.json().await?;
    Ok((r.etat == "acceptee", r.name))
}

pub async fn accepter(uuid: &str) -> anyhow::Result<()> {
    requete(false, "/api/amis/accepter", json!({ "id": uuid })).await.map(|_| ())
}

/// Refuse une demande reçue, ou annule une demande envoyée.
pub async fn refuser(uuid: &str) -> anyhow::Result<()> {
    requete(false, "/api/amis/refuser", json!({ "id": uuid })).await.map(|_| ())
}

pub async fn retirer(uuid: &str) -> anyhow::Result<()> {
    requete(false, "/api/amis/retirer", json!({ "id": uuid })).await.map(|_| ())
}

/// Signale au serveur que le launcher est ouvert (et si une partie tourne).
pub async fn presence(en_jeu: bool, detail: String) -> anyhow::Result<()> {
    requete(false, "/api/presence", json!({ "enJeu": en_jeu, "detail": detail })).await.map(|_| ())
}

/// Une notification du serveur (succès, coffre prêt, ami en ligne, troc, parrainage, saison…).
#[derive(Clone, Debug, Deserialize)]
pub struct Notification {
    #[serde(default)]
    pub titre: String,
    #[serde(default)]
    pub texte: String,
    #[serde(default)]
    pub quand: u64,
}

/// Les notifications arrivées après `apres` (ms), et l'heure du serveur.
pub async fn notifications(apres: u64) -> anyhow::Result<(Vec<Notification>, u64)> {
    #[derive(Deserialize)]
    struct Reponse {
        #[serde(default)]
        notifications: Vec<Notification>,
        #[serde(default)]
        maintenant: u64,
    }
    let r: Reponse = requete(true, &format!("/api/notifications?apres={apres}"), json!({})).await?.json().await?;
    Ok((r.notifications, r.maintenant))
}

/// Le joueur peut-il encore dire qui l'a parrainé (compte récent, pas encore de parrain) ?
pub async fn parrain_a_declarer() -> anyhow::Result<bool> {
    #[derive(Deserialize)]
    struct Reponse {
        #[serde(default, rename = "peutDeclarer")]
        peut_declarer: bool,
    }
    let r: Reponse = requete(true, "/api/parrainage", json!({})).await?.json().await?;
    Ok(r.peut_declarer)
}

/// Pseudo possible : 3 à 16 lettres, chiffres ou « _ » (comme les comptes serveur).
pub fn pseudo_valide(pseudo: &str) -> bool {
    compte_serveur::pseudo_valide(pseudo)
}
