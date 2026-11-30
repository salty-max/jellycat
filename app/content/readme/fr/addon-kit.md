# addon-kit

addon-kit est le kit Lua partagé des addons World of Warcraft de ce site, et les scripts qui tournent sur les dépôts des addons. Neuf des addons embarquent le kit : [Hearthtale](/projects/hearthtale), [Lorekeeper's Codex](/projects/lorekeepers-codex), [Yonder](/projects/yonder), [Second Wind](/projects/second-wind), [Palaver](/projects/palaver), [Mealbook](/projects/mealbook), [Goodwill](/projects/goodwill), [Yours Truly](/projects/yours-truly) et [Primer](/projects/primer). Il donne à leurs livres une même apparence, avec un thème chacun, et les pièces dont chaque addon a besoin : les événements, les éléments d'une fenêtre, les bannières d'un haut fait accompli, les réglages de chaque personnage et une page d'accueil.

## Comment c'est construit

Chaque addon commite une copie de `Kit.lua`, chargée dans son propre espace de noms, si bien que deux addons sur des versions différentes du kit n'entrent jamais en conflit et que les joueurs n'installent rien de plus. `kit:sync` écrit la copie sous une ligne d'estampille qui nomme le commit du kit dont elle vient, avec les images du kit, ses traductions et les bibliothèques partagées des scripts. `kit:check` fait échouer une copie qui diffère du kit à son estampille, et la synchronisation refuse du code du kit qui n'est pas commité et poussé. [Keyring](/projects/keyring) ne prend que les scripts.

Les textes du kit sont traduits une seule fois et copiés dans chaque addon, et le code de localisation partagé refuse une traduction qui perd un code de couleur, un saut de ligne ou une image.

Le kit contient aussi la batterie de tests des addons : un mock du client, une couche stricte qui refuse ce que la documentation de l'API de Blizzard (à une version épinglée) dit que le client refuse, et un pilote qui fait répondre les appels du jeu, un à la fois, avec les valeurs secrètes de World of Warcraft: Forever.

Les scripts :

- `package-lib.ts` construit un seul zip de test que chaque jeu charge, chacun depuis son propre TOC, et vérifie les TOC : chaque fichier qu'ils chargent présent et suivi par git, chaque fichier Lua chargé.
- `release.sh` exige une version explicite et une branche `main` propre et à jour avec origin, vérifie qu'aucun identifiant sauvegardé n'a été perdu depuis la dernière publication, lance toute la vérification, puis pousse `main` et le tag ensemble ou pas du tout, pour que GitHub Actions publie.
- `ids.ts` empêche une régénération des données de supprimer un identifiant que contient le fichier de sauvegarde d'un joueur.
- `preflight.ts` vérifie, avant une publication, tout ce qu'un script peut vérifier (chaque TOC par rapport aux builds épinglés de [wow-data](/projects/wow-data), la fiche de l'addon sur les plateformes, la couverture des traductions, la CI) et ne modifie rien.
- `store.ts` met la fiche et le résumé de chaque addon sur CurseForge et Wago, et sa description sur GitHub, avec d'abord un essai à blanc.

## Comment c'est vérifié

`bun run check` lance StyLua, selene avec les règles de lint des addons, les tests Lua du kit dans LuaJIT et les tests Bun ; un push exige une vérification réussie estampillée sur l'arbre. Les tests Lua pilotent les pièces du kit face à des doublures du jeu (la liste déroulante, les bannières, les événements, le raccourci clavier) et vérifient, pour plusieurs thèmes, que le texte sur l'aspect papier garde un contraste d'au moins 4,5 pour 1 ; la simulation de chaque addon teste le reste. `release.test.ts` joue chaque cas de publication dans des dépôts jetables.

La copie des outils de [harness](/projects/harness) pour les addons vit ici aussi, estampillée depuis le dépôt de harness : une modification à la main fait échouer la vérification.
