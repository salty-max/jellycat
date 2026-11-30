# Yours Truly

Yours Truly est un addon World of Warcraft pour Classic Era et World of Warcraft: Forever dans lequel les gens dont un personnage a achevé les suites de quêtes lui écrivent, chacun de sa propre voix, sur ce que la suite a changé pour eux. Une lettre passe un moment à la poste, puis attend scellée à une boîte aux lettres, et un livre garde chaque lettre reçue. Il se lit en anglais et en français.

## Comment c'est construit

Aucun addon ne peut déposer de courrier dans la boîte aux lettres du jeu, donc une lettre apparaît dans un panneau à côté de la fenêtre du courrier, disposé comme la boîte de réception du jeu : une ligne par lettre, un sceau à briser, Tout ouvrir. La seule annonce d'une lettre est la propre icône de courrier du jeu sur la minicarte, ou une petite sur le bouton de minicarte du livre là où celle du jeu ne peut pas s'afficher : pas de ligne dans la discussion, pas de fenêtre contextuelle.

- Rendre la dernière quête d'une lettre la met à la poste, et une boîte aux lettres la remet une fois qu'elle a passé quinze minutes de jeu à la poste, une lettre par visite, deux quand plus de trois attendent. Le temps est tenu par la propre horloge de l'addon, puisque demander au jeu le temps de jeu affiche une ligne dans la discussion. Les lettres gagnées avant l'installation forment un arriéré, remis de la même façon.
- Chaque auteur est un fichier Markdown, `letters/<zone>/<writer>.md` : les identifiants de la lettre, ses quêtes d'ancrage, l'auteur et le lieu, puis la fiche de l'auteur (la voix, ce que l'auteur ne dit jamais) et la lettre.
- Qui est l'auteur, ce que le joueur a fait et ce qui en est sorti appartiennent au jeu, tirés des quêtes de l'ancrage dans [wow-data](/projects/wow-data) ; la vie de l'auteur depuis est inventée, modeste et hors champ. Rien n'est joint, rien n'est demandé au joueur, et aucun ennemi que le jeu fait revenir n'est dit disparu.
- `scripts/letters.ts` vérifie chaque ancrage, auteur et lieu dans la base de données de chaque jeu, détermine qui peut gagner la lettre, et écrit le Lua. Il refuse un point-virgule, un jeton que le jeu n'a pas, un corps hors de 70 à 180 mots, des mots du jeu comme « quête », et des repères de temps qu'une lettre arrivée tard rendrait faux, comme « hier ».

## Comment c'est vérifié

- Une simulation dans le client de jeu d'[addon-kit](/projects/addon-kit) rend une suite, attend la fin du passage à la poste, brise un sceau, remplit le nom du joueur, retient les lettres de l'autre camp et remet un arriéré, sur les deux jeux et sur un client français.
- Les tests Bun couvrent la vérification de la typographie française et les estampilles des traductions ; StyLua et selene passent le lint sur le Lua. Chaque traduction est lue à froid par un agent de relecture, puis par une personne.
- La CI lance les vérifications qui n'ont besoin d'aucun autre dépôt à chaque push sur `main` et à chaque pull request. Une tâche quotidienne reconstruit les lettres à partir des versions épinglées par wow-data et lance la vérification complète, celle des lettres comprise ; `saved-ids.json` l'empêche de perdre un identifiant de lettre que détient un personnage. Un tag de version publie un seul zip pour les deux jeux sur GitHub, CurseForge et Wago.
