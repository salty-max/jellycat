# Yonder

Yonder est un carnet de terrain de la Ligue des explorateurs pour World of Warcraft, sur Classic Era, Hardcore, Season of Discovery et World of Warcraft: Forever, qui se remplit à mesure qu'un personnage voyage. Ses expéditions sont des énigmes en vers, résolues sur place en atteignant un lieu, en parlant à quelqu'un, en lisant quelque chose ou en faisant le geste que le vers suggère, et des affiches de créatures rares à traquer. Un bestiaire, un atlas, un onglet de trouvailles et un de hauts faits contiennent le reste, avec une note de naturaliste pour chaque famille et chaque trouvaille.

## Comment c'est construit

Le texte écrit est en Markdown : les énigmes et les affiches dans `expeditions/<zone>.md`, les notes de famille avec leurs règles de correspondance dans `content/`, les notes de zone dans `atlas/`, les notes des trouvailles dans `notes/`. `scripts/build.ts` range les créatures du monde d'origine en familles (les nouvelles de Forever sont classées en jeu quand on les rencontre) et écrit un fichier de données par jeu, en gardant un paragraphe marqué `[classic]` ou `[forever]` pour ce seul jeu. Les données du jeu passent par [wow-data](/projects/wow-data), la fenêtre du livre par [addon-kit](/projects/addon-kit).

- Un résolveur, `scripts/expeditions.py`, place chaque objet et chaque créature à partir des points d'apparition de wow-data (la base de données Classic de CMaNGOS, et les relevés de Questie pour la nouvelle île de Forever), recoupés avec les points de Wowhead qui y sont figés. Il refuse une énigme qui exige de tuer, répète une découverte de sa zone, chevauche une quête sans revue consignée, ou se trouve près d'une créature hostile à un camp, sans avertissement. Chaque énigme porte une ligne de danger tirée des points d'apparition alentour.
- Ce contre quoi une énigme est vérifiée n'est livré que sous forme d'empreintes salées de cases de 5 yards, de sous-zones, d'interlocuteurs et de gestes ; les indices sont livrés lisibles, et les textes qu'une énigme résolue débloque sont voilés.
- Un geste est reconnu par son jeton d'émote, jamais par son texte, et rien ne se résout en combat, en vol ou en fantôme.
- Le journal sauvegarde les choses du jeu par identifiant, jamais par nom, si bien que chaque créature et chaque lieu se lit sous le propre nom du jeu dans la langue du client, même après un changement de langue. Il se lit en anglais et en français.
- Le partage de ce que le jeu dit du monde se fait seulement si on le choisit, et [Ravenpost](/projects/ravenpost) le porte.

## Comment c'est vérifié

- `bun run check` lance les tests Bun et Python des scripts, StyLua et selene, et un client simulé qui rejoue les premières chasses d'un nain sur Classic Era et sur Forever, où les addons n'ont pas de journal de combat et où certaines valeurs sont secrètes.
- `scripts/riddle-solutions.test.ts` résout chaque énigme par le vrai code Lua dans chaque langue du client, sur les deux jeux.
- `scripts/expeditions_test.py` défait les corrections d'une revue à la main et s'attend à ce que le résolveur retrouve chaque constat.
- La CI lance les vérifications qui n'ont besoin d'aucun autre dépôt à chaque push sur `main` et à chaque pull request. Une tâche quotidienne régénère les données à partir des versions épinglées par wow-data, vérifie les quêtes d'un nouveau build face à chaque énigme, et fusionne une fois les vérifications réussies ; `saved-ids.json` l'empêche de perdre un identifiant que contient un journal.

[Lorekeeper's Codex](/projects/lorekeepers-codex) partage les outils et les conventions de Yonder, dans une autre voix.
