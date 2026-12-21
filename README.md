# Astra — VolleyM

Duel de volley en 7 points. Le vainqueur de chaque échange sert. La partie se joue sur un axe, avec un terrain en perspective, des personnages articulés sur Canvas 2D et un décor animé avec PixiJS et WebGL.

## Configurer le duel

Sous **Servir**, clique sur le nom du terrain, ou choisis **Configurer le duel** dans le menu Pause. Sélectionne ton portrait ou celui de l’IA, puis un personnage. Choisir celui de l’autre camp échange les deux joueurs. **Jouer** lance un nouveau match.

| Joueur | Esprit | Pouvoir |
| --- | --- | --- |
| Sora | Faucon | Typhon dévie la balle après le filet. |
| Ren | Renard | Brasier accélère la descente du smash. |
| Daichi | Ours | Rempart renforce la prochaine défense et le contre. |
| Raiden | Loup | Éclair le déplace vers la prochaine réception. |
| Mio | Dragon marin | Tsunami courbe la balle et renforce la contre-attaque. |
| Yuki | Léopard des neiges | Blizzard ralentit l’adversaire sur le retour. |

L’IA mémorise les zones visées, les feintes et les smashs pendant le match. Les niveaux Rookie, Challenger, Elite et Legend modifient son anticipation, ses prises de risque et sa précision.

Chaque terrain a son thème instrumental et ses propres effets pendant les échanges prolongés. Les pétales de Sakura Coast cèdent la place aux braises de Crimson Shrine, aux éclairs de Storm Peak, aux rayons de lumière d’Ancient Valley, aux reflets de Moonlight Beach ou aux aurores de Frozen Temple.

## Lancer le jeu

Pour profiter du décor WebGL et des pistes instrumentales, démarrer un serveur dans ce dossier avec `python3 -m http.server 3000`, puis ouvrir [localhost](http://localhost:3000). Aucune compilation nécessaire. En ouvrant directement `index.html`, le jeu utilise le décor Canvas 2D et la musique synthétique de secours. Sur téléphone, privilégier le mode paysage.

| Touche | Action |
| --- | --- |
| ← → | Se déplacer et orienter la frappe vers une zone courte ou longue |
| A | Servir, puis maintenir pour réceptionner à proximité du ballon |
| Espace | Effectuer un service sauté, sauter ou contrer près du filet |
| Z | Déclencher un smash, avec saut automatique depuis le sol |
| Z maintenu | Au service, relâcher pour servir plus tendu. En jeu, charger la frappe pendant la course et le saut |
| A maintenu puis Z | Avant la réception, préparer une passe à soi-même suivie d’un smash assisté |
| Z puis A | Feinter en déposant le ballon juste derrière le filet |
| A × 2 | Plonger vers une balle éloignée, devant ou derrière le joueur |
| Z × 2 | Déclencher le pouvoir du joueur quand sa jauge est pleine |
| Échap | Pause, aide et reprise |

Les boutons en bas du terrain permettent aussi de jouer au toucher. Les jauges se remplissent en sept secondes de jeu. Pour un double appui, relâche la touche et appuie à nouveau dans les 350 ms. La direction du plongeon dépend de la trajectoire du ballon. La jauge de pouvoir se vide au contact et reste intacte si tu rates la balle.

**FLOW** s’active automatiquement à 100 points. Une réception parfaite rapporte 10 points, un smash parfait 15, un contre 20 et un sauvetage héroïque 25. Pendant sept secondes de jeu, le joueur gagne en mobilité et en portée. Son pouvoir se recharge immédiatement à l’activation. Combiner le pouvoir avec un smash parfait ou l’utiliser pendant le FLOW déclenche sa version ultime.

## Lire la trajectoire

- **Manchette** — Le repère au sol indique où placer les pieds du joueur. Il passe au turquoise quand tu es proche. Maintiens A ou appuie juste avant la réception. Le jeu garde ton appui en mémoire pendant 320 ms.
- **Smash assisté** — Dès que l’adversaire renvoie le ballon, appuie une fois sur Z. Ton joueur court, règle la hauteur du saut et frappe automatiquement. La touche Z reste jaune jusqu’à la frappe. Tu peux viser avec les flèches sans interrompre la course.
- **Espace puis Z** — Espace prépare le saut en fonction de la balle reçue. Le jeu ralentit brièvement avant le contact pour te laisser appuyer sur Z. Tu peux aussi presser les deux touches ensemble. Si la balle est trop basse ou trop loin pour un smash, ton joueur tente une manchette de secours avec Z.
- **Trajectoires** — Services et manchettes montent haut pour préparer le saut. Un smash descend dès le contact. Si une visée courte ferait toucher le filet, ton joueur vise plus loin.
- **Contact** — Le ballon doit toucher les avant-bras ou la paume. Un ballon passé derrière le joueur est perdu. Le bord supérieur du filet peut dévier une frappe basse.

## Prendre l’avantage

- **Smash parfait** — Maintiens Z dès le retour adverse pour remplir la barre au-dessus du joueur. Relâche Z quand le cercle doré apparaît autour du ballon. Une pression simple sur Z au même instant fonctionne aussi. Même si tu manques le timing, le smash assisté reste actif.
- **Réception parfaite** — Debout, appuie sur A au cercle doré. L’indication « SMASH + » signale que ton prochain smash sera renforcé pendant cet échange.
- **Feinte** — Si l’adversaire reste en fond de terrain, prépare un smash avec Z puis appuie sur A avant le contact, sans activer le pouvoir.
- **Contre** — Avance au filet pendant que l’adversaire prépare sa frappe. Dès que « ESPACE · CONTRE » apparaît, appuie sur Espace. Ton joueur ajuste son saut pour intercepter le smash à deux mains.
- **Sauvetage héroïque** — Un plongeon lointain ou de dernière seconde qui relève une balle au ras du sol déclenche un ralenti.

## L’Éveil élémentaire

Chaque renvoi fait progresser l’échange. Le service ne compte pas. La vitesse augmente progressivement jusqu’à 18 % et le rythme de la musique accélère.

| Frappes | Ambiance |
| --- | --- |
| 0 à 4 | Sérénité — lumière naturelle et musique calme |
| 5 à 8 | Tension — vent, pétales accélérés et traînée élémentaire |
| 9 à 13 | Déchaînement — auras personnelles et percussions renforcées |
| 14 et plus | Éveil — météo amplifiée, battements de cœur et impacts amplifiés sur les smashs parfaits et élémentaires |

À 6–6, le **Dernier souffle** déclenche directement l’Éveil au premier contact de service et recharge les deux pouvoirs. Les commandes restent identiques. Dès cinq renvois, le jeu affiche la durée de l’échange et le nombre de frappes à la fin du point.

## Caméra et ballon

Les smashs et les pouvoirs déclenchent un zoom qui suit le ballon. Pour désactiver les zooms et alléger les effets, active la réduction des animations dans ton système puis recharge le jeu. Canvas affiche une sphère en rotation avec un éclairage fixe et une ombre au sol.

## Animation des joueurs

Les six joueurs utilisent le même squelette animé dans `motion.js`. Les appuis dépendent de la distance parcourue, y compris en marche arrière. Le bassin descend avant l’impulsion et à la réception du saut. La tête suit le ballon, les cheveux et le maillot réagissent avec un léger retard. Les bras et les jambes utilisent la cinématique inverse pour relier les épaules et le bassin aux mains et aux pieds.

Les poses avancent au pas fixe de la simulation. La pause et les ralentis gardent les joueurs synchronisés avec le ballon. Les mains rejoignent les coordonnées de collision calculées par `joints()` dans `game.js`. Les dessins du visage, du maillot et des chaussures viennent de `players.png` et `squad.png`.

## Direction artistique

- La lumière progresse avec le total des points, de l’après-midi au crépuscule. La tempête se superpose à ce cycle pendant les longs échanges.
- Les six esprits apparaissent sur les frappes élémentaires. Ouvre **Pause → Esprits élémentaires** pour les voir.
- Les portraits réagissent au déroulement du duel. Le bilan affiche tes pouvoirs, tes smashs parfaits et tes sauvetages héroïques, le record de renvois et la durée cumulée des échanges, hors pauses et réactions. **Revanche** remet les statistiques à zéro.
- `scenery.js` gère les plans du paysage, le mouvement de l’eau, les effets de lumière et les particules. `art.js` gère les portraits, les esprits et les détails du terrain. Le jeu adapte la résolution aux petits écrans et peut revenir au rendu Canvas en cas de ralentissements prolongés ou de perte du contexte WebGL.

## Tests

Avec Node.js 20 ou plus récent, lancer `node --test tests/contact.test.cjs`. Les tests exécutent la physique du jeu sans dépendance externe. Le pas fixe de 1/240 s est indépendant de la fréquence d’affichage.

Pour les tests navigateur, installer Playwright et Chromium, puis lancer `node --test tests/browser.cjs` pendant que le serveur tourne. Les variables `ASTRA_URL` et `CHROMIUM` permettent de changer le serveur et le chemin de l’exécutable. Les deux scénarios vérifient le rendu WebGL, le secours Canvas, le tactile, le son, les menus et la revanche.

## Création

Les décors et les poses originales ont été générés avec un outil de création d’images. Le jeu anime les poses, les vêtements, les reflets marins et les pétales. La musique originale démarre au premier service. Les dix pistes synchronisées et le thème de victoire ont été enregistrés avec FluidSynth et la banque TimGM6mb de Tim Brechbill. Les fichiers MP3 sont lus par Web Audio. Les sons du terrain et de la nature sont synthétisés en direct dans `sound.js`. Le bouton haut-parleur coupe aussi les bruitages.

Police Kanit ExtraBold Italic distribuée sous [SIL Open Font License](OFL.txt).

PixiJS 7.4.3 est fourni localement sous [licence MIT](vendor/PIXI-LICENSE).
