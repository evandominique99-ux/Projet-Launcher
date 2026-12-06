# Serveur d'authentification et site du serveur

Les joueurs se connectent avec un **pseudo et un mot de passe** propres à ton serveur, sans
compte Microsoft, comme sur NationsGlory. Le serveur Minecraft vérifie chaque joueur : personne
ne peut prendre le pseudo d'un autre (contrairement à `online-mode=false`).

Le même programme sert aussi :
- le **site du serveur** (dossier `site/`) : accueil, inscription, connexion, « Mon compte »
  (skin avec aperçu, modèle Steve / Alex, mot de passe) ;
- les **skins** des joueurs, vus en jeu sur le serveur comme en solo ;
- les **amis** du launcher (demandes, présence en ligne / en jeu).

```
Launcher ──(pseudo + mot de passe)──► serveur-auth ◄──(vérification du joueur)── Serveur Minecraft
   └─ lance le jeu avec authlib-injector ─┘    ▲              lancé avec authlib-injector
                                    Site (navigateur)
```

| Adresse | Rôle |
|---|---|
| `/` | le site |
| `/yggdrasil/…` | l'API Yggdrasil (authlib-injector la trouve depuis la racine) |
| `/api/…` | comptes, amis, skins |
| `/textures/<hash>` | les fichiers de skin |

## 1. Lancer le serveur

Node.js 18 ou plus, aucune dépendance :

```powershell
cd serveur-auth
node serveur.js
```

Variables d'environnement :

| Variable | Rôle |
|---|---|
| `PORT` | port d'écoute (8080) |
| `NOM_SERVEUR` | nom affiché (dans authlib-injector) |
| `URL_PUBLIQUE` | **l'adresse vue par les joueurs**, ex. `https://auth.ton-domaine.fr` : elle sert aux liens des skins |
| `DOSSIER_DONNEES` | dossier des données (`./donnees`) |
| `DERRIERE_PROXY=1` | derrière un proxy HTTPS (adresse réelle des joueurs, pour les limites d'essais) |

Le dossier `donnees/` contient les comptes (mots de passe hachés avec scrypt, jamais en clair),
les jetons, les amis, les skins (`textures/`) et la clé de signature `cle-privee.pem`.
**Sauvegarde-le et ne le publie jamais.**

En production, mets-le derrière un proxy HTTPS, par exemple avec Caddy :

```
auth.ton-domaine.fr {
    reverse_proxy localhost:8080
}
```

## 2. Brancher le launcher

Dans `misty-rust/src/services/app_info.rs` :

```rust
pub const AUTH_SERVEUR: &str = "https://auth.ton-domaine.fr";
```

À l'ouverture, le launcher propose **Serveur** (se connecter ou créer son compte) ou **Solo**
(un pseudo, hors ligne). Il garde un jeton, jamais le mot de passe.

Au lancement, il télécharge authlib-injector (une fois) et ajoute
`-javaagent:authlib-injector.jar=<AUTH_SERVEUR>/yggdrasil`, avec les métadonnées du serveur déjà
lues : le jeu démarre même si le serveur d'authentification ne répond pas. En **solo** aussi, pour
que le jeu affiche le skin du compte du même pseudo.

## 3. Brancher le serveur Minecraft

1. Télécharge authlib-injector : <https://github.com/yushijinhun/authlib-injector/releases>
2. Dans `server.properties` :
   - `online-mode=true`
   - `enforce-secure-profile=false` (**obligatoire** : sans compte Microsoft, les joueurs n'ont
     pas de clé de signature du chat, et le serveur les refuserait)
3. Lance le serveur avec l'agent :

```powershell
java -javaagent:authlib-injector-1.2.8.jar=https://auth.ton-domaine.fr/yggdrasil -jar server.jar nogui
```

Avec BungeeCord / Velocity : mets l'agent sur le **proxy** (en online-mode), et les serveurs
derrière restent en `online-mode=false` comme d'habitude.

## 4. Skins

Un joueur change son skin depuis l'onglet **Skin** du launcher (mode Serveur) ou depuis le site
(« Mon compte »). Le skin (PNG 64 × 64 ou 64 × 32, 32 Ko au plus) est gardé dans
`donnees/textures/` et ajouté, signé, au profil du joueur. En jeu :
- **sur le serveur** : tout le monde voit le skin de chaque joueur ;
- **en solo** : le jeu prend le skin du compte serveur qui porte le même pseudo.

| Route | Rôle |
|---|---|
| `GET /api/moi` | le compte connecté (pseudo, date, skin) |
| `POST /api/skin` `{png, fin}` | nouveau skin (PNG en base64, `fin` : modèle Alex) |
| `POST /api/skin/supprimer` | revenir au skin par défaut |
| `GET /api/skin/<uuid>` | skin d'un joueur (public : le launcher affiche les têtes) |
| `POST /api/motdepasse` `{ancien, nouveau}` | changer de mot de passe (ferme les autres sessions) |

Le jeu Java (Minecraft 26.3 et plus) a besoin d'**authlib-injector 1.2.8 ou plus** : avant, il
ignorait ce serveur et gardait le skin par défaut. Le launcher télécharge la bonne version tout seul.
Pour ton serveur Minecraft, utilise aussi la 1.2.8 (étape 3).

## 5. Cosmétiques : capes, chapeaux, masques, ailes

241 cosmétiques (51 capes, 54 chapeaux, 58 masques et 78 sacs à dos), en cinq raretés (commun, rare, épique, légendaire, mythique). Tous se voient en
jeu **sans mod**, pour tous les joueurs :

- **capes** : des textures de cape normales (64 × 32), dans le dos et sur les élytres ;
- **chapeaux** et **masques** : dessinés sur le calque de la tête ; le serveur les pose sur le skin
  du joueur (le chapeau, puis le masque par-dessus). Un casque qui couvre tout le visage
  (`"visage": true` au catalogue, comme le casque de chevalier) ne laisse pas voir de masque ;
- **sacs à dos** (type `ailes` au catalogue) : tout ce qui se porte dans le dos (sacs, armes,
  boucliers, ailes). Dessinés sur le calque du corps du skin (le dos, les côtés, les bretelles sur la
  poitrine), posés par le serveur comme les chapeaux : visibles sans mod, même sans élytres. Les vraies
  ailes (`elytres: true`) ont en plus une texture d'élytres (`ELYTRA` du profil) qui s'ouvre quand le
  joueur porte des élytres ; sans élytres, elles sont repliées sur le dos.

**Modèles 3D.** Chaque chapeau, masque et objet de dos a aussi un vrai modèle en cubes, avec du
relief (bords de chapeau, cornes, bec, visière, épées et sacs qui dépassent) :
`cosmetiques/modeles/<id>.json`, créé par `outils/modeles-3d.js` (lancé par le générateur) et servi
à l'adresse `/modeles/<id>.json` (champ `modele` de `/api/cosmetiques`, `/api/moi`, `/api/skin/<uuid>`).
Le site et le launcher affichent ce modèle sur le personnage et dans les vignettes, à la place du
dessin sur le skin. Format : `{ "parties": [{ "os": "tete" | "corps", "pivot", "rot", "cubes": [[x1, y1,
z1, x2, y2, z2, "#couleur"]] }] }`, en pixels du skin (tête : y de 0 au cou à 8 en haut, z vers le
visage ; corps : y de 0 à la taille à 12 aux épaules, z vers la poitrine). **En jeu avec Horizon**, sans
aucun mod : Horizon dessine des cosmétiques en 3D qu'il lit sur un service web, et ce serveur répond
comme ce service (`horizon.js`) : `POST /v1/worn` (ce que portent les joueurs) et
`GET /v1/items/<id>` (l'objet au format d'Horizon : 21 boîtes au plus, texture 64 × 64). Le launcher lance
Horizon avec `HORIZON_COSMETICS_API` = l'adresse du serveur (compte serveur). `node outils/verifier-horizon.js`
vérifie que les objets en 3D, dans chacun de leurs styles (1 303 en tout), respectent les limites d'Horizon.
Avec le jeu Java (NeoForge…), il faudra un mod côté joueur ; d'ici là, il montre la version dessinée sur le skin.

**Styles** (comme les styles d'une tenue) : chaque cosmétique en 3D se porte en plusieurs styles, que
le joueur choisit dans sa fiche sur le site (`POST /api/cosmetiques/style` `{id, style}`, gardé dans
`styles` du compte). Les grands personnages d'`outils/personnages.js` ont leurs styles dessinés à la
main, avec parfois une autre forme : les cheveux du super guerrier (7 styles, du noir de base à
l'instinct ultime, cheveux longs au niveau 3, éclairs au niveau 2), le masque du héros araignée (7),
le casque du seigneur sombre (6), le visage du clown fou (5) et le masque du chevalier noir (8). Tous les
autres reçoivent l'original et six styles de couleur (Ombre, Or pur, Givre, Braise, Jade, Néon) qui
gardent les ombres du modèle. Chaque style a sa texture et son modèle : `<id>--<style>.png` et
`modeles/<id>--<style>.json` (le premier style garde `<id>`). Le serveur envoie partout (skin en jeu,
`/api/moi`, Horizon) le style choisi.

**Rareté des styles.** Chaque style a un `acces` : `inclus` (avec le cosmétique), `jetons` (s'achète :
`POST /api/cosmetiques/acheter-style` `{id, style}`, prix selon la rareté du cosmétique, `PRIX_STYLE`
dans le générateur) ou `vote` (gagné à un palier du mois : `styles` d'un palier dans `votes.json`, ou
`familles` pour toute une famille, comme le Néon de la Clé de diamant). Styles de couleur : Ombre et
Givre inclus, Jade et Braise à acheter, Or pur deux fois plus cher, Néon aux paliers. Ce que le joueur
a débloqué est gardé dans `stylesDebloques` et `famillesStyles` du compte.

**Économie.** Les jetons sont les points de vote (≈ 120 par mois pour un joueur actif, plus les
paliers). Prix : rare 25, épique 60, légendaire 150 (un mois de votes), mythique 400 quand il est en
vente (la plupart ne sortent qu'à la loterie). Styles : 8 à 80 jetons selon la rareté.

**Décrits en 3D seulement.** Les nouveautés (`outils/nouveautes.js`) et les épées (`outils/armes.js`)
n'ont qu'une `forme3d(vx, style)` : le générateur en déduit le dessin du skin pour le jeu sans mod
(chaque pixel prend la couleur du voxel juste devant lui). Les épées ont deux styles de forme : de
travers dans le dos dans leur fourreau, ou à la ceinture. L'atelier Create (`outils/mecanique.js` :
roues dentées, montgolfière, moulin, chaudière, scaphandre…) a ses styles de matière (Andésite, Laiton,
Cuivre, Cuivre oxydé, et Brasier : la famille `brasier`, au palier Fidèle 80).

**Rien au-dessus de la tête.** Les objets de dos s'arrêtent juste au-dessus des épaules : les épées
dans le dos ont leur pommeau à y = 13,5, et `Voxels.plafonner()` (modeles-3d.js) descend tout objet
de dos qui monterait plus haut que y = 16, sans bouger les bretelles. Le Néon passe le noir, le blanc et
les gris en dégradé néon, pour se voir sur tous les cosmétiques.

**Les cosmétiques sur mesure** (`surMesure: true` au catalogue) : le joueur les dessine pixel par pixel
sur le site, et le serveur garde son dessin dans `dessins` du compte (`{ pixels, hash, cle }`).
- **La Toile du créateur** (cape, `jackpot: true`) : le gros lot de la
loterie, tiré à part avant tout le reste (`LOTERIE.jackpot` : 0,2 %). Le joueur la dessine pixel par
pixel sur le site (fiche de la cape → Atelier : 10 × 16 pixels, crayon, gomme, pot de peinture,
pipette, miroir, chaque pixel essayé en direct). Le serveur fabrique la texture 64 × 32 (doublure,
tranches, élytres) et la garde dans `capeSurMesure` du compte. Elle ne s'échange pas au troc ; le
launcher la porte et renvoie vers le site pour la modifier.
- **La Bannière de faction** (dans le dos, rare, 25 jetons) : sans manche, une toile de 8 × 12 à plat
  dans le dos, tenue par une barre dorée sur les épaules (`drapeau.js`). Le serveur en fabrique le
  calque du skin et le modèle 3D du joueur (`donnees/modeles-perso/<id>--perso-<hash>.json`, servi
  sous `/modeles/`, et converti pour Horizon). Elle s'échange au troc, vierge : le dessin reste à son
  auteur.
Le joueur les choisit dans l'onglet **Skin** du launcher ou sur le site (« Mon compte → Cosmétiques »,
avec le personnage en 3D pour les essayer).

- `cosmetiques/catalogue.json` et les PNG (`capes/`, `chapeaux/`, `masques/`, `ailes/`) sont créés
  par `node outils/generer-cosmetiques.js` ; les cosmétiques « culture » (histoire, mythes, art,
  clins d'œil) sont dans `outils/cosmetiques-culture.js`. Les personnages d'œuvres protégées ne sont
  ni nommés ni copiés (pas de logo) : ce sont des hommages.
- `acces` : `libre` (tout le monde), `points` (s'achète avec les points de vote, `prix`), `vote`
  (paliers du mois), `loterie` (seulement à la loterie), `donateur`, `equipe`, `unique` (un seul
  joueur au monde : l'admin le donne, et le serveur refuse de le donner à un second).
- Débloquer un cosmétique pour un joueur (don, pièce unique) :

```powershell
Invoke-RestMethod https://auth.ton-domaine.fr/api/admin/debloquer -Method Post -Headers @{"X-Cle-Admin"="<la clé>"} -ContentType "application/json" -Body '{"pseudo":"Evan","id":"fondateur"}'
```

  (`"retirer": true` pour l'enlever ; la clé est celle de l'espace admin, `donnees/cle-admin.txt`).

**Loterie** (page Boutique du site) : un tour gratuit par jour et par joueur, plus les tours des
clés de vote. Chances : commun 50 %, rare 25 %, épique 12,5 %, légendaire 7 %, mythique 1 % ;
les 4,5 % restants donnent 5 points. Le joueur gagne un cosmétique de la rareté tirée qu'il n'a pas
encore (jamais une pièce unique ni un cosmétique de l'équipe) ; s'il les a tous, des points. Les
chances se règlent en haut de `serveur.js` (`LOTERIE`).

| Route | Rôle |
|---|---|
| `GET /api/cosmetiques` | le catalogue ; avec un jeton : `possede`, ce qui est porté, les points |
| `POST /api/cosmetiques/porter` `{id}` ou `{id: null, type}` | porter, ou enlever un type |
| `POST /api/cosmetiques/acheter` `{id}` | acheter avec les points de vote |
| `POST /api/cosmetiques/style` `{id, style}` | choisir le style d'un cosmétique qu'on possède |
| `POST /api/cosmetiques/acheter-style` `{id, style}` | acheter un style avec ses jetons |
| `POST /api/cosmetiques/armure` `{actif}` | cosmétiques par-dessus l'armure (`surArmure` du compte : dans Horizon, les objets 15 % plus grands, clé `<id>--armure`) |
| `GET /api/loterie` · `POST /api/loterie/tirer` | la loterie (`jackpot` : le gros lot) |
| `GET /api/sur-mesure?id=` · `POST /api/sur-mesure` `{id, pixels}` | le dessin d'un cosmétique sur mesure (couleurs « #rrggbb » : 10 × 16 pour la cape, 8 × 12 pour le drapeau) |
| `POST /api/admin/debloquer` `{pseudo, id, retirer}` | débloquer / retirer (en-tête `X-Cle-Admin`) |

Les règles de Mojang permettent de vendre ou d'offrir des cosmétiques s'ils ne donnent **aucun
avantage en jeu** : c'est le cas de tous ceux-ci.

**Skins du mode solo** : un joueur sans compte qui applique un skin dans le launcher l'envoie pour
son pseudo hors ligne ; le serveur le garde (`donnees/skins-solo.json`) et le jeu le voit en solo.
Seul son launcher peut le changer pendant 30 jours ; un pseudo qui est un compte est refusé.
## 5 bis. Votes

La page **Voter** du site liste les sites de vote, donne des points à chaque vote (un par délai
du site), affiche le top voteurs du mois et un message à copier pour faire connaître le serveur
sur les forums. Tout se règle dans `votes.json` (à côté de `serveur.js`) :

- `sites` : inscris SparnaCraft sur des sites de classement de serveurs Minecraft français, puis
  mets ici l'adresse de **ta** page de vote sur chacun (`url`), le délai entre deux votes
  (`delaiHeures`, celui du site) et les points gagnés.
- `verification` (conseillé) : la plupart des sites de vote donnent une API qui dit si une IP a voté.
  Mets son adresse avec `{ip}` (et/ou `{pseudo}`) et le texte que la réponse contient quand c'est bon :
  `"verification": { "url": "https://…/api/…?ip={ip}", "contient": "\"vote\":true" }`.
  Sans vérification, le site croit le joueur sur parole (une fois par délai).
- `commandes` : lancées sur le serveur Minecraft à chaque vote, si le joueur est en jeu (sinon la
  récompense attend et il la récupère depuis la page Voter).
- `boutique` : ce que les points permettent d'obtenir en jeu (le joueur doit être connecté).
- `paliers` : les paliers du mois (10, 20, 30, 40, 45, 50 votes, puis tous les 5) ; chacun donne une
  clé (`tours` de loterie : 1 à 10 votes, jusqu'à 10 à 50), des points, parfois un cosmétique. Ils
  repartent de zéro le 1er du mois.

Les récompenses en jeu passent par **RCON** (la console à distance de Minecraft). Dans le
`server.properties` du serveur Minecraft : `enable-rcon=true`, `rcon.port=25575`,
`rcon.password=<un long mot de passe>`, puis lance ce serveur avec `RCON_HOTE`, `RCON_PORT` et
`RCON_MDP`. Sans RCON, les points sont comptés et la boutique reste fermée. Ne rends jamais le port
RCON accessible depuis Internet.

## 5 bis bis. Le distributeur (ATM)

Le bouton **ATM** de la barre du haut ouvre la page `#distributeur` : un porte-monnaie de
**crédits** par joueur (gardé dans `donnees/votes-joueurs.json`). Le joueur y prend un bonus par
jour, échange ses points de vote contre des crédits, puis les **retire en jeu** : le serveur lance la
commande RCON du distributeur (s'il n'est pas en jeu, elle attend sa prochaine connexion, comme les
récompenses de vote). Tout se règle dans `votes.json`, bloc `distributeur` :

- `commande` : la commande d'économie du serveur Minecraft, avec `{pseudo}` et `{montant}`
  (EssentialsX : `eco give {pseudo} {montant}`) ;
- `bonusJour`, `creditsParPoint`, `retraitMin`, `retraitMax`, `monnaie` (le nom affiché), `actif`.

Sans RCON (`RCON_HOTE`, `RCON_MDP`), les crédits s'accumulent et les retraits sont refusés avec un
message ; le voyant de la machine est rouge. Routes : `GET /api/distributeur`,
`POST /api/distributeur/bonus`, `POST /api/distributeur/convertir` `{points}`,
`POST /api/distributeur/retirer` `{montant}`.

## 5 bis ter. Le troc

Menu du compte → **Troc** (`#troc`, `troc.js`) : deux joueurs s'échangent des cosmétiques, avec des
**jetons** (les points de vote) pour équilibrer. Chaque cosmétique reçu coûte une taxe en jetons,
payée par celui qui le reçoit au moment de l'échange : commun 1, rare 4, épique 10, légendaire 25,
mythique 60 (`TAXE` dans `troc.js`). Les cosmétiques gratuits et ceux de l'équipe ne s'échangent
pas ; les pièces uniques changent de propriétaire. 6 cosmétiques au plus de chaque côté, 10 offres
en attente par joueur, expiration au bout de 7 jours. Tout est revérifié quand l'offre est acceptée
(objets encore là, jetons suffisants), et un objet donné est aussi retiré s'il était porté. Les
offres sont gardées dans `donnees/trocs.json`.

Routes : `GET /api/troc` (jetons, inventaire échangeable, offres), `GET /api/troc/joueur?pseudo=`,
`POST /api/troc/proposer` `{pseudo, donne:[ids], demande:[ids], jetonsDonnes, jetonsDemandes, message}`,
`POST /api/troc/accepter|refuser|annuler` `{id}`. `GET /api/moi` donne aussi `jetons` et `trocs`
(offres reçues en attente, pastille du menu).

## 5 bis quater. Le support : la bulle Brume

Un petit nuage en bas à droite de chaque page (`site/support.js`, `site/support.css`). Il répond seul
aux questions courantes à partir de la base `BASE` de `site/support.js` (titre, mots-clés, réponse,
liens) : pour ajouter une réponse, ajouter une entrée et ses mots-clés. Les mots sont comparés sans
accents, au radical, avec une faute de frappe tolérée ; une expression de plusieurs mots doit être
entière. Quand Brume ne sait pas, ou que le joueur clique « Non, aller plus loin », elle propose les
sujets proches puis un formulaire pour l'équipe. Le lien `#support` ouvre la bulle.

Les demandes sont gardées dans `donnees/support.json` (`support.js`, 2000 au plus). L'équipe y
répond depuis le panneau, onglet **Support** ; le joueur voit « L'équipe SparnaCraft », jamais le
pseudo du staff, et reçoit une notification. Chaque membre de l'équipe est prévenu d'une nouvelle
demande ou d'une réponse du joueur (notification `support-equipe`), et le nombre de demandes ouvertes
s'affiche en pastille sur le Panneau (`support` dans `/api/moi`) et sur l'onglet Support.

| Route | Rôle |
|---|---|
| `POST /api/support/demande` | `{sujet, message, contact?, questions?}`, avec ou sans compte (sans compte, `contact` obligatoire). 4 demandes par heure et par adresse |
| `GET /api/support/mes-demandes` | les demandes du joueur connecté et leurs réponses |
| `POST /api/support/ajouter` | `{id, message}` : le joueur répond, la demande se rouvre |
| `GET /api/panneau/support` | panneau (équipe) : toutes les demandes |
| `POST /api/panneau/support/repondre` | `{id, texte}` |
| `POST /api/panneau/support/statut` | `{id, statut}` : `ouverte`, `repondue`, `fermee` |

## 5 bis quinquies. Les entreprises (/entreprise, /etp)

`entreprises.js`, données dans `donnees/entreprises.json`. L'écran est dans le mod Horizon
`mod_market` (`src/entreprise.rs`) ; le site n'a pas encore de page. En jeu : `/entreprise` ou
`/etp` (l'annuaire), `/entreprise creer` (fonder), `/my entreprise` ou `/my etp` (mes entreprises,
un clic ouvre le panneau). Un joueur est dans 3 entreprises au plus (`ENTREPRISES_MAX`).
Fonder coûte 500 jetons (`CREATION`). Les 8 métiers (`TYPES`) et les 4 améliorations
(`AMELIORATIONS`, 3 niveaux chacune) se règlent en tête du fichier : pour un nouveau métier, ajouter
une entrée avec son icône (objet vanilla : le build Horizon n'a pas Create) et ses contrats
`[objet, nom, prix, lot]`, et sa place de départ dans `PLACES_DEPART` (1 ou 2).
XP pour le niveau n : `150 × (n-1) × n`, niveau 10 au plus.

Les routes d'une entreprise visent celle donnée par `?e=<id>` (sinon la première du joueur) :
le mod l'ajoute à chaque appel. Rôles : `patron` (affiché « Dirigeant »), `directeur` (« Cadre »),
`employe` (« Employé ») ; les identifiants ne changent pas, seuls les noms affichés. Chaque membre
de la vue porte `nomRole`, `visage` (64 couleurs `rrggbb`, la tête 8 × 8 de son skin avec le
calque du chapeau, fournie par `visageDe` de `serveur.js`) et `autres` (ses autres entreprises).

Statuts (`STATUTS`) : Indépendant, Micro-entreprise, TPE, PME, Grande entreprise, Kador. Chacun a
ses quêtes `[mesure, cible, nom]` (contrats, livres, tresor, jours, niveau, membres, logo,
services, mandats, ameliorations), un prix payé par la trésorerie, des places en plus et ce qu'il
débloque. `STATUT_POUR` dit quel statut il faut pour le logo, les salaires, les services et
mandats, les améliorations et le recrutement ouvert ; `TAXE_STATUT` la taxe de retrait par statut.
Places : `PLACES_DEPART` + places du statut + 2 par niveau de Bureaux (+1 par statut pour la
restauration). La vue renvoie `evolution` : la liste des statuts, le suivant avec ses quêtes et
leur progression, et `pour` (ce qui est ouvert ou non).

Chaque consultation rattrape les jours manqués (7 au plus) : salaires versés depuis la trésorerie,
intérêts de l'alchimie, contrats expirés (48 h, 72 h pour le transport) remplacés, nouveaux contrats
du jour (jour compté à l'heure de Paris). Les mouvements de jetons ont les types
`entreprise-creation`, `-depot`, `-retrait`, `-salaire`, `-mandat` et `-remboursement`.

Retrait et dissolution sont taxés (`TAXE_STATUT`, 10 % puis moins au sommet) : le joueur reçoit le
montant moins la taxe, qui sort de l'économie. Le logo fait 16 × 16 pixels (`LOGO_COTE`), un
chiffre en base 32 par pixel (`LOGO_CHIFFRES`) qui renvoie à `PALETTE_LOGO` (26 couleurs, 0 :
transparent ; les 16 premières n'ont pas bougé, les anciens logos restent bons). Les services sont
un texte libre (`services`, 600 caractères et 12 lignes au plus). Les mandats (`donnees.mandats`) :
le client décrit sa demande et paie le prix convenu d'avance, les jetons sont gardés ; l'entreprise
accepte (échéance à 7 jours, `DELAI_MANDAT`), livre, puis le client confirme et la trésorerie est
payée (seule au bout de 3 jours, `CONFIRMATION_AUTO_MS`). Refus, abandon ou annulation après
l'échéance remboursent le client. 5 mandats en cours au plus par client.

| Route | Rôle |
|---|---|
| `GET /api/entreprise` | l'entreprise ouverte (ou `null`), `mesEntreprises`, mes invitations et candidatures |
| `GET /api/entreprise/annuaire` | toutes les entreprises, classées |
| `POST /api/entreprise/creer` | `{nom, tag, type, description?}` |
| `POST /api/entreprise/rejoindre` | `{id, message?}` : entre directement si le recrutement est ouvert ou si on est invité, sinon candidature |
| `POST /api/entreprise/annuler-candidature`, `/refuser-invitation` | `{id}` |
| `POST /api/entreprise/inviter`, `/annuler-invitation` | dirigeant ou cadre : `{pseudo}` / `{uuid}` |
| `POST /api/entreprise/candidature` | dirigeant ou cadre : `{uuid, accepter}` |
| `POST /api/entreprise/role`, `/ceder` | dirigeant : `{uuid, role}` / `{uuid}` |
| `POST /api/entreprise/renvoyer` | `{uuid}` (un cadre ne renvoie que des employés) |
| `POST /api/entreprise/quitter` | le dirigeant doit d'abord céder |
| `POST /api/entreprise/dissoudre` | dirigeant : `{nom}` exact ; la trésorerie lui revient |
| `POST /api/entreprise/deposer`, `/retirer` | `{montant}` (retrait : dirigeant seul) |
| `POST /api/entreprise/statut` | dirigeant : passe au statut suivant si les quêtes sont faites (paie le prix) |
| `POST /api/entreprise/ameliorer` | dirigeant ou cadre : `{id}` (statut PME) |
| `POST /api/entreprise/livrer` | `{contrat}` : depuis le dépôt du market |
| `POST /api/entreprise/jeu/livrer` | le mod : `{contrat, objet, quantite, comp?}` après avoir pris les objets dans l'inventaire (rendus si refus) ; objets neufs seulement |
| `POST /api/entreprise/logo` | dirigeant ou cadre : `{logo}`, 256 chiffres en base 32 (tout à 0 : retiré) |
| `POST /api/entreprise/services` | dirigeant ou cadre : `{texte}` (statut TPE) |
| `POST /api/entreprise/mandater` | `{entreprise, prix, message}` : paie d'avance une entreprise TPE ou plus |
| `POST /api/entreprise/mandat` | `{id, action}` : l'entreprise `accepter`, `livrer`, `refuser`, `abandonner` ; le client `annuler`, `confirmer` |
| `POST /api/entreprise/reglages` | `{annonce?, description?, recrutement?, salaires?}` (salaires : dirigeant seul) |

## 5 ter. Connexion avec Google, Discord ou Microsoft

Les boutons « Continuer avec… » du site s'activent dès qu'un fournisseur a son identifiant et son
secret. Crée une application chez chacun, avec comme adresse de retour (redirect URI)
`<URL_PUBLIQUE>/oauth/google/retour` (ou `discord`, `microsoft`) :

| Fournisseur | Où | Variables |
|---|---|---|
| Google | console.cloud.google.com → API et services → Identifiants → ID client OAuth (application Web) | `GOOGLE_ID`, `GOOGLE_SECRET` |
| Discord | discord.com/developers/applications → OAuth2 | `DISCORD_ID`, `DISCORD_SECRET` |
| Microsoft | portal.azure.com → Inscriptions d'applications (comptes personnels et professionnels) | `MICROSOFT_ID`, `MICROSOFT_SECRET` |

Un nouveau joueur n'a rien à remplir : son compte est créé tout de suite, avec un pseudo tiré de son
nom (« Evan Dupont » → `EvanDupont`, ou `EvanDupont482` s'il est pris). Les mêmes boutons sont dans
le launcher (écran d'entrée) : le navigateur s'ouvre, le joueur se connecte, et le launcher récupère
sa session tout seul. Un joueur déjà inscrit peut lier son compte Google & co depuis Paramètres →
Comptes, et un compte Google peut aussi choisir un mot de passe au même endroit.

## 5 ter bis. Espace admin

`<URL_PUBLIQUE>/#admin` (pas dans le menu) : la liste des comptes (pseudo, e-mail, mode de
connexion, dates) et un bouton « Nouveau mot de passe » qui donne un mot de passe provisoire à
transmettre au joueur. Les mots de passe ne sont jamais gardés en clair (seulement leur empreinte) :
personne, même l'admin, ne peut les relire, mais on peut toujours en redonner un.

La clé d'admin est dans `donnees/cle-admin.txt` (ou la variable `CLE_ADMIN`, prioritaire). Après
5 clés fausses, une adresse est bloquée un quart d'heure. Elle sert aussi à `/api/admin/debloquer`
(capes de donateur).

## 5 quater. Copie des comptes dans Notion

Chaque compte est copié dans la base « 👤 Comptes joueurs » du « QG SparnaCraft » (espace Notion SparnaCraft) : pseudo, UUID, date,
mode de connexion, e-mail des comptes Google & co, skin, cape, cosmétiques portés, points, crédits ATM, votes, amis ; jamais de mot de passe :

1. notion.so/profile/integrations → « Nouvelle intégration » (interne), copie son jeton secret.
2. Dans Notion, sur la base « 👤 Comptes joueurs » : ⋯ → Connexions → ajoute ton intégration.
3. Lance le serveur avec `NOTION_TOKEN=<jeton>` et `NOTION_BASE=41f3f8c985178107bc51df393c9f0550`.

Les colonnes « Rôle » et « Statut » sont posées à la création du compte, puis c'est l'équipe qui
les gère dans Notion.

Les détenteurs des cosmétiques les plus rares (légendaires, mythiques, pièces uniques) vont aussi
dans la base « ✨ Cosmétiques » (colonnes « Détenteurs » et « Nombre de détenteurs », ligne trouvée
par son « Identifiant ») : connecte l'intégration à cette base aussi et ajoute
`NOTION_COSMETIQUES=41f3f8c985178142a484ef4f47c00d1b`. La page « 📖 Catalogue des cosmétiques » du
QG les résume, avec les planches de tous les designs.

## 5 quinquies. Le site

| Variable | Rôle |
|---|---|
| `URL_TELECHARGEMENT` | le bouton « Télécharger » (par défaut : la dernière release GitHub du launcher) |
| `URL_CARTE` | la carte en direct (BlueMap, Dynmap…) affichée dans l'onglet Carte |
| `URL_DISCORD` | le lien Discord (barre du haut, accueil, bas de page) ; par défaut https://discord.gg/WKBTk4XkdG |
| `ADRESSE_MC` | l'adresse du serveur Minecraft |

Le contenu du Wiki est dans `site/app.js` (tableau `WIKI`), celui du Règlement dans
`site/index.html` (section `page-reglement`, une règle par `<li>`) : les passages « À compléter »
attendent tes textes.

**Wiki → Objets du jeu** (`#wiki?p=objets`, une fiche directe : `#wiki?p=objets&o=engrenage`) :
l'encyclopédie des objets, un onglet par mod. Create y est complet (≈ 155 objets en 11 chapitres :
matériaux, force, transmission, traitement, contraptions, fluides, logistique, redstone, outils,
composants, trains), avec un guide et les recettes en images.
- `site/wiki-objets.js` puis `site/wiki-objets-2.js` : les données (`WIKI_MODS`, et `WIKI_VANILLE`
  pour les noms fr/en des ingrédients vanilla, d'id `v:…`). Chaque objet a un `id`, son nom
  français `fr`, son nom anglais `en` (entre parenthèses, au cas où la traduction du jeu diffère),
  `role` (à quoi ça sert), `utilisation` et `astuces` (listes), `ou` (où le trouver, couches Y des
  minerais), `craft` (recettes) et `lie` (« Voir aussi »). Pour ajouter un mod : un élément de plus
  dans `WIKI_MODS`, son onglet apparaît tout seul.
- Format des recettes (`craft`), décrit en tête de `wiki-objets.js` :
  `atelier` (grille `g` + clés `k`, n), `sans-forme` (liste `e`), `application` (`sur` + `avec`),
  une machine (`melange`, `compactage`, `pressage`, `concassage`, `meule`, `lavage`, `fonte`,
  `fumage`, `hantise`, `remplissage`, `vidage`, `coupe`, `polissage` : entrées `e`, sorties `s`
  avec nombre et chance %, `chaleur`), `assemblage` (séquencé : `base`, `etapes`, `boucles`, `s`)
  et `texte`. Recettes d'après Create 6 pour NeoForge 1.21 : à corriger si une version change.
- `site/wiki3d.js` : le moteur 3D (rendu « Minecraft » : contour d'un pixel, dessus clair, côtés
  sombres ; textures casing, pierre, minerai…) et `icone(id)`, l'image des cases de recette.
- `site/wiki-modeles.js` : les modèles (clé = id de l'objet, ou `modele` dans l'objet ; `v:…` pour
  les ingrédients vanilla). Un modèle est une liste de boîtes `B([x1,y1,z1], [x2,y2,z2], texture)`
  en 1/16 de bloc ; des `pieces` avec `tourne: [axe, vitesse]` s'animent. Pas de WebGL.
- `site/wiki-encyclo.js` : la page (recherche sans accents en français ou en anglais, puis dans les
  descriptions ; filtres par chapitre ; fiche qu'on fait tourner à la souris, avec le guide et les
  recettes ; clic sur un ingrédient → sa fiche ; ← → pour passer d'un objet à l'autre).
- Vérification après une modification : chaque objet et chaque ingrédient de recette doit avoir un
  modèle, chaque `lie` et chaque clé de grille doivent exister (la console du navigateur signale un
  modèle qui plante).

## 6. Horizon (le client en Rust)

Horizon ne charge pas authlib-injector, mais il lit les adresses de ses services dans
`HORIZON_API_DISCOVERY`. Ce serveur les fournit (`/discovery/minecraft/client`,
`/minecraftservices/...`). Avec un compte serveur, le launcher lance donc Horizon connecté à ce
serveur : il s'y annonce en rejoignant un serveur et y lit les profils. En solo, le skin et la cape
passent par `HORIZON_OFFLINE_SKIN` / `HORIZON_OFFLINE_CAPE` (builds récents d'Horizon seulement).

Horizon ne charge pas les mods Java : il ne peut rejoindre qu'un serveur sans mods, en 26.3.

## 7. Amis (système social)

Toutes ces routes demandent le jeton du joueur dans `Authorization: Bearer <accessToken>` :

| Route | Rôle |
|---|---|
| `GET /api/amis` | amis (avec `statut` : `en_jeu`, `en_ligne`, `hors_ligne`), demandes `recues` et `envoyees` |
| `POST /api/amis/demande` `{pseudo}` | envoie une demande (deux demandes croisées = amis directement) |
| `POST /api/amis/accepter` `{id}` | accepte une demande reçue |
| `POST /api/amis/refuser` `{id}` | refuse une demande reçue, ou annule une demande envoyée |
| `POST /api/amis/retirer` `{id}` | retire un ami |
| `POST /api/presence` `{enJeu, detail}` | le launcher signale qu'il est ouvert, chaque minute |

Un joueur sans signe de vie depuis 3 minutes est hors ligne. Les amitiés et les demandes sont dans
`donnees/amis.json` ; la présence reste en mémoire.

## 7 bis. Communauté : articles, classements, profils (communaute.js)

Le menu « Communauté » du site (à la place de l'onglet Carte) mène à quatre pages : `#articles`,
`#carte`, `#top` et `#joueurs` (`#joueurs?p=<pseudo>` : un profil). Le code serveur est dans
`communaute.js`, celui du site dans `site/communaute.js` et `site/communaute.css`.

| Route | Rôle |
|---|---|
| `GET /api/articles` | les articles publiés (épinglés d'abord, puis du plus récent au plus ancien) |
| `POST /api/admin/articles` | espace admin (`X-Cle-Admin`) : `{liste}`, `{id?, titre, texte, resume, categorie, epingle, brouillon}`, `{supprimer, id}` |
| `GET /api/communaute/top?type=…` | un classement (50 premiers) ; avec un jeton, la place du joueur. Types : `temps`, `serie`, `jetons`, `votes`, `votes-mois`, `cosmetiques`, `collection`, `amis`, `parties` |
| `GET /api/communaute/joueurs?q=…` | recherche par pseudo (20 au plus ; sans `q` : les joueurs en ligne puis les derniers venus) |
| `GET /api/communaute/joueur?pseudo=…` | profil public ; avec un jeton, `relation` : `moi`, `ami`, `envoyee`, `recue`, `aucune` |

- **Articles** : écrits depuis l'espace admin du site (`#admin`, section Articles), gardés dans
  `donnees/articles.json`. Tant que ce fichier n'existe pas, deux articles de départ s'affichent.
  Dans le texte : une ligne vide = un paragraphe, `## ` = un intertitre, `- ` = une liste.
- **Profil public** : seulement ce qui se voit déjà en jeu ou sur le site (pseudo, skin,
  cosmétiques, statistiques). Jamais l'e-mail, les comptes liés ni les sessions.
- **Série** (`compte.serie` : `{jour, jours, record}`) : un jour de plus quand le joueur est en jeu
  un nouveau jour (heure de Paris) ; elle retombe à 0 s'il saute un jour.
- **Collection** : chaque cosmétique débloqué vaut selon sa rareté (commun 1, rare 3, épique 8,
  légendaire 20, mythique 50). Les cosmétiques gratuits ne comptent pas.

## 7 ter. Progression : coffres, saisons, succès, parrainage, notifications (progression.js)

Tous les réglages sont en haut de `progression.js` (durées, récompenses, barèmes).

| Route | Rôle |
|---|---|
| `GET /api/coffres` | les coffres du joueur (4 emplacements), leur état : `ferme`, `en_cours`, `pret` |
| `POST /api/coffres/deverrouiller` `{id}` | lance le minuteur (un seul coffre à la fois) |
| `POST /api/coffres/accelerer` `{id}` | ouvre tout de suite : 1 jeton par tranche de 10 min restantes |
| `POST /api/coffres/ouvrir` `{id}` | un cosmétique de la rareté (pas encore possédé) + jetons bonus ; sinon des jetons |
| `GET /api/succes` | les 60 succès, la progression de chacun, la date d'obtention |
| `GET /api/parrainage`, `POST /api/parrainage` `{pseudo}` | parrain, filleuls, paliers ; déclarer son parrain (7 jours après l'inscription) |
| `GET /api/saison` | la saison du mois : fin, récompenses du podium, barème, podiums passés |
| `GET /api/communaute/activite` | le fil d'activité (40 derniers événements, `donnees/activite.json`) |
| `GET /api/notifications?apres=<ms>` | les notifications du joueur (le launcher les affiche en notification Windows) |

- **Coffres** : la loterie donne un coffre de la rareté tirée (emplacements pleins : le cosmétique
  directement, comme avant). Durées : commun 30 min, rare 2 h, épique 6 h, légendaire 12 h,
  mythique 24 h. Les succès en donnent aussi.
- **Saisons** : points du mois = 1 par 10 min de jeu + 10 par vote + 3 par coffre ouvert + les
  points des succès. Le 1er du mois (vérifié au démarrage puis chaque heure), le top 3 du mois
  passé reçoit `aureole-champion`, `ailes-vice-champion` ou `cape-podium` ; c'est noté dans
  `donnees/saisons.json`. La toute première fois, aucun mois passé n'est récompensé.
- **Succès** : vérifiés à chaque signe de présence, à `/api/moi` et après les actions qui comptent ;
  récompenses par palier (bronze → légendaire : jetons, coffres, points de saison).
- **Parrainage** : `parrain` à l'inscription (`/api/register`) ou plus tard (site, launcher pour les
  comptes Google & co). Validé quand le filleul a joué 2 h : coffre + jetons pour les deux ; paliers
  du parrain à 1, 3 (`cape-mentor`), 5 et 10 filleuls (`couronne-lierre`).
- **Cosmétiques de prestige** (`outils/prestige.js`, accès `saison` et `parrainage`) : ni boutique,
  ni loterie, ni troc.
- **Notifications** : gardées dans le compte (50 dernières) ; « un ami est en ligne » une fois par
  demi-heure au plus ; rappel de série le soir (après 18 h) si le joueur n'a pas encore joué.

| Route (ajouts) | Rôle |
|---|---|
| `GET /api/coffres/infos` | public : durée, bonus, nombre de cosmétiques et sources de chaque coffre (galerie de la Boutique) |
| `POST /api/succes/vitrine` `{ids}` | épingle jusqu'à 3 succès obtenus ; ils s'affichent sur le profil public |
| `POST /api/succes/titre` `{id}` | porte un succès obtenu comme titre (id vide : l'enlever) ; affiché sous le pseudo dans les classements, la recherche, le profil et `/api/moi` (`titre`) |
| `GET /api/secrets`, `POST /api/secrets` `{id}` | les secrets du site trouvés ; valider un secret (une fois par compte) |

- **Secrets du site** (`SECRETS` dans `progression.js`, déclenchés par `site/secrets.js`) : code
  Konami, 7 clics sur la lune, l'étoile filante, 10 clics sur le logo, taper « brume », une adresse
  qui n'existe pas, et « œuf » dans la recherche du wiki. Trois donnent un coffre (épique,
  légendaire, mythique), qui passe même si les 4 emplacements sont pleins. Les trouver tous donne
  la casquette `helice-chasseur`. Les cosmétiques secrets (`outils/secrets.js`, accès `secret`) ne
  sortent ni à la loterie ni au troc. Sans compte, le secret est gardé dans le navigateur et
  réclamé à la connexion.
- **Top** : deux classements de parrainages (`parrainages-mois`, `parrainages`) : les filleuls
  validés.
- **Site** : coffres en 3D (`site/coffres3d.js`, moteur du wiki), médailles des succès
  (`medailleSvg` dans `site/progression.js`), guide du launcher (`site/guide-launcher.js`, captures
  dans `site/images/launcher/`), icônes en pixel art des objets plats du wiki (`site/wiki-sprites.js`).

## Points à connaître

- Les UUID des joueurs sont les UUID « hors ligne » (`OfflinePlayer:<pseudo>`) : un serveur qui
  tournait en `online-mode=false` garde les inventaires et les permissions de ses joueurs, et le
  skin d'un compte est aussi celui du même pseudo en solo.
- Avec ce système, les comptes Microsoft ne peuvent plus rejoindre ce serveur (il ne parle qu'à
  ce serveur d'authentification). Les joueurs premium se créent un compte serveur comme les autres.
- Limites intégrées, par adresse ou par compte : 3 inscriptions par heure, 10 essais de connexion
  par 10 minutes, 20 changements de skin et 30 demandes d'ami par heure.
- Les pseudos sont uniques sans tenir compte des majuscules (`Steve` et `steve` sont le même compte).
- Les anciennes adresses sans `/yggdrasil` marchent encore (anciennes versions du launcher).

## Genres des cosmétiques

`GET /api/cosmetiques` renvoie `genres` (la liste du menu de tri) et, pour chaque cosmétique, son `genre` (mangas, series, films, heros, jeux, monde, fantastique, nature, fetes, style, exclusifs), déduit de sa catégorie dans `genres.js` (avec quelques exceptions par identifiant). Le site et le launcher s'en servent pour trier.

Les cosmétiques refaits en vrais volumes sont dans `outils/refaits.js`, l'univers des ninjas dans `outils/ninjas.js` ; leurs anciennes versions (`remplace`) ne sont plus générées.

## Recherche, icônes et tuto

- `alias.js` : les vrais noms des personnages en hommage (« spiderman »…), envoyés dans `motsCles` par `GET /api/cosmetiques` ; ils servent seulement à la recherche du site et ne sont jamais affichés.
- `site/icones.js` : les icônes au trait du site ; tout émoji connu est remplacé par son icône à l'affichage (les champs de saisie ne sont pas touchés).
- `site/tuto-launcher.js` : le tuto complet du launcher (`#wiki?p=tuto`), avec les captures `site/images/launcher/tuto-*.jpg` (faites avec `MISTY_CAPTURE`).
- `site/armure3d.js` : l'explication 3D de « par-dessus l'armure » (`#cosmetiques?aide=armure`, lien du launcher).

## Soutenir (paiements)

La **Boutique** du site (`#boutique`, ancienne page Soutenir : `#soutenir` y mène encore) vend le **Club SparnaCraft** (abonnement à 5,99 € par mois, titre « Sparnacraftien »), des grades d'un an, des bundles de 3 cosmétiques exclusifs et des Étoiles, la monnaie des cosmétiques. Rien ne se vend qui donne un objet ou des jetons. Le Club et les grades donnent du style, des coffres de cosmétiques et des remises : moins cher sur les cosmétiques en jetons (−5 à −20 %), une taxe plus basse sur les ventes du market (de 5 % à 1,5 %). Le code est dans `soutien.js`, les offres et les prix en haut du fichier. Les cosmétiques exclusifs (accès `boutique` et `club`) sont dans `outils/boutique.js` ; ceux du Club se portent tant qu'on est membre.

Pour ouvrir les paiements (carte, PayPal, Apple Pay et Google Pay, selon ce qui est activé dans Stripe) :

1. Crée un compte sur stripe.com. Active PayPal dans *Paramètres → Moyens de paiement*.
2. Crée `donnees/paiements.json` (jamais commité ni publié) :
   ```json
   { "stripe": { "cle": "sk_test_..." }, "urlSite": "https://ton-site" }
   ```
   Commence avec la clé de **test** (`sk_test_...`) : la page affiche « Mode test » et les cartes de test de Stripe marchent. Passe à `sk_live_...` seulement quand tout est prêt.
3. Redémarre le serveur.
4. Pour le Club : dans Stripe, *Paramètres → Billing → Portail client*, enregistre la configuration du portail (une fois en test, une fois en live). C'est lui qui permet au joueur de changer de carte ou d'arrêter son abonnement depuis le bouton « Gérer mon abonnement ».

Le Club est un abonnement Stripe : le serveur relit l'abonnement chez Stripe à chaque visite de la page et toutes les heures quand la fin du mois approche, et le prolonge à chaque mois payé. Un abonnement arrêté reste actif jusqu'à la fin du mois payé.

**Avant d'encaisser de vrais paiements** : remplis l'objet `EDITEUR` en haut de `site/legal.js` (nom, statut, adresse, SIRET, hébergeur, médiateur de la consommation). Les pages Mentions légales, CGV et Données personnelles l'affichent, et montrent « à compléter » en jaune tant qu'un champ est vide.

Après le paiement, Stripe renvoie le joueur sur `#boutique?retour=…`. Le serveur relit alors la session chez Stripe avant de livrer, et ne livre qu'une fois ; le site montre alors ce qui est arrivé (`recap`). Les commandes sont dans `donnees/commandes.json`. Dans le panneau, l'onglet **Soutien** affiche les commandes et les grades en cours. Il permet aussi de livrer à la main une commande payée autrement, ou d'offrir une offre.
