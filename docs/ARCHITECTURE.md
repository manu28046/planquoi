# Architecture

```
shared/            code commun au client et au serveur
  rules.ts         équilibrage (vitesses, dégâts, recharges, niveaux)
  modes.ts         modes de jeu et événements aléatoires
  props.ts         objets : forme, collision, points de vie
  physics.ts       collisions, sauts, rayons
  world.ts         génère le décor d'une manche à partir d'une graine
  protocol.ts      messages échangés
  maps/            cartes du Prop Hunt (et leurs meubles, voir builder.ts)
  race/            La Grande Culbute : engine.ts (obstacles), levels.ts (épreuves)
server/
  app.ts           HTTP, connexions, recherche de salon, limite de débit
  room.ts          un salon : rôles, chrono, vérifications, tirs, victoire
  race.ts          tournoi de la Culbute : épreuves, chutes, arrivées, qualifications
  jokes.ts         messages d'élimination et titres de fin de partie
client/src/
  game.ts          simulation locale, caméra, interpolation
  race.ts          la même chose pour la Culbute
  net.ts           connexion, reprise, horloge commune
  gfx/             rendu toon, personnages, particules, carte
  main.ts          écrans et affichage en jeu
  panels.ts        fenêtres (personnalisation, stats, réglages)
  audio.ts         sons synthétisés
  profile.ts       profil enregistré dans le navigateur
tests/             carte, physique, parties complètes à plusieurs clients
```

## Multijoueur

1. **Déplacement** : le client bouge tout de suite, puis envoie sa position environ 20 fois par seconde. Le serveur vérifie vitesse, hauteur et collisions. En cas d'anomalie il renvoie la dernière position valide, avec un numéro de correction que le client doit confirmer.
2. **Diffusion** : toutes les 50 ms, chacun reçoit les positions. Les autres joueurs sont affichés avec 110 ms de retard pour un mouvement fluide.
3. **Tir** : le client envoie une direction et l'instant qu'il voyait. Le serveur replace les Bidules à cet instant (450 ms au maximum) et décide seul de l'impact.
4. **Décor** : seule une graine est transmise, et chaque machine reconstruit le même décor.
5. **Secret** : quand les Fouineurs ont les yeux bandés, le serveur ne leur envoie ni position, ni forme, ni bruit de Bidule.
6. **Déconnexion** : la place est gardée 45 s. Le jeton est propre à l'onglet et survit à un rechargement. Si l'hôte part, le plus ancien joueur le remplace.

7. **Culbute** : les obstacles sont des fonctions du temps. Toutes les machines partagent l'horloge du serveur et voient donc la même barre au même endroit. Chaque joueur calcule ses propres chocs ; le serveur vérifie la vitesse, les murs, les portes, l'ordre des points de passage et l'arrivée.

## Limites connues

- En phase de chasse, le navigateur d'un Fouineur connaît la position des Bidules, puisqu'il doit les dessiner. Un tricheur motivé pourrait la lire.
- Le profil (XP, stats) est dans le navigateur : il est modifiable et ne suit pas d'un appareil à l'autre. Il ne débloque que du décoratif.
- Les salons sont en mémoire : un redémarrage du serveur les ferme. Un seul serveur à la fois.
