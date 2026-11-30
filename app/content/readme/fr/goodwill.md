# Goodwill

Goodwill est un addon World of Warcraft pour Classic Era et World of Warcraft: Forever qui montre la route de chaque faction jusqu'à Exalté. Pour chaque faction dont le personnage peut monter la réputation, le livre de l'addon montre la distance jusqu'au rang suivant, les objets à rendre dans les sacs et la banque, les quêtes encore ouvertes, les ennemis à tuer qui comptent encore et ce que chaque rang débloque. Les factions qui ont leur propre voix racontent un peu plus de leur histoire à chaque nouveau rang. Il existe en anglais et en français.

## Comment c'est construit

`scripts/factions.ts` construit une table Lua par jeu à partir de [wow-data](/projects/wow-data), pour les factions listées à la main dans `data/factions.json` : les quêtes qui font monter chacune et ce qu'elles demandent, les objets à rendre répétables, les ennemis à tuer et où ils cessent de compter, ce que chaque rang débloque. La table Faction du client ajoute comment des factions sœurs partagent la réputation et le point de départ de chaque race et de chaque classe. Le livre liste une faction dès que le personnage dépasse ce point de départ, et la propre capitale du personnage dès la première connexion.

Les données sauvegardées ne gardent que des identifiants, et les noms viennent par identifiant dans la langue du client, jamais rapprochés en anglais. `saved-ids.json` liste les tables dont un livre sauvegardé peut contenir les identifiants, et la vérification fait échouer une régénération qui en perd un seul.

Les chapitres sont des fichiers Markdown, jusqu'à six par faction : le départ, Amical, Honoré, Révéré, un aparté à mi-chemin d'Exalté, et Exalté. Un paragraphe lié à une quête s'affiche une fois que le lecteur l'a rendue, ou seulement jusque-là. `docs/voices.md` contient les règles (une voix réservée au début et simple à Exalté, chaque fait tiré du jeu) et une fiche par voix. Les chapitres de chaque faction, sauf ceux de la Foire de Sombrelune, nomment les pages de [Lorekeeper's Codex](/projects/lorekeepers-codex) qu'ils ne doivent pas répéter, et sont relus face à elles.

`scripts/chapters.ts` construit un fichier Lua par langue. Il refuse un chapitre qui enfreint le style maison (un point-virgule, un chiffre dans la prose) ou qui marque une quête répétable, jamais signalée comme faite, une faction à laquelle manque un de ses chapitres, et une traduction dont les paragraphes marqués diffèrent de son anglais ; il nomme chaque traduction dont l'anglais a changé depuis son estampille. Les réglages, la page d'accueil et les hauts faits tournent sur le Lua partagé d'[addon-kit](/projects/addon-kit).

## Comment c'est vérifié

- `bun run check` lance la vérification des raccourcis clavier, la vérification de la copie du kit, celle des identifiants sauvegardés et les deux générateurs en mode `--check`, puis `check:ci` : les tests Bun, la typographie française, les fichiers de langue, StyLua et selene, la simulation et les TOC.
- La simulation le joue dans le client de jeu simulé du kit : des rangs qui montent, des chapitres qui s'ouvrent, des paragraphes liés à des quêtes et la route avec les sacs et la banque, sur Classic Era, Forever, un client français et l'aspect papier.
- La CI lance `check:ci` à chaque push sur `main` et à chaque pull request et compare le paquet de publication au dossier de l'addon ; un tag de version le relance avant de publier sur GitHub, CurseForge et Wago.
- Une tâche quotidienne relance les générateurs à partir des versions épinglées par wow-data et ouvre une pull request quand un fichier change, fusionnée d'elle-même une fois la CI réussie.
