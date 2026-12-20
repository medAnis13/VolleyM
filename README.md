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
| A × 2 | Plonger vers une balle éloignée, devant ou derrière Sora |
| Z × 2 | Ajouter le vent à la frappe quand la jauge turquoise est pleine |
| Échap | Pause, aide et reprise |

Les boutons en bas du terrain permettent aussi de jouer au toucher. Les jauges se remplissent en sept secondes de jeu. Quand sa jauge est pleine, Ren peut accélérer son smash avec le feu.

Les doubles appuis fonctionnent au clavier et au toucher. Relâche la touche entre les deux appuis et appuie à nouveau dans les 350 ms. La direction du plongeon dépend de la trajectoire du ballon. La touche Z devient turquoise quand le vent est prêt à partir. La jauge se vide au contact et reste intacte si tu rates la balle.

## Lire la trajectoire

- **Manchette** — Le repère au sol indique où placer les pieds de Sora. Il passe au turquoise quand tu es proche. Maintiens A ou appuie juste avant la réception. Le jeu garde ton appui en mémoire pendant 320 ms.
- **Smash assisté** — Dès que Ren renvoie le ballon, appuie une fois sur Z. Sora court, règle la hauteur du saut et frappe automatiquement. La touche Z reste jaune jusqu’à la frappe. Tu peux viser avec les flèches sans interrompre la course.
- **Espace puis Z** — Espace prépare le saut en fonction de la balle reçue. Le jeu ralentit brièvement avant le contact pour te laisser appuyer sur Z. Tu peux aussi presser les deux touches ensemble. Si la balle est trop basse ou trop loin pour un smash, Sora tente une manchette de secours avec Z.
- **Trajectoires** — Services et manchettes montent haut pour préparer le saut. Un smash descend dès le contact. Si une visée courte ferait toucher le filet, Sora vise plus loin.
- **Contact** — Le ballon doit toucher les avant-bras ou la paume. Un ballon passé derrière le joueur est perdu. Le bord supérieur du filet peut dévier une frappe basse.

## Caméra et ballon

Les smashs et les pouvoirs déclenchent un zoom qui suit le ballon. Pour désactiver les zooms et alléger les effets, active la réduction des animations dans ton système puis recharge le jeu. Canvas affiche une sphère en rotation avec un éclairage fixe et une ombre au sol.

## Tests

Avec Node.js 20 ou plus récent, lancer `node --test tests/contact.test.cjs`. Les tests exécutent la physique du jeu sans dépendance externe. Le pas fixe de 1/240 s est indépendant de la fréquence d’affichage.

## Création

Le décor et les poses originales ont été générés avec un outil de création d’images. Le jeu anime les poses, les vêtements, les reflets marins et les pétales. La musique originale est synthétisée en direct avec Web Audio et démarre au premier service. Le bouton haut-parleur coupe aussi les bruitages.

Police Kanit ExtraBold Italic distribuée sous [SIL Open Font License](OFL.txt).
