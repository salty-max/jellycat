# wow-data

wow-data est le pipeline de données, exécuté au build, derrière les addons World of Warcraft de ce site, tous sauf Keyring. Il transforme les propres tables du client du jeu et deux bases de données communautaires en une base SQLite pour chaque jeu, Classic Era et World of Warcraft: Forever, que les scripts des addons interrogent pour générer leurs fichiers de données. Rien de tout cela n'est livré dans un addon.

## Comment c'est construit

`pins.json` épingle les trois sources : les propres tables du client à un build, dans toutes les langues du client ; QuestieDB à un commit, fusionnée par le propre moteur de Questie ; et la base de données Classic de cmangos pour ce qui manque à Questie, comme les livres et les chances de butin. Les noms que Questie ne traduit pas viennent de Wowhead, récupérés une seule fois et figés dans le dépôt. Chaque fichier n'est téléchargé qu'une fois, dans un cache partagé, et aucun addon ne télécharge les siens.

Chaque lien du schéma est l'identifiant du jeu ; les noms vivent dans une seule table, dans toutes les langues, et chaque ligne nomme sa source. Un build s'arrête plutôt que de publier moins qu'il ne devrait : un téléchargement échoué, une langue qui a moins de 95 % des noms de l'anglais pour une catégorie, un fichier figé manquant.

Des tâches GitHub Actions quotidiennes le tiennent à jour :

- Pins : une pull request quand les builds du client bougent au sein de leur produit et de leur version majeure, fusionnée d'elle-même une fois que les deux bases de données se construisent et passent leurs tests ; les nouvelles bases sont alors publiées dans une release GitHub.
- Données de jeu : la tâche de chaque addon (Keyring n'en a pas) régénère ses fichiers, n'ouvre une pull request que quand l'un d'eux change, et fusionne une fois sa CI réussie ; une publication pour les joueurs reste une étape à la main. [addon-kit](/projects/addon-kit) fait d'abord échouer la tâche, par son `ids.ts`, si un identifiant que contient le fichier de sauvegarde d'un joueur devait être perdu.
- Faits des joueurs : ce que les joueurs qui ont choisi d'y participer ont vu en jeu, envoyé par [Ravenpost](/projects/ravenpost). Une revue écarte toute ligne qui contient un lien, du balisage, des codes d'échappement, une valeur hors limites ou un ordre adressé au lecteur, et retient le texte libre jusqu'à ce que deux joueurs l'aient vu. Qui a vu un fait est gardé sous forme d'empreinte du compte et du fait, si bien que les faits d'une même personne ne peuvent pas être reliés entre eux, et les faits ne remplissent que ce qu'aucune source ne fournit.

L'explorateur, en React sur un serveur Bun, trouve n'importe quel nom dans onze langues, donne une page à chaque quête, créature, objet et zone, dessine les positions sur les cartes du client et a une console SQL en lecture seule.

## Comment c'est vérifié

`bun run check` vérifie les types et lance les tests. Les tests des bases de données confrontent les deux bases à des faits tirés du jeu, et un autre fait passer les règles de texte de la revue sur les propres textes du jeu et échoue si elles en écartent un sur mille. Ceux-là tournent là où les bases sont construites : avant chaque publication des bases et avant que la tâche Pins ne fusionne. La CI lance la vérification, ainsi que la vérification des types et le build de l'explorateur, à chaque push sur `main` et à chaque pull request.

Le travail sur ce dépôt se fait sous [harness](/projects/harness).
