import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { roleGuard } from './core/guards/role-guard';
import { Auth } from './core/services/auth';

const homeRedirectGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  const router = inject(Router);
  const role = auth.user()?.role;
  return router.createUrlTree([role ? auth.redirectForRole(role) : '/login']);
};

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/welcome/welcome.page').then((m) => m.WelcomePage),
  },
  { path: 'login', loadComponent: () => import('./features/auth/login/login').then((m) => m.Login) },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register').then((m) => m.Register),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: 'forbidden',
    loadComponent: () => import('./features/forbidden/forbidden').then((m) => m.Forbidden),
  },
  {
    path: 'tracking',
    loadComponent: () =>
      import('./features/tracking/public-tracking/public-tracking').then((m) => m.PublicTracking),
  },
  {
    path: 'tracking/:trackingNumber',
    loadComponent: () =>
      import('./features/tracking/public-tracking/public-tracking').then((m) => m.PublicTracking),
  },
  {
    path: 'suivi/:trackingNumber',
    loadComponent: () =>
      import('./features/tracking/public-tracking/public-tracking').then((m) => m.PublicTracking),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/main-layout/main-layout').then((m) => m.MainLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [homeRedirectGuard],
        loadComponent: () =>
          import('./features/section-placeholder/section-placeholder.page').then(
            (m) => m.SectionPlaceholderPage,
          ),
      },
      // Admin & Dispatcher
      {
        path: 'dashboard',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'DISPATCHER'], title: 'Dashboard' },
        loadComponent: () =>
          import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'admin/dashboard',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'], title: 'Dashboard Admin' },
        loadComponent: () =>
          import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'commandes',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'DISPATCHER'], title: 'Commandes', view: 'commandes' },
        loadComponent: () =>
          import('./features/dispatcher/commandes/dispatcher-commandes.page').then(
            (m) => m.DispatcherCommandesPage,
          ),
      },
      {
        path: 'colis',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'DISPATCHER'], title: 'Colis', view: 'colis' },
        loadComponent: () =>
          import('./features/dispatcher/commandes/dispatcher-commandes.page').then(
            (m) => m.DispatcherCommandesPage,
          ),
      },
      {
        path: 'livreurs',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'DISPATCHER'], title: 'Livreurs' },
        loadComponent: () =>
          import('./features/dispatcher/livreurs/dispatcher-livreurs.page').then(
            (m) => m.DispatcherLivreursPage,
          ),
      },
      {
        path: 'tournees',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'DISPATCHER'], title: 'Tournées' },
        loadComponent: () =>
          import('./features/dispatcher/tournees/dispatcher-tournees.page').then(
            (m) => m.DispatcherTourneesPage,
          ),
      },
      {
        path: 'incidents',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'DISPATCHER'], title: 'Incidents' },
        loadComponent: () =>
          import('./features/dispatcher/incidents/dispatcher-incidents.page').then(
            (m) => m.DispatcherIncidentsPage,
          ),
      },
      {
        path: 'rapports',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN', 'DISPATCHER'], title: 'Rapports' },
        loadComponent: () =>
          import('./features/dispatcher/rapports/dispatcher-rapports.page').then(
            (m) => m.DispatcherRapportsPage,
          ),
      },
      // Admin only
      {
        path: 'zones',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'], title: 'Zones' },
        loadComponent: () =>
          import('./features/dispatcher/zones/dispatcher-zones.page').then(
            (m) => m.DispatcherZonesPage,
          ),
      },
      {
        path: 'utilisateurs',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'], title: 'Utilisateurs' },
        loadComponent: () =>
          import('./features/admin/users/admin-users.page').then((m) => m.AdminUsersPage),
      },
      {
        path: 'vehicules',
        canActivate: [roleGuard],
        data: { roles: ['ADMIN'], title: 'Véhicules' },
        loadComponent: () =>
          import('./features/admin/vehicules/admin-vehicules.page').then(
            (m) => m.AdminVehiculesPage,
          ),
      },
      {
        path: 'parametres',
        canActivate: [roleGuard],
        data: {
          roles: ['ADMIN'],
          title: 'Paramètres',
          icon: 'settings',
          description: 'Préférences de la plateforme Tawssila et gestion système.',
        },
        loadComponent: () =>
          import('./features/admin/settings/admin-settings.page').then(
            (m) => m.AdminSettingsPage,
          ),
      },
      // Livreur space
      {
        path: 'driver/my-tours',
        canActivate: [roleGuard],
        data: { roles: ['LIVREUR'], title: 'Mes tournées' },
        loadComponent: () =>
          import('./features/driver/my-tours/my-tours').then((m) => m.MyTours),
      },
      {
        path: 'driver/stats',
        canActivate: [roleGuard],
        data: { roles: ['LIVREUR'], title: 'Mes statistiques' },
        loadComponent: () =>
          import('./features/driver/stats/driver-stats.page').then((m) => m.DriverStatsPage),
      },
      {
        path: 'driver/documents',
        canActivate: [roleGuard],
        data: { roles: ['LIVREUR'], title: 'Mes documents' },
        loadComponent: () =>
          import('./features/driver/documents/driver-documents.page').then(
            (m) => m.DriverDocumentsPage,
          ),
      },
      {
        path: 'client',
        canActivate: [roleGuard],
        data: { roles: ['CLIENT'] },
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
          {
            path: 'dashboard',
            data: { title: 'Tableau de bord' },
            loadComponent: () =>
              import('./features/client/dashboard/dashboard.page').then(
                (m) => m.ClientDashboardPage,
              ),
          },
          {
            path: 'commandes/nouvelle',
            data: { title: 'Nouvelle commande' },
            loadComponent: () =>
              import('./features/client/new-order/new-order.page').then(
                (m) => m.ClientNewOrderPage,
              ),
          },
          {
            path: 'colis',
            data: { title: 'Mes colis' },
            loadComponent: () =>
              import('./features/client/parcels/parcels.page').then(
                (m) => m.ClientParcelsPage,
              ),
          },
          {
            path: 'colis/:id',
            data: { title: 'Détail du colis' },
            loadComponent: () =>
              import('./features/client/parcel-detail/parcel-detail.page').then(
                (m) => m.ClientParcelDetailPage,
              ),
          },
          {
            path: 'factures',
            data: { title: 'Mes factures' },
            loadComponent: () =>
              import('./features/client/invoices/invoices.page').then(
                (m) => m.ClientInvoicesPage,
              ),
          },
          {
            path: 'profil',
            data: {
              title: 'Mon profil',
              description: 'Consultez les informations de votre compte.',
              icon: 'person',
            },
            loadComponent: () =>
              import('./features/client/profile/client-profile.page').then(
                (m) => m.ClientProfilePage,
              ),
          },
          { path: 'orders', pathMatch: 'full', redirectTo: 'colis' },
          {
            path: 'adresses',
            data: { title: 'Mes adresses' },
            loadComponent: () =>
              import('./features/client/adresses/client-adresses.page').then(
                (m) => m.ClientAdressesPage,
              ),
          },
        ],
      },
      {
        path: 'livreur',
        canActivate: [roleGuard],
        data: { roles: ['LIVREUR'] },
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'tournee' },
          {
            path: 'tournee',
            data: { title: 'Ma tournée' },
            loadComponent: () =>
              import('./features/livreur/tournee-jour/tournee-jour').then(
                (m) => m.TourneeJourPage,
              ),
          },
          {
            path: 'colis/:id',
            data: { title: 'Détail du colis' },
            loadComponent: () =>
              import('./features/livreur/colis-detail/colis-detail').then(
                (m) => m.ColisDetailPage,
              ),
          },
          {
            path: 'colis/:id/confirmation',
            data: { title: 'Confirmer la livraison' },
            loadComponent: () =>
              import('./features/livreur/confirmation/confirmation').then(
                (m) => m.ConfirmationPage,
              ),
          },
          {
            path: 'colis/:id/incident',
            data: { title: 'Déclarer un incident' },
            loadComponent: () =>
              import('./features/livreur/incident/incident').then(
                (m) => m.IncidentPage,
              ),
          },
          {
            path: 'carte',
            data: { title: 'Carte de tournée' },
            loadComponent: () =>
              import('./features/livreur/carte/carte').then((m) => m.CartePage),
          },
          {
            path: 'bilan',
            data: { title: 'Bilan de la tournée' },
            loadComponent: () =>
              import('./features/livreur/bilan/bilan').then((m) => m.BilanPage),
          },
          {
            path: 'profil',
            data: { title: 'Mon profil' },
            loadComponent: () =>
              import('./features/livreur/profil/profil').then((m) => m.ProfilPage),
          },
        ],
      },
    ],
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
