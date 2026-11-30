# Farseer

Farseer est une application web installable qui rassemble les messages bleus de World of Warcraft (les messages des développeurs et des community managers de Blizzard, et ses actualités officielles) des forums anglophones US et EU dans un seul flux. Les lecteurs le filtrent par jeu (Retail, Classic ou Forever), sujet, région et auteur, lisent un message à côté du message de joueur auquel il répond, gardent des messages pour les lire hors ligne, et reçoivent des notifications push qui correspondent à leurs propres filtres. L'application est en anglais et en français.

## Comment c'est construit

C'est un Turborepo de workspaces Bun : `apps/api` (Hono, Drizzle, Postgres), `apps/web` (React 19, Vite, Tailwind 4, TanStack Router et Query, vite-plugin-pwa) et `packages/shared`, le contrat d'échange que les deux côtés importent. Il a été construit à partir du modèle de [Lucarne](/projects/lucarne) et en partage le monorepo, les technologies et le code des notifications push.

Toutes les minutes, un tick interroge les traqueurs publics de messages bleus des forums US et EU et envoie en push ce qui est nouveau ; toutes les 15 minutes, il revérifie aussi les dix derniers sujets de correctifs, de notes de patch, de PTR et de maintenance de la semaine passée, pour y trouver des modifications. Une base de données neuve est à la place remplie avec l'historique, sans aucun push. En production, le tick est un appel Vercel Cron à une seule fonction, et une ligne de bail dans Postgres empêche deux ticks de tourner en même temps, pour que deux instances n'envoient jamais le même message.

- Publications croisées : deux messages comptent pour un quand ils ont le même auteur (le suffixe numérique du nom EU retiré), tombent à moins de 48 heures d'écart, et ont des titres et des textes presque identiques comparés comme des sacs de mots.
- Bavardages : les réponses des community managers et des autres membres du staff sont écartées du flux quand elles se trouvent dans le sujet d'un joueur ou répondent au message d'un joueur ; leurs mises à jour des sujets de Blizzard (entrées de correctifs, notes de PTR) restent. Les messages qui ouvrent un sujet, ceux des développeurs et les actualités officielles ne sont jamais écartés.
- Le Web Push est écrit sans bibliothèque : VAPID et le chiffrement des contenus en aes128gcm sur Web Crypto et `fetch`. Chaque notification est rédigée sur le serveur dans la langue enregistrée par son appareil, et les abonnements ne sont acceptés que pour des services push de navigateurs connus.
- Le HTML des forums est nettoyé avec DOMPurify avant d'être affiché. Les filtres du flux vivent dans l'URL, les marques de lecture et les messages gardés sur l'appareil, et le service worker répond aux requêtes vers l'API en passant d'abord par le réseau, si bien que les messages ouverts restent lisibles hors ligne.

## Comment c'est vérifié

- La règle du projet veut que la vérification des types, le lint, les tests et le build de l'application web passent avant qu'une modification soit terminée ; il n'y a pas de CI. Un hook pre-commit lance ESLint sur les fichiers indexés, et commitlint oblige les messages à suivre les Conventional Commits.
- Le lanceur de tests de Bun couvre la classification, la détection des publications croisées, la règle des bavardages, les filtres et le chiffrement des notifications push, et les routes de l'API via `app.request()` de Hono ; le composant qui affiche les messages, `RichText`, est rendu sous happy-dom avec React Testing Library.
- `db:sim` fait passer le vrai chemin des notifications (filtres, texte, chiffrement, envoi) par un faux service push avec trois abonnements, vérifie lesquels se déclenchent, puis le relance pour prouver qu'un message n'est envoyé qu'une seule fois.
