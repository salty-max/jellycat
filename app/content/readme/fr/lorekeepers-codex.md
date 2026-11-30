# Lorekeeper's Codex

Lorekeeper's Codex est un addon World of Warcraft : un livre de l'histoire du monde que le joueur remplit en jouant. Un lieu où l'on entre, une figure rencontrée, une créature tuée, une quête achevée ou un livre lu peuvent chacun débloquer une page, écrite comme une note d'Archesonus, historienne royale de Forgefer ; l'exemplaire d'un personnage de la Horde y ajoute des notes en marge de Parqual Fintallas, de Fossoyeuse. Une Bibliothèque garde les textes que le personnage lit, et un onglet Bande-son rassemble la musique du jeu. Il fonctionne sur Classic Era, Hardcore, Season of Discovery et World of Warcraft: Forever, en anglais et en français.

## Comment c'est construit

Chaque page est un fichier Markdown dans `content/`, avec ses règles de déblocage dans son front matter : une zone, une créature rencontrée ou tuée, une quête, une réputation, une position sur la carte, un texte lu. Un paragraphe ou un déblocage peut n'appartenir qu'à un seul jeu. `scripts/build.ts` vérifie les identifiants, les règles, les liens entre les pages et les noms de lieux, puis écrit un fichier de contenu par jeu.

- Les déblocages fonctionnent dans toutes les langues du client : les noms de lieux des pages renvoient aux identifiants de zones des tables du client, par [wow-data](/projects/wow-data), et un livre se reconnaît à son titre dans chaque langue. L'endroit où une page a été trouvée est sauvegardé sous forme d'identifiants.
- La Bibliothèque copie un texte en entier depuis le propre lecteur du jeu, une page par image. Les lettres écrites par des joueurs ne sont jamais copiées.
- Les trouvailles, les textes de la Bibliothèque compris, vont dans un seul codex partagé par les personnages du compte ; un personnage en mode Extrême garde le sien.
- `scripts/when.ts` donne le premier moment où une page peut se débloquer et ce qui la suit dans le jeu : une vérification, pour qui écrit, qu'une page n'en dit pas plus que ce que le joueur a vu.
- L'histoire du monde s'arrête au jeu d'origine, les propres pages de Forever puisant dans les textes de Forever, et les textes d'époque l'emportent sur les récits ultérieurs.

Les fenêtres et les hauts faits viennent d'[addon-kit](/projects/addon-kit). Chaque page traduite est estampillée avec l'empreinte de l'anglais dont elle vient, si bien qu'une page anglaise modifiée signale ses traductions comme périmées.

## Comment c'est vérifié

- `bun run check` passe le lint sur le Lua, reconstruit les fichiers de contenu et de langue, et échoue si l'un des fichiers commités diffère.
- Un client de jeu simulé rejoue une session sur les deux jeux ; sur l'aspect papier, il vérifie que chaque texte se lit avec un contraste de 4,5 pour 1.
- La CI lance ces vérifications et prépare le zip de publication sans rien publier ; un tag de version les relance avant de publier sur GitHub, CurseForge et Wago.
- Une tâche quotidienne reconstruit les zones, la musique, les textes et les portraits à partir des versions épinglées par wow-data et ouvre une pull request quand l'un d'eux change, fusionnée une fois ses vérifications réussies. Une table régénérée doit garder chaque identifiant que peut contenir une trouvaille sauvegardée.

Son addon frère, [Yonder](/projects/yonder), partage ses outils et ses conventions.
