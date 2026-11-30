# Hundo

Hundo est un ensemble de guides de complétion pour des jeux solo, une application web installable par jeu. Il y en a six : Link's Awakening, Red Dead Redemption, Echoes of Wisdom, Dark Souls Remastered, Hollow Knight et Hollow Knight: Silksong, chacun sur un sous-domaine de hundo.quest. Un guide suit le jeu chapitre par chapitre, avec une case à cocher pour chaque chose à obtenir ou à faire, et masque par défaut les chapitres suivants jusqu'à ce que le lecteur les dévoile. La progression est gardée dans le navigateur, et les guides fonctionnent hors ligne.

## Comment c'est construit

Les guides, le socle commun, les stories des composants et l'API de synchronisation forment un seul workspace pnpm. `packages/core` est l'application : les pages React 19, les composants, les stores et les styles, et la fonction qui construit toute la configuration Vite et Vitest d'un guide à partir de son identité visuelle. Le dossier d'un guide contient les données de ses chapitres et sa configuration en TypeScript simple, ses propres tests, les panneaux qui lui sont propres s'il en a, et son apparence : une palette, deux polices, un préréglage d'angles, une icône et des bannières.

- Le socle ne lit un guide qu'à travers des modules virtuels (`virtual:guide/config` et deux autres) que le build fait pointer vers le dossier du guide. Un guide ne lit le socle qu'à travers des exports de sous-chemins nommés.
- Les sauvegardes ont un seul format versionné, validé à chaque chargement et à chaque import. Les tests de chaque guide figent ses clés de stockage, car une clé modifiée ferait repartir chaque lecteur de zéro.
- Un élément manquable doit citer deux sources sur des hôtes différents, ce que les tests vérifient ; tout ce qui est moins sûr va dans le `facts-to-verify.md` du guide.

`services/sync`, déployé à part sur api.hundo.quest, permet aux appareils d'un lecteur de partager leur progression grâce à un code à six chiffres, sans compte. La progression est aplatie en clés horodatées par une horloge hybride, et l'horodatage le plus récent l'emporte. Dans Redis, les valeurs d'une clé sont des membres d'un ensemble trié qui ne sont jamais réécrits, si bien que deux appareils qui envoient en même temps ne peuvent pas s'écraser l'un l'autre. Le code de fusion tient dans un seul fichier, identique octet pour octet dans les guides et sur le serveur, et un test garde les deux copies égales.

Les comptages de visites ne portent ni cookie ni identifiant : un guide envoie quelques nombres, et le serveur les ajoute aux totaux du jour et ne garde rien d'autre. Ils sont conçus pour entrer dans l'exemption de consentement que la CNIL, le régulateur français, accorde à la mesure d'audience.

## Comment c'est vérifié

- `pnpm check` lance le lint, la vérification des types, les tests et le build des paquets qu'une modification touche. La CI les lance sur tous les paquets, et `main` n'accepte de modifications que par une pull request dont la vérification de CI a réussi.
- Les suites de tests communes du socle tournent sur chaque guide, et chaque guide vérifie les types du socle avec sa propre configuration.
- Chaque story de composant est rendue dans Chrome sous la palette de chaque guide, en clair et en sombre, et axe la vérifie ; une violation fait échouer l'exécution.
- Lighthouse CI audite le build de production de chaque guide à chaque pull request, avec l'accessibilité, les bonnes pratiques et le SEO tenus à 100.
- Un test de synchronisation fait tourner deux navigateurs simulés contre le vrai gestionnaire de l'API, sur un stockage en mémoire.

Le travail sur ce dépôt se fait sous [harness](/projects/harness).
