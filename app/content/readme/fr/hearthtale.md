# Hearthtale

Hearthtale est un addon World of Warcraft qui tient un journal pour le personnage du joueur, et hearthtale.app, où ce journal peut aussi se lire. Chaque bout de route entre deux haltes (une déconnexion dans une auberge, en ville ou près d'un feu de camp, ou la première déconnexion après quatre heures de jeu) devient une entrée à la première personne, racontée différemment par chaque race. En mode Extrême, une mort clôt le journal par une épitaphe. Il fonctionne sur Classic Era, Hardcore, Season of Discovery et World of Warcraft: Forever.

## Comment c'est construit

L'addon sépare un enregistreur, qui stocke des faits, d'un rédacteur, qui les transforme en prose quand le journal est lu. Les phrases du rédacteur sont des données : des fichiers Markdown dans `writing/`, chaque ligne étiquetée avec les conditions qu'il lui faut, les lignes propres à une race à côté, et, pour une quête qui a une histoire, une ligne sur ce à quoi son travail a servi. `scripts/build.ts` les compile en un fichier de données par jeu et vérifie chaque phrase.

- Les données du jeu viennent de [wow-data](/projects/wow-data), la fenêtre d'[addon-kit](/projects/addon-kit). Une table générée retient comment le jeu écrit les noms (avec ou sans « the », un pluriel), comptés sur ses textes de quêtes et les paroles de ses PNJ.
- L'enregistrement est sauvegardé sous forme d'identifiants partout où un identifiant redonne le nom, et le journal écrit est sauvegardé à côté mot pour mot, si bien qu'une entrée terminée garde ses mots.
- Un journal en français est raconté à nouveau à partir des mêmes faits. Une ligne sans son français fait échouer le build, et les tables françaises sont livrées comme un second addon chargé à la demande.

Le site est un workspace Bun : une API Hono sur Postgres, une PWA React et un paquet partagé qui reflète le fichier de sauvegarde de l'addon. Le site n'écrit jamais de journal ; [Ravenpost](/projects/ravenpost) l'envoie après une déconnexion. Les journaux sont privés, rattachés à leur propriétaire par une connexion Battle.net ou un code tapé en jeu, et un lien de partage laisse de côté les notes du joueur. Les scripts de base de données refusent une base hors de la machine sauf avec `--prod`, que le script d'amorçage ne prend jamais, une règle qu'un test fait respecter.

## Comment c'est vérifié

- Un client de jeu simulé rejoue des vies sur les deux jeux, en vérifiant chaque enregistrement.
- Le test du rédacteur écrit des centaines de vies imaginaires : chaque phrase doit pouvoir être atteinte, et une entrée terminée ne doit pas changer quand la suivante arrive. Une refonte du rédacteur garde chaque journal octet pour octet, et l'audit joue chaque race du niveau 1 au niveau 30 sur les vraies quêtes du jeu.
- La CI lance les vérifications de l'addon qui n'ont besoin d'aucun autre dépôt, ainsi que la vérification des types, le lint, les tests et le build du site ; un tag de version relance les vérifications de l'addon avant de publier sur GitHub, CurseForge et Wago.
- Une tâche quotidienne reconstruit les tables à partir des versions épinglées par wow-data et, quand l'une d'elles change, ouvre une pull request avec les journaux comparés avant et après. Une table régénérée doit garder chaque identifiant que peut contenir un fichier de sauvegarde.
