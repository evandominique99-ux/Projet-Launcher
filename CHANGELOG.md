# Changelog
## 0.3.8
### Launcher
- Horizon: the pause menu and the settings of the SparnaCraft server build are redone in the SparnaCraft style. The pause menu is a glass panel on the left of the blurred, misty world: the SparnaCraft logo with where you play (singleplayer world or server), a large Resume button, Settings, Mods and Profile with icons, SparnaCraft tiles (Shop, Vote, Discord, Wiki) that open the website, and Save and quit (or Leave the server) in red at the bottom. Your name shows at the top right and a rotating tip at the bottom right. Options is now a full SparnaCraft settings screen in three columns, drawn like an app rather than a resource pack (Geist text, dark cards with a title and a one-line description, switches, value menus and sliders, sections that fold, a slow mist drifting over the blurred world): categories on the left (Quick profile, Graphics, Performance, Shaders, Camera, Controls, Interface, Audio, Social, Mods, Accessibility, Account), the settings in the middle, and on the right a preview of the hovered setting with a short explanation, its default value, how it applies (Instant, Reload or Restart) and its performance cost (one to three dots). Quick profile offers four cards, Potato, Balanced, Pretty and Ultra, and a "Detect my setup" button that picks one from your graphics card and processor. A changed setting gets an orange dot: click it to go back to the default. Ctrl+F searches every setting, Tab goes to the next category, Undo puts back the settings you had when you opened the screen, Defaults resets the open category, and settings that need a restart are listed in a banner. Shaders, Mods, key binds (conflicts in red) and the HUD editor open Horizon's full screens.
- Horizon: new players start with the Potato profile (view distance 4, no clouds or shadows, fewer particles), so the game runs on any PC from the first launch. The launcher writes it only when the game has no settings yet.
- Horizon: the game now starts in French. On the first launch the launcher sets the language to French, unless the player had already picked another language than English; changing it in game afterwards is kept.
- Horizon: companies can draw their own 16 × 16 logo in game with a pixel editor (26 colours, brush, fill, drag to paint, live preview); it replaces the trade icon in the directory and on orders. Companies describe what they offer and their prices in a free text area (several lines, up to 600 characters), and any player can open a company from the directory and hire it by describing the job and the agreed price: the price is paid upfront and held until the player confirms the work (or after 3 days), and refunded if the company refuses, gives up or misses the deadline. New Services and My orders tabs follow every request.
- Horizon: company commands. `/entreprise` (or `/etp`) lists every company on the server, `/entreprise creer` founds one, and `/my entreprise` shows your own companies: click one to open its panel. A player can now be in up to three companies.
- Horizon: company statuses. Each company starts as Independent and climbs through Micro-business, Small business, SME, Large company and Kador by finishing quests (contracts filled, items delivered, members, level, jobs done, treasury) and paying the step from its treasury. Each step unlocks features (logo and salaries, then services and jobs, then upgrades and open hiring), adds member places and lowers the withdrawal tax at the top. A new Evolution tab shows the ladder, the quests with their progress and what comes next; locked tabs show a padlock.
- Horizon: companies start with 1 or 2 member places depending on the trade. The Members tab is now a hierarchy (Leader, Managers, Employees) with each member's head; click a head to see their profile and promote, demote, hand over or remove them from there.
- Horizon: moving tokens from a company treasury to your balance now costs a 10 % tax, shown before you confirm and kept in the journal. Dissolving a company is taxed the same way.
- Website: the team now gets a notification for every new support request and every player reply, and the staff panel shows the number of open requests on its button and on the Support tab.
- Cosmetics: with "Over armour" turned on, hats now show above a helmet in game. Before, the helmet hid them.
- Horizon: new companies. In game, `/entreprise` opens a screen in the SparnaCraft style where you found a company for 500 tokens: a name, a 2 to 4 letter tag and one of eight trades (Farm, Mine, Building, Industry, Forge, Alchemy, Restaurant, Transport), each with its own contracts and bonus. Every day the company gets new orders, delivered in one click from your inventory or from your market storage; a filled contract pays the company treasury and gives it experience, up to level 10. Tabs: dashboard, contracts, members (owner, directors, employees, invitations, open or application-only hiring), treasury with daily salaries, four upgrades, a directory of every company, a journal and settings. Dissolving a company gives its treasury back to the owner.
- Horizon: the SparnaCraft Market mod now has its own screen. In game, `/market` opens the prices, charts and offers (buy and sell), the token rate, the new admin shop (sold by the server, unlimited stock, expensive) and your account. The screen looks like the website (night sky, rounded cards, the same token), keeps the details in fold-out sections and drop-down lists, has a New listing window, and - and + change its size. `/market envoyer` sends the stack in your hand to your market storage, and `/market reprendre <item> <amount>` takes items back. Renamed or enchanted items are refused and stay in your inventory. The launcher gives the game your server session so the mod can reach the website.
- Horizon: the market now sells almost any item straight from your inventory, including enchanted, damaged and named items, potions and enchanted books, which keep everything they have. New auctions, in game and on the website (starting bid, 1 hour to 3 days, bids refunded when outbid). The account page is reorganised, item statistics are open by default and the bars under the price chart are gone. The buttons of the SparnaBank machine no longer overlap its keypad.
- Horizon: new Merchant, a hooded night trader with a moon mask, a crescent staff and a backpack with the SparnaCraft wheel, fully modelled in 3D. Right-clicking him opens the market. He watches players who come near, never moves or dies, and monsters ignore him. The team places him with `/pnj` and removes him with `/pnj retirer`.
- Horizon: when a server account is connected, the build list shows only the SparnaCraft server build (the one with the market) and selects it, so "Play online" always starts the right game. The other builds come back with an offline account.
- Horizon and website: the market tax is now rounded to the nearest token instead of always up, so small sales no longer lose a whole token (a 1-token sale used to give the seller nothing).
- Website: new help bubble, Brume, a small pixel cloud in the corner of every page. It answers common questions about the launcher, accounts, tokens, chests, cosmetics, the market and the shop, and when its answer is not enough it offers related topics, then a message to the team. Players see the team's reply in the bubble and get a notification; visitors leave a Discord name or an e-mail. The team answers from a new Support tab in the staff panel.
- Website: the footer links wrap on small screens instead of making the page wider than the phone.
- Horizon: new SparnaBank machine, an arcade cabinet two blocks high in the SparnaCraft style. Right-clicking it opens the website's ATM in game with your account: balance, daily bonus, tokens exchanged for credits, withdrawals and latest transactions. Only the team can get it (`/borne`), place it and remove it; it has no recipe and is not in the creative inventory.
- Horizon: while GitHub keeps the Horizon repositories blocked, the build list offers the nightly of 22 November from the mirror announced by the Horizon team. The launcher checks it against Horizon's published SHA-256 checksums before installing it, and the full list comes back on its own once GitHub is reachable again.
- Website: the home page is reorganised. A new "Why SparnaCraft?" section tells the story of the project (a launcher and a server made to run on every PC, even modest ones, with mods), the Shop card sits under the cosmetics with a real button, and the Discord block closes the page.
- Website: the Shop now shows how many players support the server this month, and the progress bar only from 35 % of the monthly goal. New limited Pioneer cape for the first 100 supporters, numbered, never sold again.
- Website: subscribing to the Club now asks you to confirm that you are 18 or over, or that a parent or guardian agrees. The terms of sale have a new section on minors.
- The in-game mod is called SparnaCraft Client everywhere in the launcher, including the log and the patch notes, and the installer links to the SparnaCraft repository.
- Cosmetics: fourteen cosmetics remade as real 3D models. Back items no longer overlap the head: the thunder hammer is smaller and slung diagonally (with a new Lightning style that crackles around the hammer and down the sides), and the star shield, the lost-time clock, the war fan and the truth spheres have been redrawn or moved. The Vice-champion wings are larger, with three rows of feathers.
- Cosmetics: every pair of glasses and the monocle can now be spaced wider or narrower, like the eye masks, to match the eyes of your skin. The left column of the wardrobe scrolls on its own when it is taller than the screen.
- Cosmetics: the Founder and Legend capes are renamed Royal Star and Sovereign, since anyone can get them with a rank, and redrawn pixel by pixel: a gold star over a laurel wreath on royal blue velvet, and a ruby crown with gold wings around a blood stone on black velvet.
- Cosmetics: the Kingdom shield now comes in five shield designs instead of colour variants. The ninja headbands let you pick only the fabric colour. The young hunter's hair has a child and an adult style, the pink hair keeps two styles (with or without the headband), and the blond ninja hair gains three new cuts.
- Cosmetics: the Christmas hat fits the head and has a longer tail, and the fox ears and the teapot have been redrawn.
- Website: Club and rank chests now arrive every week or every 15 days instead of once a month (Club: 1 epic every week and 1 legendary every 15 days, plus 1 mythic every month from the third month).
- Website: new Club loyalty tiers. Members who stay keep the Club pieces for good (the cape after 2 months, the Gear Drone after 4, the Reactor after 6) and get 2,000 Stars after a year. The tiers and the next reward are shown on the Club card.
- Website: when a Club subscription is cancelled, the Shop now shows the end date right away, along with what will be lost after it. Coming back from the subscription portal refreshes the status immediately.
- Website: the Club pieces are rebuilt as real 3D models: a Gear Drone that hovers above the left shoulder (with a gold earpiece) and a twin-tank Club Reactor with ice-blue flames replace the crown and the backpack. The Club cape is redrawn pixel by pixel, and the Club benefits are laid out as aligned tiles.
- Website: the Diplomat top hat, the Globe crown and the Pocket airship are now shop-only and come in the Sky Corsair, Ember Forge and Mist Lantern bundles (players who already bought these bundles get the new piece automatically).
- Website: the Pocket airship now sits right against the back, and the Festive llama bag turns its head to the left.
- Website: the Support page is merged into the Shop. The Club, ranks and bundles come first, then the lottery, the Stars, the comparison table and the questions. The home page shows a small, discreet shop banner instead of the full showcase.
- Website: chests have their own page, My chests, in the profile menu, with a badge when one is ready. To open a chest, click it several times to break its lock: 3 times for a common chest, up to 7 for a mythic one.
- Website: after a purchase, a full-screen animation shows everything that arrived on the account, piece by piece. Buying a cosmetic in the wardrobe shows it too.
- Website: the payment window is redesigned, with what you get, a summary with the total, the terms checkbox on the same line as its text, and the payment button.
- Website: each rank now gives its own cosmetics: the Scout cap (Scout and Commander), the Aeronaut hat and propeller bag (Aeronaut and Commander) and the Commander crown. Players who already have a rank receive them. When choosing cosmetics with a rank, capes, hats, masks and backpacks each have their own tab (masks and backpacks were missing). The Patron and SparnaCraft Banner capes are redrawn.
- Website: new SparnaCraft filter in the wardrobe, for every cosmetic made for the server (bundles, Club, ranks, prestige pieces and everything with a gear).
- Website: the Stars packs have aligned cards, the top bar is a little wider and the account button no longer spills out of it, and the chest durations sit on one line under the chest text.
- Launcher: a Shop card on the home screen opens the Club and the exclusive bundles on the website.
- Website: the shop now opens on the Club, the ranks and the bundles, followed by the lottery.
- Website: the four exclusive bundles have redesigned, more detailed models, and each now includes bonus Stars and chests. The complete collection shows its real saving against the four bundles bought separately.
- Website: a SparnaCraft prestige collection (cape, hat, mask and an airship for the back), the most detailed cosmetics of the server. They only cost tokens (5,000 each), never drop from chests or the lottery, and their price never goes down.
- Website: the SparnaCraft Club adds a backpack with the server logo, only for members.
- Website: legal notice, terms of sale and privacy pages, linked in the footer and in the order window.
- Website: the cursor is slightly larger.
- Website: the Support page is reorganised around the new SparnaCraft Club, a 5.99 € monthly subscription with no commitment (Sparnacraftien title and animated badge, two members-only mythic cosmetics, −20 % on cosmetics, 1.5 % market tax, 500 Stars, chests and lottery spins every month). It can be managed or cancelled from the page.
- Website: ranks now also lower cosmetic prices (−5 to −15 %) and the market tax (4 to 2.5 %), and add lottery spins every month. A table compares every offer.
- Website: four new bundles of three exclusive cosmetics (hat, cape and back item) that can only be bought on the Support page, plus a complete collection at a lower price.
- Website: chest openings no longer show a square from rare upward (the glow, the light column, the rotating rays and the white flash stayed inside a box); the flash now lights up the whole screen. Each opening has its own sound, richer with rarity: the thud on the floor, the creaking lid and latch, then a chord that gains a note per rarity, coins for legendary and mythic, a rising whoosh and a bell for mythic, with a mute button
- Website: a Support page to keep the server online (it costs 50 to 100 euros a month, no profit is made): one-year ranks (Scout 12.99, Aeronaut 19.99, Commander 29.99 euros) with a badge, exclusive capes and wings, cosmetics of your choice, cosmetic chests every month, extra chest slots and faster chest unlocking; 3-cosmetic packs from 1.49 euros; and Stars, a separate currency only for cosmetics and styles. Nothing gives an in-game advantage: no items, no tokens. Card and PayPal payments through Stripe, verified with Stripe before anything is delivered
- Website: support chests never give tokens (Stars instead), cosmetics can be bought with Stars in the wardrobe, and the rank badge shows next to your name; the admin panel has a Support tab (orders, active ranks, deliver or give an offer)
- Wiki: the Economy page explains it all for new players, with 3D models: how to earn tokens, the 8 free cosmetics and the rarities, prices that move with demand, and the market, with direct links
- Cosmetics: a real economy. Every new account gets 8 cosmetics (2 capes, 2 hats, 2 masks, 2 backpacks); everything else is earned or bought. Rarity now follows the level of detail (plain pieces are common, the most detailed ones legendary or mythic), and prices were raised: about 40 tokens for a common, 100 rare, 250 epic, 600 legendary and 1,500 mythic, so the rarest pieces take months
- Cosmetics: prices move all the time: each purchase in the last 14 days raises a piece's price by 7% (up to +80%), unsold pieces go 10% off after 30 days, and every piece drifts by up to 8% from day to day; the shop shows whether it went up or down since yesterday
- Website: the daily lottery is less generous with rare pieces (legendary 1.5%, mythic 0.25%) and gives 8 tokens instead of 5 when it gives tokens; players keep every formerly free cosmetic they were wearing
- Website: a Market in Community: sell the items of your market storage for tokens and buy other players' items (partial buys, 5% market tax), with each item's price curve, its 24 h average and volume, the open offers from cheapest to most expensive and the last sales; My market shows your storage, your listings, your sales and purchases. The Horizon mod that will send items from the game comes later; until then the team can fill a player's storage from the admin panel
- Website: Getting started cards use line icons like the Community menu, and the page now opens directly from its address
- Wiki: a new Getting started page: create your account, install the launcher, play, then what the website does (cosmetics that show without any mod, tokens and chests, lottery, votes, achievements, seasons, trades), with 3D models
- Wiki: the launcher guide is tidier: screenshots and option cards always fill their rows (2 × 2 for four items, a centered last row otherwise), and the back to contents link sits at the end of each chapter
- Website: the eye masks (the four gazes and the hermit marks) can now be moved apart or closer together, on top of the height setting, to sit on your skin's own eyes, on the website, in the launcher and in game
- Website: a shorter, smaller tagline on the home page
- Website: the admin panel has a Quests tab: every achievement and secret, how to complete it, what it gives and how many players have it
- Performance mode goes further: render distance at 8 chunks, every vanilla setting on its fastest value (no screen shake, vignette, glint or chunk fade-in, solid leaves, no clouds or weather), Horizon gets every culling option on, solid aggressive leaves, opaque ice and cached block entities, and the game runs on the most powerful graphics card on laptops with two GPUs
- Website: a new Economy page in Community, with the token price over time (its buying power, base 100), tokens in circulation and how they are spread, with 24 h, 7 day, 30 day and all-time views
- Website: the shop lottery can now give bonuses that are not cosmetics: extra lottery spins, express chest unlocking (twice as fast) and an extra chest slot for good
- Website: season podium rewards can now be anything: cosmetics, tokens, chests, lottery spins, chest slots or express unlocking, prepared months ahead by the team
- Website: the admin panel gets a Seasons tab (live ranking, rewards of the next seasons, past podiums), a Tools tab (announcements, a gift for every player, CSV export of the players) and special rewards in each player's sheet; team accounts no longer count in the economy figures
- Wiki: the crafting grids are fixed (empty slots stretched the grid), and the millstone and weighted ejector recipes match Create 6 again
- Website: the five chests are real 3D chests now (oak chest, airship captain's chest, arcane chest, royal chest, and the Create sky forge chest with spinning cogwheels), and their opening grows with rarity: shock waves and a light column, then the chest rising, spinning rays, a full turn in the air, a white flash, a rain of coins, and for the mythic one two turns, racing cogwheels and three bursts
- Website: a small, thin blue cursor instead of the big pixel arrow, and a new blue token: a steel coin with a cogwheel edge, struck with the SparnaCraft globe (token amounts are blue too)
- Cosmetics: 10 SparnaCraft engineer cosmetics in the Create category: the globe crown, the airship captain's cap, the diplomat's top hat, aeronaut goggles, the mechanic's gas mask, the mist visor, a pocket airship, the engineer's mechanical arm, the SparnaCraft emblem (mythic) and the cartographer's satchel
- Cosmetics: a burned skull mask (charred bone, glowing embers in the cracks and the eye sockets); the hero's long cap remade (puffy felt that runs back and falls down the back, swept golden fringe); the forest shield remade in worn, chipped and cracked planks; the ocarina remade as a real rounded blue ceramic ocarina with its holes and gold-ringed mouthpiece, lying across the back (no longer at the belt); the red leaf on the forest shield is now bright and outlined so it stands out from the wood
- Cosmetics: a wooden forest shield, a small forest sword (at the belt or on the back), an ocarina (at the belt or on the back) and a dark reflection style for the hero's long cap; no back item goes through the head any more (33 more, from the thunder hammer to Santa's sack, now sit just below it)
- Website: pages appear at once instead of fading in blurred for a few seconds, the home page ribbon shows a daily selection of 24 cosmetics instead of the whole catalogue (it made the page lag), the Download page shows the plain logo again, and your profile head shows a raised or lowered mask at the right height
- Cosmetics: back items no longer go through the head (hunter's bow, now straight, Robin Hood's quiver, surfboard, hiking and baguette bags, diamond pickaxe, folded glider, crew flag, now fabric only, pocket moon, kite); the lunatic heart mask has real relief; the turtle shell is one continuous shell; the delivery bag comes in green, orange and blue with a little rabbit
- Skin tab: rarity filters now have line icons (pebble, gem, shining gem, crown, flame); removing a back item no longer brings back the Misty elytra (they are unequipped too), and the preview never shows elytra; a mask raised or lowered on the website shows at that height in the preview
- Cosmetics: the supporter face paint in 24 countries; the three spiral masks merged into one mask with three forms (owners keep theirs); a straw hat to wear on the back; and over 30 fixes (lower-face masks no longer hide the eyes, glasses have both temples, moustaches and beards sit at the mouth, a centred clown nose, cat whiskers, a full-head deer mask, a raised pharaoh mask, a remade fedora, a working propeller, real hair strands)
- Website: masks (glasses, moustaches, face paint) can be raised or lowered by up to 2 pixels to match your eyes, saved on your account and shown on the website, in the launcher and in game; round hats are centred on the head; the "over armor" switch is a small pill next to the animation bar, in the same style; rarity icons in the sorting menu
- Skin tab: one click wears a cosmetic you own, a second click takes it off; the "over armor" option is now a small switch in place of the Elytra button, with a ? that explains it (and links to a 3D explanation on the website); the genre filter is a compact button that opens a grid of genres with icons
- Skin tab: the "mine only" button is gone (the "mine first" order already does it), and the 3D preview no longer opens elytra (not in the flight pose, not when you pick wings; the Elytra button is gone)
- Website: an Easter egg quest tab in Achievements (one egg per secret with its hint, a progress bar, the final reward), shown in the account menu and at the top of Achievements; secrets and their achievements now update the page at once, without a refresh; no more elytra in the 3D previews; the header logo no longer slows the page down; the home page counts cosmetics "and more than N variants"
- Website: SparnaCraft wallpapers (mist night and light sky, one scene across a portrait screen and a landscape screen) and profile-picture logos, the logo as a real 3D model you can spin on the Download page (a thick gear and a round globe, true to the drawing), a pixel-art cursor, sorting menus that close as soon as you pick, and redrawn 3D characters in the "over armor" explanation
- Website: a complete launcher tutorial in the wiki (every screen and option, 30 real screenshots, a 3D model of the launcher you can explode layer by layer), cosmetics found by their real character names, a cleaner one-line filter bar, line icons instead of emojis everywhere, and fixes for the header overflowing on mid-size screens
- Performance mode, lowest graphics: render distance 5 chunks and no menu blur; with Horizon, the Full Performance preset, Ultra Performance upscaling and no fog, weather, LODs or anti-aliasing; Distant Horizons and Voxy LODs and Sodium Extra fog turned off when installed, whatever the loader
- For every player, once per game folder: ZQSD movement, sprint on A and drop on W (French keyboards), full brightness to see in caves, and settings that cost FPS with no visible difference (biome blend, simulation distance). They can be changed in game afterwards
- Skin tab: a sorting menu for server cosmetics (genre, rarity, order, owned only) and a redesigned "over armor" card with a switch and two drawn previews
- 30 ninja-themed cosmetics (masks, hairstyles, back items, coats), and the iron hero mask, spider hero mask and super warrior hair remade as full 3D models that no longer let the skin's head show through
- Website: achievement titles shown under your name (leaderboards, player search, profile, menu), a search and sorting bar for cosmetics, and tall panels that now always appear
- Skin tab: the styles of the hat, mask and back item you wear, as colour chips above the list. A click shows the style on your character and saves it (it shows in game); a locked style shows its price or "Vote" and explains how to get it on the website
- Cosmetics over armor: an option in the Skin tab and on the website. In game with Horizon, hats, masks and back items grow a little to show over the helmet and chestplate
- The game window gets the SparnaCraft icon (title bar, taskbar, Alt+Tab), whatever the loader and the version
- Horizon: your skin also shows online on servers that do not send skins (cracked servers such as Aternos)
- Performance mode: the lightning button now opens a menu with options to check. Close background apps when the game starts (asked first, closed as with their close button; Windows, Defender, Bluetooth, sound and drivers are never touched), with a list of apps to never close; lowest graphics with render distance locked at 8 for every loader; unleash the processor (High performance power plan during the game, restored afterwards, and the game in high priority; no overclocking, which belongs in the BIOS); close Windows virtual desktops; full screen; V-Sync off; close the launcher after launch (it hides during the game and closes with it). Tips too: plug your laptop in (with a warning when it is on battery), raise its back, update the graphics drivers
- 241 server cosmetics in five rarities (common, rare, epic, legendary, mythic), including one-of-a-kind pieces: capes, hats, masks (new) and backpacks; hats and masks are drawn on the skin's head layer and backpacks on its body layer, so they show in game without any mod, even without elytra. A helmet that covers the face hides the mask
- Backpacks (formerly wings): everything worn on your back, with 23 new ones: hiking, school and delivery bags, diving tanks, a chest, Santa's sack, a teddy bear, a turtle shell, a claymore, crossed katanas, a giant mercenary sword, a legendary hero's blade, an axe, a diamond pickaxe, Poseidon's trident, a thunder god's hammer, a bow, Viking, crusader and star-spangled shields, a faction banner, a guitar and a surfboard. Bags show their straps on the chest; real wings rest folded on the back and open with elytra
- Launcher: a Discord button in the top bar and on the start screen
- Hats, masks and backpacks are now real 3D models with relief (brims, horns, beaks, visors, swords and bags that stick out), shown in 3D on your character and in their thumbnails, on the website and in the launcher's Skin tab, where the camera zooms out for tall hats. In game with Horizon, they show in 3D without any mod: the launcher starts Horizon with the server as its cosmetics service, and the server converts each model to Horizon's format (21 boxes, 64 × 64 texture). With the Java game, the skin-layer version still shows
- 51 new cosmetics (season 3), all in 3D: nods to adventure games (the hero's long green cap, the lunatic heart mask, the kingdom shield, the folded glider), battle royales (banana hood, fish head, raider rabbit, festive llama pack, victory umbrella), pirate and ninja mangas (the three swords of the pirate hunter, the green bandana, the reindeer doctor's hat, the hidden village headband, the copy ninja's hair and face cover, the orange spiral mask, the sand gourd, the storm fan, the summoning scroll), the young hunter's fishing rod and spiky hair, the prankster magician's make-up, the twin swords of the black swordsman, the demon hunter's sword, series and films (the chemistry teacher's hat, the razor-blade flat cap, the ice king's crown, the moustached robber mask, the flower monster, the revolutionary mask, the archaeologist's fedora, the gladiator helmet, the grey wizard's hat, the chocolatier's top hat, the rebel pilot helmet, the energy sword, the proton pack, the pink soap) and original ideas (baguette bag, aquarium, pizza stack, pocket rocket, carved pumpkin, mushroom hat, cat-ear beanie, snorkel mask, welding mask)
- Swords now sit across the back in their scabbard, with the strap across the chest, or hang at the belt (a style to choose)
- Rare styles: some styles are included, some are bought with tokens, and the rarest are won at the monthly vote tiers (Neon for all cosmetics, Ultimate instinct, Rainbow…). Locked styles show their price or a Vote badge, and can be tried on before unlocking
- A real token economy: rare 25, epic 60, legendary 150 tokens (about a month of votes), mythic 400 when on sale; styles from 8 to 80 tokens
- 12 new mechanical workshop cosmetics, in the Create category: a cogwheel crown, the inventor's top hat with meshing gears, a pocket hot-air balloon, a propeller cap, a copper diving helmet, a watchmaker's monocle, a big cogwheel, the engineer's crate, windmill sails, a steam boiler with its smoking chimney, the engineer's wrench and a blueprint cape. They come in material styles (andesite, brass, copper, oxidised copper) and a rare Blaze style won at a vote tier
- The rarest cape: the Creator's Canvas, the lottery jackpot (0.2% on every spin, drawn on its own). You draw it yourself, pixel by pixel, on the website, with a pencil, eraser, paint bucket, colour picker and mirror mode, and each pixel shows on your character as you draw. It cannot be traded. In the launcher's Skin tab you can wear it, and the launcher tells you to edit it on the website
- The faction banner has no pole any more: it hangs flat on your back from a golden bar across the shoulders, and you draw your clan's emblem on it, pixel by pixel, on the website (same price). The launcher tells you to edit it on the website
- Nothing sticks out over the head any more: swords on the back stop just above the shoulder, and flags, fishing rods, the trident, the steam boiler and other back items were lowered
- Neon style now shows on black, white and grey cosmetics too
- Website: style thumbnails and 3D models that failed to load (for example while the server restarted) are loaded again instead of staying blank
- Website: more space between the Discord banner and the three steps on the home page
- Website: Wiki → Game items, an encyclopedia of every block and item, mod by mod. Create is complete: about 155 items in 11 chapters (materials, power, transmission, processing, contraptions, fluids, logistics, redstone, tools, components, trains), plus Ponder. Each item turns in 3D with a sharper, high-contrast pixel look (cogwheels, fans and propellers spin), and its card is a full guide: what it is for, how to use it and all its functions, tips, where to find it (Y levels for ores) and its recipes drawn as crafting grids and machine steps (mixer with heat, press, fan, crushing, sequenced assembly), each ingredient opening its own card. The English name is shown in brackets in case the game's translation differs. A search bar finds a block by its French or English name, accents optional, then in the descriptions (press / to search, Enter to open the first result)
- Website: the Map tab becomes a Community menu with Articles (news from the team, written from the admin area), Map, Top (leaderboards: play time, daily streak, tokens, votes, votes this month, cosmetics owned, collection value, friends, games played, with a podium and your own rank) and Players (search a player, public profile with their 3D character, stats, best ranks and rarest cosmetics; add them as a friend or offer a trade). Playing every day now builds a streak of days in a row, shown on profiles and in the leaderboard
- Server account notifications in Windows: achievement unlocked, chest ready, a friend comes online, friend request, trade offer or trade accepted, referral, end of season, and an evening reminder when your daily streak is about to break
- Creating a server account in the launcher: a new optional Referrer field. New accounts made with Google & co are asked once whether a friend brought them (the website then asks for the name)
- Website: the lottery now gives chests in 5 rarities. A chest unlocks with time (common 30 min, rare 2 h, epic 6 h, legendary 12 h, mythic 24 h), one at a time, 4 slots; open it for a cosmetic of its rarity and bonus tokens, or pay a few tokens to open it now. Chests have their own pixel-art look and an opening animation
- Website: monthly seasons. Top now has This month (season points, play time, votes, chests opened; reset on the 1st) and All time rankings, a season banner with the countdown and the podium rewards, and past podiums. On the 1st, the top 3 win one of three new exclusive cosmetics that cannot be traded: the Champion's Halo (hat, mythic), the Runner-up's Silver Wings (back, legendary) and the Podium's Bronze Cape (epic)
- Website: Achievements (account menu, under Cosmetics): 60 achievements in 9 categories with bronze to legendary tiers, progress bars, and token and chest rewards; best ones and season titles show on public profiles
- Website: chests are now real 3D models, one per rarity (oak and iron, blue steel, amethyst with glowing runes, gold with a gem, obsidian with orbiting crystals); their lid opens a little when you hover them. Opening one is a full-screen scene: the chest drops, shakes harder the rarer it is, then its lid springs open in a column of light and rays, and the reward rises out of it (click to skip the wait). The Shop has a new gallery explaining each chest in 3D: what it contains, how long it takes, its bonus and where to get it
- Website: new achievement medals in the site's style: a cogwheel set with a moonlit, misty night; the metal shows the tier, with 1 to 3 stars, a gem or a crown. Pin up to 3 achievements: they show large on your public profile
- Website: Top has a Referrals ranking (this month and all time)
- Website: 7 secrets are hidden on the site. Finding them gives 3 chests (epic, legendary, mythic), 8 secret achievements and 4 secret cosmetics that cannot be traded: the 8-bit Cheater's Glasses, the Pocket Moon, the Shooting Star Cape and the Egg Hunter's Propeller Cap. Hints are in Achievements
- Website: Wiki → The launcher is now a full guide: a 3D screen of the launcher, the 4 steps to get in game, every feature with real screenshots (start screen, Play, Skin with a live 3D character, Friends, performance mode, options, texture packs and profiles), a demo of the Windows notifications and a FAQ
- Website: Wiki → Game items: recipes are drawn as a real crafting table, in the game's interface style (grey panel, inset slots, progress arrow, purple tooltips). Every item in a recipe opens its card, vanilla ones too (with what they are used for and a link to the Minecraft wiki), with a Back button; each card lists what the item is used to make. Flat items (ingots, sheets, nuggets, crushed ores, wrench, goggles, electron tube, filters, schematics…) and vanilla ingredients are now pixel-art icons extruded in 3D, as dropped items look in game
- Website: news articles can now hold 3D scenes (rotating models, the 5 chests, achievement medals, cosmetics in 3D, recipes in their crafting table, screenshots and buttons), with a 3D cover on their card. A first article presents this update, and articles shipped with the server now appear next to the team's own
- 50 new cosmetics (season 4, Mist & Wonders), all original and in 3D: 18 hats (a glowing jellyfish, a cat asleep on your head, a ringed planet in orbit, your own storm cloud, a teapot, a stack of pancakes, a bird's nest, a candle crown, a decorated fir tree, moon, frog and elf beanies, bunny and fox ears, a hard hat, a fez, an amethyst crystal crown, bee antennae), 11 masks (golden dragon, misty stag with antlers, owl, neon visor, ski goggles, heart glasses, black cat, bear muzzle, braided beard, red nose, 3D glasses), 12 back items (blue flame wings, stained-glass wings, luna moth wings, cloud wings, a giant pocket watch, a rainbow, a brass telescope, a paper lantern, balloons, a kite, a snail shell, a potted plant) and 9 capes (the Misty Mountains of SparnaCraft, stained glass, misty forest, volcano, watermelon, beehive, mushrooms, tiger, pixel heart). An article presents them on the website
- Website: Referrals (Achievements tab): invite message to share, your referrer and your referrals with their progress. When a referral plays 2 hours, both players win a chest and tokens; referrers unlock tiers, including two exclusive cosmetics (Mentor's Cape at 3, Gatherer's Ivy Crown at 10). The website sign-up form has a Referrer field, and accounts made with Google & co are asked once
- Website: live activity feed on the Articles page (new players, rare finds, achievements, season podiums, referrals)
- Website: a style picked on the character now shows on the first click (two colour styles of the same size were seen as unchanged); the styles badge moved to the top-left corner of each card with its own icon; the ATM button matches the glass buttons of the top bar
- Styles for every 3D cosmetic, like outfit styles: pick one in the cosmetic's card on the website and it shows everywhere, in game with Horizon included. The big characters have hand-made styles: the super warrior's hair (7, from the black base form to ultimate instinct, with long hair at level 3 and lightning at level 2), the spider hero mask (7), the dark lord helmet (6), the mad clown face (5) and the new dark knight mask (8, from night black to rainbow). Every other hat, mask and backpack comes in its original look plus six colour styles (Shadow, Pure gold, Frost, Ember, Jade, Neon): 894 styles in all
- Remade in 3D: the super warrior's spiky hair, the spider hero mask (a real web all over the head, raised eyes), the dark lord helmet (flared dome, lenses, mouth grille) and the mad clown, who now covers the whole head with slicked-back hair. New: the dark knight mask with pointed ears
- Website: cosmetic thumbnails no longer show the head through large pieces
- Website: a Trade page (account menu → Trade) to swap cosmetics with other players, with tokens to balance the deal. Each cosmetic received costs a small token tax that grows with its rarity (1 for common up to 60 for mythic). Offers can be accepted, declined or cancelled, and expire after 7 days; a badge in the menu counts the offers waiting for you
- Website: a real token design (a gold coin engraved with mountains, the moon and mist) instead of an emoji, and new line icons in the account menu, in the site's moonlit Mist style
- Horizon: cosmetics now also show in singleplayer worlds (the launcher turns on Horizon's "Solo" cosmetics option once; you can turn it off again in Extras → Cosmetics)
- 50 new cosmetics inspired by history, myths, art and pop culture (Napoleon's cape and bicorne, laurel crown, Venetian mask, Pegasus wings, The Great Wave…), plus 28 new masks: heist and open-world crime game nods (balaclava, heist clown and pig masks, neon coast aviators, the getaway couple's sunglasses), world history (Agamemnon, Greek theatre, Aztec turquoise, the Man in the Iron Mask, samurai menpo, Day of the Dead, Punu), France (Gaul moustache, mime, supporter face paint) and film sagas (dark lord and empire trooper helmets, bounty hunter, screaming ghost, round wizard glasses, spider hero, iron hero, mad clown…)
- Website: a Discord button in the top bar, on the home page and in the footer; the home page counts every cosmetic, not just capes; in Cosmetics, the wear / remove panel now sits under the 3D character instead of below the whole list
- Website: an ATM in the top bar: a credits wallet with a daily bonus and vote points exchange, withdrawn straight into your in-game money (RCON command set in `votes.json`, opens once the game server is linked)
- Skin tab: choose your server hats, masks and wings, with their rarity
- Solo: the skin you apply is kept by the server for your offline username, and shows in solo games
- Website: your character in 3D (views, rotation, zoom, idle, walk, run, fly and sneak poses) on the Skin and Cosmetics pages, try cosmetics on before wearing them, buy them with vote points; a daily free lottery in the shop (50 % common, 25 % rare, 12.5 % epic, 7 % legendary, 1 % mythic); monthly vote tiers that give lottery keys (1 spin at 10 votes up to 10 spins at 50, then every 5 votes); sign out from anywhere
- Redesigned start screen: two glass cards over the launcher's landscape (mist or night), with the logo; sign in with Google, Discord or Microsoft in one click (the account is created if needed), the browser does the rest
- On an office or low-end PC (8 GB of RAM or less, 4 cores or less, or no dedicated graphics card), the launcher offers performance mode once
- Website: a Règlement tab, an admin page (`#admin`, behind the admin key) to see accounts and give a player a temporary password, and no more glow following the mouse; a Google, Discord or Microsoft account is created right away, without choosing a username or password
- The launcher, its loading screen, the website and the auth server are now called SparnaCraft
- The app is now `SparnaCraft.exe`, with a new logo (a cogwheel around a globe, in a mist version for the light theme and a night version for the dark one) in the top bar and as the app icon; the home screen says "Launcher officiel"
- The night theme is now the default; the window and taskbar icon use the new logo
- Website redesign: an animated night scene, scroll animations, new tabs (Accueil, Télécharger, Wiki, Carte, Voter, Boutique) and a "Mon compte" menu with the skin head (Skin, Cosmétiques, Mon profil with stats, Paramètres); sign in with Google, Discord or Microsoft; accounts copied to the Notion team database
- Top bar: the logo is followed by "Aller au site", and the old website button is now a performance mode switch (its settings come later)
- Website: a Vote page (vote sites, points, rewards in game through RCON, a points shop, the month's top voters, and a message to share the server on forums)
- A clear message when the server does not respond (instead of "error sending request")
- Fix the default skin in game on Minecraft 26.3 (Vanilla, Forge, Fabric): authlib-injector is updated to 1.2.8, which supports the new Mojang service discovery
- Server capes: 13 original capes (Aurore, Synthwave, Sakura, Galaxie, Braise, Givre, Matrice, Vaporwave, Prisme, Abysse, and Fondateur, Mécène and Légende for supporters), worn from the Skin tab or the website and visible in game without any mod, on elytra too
- Horizon with a server account plays signed in to the server's auth service (`HORIZON_API_DISCOVERY`); in solo, recent Horizon builds get your skin and cape
- The quick play tile shows your skin's head
- New start screen, every time the launcher opens: play on the server (sign in or create your server account) or play solo (offline, with just a username). Switch at any time from the account tile
- Friends: add players by username, accept or decline their requests, and see who is online or in game. Friends are tied to your server account
- Microsoft sign-in, release notes, the news and the online counter are removed; SparnaCraft Client is no longer offered
- The launcher is now in French only
- Skins without a Microsoft account: change your skin in the Skin tab (server mode) or on the server website. Everyone sees it on the server, and you see it in solo too when you play with the same username
- The account list at the bottom is replaced by your username and mode (switch with the ⇄ button)
- Options: show or hide the Logs tile (game console), and turn on automatic updates. A small prompt offers automatic updates (Yes / No / Don't remind me)
- The game console no longer opens by default when a game starts; Discord Rich Presence is always on
- Shaders: a switch on the Packs page installs Iris and Sodium for quick play (Fabric)
- Server accounts: play on the server with a username and password, without a Microsoft account (Options › Accounts › Server account). Create the account or sign in from the launcher; it then appears in the account list on the home page. Nobody else can take your name on the server
- SparnaCraft Client is no longer built into the launcher: it is downloaded from GitHub (the Misty-Client releases) the first time a game needs it, and each new SparnaCraft Client release reaches you without a launcher update
- Fixed: joining a server could fail with "Invalid session" when the launcher had stayed open for a long time. The Microsoft session is now renewed before a game starts if it would expire during the game
- Stopping a game with the console's Stop button, or closing it yourself (Quit, the window's X, Alt+F4), no longer counts as a crash: no crash report is sent and the console says the game was stopped or closed
- SparnaCraft Client and Horizon work like the Minecraft versions: clicking a version or a build only selects it, and a "Choose …" button at the bottom confirms it. A Horizon build is downloaded when you press PLAY, with the progress shown in the PLAY tile
- Lighter on your PC: the animated landscape pauses while the launcher is in the background, minimized, or while a game runs, so it no longer keeps redrawing behind the game
- Lighter on your PC, again: the animated landscape is now redrawn 30 times per second instead of at every screen refresh (up to 144 on fast monitors), with the same slow drift on screen
- Skin tab: the 3D character pauses like the landscape (launcher in the background, minimized, or a game running); it used to keep rendering behind the game. It also uses less processor while it is on screen
- While a game runs and you are not looking at the launcher, the launcher switches to Windows efficiency mode and gives its unused memory back to Windows, so the processor and the memory go to the game. It returns to normal as soon as you come back to it
- Console: uses less memory (the last 5,000 lines of each game are kept instead of 10,000, and they are no longer held twice while the console is closed). The full log is still written to the game's log file
- Browsing mods, modpacks and texture packs for a long time no longer keeps every icon in memory
- SparnaCraft Client updates: before a game, the launcher checks the latest SparnaCraft Client release again if it has been open for a while, and downloads the mod again if the copy it kept does not match the release
- Play page: next to the latest news, a new pill shows how many SparnaCraft players are online right now (and how many are in game), updated every minute
- Version picker: SparnaCraft Client and Horizon now look like the Minecraft versions, with their versions or builds on the left and the banner and the Choose button on the right
- Skin tab: the "Equipped: you see it in game…" message is gone (the warning without SparnaCraft Client stays)
- Friends: the remove button is always shown; it used to vanish as soon as the mouse reached it
- The PLAY tile no longer shifts when the Cancel tile replaces your account during a download
- The SparnaCraft Client panel of the version picker drops its feature cards, so its buttons stay in view
- The launcher is now called SparnaCraft: the new name shows everywhere in the launcher (title, logo, loading screen, texts in every language) and in the installer. Your data, profiles and shortcuts stay where they were, and updates keep working
- New: select log lines in the console and copy them. Click a line, drag or Shift+click to select several, then press Ctrl+C or the copy button; Ctrl+A selects everything
- Fixed: on some setups the bottom bar (profile, Play, account) was cut off at the bottom of the window
- Fixed: the MISTLY logo and the news pill on the Play page trembled while the mist drifted behind them
- Texture pack cards: Edit, Export, Open folder and Delete are now always shown at the bottom of the card (the buttons that appeared on hover vanished as soon as the mouse reached them)
- Fixed: a pack imported from Modrinth or CurseForge stayed marked Imported in Browse after you deleted it
- Settings: the allocated memory is shown once, next to its slider, and the line under the selected tab is centered
- New layout in tiles, all aligned on one grid with the same gap everywhere: the Misty logo, a top bar with the tabs (Play, Skin, Profiles, Release notes, Texture packs, Friends), a column with Quick play and each of your profiles (one click picks it), the page in the middle (on Play, the Misty landscape in a large frame with the MISTY logo, and the latest news in a small pill). A barely visible mist drifts over the landscape, and a launch bar at the bottom with Settings, the version or profile, a Play tile in Misty blue, your account with a white cloud when online or a grey one when offline, and your avatar. The console has its own tile at the top right
- First launch: the screen is split in two to choose how you play, Premium (sign in with Microsoft) or Offline (just a username)
- The version picker and the settings open in the middle of the window instead of over it: the page clears and the version posters fall in one after another. Clicking the version tile again closes the picker
- Redesigned settings: the categories are tabs at the top (Appearance, Language, Accounts, Memory, Behavior, Resources, Troubleshooting) and each setting is its own tile, two per row, with the search next to the category description
- The Blur effects switch is gone from the settings (the window no longer blurs behind them); the background blur slider stays
- Fixed: the drifting mist and the shadow under the character showed hard straight edges
- The tooltip of the game folder button opens below it
- Smoother controls everywhere: Misty blue switches whose knob grows on hover, thinner sliders with a gradient and a ringed knob, fields with a blue focus ring, squarer buttons and cards
- Redesigned Skin tab: the character fills a tall tile on the left; on the right, your player card (Classic and Slim side by side, sign in or apply); My skins sits as a column of heads in the scene, under Front / Side / Back and one slot per cosmetic (cape, wings, tag, hat) showing what you wear. Hover the character to see which parts you can change (they light up in blue, with their name next to the cursor), and click directly on it (the head for hats, the cape itself for capes, the wings for wings, your name above the head for tags), or on a slot, and the list of what can go there shows on the side while the camera turns to that part. The categories that are not available yet are gone
- Clicking a tab (or your avatar) while the settings or the version picker are open closes them and opens that page
- New tags: styles for your name above your head (Classic or Cloud), previewed on your own name. They are saved and passed to SparnaCraft Client with your other cosmetics
- A Reset button next to Rotate in the Skin tab brings the character back to the front view, and going back from a cosmetic list does the same
- Modpack profiles show their logo in the profile column on the left
- Cleaner, easier to read interface everywhere: small labels and badges use the regular font instead of the pixel one (which stays for the big titles), no text is smaller than 11 px, cards are more opaque on the light sky, and long texts are cut with … instead of spilling out of their button (checked in every language)
- Scrollbars, lists and fields follow Misty's theme (Mist or Night) instead of the Windows one, and "Sync with Windows" now follows Windows when you switch its mode while Misty is open
- The minimize, maximize and close buttons stay on top of every window (version picker, settings, console, dialogs), which leave them room
- Profile names and version numbers show as typed instead of in capitals
- Your server list and saved hotbars are now the same in every version and profile: add a server once, find it everywhere. The first time, the lists of your profiles are merged (no server is lost) and the servers of the official Minecraft launcher are imported. Can be turned off in Settings → Behavior
- Redesigned Skin tab: the character in the middle, your player card and My skins on the left (the heads of the last skins you wore or tried; click one to bring it back, then Apply), and the cosmetics in a strip at the bottom that scrolls sideways
- Redesigned version picker: one poster per update with its pixel-art picture, and on the right the chosen update with its versions, the mod loaders and a single button that says what you pick ("Choose 1.21.4 · Fabric"). SparnaCraft Client and Horizon are now filters next to Releases and Snapshots
- Redesigned profiles: one tile with a header (title, number of profiles, Import, Install a modpack, New profile), the loader filters, then a grid of cards that fills the width. Each card shows the picture of its Minecraft version, its version, loader and a Modpack label; Play, Manage and Delete show on hover. Modpacks open in the same tile, with a back button
- Redesigned release notes in two tiles: on the left every version with its picture, date and Latest or Beta label; on the right the chosen version with a banner (picture, number, date, number of new features and fixes, View on GitHub), filters (new features, fixes, launcher, SparnaCraft Client) and its notes
- Redesigned texture packs: a Get started banner, cards that show the textures you changed, and New: import a resource pack you already have (.zip) to edit it in Misty
- The Texture packs page is one tile like Profiles: its title with the number of packs, Import and Create at the top, and cards that fill the width of the window
- New: Browse in Texture packs searches Modrinth and CurseForge for resource packs and imports the one you pick into your packs, ready to edit. Packs in the new pack.mcmeta format (Minecraft 1.21.9 and later) can now be imported, and pack descriptions no longer show Minecraft color codes
- The Get started banner of Texture packs no longer has floating blocks
- Profile cards: Play, Manage and Delete are now always shown at the bottom of the card, next to the last game, instead of appearing over the picture on hover (they disappeared as soon as the mouse moved onto them)
- Redesigned console: it opens as a large tile under the top row, which stays usable. The Logs tile opens and closes it, and a tab closes it too. Fixed: two sets of window buttons showed at the same place while the console was open
- Friends: the message after adding a friend goes away after a few seconds, or as soon as you type another username
- Settings: New search field that finds any setting, and a live preview of the launcher at the top of Appearance that changes with the theme, season and blur
- New: the Friends page works. Add friends by their Minecraft username (their head shows on their card) and see who is playing with SparnaCraft Client right now; the list refreshes every minute while the page is open. The online status uses the Misty network sign-in that SparnaCraft Client keeps after you play once with a Microsoft account
- Fixed: heads of old 64 × 32 skins no longer show as a black square
- New loading screen when the launcher starts, the same as SparnaCraft Client's in game: the night landscape scrolling by, the Misty cloud and name in pixel art, and a blue progress bar. With the Mist (light) theme it shows the same landscape by day
- New Sidebar settings (Settings → Sidebar): choose which tabs show in the sidebar (Skin, Profiles, Release notes, Texture packs, Friends, game folder). Hidden tabs leave their place to the others
- Redesigned release notes: the versions are listed on the left with their date and a Latest or Beta badge, and the notes of the chosen version show on the right, grouped by Launcher and SparnaCraft Client, with NEW and FIX labels and a link to the release on GitHub
- Fixed: with a profile selected, the home page stayed on "Loading versions…" after the launcher started
- Redesigned settings: each category opens with its own header, and the settings are grouped in cards with room around them, so no button or switch sits against an edge anymore
- New language: Portuguese (Portugal), with its flag in the language selector
- Fixed: Misty pinned to the taskbar (or its Start menu and desktop shortcuts) no longer stops working after an update. Shortcuts now point to a launcher whose path never changes (`Misty.exe` next to the version folders), which starts the newest version. Existing shortcuts and pins are redirected to it automatically, and the Misty window and its pin share one taskbar button

### SparnaCraft Client (in game)
- Fixed: joining a server could rarely be refused because SparnaCraft's account check ran at the same moment
- The in-game mod is now called SparnaCraft Client in the launcher. Your settings and cosmetics are kept
- New Reach module: the distance of the last player you hit, in blocks (from your eyes to their hitbox). The farther the hit, the redder (green up to 2 blocks, yellow around 2.6, red at 3); the colour can be turned off in the module settings
- The ping module changes colour with your ping: green under 80 ms, yellow under 150 ms, orange under 250 ms, red above. The colour can be turned off
- The ping module shows your ping right away when you join a server and refreshes it every second: Misty now measures it itself instead of waiting for the player list, which the server only updates every few seconds
- New Combo module: the players you hit in a row without being hit back. Made for combat since 1.9: only hits that land count (the target gets hurt), not clicks spammed during the cooldown or on an invulnerable player. Being hit, or 3 seconds without landing a hit, ends the combo
- HUD modules with their own settings have a gear before their switch in the Misty settings: click it to set the module up (for example, turn off the colour of the ping)
- New Hitboxes option (Misty settings, HUD category): shows the hitbox of the entities around you, like F3 + B, without opening F3
- Fixed: dragging the character in the Misty menu and the wardrobe turned it the wrong way
- Fixed: joining a server could fail with error 429 (too many requests at Mojang). To show your Misty badge and cosmetics, SparnaCraft Client proves your account to Mojang, the same way the game does when it joins a server, and Mojang refuses an account that does it too often. SparnaCraft Client now keeps its Misty session between games instead of proving the account at every start, waits 20 seconds after the game starts and 30 seconds after a server join begins, and no longer retries in a loop when the Misty site refuses it

## 0.3.8-beta.2
### SparnaCraft Client (in game)
- SparnaCraft Client now runs on Minecraft 1.21.11, 26.1, 26.1.1, 26.1.2, 26.2 and 26.3. Pick one in the SparnaCraft Client section of the version picker
- Modpacks that ship an older Fabric Loader no longer crash with SparnaCraft Client: it now asks only for the loader it really needs (0.17.3 on 1.21.11, 0.18.4 on 26.1 and 26.2, 0.19.3 on 26.3)
- If a part of SparnaCraft Client does not fit a Minecraft version, only that feature is turned off: the game no longer crashes
- Old SparnaCraft Client files are cleaned up: at each start, Misty looks at every SparnaCraft Client jar in the profile's mods, keeps only the newest one for this Minecraft version and deletes the others
- New Music module: the song playing on your computer (Spotify, Deezer, a browser…) with its cover, artist and progress, read from Windows by the launcher. Nothing to sign in to
- New cosmetics: Cloudly, a little cloud floating over your head (worn with a cape), and the early player cape, kept for the first Misty players. Equip them in the Skin tab or the in-game wardrobe; the other Misty players see them
- The Misty cloud now shows in the name above the Misty players' head, and a new option shows your own name tag in third person (F5)
- Zoom: new "Reset zoom" option (on by default): the mouse wheel only changes the zoom while the key is held, the next zoom starts from your level again
- Fixed: the modules of the HUD editor could not be moved on Minecraft 26.3 (a left click was taken for a right click), and the CPS module counted the left clicks as right clicks

### Profiles
- New "Export the modpack" button on a profile: saves it as a `.mrpack` file (mods, configs, resource packs, shaders and options, without the worlds) that Misty, the Modrinth App and Prism can import. SparnaCraft Client goes with it when its box is ticked
- New "SparnaCraft Client" box next to Content and Discover on Fabric profiles of a Minecraft version SparnaCraft Client runs on: ticked, the mod is added to the profile; unticked, it is removed. Each profile keeps its own choice
- The "SparnaCraft Client" setting moved to Settings › Troubleshooting: it now chooses whether the box is ticked by default

### Home and versions
- The SparnaCraft Client versions of the version picker wrap onto several lines instead of pushing the panel off the window

### Skin studio
- The 3D preview draws about four times faster

### Discord
- The small image of the Discord status is now your player head

## 0.3.8-beta.1
### SparnaCraft Client (in game)
- New Zoom module: hold C to zoom in, the mouse wheel zooms more or less, the mouse turns slower while zoomed. Smooth by default, the key can be changed in Options › Controls
- New Fullbright module: everything is lit, caves, nights and the Nether. Turn it on in the Misty settings, or give it a key in Options › Controls
- The Singleplayer, Multiplayer and Options menus (and every menu outside a world) now have the Misty landscape behind them, with Misty buttons, sliders, text fields and tabs
- Misty settings redone: categories on the left (General, HUD, Zoom, Fullbright, Cosmetics) and a live animated preview of each one
- The Misty settings can also be opened from the classic Minecraft menu (top right), so the Misty menu can be turned back on
- HUD editor: dragging a module now follows the mouse
- New main menu: the launcher's night landscape scrolling behind (stars, moon, mountains, mist), the entries along a glowing path with custom blue icons, and you in 3D on the right with what you wear, your head following the mouse
- New wardrobe, laid out like Essential's: categories on the left (capes now; hats, wings, pets and emotes coming), the cosmetics in the middle, your outfit in 3D on the right. A cosmetic equipped in game is kept by the launcher
- New Misty loading screen instead of Mojang's red one: the same landscape, the Misty cloud and a blue progress bar
- New "Misty" versions at the top of the version picker, above Horizon: pick Misty 26.3 and play, Misty starts Fabric with SparnaCraft Client for you (even when the in-game setting is off). The choice is kept for the next start
- New: Misty now comes into the game, like PvP clients. SparnaCraft Client is a mod built into the launcher, installed on its own in **Fabric 26.3** profiles (nothing to download, switchable in Settings)
- Misty main menu instead of the Minecraft one: the cloud, your account, and the same entries as before
- HUD: FPS, ping, clicks per second, coordinates, keystrokes, armor and clock. Press Right Shift in game to arrange it: drag a module to move it, click to turn it on or off, scroll to resize
- The Misty cloud shows in front of the Misty players, in the player list (Tab) and in the chat
- The Misty cape and elytra of the Skin tab are now really equipped: you wear them in game, the other Misty players see them, and your choice is kept. Equip one while the game runs and it appears right away
- To recognize each other, the game proves your Microsoft account to the Misty site the way it does to a server (your Minecraft token never leaves the game) and tells it you are online and what you wear. "Misty network" in the in-game Misty settings turns this off

### Modpacks
- Modpacks can now be updated: a new button on a modpack profile lists its versions (the installed one is marked) and switches to the one you pick. The modpack's mods and configs are replaced, your worlds, options and the mods you added yourself are kept
- An imported modpack file (`.mrpack` or CurseForge `.zip`) is recognized on Modrinth or CurseForge when it is published there, so it can be updated too
- Files that CurseForge authors don't allow apps to download are now looked for on Modrinth (the exact same file first, then the project with the same name for your Minecraft version and loader). Only those that can't be found are left to download by hand

### Profiles
- The filters of a profile's content (All, Mods, Resource packs, Datapacks, Shaders) now show how many items each one holds, for example "Mods (12)"
### Home and versions
- New "Cancel" button while a version downloads, for when the wrong version was started by mistake
- Version picker: turning off every version type no longer empties the list (the last type stays on), and the "no version" message no longer covers Horizon

### Skin studio
- Opening a skin file picks the right arm model on its own: slim (Alex) or wide (Steve)

### Online players
- Misty counts the players online: while it is open, it sends an anonymous signal every minute (a random id drawn at each start, and whether a game is running). The total is public at `misty-launcher.online/api/online`

### Texture packs
- You can now create texture packs for Minecraft 1.0 to 1.5.2 (before 1.6): the original textures are extracted from the game, they are sorted in the editor like the other versions, and the exported zip uses the old layout (textures at the root, description in pack.txt)

## 0.3.7
### Game console
- New console over the launcher, like PvP launchers: the game's logs live, colored by level (info, warnings, errors, Misty's own messages), for Minecraft and Horizon
- Minecraft's XML logs are turned into readable lines (`[12:34:56] [Render thread/INFO]: …`), with the full stack trace of each error
- Filters (All / Warnings / Errors) with counters, search, auto-scroll that stops when you scroll up and a "Follow" button to come back down
- Copy the logs, open the logs folder, or stop a game that froze
- "Send logs": sends the last lines of the game and gives you a report code (copied for you) to share on Discord to get help
- Opens when a game starts (can be turned off in the settings), and on its own when a game crashes
- New LOGS button next to PLAY, in the same style, to open it anytime
- Follows the theme: light with the light theme, dark with the dark theme

### Several games at once
- PLAY is available again as soon as a game starts: run several Minecraft versions, profiles or Horizon builds at the same time
- The console splits the screen: one panel per game (side by side, 2 × 2 for 4 games, up to 3 × 2), each with its own state, counters and buttons. Maximize one panel with a double-click or its button
- Each game keeps the account that was picked when PLAY was clicked, even if you switch accounts while it downloads
- Microsoft and offline accounts are now in a single list on the home page: pick one, play, pick another, play again. The button next to it adds another Microsoft account

### Quilt
- New mod loader: Quilt can now be picked in the version picker and in the profile creation, for every Minecraft version from 1.14 on that Quilt supports
- Quilt modpacks are now supported: Modrinth modpacks (`quilt-loader`) and CurseForge modpacks install and launch with the right Quilt version. Before, CurseForge Quilt modpacks were refused as an unsupported loader
- Misty picks the latest stable Quilt loader by default and skips beta and release candidate builds
- Quilt profiles also load Fabric mods, so Modrinth and CurseForge searches show both
- Fix: Quilt crashed on recent Minecraft versions because an old loader was picked. Misty now picks the highest stable Quilt loader

### Modpacks and profiles
- New "Import a modpack" button on the Profiles page: pick a Modrinth `.mrpack` or a CurseForge `.zip` file and Misty creates a profile from it, with its mods, configs and the right mod loader
- The profile takes the name written in the modpack. Mods that CurseForge authors don't allow apps to download are listed so you can get them by hand
- A clear error message when the file is not a modpack, and a half-created profile is removed if the import fails
- Mods, resource packs, shaders and datapacks added by hand to a profile's folders now show up right away in the profile, without reopening it

### Updates
- New update window with a progress bar: percentage, MB downloaded and the source, then unpacking and restart
- If GitHub is down or out of quota, updates now come from the Misty website, which keeps a copy of the latest version
- The downloaded update is checked (complete file, right version) before it is installed
- New setting "Pre-release updates" (Settings › Troubleshooting): also get the beta and pre-release versions published on GitHub

### Logs and telemetry
- Misty now keeps its own log (`logs/misty/launcher.log`) and a log file for each of the last 10 games, with a "Misty log" button in Settings › Troubleshooting
- Optional anonymous telemetry, asked once and switchable in the settings: Misty version, Windows, RAM, games started, crashes with their last log lines (username, folders and tokens removed). Never your account, password or email

### Fixes and changes
- Horizon no longer opens a black console window on some PCs
- Version picker: the mod loader row no longer overflows the window on small screens, and the Done button stays inside
- Skin studio: removed the "Wave" animation

## 0.3.6
### Horizon
- Fix: Horizon builds failed to start with "unrecognized argument: --launch-api". Misty now works with every Horizon build: stable versions (v0.2.x) and the latest nightlies
- Fix: Mojang republished the Minecraft 26.3 files, which Horizon refused. Misty now downloads the exact version Horizon expects
- Horizon can be played without a Microsoft account: with an offline account, the game starts offline under your username. With a Microsoft account, you are still signed in and can join online servers
- Clearer error messages when Horizon can't start (only the useful line, not the whole help text)

### Skin studio
- Clicking a cosmetics category turns and zooms the camera onto what it dresses: the back for capes, the head for hats, the shoulder for pets, the name tag for tags…
- Zoom in and out with the mouse wheel. Double-click, Front / Side / Back or Rotate bring back the full view
- New hand cursor on the character: open hand on hover, closed fist while you turn it
- The Misty cape and elytra tiles now show their real texture, like the Mojang capes
- Nothing moves by itself anymore: no more floating character, breathing halo, fireflies or drifting buttons
- Removed the NameMC profile link

### Version picker
- Each update banner now has its own landmark: trial spawner (1.21), cherry tree (1.20), the Warden (1.19), snowy cliff (1.18), amethyst and axolotl (1.17), Nether portal (1.16), bee nest (1.15), village house (1.14), dolphin (1.13), colored concrete (1.12), woodland mansion (1.11), polar bear (1.10), End city (1.9), ocean monument (1.8) and Ferris the crab for Horizon
- Large banners now show the ground and the landmark
- Removed the mod loader filters at the top (Fabric, Forge…): the mod loader is still chosen at the bottom of the picker

### Friends (preview)
- New Friends page in the sidebar: add a friend by username, Online / All / Requests tabs, and a chat. It is only the interface for now: friends and chat are coming soon

### Launcher
- Release notes in the launcher now show only the releases published on GitHub
- Offline accounts added in the settings show up right away in the account list next to Play
- Removed the floating particles and their setting
- Removed the Versions tab from the settings: the version picker has its own filters
- Removed the "Reload the version list" button from the home page
- Texture packs: the empty page is centered, like the profiles page
- Removed the small hover animations on the sidebar icons and buttons
- Fix: a Misty shortcut pinned to the taskbar or the Start menu stopped working after an update. Misty now repairs it on startup
- Misty.exe and the installer are now signed with the ENDERR.WIN certificate (self-signed for now, so Windows SmartScreen may still show a warning)
- The old C# version was removed from the repository

## 0.3.5
### New look
- New settings window inspired by the Modrinth App: it opens as a popup over a blurred background, with categories in a sidebar
- Night theme based on the Misty website, and smoother animations everywhere in the launcher
- The window can now be resized and maximized, and the layout adapts to large windows
- New cloud logo, replacing the grass block
- The pixel landscape of the Misty website is now the launcher background, with a blur you can change in the settings (2 by default)
- Seasonal themes: Halloween and Christmas decorations appear automatically 3 days before and after the holiday
- Loading screen at startup, and faster switching between tabs
- Latest news card on the home page
- Lighter launch bar at the bottom of the home page, with a blue Play button and a simpler version card (for example "26.3 VANILLA")

### Version picker
- New full-size version picker, inspired by Lunar Client: versions are grouped by update (1.21 Tricky Trials, 1.20 Trails & Tales, 26.x...), each with its own pixel-art banner
- Filters at the top for releases, snapshots, betas and alphas, and for the mod loader (Vanilla, Fabric, Forge, NeoForge, OptiFine...): only the compatible versions are shown
- Search bar to find a version quickly
- Profiles tab inside the picker, to launch one of your profiles directly
- Fix: the text in the update banners no longer moves slightly

### Horizon (Minecraft rewritten in Rust)
- Misty can now play Horizon (playhorizon.dev), an open source (MIT) rewrite of Minecraft: Java Edition 26.3 in Rust. It is not official
- Horizon is pinned at the top of the version picker, with the same layout as the other versions: a banner, then its builds
- Builds come straight from Horizon's GitHub releases. Nightlies and stable versions can be filtered, and you can install several builds and choose which one to play. The Horizon launcher is not needed
- Click a build to download it (the chip fills up while it downloads), then click it again to select it. Installed builds can be deleted
- The first launch installs Minecraft 26.3 and its Java, then prepares the build once. Horizon needs a Microsoft account that owns the game

### Skin studio
- The Skin page has been rebuilt like the shop on the Misty website, with a live 3D renderer: drag the character to turn it, with tilt and inertia
- Animations: Idle, Walk, Run, Fly, Wave and Crouch (the character sneaks and stands back up), all smoother than before
- The cape moves with the character
- Misty capes and elytra can be tried on, the cosmetics shop is coming soon
- Your name tag is shown above the head, with a new Tags category
- New Skin button in the sidebar
- Fixes: the Fly animation was upside down, the hand went into the head while waving, Run moved diagonally and stayed leaning forward, the elytra were not spread enough while crouching, the wings were invisible from below, and a grey block stayed after removing a cape

### Profiles and modpacks
- The "Install a modpack" and "New profile" buttons now have the same size, and so do the buttons in the search results (Install, Create profile)

### Discord
- Discord Rich Presence with the Misty logo, a status for each page of the launcher, the version you are playing and "Playing as" with your username

### Other
- README with a screenshot gallery and the themes

## 0.3.4
- "Check for updates": only the two arrows now spin while Misty is searching, the button keeps its size so nothing moves around it anymore
- Removed the white vertical line between the account and the profile on the home page
- The default offline account created at the first launch is now called Misty
- Skin tab: the skin and the capes are loaded in the background at startup and kept on your disk, so the tab opens instantly and switching capes is immediate (the cape change is shown right away and sent to Mojang afterwards)
- Skin tab: the character preview is computed on all CPU cores, and a full 3D Steve is shown when you are not signed in
- When Mojang limits the number of requests, Misty keeps showing your last known skin and capes, tells you with a message, and checks your setup again by itself as soon as the limit is lifted
- The head of your account on the home page now comes from your saved skin instead of an external website
- Changing capes quickly no longer triggers Mojang's request limit: only the last chosen cape is sent, Misty retries by itself if Mojang asks to wait, and a clear message replaces the raw error
- Skin tab: the cape now hangs slightly diagonally behind the character, like on NameMC, and Front / Side / Back buttons under the preview turn the character to that view. Walk and Elytra buttons sit at the top right of the preview: the character walks with legs and arms swinging in opposition, and the wings use your cape texture. Front, Side and Back take the shortest way round, and Side shows the other side
- New "Manage storage" window in the settings: lists what can safely be deleted (Minecraft versions one by one, libraries, assets, Java, downloads, cache, logs and crash reports) with the size of each, detects leftovers and incomplete versions, and explains what happens before deleting. Worlds, instances and other personal data are never touched

## 0.3.3
- Misty now uses the new GitHub repository (Misty-MC/Misty) to look for updates: this version keeps your updates going without reinstalling
- New "Check for updates" button in the settings (About card)
- Several Microsoft accounts: add as many as you want, switch from the home page or from the settings, and forget one without losing the others
- Modpacks: Misty now lets you pick the version to install (Modrinth and CurseForge) and asks for a confirmation before creating the profile
- English is now the default language of the launcher (you can change it in the settings: English, French, Spanish, Italian, Russian)
- New cloud logo, used for the app icon and the sidebar
- The settings button moved to the bottom of the sidebar
- Skin tab: a full 3D Steve is shown when you are not signed in, instead of just a head
- The account head on the home page now uses your real skin when you are signed in with Microsoft
- Fix: dropdown lists no longer open on top of their own button when there is no room below, they open above it
- Fix: the dark background behind the new profile, new texture pack and modpack loading dialogs now covers the whole window
- The empty profile list is now centered, without an icon
- Removed the "experimental" popup when opening texture packs
- The installer license now shows the correct year and name

## 0.3.2
- New SKIN tab on the home page, next to PLAY (vertical text on the far right): change your skin and your cape from the launcher
- The character preview is now a real 3D model: drag it to turn it around and see your cape from behind
- Skin change: pick a PNG file (64x64 or 64x32), choose classic (Steve) or slim (Alex) arms, and it is sent straight to your Microsoft account; the chosen skin is previewed before sending
- Capes: every cape on your account is shown with a clear preview, 4 per row, one click equips it and None removes it
- The account badge on the home page shows the new head as soon as the skin is changed
- The tab needs a Microsoft account (otherwise a message offers to sign in) and is translated in every language
- Added new languages: Spanish, Italian and Russian, with their flags in the language selector

## 0.3.1
- Fenêtre aux coins arrondis : le fond de l'application épouse maintenant des angles arrondis, avec un affichage net sur tous les bords
- Amélioration : le sélecteur de version (menu général) s'ouvre directement sur la version choisie au lieu de revenir tout en haut de la liste, ce qui permet de choisir facilement la version juste avant ou après
- Correction : le même comportement est appliqué à toutes les listes déroulantes (profil, mod loader, …)
- Correction de bugs mineurs d'affichage
- Correction de Optifine dans les dernières versions

## 0.3.0
- Baisse considérable de l'utilisation de la RAM du launcher

## 0.2.4.3
- Séparer les textures modifié avec le template
- Ajout du sélecteur des langues
- Toute l'interface est traduite (français / anglais), y compris les messages et les boîtes de dialogue ; le changement de langue s'applique immédiatement
- Installateur Windows (Misty-Setup.exe) : sans droits administrateur, installe .NET 10 si besoin, raccourcis menu Démarrer / bureau
- Éditeur de packs de textures repensé : catégories avec compteurs, outils et couleurs plus lisibles, couleurs récentes, icône du pack, export depuis l'éditeur
- Éditeur : les traits rapides n'ont plus de trous, une seule annulation par trait, raccourcis (Ctrl+Z/Y/S, B, E, G, I), zoom Ctrl + molette
- Éditeur : la texture modifiée dans Paint.NET est rechargée automatiquement, la texture en cours est enregistrée en quittant la page
- Packs : pack_format correct pour les versions avant 1.14 et après 1.21.9, message clair pour les versions trop anciennes
- Correctifs : Rich Presence Discord (un seul client, l'option est respectée partout), bouton JOUER qui restait en français, avertissement « expérimental » affiché une seule fois

## 0.2.4.2
- Amélioration du modificateur de pack de textures

## 0.2.4.1
- Possibilité de supprimer un profil directement où il y a la liste des profils
- Fix curseforge key 
- Ajout de la modification de pack de ressources (Expérimentale)
- Possibilité de désactiver le rich presence

## 0.2.4
- CurseForge en plus de Modrinth : choix de la plateforme dans l'explorateur (mods, packs de ressources, datapacks, shaders, modpacks)
- Modpacks CurseForge : les fichiers que leurs auteurs réservent au site CurseForge sont listés, avec leur page à ouvrir
- Profils (instances) : chacun a sa version, son mod loader et son propre dossier de jeu ; sélection du profil depuis l'accueil
- Explorateur Modrinth dans chaque profil : mods, packs de ressources, datapacks et shaders, avec installation des dépendances
- Contenu d'un profil : activation / désactivation, suppression, identification des fichiers ajoutés à la main
- Installation de modpacks Modrinth (.mrpack) en un clic
- Les pseudos hors-ligne deviennent des « comptes hors-ligne »
- Nouvelle interface en WPF : fond ciel, cartes en verre dépoli, titres en police pixel, animations fluides
- Navigation latérale Jouer / Options / Notes de version, boîtes de dialogue intégrées
- Options repensées : profils en pastilles, RAM au curseur, interrupteurs pour les versions et le raccourci
- Tête du skin affichée à côté du compte, progression du téléchargement dans le bouton JOUER
- La mise à jour n'est plus proposée quand la release GitHub est plus ancienne que la version installée
- Ajout du modloader quilt
- Réorganisation du projet : `src/Misty` avec `Forms/` et `Services/`, formulaires renommés (`MainForm`, `SettingsForm`, `ChangelogForm`), contrôles renommés
- Correctifs : le raccourci est bien recréé après une mise à jour, les options snapshot/beta/alpha sont appliquées même avec un compte premium, la migration de `C:\TEXT` ne supprime plus l'ancien dossier si la copie a échoué
- Ajout du README et du CHANGELOG

## 0.2.3.9.5.1
- Calcul de la taille du dossier, possibilité de le vider

## 0.2.3.9.5
- Changement du dossier de sauvegarde (`C:\TEXT` → `%LOCALAPPDATA%\Misty`)
