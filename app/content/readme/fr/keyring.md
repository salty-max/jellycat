# Keyring

Keyring est un addon World of Warcraft qui dégage la minicarte : les boutons des autres addons passent dans un tiroir qui s'ouvre depuis un bouton en forme de clé sur le pourtour de la minicarte, et les réglages permettent au joueur de laisser n'importe quel bouton là où il était. Un seul téléchargement couvre Classic Era, Hardcore, Season of Discovery et World of Warcraft: Forever, en anglais et en français. Il n'embarque rien du Lua partagé d'addon-kit : il utilise les propres cadres et l'apparence du jeu.

## Comment c'est construit

`Gather.lua` trouve les boutons par la liste de LibDBIcon et par leur nom parmi les enfants de la minicarte : à la connexion, peu après, et chaque fois qu'un addon se charge ou que le tiroir s'ouvre. Il ne prend jamais les propres boutons du jeu (ils ont des noms globaux sécurisés), un cadre protégé (le jeu les restreint en combat), un repère de carte, ni rien de plus grand que 64 pixels.

- Tant qu'un bouton est retenu, les `SetPoint`, `ClearAllPoints`, `SetParent` et `SetAllPoints` de son addon ne font rien, si bien que ni l'addon ni un rafraîchissement de LibDBIcon ne peuvent l'en ressortir ; sa strate et son niveau restent au-dessus du tiroir de la même façon. Un bouton que le joueur laisse dehors revient comme il était, ses propres méthodes restaurées, et sa strate et son niveau aussi partout où le jeu laisse un addon les lire.
- Le tiroir se ferme sur la clé, Échap ou un clic ailleurs, mais pas sur un menu ou une infobulle qu'un de ses boutons a ouverts. `Bindings.xml` propose un raccourci clavier qui l'ouvre et le ferme, pour une manette sans curseur sur la minicarte ; rien n'est attribué tant que le joueur n'a pas choisi de touche.

Keyring ne partage que des outils avec [addon-kit](/projects/addon-kit) : le chercheur de dossier, les bibliothèques de langues et d'empaquetage des scripts, les globales du jeu pour selene et la configuration de StyLua sont des copies estampillées, `kit:check` fait échouer celle qui dérive, et la publication et la vérification des raccourcis lancent les propres scripts du kit.

## Comment c'est vérifié

- `bun run check` lance la vérification des raccourcis clavier et `kit:check`, puis `check:ci` : les fichiers de langue, StyLua et selene, la simulation sur Classic Era et sur Forever, et les TOC.
- La simulation tourne dans un faux jeu propre à Keyring, avec les boutons du jeu sous des noms sécurisés et LibDBIcon qui crée ses boutons comme le fait la bibliothèque. Elle joue une connexion parmi des boutons d'addons, des repères de carte et un cadre protégé, le tiroir, la liste des réglages, un rechargement et un client français.
- La CI lance `check:ci` à chaque push sur `main` et à chaque pull request, puis construit le paquet de publication avec le packager de BigWigs et le compare au dossier de l'addon.
- Un tag de version lance les mêmes vérifications et contrôle les jetons des plateformes avant qu'un seul zip parte sur GitHub, CurseForge et Wago ; les plateformes peuvent être retenues pour un test en jeu.
