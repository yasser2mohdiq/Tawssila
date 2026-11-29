# API backend : fonctionnalités à connecter

Backend lu dans `Tawssila/src/main/java/com/tawssila/backend` (port Spring Boot par défaut : 8080). L’API autorise déjà `http://localhost:4200` en CORS, donc aucun proxy Angular n’est nécessaire pour `ng serve`.

## Fonctionnalités gardées sur les données mock

- **Suivi public** : le frontend utilise toujours ses colis de démonstration. Il n’existe pas de contrôleur ni d’endpoint de suivi public.
- **Tournées livreur** : pas d’API de tournées. L’API livreur expose seulement `GET /api/livreur/commandes`, `POST /api/livreur/commandes/{id}/demarrer` et `POST /api/livreur/commandes/{id}/livrer`.
- **Incidents et paiements** : aucun contrôleur ni endpoint associé.
- **Tableau de bord** : aucun endpoint d’agrégats/statistiques.
- **Mot de passe oublié** : aucun endpoint de réinitialisation. Le formulaire existant reste simulé.

## Endpoints disponibles

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
- Client : `GET|POST /api/client/commandes`, `GET /api/client/commandes/{id}`, `POST /api/client/commandes/{id}/annuler`.
- Dispatcher : `GET /api/dispatcher/commandes`, `POST /api/dispatcher/commandes/{id}/assigner`, `GET /api/dispatcher/livreurs`, gestion CRUD de `/api/dispatcher/zones`.
- Admin : gestion CRUD de `/api/admin/vehicules`, `POST /api/admin/users`.
- Public : `GET /api/public/zones`.

Les rôles renvoyés sont `ADMIN`, `DISPATCHER`, `LIVREUR`, `CLIENT`. Les commandes utilisent `CREEE`, `ASSIGNEE`, `EN_COURS`, `LIVREE`, `ANNULEE`; les véhicules `VELO`, `MOTO`, `VOITURE`, `CAMIONNETTE`.

Les réponses de login/inscription sont `{ token, email, nom, role }`. Le login attend `{ email, motDePasse }`; l’inscription attend `{ nom, email, motDePasse, telephone, adresse }`. Les validations backend exposent `message` et, pour les erreurs de champs, `fieldErrors`.
