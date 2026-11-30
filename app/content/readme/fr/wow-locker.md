# WoWLocker

WoWLocker est une application web installable pour suivre des personnages de World of Warcraft Classic depuis un téléphone, avec un addon qui enregistre ce que le profil public ne peut pas montrer. Le site couvre Classic Era, Hardcore, Season of Discovery, TBC Anniversary et MoP Classic, et l'addon les trois premiers. L'addon ajoute une chronologie détaillée, des résumés de session, les sacs, la banque et le courrier, des cartes de zone des morts et des frôlements de mort, et des rappels hors ligne.

## Comment c'est construit

Le site partage le monorepo, les technologies et le code des notifications push de [Farseer](/projects/farseer) : une API Hono et Drizzle sur Postgres, une application web React 19 et des types d'échange partagés. Un tick du planificateur actualise depuis Battle.net les personnages ouverts dans les 30 derniers jours et, une fois par jour, ceux qui sont tombés, et une fonction de diff pure transforme chaque nouvel instantané en événements de la chronologie.

- L'addon, en Lua 5.1, enregistre des événements dans son fichier de sauvegarde, que le jeu écrit à la déconnexion ou au `/reload` ; [Ravenpost](/projects/ravenpost) porte ce fichier jusqu'au site. L'API reconnaît les personnages par les identifiants Battle.net contenus dans leur GUID, jamais par leur nom, n'accepte d'envois que pour les personnages dont une connexion Battle.net a prouvé qu'ils appartiennent au compte, et vérifie et borne chaque champ comme une donnée non fiable.
- L'API de Battle.net n'a aucune donnée de talents pour Classic, donc les arbres de talents de Classic Era et de TBC Anniversary, comme les textures de l'interface et les cartes des zones entièrement explorées, sont construits à partir des propres fichiers du jeu.
- Une connexion Battle.net crée le compte ; le jeton d'accès n'est jamais conservé, et le cookie de session n'est stocké que sous forme d'empreinte SHA-256. Chaque réponse propre à un visiteur passe par un seul module de confidentialité : les sacs, la banque, le courrier, l'or et la position d'un personnage possédé restent à son propriétaire, sauf s'ils sont partagés. La sécurité au niveau des lignes est activée sur chaque table, sans aucune politique, si bien que l'API REST publique de Supabase n'en sert aucune, et des limites de débit protègent tout ce qui coûte un appel à Battle.net ou une ligne stockée.
- La production n'a aucun processus de longue durée : l'application web sur le CDN de Vercel, l'API dans une seule fonction, le tick lancé par Vercel Cron sous un bail de base de données, et l'état éphémère dans Postgres avec des dates d'expiration.

## Comment c'est vérifié

- La CI, à chaque push sur `main` et à chaque pull request, lance la vérification des types, le lint, les tests et le build, avec des tests d'intégration du cycle de vie des envois et des actualisations sur un Postgres fraîchement migré.
- La simulation de l'addon rejoue une session de jeu sous LuaJIT et vérifie chaque enregistrement. La CI construit aussi le zip de publication avec le packager de BigWigs, sans rien publier, et vérifie qu'il contient exactement le dossier de l'addon.
- `scripts/release.sh` augmente chaque numéro de version, lance les vérifications, commite, tague et pousse. Le workflow de publication publie le zip sur GitHub et, seulement quand la version de l'addon a changé, sur CurseForge et Wago ; `--hold` laisse ces plateformes à une exécution ultérieure lancée à la main.
- Un hook pre-push refuse un arbre sans vérification réussie, et une tâche planifiée vérifie que `/api/status` répond, ce qui demande une exécution récente du planificateur.
