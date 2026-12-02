# API backend : fonctionnalités à connecter

Contrat vérifié dans `Tawssila/src/main/java/com/tawssila/backend`. Spring Boot écoute sur le port par défaut `8080`. CORS autorise `http://localhost:4200`; le proxy Angular n'est donc pas nécessaire.

## Fonctionnalités qui restent sur les données mock

- **Suivi public** : pas d'endpoint permettant de retrouver une commande par numéro de suivi.
- **Tournées** : pas d'API de tournées. L'API livreur expose uniquement ses commandes et les actions démarrer/livrer.
- **Incidents et paiements** : aucun contrôleur ou endpoint.
- **Tableau de bord** : aucun endpoint d'agrégats ou de statistiques.
- **Mot de passe oublié** : aucun endpoint de réinitialisation; le formulaire reste simulé.

## Endpoints disponibles

- Authentification : `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`.
- Zones publiques : `GET /api/public/zones`.
- Client : `GET|POST /api/client/commandes`, `GET /api/client/commandes/{id}`, `POST /api/client/commandes/{id}/annuler`.
- Dispatcher (ADMIN ou DISPATCHER) : `GET /api/dispatcher/commandes` (filtre optionnel `statut`), `POST /api/dispatcher/commandes/{id}/assigner`, `GET /api/dispatcher/livreurs` (filtre optionnel `disponibles`), CRUD `/api/dispatcher/zones`.
- Livreur : `GET /api/livreur/commandes`, `POST /api/livreur/commandes/{id}/demarrer`, `POST /api/livreur/commandes/{id}/livrer`.
- Admin : `POST /api/admin/users`, CRUD `/api/admin/vehicules`.

Les rôles sont `ADMIN`, `DISPATCHER`, `LIVREUR`, `CLIENT`. Les statuts de commande sont `CREEE`, `ASSIGNEE`, `EN_COURS`, `LIVREE`, `ANNULEE`; les véhicules sont `VELO`, `MOTO`, `VOITURE`, `CAMIONNETTE`.

Login et inscription renvoient `{ token, email, nom, role }`. Login attend `{ email, motDePasse }`; inscription attend `{ nom, email, motDePasse, telephone, adresse }` et crée un CLIENT. Les erreurs de validation renvoient `message` et `fieldErrors`.

## Comptes initialisés

Le dispatcher, les clients et les livreurs utilisent le mot de passe `Demo123!` :

- `dispatcher@tawssila.local`
- `client@tawssila.local`
- `sara@tawssila.local`
- `omar@tawssila.local`
- `livreur@tawssila.local`
- `fatima@tawssila.local`
- `mehdi@tawssila.local`

L'admin est `admin@tawssila.local` par défaut; son mot de passe doit être défini avec `ADMIN_PASSWORD` ou `app.admin.password` dans `application-local.properties`. Le backend n'a pas de mot de passe admin de démonstration codé en dur.
