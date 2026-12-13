# Tawssila

Application de gestion de livraison de colis avec Angular, Spring Boot, Java 25 et MySQL.

## Lancement local

Pré-requis : Java 25, Node.js, npm et MySQL. Créez la base `tawssila_db`.

Dans PowerShell, copiez le modèle local sans écraser une configuration existante :

```powershell
if (-not (Test-Path .\Tawssila\src\main\resources\application-local.properties)) {
  Copy-Item .\Tawssila\application-local.properties.example .\Tawssila\src\main\resources\application-local.properties
}
```

Avant le premier démarrage, définissez un mot de passe admin d'au moins 8 caractères dans `application-local.properties`. Ce fichier est ignoré par Git et ne doit pas être partagé.

Terminal backend :

```powershell
Set-Location .\Tawssila
.\mvnw.cmd spring-boot:run
```

Terminal frontend :

```powershell
Set-Location .\frontend
npm install
npm start
```

Le proxy Angular relaie `/api` vers le backend local. Pour tester sur un téléphone, lancez `npm start -- --host 0.0.0.0`, connectez le téléphone et l'ordinateur au même Wi-Fi, puis ouvrez `http://<IP-ordinateur>:4200`.

## Zones tarifaires nationales

Le backend initialise 63 villes principales avec leur région et un niveau de distance estimé depuis Casablanca. Les tarifs de base sont de 20 MAD pour la même ville, 30 MAD pour une ville proche (jusqu'à environ 100 km), 40 MAD pour une distance moyenne (100 à 300 km) et 60 MAD au-delà de 300 km. Les 5 premiers kg sont inclus ; chaque kilo commencé supplémentaire ajoute 5 MAD.

Le hub est réglé sur Casablanca par défaut et peut être modifié dans **Administration > Paramètres**. Les niveaux de distance sont attribués aux villes dans **Zones** ; après un changement de hub, vérifiez et ajustez ces niveaux.

## Configuration requise avant une vraie mise en production

- Utilisez une base de données de production distincte. Les anciennes bases locales peuvent déjà contenir des comptes et commandes de démonstration ; ce code ne les supprime pas.
- Gardez `APP_SEED_DEMO_DATA=false` en production. Les données de démonstration ne sont insérées que si `app.seed-demo-data=true` est activé localement.
- Définissez `ADMIN_EMAIL`, `ADMIN_PASSWORD` et `JWT_SECRET` dans l'environnement sécurisé du serveur. Ne stockez pas de secrets dans Git ou dans le chat.
- Configurez `SPRING_MAIL_HOST`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `APP_NOTIFICATIONS_EMAIL_FROM` et `APP_FRONTEND_URL`, ainsi que `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` et `TWILIO_FROM_NUMBER` pour activer les envois réels et les liens de réinitialisation.
- Entrez les informations légales vérifiées (nom, adresse, ICE, identifiant fiscal et registre de commerce) dans **Paramètres** avant de télécharger des factures PDF.
- Le paiement par carte reste désactivé tant qu'aucun prestataire n'est choisi et configuré. Le paiement à la livraison et le virement avec confirmation manuelle restent disponibles.
- Un lancement public nécessite un domaine, HTTPS, une configuration de proxy vers `/api`, des sauvegardes de base de données et une liste `APP_CORS_ALLOWED_ORIGINS` limitée aux domaines autorisés. Le serveur Angular de développement et le lien Wi-Fi ne sont pas faits pour un lancement public.
