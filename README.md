# Astra — VolleyM

Duel de volley en 7 points sur la côte japonaise. Sora joue à gauche contre Ren. Le vainqueur de chaque échange sert. La partie se joue sur un axe, avec un terrain en perspective, des sprites animés et des effets de profondeur en Canvas 2D.

## Lancer le jeu

Ouvrir `index.html` dans un navigateur moderne ou démarrer un serveur dans ce dossier avec `python3 -m http.server 3000`, puis ouvrir [localhost](http://localhost:3000). Aucune compilation nécessaire. Sur téléphone, privilégier le mode paysage.

| Touche | Action |
| --- | --- |
| ← → | Se déplacer et orienter la frappe vers une zone courte ou longue |
| A | Servir, puis maintenir pour réceptionner à proximité du ballon |
| Espace | Sauter |
| Z | Déclencher un smash, avec saut automatique depuis le sol |
| E | Après la frappe de Sora, dévier la trajectoire avec le vent |
| Échap | Pause, aide et reprise |

Les boutons en bas du terrain permettent aussi de jouer au toucher. Les jauges se remplissent en sept secondes de jeu. Quand sa jauge est pleine, Ren peut accélérer son smash avec le feu.

## Lire la trajectoire

- **Manchette** — Le repère au sol indique où placer les pieds de Sora. Il passe au turquoise quand tu es proche. Maintiens A ou appuie juste avant la réception. Le jeu garde ton appui en mémoire pendant 320 ms.
- **Smash** — Avance vers la balle et appuie sur Z quand elle commence à redescendre. Sora ajuste ses derniers pas et son impulsion dans la limite de sa vitesse. Tu peux aussi presser Espace et Z ensemble, dans les deux ordres. Pour choisir toi-même le moment du saut, utilise Espace puis Z en l’air.
- **Contact** — Le ballon doit toucher les avant-bras ou la paume. Un ballon passé derrière le joueur est perdu. Le bord supérieur du filet peut dévier une frappe basse.

## Caméra et ballon

Les smashs et les pouvoirs déclenchent un zoom qui suit le ballon. Pour désactiver les zooms et alléger les effets, active la réduction des animations dans ton système puis recharge le jeu. Canvas affiche une sphère en rotation avec un éclairage fixe et une ombre au sol.

## Tests

Avec Node.js 20 ou plus récent, lancer `node --test tests/contact.test.cjs`. Les tests exécutent la physique du jeu sans dépendance externe. Le pas fixe de 1/240 s est indépendant de la fréquence d’affichage.

## Création

Le décor et les poses originales ont été générés avec un outil de création d’images. Le jeu anime les poses, les vêtements, les reflets marins et les pétales. La musique originale est synthétisée en direct avec Web Audio et démarre au premier service. Le bouton haut-parleur coupe aussi les bruitages.

Police Kanit ExtraBold Italic distribuée sous [SIL Open Font License](OFL.txt).
