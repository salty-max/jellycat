# Second Wind

Second Wind est un addon World of Warcraft qui écrit un bilan une fois terminé un combat qui a failli tuer le personnage, ou qui l'a tué : une courbe de santé, les coups les plus lourds, et les sorts et objets d'urgence utilisés ou restés disponibles. À partir du troisième bilan, il montre ce que les morts frôlées ont en commun. Rien n'apparaît en combat. Il fonctionne sur Classic Era, Hardcore, Season of Discovery et World of Warcraft: Forever, en anglais et en français.

## Comment c'est construit

L'enregistreur garde pour chaque combat les adversaires, les coups, les soins, la santé, les incantations et les pertes de contrôle, et ce qui était disponible quand la santé est passée pour la première fois sous la moitié. En dehors des duels et des champs de bataille, un combat qui descend sous le seuil de mort frôlée ou se termine par une mort devient un bilan, et tous les autres combats sont seulement comptés. La lecture d'un bilan est un ensemble de fonctions pures : les faits, puis des leçons qui sont des règles sur ces faits (trois adversaires à la fois, une protection inutilisée, une chute de la moitié de la santé au point le plus bas en trois secondes), dont les deux plus lourdes sont racontées. Les tendances comptent des traits d'un bilan à l'autre et les comparent au décompte de tous les combats. La voix donne des décomptes, jamais de conseils.

- Les sorts d'urgence sont reconnus par leur identifiant, à n'importe quel rang, et chaque outil ne compte que là où il s'applique : une potion de protection seulement si des dégâts de son école sont arrivés, un bandage seulement après une accalmie assez longue.
- Sur Forever, le journal de combat est fermé aux addons et la santé du personnage est une valeur secrète. Second Wind reconstruit la santé à partir de chaque coup et de chaque soin que le jeu signale, ancrée sur l'alerte de santé faible du jeu à 35 % ou sur le récapitulatif de la mort, et lit le compteur de dégâts une fois le combat terminé ; un bilan indique quand une valeur de santé est une estimation. `docs/forever.md` consigne les recherches et les mesures, et `/wind probe` indique ce que le jeu a exposé lors du combat suivant.
- Les bilans sauvegardent des identifiants plutôt que des noms du jeu, nommés à nouveau dans la langue du client à chaque connexion.

Les portraits et les noms des créatures viennent de [wow-data](/projects/wow-data), la fenêtre d'[addon-kit](/projects/addon-kit).

## Comment c'est vérifié

- Un client de jeu simulé rejoue des combats comme le jeu les envoie : coups, soins, étourdissements, une mort avec son récapitulatif, le journal de combat sur Classic seulement et la santé secrète sur Forever. Il tourne sur les deux jeux, sur l'aspect papier et comme un client français, et chaque nouveau comportement est ajouté avec son rejeu.
- La CI passe le lint sur le Lua, vérifie les fichiers de langue et lance les simulations ; un tag de version les relance avant que la publication parte sur GitHub, CurseForge et Wago.
- Une tâche quotidienne reconstruit les tables des créatures et des sorts et les noms dans toutes les langues à partir des versions épinglées par wow-data, et ouvre une pull request quand l'une d'elles change. Une table régénérée doit garder chaque identifiant que peut contenir un bilan sauvegardé.
