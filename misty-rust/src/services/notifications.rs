//! Notifications Windows du serveur : succès débloqué, coffre prêt, ami qui se connecte, offre de
//! troc, parrainage, fin de saison, série de jours en danger…
//!
//! Le launcher les demande au serveur à chaque signe de présence (chaque minute, voir ui/amis.rs)
//! et affiche les nouvelles en notification Windows (« toast »), sous le nom du launcher (AUMID du
//! raccourci du menu Démarrer). On peut les couper dans Paramètres Windows → Notifications.

use super::{amis, journal};
use std::sync::atomic::{AtomicU64, Ordering};

/// L'heure (ms, horloge du serveur) de la dernière notification vue ; 0 : pas encore demandé.
static VU_JUSQUA: AtomicU64 = AtomicU64::new(0);
/// Au démarrage, on ne remontre que les 10 dernières minutes (pas tout l'historique).
const RATTRAPAGE_MS: u64 = 10 * 60 * 1000;
/// Au plus 3 notifications d'un coup : au-delà, une seule qui résume.
const MAX_D_UN_COUP: usize = 3;

/// Demande les nouvelles notifications au serveur et les affiche. À appeler hors du fil de l'interface.
pub async fn verifier() {
    if !amis::disponible() {
        return;
    }
    let vu = VU_JUSQUA.load(Ordering::Relaxed);
    let (liste, maintenant) = match amis::notifications(vu).await {
        Ok(r) => r,
        Err(e) => {
            journal::info(&format!("Notifications : non reçues ({e})"));
            return;
        }
    };
    // la première fois : seulement les récentes
    let liste: Vec<_> = if vu == 0 { liste.into_iter().filter(|n| n.quand + RATTRAPAGE_MS >= maintenant).collect() } else { liste };
    let plus_recent = liste.iter().map(|n| n.quand).max().unwrap_or(0).max(if vu == 0 { maintenant } else { vu });
    VU_JUSQUA.store(plus_recent, Ordering::Relaxed);
    if liste.is_empty() {
        return;
    }
    if liste.len() > MAX_D_UN_COUP {
        let titres: Vec<&str> = liste.iter().rev().take(3).map(|n| n.titre.as_str()).collect();
        afficher(&format!("SparnaCraft · {} nouvelles", liste.len()), &titres.join(" · "));
    } else {
        for n in &liste {
            afficher(&n.titre, &n.texte);
        }
    }
}

/// Le compte change (déconnexion, autre compte) : on repart de zéro.
pub fn oublier() {
    VU_JUSQUA.store(0, Ordering::Relaxed);
}

#[cfg(windows)]
fn afficher(titre: &str, texte: &str) {
    if let Err(e) = toast(titre, texte) {
        journal::info(&format!("Notifications : toast impossible ({e})"));
    }
}

#[cfg(not(windows))]
fn afficher(titre: &str, texte: &str) {
    journal::info(&format!("Notification : {titre} — {texte}"));
}

#[cfg(windows)]
fn toast(titre: &str, texte: &str) -> windows::core::Result<()> {
    use windows::core::HSTRING;
    use windows::Data::Xml::Dom::XmlDocument;
    use windows::UI::Notifications::{ToastNotification, ToastNotificationManager};
    // ce fil peut ne pas avoir initialisé WinRT : on le fait (sans gêner s'il l'est déjà)
    unsafe {
        let _ = windows::Win32::System::WinRT::RoInitialize(windows::Win32::System::WinRT::RO_INIT_MULTITHREADED);
    }
    let echapper = |s: &str| s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;");
    let xml = format!(
        r#"<toast><visual><binding template="ToastGeneric"><text>{}</text><text>{}</text></binding></visual><audio src="ms-winsoundevent:Notification.Default"/></toast>"#,
        echapper(titre),
        echapper(texte)
    );
    let doc = XmlDocument::new()?;
    doc.LoadXml(&HSTRING::from(xml))?;
    let notif = ToastNotification::CreateToastNotification(&doc)?;
    ToastNotificationManager::CreateToastNotifierWithId(&HSTRING::from(super::lanceur::AUMID))?.Show(&notif)
}
