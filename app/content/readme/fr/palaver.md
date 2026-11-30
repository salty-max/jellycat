# Palaver

Palaver est un addon World of Warcraft pour Classic Era et World of Warcraft: Forever qui remplace les fenêtres de quête et de conversation du jeu par un panneau à côté du PNJ, qui reste en vue. Espace ou Entrée accepte ou continue, Échap dit au revoir, et les touches numériques choisissent une ligne ou une récompense. Sa façon de parler aux PNJ suit l'addon DialogueUI.

## Comment c'est construit

`Game.lua` lit les pages du jeu par les mêmes appels que font les fenêtres de Blizzard, chacun lu dans le code source de Blizzard, épinglé dans wow-data, avant toute modification. Les boutons, les titres et les répliques des PNJ restent ceux du jeu, dans la langue du client.

`Core.lua` neutralise les fenêtres de Blizzard à la connexion, rétablies exactement par `/palaver off`. Échap, Au revoir, Refuser ou le bouton de fermeture du panneau mettent fin à une conversation ; quand Palaver écarte le panneau pour un marchand, un maître ou une carte des vols, la conversation continue. Les touches agissent au relâchement et seulement sur la page où elles ont été pressées, si bien qu'un Espace maintenu n'accepte jamais la quête suivante, et sur une page longue Espace fait d'abord défiler vers le bas (un réglage, activé par défaut), si bien que la touche n'accepte jamais une quête dont les récompenses n'ont pas été vues. Une page qui ne s'affiche pas revient au gestionnaire de Blizzard.

- `Hud.lua` masque l'interface pendant une conversation et la rétablit aussitôt pour un combat, une fenêtre contextuelle ou une cinématique.
- `Camera.lua` joue le zoom de DialogueUI sur l'interlocuteur, en sauvegardant chaque réglage de caméra qu'il modifie pour qu'après un plantage la connexion suivante les remette.
- `Rewards.lua` marque la récompense qui se vend le plus cher et la meilleure amélioration selon la propre règle de Palaver (les poids de caractéristiques de la classe face à l'équipement porté), sans rien demander à un autre addon.

L'offre d'une quête ajoute son niveau, son type (élite, donjon, raid, JcJ), sa place dans sa suite et la taille de groupe conseillée. `scripts/quests.ts` construit le niveau, le type et la suite à partir des bases de données de [wow-data](/projects/wow-data) en une table Lua par jeu ; une suite ne s'appuie que sur le lien de quête suivante du jeu, jamais sur un prérequis. La fenêtre, le panneau et l'aspect papier viennent du Lua partagé d'[addon-kit](/projects/addon-kit).

## Comment c'est vérifié

- `bun run check` lance la vérification des raccourcis clavier, la vérification de la copie du kit et le générateur de quêtes en mode `--check`, puis `check:ci` : les fichiers de langue, StyLua et selene, la simulation et les TOC.
- La simulation tourne dans le client de jeu simulé du kit, avec les fenêtres de Blizzard telles que chaque client les enregistre et un PNJ scripté derrière les API de conversation et de quête, sur Classic Era, Forever, un client français et l'aspect papier.
- `RENDER=dir` écrit le panneau en HTML dans ses vraies couleurs pour un aperçu avant un build, et un changement visuel est testé en jeu.
- La CI lance `check:ci` à chaque push sur `main` et à chaque pull request et compare le paquet de publication au dossier de l'addon ; un tag de version le relance avant de publier sur GitHub, CurseForge et Wago.
- Une tâche quotidienne reconstruit les faits des quêtes à partir des versions épinglées par wow-data ; un changement ouvre une pull request, fusionnée d'elle-même une fois la CI réussie.
