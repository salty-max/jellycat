# Ravenpost

Ravenpost est une petite application de bureau pour macOS et Windows qui envoie ce que certains des addons World of Warcraft de ce site enregistrent. Le jeu n'écrit le fichier d'un addon qu'à la déconnexion ou au `/reload` ; quelques secondes plus tard, Ravenpost envoie le journal de chaque personnage à [Hearthtale](/projects/hearthtale), le fichier de l'addon de WoWLocker à [WoWLocker](/projects/wow-locker) et, pour les joueurs qui choisissent de partager dans Hearthtale, Lorekeeper's Codex, Yonder ou Second Wind, ce que le jeu leur a montré du monde à la base de données commune des addons. Elle tourne depuis la barre des menus ou la zone de notification.

## Comment c'est construit

Le cœur est en Go ; la fenêtre est en React 19 dans la propre webview du système, grâce à Wails, si bien qu'aucun navigateur n'est embarqué.

- Synchronisation : Ravenpost vérifie les dates des fichiers de sauvegarde toutes les 3 secondes et n'envoie que quand l'empreinte d'un fichier, ou la sélection du joueur, a changé. Le site de Hearthtale ne reçoit que les champs qu'il lit. Les fichiers de sauvegarde sont analysés comme des données, jamais exécutés.
- Connexion : un écouteur local, Battle.net dans le navigateur, puis un code de deux minutes lié à un secret que l'application garde (à la manière de PKCE), échangé en HTTPS contre un jeton, si bien que l'historique du navigateur ne contient aucun jeton. La même adresse porte un passeport signé avec Ed25519, valable dix minutes et pour un seul usage, que Hearthtale vérifie avec la clé publique inscrite dans son propre code pour y donner à Ravenpost son jeton d'envoi.
- Partage : le collecteur des addons, auquel on choisit de participer, fait partie d'[addon-kit](/projects/addon-kit) et garde les textes des quêtes, les créatures, les répliques des PNJ et le butin dans un fichier commun à tout le compte, dans chacun de ces quatre addons. Ravenpost n'envoie que les entrées nouvelles ou modifiées depuis le dernier envoi, et jamais le nom, la classe, la race ni les discussions du joueur. Elles attendent dans la boîte de réception de Ravenpost, un serveur Hono qui garde les envois sous forme de fichiers dans un stockage privé, sans base de données, jusqu'à ce que la tâche quotidienne de [wow-data](/projects/wow-data) les fusionne.
- Les builds Windows ne sont pas signés, donc l'application ne lance jamais PowerShell, `cmd` ni aucun autre hôte de scripts ; les liens s'ouvrent par un appel Win32 direct. Un build de publication est reproductible : le même commit donne le même fichier.
- Un signal quotidien ne porte qu'un identifiant d'installation aléatoire (la boîte de réception en garde l'empreinte), la version, le système, les sites liés et le nombre d'addons qui partagent. L'application ne se met jamais à jour d'elle-même, et sa fenêtre est en anglais et en français.

## Comment c'est vérifié

La CI lance ces vérifications sur un runner macOS à chaque push sur `main` et à chaque pull request. `scripts/check.sh` les lance toutes sauf `govulncheck`, et un hook pre-push refuse un arbre sans exécution réussie de ce script :

- La vérification des types et le build de la fenêtre, et les bindings TypeScript générés, qui doivent correspondre au service Go.
- `gofmt`, `go vet` pour macOS et pour Windows, et `go test`, dont les tests ne touchent jamais la configuration de la machine ni ce qu'elle lance à l'ouverture de session. L'analyseur est testé sur un fichier de sauvegarde écrit par la simulation de l'addon de WoWLocker.
- La vérification des types et les tests de la boîte de réception, et la vérification Astro, le build et la vérification de la politique de sécurité du contenu de la page de téléchargement.
- `govulncheck` pour les deux cibles, qui échoue sur tout avis de sécurité Go atteignable.
