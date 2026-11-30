# harness

harness est un ensemble d'outils pour faire tourner des sessions Claude Code sur un projet logiciel : un tableau des tâches, un lanceur discret pour les vérifications, une revue avant chaque commit, et des hooks git qui obligent les sessions à s'y tenir. Il vient de l'outillage des addons World of Warcraft, rendu général pour que n'importe quel projet puisse l'adopter en une commande ; Hundo et ce site tournent tous deux sous harness. Les outils sont en TypeScript exécuté par Bun et les hooks git en shell, sans aucune dépendance.

## Comment c'est construit

- Le tableau : une fiche Markdown par tâche, écrite par `board.ts` pour qu'aucune session ne la modifie à la main, qui nomme sa session et les dépôts qu'elle écrit. Par défaut, le tableau est un verrou : le commit d'une session est refusé à moins que sa fiche en cours ne nomme le dépôt et qu'aucune autre fiche ne le tienne. Un projet dont chaque session travaille dans un worktree git à elle peut désactiver le verrou, et le tableau est alors une liste.
- Le lanceur discret : `q.ts` garde la sortie d'une vérification dans un fichier journal et affiche une seule ligne de verdict. Une vérification réussie estampille l'arbre git sur lequel elle a tourné. Une file d'attente optionnelle lance une seule vérification à la fois sur la machine, pour que des sessions parallèles n'affament pas les tests les unes des autres.
- La revue : `packet.ts` rassemble ce dont une revue a besoin dans un seul fichier, un agent relecteur en lecture seule le lit, et `review.ts` enregistre le verdict pour l'arbre que le commit contiendra. Un fichier modifié ensuite laisse le commit sans verdict.
- Les hooks : `commit-msg` refuse un co-auteur IA ou une ligne « generated with ». `pre-push` refuse un arbre sans vérification réussie, une modification qu'aucune revue ne couvre (la documentation en est dispensée), et un trailer IA qu'un rebase a fait échapper à `commit-msg`.
- Les sessions, une règle plutôt qu'un hook : chaque nouvelle tâche s'ouvre dans une session à elle (`session.ts`, le skill `child`), qui peut envoyer ses questions, dont celle d'un push, à la session qui l'a ouverte.

`bun init.ts <project>` installe harness dans un projet : `harness.toml`, une copie des outils dans `harness/`, les hooks, des demandes d'autorisation pour les écritures sur GitHub et Vercel dans les réglages de Claude Code, les agents reviewer et architect, et une section de règles dans `CLAUDE.md`. Il ne commite rien. Les outils sont copiés plutôt que référencés, si bien que la CI, un worktree ou une autre machine n'a besoin que du dépôt. Chaque copie porte une estampille qui nomme le commit de harness dont elle vient, et `harness-sync.ts --check` échoue sur une modification à la main. Aucun outil ne code en dur les dossiers d'un projet ni les noms de ses dépôts : ils viennent de `harness.toml`.

## Comment c'est vérifié

`bun test` couvre les outils, les hooks, l'installation et la file d'attente ; les tests restent dans ce dépôt et ne sont jamais copiés dans un projet. La CI les lance à chaque pull request et à chaque push sur `main`. `docs/trial.md` consigne un essai sur un dépôt jetable dans lequel chaque refus s'est déclenché à son tour (pas de fiche, un trailer IA, pas de revue, pas de vérification réussie) jusqu'à ce qu'un correctif, une vérification et une revue laissent passer le push.
