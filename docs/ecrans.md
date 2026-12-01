# Écrans

Captures de HomeHub 0.108.0, avec des **données fictives** : famille de test (Alex, Sam, Léa, Tom), agenda d'exemple,
faux ÉcoleDirecte, faux temps réel Irigo, produits et marques inventés à la place d'Open Food Facts, recettes inventées sur un faux site de cuisine, fiches produit inventées d'une fausse enseigne de drive, calendrier
scolaire d'exemple (zone B), horloge arrêtée le jeudi 5 novembre 2026 à 07:35 (le 11 novembre et en décembre pour les fériés et les vacances). La météo est réelle,
celle du jour de la capture.

Tablette : 1280 × 800 (Fully Kiosk). Téléphone : 390 × 844 (PWA).

Pour les refaire (après une modification du design, par exemple) : `npm run docs:captures`. Le script
[`scripts/docs-captures.ts`](../scripts/docs-captures.ts) compile le front, lance HomeHub dans le monde fictif de
[`scripts/docs-captures/`](../scripts/docs-captures/) (configuration, horloge, fausses sources), le remplit par l'API,
photographie chaque page avec Chrome sans fenêtre, puis la [planche du design](design.md) d'après `web/src/app.css`.
Chrome est cherché aux emplacements habituels ; sinon `CHROME=<chemin>`. Pour essayer à la main ce monde fictif
(scanner compris, codes tapés à la main) : `DOCS_SERVE=1 node scripts/docs-captures.ts`, puis `http://localhost:3190`.

## Tablette

### Accueil

Horloge, météo, prochains passages aux arrêts suivis, prochain événement de la famille ; à droite, « Qui est là ? »
avec le prochain rendez-vous et les mots non lus de chacun. Carte **« À consommer »** : le pot de crème fraîche
passé d'hier et le jambon à finir aujourd'hui (DLC passées ou urgentes seulement) ; touchée, elle ouvre le stock sur
« À consommer ». En bas, un minuteur en cours, et la barre d'actions : Minuteur, Recettes, Scanner, **Télé** (dès
qu'une télé est appairée) et Réglages. Quand l'accueil de la personne reconnue, les cartes et les passages dépassent
la hauteur de l'écran, ils défilent au doigt sous l'horloge, qui reste fixe en haut ; « Qui est là ? » et la barre d'actions restent en place.

![Accueil](images/tablette-accueil.png)

### Dashboard d'un élève

Bandeau du trajet du matin, frise du jour avec la bascule « Aujourd'hui | Demain » (cours, agenda), la carte du
moment en grand (ici la routine du matin) et le reste en tuiles : devoirs, tâches, mots, prochain rendez-vous.

![Dashboard de Léa](images/tablette-dashboard.png)

Trajet selon l'emploi du temps calculé par MOTIS : de la maison au collège avec une correspondance, le bandeau dit
les deux lignes et l'arrêt du changement ; le bus 3 est celui que le temps réel annonce.

![Dashboard de Léa : bus 3 puis tram A](images/tablette-trajet-correspondance.png)

### Vacances scolaires

Trois semaines avant les vacances, une puce dans l'en-tête des dashboards (et sous l'horloge de l'accueil) les
annonce ; ici le lundi 7 décembre :

![Vacances de Noël dans 12 jours](images/tablette-vacances-bientot.png)

Pendant les vacances (lundi 21 décembre), la puce passe au soleil et donne le jour de la reprise. Sur le dashboard de
Léa : plus de bandeau du bus ni de cours, et la routine du matin sans « Cartable » (étape des jours d'école).

![Accueil pendant les vacances](images/tablette-vacances.png)

![Dashboard de Léa pendant les vacances](images/tablette-vacances-dashboard.png)

Sur le téléphone, la même puce en tête de l'agenda :

<img src="images/telephone-agenda-vacances.png" alt="Agenda du téléphone pendant les vacances" width="260">

Un jour férié compte comme un jour de vacances pour l'école. Mercredi 11 novembre, la puce dit « Férié · 11 novembre »
(la veille : « Demain férié · 11 novembre ») ; ni bus ni cours ce jour-là, routine du matin sans « Cartable ».

![Dashboard de Léa un jour férié](images/tablette-ferie-dashboard.png)

### Dashboard d'un parent : vie scolaire

Alex reconnu devant la tablette : en tête de la colonne du milieu, la vie scolaire de Léa (dernière note, un retard
à justifier, une absence) et les messages non lus de l'établissement. Rien de tout cela sur l'accueil, sur le
dashboard d'un enfant, ni quand personne n'est reconnu. Au-dessus, la carte « À consommer », comme sur l'accueil
(sur le dashboard d'un parent seulement).

![Dashboard d'Alex avec la vie scolaire](images/tablette-dashboard-parent.png)

Le bloc touché : notes récentes, absences et retards, messages reçus (l'objet seulement, à lire dans ÉcoleDirecte).

![Détail de la vie scolaire](images/tablette-vie-scolaire.png)

### Dashboard de la famille

Prochaine activité commune, liste de courses, semaine, mots à toute la famille.

![Dashboard de la famille](images/tablette-dashboard-famille.png)

### Semaine

Les 7 jours, chaque agenda à la couleur de son profil ; filtres par personne et pour les cours. Une carte de la
piste A, de hauteur fixe : deux bandeaux « journée entière » au plus par jour, puis « +N ».

![Semaine](images/tablette-semaine.png)

### Météo

Conditions actuelles en grand (seule carte sans étiquette), vent, humidité, soleil et pluie, courbe des 24 heures,
4 jours : cartes et étiquettes de la piste A, colonnes de hauteur fixe.

![Météo](images/tablette-meteo.png)

### Listes

Courses et tâches de la famille ; tâches en retard en rouge, tâches qui reviennent. Les courses à acheter sont rangées
par rayon ; une ligne du menu de la semaine porte un livre et ses recettes d'origine. Avec une enseigne de drive
choisie (bouton « Drive »), chaque article a un chariot pour choisir son produit chez l'enseigne, et
le produit retenu s'affiche sous l'article (ici les oignons). « Remplir le panier » ouvre la liste à cocher du drive.

![Listes](images/tablette-listes.png)

« Remplir le panier » sur la tablette : les articles par rayon, le produit retenu, les paquets et le bouton « Fiche »
qui ouvre le produit chez l'enseigne ; pour les oignons (filet de 1 kg contre « 1 oignon »), la question « Combien de
pièces dans ce paquet ? ».

![Remplir le panier sur la tablette](images/tablette-drive-panier.png)

### Menu de la semaine

Depuis Recettes ou Listes. À gauche les recettes de la semaine, jour par jour puis « dans la semaine », le nombre de
personnes se règle d'un geste et la croix retire le repas (« Annuler » quelques secondes) ; à droite les **courses du
menu**, rangées par rayon : quantités mises à l'échelle et regroupées entre recettes, recettes d'origine sous chaque
ligne. Ce qui n'est pas à acheter est dit : placards (sel, huile…), « j'en ai déjà » coché, « en stock (500 g) » d'après
un produit relié, ou seulement la différence. En tête, **« À vérifier au placard »** : un seul paquet de gruyère râpé,
qui s'utilise en plusieurs fois, est peut-être entamé ; tant qu'un parent n'a pas répondu « J'en ai assez » ou « Il en
faut », le gruyère reste dans les courses, arrondi au paquet (« 160 g (1 × 200 g) »). Le bouton « … à relier » ouvre
les produits du stock à relier aux ingrédients.

![Menu de la semaine](images/tablette-menu.png)

La semaine prochaine : riz sauté lundi, poulet aux courgettes mercredi. Leurs produits frais ne sont pas encore sur la
liste : ils attendent dans **« À acheter plus tard »**, rangés par jour d'achat (trois jours avant le repas : petits pois
vendredi, poulet, courgettes, crème et persil dimanche) ; « Acheter maintenant » les met tout de suite sur la liste. Le
riz, l'oignon et la carotte, qui se gardent, y sont déjà.

![Frais à acheter plus tard](images/tablette-menu-plus-tard.png)

Les pâtes au thon de mardi sont passées sans être notées : l'accueil le rappelle d'une ligne discrète (« 1 repas passé :
cuisiné ? », un nombre, rien de personnel) qui ouvre le menu, où chaque repas passé ou du jour porte « Cuisiné ? ».
Noté depuis le menu (« Tout comme proposé », puis « Retirer du stock ») : le repas est marqué « Cuisiné · Alex, 7 h 35 »
avec « Annuler », et un bandeau résume ce qui est parti (« coquillettes (il en reste ¼) ») avec « Annuler » pendant
quelques secondes ; le thon et la pâte, déjà là, ne sont plus dans les courses.

![Repas noté cuisiné depuis le menu](images/tablette-menu-cuisine.png)
**Dates de péremption** : en tête des recettes, **« À cuisiner d'abord »** propose les recettes du carnet qui ne sont
pas au menu et utilisent un produit dont la date arrive (la quiche pour le jambon d'aujourd'hui et le gruyère, le
gâteau pour les yaourts de lundi), avec « Ce soir », « Demain » ou « Ajouter ». Le gruyère finit samedi (DLC) alors
que les galettes sont dimanche : « Le stock finit samedi (DLC) » et « Avancer le repas à samedi » ; il n'est pas
racheté pour autant.

![Menu : à cuisiner d'abord et avertissement DLC](images/tablette-menu-peremption.png)

### Stock

Produits en stock (± 1, « Épuisé » sur chacun, même s'il n'en reste qu'un), avec sous chacun la dernière entrée et la dernière sortie (quand, et qui :
Alex et Léa par leur téléphone, « anonyme » pour un scan sur la tablette sans personne de reconnu ; un produit épuisé ne dit que quand et par qui il l'a été), contenants de la maison (bocal rechargé, étiquette à imprimer), réglage de la
liste de courses pour un produit épuisé.

![Stock](images/tablette-stock.png)

**Sans code-barres** : un produit du marché, en vrac ou fait maison s'ajoute par son nom, sa quantité et son unité
(ici 6 œufs de la ferme, rayon Frais). Ce qui se compte entre pièce par pièce ; ce qui se pèse entre en une fois.

![Produit sans code-barres](images/tablette-stock-sans-code-barres.png)

**Dates de péremption** : chaque produit daté porte la pastille de sa date la plus proche. Le filtre **« À
consommer »** montre une ligne par lot qui arrive à date, la plus proche d'abord : la crème passée d'hier (1 pot sur
2, l'autre est bon jusqu'au 20) avec « Jeté » et « Encore bon », le jambon d'aujourd'hui, les yaourts de lundi, les
biscottes à consommer de préférence avant le 30 (DDM) ; en bas, le pot de crème déjà jeté périmé ce mois-ci.

![Stock : à consommer](images/tablette-stock-a-consommer.png)

« Régler », dans la carte « Dates de péremption » : seuils (DLC urgente, bientôt, DDM bientôt) et durées par rayon
pour les produits sans date imprimée (date estimée, montrée « ≈ »). Chaque changement s'enregistre aussitôt ; un
parent seulement (cadenas sinon).

![Réglage des dates de péremption](images/tablette-stock-dates-reglage.png)

### Scanner

Mode « Jeté / épuisé » : le paquet de café scanné est d'habitude transvasé dans le bocal, d'où la question ; le
bandeau orange reste tant que le produit est devant la caméra. À droite, au nom de qui sont les scans (ici personne de reconnu : anonymes), puis les passages avec leur heure et
leur auteur, chacun annulable. (Sans caméra
dans Chrome sans fenêtre : codes saisis à la main.)

![Scanner](images/tablette-scanner.png)

**Dates de péremption** : des yaourts rangés, déjà datés une fois, portent la pastille « Date ? » ; le scan continue
sans elle. Touchée, elle ouvre le pavé : DLC ou DDM, jour puis mois (ici 09/11, « lundi 9 novembre 2026 · dans 4
jours ») sur un clavier 3 × 4 (touches « Mois / an » et d'effacement) ; sous « Plus », une partie à une autre date,
« Ne plus demander » pour ce produit. Passer et Enregistrer restent en bas de la fenêtre.

| Pastille « Date ? » | Pavé de date |
|---|---|
| ![Pastille Date ?](images/tablette-scanner-peremption.png) | ![Pavé de date](images/tablette-scanner-date.png) |

### Sport

Depuis le bouton « Sport » du dashboard d'Alex (affiché seulement quand Alex est reconnu devant la tablette) : sa séance du jour (sans rien de
personnel) et le catalogue des exercices. Puis la séance guidée, échauffement passé : premier effort, compte à
rebours, animation. Pour un exercice d'un côté puis de l'autre (montées genou levé), juste après la moitié de
l'effort : bip distinct et « Change de côté ! ». (Sans caméra dans Chrome sans fenêtre : la session d'un visage fictif
est présentée avec chaque requête.)

![Sport](images/tablette-sport.png)

![Séance guidée](images/tablette-seance.png)

![Change de côté](images/tablette-seance-cote.png)

Avec une vidéo déposée pour l'exercice (ici une vidéo factice pour la marche sur place, première étape de
l'échauffement) : elle passe en boucle, muette et sans contrôles, à la place du bonhomme.

![Séance guidée avec une vidéo](images/tablette-seance-video.png)

### Routines (réglages)

Étapes du matin et du soir de chaque membre, jours de chaque étape, heures d'affichage. Plus de bouton « Enregistrer » :
chaque modification s'enregistre d'elle-même, et son état (« Enregistrement… », « Enregistré », ou le refus avec
« Annuler ») s'affiche dans le titre de la carte modifiée. Comme sur les pages Transports et Vacances scolaires.

![Routines](images/tablette-routines.png)

Pyjama retiré le samedi : « Enregistré » dans la carte Soir.

![Routine enregistrée](images/tablette-routines-enregistre.png)

### Transports (réglages)

Lieux de la famille, trajet de chacun, arrêts de l'accueil. Ici, avant le premier enregistrement.

![Transports](images/tablette-transports.png)

Page enregistrée, trajet de Léa : sous les jours et la plage horaire, **Alerte sur la télé**, ici 8 min avant de
partir (« Bus dans N min » sur la télé, voir plus bas).

![Transports : trajet de Léa avec l'alerte sur la télé](images/tablette-transports-tele.png)

### Vacances scolaires (réglages)

Calendrier de l'académie (liste regroupée par zone, filtrée par la saisie), d'une zone entière, ou aucun ; à droite,
l'aperçu des prochaines vacances du choix, enregistré de lui-même. Ici, l'académie de Nantes, venue du fichier de configuration ;
sans section `holidays` ni rien d'enregistré, la page s'ouvre sur « Aucune ».

![Vacances scolaires](images/tablette-vacances-reglages.png)

### Téléphones

Relier un téléphone à un profil (QR code), voir et retirer les téléphones reliés. En dessous, **Télés** : appairer
une télé avec l'appli HomeHub TV (le code qu'elle affiche, et son nom), voir si elle est allumée, en veille (point
jaune) ou éteinte, la retirer.
**Alertes sur la télé** : la case **Minuteurs** (cochée par défaut, changée par un parent reconnu) fait décompter en petit
sur les télés allumées les minuteurs en cours, et afficher et sonner celui qui se termine. Juste en dessous (si
`cast.devices` compte une enceinte), **Sonnerie sur le Google Home** : l'enceinte qui sonne une dizaine de secondes à
la fin d'un minuteur, télé allumée ou non, ou **Aucune** (par défaut).

![Téléphones](images/tablette-telephones.png)

![Alertes sur la télé : Minuteurs, Sonnerie sur le Google Home du salon, Mode film automatique](images/tablette-alertes-tele.png)


Plus bas (la page défile), **Rappels sur la télé** : la **Routine du soir** et les **Mots à lire**, chacun avec son
interrupteur, son heure et **Essayer** (le bandeau part tout de suite sur les télés allumées).

![Rappels sur la télé : Routine du soir à 19 h 30 et Mots à lire à 18 h 30, actifs](images/tablette-rappels-tele.png)

Tout en bas, **Coucher des enfants** : l'interrupteur, le coucher de ce soir (heure, rappel, écran de veille, avec
**Repousser +15 min** et **Annuler ce soir**), une heure par soir en **période d'école** et les **veilles de
vacances** (heure effacée : pas de coucher ce soir-là), le délai du rappel et celui de l'écran de veille, et
**Essayer le rappel**.

![Coucher des enfants : ce soir au lit à 20:30, heures de la période d'école et des veilles de vacances, délais](images/tablette-coucher.png)

### Le NAS

État général, jauges, points à surveiller, services, événements récents (relevé d'exemple). Une liste plus longue que sa
carte (ici les services) défile au doigt, le titre reste en place. Une source en échec qui attend avant de réessayer
(Pronote après une limitation, par exemple) le dit : « Nouvel essai à partir de 21:30. ». Dans « Dernièrement », le
dernier chargement de la page de la tablette : ici « Page de la tablette rechargée la nuit », à 03:02 ; si la page n'a
pas été rechargée la nuit passée, « Tablette pas rechargée cette nuit » s'ajoute aux points à surveiller.

![Le NAS](images/tablette-nas.png)

### Recettes

Le carnet de la famille : trois recettes importées d'un faux site de cuisine (photo, temps, portions, site d'origine,
pastille Cookeo), une saisie à la main. Recherche sans accents, filtre Cookeo ; « Ajouter » (quelqu'un de reconnu)
importe un lien, le texte collé d'une page ou une page enregistrée (`.mhtml`), ou ouvre la saisie.

![Recettes](images/tablette-recettes.png)

Fiche des galettes, importées par Léa : notre version, avec son astuce, une ligne corrigée à la main (le beurre,
plus bas) et ses ingrédients et étapes rangés en groupes (« Pour la pâte », « Cuisson »). Portions ± (les quantités
suivent), étapes numérotées, minuteur en un geste pour chaque durée trouvée dans
le texte ; « Voir la source » montre la recette telle que lue, et là « Relire la page » reprend ce que la page donne de
nouveau (des étapes manquées à l'import) sans écraser notre version ; la fiche le propose aussi quand il lui manque
ses étapes ou ses ingrédients. Sous les ingrédients, les **notes de la famille** : chacune signée (bordure à la
couleur de son auteur) et datée, « Résolu » la replie avec les notes résolues, toujours consultables et qui se
rouvrent ; la pastille « 2 notes » en tête de fiche y mène, et une pastille pareille marque la carte dans le carnet.

![Fiche d'une recette](images/tablette-recette.png)

Mode cuisine du mijoté au Cookeo : une étape à la fois en grand, le mode Cookeo de l'étape, le minuteur de sa durée ;
l'écran reste allumé et la tablette ne revient pas à l'accueil. Les notes ouvertes de la famille s'ouvrent d'elles-mêmes
sur le côté (« Moins de cumin… »), pour ne pas les oublier ; « Ingrédients » prend leur place.

![Mode cuisine](images/tablette-recette-cuisine.png)

Un minuteur qui sonne en mode cuisine propose **« +1 min »** à côté d'« Arrêter ». Ici, touché trois fois : la sonnerie
s'est arrêtée partout dès le premier toucher, « −1 min » est apparu pour corriger, et la cuisson repartira pour 3 min
5 s après le dernier toucher (la barre se vide, et repart pleine à chaque toucher). Revenu à 0, rien ne repart :
l'alerte reste « Terminé », sans son.

![Minuteur qui sonne en mode cuisine, +3 min en attente](images/tablette-recette-cuisine-minuteur.png)

**Sur la télé** (si une télé a l'appli HomeHub TV) : le mode cuisine passe sur la télé du salon, et la fiche devient
la barre de pilotage (« Télé du salon · étape 1 / 5 », étape précédente, **Suivante**, **Arrêter**). Le téléphone a le
même bouton et la même barre, ici après qu'Alex est passé à l'étape 4 et que la télécommande a lancé ses 15 minutes.

| Tablette | Téléphone d'Alex |
|---|---|
| ![Fiche du mijoté, mode cuisine lancé sur la télé](images/tablette-recette-tele.png) | <img src="images/telephone-recette-tele.png" alt="Fiche du mijoté sur le téléphone, barre de pilotage de la télé à l'étape 4" width="260"> |

Sur la télé (**maquette** dessinée comme la vue de l'appli, d'après ce que la fausse télé du monde fictif lit à
HomeHub) : la recette et sa partie, « Étape 4 / 5 », l'étape en grand avec son mode Cookeo, le bouton de sa durée
(ici le minuteur déjà lancé, qui décompte), les minuteurs de la maison sur le côté et le début de l'étape suivante.
Flèches gauche/droite pour les étapes, OK pour le bouton choisi, Retour pour quitter.

![Maquette d'une télé : étape 4 du mijoté en grand, mode Cookeo sous pression, minuteur de 15 minutes qui décompte](images/tele-cuisine.png)

« Terminé », à la dernière étape du mode cuisine des pâtes au thon, ouvre **« J'ai cuisiné »** : le repas de mardi est
retrouvé seul (« Repas de mardi 3 », changeable, ou « Hors menu »), le nombre de personnes se règle. Chaque ingrédient
relié à un produit du stock propose sa réponse (contour bleu) : les coquillettes et le gruyère râpé, qui s'utilisent en
plusieurs fois, « Il en reste » à peu près ¼ et ¾ ; le thon, en boîtes contre des grammes, un compteur (« Retirer 1 »).
Rien ne part sans réponse : ici « Tout comme proposé » les a toutes choisies (en plein), et « Retirer du stock (3) »
décompte d'un coup. « Ne rien retirer » note seulement le repas cuisiné ; les ingrédients pas suivis dans le stock se
relient depuis le menu.

![J'ai cuisiné, à la fin du mode cuisine](images/tablette-cuisine-decompte.png)

## Téléphone (PWA)

| Courses | Tâches et devoirs | Agenda | Mots |
|---|---|---|---|
| ![Courses](images/telephone-courses.png) | ![Tâches](images/telephone-taches.png) | ![Agenda](images/telephone-agenda.png) | ![Mots](images/telephone-mots.png) |

Dans l'onglet Mots, les mots pas encore vus d'abord, avec « Vu » ; ceux déjà vus restent en grisé, avec une croix qui
les supprime tout de suite (ici le mot de Léa « Tu peux me récupérer au club à 18 h ? »).

Les tâches s'ouvrent filtrées sur la personne du téléphone (ici Léa) ; si elle n'a rien à faire, sur « Tous ». Son
bouton reste affiché après « Tous », même à 0, pour revenir à ses tâches ; les autres n'ont un bouton que s'ils ont
une tâche. Même règle sur la tablette pour le profil d'où l'on ouvre les listes.

### Prochain trajet

En tête de l'accueil du téléphone, quand un rendez-vous qui a une adresse commence dans moins de 3 h : quand partir,
en bus et tram depuis la position du téléphone (ici simulée), temps réel compris. Tom (enfant) part pour
l'entraînement de foot de 18 h 15 au Stade (agenda d'exemple, lieu de la famille reconnu par son nom) : « Pars dans
6 min », à 17 h 35 pour y être à 18 h 08, les étapes (à pied, bus 3 annoncé avec 2 min de retard, tram A), puis la
course suivante. Alex (parent) va à la réunion parents-profs de 19 h à l'École : même carte, plus la ligne voiture
(13 min avec le trafic actuel, pars à 18 h 42, 5,3 km, faux TomTom) et le bouton **Google Maps ↗**. Chacun ne voit
que son trajet ; la tablette, seulement celui des rendez-vous qu'elle affiche (plus bas). Sous le trajet, d'où le calcul part.

<img src="images/telephone-trajet-enfant.png" width="260" alt="Prochain trajet de Tom : pars dans 6 min pour le foot, bus 3 puis tram A"> <img src="images/telephone-trajet-parent.png" width="260" alt="Prochain trajet d'Alex : bus et tram, et ligne voiture de 13 min avec le trafic">

Un toucher sur la carte, ou **Voir sur la carte**, ouvre la carte en route.

### Carte en route

Plein écran, pour être guidé jusqu'au rendez-vous (ici Léa vers son cours de 8 h 30 au Collège, faux MOTIS, position
simulée qui avance, fond uni : le monde fictif n'a pas de fichier PMTiles ; en vrai, les rues, la rivière et les parcs
d'Angers en sombre). Le tracé de chaque étape (marche en pointillés, bus et tram en bleu), les arrêts de montée, de
correspondance et de descente, la destination en carré jaune, la position en point vert. À gauche, à pied : à 180 m
de l'arrêt Ralliement, le bus 3 arrive dans 5 min, et sa position estimée (pastille creuse, en pointillés) le montre
en approche. À droite, dans le bus : la montée a été reconnue d'elle-même (passé à l'arrêt, puis à 32 km/h sur le
tracé) ; « descente dans 4 min », 2 min de retard. Le bus, absent du flux des positions, reste estimé (pastille
creuse) ; le tram A de la correspondance est à sa **position réelle** (faux flux VehiclePositions) : pastille pleine,
pointe dans le sens de marche, « tram A · à 2 arrêts » de Mail des Tilleuls. En bas, la liste des étapes horodatées et
le bouton de l'étape suivante.

<img src="images/telephone-carte-a-pied.png" width="260" alt="Carte en route, à pied : marche jusqu'à l'arrêt Ralliement, 180 m, le bus 3 arrive dans 5 min, estimé en approche"> <img src="images/telephone-carte-correspondance.png" width="260" alt="Carte en route, dans le bus 3 (position estimée, pastille creuse) : descente dans 4 min, tram A de la correspondance à sa position réelle, pastille pleine, à 2 arrêts">

### Trajet d'un rendez-vous de l'agenda

Dans l'agenda du téléphone, un rendez-vous dont le lieu est reconnu porte une petite icône de bus : le toucher ouvre
son trajet. Tom (à gauche) : l'entraînement de foot, dans moins de 3 h, calculé depuis sa position. Alex (à droite) :
le dentiste de demain 8 h 30 (adresse d'exemple trouvée par la fausse Géoplateforme) ; plus de 3 h avant, le calcul
part de la maison, ce que l'écran dit, pour y être à l'heure : « Pars demain à 7 h 50 », et la ligne voiture avec le
trafic habituel à cette heure. La réunion de 19 h à l'École a aussi son icône.

<img src="images/telephone-agenda-trajet-enfant.png" width="260" alt="Agenda de Tom : l'entraînement de foot porte une icône de bus"> <img src="images/telephone-trajet-rdv-enfant.png" width="260" alt="Trajet du foot ouvert depuis l'agenda : pars dans 6 min, depuis ta position">

<img src="images/telephone-agenda-trajet-parent.png" width="260" alt="Agenda d'Alex : la réunion et le dentiste portent une icône de bus"> <img src="images/telephone-trajet-rdv-parent.png" width="260" alt="Trajet du dentiste de demain : pars demain à 7 h 50, depuis la maison, voiture avec le trafic habituel">

Sur la tablette, les rendez-vous qu'elle affiche déjà s'ouvrent de même, depuis la maison : dans la semaine
détaillée (icône de bus sur le bloc), sur un tableau de bord, la carte « Cette semaine » et le bouton **Trajet** du
bandeau « Prochaine activité », et sur la frise du jour du tableau « focus » d'un élève.

![Trajet du dentiste ouvert depuis la semaine de la tablette](images/tablette-semaine-trajet.png)

![Tableau de bord d'Alex : bouton Trajet sur la prochaine activité, icône de bus sur le dentiste](images/tablette-tableau-trajet.png)

Frise de Léa (tableau « focus ») : ses cours sont finis, elle montre demain. La piscine de 17 h 30 a lieu au
« Centre aquatique », ici un lieu de la famille : son bloc porte l'icône de bus, le toucher ouvre son trajet depuis la
maison (en dessous). Les cours restent tels quels.

![Frise de Léa : la piscine de demain porte une icône de bus](images/tablette-frise-trajet.png)

![Trajet de la piscine ouvert depuis la frise de Léa, depuis la maison](images/tablette-frise-trajet-rdv.png)

### Réglages du téléphone : notifications

Roue dentée de l'en-tête : la notification « Pars dans 5 min » (trajet du matin et prochain rendez-vous situé, une
seule par trajet ; touchée, elle ouvre le trajet du rendez-vous) et « Nouveaux mots » (un mot laissé pour soi ou pour
toute la famille, avec son texte ; touchée, elle ouvre les mots), « Minuteurs » (un minuteur qu'on a lancé arrive à
zéro, même tablette éteinte) et « Tâches en retard » (le lendemain matin d'une échéance manquée, avec le texte de la
tâche ; celles de la famille vont aux parents). Le bloc **vérifie qu'elles marchent vraiment sur ce téléphone**, à
l'ouverture et au retour au premier plan : permission du navigateur, abonnement du navigateur comparé à celui que
garde le serveur. Chez Alex (à gauche), tout est bon : **Notifications actives** avec la coche verte, un interrupteur
pour chacune (toutes activées au départ), **Envoyer un essai** et **Couper**, et le rappel Android sur l'optimisation
de la batterie. Sous les boutons, une ligne discrète dit ce que « Pars dans 5 min » surveille : chez Alex, la réunion
de 19 h, départ de la maison à 18 h 20, notification vers 18 h 15. Sur le même téléphone dont le navigateur a perdu
son abonnement (2e), le bloc dit **À réparer** et pourquoi, avec **Réparer** (réabonnement). Chez Sam (3e), permission
pas encore demandée : **Activer** ; aucun rendez-vous situé dans les 3 h, son théâtre de 19 h 30 a pour lieu « Salle
des fêtes », introuvable, et l'écran le dit. Sur un iPhone pas encore ajouté à l'écran d'accueil (à droite), l'écran
explique qu'il faut iOS 16.4 ou plus et comment l'ajouter. Permission refusée : l'écran dit où la réautoriser (on ne
peut pas la redemander). En dessous, un mot sur la position.

<img src="images/telephone-reglages-notifications.png" width="200" alt="Réglages : notifications actives, coche verte, rendez-vous suivi et heure de la notification"> <img src="images/telephone-reglages-reparer.png" width="200" alt="Réglages : abonnement perdu par le navigateur, bouton Réparer"> <img src="images/telephone-reglages-diagnostic.png" width="200" alt="Réglages de Sam : bouton Activer, lieu Salle des fêtes non reconnu"> <img src="images/telephone-reglages-iphone.png" width="200" alt="Réglages sur iPhone : iOS 16.4 et HomeHub sur l'écran d'accueil d'abord">

### Caméra en direct (téléphone d'un parent)

Onglet Caméra, pour les parents : la caméra de face de la tablette en direct (ici la fausse caméra de Chrome). Le son
demande souvent un premier geste : « Activer le son ». La diffusion s'arrête en quittant l'onglet ou quand la page est
masquée. Pendant ce temps, la tablette affiche le bandeau « Caméra en direct · Alex » en haut de tous ses écrans.

<img src="images/telephone-camera.png" alt="Onglet Caméra du téléphone d'Alex, en direct" width="260">

![Accueil de la tablette avec le bandeau Caméra en direct](images/tablette-camera-direct.png)

Alex appuie sur « Parler » (ici le faux micro de Chrome) : la tablette sonne un court carillon, puis joue sa voix et
affiche « Alex parle », même si le bandeau de la caméra est désactivé. Sur le téléphone, le son de la tablette est
coupé tant qu'Alex parle (pas d'écho) ; « Arrêter de parler » le rétablit.

<img src="images/telephone-camera-parler.png" alt="Onglet Caméra du téléphone d'Alex, en train de parler" width="260">

![Accueil de la tablette avec le bandeau Alex parle](images/tablette-camera-parle.png)

Plus bas, « Message à la télé » (dès qu'une télé est appairée avec l'appli HomeHub TV) : Alex écrit un court message,
avec le compteur des 140 caractères permis, puis l'envoie ; la télé rend compte, et le téléphone confirme « Affiché
sur la télé pendant 10 s » avec le texte parti.

| Écrire | Envoyé |
|---|---|
| <img src="images/telephone-camera-tele.png" alt="Onglet Caméra : message à la télé en cours d'écriture" width="260"> | <img src="images/telephone-camera-tele-envoye.png" alt="Onglet Caméra : message affiché sur la télé" width="260"> |

Sur la télé (ici une **maquette** : la fausse appli HomeHub TV du monde fictif reçoit l'événement, et l'image de
programme est inventée), le bandeau de l'appli s'affiche en haut au centre, par-dessus l'image qui continue : icône
bulle, « Message d'Alex » en petit, le texte en gros ; il s'en va seul au bout de 10 s (`tv.seconds`).

![Maquette d'une télé affichant le bandeau « Message d'Alex » en haut, par-dessus un programme](images/tele-message.png)

Sous le texte, les **réponses rapides** : « OK » (qui a le focus de la télécommande), « J'arrive », « 5 minutes ». Le
bandeau prend la télécommande le temps de choisir (◀ ▶ puis OK, Retour le masque) et reste au moins 20 s. Ici, quelqu'un
choisit « J'arrive » sur la télé (la fausse appli répond) : le téléphone d'Alex l'affiche sous le compte rendu.

<img src="images/telephone-camera-tele-reponse.png" alt="Onglet Caméra : réponse « J'arrive » de la télé sous le compte rendu du message" width="260">
Avec une télé appairée et des enceintes Cast déclarées (`cast` dans homehub.yaml ; ici les faux appareils du monde
fictif), **Ta voix sur** choisit la destination du micro : la tablette ou la Télé du salon, en direct, ou le Google
Home du salon : message enregistré. Alex choisit le Google Home, appuie sur « Enregistrer un message », parle, puis « Envoyer » : l'enceinte
le lit une ou deux secondes plus tard, et le téléphone confirme « Message lu sur Google Home du salon ».

<img src="images/telephone-camera-google-home.png" alt="Onglet Caméra du téléphone d'Alex, message vocal lu sur le Google Home du salon" width="260">

La **Télé du salon** a l'appli HomeHub TV (ici la fausse appli du monde fictif) : elle passe en tête de **Ta voix
sur**, et l'on n'y envoie plus de message enregistré depuis 0.97.0 : on lui parle en direct.

Vers une télé qui a l'appli, **Parler en direct** envoie la voix au fur et à mesure (environ une demi-seconde de
décalage) jusqu'à **Arrêter de parler**. Le bouton devient rouge, un point rouge rappelle que le micro part vers la
télé, et le son de la tablette est coupé sur le téléphone pendant ce temps.

<img src="images/telephone-camera-tele-direct.png" alt="Onglet Caméra du téléphone d'Alex : Arrêter de parler, la Télé du salon diffuse sa voix en direct" width="260">

Sur la télé (**maquette**), le bandeau dit « Alex vous parle » tant que le parent parle ; le son du programme reste
baissé jusqu'à la fin, puis revient.

![Maquette d'une télé : bandeau « Alex vous parle, le son du programme est baissé » en haut à droite d'un programme](images/tele-appli-parle.png)

La télé se met en veille (la fausse appli annonce son écran éteint) : l'onglet le dit, et **Parler en direct** est
grisé ; la voix en direct ne part que vers une télé allumée. Même chose quand la télé est injoignable ou que son appli
est fermée. Pour laisser un message, choisir le Google Home.

<img src="images/telephone-camera-tele-eteinte.png" alt="Onglet Caméra du téléphone d'Alex : la Télé du salon semble éteinte, Parler en direct grisé" width="260">

Tant qu'un **minuteur** tourne, la télé le montre en petit en bas à droite (**maquette** : « Pâtes » et « Écrans »
lancés par Alex, reçus par la fausse appli) : le plus proche de la fin avec son temps restant, « +1 » pour l'autre.
Rien n'y prend la télécommande.

![Maquette d'une télé : en bas à droite, petite pastille « Pâtes 9:05 +1 » par-dessus un programme](images/tele-minuteur-decompte.png)

Un **minuteur** qui se termine s'affiche aussi sur la télé (**maquette** : minuteur « Cuisson » de 10 s lancé par
Alex, reçu par la fausse appli) : bandeau en haut à droite avec un carillon court, et le bouton **Arrêter** qui a le
focus de la télécommande. OK l'arrête partout (tablette, téléphones), Retour masque le bandeau ; la vidéo continue.

![Maquette d'une télé : bandeau « Cuisson, C'est l'heure ! » avec le bouton Arrêter en haut à droite d'un programme](images/tele-minuteur.png)

**Alerte du bus du matin** : Léa doit partir dans 7 min (alerte réglée 8 min avant dans le monde fictif ; bus dans
11 min, 4 min de marche). HomeHub l'envoie de lui-même à la télé, qui l'affiche en haut à droite pendant 45 s, sans
toucher au son (**maquette**, même programme inventé). Rien les jours sans école.

![Maquette d'une télé : bandeau « Bus dans 11 min, Léa, ligne 3 vers Collège, pars dans 7 min » en haut à droite d'un programme](images/tele-bus.png)

### Alerte pluie sur la télé

Le matin, les jours d'école, si la météo annonce de la pluie dans les heures qui viennent, HomeHub envoie de lui-même
à la télé un bandeau parapluie, une fois par matin : ici la fausse météo du monde fictif, pluie vers 8 h, reçue à
7 h 35 par-dessus le dessin animé du matin (**maquette**, bandeau dessiné comme celui de l'appli).

![Maquette d'une télé : bandeau parapluie « Pluie vers 8 h, prenez un parapluie » en haut à droite d'un dessin animé](images/tele-appli-pluie.png)

À l'heure réglée sur la tablette, un **rappel** s'affiche de même (bandeau cloche, 20 secondes) : ici la routine du
soir, avec qui a encore des étapes à cocher (**maquette**, envoyée par « Essayer » dans le monde fictif).

![Maquette d'une télé : bandeau « Routine du soir, Léa : encore 3 étapes · Tom : encore 3 étapes »](images/tele-appli-rappel.png)

À l'heure du coucher, le **rappel** arrive de même avec une lune (« Coucher dans 15 min », « Léa et Tom : au lit à
20:30 ») ; à l'heure dite, le programme se met en pause avec le bandeau « C'est l'heure d'aller au lit », puis l'écran
de veille HomeHub s'ouvre par-dessus (**maquette**, envoyée par « Essayer le rappel » dans le monde fictif).

![Maquette d'une télé : bandeau lune « Coucher dans 15 min, Léa et Tom : au lit à 20:30 »](images/tele-appli-coucher.png)

### Télécommande de la télé (téléphone d'un parent)

Le bouton télé en haut de l'appli ouvre la **Télécommande** de la télé du salon (appli HomeHub TV) : son état
(allumée, en veille, injoignable) et le bouton rouge marche/arrêt. Onglet **Touches** : flèches et gros **OK** bleu,
Retour, Accueil, lecture/pause, volume et muet, le **clavier** (le texte s'écrit dans la recherche ouverte sur la
télé) et **À table !**, qui met en pause et affiche un bandeau sur la télé ; le compte rendu s'affiche en bas, puis s'efface seul.
Onglet **Applis** : le tiroir des applis de la télé (ici des applis inventées par la fausse télé du monde fictif), à
ouvrir d'un geste, avec la date de la liste.

En haut des deux onglets, **À l'écran** dit ce que montre la télé en ce moment : l'image et le titre du programme,
l'épisode ou la chaîne, **Lecture** ou **En pause**, l'appli, et la barre d'avancée avec le temps, qui avance seul.
La télé en direct n'a pas de durée (pas de barre) ; une appli qui ne publie que l'état et la position (Netflix, sur
la vraie télé) affiche son nom et sa bannière, l'état et le temps écoulé seul, sans barre ; une appli qui n'annonce
rien n'affiche que son nom ; télé en veille : « Télé en veille : rien à l’écran. ». Ici la série mise en pause par
« À table ! », la télé en direct, un film en pause et une appli muette.

<img src="images/telephone-telecommande.png" alt="Télécommande sur le téléphone d'Alex : À l'écran, une série en pause après « À table ! » ; pavé de flèches, OK" width="260">
<img src="images/telephone-telecommande-direct.png" alt="Télécommande : À l'écran, Le Journal de 20 h sur Chaîne 2 dans Box TV, sans barre d'avancée" width="260">
<img src="images/telephone-telecommande-pause.png" alt="Télécommande : À l'écran, La Grande Traversée en pause dans Ciné Club, 1:06:02 sur 1:48:00" width="260">
<img src="images/telephone-telecommande-muet.png" alt="Télécommande : À l'écran, Vidéo+ avec sa bannière, Lecture, temps écoulé seul (6:33), sans barre d'avancée" width="260">
<img src="images/telephone-telecommande-applis.png" alt="Télécommande, onglet Applis : grille des applis de la télé" width="260">

Si le volume de la télé est fixe (son par une barre de son), les touches de volume sont grisées et une ligne
l'explique sous elles.

Quand l'heure du coucher est réglée, le **coucher de ce soir** s'affiche sous l'en-tête : heure, rappel, écran de
veille, et les gestes du parent : **Repousser +15 min**, **Annuler ce soir**, **Rétablir l'heure prévue** (ici après un
report : la télé affiche « Coucher repoussé à 20:45 »).

<img src="images/telephone-coucher.png" alt="Télécommande d'Alex : coucher de ce soir repoussé à 20:45, boutons Repousser, Annuler ce soir, Rétablir" width="260">

### Télé depuis la tablette : pause, reprise, volume, « À table ! »

Le bouton **Télé** de l'accueil ouvre un panneau : état de la télé, **Pause**, **Reprendre**, volume −, muet,
volume + et **À table !** (en jaune). Un parent reconnu commande tout de suite ; sinon le **code parent** est
demandé une fois (ici : personne n'est reconnu). Rien de personnel : ni l'appli en cours, ni le programme.

![Panneau Télé de la tablette : pause, reprise, volume, À table !](images/tablette-tele.png)

![Code parent demandé pour commander la télé](images/tablette-tele-code.png)

Télé dont le son passe par une barre de son (HDMI ARC) : volume fixe, la tablette n'offre plus que pause et
reprise, et le dit.

![Volume fixe : pause et reprise seulement](images/tablette-tele-volume-fixe.png)

Sur la télé, « À table ! » met le programme en pause et affiche le bandeau de l'appli (maquette d'après ce qu'a reçu
la fausse télé du monde fictif) :

![Maquette d'une télé en pause avec le bandeau « À table ! De la part d'Alex »](images/tele-a-table.png)

### Mode film

Pendant un film, la télé n'est plus interrompue : les messages vocaux partent sur le Google Home, et les bandeaux se
font petits et muets. Le mode s'allume tout seul avec une appli de films (Netflix, Disney+…), ou à la main par le
bouton **Mode film**, sur la télécommande du téléphone d'Alex comme dans le panneau **Télé** de la tablette ; la
ligne dessous dit s'il vient de l'appli en cours ou d'un parent. Il s'arrête en quittant l'appli, télé en veille,
par le même bouton, ou 4 h après. Réglage « Mode film automatique » dans Téléphones › Télés › Alertes sur la télé.

<img src="images/telephone-telecommande-film.png" alt="Télécommande du téléphone : bouton Mode film allumé sous « À table ! »" width="260">

![Panneau Télé de la tablette : bouton Mode film allumé](images/tablette-tele-film.png)

Un message écrit envoyé pendant le film arrive en petit en bas à gauche, à demi transparent (maquette d'après ce
qu'a reçu la fausse télé du monde fictif) :

![Maquette d'une télé pendant un film : petit bandeau « Message d'Alex » en bas à gauche](images/tele-film.png)

### Écran de veille de la télé (appli HomeHub TV)

Quand la télé passe en veille d'écran, l'appli HomeHub TV affiche la page `/ecran` de HomeHub : l'heure et la date,
la météo du moment et des trois jours suivants, le **menu du soir** (en jaune, jusqu'à 21 h) et l'**agenda**
d'aujourd'hui et de demain, de la famille et de chacun (avec le prénom). Rien de personnel ; tout l'écran se déplace un
peu chaque minute. La première touche de la télécommande la ferme.

![Écran de veille de la télé : 07:35, jeudi 5 novembre, couvert 8°, trois jours de prévision ; ce soir au menu, agenda d'aujourd'hui et de demain](images/tele-ecran-veille.png)

### Photo ou vidéo sur la télé (tout téléphone appairé)

Depuis la galerie, **Partager → HomeHub** ouvre **Montrer sur la télé** : l'aperçu de la photo (ici un dessin inventé
du monde fictif) et sa taille, les télés avec leur état (la seule allumée est choisie d'avance), puis le gros bouton
**Montrer sur Télé du salon**. Le compte rendu « Photo affichée sur Télé du salon » arrive dès que la télé l'affiche.

<img src="images/telephone-tele-partage.png" alt="Page Montrer sur la télé sur le téléphone de Léa : aperçu de la photo, Télé du salon allumée, bouton Montrer sur Télé du salon" width="260">
<img src="images/telephone-tele-partage-envoye.png" alt="Même page après l'envoi : Photo affichée sur Télé du salon" width="260">

Sur la télé (**maquette** dessinée comme l'appli HomeHub TV), la photo occupe tout l'écran, sur fond noir, avec le
bandeau « Photo de Léa » qui s'efface après quelques secondes. Retour à la télécommande la ferme ; sinon elle s'en va
au bout d'une minute. Une vidéo se lit de même, le programme en pause.

![Maquette d'une télé : la photo partagée en plein écran, bandeau « Photo de Léa » en haut à gauche](images/tele-appli-photo.png)

### Vidéo YouTube sur la tablette (tout téléphone appairé)

Dans l'appli YouTube, **Partager → HomeHub** ouvre **Vidéo YouTube** : le lien est reconnu dans le texte partagé
(`youtu.be/…?si=…&t=95`, ici) avant l'import de recette, avec son instant de départ. **Lire sur la tablette** l'envoie :
« Envoyé sur la tablette ».

<img src="images/telephone-video-partage.png" alt="Page Vidéo YouTube sur le téléphone de Léa : vidéo partagée depuis YouTube, à partir de 1 min 35 s, bouton Lire sur la tablette" width="260">
<img src="images/telephone-video-envoyee.png" alt="Même page après l'envoi : Envoyé sur la tablette" width="260">

La tablette la lance toute seule, **en grand** : tout l'écran, moins la barre HomeHub « Vidéo envoyée par Léa » avec
Réduire, Pause et Fermer (le lecteur YouTube est remplacé par une fausse vidéo dans le monde fictif).

![Tablette : la vidéo en grand, barre du bas avec Vidéo envoyée par Léa, Réduire, Pause et Fermer](images/tablette-video-grand.png)

**Réduite**, c'est une vignette de 400 px, ici sur l'accueil, que l'on déplace en la tirant par sa barre (poignée à
gauche) ; elle se range dans le coin le plus proche. Agrandir, Pause, Fermer à droite. La lecture continue d'un écran à
l'autre.

![Tablette : l'accueil avec la vidéo en vignette en bas à droite, barre avec poignée, Agrandir, Pause et Fermer](images/tablette-video-vignette.png)

### Vie scolaire sur le téléphone d'un parent

En tête de l'onglet Agenda ; la toucher ouvre le détail.

<img src="images/telephone-agenda-parent.png" alt="Agenda du téléphone d'Alex avec la vie scolaire" width="260">
<img src="images/telephone-vie-scolaire.png" alt="Détail de la vie scolaire sur le téléphone" width="260">

### Stock du téléphone

« Ce qu'il reste à la maison », en haut de l'onglet Courses : pour le voir au magasin. Recherche, produits en stock
ou épuisés, ± 1 et « Épuisé » sur chaque produit ; ni heure ni auteur dans la liste, ils restent dans la fiche du produit ; plus bas, les
contenants en lecture seule. Les dates de péremption s'y voient (pastille courte, filtre « À consommer »).

| Stock | À consommer | Produit sans code-barres |
|---|---|---|
| <img src="images/telephone-stock.png" alt="Stock du téléphone" width="260"> | <img src="images/telephone-stock-a-consommer.png" alt="Stock du téléphone : à consommer" width="260"> | <img src="images/telephone-stock-sans-code-barres.png" alt="Fiche des pommes du marché" width="260"> |

Le bouton + ajoute un produit sans code-barres, comme sur la tablette. Sa fiche (ici des pommes du marché, 1,2 kg)
dit d'où il vient, se met à jour avec **Modifier la quantité** (« il reste 800 g », racheté) et garde l'historique.

### Sport

Onglet Sport, pour un adulte qui a un programme (Alex) : la prochaine séance (palier, rythme, durée, les six
exercices, avec leur vignette), un changement d'exercice proposé, la semaine (cardio, tour de taille et sa courbe),
l'historique ; la fiche d'un exercice (animation, consignes, muscles sur la silhouette, erreurs fréquentes, autres
versions) ; la fin de séance (ressenti global,
puis difficulté, gêne, répétitions et note par exercice).

| Prochaine séance | Fiche d'un exercice | Fin de séance |
|---|---|---|
| ![Sport](images/telephone-sport.png) | ![Exercice](images/telephone-sport-exercice.png) | ![Fin de séance](images/telephone-sport-seance.png) |

Fiche d'un exercice qui a une vidéo de la maison (ici une vidéo factice) : elle remplace le bonhomme, en boucle et
muette, avec Pause et Ralenti.

![Fiche avec une vidéo](images/telephone-sport-exercice-video.png)

Prochaine séance ci-dessus : palier 2 choisi lundi, en deux temps ; dans la séance 3, pas encore faite, jambes, dos et gainage sont « nouveau au
palier 2 » (avec l'exercice d'avant), cardio, poussée et une jambe passent « après la prochaine bonne semaine ».
Réglages du programme cochés (élastique de tirage, sans sauts) : la séance 1 avec le rowing à l'élastique et les
jumping jacks sans saut « à la place de » Jumping jacks ; la carte des réglages, en bas de l'onglet.

| Avec les réglages | Réglages du programme |
|---|---|
| ![Réglages appliqués](images/telephone-sport-reglages.png) | ![Réglages](images/telephone-sport-reglages-carte.png) |

Statistiques (lien sous l'historique), sur six semaines de séances fictives : le résumé et les séances par semaine
(toucher une barre ou un point affiche sa valeur dessous), le temps d'effort et le ressenti moyen, chaque exercice
avec la courbe de ses répétitions.

| Résumé | Progression | Par exercice |
|---|---|---|
| ![Statistiques](images/telephone-sport-stats.png) | ![Progression](images/telephone-sport-stats-progression.png) | ![Par exercice](images/telephone-sport-stats-exercices.png) |

Séance sur la télé : **Lancer sur Télé du salon** (sous la prochaine séance) ouvre la séance guidée sur la télé, et
l'onglet devient son pilotage (étape, compte à rebours, Pause, Suivant, Arrêter). Ici, séance 3, premier tour,
troisième exercice. La télé (page de l'appli HomeHub TV) ne montre que la séance en cours : ni prénom, ni numéro de
séance, ni palier, ni historique. À la fin, elle s'efface et le téléphone ouvre la fin de séance.

<img src="images/telephone-sport-tele.png" alt="Onglet Sport du téléphone d'Alex : séance 3 sur la Télé du salon, Dips chaise genoux pliés, 32 s, boutons Pause, Suivant, Arrêter" width="260">

![Page de la télé : Tour 1/4, exercice 3/6, Dips chaise genoux pliés, compte à rebours 28, animation du bonhomme sur une chaise](images/tele-sport.png)

### Scanner du téléphone

Bouton code-barres de l'onglet Courses. L'aperçu tient en un bandeau en haut ; le passage prend le reste de l'écran.
Du riz et du lait viennent d'être tapés (icône du clavier dans l'aperçu, qui déplie le champ du code à la main), puis
un paquet de coquillettes lu reste devant la caméra : le bandeau donne le nom, la marque et la contenance, ce qui a
été fait, et demande de le retirer (il n'est compté qu'une fois). Les scans sont au nom du profil du téléphone
(Alex) ; chaque ligne porte sa pastille de date (ici un calendrier : produits sans date d'habitude) et ses
corrections derrière ⋮ (fiche, recharge, annuler). Ensuite, le pavé de date : la crème vient d'être datée du 12/11,
les yaourts le sont du 09/11 sur le clavier 3 × 4, « Même date : 12/11 » à côté, les options rares dépliées sous
« Plus » ; Passer et Enregistrer restent fixés en bas, même quand la fenêtre défile.
Captures faites avec la fausse caméra de Chrome et un faux lecteur de codes-barres.

| Scanner | Pavé de date |
|---|---|
| <img src="images/telephone-scanner.png" alt="Scanner du téléphone, aperçu en bandeau et passage" width="260"> | <img src="images/telephone-scanner-date.png" alt="Pavé de date du téléphone, Enregistrer fixé en bas" width="260"> |

Le QR d'une affichette « Poubelle · tri » présenté au scanner ouvert en mode Ranger : un bip, le scanner passe en
mode Jeté / épuisé et le bandeau le dit. Le QR « Frigo · placard » ramène en mode Ranger. Un QR qui ne mène pas au
scanner de ce HomeHub est ignoré, jamais ouvert. Ouvert par l'appareil photo du téléphone, le même QR lance le
scanner directement dans son mode (`/m/scanner?mode=ranger` ou `?mode=jete`).

<img src="images/telephone-scanner-mode.png" alt="Scanner du téléphone, passé en mode Jeté / épuisé par le QR d'une affichette" width="260">

### Affichettes du scanner (à imprimer)

Page A4 de quatre affichettes à scotcher sur le frigo et la poubelle, avec un QR code qui ouvre ce scanner
en mode Ranger (frigo) ou Jeté / épuisé (poubelle) (`npm run affichettes`, voir le README). Aperçu fait avec l'adresse fictive `https://homehub.example`
(`npm run affichettes -- --apercu docs/images/affichettes-scan.png`), pas par `docs:captures`.

<img src="images/affichettes-scan.png" alt="Affichettes du scanner" width="420">

### Recettes du téléphone

Onglet Recettes : le carnet en liste, la fiche en une colonne, notre version à modifier (ici par Léa, qui a ajouté
les galettes : chaque ligne d'ingrédient analysée, « Ajuster » pour corriger quantité, unité ou nom, « corrigé » quand
c'est fait). Les groupes se gèrent sur place : le titre d'un groupe se renomme (le nom d'un autre groupe les
réunit), ↑ le monte, × le retire (ses lignes rejoignent le groupe d'avant) ; chaque ligne choisit son groupe, une ligne
qui monte au-delà du premier rang de son groupe passe dans celui d'avant, et « Groupe » en crée un nouveau, où vont
aussi les lignes ajoutées. Une page partagée sans recette lisible (un billet de blog) propose la saisie à la main,
lien gardé ; un
lien partagé peut aussi aller sur une liste. Les notes des galettes vues par Léa : la sienne se résout, se modifie ou
se retire ; celle d'Alex se lit seulement ; la note résolue, dépliée, se rouvre.

<img src="images/telephone-recette-notes.png" alt="Notes de la famille sur une recette" width="260"> <img src="images/telephone-recette-groupes.png" alt="Groupes des étapes dans notre version" width="260">

| Carnet | Fiche | Notre version | Lien partagé |
|---|---|---|---|
| ![Carnet](images/telephone-recettes.png) | ![Fiche](images/telephone-recette.png) | ![Notre version](images/telephone-recette-modifier.png) | ![Lien partagé](images/telephone-recette-partage.png) |

Quand le site refuse la lecture par HomeHub, l'import le dit et propose de passer par le navigateur : **Coller le
texte** de la page, ou envoyer la **page enregistrée** (`.mhtml`). Ici, le texte copié d'une page entière (menu, notes,
publicité, « Vous aimerez aussi », commentaires) partagé vers HomeHub : l'aperçu dit ce qui a été compris (titre,
4 personnes, temps, 8 ingrédients, 4 étapes, lien de la page) et tout se corrige avant « Enregistrer ».

| Site qui refuse | Aperçu d'un texte collé |
|---|---|
| ![Site qui refuse la lecture](images/telephone-recette-refus.png) | ![Aperçu d'un texte collé](images/telephone-recette-texte.png) |

### Menu du téléphone

Depuis les onglets Courses et Recettes : le menu en une colonne, puis ses courses. Un parent ajoute une recette (nombre
de personnes, jour), la règle ou la retire d'un geste (croix, « Annuler » quelques secondes) ; un enfant le voit sans le
modifier : « À vérifier au placard » s'affiche, sans les boutons. « Stock » propose de relier un produit à un
ingrédient : deviné d'après le nom, les catégories Open Food Facts et la contenance, confirmé une fois, puis retenu (la
boîte « Miettes au naturel » est proposée pour le thon « d'après sa catégorie Open Food Facts », jamais reliée
d'office) ; « S'utilise en plusieurs fois »
est deviné (« deviné ») et se change d'une case. Sur la liste de courses, la ligne du gruyère dit « À vérifier : paquet
peut-être entamé ». Les frais d'un repas tardif attendent « À acheter plus tard », dans le menu comme en bas de la
liste de courses, par jour d'achat (« Demain », « Dimanche 8 »), avec « Acheter maintenant » pour un parent.


| Menu | Ajouter une recette | Stock et ingrédients |
|---|---|---|
| ![Menu](images/telephone-menu.png) | ![Ajouter une recette](images/telephone-menu-ajout.png) | ![Stock et ingrédients](images/telephone-menu-stock.png) |

| Proposition d'après la catégorie |
|---|
| ![Thon proposé d'après sa catégorie](images/telephone-menu-stock-categorie.png) |

<img src="images/telephone-menu-placard.png" width="260" alt="À vérifier au placard, vu par un enfant"> <img src="images/telephone-courses-verifier.png" width="260" alt="Liste de courses : gruyère à vérifier, arrondi au paquet">

<img src="images/telephone-menu-plus-tard.png" width="260" alt="Menu de la semaine prochaine : frais à acheter plus tard"> <img src="images/telephone-courses-plus-tard.png" width="260" alt="Liste de courses : à acheter plus tard, par jour">

« J'ai cuisiné », en bas de la fiche d'une recette, ouvre le même panneau en plein écran (réponses proposées en
contour, rien de choisi) ; dans le menu, le repas noté cuisiné porte sa marque et « Annuler ».

<img src="images/telephone-cuisine-decompte.png" width="260" alt="J'ai cuisiné, depuis la fiche du téléphone"> <img src="images/telephone-menu-cuisine.png" width="260" alt="Menu du téléphone : pâtes au thon notées cuisinées">

### Drive du téléphone

Bouton « Drive » de l'onglet Courses : un parent choisit l'enseigne (Courses U) et le magasin de retrait. Le chariot
d'un article ouvre « Produit chez Courses U » : le produit retenu pour le gruyère (contenance, code-barres, « 1 ×
200 g pour 160 g »), un secours (le grand paquet) qu'on peut prendre à sa place mais jamais pris d'office, et le lien
d'une autre fiche à coller. Partager une fiche depuis l'appli de l'enseigne propose « Relier à un article de la liste »
; l'article choisi, la fiche est lue une fois (nom, contenance, code-barres) et se corrige avant d'être retenue. Quand
le site refuse la lecture, rien n'est contourné : on saisit le produit, ou on le reprend du stock (« Au stock : Lait
demi-écrémé · 1 L »).

| Réglages | Produit retenu | Fiche partagée |
|---|---|---|
| ![Réglages du drive](images/telephone-drive-reglages.png) | ![Produit retenu et secours](images/telephone-drive-produit.png) | ![Relier à un article](images/telephone-drive-partage.png) |

| Fiche lue | Site qui refuse la lecture |
|---|---|
| ![Fiche lue](images/telephone-drive-fiche.png) | ![Site qui refuse la lecture](images/telephone-drive-refus.png) |

**Remplir le panier** (bouton des courses) : les articles dans l'ordre des rayons, chacun avec son produit retenu, le
nombre de paquets et « Fiche » ; on coche à mesure qu'on remplit le panier dans l'appli de l'enseigne. Les oignons se
comptent en pièces et le filet pèse 1 kg : HomeHub demande une fois combien de pièces il contient. Le
récapitulatif dit ce qui part au drive (la lessive, déjà cochée), ce qui reste à mettre au panier et ce qui s'achète
ailleurs, avec le prix vu par l'extension sur la fiche de la lessive et le total indicatif. Dans la liste, la lessive
est passée dans « Au drive », pas encore cochée comme achetée. L'onglet « Extension » copie le panier pour
l'extension « Remplir le panier » (les articles qui ont un produit retenu et ne sont pas encore cochés) et reçoit son
compte rendu.

| Remplir le panier | Récapitulatif | Au drive dans la liste |
|---|---|---|
| ![Remplir le panier](images/telephone-drive-panier.png) | ![Récapitulatif du panier](images/telephone-drive-recap.png) | ![Article au drive](images/telephone-drive-marque.png) |

<img src="images/telephone-drive-extension.png" width="260" alt="Onglet Extension : copier le panier, recoller le compte rendu">

**Introuvable ou en rupture** : le compte rendu de l'extension a dit le gruyère indisponible au magasin. Dans
« Remplir le panier », il ne part plus au panier : HomeHub propose son secours (« Remplacer par… » le paquet de
500 g, pour ce panier seulement), un autre produit par sa fiche, ou « De retour en rayon » ; rien n'est choisi
d'office. Un produit à mettre au panier peut aussi être signalé à la main (« Introuvable ? »). Sa fiche produit le
dit aussi (« Remplacer pour ce panier », « Le retenir à la place », et la trace « Introuvable ou en rupture le… »,
capture « Produit retenu et secours » plus haut). Dans la liste classique, le gruyère reste dans son rayon, signalé
« à remplacer ».

| Rupture dans Remplir le panier | Signalé dans la liste |
|---|---|
| ![Gruyère en rupture, secours proposé](images/telephone-drive-rupture.png) | ![Gruyère à remplacer dans la liste](images/telephone-drive-rupture-liste.png) |

### Extension « Remplir le panier » (ordinateur)

Sur une fausse fiche du monde fictif (allure neutre « Drive d'exemple », servie à l'adresse des fiches Courses U sans
jamais appeler le vrai site, `npm run extension:check`). Pendant le remplissage, un bandeau en bas de la page dit
où on en est (ici le gruyère vient d'être ajouté en deux paquets, la lessive suit), avec « Arrêter ». À la fin, le
panier du site contient les produits et le bandeau résume (un produit indisponible a été passé, le thon était déjà
au panier ; HomeHub le signalera « à remplacer »). Au premier captcha, l'extension s'arrête et le dit ; la personne finit à la main. Le panneau de
l'extension liste ce qui est parti et propose le compte rendu à recoller dans HomeHub.

![Remplissage en cours](images/ordinateur-extension-ajout.png)

| Panier rempli | Arrêt au captcha |
|---|---|
| ![Panier rempli](images/ordinateur-extension-fini.png) | ![Arrêt au captcha](images/ordinateur-extension-arret.png) |

<img src="images/ordinateur-extension-panneau.png" width="300" alt="Panneau de l'extension : compte rendu à copier">

## Non capturés

- **Visages** : demande la caméra de la tablette. Un profil aux prises anormalement semblables y est signalé
  « prises anormales » (à effacer et refaire) ; le diagnostic indique le moteur de calcul (`faces.backend`).
- **Veille**, **minuteur qui sonne**, **sélecteur de durée**, **QR code d'appairage** : écrans passagers, à ajouter
  si besoin.
