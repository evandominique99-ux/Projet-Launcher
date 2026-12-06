//! Page Amis : amis du serveur, demandes reçues et envoyées, et qui joue en ce moment.
//! Le launcher signale aussi sa présence au serveur chaque minute (voir services::amis).

use super::{dialogs, lancer, modele, page, App};
use crate::services::amis::{self, Liste, Statut};
use crate::services::{journal, loc};
use crate::{AppState, FriendCard, FriendRequest, FriendsState};
use slint::{ComponentHandle, SharedString};
use std::rc::Rc;
use std::time::Duration;

/// Le serveur oublie un joueur après 3 minutes sans signe de vie : présence et liste chaque minute.
const RAFRAICHIR: Duration = Duration::from_secs(60);
/// Durée d'affichage du message d'une action.
const MESSAGE: Duration = Duration::from_secs(4);

#[derive(Default)]
pub struct Etat {
    minuterie: Option<slint::Timer>,
    /// efface le message de la dernière action après quelques secondes
    effacer: slint::Timer,
}

fn s(app: &App) -> FriendsState<'_> {
    app.ui.global::<FriendsState>()
}

fn initiale(nom: &str) -> SharedString {
    nom.chars().next().map(|c| c.to_uppercase().to_string()).unwrap_or_default().into()
}

pub fn installer(app: &Rc<App>) {
    let st = s(app);
    let a = app.clone();
    st.on_add(move || {
        let a = a.clone();
        lancer(async move { ajouter(&a).await });
    });
    let a = app.clone();
    st.on_remove(move |uuid, nom| {
        let a = a.clone();
        lancer(async move {
            let ok = dialogs::confirmer(
                &a,
                &loc::t("Amis_Retirer"),
                &loc::tf("Amis_Retirer_Texte", &[&nom]),
                Some(&loc::t("Amis_Retirer")),
                None,
                true,
            )
            .await;
            if ok {
                let u = uuid.to_string();
                action(&a, async move { amis::retirer(&u).await }, "").await;
            }
        });
    });
    let a = app.clone();
    st.on_accept(move |uuid| {
        let a = a.clone();
        let u = uuid.to_string();
        lancer(async move { action(&a, async move { amis::accepter(&u).await }, &loc::t("Amis_Accepte")).await });
    });
    let a = app.clone();
    st.on_decline(move |uuid| {
        let a = a.clone();
        let u = uuid.to_string();
        lancer(async move { action(&a, async move { amis::refuser(&u).await }, "").await });
    });
    let a = app.clone();
    st.on_refresh(move || {
        let a = a.clone();
        lancer(async move { charger(&a).await });
    });
    let a = app.clone();
    st.on_sign_in(move || super::home::ouvrir_choix(&a));

    // présence chaque minute (launcher ouvert, partie en cours), et la liste si la page est ouverte
    let faible = Rc::downgrade(app);
    let minuterie = slint::Timer::default();
    minuterie.start(slint::TimerMode::Repeated, RAFRAICHIR, move || {
        let Some(a) = faible.upgrade() else { return };
        lancer(async move {
            signaler_presence(&a).await;
            if a.ui.global::<AppState>().get_page() == page::AMIS {
                charger(&a).await;
            }
        });
    });
    app.amis.borrow_mut().minuterie = Some(minuterie);
}

/// Le compte a changé (connexion, déconnexion, mode solo) : présence et page à jour.
pub fn compte_change(app: &Rc<App>) {
    crate::services::notifications::oublier();
    s(app).set_available(amis::disponible());
    if !amis::disponible() {
        afficher(app, Liste::default());
        return;
    }
    let a = app.clone();
    lancer(async move {
        signaler_presence(&a).await;
        charger(&a).await;
    });
}

/// La page s'ouvre : la liste à jour.
pub fn ouvrir(app: &Rc<App>) {
    message(app, "", false);
    s(app).set_available(amis::disponible());
    let a = app.clone();
    lancer(async move { charger(&a).await });
}

async fn signaler_presence(app: &Rc<App>) {
    if !amis::disponible() {
        return;
    }
    let en_jeu = journal::partie_en_cours();
    let detail = if en_jeu { super::home::partie_en_cours_texte(app) } else { String::new() };
    if let Err(e) = app.bg(async move { amis::presence(en_jeu, detail).await }).await {
        journal::info(&format!("Amis : présence non envoyée ({e})"));
    }
    // les notifications du serveur (succès, coffre prêt, ami en ligne…) en notification Windows
    app.bg(crate::services::notifications::verifier()).await;
}

fn afficher(app: &Rc<App>, liste: Liste) {
    let cartes: Vec<FriendCard> = liste
        .amis
        .iter()
        .map(|a| FriendCard {
            uuid: a.uuid.as_str().into(),
            name: a.nom.as_str().into(),
            initial: initiale(&a.nom),
            status: match a.statut {
                Statut::EnJeu => 0,
                Statut::EnLigne => 1,
                Statut::HorsLigne => 2,
            },
            detail: a.detail.as_str().into(),
        })
        .collect();
    let demande = |p: &amis::Profil| FriendRequest { uuid: p.uuid.as_str().into(), name: p.nom.as_str().into(), initial: initiale(&p.nom) };
    let en_ligne = liste.amis.iter().filter(|a| a.statut != Statut::HorsLigne).count();
    let st = s(app);
    st.set_list(modele(cartes));
    st.set_incoming(modele(liste.recues.iter().map(demande).collect()));
    st.set_outgoing(modele(liste.envoyees.iter().map(demande).collect()));
    st.set_online_count(en_ligne as i32);
}

async fn charger(app: &Rc<App>) {
    let st = s(app);
    st.set_available(amis::disponible());
    if !amis::disponible() || st.get_refreshing() {
        return;
    }
    st.set_refreshing(true);
    let resultat = app.bg(amis::liste()).await;
    st.set_refreshing(false);
    match resultat {
        Ok(liste) => {
            st.set_error(SharedString::new());
            afficher(app, liste);
        }
        // serveur injoignable : on garde ce qu'on savait
        Err(e) => st.set_error(loc::tf("Amis_Erreur", &[&e]).into()),
    }
}

/// Une action (accepter, refuser, retirer), puis la liste à jour.
async fn action(app: &Rc<App>, f: impl std::future::Future<Output = anyhow::Result<()>> + Send + 'static, reussite: &str) {
    match app.bg(f).await {
        Ok(()) => message(app, reussite, false),
        Err(e) => message(app, &e.to_string(), true),
    }
    charger(app).await;
}

async fn ajouter(app: &Rc<App>) {
    let st = s(app);
    let pseudo = st.get_name().trim().to_string();
    if pseudo.is_empty() || st.get_adding() {
        return;
    }
    if !amis::pseudo_valide(&pseudo) {
        message(app, &loc::t("Amis_PseudoInvalide"), true);
        return;
    }
    st.set_adding(true);
    message(app, "", false);
    let p = pseudo.clone();
    let resultat = app.bg(async move { amis::demander(&p).await }).await;
    st.set_adding(false);
    match resultat {
        Ok((true, nom)) => {
            st.set_name(SharedString::new());
            message(app, &loc::tf("Amis_Ajoute", &[&nom]), false);
        }
        Ok((false, nom)) => {
            st.set_name(SharedString::new());
            message(app, &loc::tf("Amis_DemandeEnvoyee", &[&nom]), false);
        }
        Err(e) => message(app, &e.to_string(), true),
    }
    charger(app).await;
}

fn message(app: &Rc<App>, texte: &str, erreur: bool) {
    s(app).set_message(texte.into());
    s(app).set_message_error(erreur);
    let etat = app.amis.borrow();
    if texte.is_empty() {
        etat.effacer.stop();
        return;
    }
    let faible = Rc::downgrade(app);
    etat.effacer.start(slint::TimerMode::SingleShot, MESSAGE, move || {
        if let Some(a) = faible.upgrade() {
            s(&a).set_message(SharedString::new());
        }
    });
}
