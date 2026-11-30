# Mealbook

Mealbook est un addon World of Warcraft pour les cuisiniers, sur Classic Era et World of Warcraft: Forever. Chaque recette que le personnage connaît a sa page, écrite par le chef de son camp, Kendor Kabonka à Hurlevent ou Eunice Burch à Fossoyeuse, au-dessus des faits du jeu sur le plat. Une route planifie la montée jusqu'à 300, un onglet Chasses liste les recettes qu'aucune boutique du camp ne garde, et l'infobulle d'un ingrédient nomme les plats connus dans lesquels il entre. Il se lit en anglais et en français.

## Comment c'est construit

`scripts/recipes.ts` construit les recettes de chaque jeu à partir des bases de données de [wow-data](/projects/wow-data) : chaque plat de la compétence de cuisine que son monde peut enseigner, ses ingrédients, le niveau de compétence auquel il s'apprend et ceux où sa couleur change, les vendeurs de chaque recette, les créatures qui la laissent tomber et ses quêtes, le camp que sert chaque marchand, et où chaque ingrédient se vend, tombe, se pêche ou se récolte. Les chapitres sont tenus à la main ; le script refuse un plat qui n'en a pas.

- La route suit la règle de progression du jeu (l'orange donne toujours un point, le gris jamais, la chance diminuant entre les deux) et choisit la recette la plus sûre à chaque point, en comptant les préparations comme l'inverse de la chance. Elle n'ajoute une recette à apprendre que quand sa chance de donner un point dépasse de plus de 0,1 celle de la meilleure recette connue, et s'arrête à chaque plafond pour dire où s'apprend le rang suivant.
- Une recette est une chasse quand aucune boutique du camp ne l'a mais qu'un stock limité, un butin ou une quête la donne, ou que seul l'autre camp l'obtient et qu'elle s'échange dans un hôtel des ventes neutre.
- Chaque plat a une page des deux chefs. `scripts/pages.ts` vérifie la longueur de chaque page, refuse un point-virgule ou l'ingrédient d'un autre plat, et signale une traduction dont l'anglais a changé depuis son estampille.
- Le livre sauvegardé ne garde que des identifiants, et chaque nom du jeu s'affiche dans la langue du client.

La fenêtre et les hauts faits viennent du Lua partagé d'[addon-kit](/projects/addon-kit).

## Comment c'est vérifié

- Un client de jeu simulé joue une recette apprise, des plats cuisinés, la route et chaque onglet sur les deux jeux et en français. Il tient sous 32 Ko de déchets mémoire la vérification des hauts faits qui tourne après chaque plat cuisiné.
- Sur l'aspect papier, la simulation tient chaque couleur de compétence à un contraste de 3 pour 1, et distincte des autres.
- La CI passe le lint sur le Lua, vérifie les fichiers de langue et lance les simulations et les tests des scripts ; un tag de version les relance avant que la publication parte sur GitHub, CurseForge et Wago.
- Une tâche quotidienne, avec les bases de données de wow-data sous la main, reconstruit les recettes, les pages et les fichiers de langue à partir de ses versions épinglées, lance la vérification complète, celles des recettes et des pages comprises, et ouvre une pull request quand un fichier change. Une table régénérée doit garder chaque identifiant que peut contenir un livre sauvegardé.
