//! Shaders du jeu rapide (option de la page Packs) : Iris, avec Sodium, posés dans le dossier
//! `mods` du jeu rapide quand une version Fabric se lance. Les shaders eux-mêmes vont dans
//! `shaderpacks` (bouton « Dossier des shaders »), et se choisissent en jeu (Options › Shaders).
//!
//! Les jars posés par le launcher portent le préfixe `projet-shaders-` : ceux d'une autre version
//! de Minecraft (ou tous, quand l'option est coupée) sont retirés au lancement. Un Sodium ou un
//! Iris ajouté à la main n'est jamais touché, et n'est pas installé une deuxième fois.
//! Les profils gardent leur propre gestion des shaders (détail du profil › Shaders).

use super::{download, loc, modrinth, paths, settings};
use std::path::PathBuf;

const ID_IRIS: &str = "YL57xq9U";
const ID_SODIUM: &str = "AANobbMI";
const PREFIXE: &str = "projet-shaders-";

/// L'option est activée.
pub fn actifs() -> bool {
    settings::get_bool(settings::SHADERS, false)
}

/// Dossier des packs de shaders du jeu rapide.
pub fn dossier_shaderpacks() -> PathBuf {
    paths::data_dir().join("shaderpacks")
}

fn dossier_mods() -> PathBuf {
    paths::data_dir().join("mods")
}

/// Noms des fichiers du dossier mods.
fn fichiers(dossier: &std::path::Path) -> Vec<String> {
    std::fs::read_dir(dossier).map(|e| e.flatten().map(|f| f.file_name().to_string_lossy().to_string()).collect()).unwrap_or_default()
}

/// Avant un lancement du jeu rapide : avec `actif` (version Fabric et option cochée), Iris et
/// Sodium pour `version_mc` ; sinon, les jars posés par le launcher sont retirés.
pub async fn preparer(version_mc: &str, actif: bool) -> anyhow::Result<()> {
    let mods = dossier_mods();
    std::fs::create_dir_all(&mods)?;
    let marque = format!("-{version_mc}-");
    for nom in fichiers(&mods) {
        if nom.starts_with(PREFIXE) && (!actif || !nom.contains(&marque)) {
            let _ = std::fs::remove_file(mods.join(&nom));
        }
    }
    if !actif {
        return Ok(());
    }
    let _ = std::fs::create_dir_all(dossier_shaderpacks());
    for (nom_mod, id) in [("sodium", ID_SODIUM), ("iris", ID_IRIS)] {
        let presents = fichiers(&mods);
        let deja = presents.iter().any(|f| {
            let f = f.to_lowercase();
            f.starts_with(&format!("{PREFIXE}{nom_mod}{marque}")) || (!f.starts_with(PREFIXE) && f.starts_with(nom_mod) && f.ends_with(".jar"))
        });
        if deja {
            continue;
        }
        let versions = modrinth::versions(id, Some(&["fabric"][..]), Some(version_mc)).await?;
        let version = versions
            .iter()
            .find(|v| v.version_type == "release")
            .or_else(|| versions.first())
            .ok_or_else(|| anyhow::anyhow!(loc::tf("Shaders_Indisponible", &[&nom_mod, &version_mc])))?;
        let fichier = version.fichier_principal().ok_or_else(|| anyhow::anyhow!(loc::tf("Shaders_Indisponible", &[&nom_mod, &version_mc])))?;
        let destination = mods.join(format!("{PREFIXE}{nom_mod}{marque}{}", fichier.filename));
        download::fichier(&fichier.url, &destination, fichier.hashes.get("sha1").map(String::as_str)).await?;
    }
    Ok(())
}
