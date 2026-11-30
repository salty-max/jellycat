# Gero

Gero est une machine virtuelle 16 bits et la chaîne d'outils qui la cible, en Zig sans aucune dépendance à l'exécution : un seul binaire `gero` assemble, compile, exécute, désassemble, formate, teste et mesure les performances des programmes, et sert de serveur de langage. Un programme est livré dans un seul fichier de bytecode `.gx`, identique octet pour octet où qu'il soit construit, dans un format figé : un fichier construit pour une autre version majeure du format est refusé, jamais exécuté. Gero Lab, le bac à sable accessible par le lien du projet, fait tourner la même chaîne d'outils dans le navigateur.

## Comment c'est construit

La machine s'inscrit dans la lignée du 6502, du Z80 et du 8086 : 15 registres de 16 bits, des instructions de longueur variable, 64 Ko d'espace d'adressage avec une fenêtre de 16 Ko qui bascule entre des banques, et pas de virgule flottante.

Le langage se lit comme du Lua mais se compile à l'avance vers le bytecode de l'assembleur, avec les types vérifiés d'abord : `Vec(T)`, des tuples, des enums avec données associées, des optionnels `T?`, et un `match` qui ne compile pas s'il oublie une variante. Les spécifications de `docs/` (l'ISA, les deux langages, les diagnostics, la CLI, le versionnage) font foi et changent dans la même pull request que le code.

Gero Lab ne contient aucune logique de VM qui lui soit propre : chaque assemblage, compilation, formatage et pas passe par `gero.wasm`, une cible de build du dépôt Gero. La page l'atteint par un worker avec un protocole versionné et exécute un programme par tranches d'un budget fixe d'instructions, pour qu'une boucle serrée ne puisse pas figer la page. Un programme se partage sous la forme d'un lien dont le fragment porte la source compressée, jamais un `.gx`, si bien que le programme lui-même n'atteint jamais un serveur. Chaque déploiement récupère le module depuis une version épinglée de Gero.

## Comment c'est vérifié

- `zig build verify` doit passer avant un push : les tests unitaires, la vérification du formatage, le linter du projet (des ensembles d'erreurs explicites, une raison au-dessus de chaque `@as`, `@ptrCast`, `@alignCast` et `@bitCast`, un commentaire de documentation sur chaque déclaration publique, un fichier de test pour les fichiers sous `src/`), les contrôles des exemples, et un corpus de référence qui fait échouer toute modification du bytecode des exemples qui n'a pas été approuvée à nouveau.
- Chaque bloc d'assembleur et de Gero dans les spécifications des deux langages et dans les deux manuels est assemblé ou analysé, sauf s'il est marqué comme fragment, et chaque code de diagnostic est vérifié par rapport à sa documentation et au code qui l'émet.
- La CI lance les tests sous Linux (les quatre modes de compilation sur `main`), macOS et Windows et sous wasmtime, et sur chaque système construit et exécute chaque exemple, compare sa sortie, fait faire l'aller-retour par le désassembleur à ceux en assembleur et exécute à nouveau chacun par le module wasm.
- `zig build ci`, le contrôle local avant une publication, ajoute un contrôle de benchmark qui tient des nombres de cycles exacts face à des références commitées, et une fonctionnalité ou un correctif demande un changeset.
- Les tests de Gero Lab pilotent le vrai `gero.wasm`, jamais un mock, construit à partir des sources de Gero dans sa CI.
