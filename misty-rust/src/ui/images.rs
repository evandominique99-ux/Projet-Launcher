//! Images : logo nuage, icônes distantes (avec cache), images locales.

use super::App;
use slint::{Image, Rgba8Pixel, SharedPixelBuffer};
use std::cell::RefCell;
use std::collections::{HashMap, VecDeque};
use std::path::Path;

/// Icônes gardées au plus : au-delà, les plus anciennes sortent (elles se retéléchargent au besoin).
/// Sans limite, une longue séance dans l'explorateur de mods gardait chaque icône vue jusqu'à la
/// fermeture du launcher.
const MAX_ICONES: usize = 300;

/// Cache des icônes distantes (thread de l'interface seulement).
#[derive(Default)]
pub struct Cache {
    images: RefCell<HashMap<String, Option<Image>>>,
    /// URL dans l'ordre d'arrivée (la plus ancienne en tête)
    ordre: RefCell<VecDeque<String>>,
}

impl Cache {
    fn garder(&self, url: &str, image: Option<Image>) {
        let mut images = self.images.borrow_mut();
        let mut ordre = self.ordre.borrow_mut();
        if images.insert(url.to_string(), image).is_none() {
            ordre.push_back(url.to_string());
        }
        while ordre.len() > MAX_ICONES {
            if let Some(ancienne) = ordre.pop_front() {
                images.remove(&ancienne);
            }
        }
    }
}

/// Le nuage de Misty (vignettes sans image, fond, carte de version).
pub fn logo_nuage() -> Image {
    decoder(include_bytes!("../../assets/logo-nuage.png"), 0).map(Image::from_rgba8).unwrap_or_default()
}

/// Décode une image (fichier ou octets) en tampon de pixels, réduite à `max` pixels de large.
pub fn decoder(octets: &[u8], max: u32) -> Option<SharedPixelBuffer<Rgba8Pixel>> {
    let img = image::load_from_memory(octets).ok()?;
    let img = if max > 0 && img.width() > max {
        img.resize(max, max * img.height() / img.width().max(1), image::imageops::FilterType::Triangle)
    } else {
        img
    };
    Some(tampon(&img.to_rgba8()))
}

/// Logo de l'écran de chargement : le nuage en pixel art (20 × 13, chaque pixel en fait 2) puis
/// « SPARNACRAFT » dans une police 5 × 7 avec son ombre. Une unité = un pixel du logo : 68 × 40,
/// affiché agrandi sans lissage.
pub fn logo_chargement() -> Image {
    const NUAGE: [&str; 13] = [
        ".......#####........",
        ".....#########......",
        "....###########.....",
        "....############....",
        "..###############...",
        ".#################..",
        "####################",
        "####################",
        "####################",
        ".##################.",
        "....................",
        "..########..######..",
        "....................",
    ];
    // les lettres (5 × 7, ligne par ligne)
    const S: &str = "01111100001000001110000010000111110";
    const P: &str = "11110100011000111110100001000010000";
    const A: &str = "01110100011000111111100011000110001";
    const R: &str = "11110100011000111110101001001010001";
    const N: &str = "10001110011010110011100011000110001";
    const C: &str = "01111100001000010000100001000001111";
    const F: &str = "11111100001000011110100001000010000";
    const T: &str = "11111001000010000100001000010000100";
    const LETTRES: [&str; 11] = [S, P, A, R, N, A, C, R, A, F, T];
    const LARGEUR: u32 = 68;
    let (blanc, ligne, ardoise) = (image::Rgba([255, 255, 255, 255]), image::Rgba([0xDC, 0xE6, 0xFF, 255]), image::Rgba([0x3C, 0x54, 0x86, 255]));
    let mut img = image::RgbaImage::new(LARGEUR, 40);
    let nuage_x = (LARGEUR - 40) / 2;
    for (rang, motif) in NUAGE.iter().enumerate() {
        for (col, c) in motif.chars().enumerate() {
            if c == '#' {
                let couleur = if rang > 10 { ligne } else { blanc };
                for (dx, dy) in [(0, 0), (1, 0), (0, 1), (1, 1)] {
                    img.put_pixel(nuage_x + col as u32 * 2 + dx, rang as u32 * 2 + dy, couleur);
                }
            }
        }
    }
    // nom centré sous le nuage : 11 lettres de 5 unités, 1 d'écart (65 de large, plus l'ombre),
    // 6 unités plus bas ; ombre puis pixel
    let (x0, y0) = ((LARGEUR - 66) / 2, 26 + 6);
    for (l, lettre) in LETTRES.iter().enumerate() {
        for (i, c) in lettre.chars().enumerate() {
            if c == '1' {
                let (x, y) = (x0 + l as u32 * 6 + i as u32 % 5, y0 + i as u32 / 5);
                img.put_pixel(x + 1, y + 1, ardoise);
                img.put_pixel(x, y, blanc);
            }
        }
    }
    Image::from_rgba8(tampon(&img))
}

pub fn tampon(rgba: &image::RgbaImage) -> SharedPixelBuffer<Rgba8Pixel> {
    SharedPixelBuffer::<Rgba8Pixel>::clone_from_slice(rgba.as_raw(), rgba.width(), rgba.height())
}

/// Image locale chargée en mémoire (le fichier n'est pas verrouillé). None si illisible.
pub fn depuis_fichier(chemin: &Path, max: u32) -> Option<Image> {
    let octets = std::fs::read(chemin).ok()?;
    decoder(&octets, max).map(Image::from_rgba8)
}


/// Image distante (icône de projet…), téléchargée en arrière-plan et gardée en cache.
pub async fn depuis_url(app: &App, url: &str) -> Option<Image> {
    if url.is_empty() {
        return None;
    }
    if let Some(img) = app.images.images.borrow().get(url) {
        return img.clone();
    }
    let u = url.to_string();
    let tampon = app
        .bg(async move {
            let reponse = crate::services::http::client().get(&u).send().await.ok()?.error_for_status().ok()?;
            let octets = reponse.bytes().await.ok()?;
            tokio::task::spawn_blocking(move || decoder(&octets, 96)).await.ok()?
        })
        .await;
    let image = tampon.map(Image::from_rgba8);
    app.images.garder(url, image.clone());
    image
}

/// Image vide (pour les champs `image` des modèles quand il n'y a rien à afficher).
pub fn vide() -> Image {
    Image::default()
}
