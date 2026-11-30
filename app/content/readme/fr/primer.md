# Primer

Primer est un guide de classe pour World of Warcraft, sur Classic Era et World of Warcraft: Forever, à lire dans sa propre fenêtre entre deux combats. Pour la classe, le niveau et le build du personnage, il donne l'ouverture et la boucle de sorts à lancer, les prochains talents à prendre, et à quoi sert le build, chaque ligne avec sa raison. Chaque classe a un guide sur Forever ; sur Classic Era, le Guerrier, le Paladin et le Mage en ont un. Il ne lit rien en combat et n'envoie rien.

## Comment c'est construit

Le guide est fait de données, pas de code : un fichier écrit à la main pour chaque classe et chaque jeu qu'il couvre, `content/<game>/<class>.json`, avec ses builds, ses parcours de talents et ses étapes de niveau. `scripts/guide.ts` les transforme en Lua pour l'addon ; aucun code n'est écrit par classe, et un fichier généré périmé fait échouer la vérification.

- Les faits viennent des bases de données de [wow-data](/projects/wow-data), par identifiant : le générateur vérifie le nom, le niveau et la place de chaque sort dans le livre de sorts de la classe, et les rangs et les prérequis de chaque talent. Un fait qui manque aux tables est écrit comme propre au guide et marqué comme tel dans les données, ou laissé de côté.
- `facts.lock.json` consigne chaque fait qu'un build a lu. Quand un patch en déplace un, l'exécution échoue en nommant le build et le fait, jusqu'à ce qu'une personne le relise et le valide.
- Le build d'un personnage se lit par faisabilité, pas par l'arbre qui a le plus de points : un build reste ouvert tant que les points restants peuvent encore remplir son arbre. Un choix tient jusqu'à ce que les points ne puissent plus l'atteindre, et un écart est signalé une fois, jamais suivi d'effet. Sur Forever, la question du niveau 10 est la spécialisation ; le rôle en découle.
- Les builds de Forever ne prétendent à aucun optimum : un ordre de talents est « le choix courant », avec son prix, et `scripts/meta-lib.ts` interdit des mots comme « best », « optimal » et « meta ».

## Comment c'est vérifié

- Les tests jouent Primer dans le client de jeu simulé d'[addon-kit](/projects/addon-kit), rendu strict : il refuse un appel que la documentation du code source épinglé de l'interface de Blizzard refuse, en nommant la fonction et l'argument.
- Une matrice joue chaque classe qui a un guide à huit niveaux de 1 à 60 sur chaque onglet, clique sur tout ce qui s'affiche, puis monte de niveau, réinitialise ses talents et combat. Un cas échoue sur une erreur Lua, un appel refusé, un texte coupé, une icône manquante ou toute lecture du jeu en combat.
- Une exécution Forever répond à chacun des appels du jeu de test avec des valeurs secrètes, un à la fois, signalées ou non, et la fenêtre ne doit lever aucune erreur.
- La CI lance les vérifications qui n'ont besoin d'aucun autre dépôt à chaque push sur `main` et à chaque pull request, et compare le paquet de publication du packager de BigWigs au dossier de l'addon.
- Une tâche quotidienne reconstruit le guide à partir des versions épinglées par wow-data, ouvre une pull request quand un fichier change et la fusionne une fois ses vérifications réussies ; un fait déplacé la fait d'abord échouer. `saved-ids.json` empêche une régénération de perdre un identifiant de build que détient un personnage.
