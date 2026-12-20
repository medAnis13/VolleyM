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

Les boutons en bas du terrain permettent aussi de jouer au toucher. Pour réussir un smash, lancer le saut quand le ballon commence à redescendre et se placer sur sa trajectoire. Les jauges se remplissent en sept secondes de jeu. Quand sa jauge est pleine, Ren peut accélérer son smash avec le feu.

## Création

Le décor et les poses originales ont été générés avec un outil de création d’images. Le jeu anime les poses, les vêtements, les reflets marins et les pétales. La musique originale est synthétisée en direct avec Web Audio et démarre au premier service. Le bouton haut-parleur coupe aussi les bruitages.

Police Kanit ExtraBold Italic distribuée sous [SIL Open Font License](OFL.txt).
