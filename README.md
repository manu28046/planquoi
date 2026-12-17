# PLANQUOI ?!

Party game cartoon multijoueur, jouable dans le navigateur, de 2 à 12 joueurs. Deux jeux dans le même salon :

- **Prop Hunt** : 7 cartes, 8 modes, tous les objets et meubles sont des déguisements possibles.
- **La Grande Culbute** : 9 courses d'obstacles et 3 épreuves de survie. Le tournoi enchaîne 3, 5 ou 9 courses aux points, sans élimination.

## Lancer sur ton ordinateur

Il faut [Node.js](https://nodejs.org) 20 ou plus récent.

```bash
npm install
npm run dev
```

Ouvre http://localhost:5173. Pour tester à plusieurs, ouvre d'autres **fenêtres** sur la même adresse : chaque onglet est un joueur. Sur le même Wi-Fi, tes amis peuvent utiliser l'adresse « Network » affichée dans le terminal.

| Commande | Effet |
|---|---|
| `npm run dev` | jeu + serveur, rechargés à chaque modification |
| `npm test` | tests avec un vrai serveur et de vrais clients connectés |
| `npm run typecheck` | vérification TypeScript |
| `npm run build` puis `npm start` | version de production sur http://localhost:3000 |

## Mettre en ligne gratuitement

GitHub Pages affiche le jeu, Render fait tourner le serveur. Fais les étapes dans cet ordre.

### 1. Envoyer le code sur GitHub

Crée un dépôt vide **public** sur GitHub (GitHub Pages est gratuit pour les dépôts publics), puis dans ce dossier :

```bash
git init -b main
git add .
git commit -m "Première version de PLANQUOI"
git remote add origin https://github.com/TON-PSEUDO/planquoi.git
git push -u origin main
```

La première publication automatique échoue : c'est normal, l'adresse du serveur n'est pas encore connue.

### 2. Le serveur, sur Render

1. Crée un compte sur https://render.com avec ton compte GitHub.
2. **New > Blueprint**, choisis ton dépôt, valide. Render lit `render.yaml` tout seul.
3. Copie l'adresse obtenue, du type `https://planquoi-xxxx.onrender.com`.

À ce stade le jeu marche déjà à cette adresse. L'étape 3 ajoute ton adresse GitHub, qui s'affiche tout de suite même quand le serveur dort.

### 3. Le jeu, sur GitHub Pages

Dans ton dépôt GitHub :

1. **Settings > Pages > Source** : choisis **GitHub Actions**.
2. **Settings > Secrets and variables > Actions > Variables > New repository variable** : nom `SERVER_URL`, valeur = l'adresse Render.
3. **Actions > Tests et mise en ligne > Run workflow**.

Le jeu est sur `https://TON-PSEUDO.github.io/planquoi/`. Ensuite, chaque `git push` met à jour le jeu et le serveur. Une mise à jour du serveur coupe les parties en cours.

### À savoir

- Le plan gratuit de Render s'endort après 15 minutes sans activité ; le réveil prend environ une minute. Le jeu prévient pendant ce temps. Ouvre-le un peu avant tes amis.
- Facultatif : sur Render, la variable `ALLOWED_ORIGINS=https://ton-pseudo.github.io,https://planquoi-xxxx.onrender.com` limite l'accès au serveur à tes propres pages.

## Ajouter du contenu

- **Objet** : une ligne dans `shared/props.ts`, puis son identifiant dans les zones d'une carte.
- **Carte** : un fichier comme `shared/maps/maison.ts`, à inscrire dans `shared/maps/index.ts`. `npm test` vérifie que tout est accessible et que rien ne se chevauche.
- **Épreuve de la Culbute** : une entrée dans `shared/race/levels.ts`. `npm test` la fait courir par un robot pour vérifier qu'elle est faisable.
- **Mode ou événement** : une entrée dans `shared/modes.ts`.
- **Équilibrage** : tout est dans `shared/rules.ts`.

Le fonctionnement interne est décrit dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
