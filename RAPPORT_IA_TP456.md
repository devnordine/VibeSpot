# Rapport d'usage de l'IA - TP4 / TP5 / TP6 (VibeSpot)

## Informations générales
- **Projet :** VibeSpot, découverte de lieux selon l'humeur (Angular 22, Express, MongoDB Atlas).
- **Phase 2 : Projet en autonomie (TP4 / TP5 / TP6).** Binôme :
  - **Partie A - PISTONE Noa :** *Spots & Cartographie* (recherche, carte, création de spot, fiche détaillée).
  - **Partie B - BRAHMIA Noureddine :** *Réseau social, contrôle d'accès granulaire (ACL), partage de lieux et listes collaboratives*.
- **Git :** une branche chacun (`devnoa`, `devnoureddine`), fusionnées ensuite dans `main`.
- **Organisation du rapport :** une partie par grande mission du plan d'exécution ; dans chacune, les missions de la partie A puis celles de la partie B. Chaque section indique qui l'a faite.
- **Modèle utilisé :** Claude Opus 5.5 avec Claude Code (extension VS Code).
- **Pourquoi ce modèle :** il lit tout le dépôt avant de coder, suit les consignes des `CLAUDE.md` et lance lui-même le build et les tests.

> Le `backend/.env` n'était pas sur ma machine pendant mes missions 1 et 2 : pour les captures de l'appli, j'ai utilisé une petite fausse API locale qui respecte `API_CONTRACT.md`.

---

# Mission 1 - Socle : modèles, services et contrôle d'accès

## Mission 1.1 (Partie A) - Analyse du backend, modèles TypeScript et SpotService

**Fait par : PISTONE Noa**

### 1. Objectif
Comprendre l'API Spots écrite par mon binôme, puis créer les modèles TypeScript et le `SpotService` (appels HTTP + état de la recherche avec des Signals).

### 2. Prompts principaux
> « Avant toute modification, analyse le backend VibeSpot (`backend/src/app.js`, `backend/src/models/Spot.js`) et `API_CONTRACT.md`. Liste les routes `/api/spots*` avec leurs paramètres réels (`mood`, `category`, `budget`, `search`, `lat`, `lng`, `maxDistance` en mètres, `sort=popular|recent|rating`, `page`, `limit`), le format renvoyé par `toPublic()` et le format `Page<Spot>`. Repère dans `frontend-starter` ce qui relève de l'ancien domaine audio (`tracks-page`, `TrackService`, `Track`) et propose un plan de migration en petites étapes, sans encore écrire de code. »

> « Crée `src/app/shared/models/spot.model.ts` avec des types stricts correspondant exactement au `toPublic()` du backend : `Spot`, `SpotPhoto`, `Review`, `SpotMarker`, les unions `Mood`, `Category`, `Budget = 1 | 2 | 3`, `Affluence`, et une interface `SpotFilters`. Puis crée `SpotService` avec `inject(HttpClient)` : un état réactif `signal<Spot[]>`, `filters = signal<SpotFilters>`, `loading`, `error`, `page`, `pages`, et des `computed()` dérivés (par exemple `hasResults`). Ajoute les méthodes `list(filters)`, `map(filters)`, `trending(limit)`, `getById(id)`, `create(formData)` et `addPhoto(id, file)`. Construis les query params avec `HttpParams` en n'envoyant que les filtres définis. N'utilise ni `any`, ni constructeur, ni `console.log`. »

### 3. Plan proposé par l'agent
1. Lister les vraies routes et le format d'un Spot avant de coder.
2. `MOODS` et `CATEGORIES` en `as const` pour en déduire les types.
3. Signals privés exposés avec `asReadonly()`, `computed()` (`hasResults`, `hasNextPage`...), `load()` qui annule la requête précédente.
4. Rayon saisi en km, converti en `maxDistance` (mètres) seulement si on connaît la position.

### 4. Vérifications réalisées
- Comparaison du code Express avec `API_CONTRACT.md`.
- Build sans erreur de type.

### 5. Erreurs, interrogations et arbitrages techniques
- **Écarts avec le PDF :** les humeurs (*Focus, Chill...*) et `sort=trending` n'existent pas dans le backend. On suit le backend.
- **Bug backend trouvé :** avec `lat`/`lng`, `$nearSphere` était passé à `countDocuments`, ce qui donne une erreur 500. Corrigé au moment de la fusion (voir section Intégration).
- **Signal `spots` public et modifiable (comme dans le PDF) :** refusé, n'importe quel composant pourrait changer la liste.

### 6. Fichiers effectivement créés
- `frontend-starter/src/app/shared/models/spot.model.ts`
- `frontend-starter/src/app/shared/services/spot.service.ts`

### 7. Preuve de fonctionnement
Voir les tests de la Mission 1.2.

### 8. Ce que je sais expliquer sans l'agent
- Annuler la requête précédente évite qu'une vieille réponse arrive après la nouvelle et l'écrase (si on tape vite).
- `$nearSphere` trie par distance, donc MongoDB l'interdit dans un comptage. `$geoWithin` vérifie juste qu'un point est dans une zone.

---

## Mission 1.2 (Partie A) - Routes VibeSpot, suppression de l'audio et tests du SpotService

**Fait par : PISTONE Noa**

### 1. Objectif
Passer de *Guitar Practice Cloud* à VibeSpot (routes, navigation), supprimer le code audio, et tester le `SpotService`.

### 2. Prompts principaux
> « Remplace la route `/tracks` par les vues VibeSpot de ma partie : `/explore` (accueil, redirection par défaut) et `/spots/:id`, en lazy loading avec `loadComponent`. Ajoute aussi des emplacements pour `/social`, `/lists` et `/profile`, qui seront faits par mon binôme. Protège-les avec `authGuard`. Mets à jour la barre de navigation de `app.html` avec `routerLinkActive`. Supprime proprement `tracks-page`, `TrackService` et leurs tests sans casser le build, puis vérifie que `authInterceptor` reste inchangé. »

> « Écris `spot.service.spec.ts` avec `TestBed`, `provideHttpClient()` et `provideHttpClientTesting()`, compatible avec Vitest (`toBe(true)`, pas `toBeTrue()`). Les tests doivent couvrir : `list()` transmet uniquement les filtres renseignés, avec `maxDistance` converti de km en mètres ; `getById()` appelle `GET /api/spots/:id` ; `create()` envoie un `FormData` en `POST` ; les signals `loading` et `error` changent correctement en cas de succès et d'erreur HTTP. Termine par `httpMock.verify()`. »

### 3. Plan proposé par l'agent
1. Routes en `loadComponent`, `withComponentInputBinding()` pour lire l'`id` de la route dans un `input()`.
2. Page provisoire pour `/social` et `/lists` en attendant la partie B.
3. Suppression de `tracks-page`, `TrackService`, `Track`.
4. 7 tests du service (filtres vides, rayon, `getById`, `create`, `load` succès/erreur, annulation).

### 4. Vérifications réalisées
- Plus aucune référence à `tracks` dans `src/`.
- 9 tests sur 9 au vert (7 + 2 de l'intercepteur) et build OK.

### 5. Erreurs, interrogations et arbitrages techniques
- **Pas de `social-page` / `lists-page` vides :** pour éviter des conflits avec la branche de mon binôme.
- **Arborescence `core/` + `features/` du PDF non appliquée :** le `CLAUDE.md` demande de garder `shared/`.
- **Tests :** imports Vitest à la place des `declare function` de l'ancien test, et pas de `toBeTrue()` (problème déjà eu au TP3).

### 6. Fichiers effectivement modifiés
- `routes.ts`, `main.ts`, `index.html`, `app.*`, `login-page.ts`, `auth.interceptor.spec.ts`
- Créés : `explore-page/*`, `spot-detail-page/*`, `spot.service.spec.ts`
- Supprimés : `tracks-page/*`, `track.service.ts` (+ spec), `track.model.ts`

### 7. Preuve de fonctionnement
![Tests SpotService](livrables/TP4/capture_ecran_TP4/capture_M1_tests_spot_service.png)

### 8. Ce que je sais expliquer sans l'agent
- Avec le lazy loading, le code d'une page n'est téléchargé que quand on y va.
- `httpMock.verify()` fait échouer le test si une requête part sans être attendue.

---

## Mission 1.1 (Partie B) - Architecture Backend Social, Partage Sécurisé & Listes Collaboratives

**Fait par : BRAHMIA Noureddine**

### 1. Objectif
Faire évoluer le socle backend Express/Mongoose vers l'application **VibeSpot** en implémentant la gestion complète des relations d'amitié, le contrôle d'accès granulaire sur les lieux (`PUBLIC`, `FRIENDS`, `PRIVATE` avec liste `sharedWith`), la révocation d'accès en un clic ou en cascade lors du retrait d'un ami, le fil d'activité social (`/api/feed`) et les listes collaboratives réordonnables.

### 2. Prompt principal
> « Lis backend/best-practices.md et API_CONTRACT.md. Pour le périmètre Personne B (Social, Partage & Listes) de VibeSpot, analyse et implémente les évolutions backend suivantes en conservant la compatibilité avec la base MongoDB partagée et le middleware JWT (req.auth.sub) :
> 1. Modèles Mongoose : étendre User.js (friends, friendRequests), Spot.js (visibility, sharedWith) et CustomList.js (collaborators).
> 2. Routes Amis & Révocation en cascade : recherche d'utilisateurs avec statut relationnel, envoi/acceptation/refus d'invitations, suppression d'ami avec purge automatique de sharedWith et collaborators.
> 3. Contrôle d'accès (ACL) & Fil d'activité : route PATCH /api/spots/:id/share pour gérer ou stopper le partage, sécurisation des routes GET /api/spots et GET /api/spots/:id (renvoi 403 Forbidden si privé non autorisé), et route GET /api/feed.
> 4. Extensions Listes Collaboratives : ajout de PUT /api/lists/:id et PUT /api/lists/:id/reorder pour le Drag & Drop. »

### 3. Plan proposé par l'agent
1. **Évolution des schémas Mongoose :** Ajout de `friends` et `friendRequests` dans `User.js`, de `visibility` (`default: "PUBLIC"`) et `sharedWith` dans `Spot.js`, et de `collaborators` dans `CustomList.js`.
2. **Helpers de sécurité ACL :** Création de `buildSpotAccessFilter()` pour filtrer les requêtes MongoDB selon l'identité du demandeur (`optionalAuth`) et de `canAccessSpot()` pour bloquer l'accès direct aux spots privés non partagés (`403 Forbidden`).
3. **Endpoints d'amitié et purge en cascade :** Implémentation de `/api/users/search`, `/api/friends`, `/api/friends/request/:userId`, `/api/friends/respond/:requestId` et `DELETE /api/friends/:friendId` exécutant en parallèle le retrait symétrique d'amitié et la purge de `Spot.sharedWith` et `CustomList.collaborators`.
4. **Partage granulaire & Fil social :** Ajout de `PATCH /api/spots/:id/share` (réservé au propriétaire `spot.createdBy === req.auth.sub`) et de `GET /api/feed` agrégeant les créations de spots, avis et listes des amis.

### 4. Vérifications réalisées
- Synchronisation de la branche de travail (`devnoureddine`) avec `main` pour récupérer les modèles de base `Spot.js` et `CustomList.js`.
- Démarrage conjoint du serveur Express et du client Angular sans erreur de syntaxe ni de connexion à la base MongoDB Atlas partagée.
- Vérification de la rétrocompatibilité des spots existants grâce à la valeur par défaut `"PUBLIC"` sur le champ `visibility`.

### 5. Erreurs, interrogations et arbitrages techniques
- **Interrogation sur la base MongoDB partagée :** Comment ne pas casser l'affichage de Personne A sur les spots déjà créés en base ? Arbitrage : inclusion systématique de `{ visibility: { $exists: false } }` dans `buildSpotAccessFilter()`.
- **Collision d'opérateurs MongoDB `$or` :** La route `GET /api/spots` utilisait déjà `filter.$or` pour la recherche textuelle (`?search=`). Pour éviter que le filtre ACL n'écrase la recherche, les deux conditions ont été encapsulées dans un tableau `filter.$and`.
- **Harmonisation du payload JWT :** Utilisation stricte de `req.auth.sub` (et non `req.user.id`) et validation systématique des paramètres via `mongoose.isValidObjectId()`.

### 6. Fichiers effectivement modifiés
- `backend/src/models/User.js`
- `backend/src/models/Spot.js`
- `backend/src/models/CustomList.js`
- `backend/src/app.js`
- `API_CONTRACT.md`

### 7. Preuve de fonctionnement
- Contrôle d'accès ACL en action : révocation du partage d'un lieu privé (`PATCH /api/spots/:id/share`) et blocage immédiat (`403 Forbidden`) côté utilisateur révoqué :
  ![Révocation d'accès ACL et refus 403 Forbidden](livrables/TP4-5-6/Capture_ecran/capture_revocation_403.png)

### 8. Ce que je sais expliquer sans l'agent
- **Pourquoi le filtrage ACL doit être fait dans la requête MongoDB (`buildSpotAccessFilter`) et pas en JavaScript après coup :** Filtrer en mémoire casserait la pagination serveur (`page`, `limit`, `total`) car `countDocuments()` renverrait un total incluant des spots privés invisibles pour l'utilisateur.
- **Intégrité référentielle lors de la suppression d'un ami :** Retirer un utilisateur de `User.friends` ne suffit pas ; il faut purger simultanément `Spot.sharedWith` et `CustomList.collaborators` pour éviter qu'un ancien ami conserve un accès résiduel à des contenus privés.

---

## Mission 1.2 (Partie B) - Modèles TypeScript, Services Angular réactifs (Signals) & Tests Unitaires

**Fait par : BRAHMIA Noureddine**

### 1. Objectif
Implémenter la couche d'accès aux données et de gestion d'état réactive côté frontend Angular pour le périmètre Social, Partage et Listes (`SocialService` et `ListService`) en utilisant `inject()`, les `Signals` (`signal`, `computed`, `asReadonly()`), tout en validant chaque flux métier par des tests unitaires isolés sous Vitest (`HttpTestingController`).

### 2. Prompt principal
> « Lis frontend-starter/best-practices.md et API_CONTRACT.md. Pour le périmètre Personne B (Social, Partage & Listes) de VibeSpot, implémente la couche modèles, services réactifs et tests unitaires côté Angular (syntaxe moderne Angular +18, Signals, inject(), sans modifier routes.ts ni tracks-page) :
> 1. Modèles TypeScript (`src/app/shared/models/`) : `friend.model.ts` et `custom-list.model.ts`.
> 2. Services Angular avec Signals (`src/app/shared/services/`) : `SocialService` (amis, invitations, recherche, fil d'activité, partage/révocation sur un spot) et `ListService` (CRUD listes collaboratives, ajout/retrait de spots, réordonnancement).
> 3. Tests unitaires isolés (Vitest + HttpTestingController, avec assertions standard `toBe(true)` / `toBe(false)`) : `social.service.spec.ts` et `list.service.spec.ts`. »

### 3. Plan proposé par l'agent
1. **Typage fort des contrats d'interface :** Création de `friend.model.ts` (`FriendUser`, `UserSearchResult`, `FriendRequest`, `FeedItem`, `SpotSharePayload`) et `custom-list.model.ts` (`CustomList`, `ListCollaborator`, `ListSpotSummary`).
2. **Encapsulation réactive dans les services :** Exposition de signaux en lecture seule (`asReadonly()`) et de valeurs dérivées (`computed()` pour `pendingRequestsCount`, `friendsCount`, `listsCount`) dans `SocialService` et `ListService`.
3. **Synchronisation optimiste / post-requête :** Mise à jour immédiate des signaux locaux après chaque mutation HTTP (`sendFriendRequest`, `respondToRequest`, `removeFriend`, `reorderSpots`).
4. **Tests unitaires déterministes :** Écriture de 4 tests dans `social.service.spec.ts` et 3 tests dans `list.service.spec.ts` via `provideHttpClientTesting()`.

### 4. Vérifications réalisées
- Exécution de `npm test -- --watch=false` : **4 fichiers de tests validés (11/11 tests réussis)** incluant les tests historiques (`track.service.spec.ts`, `auth.interceptor.spec.ts`) et les nouveaux tests sociaux/listes.
- Exécution de `npm run build` : compilation de production réussie sans erreur ni avertissement de typage TypeScript.

### 5. Erreurs, interrogations et arbitrages techniques
- **Découplage vis-à-vis de la branche de Personne A :** Comme Personne A définit `spot.model.ts` en parallèle sur sa branche, des types légers dédiés (`SpotVisibility`, `SharedSpotResult`, `ListSpotSummary`) ont été créés dans `friend.model.ts` et `custom-list.model.ts` afin de garantir une compilation immédiate et sans conflit de fusion.
- **Compatibilité Vitest / Chai :** Utilisation stricte des assertions `toBe(true)` / `toBe(false)` plutôt que `toBeTrue()` / `toBeFalse()` pour éviter toute erreur de propriété Chai lors de l'exécution automatisée.

### 6. Fichiers effectivement créés
- `frontend-starter/src/app/shared/models/friend.model.ts`
- `frontend-starter/src/app/shared/models/custom-list.model.ts`
- `frontend-starter/src/app/shared/services/social.service.ts`
- `frontend-starter/src/app/shared/services/list.service.ts`
- `frontend-starter/src/app/shared/services/social.service.spec.ts`
- `frontend-starter/src/app/shared/services/list.service.spec.ts`

### 7. Preuve de fonctionnement
- Exécution complète de la suite Vitest (11/11 tests au vert) et du build Angular :
  ![Tests unitaires services M1.2](livrables/TP4-5-6/Capture_ecran/capture_tests_services_m1.png)

### 8. Ce que je sais expliquer sans l'agent
- **Pourquoi utiliser `asReadonly()` sur les Signals d'un service :** Exposer directement un `WritableSignal` permettrait à n'importe quel composant de modifier l'état global (`friends.set(...)`) sans passer par les méthodes métier et les appels API du service, cassant la cohérence des données.
- **Intérêt de `computed()` :** Un signal calculé comme `pendingRequestsCount = computed(() => this._incomingRequests().length)` est mémorisé et ne se recalcule automatiquement que lorsque `_incomingRequests` change, sans abonnement manuel ni fuite mémoire.

---

# Mission 2 - Carte et recherche

## Mission 2.1 (Partie A) - Page explore : écran partagé, filtres, carte Leaflet et géolocalisation

**Fait par : PISTONE Noa**

### 1. Objectif
Construire la page d'accueil : recherche et filtres à gauche, carte à droite, cartes de spots, favoris et bouton "Autour de moi".

### 2. Prompts principaux
> « Fais évoluer `explore-page` en vue « écran partagé » : à gauche (45 %) la recherche et les résultats, à droite (55 %) un emplacement pour la carte. Sous 900 px, la carte passe au-dessus de la liste. Dans la colonne de gauche, ajoute : un champ de recherche relié à `SpotService.updateFilters()` avec un délai de 300 ms (`debounceTime` + `distinctUntilChanged` sur un `FormControl`, désabonnement avec `takeUntilDestroyed`) ; des puces d'humeur générées à partir de `MOODS` (un clic sélectionne l'humeur, un second clic la désélectionne) ; un menu de catégories généré à partir de `CATEGORIES`, un choix de budget (€ / €€ / €€€), un curseur de rayon de 1 à 50 km et un bouton « Réinitialiser » qui affiche le nombre de filtres actifs (`activeFiltersCount`). Garde la pagination et les états chargement / erreur / vide déjà présents. N'ajoute aucun style en ligne. »

> « Crée un composant standalone `spot-card` avec `input.required<Spot>()` et un `output()` `favoriteToggled`. Il affiche la photo de couverture (avec une image de remplacement si `coverPhoto` est vide), le titre, le badge de la première humeur, la note, le budget et l'affluence, plus un bouton cœur. Utilise-le dans la grille de résultats de `explore-page`. Ajoute au-dessus de la grille : un carrousel horizontal « Tendance » alimenté par `SpotService.trending(6)` ; une section « Récemment ajoutés » (`list({ sort: 'recent' }, 1, 6)`). Le bouton cœur appelle `toggleFavorite()`. Mets à jour le compteur sans recharger la liste, et bloque le bouton pendant la requête pour éviter les doubles clics. Le clic sur la carte mène à `/spots/:id`. »

> « Installe `leaflet` et `@types/leaflet` et ajoute la feuille de style de Leaflet dans `angular.json`. Dans `explore-page` : initialise la carte dans `afterNextRender` (pas dans le constructeur ni dans `ngOnInit`), centrée sur Nice, avec les tuiles OpenStreetMap et leur attribution ; affiche les marqueurs de `SpotService.map()` sous forme de `L.divIcon` dont la couleur dépend de la première humeur (pas d'icônes PNG, pour éviter le problème des images Leaflet avec le bundler) ; au clic sur un marqueur, ouvre une popup avec le titre, la note, un lien vers la fiche et un bouton « Tracer l'itinéraire » qui ouvre Google Maps en mode itinéraire vers les coordonnées du spot ; recharge les marqueurs avec un `effect()` quand l'humeur ou la catégorie change, et détruis la carte dans `ngOnDestroy`. Explique pourquoi Leaflet doit être initialisé après le rendu. »

> « Ajoute un bouton « Autour de moi » qui utilise `navigator.geolocation.getCurrentPosition`. Si l'utilisateur accepte : place un marqueur « Vous êtes ici » ; recentre la carte ; passe `lat` / `lng` à `SpotService.updateFilters()` pour activer le filtre de rayon, et dessine un cercle (`L.circle`) de la taille du rayon choisi, mis à jour quand le curseur bouge. Si l'utilisateur refuse ou que la géolocalisation n'est pas disponible, affiche un message clair et n'envoie pas `lat` / `lng`. Si l'API renvoie une erreur 500 sur la recherche par rayon (bug backend connu, pas encore corrigé par mon binôme), affiche un message compréhensible au lieu de casser la page. Le bouton itinéraire doit maintenant partir de la position de l'utilisateur quand elle est connue. »

### 3. Plan proposé par l'agent
1. Grille `45fr 55fr`, recherche avec `debounceTime(300)`, filtres générés depuis `MOODS`, `CATEGORIES`, `BUDGETS`.
2. Composant `spot-card` qui émet juste un événement : c'est la page qui appelle l'API. Favoris gardés dans un `linkedSignal`.
3. Carte dans un composant séparé `spot-map` (réutilisé ensuite dans la modale de création, et facile à remplacer dans les tests).
4. Cercle de rayon qui suit le curseur en direct, mais requête envoyée seulement 250 ms après le dernier mouvement.

### 4. Vérifications réalisées
- En tapant "ca", une seule requête `search=ca` part. Le clic sur "Calme" relance la liste et les marqueurs (`map?mood=calme`).
- Le favori envoie seulement `POST /api/spots/:id/favorite`, sans recharger la liste.
- Avec une position simulée : `lat`, `lng` et `maxDistance=2000` pour un rayon de 2 km. Avec une erreur 500, un message clair s'affiche.
- Leaflet (environ 170 kB) n'est chargé que sur la page explore.

### 5. Erreurs, interrogations et arbitrages techniques
- **Session perdue après un F5 :** `AuthService` appelait `/api/users/me` pendant sa construction, et l'intercepteur avait besoin de `AuthService` (dépendance circulaire). Corrigé avec `restoreSession()` appelé par `provideAppInitializer`.
- **Popup Leaflet :** construite avec `textContent` et pas avec une chaîne HTML, sinon un titre contenant du HTML serait exécuté (XSS).
- **Photos du backend invisibles en dev :** le proxy ne redirigeait que `/api`. Ajout de `/uploads` dans `proxy.conf.json`.

### 6. Fichiers effectivement créés / modifiés
- Créés : `spot-card/*`, `spot-map/spot-map.ts`, `shared/utils/directions.ts`
- Modifiés : `explore-page/*`, `spot.model.ts`, `spot.service.ts`, `auth.service.ts`, `main.ts`, `styles.css`, `angular.json`, `proxy.conf.json`

### 7. Preuve de fonctionnement
![Carte, filtres et popup](livrables/TP4/capture_ecran_TP4/capture_M2_carte_popup.png)
![Autour de moi (rayon 2 km)](livrables/TP4/capture_ecran_TP4/capture_M2_autour_de_moi.png)

### 8. Ce que je sais expliquer sans l'agent
- Leaflet a besoin d'un `div` déjà affiché et avec une taille, ce qui n'est pas le cas dans le constructeur ou `ngOnInit` : d'où `afterNextRender`.
- Un service ne peut pas utiliser pendant sa construction quelque chose qui dépend de lui : il faut attendre qu'il soit construit (`provideAppInitializer`).

---

## Mission 2.2 (Partie A) - Modale de création de spot et tests de la Mission 2

**Fait par : PISTONE Noa**

### 1. Objectif
Créer un spot depuis la page explore (point sur une mini-carte, jusqu'à 5 photos, progression de l'envoi) et tester les nouveaux composants.

### 2. Prompts principaux
> « Crée le composant standalone `spot-form-modal`, ouvert par un bouton flottant « + Ajouter un spot » dans `explore-page`. Il contient un formulaire réactif typé (`FormBuilder.nonNullable`) : titre (obligatoire), description, catégorie (obligatoire), humeurs (choix multiple), budget, adresse, ville ; une mini-carte Leaflet où un clic place le point et remplit `latitude` / `longitude` ; un upload de 5 photos maximum, chacune vérifiée avant l'envoi (`image/*`, moins de 5 Mo), avec des aperçus créés par `URL.createObjectURL` et révoqués à la suppression d'une photo ou à la fermeture. À l'envoi, la première photo part avec `SpotService.create()` (champ `photo`), puis les suivantes une par une avec `addPhoto()`. Affiche la progression de l'upload. Bloque le bouton pendant l'envoi et tant que le formulaire est invalide. En cas de succès : fermeture de la modale, message de confirmation et rechargement de la liste et des marqueurs. »

> « Écris les tests Vitest de la Mission 2, en bouchonnant `SpotService` et sans charger le vrai Leaflet : `spot-card` : affiche le titre et le budget, et émet `favoriteToggled` au clic sur le cœur ; `explore-page` : un clic sur une humeur appelle `updateFilters({ mood })`, et l'état vide s'affiche quand il n'y a aucun résultat ; `spot-form-modal` : refuse un fichier qui n'est pas une image ou qui dépasse 5 Mo, et garde le bouton d'envoi désactivé tant que le titre ou la catégorie manque. Lance ensuite `npx ng test --watch=false` et `npx ng build`, et corrige les erreurs sans affaiblir les tests. »

### 3. Plan proposé par l'agent
1. Réutiliser `spot-map` pour choisir le point (obligatoire, sinon le backend met le spot au centre de Nice).
2. `validatePhoto()` à part pour pouvoir la tester seule.
3. `create()` puis `concatMap(addPhoto)` pour envoyer les photos une par une. Si une photo échoue, le spot reste créé.
4. Tests : faux `SpotService` avec des signaux, et `overrideComponent` pour remplacer la carte par un composant vide (pas de Leaflet dans jsdom).

### 4. Vérifications réalisées
- Un `.txt` est refusé, les images s'affichent en aperçu. Dans Network : `POST /api/spots`, puis les `POST .../photos` l'un après l'autre.
- 25 tests sur 25 au vert (16 nouveaux) et build OK.

### 5. Erreurs, interrogations et arbitrages techniques
- **`image/*` trop large :** il laissait passer des formats que le backend refuse (SVG...). On reprend la liste exacte de `app.js` (JPEG, PNG, WebP, GIF).
- **Barre bloquée à 0 % en local :** le navigateur n'envoie presque pas d'événements de progression pour de petits fichiers. La barre avance aussi à la fin de chaque requête.
- **Avertissement NG0955 dans les tests :** notre faux `createObjectURL` renvoyait toujours la même URL. Corrigé pour en donner une différente à chaque appel, comme le vrai navigateur.

### 6. Fichiers effectivement créés
- `spot-form-modal/*` (+ spec), `spot-card.spec.ts`, `explore-page.spec.ts`, `shared/testing/spot-fixtures.ts`

### 7. Preuve de fonctionnement
![Modale de création](livrables/TP4/capture_ecran_TP4/capture_M2_modale_creation.png)
![25 tests réussis](livrables/TP4/capture_ecran_TP4/capture_M2_tests.png)

### 8. Ce que je sais expliquer sans l'agent
- `URL.createObjectURL` crée un lien local vers le fichier pour l'aperçu, il faut le libérer avec `revokeObjectURL` (comme pour l'audio au TP2).
- `concatMap` attend la fin d'une requête avant la suivante, `mergeMap` les lancerait toutes en même temps.

---

# Intégration des deux parties

## Intégration - Fusion de la partie B dans `devnoa`

**Fait par : PISTONE Noa**

### 1. Objectif
Récupérer le travail de mon binôme (`devnoureddine`) dans ma branche, gérer les conflits et vérifier que tout fonctionne ensemble.

### 2. Prompt principal
> « Vérifie sur la branche devnoureddine tout ce qui a été fait, il est censé avoir fait ces 3 missions, dis-moi un peu et on essaye de récupérer son code dans devnoa, gérer les conflits etc. »

### 3. Plan proposé par l'agent
1. Lire les commits et le diff de la branche avant de fusionner.
2. `git merge --no-commit` pour voir les conflits sans rien valider.
3. Brancher les pages `/social` et `/lists` dans `routes.ts`, puis build et tests.

### 4. Vérifications réalisées
- Seul conflit Git : `package.json` / `package-lock.json` (Leaflet de mon côté, Angular CDK du sien). Les deux dépendances gardées, lock régénéré avec `npm install`.
- 39 tests sur 39 au vert (25 + 14 de la partie B), build OK, et les 37 routes Express bien déclarées.

### 5. Erreurs, interrogations et arbitrages techniques
- **Routes supprimées par erreur :** `POST`, `PUT` et `DELETE /api/spots` avaient disparu de sa version du backend, ce qui cassait la création de spot. Rétablies depuis `main`, avec en plus le champ `visibility`.
- **Bug `$nearSphere` toujours présent :** remplacé par `$geoWithin` + `$centerSphere`, qui marche avec `countDocuments`.
- **Rien n'a été modifié dans son rapport ni dans ses captures.**

### 6. Fichiers effectivement modifiés
- `backend/src/app.js`, `API_CONTRACT.md` (champ `visibility` à la création)
- `frontend-starter/package.json`, `package-lock.json`, `routes.ts`, `spot.model.ts` (`visibility`, `sharedWith`)
- Supprimé : `placeholder-page.ts`

### 7. Preuve de fonctionnement
Tests et build au vert après la fusion (39/39).

### 8. Ce que je sais expliquer sans l'agent
- Un `package-lock.json` en conflit ne se corrige pas à la main : on garde une version, on fusionne le `package.json`, puis on régénère le lock avec `npm install`.
- `--no-commit` permet de vérifier et corriger la fusion (build, tests) avant de la valider.

---

# Mission 3 - Fiche détaillée, social et listes

## Mission 3 (Partie A) - Fiche détaillée d'un spot (`spot-detail-page`)

**Fait par : PISTONE Noa**

> À partir de cette mission, tout est testé avec le vrai backend et la vraie base Atlas. Les spots de démo ont été créés avec ma modale de création (Mission 2), ce qui a aussi testé le vrai envoi de photos.

### 1. Objectif
Construire la fiche `/spots/:id` : galerie, indicateurs, avis, ajout de photo, ajout à une liste, et y intégrer le panneau de partage de mon binôme.

### 2. Prompts principaux
> « Fais évoluer `spot-detail-page` (route `/spots/:id`, `id` reçu par `input()`) : en-tête avec titre, catégorie, adresse et badges d'humeur ; galerie photo (grande photo, miniatures cliquables, navigation clavier ← / →, visuel de remplacement sans photo) ; indicateurs : note moyenne en étoiles avec le nombre d'avis, jauge d'affluence (`faible` / `moderee` / `elevee` / `inconnue`), budget, compteur de favoris avec le bouton cœur, et lien « Tracer l'itinéraire ». Ajoute une mini-carte `spot-map` centrée sur le spot. Gère les erreurs 404 (spot introuvable) et 403 (spot privé non partagé) avec un message clair et un lien de retour vers `/explore`. »

> « Dans `spot-detail-page`, ajoute : un formulaire d'avis (note de 1 à 5 obligatoire, commentaire de 500 caractères maximum, humeur ressentie) qui appelle `SpotService.addReview()` et remplace le spot affiché par la réponse ; la liste des avis du plus récent au plus ancien, avec un bouton de suppression visible uniquement sur mes propres avis (confirmation, puis `deleteReview()`) ; un bouton « Ajouter une photo » avec la même validation que la modale de création (`validatePhoto`) et une barre de progression ; un menu « Ajouter à une liste » qui charge mes listes avec `ListService.loadLists()` et appelle `addSpotToList()`. Bloque chaque bouton pendant sa requête et affiche un message de succès ou d'erreur. »

> « Intègre le `SharePanelComponent` de mon binôme dans `spot-detail-page`, affiché seulement si je suis le créateur du spot, en lui passant `spotId`, `title`, `ownerId`, `visibility` et `sharedWith`, et mets à jour le spot affiché quand `shareUpdated` est émis. Écris ensuite les tests Vitest de la fiche, avec un faux `SpotService` et en remplaçant `spot-map` et `share-panel` par des composants vides : affichage du titre et de la galerie, message pour 404 et pour 403, envoi d'un avis avec la bonne note, bouton de suppression présent seulement sur mes avis, et panneau de partage visible uniquement pour le créateur. Lance `npx ng test --watch=false` et `npx ng build`. »

### 3. Plan proposé par l'agent
1. Galerie avec un `linkedSignal` pour l'index de la photo (revient à 0 quand on change de spot), étoiles et jauge calculées avec des `computed()`.
2. Réutilisation de ce qui existe : `spot-map` pour la mini-carte, `validatePhoto()` de la modale, `ListService` et `SharePanelComponent` de la partie B.
3. Après chaque action (avis, photo), on remplace le spot par la réponse de l'API au lieu de tout recharger.
4. 8 tests avec la carte et le panneau de partage remplacés par des composants vides.

### 4. Vérifications réalisées
- Sur la vraie base : avis 4★ publié (la note passe à 4/5), photo ajoutée et affichée directement, spot ajouté à une liste, et passage "Public" → "Amis" → "Public" avec le panneau de partage (`PATCH /api/spots/:id/share` → 200).
- Un id inexistant affiche "Spot introuvable". Le 403 est vérifié par un test (impossible à reproduire avec un seul compte).
- 47 tests sur 47 au vert (8 nouveaux) et build OK.

### 5. Erreurs, interrogations et arbitrages techniques
- **Page blanche en ouvrant directement `/spots/:id` :** il manquait `<base href="/">` dans `index.html`. Le navigateur cherchait `styles.css` et `main.js` dans `/spots/`. Ça ne se voyait pas avant car toutes les routes n'avaient qu'un niveau (`/tracks`, `/login`).
- **Listes de la partie B :** selon la route, le backend renvoie les spots d'une liste complets ou seulement leurs ids. La vérification "déjà dans la liste" gère les deux cas.
- **Humeur des avis :** c'est un texte libre côté backend, donc on affiche le libellé seulement si l'humeur est connue.

### 6. Fichiers effectivement créés / modifiés
- `spot-detail-page.{ts,html,css}` (réécrits), `spot-detail-page.spec.ts` (créé)
- `src/index.html` (`<base href="/">`)

### 7. Preuve de fonctionnement
![Fiche d'un spot (vraie base)](livrables/TP4/capture_ecran_TP4/capture_M3_fiche_spot.png)
![Panneau de partage et avis](livrables/TP4/capture_ecran_TP4/capture_M3_avis_partage.png)
![Tests de la fiche](livrables/TP4/capture_ecran_TP4/capture_M3_tests.png)

### 8. Ce que je sais expliquer sans l'agent
- `linkedSignal` garde une valeur modifiable (la photo affichée) mais la réinitialise quand sa source change (le spot).
- Le panneau de partage communique avec la fiche par `input()` / `output()` : la fiche ne sait pas comment il fonctionne, elle met juste à jour sa visibilité quand il émet `shareUpdated`.

---

## Mission 3.1 (Partie B) - Composant de Révocation d'Accès (`SharePanel`) & Page Réseau Social (`SocialPage`)

**Fait par : BRAHMIA Noureddine**

### 1. Objectif
Développer les interfaces Angular standalone du périmètre social sans toucher au routeur commun (`routes.ts`) :
1. **`SharePanelComponent`** : composant réutilisable destiné à être intégré dans la fiche détaillée d'un lieu, permettant au propriétaire de changer la visibilité (`PUBLIC`, `FRIENDS`, `PRIVATE`), de partager le lieu avec un ami et de **stopper le partage** en un clic.
2. **`SocialPageComponent`** : page communautaire complète avec onglets réactifs (*Fil d'activité*, *Mes Amis & Invitations*, *Trouver des amis* avec recherche instantanée).

### 2. Prompt principal
> « Lis frontend-starter/best-practices.md et src/styles.css. Pour le périmètre Personne B (Mission 3.1), implémente deux composants Angular standalone modernes (Angular +18, Signals, inject(), flux @if/@for/@empty, zéro style en ligne) sans modifier routes.ts :
> 1. Composant réutilisable `SharePanelComponent` : entrées via `input.required()`, événement `shareUpdated = output<SharedSpotResult>()`, contrôle strict du propriétaire, sélecteur de visibilité, ajout d'ami et bouton « Stopper le partage » appelant `SocialService.revokeSpotAccess()`.
> 2. Page réseau social `SocialPageComponent` : onglets pilotés par Signal (`'feed' | 'friends' | 'discover'`), fil d'activité chronologique, gestion des invitations reçues/envoyées, retrait d'ami avec avertissement de révocation des partages, et recherche d'utilisateurs avec `debounceTime(300)` et `distinctUntilChanged()`. »

### 3. Plan proposé par l'agent
1. **`SharePanelComponent` :** Utilisation de `input.required()` (`spotId`, `title`, `ownerId`, `visibility`, `sharedWith`) et `computed()` pour vérifier `isOwner()` et croiser `sharedWith()` avec `SocialService.friends()`.
2. **`SocialPageComponent` :** Conversion du signal `searchQuery` en flux RxJS via `toObservable()` couplé à `debounceTime(300)`, `distinctUntilChanged()`, `switchMap()` et `takeUntilDestroyed()`.
3. **Tests unitaires des composants :** Écriture de `share-panel.spec.ts` et `social-page.spec.ts` en isolant `AuthService` et `HttpClient`.

### 4. Vérifications réalisées
- Compilation de production (`npm run build`) : réussie sans erreur.
- Exécution de la suite de tests (`npm test -- --watch=false`) : **6 fichiers de tests validés (14/14 tests réussis)** incluant les scénarios de rendu conditionnel du propriétaire et de révocation de partage.

### 5. Erreurs, interrogations et arbitrages techniques
- **Erreur `Cannot read properties of undefined (reading 'getItem')` dans `share-panel.spec.ts` :** Lors de l'instanciation du composant, le vrai `AuthService` tentait d'accéder à `localStorage`, absent dans l'environnement Node/Vitest. Résolution : injection d'un bouchon (*mock*) `AuthService` basé sur des `Signals`.
- **Erreur `HttpErrorResponse: Failed to parse URL from /api/friends` dans `social-page.spec.ts` :** Les appels HTTP déclenchés dans `ngOnInit()` atteignaient le client `fetch` réel (`undici`) qui rejette les URL relatives. Résolution : ajout de `provideHttpClientTesting()` et interception des requêtes initiales via `httpMock.expectOne()`.
- **Erreur TypeScript `Cannot find name 'vi'` :** Le fichier `tsconfig.spec.json` du projet déclare les types globaux Jasmine et non Vitest. Résolution : substitution propre de `window.confirm` dans un bloc `try / finally` standard.

### 6. Fichiers effectivement créés
- `frontend-starter/src/app/components/share-panel/share-panel.ts`
- `frontend-starter/src/app/components/share-panel/share-panel.html`
- `frontend-starter/src/app/components/share-panel/share-panel.css`
- `frontend-starter/src/app/components/share-panel/share-panel.spec.ts`
- `frontend-starter/src/app/components/social-page/social-page.ts`
- `frontend-starter/src/app/components/social-page/social-page.html`
- `frontend-starter/src/app/components/social-page/social-page.css`
- `frontend-starter/src/app/components/social-page/social-page.spec.ts`

### 7. Preuve de fonctionnement
- Exécution des tests unitaires des composants `SharePanelComponent` et `SocialPageComponent` :
  ![Tests unitaires composants M3.1](livrables/TP4-5-6/Capture_ecran/capture_tests_composants_m3.png)
- Révocation depuis le composant `SharePanel` et rejet `403 Forbidden` dans l'onglet Network :
  ![Révocation SharePanel et erreur 403](livrables/TP4-5-6/Capture_ecran/capture_revocation_403.png)

### 8. Ce que je sais expliquer sans l'agent
- **Intérêt de `toObservable()` + `switchMap()` pour la barre de recherche :** `debounceTime(300)` évite d'envoyer une requête HTTP à chaque frappe clavier, et `switchMap()` annule automatiquement la requête HTTP précédente si l'utilisateur retape un caractère avant la réponse du serveur (évitant les conditions de course).
- **Découplage par `input.required()` et `output()` :** `SharePanelComponent` ne dépend pas de la page parente ; il reçoit ses données de manière typée et notifie le parent lors d'une modification de partage.

---

## Mission 3.2 (Partie B) - Listes Collaboratives Drag & Drop (`ListsPage`) & Profil Explorateur (`ProfilePage`)

**Fait par : BRAHMIA Noureddine**

### 1. Objectif
Finaliser les interfaces du périmètre social et personnel sans modifier `routes.ts` :
1. **`ListsPageComponent`** : interface maître-détail permettant de créer des carnets d'adresses publics ou privés, d'inviter des amis collaborateurs et de réordonner les étapes par glisser-déposer (`@angular/cdk/drag-drop`).
2. **`ProfilePageComponent`** : enrichissement du profil avec édition des informations et humeurs favorites (`tastes`), vitrine des badges débloqués et onglets réactifs (*Mes Spots*, *Partagés avec moi*, *Mes Favoris*, *Recommandés pour vous*).

### 2. Prompt principal
> « Lis frontend-starter/best-practices.md et src/app/components/profile-page/profile-page.ts. Pour le périmètre Personne B (Mission 3.2), implémente la page des listes collaboratives avec glisser-déposer (@angular/cdk/drag-drop) et enrichis la page de profil utilisateur (Angular +18, Signals, inject(), flux @if/@for/@empty, zéro style en ligne, sans modifier routes.ts) :
> 1. Page des listes collaboratives `ListsPageComponent` : vue maître-détail, création de liste, gestion des collaborateurs et réordonnancement des spots avec `CdkDropList` / `CdkDrag` (`moveItemInArray` + appel à `ListService.reorderSpots()`).
> 2. Enrichissement de `ProfilePageComponent` : édition nom/bio/goûts via `PUT /api/users/me`, vitrine des badges débloqués et onglets réactifs (`my-spots`, `shared-with-me`, `favorites`, `recommendations`). »

### 3. Plan proposé par l'agent
1. **Installation d'Angular CDK :** Ajout de `@angular/cdk` pour exploiter les directives natives `CdkDropList`, `CdkDrag` et `CdkDragHandle`.
2. **`ListsPageComponent` :** Séparation des droits par `computed()` (`isOwnerOfSelectedList` pour la visibilité, les collaborateurs et la suppression ; `canEditSelectedList` pour le Drag & Drop et l'ajout/retrait de spots).
3. **`ProfilePageComponent` :** Chargement dynamique des onglets via `HttpClient` et synchronisation du Signal global `AuthService.currentUser` après chaque mise à jour du profil.
4. **Tests unitaires :** Ajout de `lists-page.spec.ts` (test de `onSpotDrop` émettant `PUT /api/lists/:id/reorder`) et `profile-page.spec.ts` (test des badges et du filtre `?visibility=SHARED_WITH_ME`).

### 4. Vérifications réalisées
- Installation de `@angular/cdk` et vérification de la compilation de production (`npm run build`).
- Exécution complète de la suite Vitest (`npm test -- --watch=false`) : **8 fichiers de tests validés (18/18 tests au vert)**.

### 5. Erreurs, interrogations et arbitrages techniques
- **Synchronisation de l'état utilisateur global :** Plutôt que de dupliquer la logique de mise à jour de session, `ProfilePageComponent` appelle `PUT /api/users/me` puis déclenche `AuthService.profile()` pour actualiser le Signal `currentUser` dans toute l'application.
- **Sécurité d'édition collaborative :** Désactivation conditionnelle du glisser-déposer via `[cdkDropListDisabled]="!canEditSelectedList()"` afin qu'un visiteur consultant une liste publique ne puisse pas tenter de modifier son ordre.

### 6. Fichiers effectivement créés / modifiés
- `frontend-starter/package.json` & `frontend-starter/package-lock.json` (ajout `@angular/cdk`)
- `frontend-starter/src/app/components/lists-page/lists-page.ts`, `.html`, `.css`, `.spec.ts`
- `frontend-starter/src/app/components/profile-page/profile-page.ts`, `.html`, `.css`, `.spec.ts`

### 7. Preuve de fonctionnement
- Exécution de la suite complète Vitest (8 fichiers / 18 tests réussis) et build Angular :
  ![Tests unitaires M3.2](livrables/TP4-5-6/Capture_ecran/capture_tests_composants_m3.2.png)
- Interface des listes collaboratives (`ListsPage`) et persistance de l'ordre par glisser-déposer (`PUT /api/lists/:id/reorder`) :
  ![Listes collaboratives et Drag & Drop](livrables/TP4-5-6/Capture_ecran/capture_lists_dragdrop.png)

### 8. Ce que je sais expliquer sans l'agent
- **Fonctionnement de `moveItemInArray` + persistance serveur :** `moveItemInArray()` réorganise localement une copie du tableau des spots à partir de `event.previousIndex` et `event.currentIndex`, puis `ListService.reorderSpots()` envoie la liste ordonnée des identifiants (`spotIds`) via `PUT /api/lists/:id/reorder` pour garantir que l'ordre soit conservé pour tous les collaborateurs en base MongoDB.

---

# Mission 4 - Qualité et bilan

## Mission 4.1 (Partie A) - Couverture des tests de ma partie

**Fait par : PISTONE Noa**

### 1. Objectif
Mesurer la couverture des tests sur ma partie et ajouter des tests là où la logique n'était pas vérifiée.

### 2. Prompt principal
> « Mesure la couverture des tests avec `npx ng test --watch=false --coverage` (installe le fournisseur de couverture adapté à notre version de Vitest). Pour les fichiers de ma partie (`spot.service`, `spot-card`, `spot-map`, `explore-page`, `spot-form-modal`, `spot-detail-page`, `directions`, et `restoreSession` dans `auth.service`), repère la logique non testée et ajoute des tests utiles : envoi complet de la modale de création (photos une par une, photo en échec, erreur serveur), géolocalisation acceptée et refusée, message pour l'erreur 500, favori sans rechargement, suppression d'avis, photo refusée, ajout à une liste, et la carte Leaflet (marqueurs, popup sans HTML exécuté). Ne baisse pas l'exigence des tests existants. »

### 3. Plan proposé par l'agent
1. Installer `@vitest/coverage-v8` en version 4.1.11, comme Vitest.
2. Commencer par les petites unités (`directions`, `auth.service`, routes manquantes de `spot.service`), puis les composants.
3. Tester la vraie carte Leaflet dans jsdom au lieu de la remplacer, pour vérifier la sécurité des popups.

### 4. Vérifications réalisées
- 74 tests sur 74 au vert (27 nouveaux).
- Couverture des lignes de ma partie : `spot.service` 99 %, `spot-card` 100 %, `spot-map` 92 % (avant : 2 %), `spot-form-modal` 89 % (avant : 47 %), `auth.service` 80 % (avant : 5 %), `spot-detail-page` 78 %, `explore-page` 74 %.

### 5. Erreurs, interrogations et arbitrages techniques
- **Les fichiers `.html` sont à 0 %** dans le rapport de couverture alors que les tests les affichent : l'outil ne suit pas les templates Angular. On regarde seulement les fichiers `.ts`.
- **Le total du projet reste à 53 %** car il compte aussi la partie B. Je n'ai pas modifié ses fichiers.
- **jsdom n'a pas `ResizeObserver`** (utilisé par la carte) : on ajoute une version vide dans le test.
- Le dossier `coverage/` généré a été ajouté au `.gitignore`.

### 6. Fichiers effectivement créés / modifiés
- Créés : `directions.spec.ts`, `auth.service.spec.ts`, `spot-map.spec.ts`
- Complétés : `spot.service.spec.ts`, `spot-form-modal.spec.ts`, `explore-page.spec.ts`, `spot-detail-page.spec.ts`
- `package.json` (`@vitest/coverage-v8`), `frontend-starter/.gitignore`

### 7. Preuve de fonctionnement
![Couverture de ma partie](livrables/TP4/capture_ecran_TP4/capture_M4_couverture.png)

### 8. Ce que je sais expliquer sans l'agent
- La couverture dit quelles lignes ont été exécutées par les tests, pas si elles sont bien vérifiées : un test sans `expect` augmente la couverture sans rien prouver.
- Le test de la popup vérifie qu'un titre comme `<b id="xss">` s'affiche en texte et ne crée pas d'élément dans la page : c'est ce qui protège contre le XSS.

---

## Mission 4.2 (Partie A) - Revue de qualité, dépendances et build de production

**Fait par : PISTONE Noa**

### 1. Objectif
Vérifier que ma partie respecte les règles du projet, que les dépendances livrées n'ont pas de faille connue, et que le build de production passe sans erreur.

### 2. Prompt principal
> « Fais une revue de qualité de ma partie du frontend : cherche les `any`, les `console.log`, les styles en ligne et les abonnements ou minuteurs qui ne sont pas libérés quand on quitte une page, et corrige ce qui pose problème. Lance `npm audit` en séparant les dépendances livrées à l'utilisateur de celles qui servent seulement au développement, et corrige ce qui peut l'être sans changement de version majeure. Termine par `npx ng build`, les tests, et une vérification dans le navigateur qu'aucune page n'affiche d'erreur dans la console. »

### 3. Plan proposé par l'agent
1. Recherche automatique des points interdits dans les fichiers de ma partie.
2. `npm audit --omit=dev` pour isoler ce qui est vraiment livré, puis `npm audit fix` (sans `--force`).
3. Ouvrir chaque page dans Chrome avec la vraie base et relever les erreurs de la console.

### 4. Vérifications réalisées
- Aucun `any`, aucun style en ligne, seul `console` : le `console.error` du démarrage d'Angular (normal).
- Dépendances livrées : 0 faille après `npm audit fix`.
- Les 5 pages (`/explore`, `/spots/:id`, `/social`, `/lists`, `/profile`) se chargent sans aucune erreur dans la console.
- 74 tests au vert, build OK : 96 kB compressés au chargement initial, Leaflet chargé seulement sur les pages qui ont une carte.

### 5. Erreurs, interrogations et arbitrages techniques
- **Minuteur non libéré :** le message de confirmation de `explore-page` (4 s) n'était pas annulé si on quittait la page. Ajout de `clearTimeout` dans `DestroyRef.onDestroy`.
- **Faille `zod` (élevée)** dans une dépendance d'`@angular/forms` : corrigée par `npm audit fix` (passage en 4.6.6, sans rupture).
- **5 failles restantes** dans `vite` et `@vitest/mocker` : ce sont des outils de développement, non livrés à l'utilisateur. Les corriger demanderait de changer la version de Vitest : on ne l'a pas fait.
- **404 sur `favicon.ico` sur toutes les pages :** ajout d'une icône `favicon.svg`.

### 6. Fichiers effectivement modifiés
`explore-page.ts`, `package-lock.json`, `src/index.html`, `public/favicon.svg` (créé).

### 7. Preuve de fonctionnement
![Build de production](livrables/TP4/capture_ecran_TP4/capture_M4_build.png)

### 8. Ce que je sais expliquer sans l'agent
- Une requête HTTP d'Angular se termine toute seule après la réponse, donc pas besoin de se désabonner. Un `valueChanges` ou un `setTimeout`, lui, continue tant qu'on ne l'arrête pas.
- `npm audit --omit=dev` montre seulement ce qui part dans l'appli livrée. Une faille dans un outil de test est moins grave qu'une faille dans le code envoyé au navigateur.

---

## Mission 4.3 (Partie A) - Rédaction de `REPORT.md`

**Fait par : PISTONE Noa**

### 1. Objectif
Rédiger le rapport technique final du projet, commun aux deux parties.

### 2. Prompt principal
> « Rédige `REPORT.md` à la racine, pour un lecteur qui découvre le projet (enseignant, jury) : présentation de VibeSpot, fonctionnalités par page avec la partie (A ou B) qui les a faites, architecture du frontend et du backend, modèles de données, sécurité (JWT, contrôle d'accès, validation des fichiers), comment lancer le projet sans jamais écrire de secret, résultats des tests et du build, problèmes rencontrés et corrigés, limites et pistes. Base-toi uniquement sur le code et sur les deux rapports IA, et renvoie vers `API_CONTRACT.md` au lieu de recopier toutes les routes. »

### 3. Plan proposé par l'agent
Relire le code, `API_CONTRACT.md`, `ATLAS_SETUP.md` et le rapport IA de mon binôme pour sa partie, puis écrire un document court en tableaux, avec des renvois vers les autres fichiers plutôt que des copies.

### 4. Vérifications réalisées
- Chaque chiffre du rapport vient d'une commande lancée dans cette mission : 74 tests, 37 routes Express, 96 kB au chargement initial, 0 faille livrée.
- Aucun secret : la configuration du `.env` est décrite avec des valeurs à remplacer (`<user>`, `<password>`).

### 5. Erreurs, interrogations et arbitrages techniques
- **`README.md` parlait d'un `backend/.env.example` qui n'existe pas.** On ne l'a pas créé (c'est le backend de mon binôme) : les variables nécessaires sont décrites dans le rapport. Depuis, mon binôme a réécrit le `README.md` et le problème a disparu.
- **Partie B décrite à partir de son code et de son rapport,** sans modifier ses fichiers.

### 6. Fichiers effectivement créés
`REPORT.md` (première version, complétée ensuite par mon binôme dans sa Mission 4 avec ses tests et ses captures)

### 7. Preuve de fonctionnement
Pas de capture : c'est un document. Il est à la racine du dépôt.

### 8. Ce que je sais expliquer sans l'agent
- Le rapport technique explique *ce qui a été construit et comment*, alors que le rapport IA explique *comment on a utilisé l'IA* pour le construire.
- On renvoie vers `API_CONTRACT.md` plutôt que de recopier les routes : un seul endroit à mettre à jour si l'API change.

---

## Mission 4 (Partie B) - Tests de Révocation Bout-en-Bout, Audit `API_CONTRACT.md` & Rédaction de `REPORT.md`

**Fait par : BRAHMIA Noureddine**

### 1. Objectif
Clôturer le périmètre Personne B et les livrables du TP4 :
1. Écrire les tests de révocation d'accès bout-en-bout côté frontend (`revocation-flow.spec.ts`) et d'intégration backend (`backend/test/social-acl.test.js`).
2. Auditer la conformité complète de `API_CONTRACT.md` pour l'ensemble des routes sociales, ACL et listes collaboratives.
3. Rédiger le rapport technique final `REPORT.md` à la racine du dépôt.

### 2. Prompt principal
> « Lis API_CONTRACT.md, backend/best-practices.md et frontend-starter/best-practices.md. Pour clôturer le périmètre Personne B (Mission 4) et les livrables du projet VibeSpot :
> 1. Écris `revocation-flow.spec.ts` (partage privé, révocation `PATCH /api/spots/:id/share`, rejet `403 Forbidden`, suppression d'ami `DELETE /api/friends/:friendId`) et `backend/test/social-acl.test.js` (`node:test` + `assert`).
> 2. Vérifie et complète `API_CONTRACT.md`.
> 3. Rédige le rapport technique final `REPORT.md` à la racine du dépôt. »

### 3. Vérifications réalisées
- Exécution de la suite complète Vitest (`npm test -- --watch=false`) : **16 fichiers de tests validés (76/76 tests au vert)**.
- Exécution du test d'intégration backend (`node --test backend/test/social-acl.test.js`) : **2/2 tests passés** (vérification du statut `403 Forbidden` et de la purge en cascade `revokedSpotsCount`).
- Validation manuelle dans le navigateur avec DevTools Network (`DELETE /api/friends/:friendId` -> `200 OK` et mise à jour immédiate de l'interface).

### 4. Fichiers créés / mis à jour
- `frontend-starter/src/app/shared/services/revocation-flow.spec.ts`
- `backend/test/social-acl.test.js`
- `API_CONTRACT.md`
- `REPORT.md`
- `RAPPORT_IA_MODELE.md`

### 5. Preuve de fonctionnement
- Requête `DELETE /api/friends/:id` (`200 OK`) et actualisation immédiate du compteur d'amis dans l'interface :
  ![Suppression d'ami et mise à jour Signals](livrables/TP4-5-6/Capture_ecran/capture_delete_friend_cascade.png)

### 6. Ce que je sais expliquer sans l'agent
- **Complémentarité entre tests unitaires frontend (`HttpTestingController`) et tests d'intégration backend (`node:test`) :** Les tests Angular vérifient que l'interface et les services émettent les bonnes requêtes HTTP et réagissent proprement aux codes `403` ou `200` via les Signals, tandis que les tests Express vérifient que le serveur applique réellement les règles ACL (`buildSpotAccessFilter`, purge en cascade sur `User`, `Spot` et `CustomList`) même si un client contourne l'interface.
