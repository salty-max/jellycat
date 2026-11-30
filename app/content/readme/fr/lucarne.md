# Lucarne

Lucarne est une application web installable qui liste les matchs de football avec la chaîne de télévision française qui diffuse chacun, quand l'une d'elles en détient les droits, dans des compétitions dont la Ligue 1, la Ligue 2 et la Ligue 3, les coupes françaises, la Premier League, la Liga, la Bundesliga, les compétitions de clubs de l'UEFA, la Ligue des nations et la Coupe du monde. Elle y ajoute les scores en direct, des pages de match et des alertes push pour les matchs qu'un lecteur surveille ou que jouent les équipes qu'il suit. Son interface fait revivre le télétexte des chaînes de télévision : des numéros de page à trois chiffres, quatre touches FastText de couleur, les sept couleurs du télétexte et une police télétexte hébergée par le site. Elle est en français et en anglais, à l'heure de Paris.

## Comment c'est construit

C'est un Turborepo de workspaces Bun : `apps/api` (Hono, Drizzle, Postgres), `apps/web` (React 19, Vite, Tailwind 4, TanStack Router et Query, vite-plugin-pwa) et `packages/shared`, les types d'échange que les deux côtés importent pour que le contrat ne puisse pas diverger. Un seul processus Bun sert l'API JSON, l'application construite et le planificateur depuis une seule origine, sans hébergement front-end séparé et sans CORS.

- Les diffuseurs sont surtout une table de données : en France, les droits se vendent presque entièrement par compétition, donc la chaîne d'un match se déduit de règles bornées par des dates de début et de fin. Les droits partagés de la Ligue 1 renvoient aux deux chaînes par des règles partielles, et une table d'exceptions par match l'emporte quand elle est remplie. Aucune chaîne n'est codée en dur.
- Les matchs et les scores viennent d'API-Football, dans un seul budget quotidien de requêtes. Une seule requête `live=all` par minute met à jour tous les scores en direct. Pendant le jeu, les événements et les statistiques ne sont rafraîchis que pour les matchs que quelqu'un surveille ; les compositions, les pronostics et les détails d'après-match sont récupérés pour chaque match dans le même budget, et une réserve garde le relevé des scores en marche les jours les plus chargés. Les navigateurs ne lisent que la base de données de l'application, donc les visiteurs ne coûtent rien au quota.
- Toutes les minutes, une tâche quotidienne ou hebdomadaire qui a manqué son créneau pendant que l'hôte était en veille ou arrêté est lancée en retard.
- Le Web Push est écrit sur Web Crypto et `fetch`, sans bibliothèque. Chaque notification est rédigée sur le serveur dans la langue enregistrée par son appareil, avec le match pour titre, pour que les alertes de matchs simultanés restent distinctes.

## Comment c'est vérifié

- La CI, à chaque push sur `main` et à chaque pull request, lance la vérification des types, le lint, les tests et le build, les quatre même quand l'un des premiers échoue, plus shellcheck sur les scripts shell.
- Le lanceur de tests de Bun couvre la logique extraite (la résolution des diffuseurs, le budget et le déclenchement des requêtes, le statut des matchs, l'envoi des notifications push) et l'authentification et les solutions de repli des routes via `app.request()` de Hono ; les composants sont rendus sous happy-dom avec React Testing Library.
- `db:sim` fait tourner les vraies tâches de relevé contre un API-Football simulé sur tout un match, du coup d'envoi à la fin du match et aux notes, en vérifiant la base de données et les notifications push à chaque étape.
- Un hook pre-commit lance ESLint sur les fichiers indexés, et commitlint oblige les messages à suivre les Conventional Commits.
