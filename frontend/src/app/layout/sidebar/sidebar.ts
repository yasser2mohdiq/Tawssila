import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Auth } from '../../core/services/auth';
import { UserRole } from '../../core/models/user';

export interface SidebarNavItem {
  label: string;
  icon: string;
  link: string;
  roles: UserRole[];
}

const NAV_ITEMS: SidebarNavItem[] = [
  // Admin & Dispatcher
  { label: 'Dashboard', icon: 'space_dashboard', link: '/dashboard', roles: ['ADMIN', 'DISPATCHER'] },
  { label: 'Commandes', icon: 'receipt_long', link: '/commandes', roles: ['ADMIN', 'DISPATCHER'] },
  { label: 'Colis', icon: 'inventory_2', link: '/colis', roles: ['ADMIN', 'DISPATCHER'] },
  { label: 'Livreurs', icon: 'two_wheeler', link: '/livreurs', roles: ['ADMIN', 'DISPATCHER'] },
  { label: 'Tournées', icon: 'route', link: '/tournees', roles: ['ADMIN', 'DISPATCHER'] },
  { label: 'Zones', icon: 'map', link: '/zones', roles: ['ADMIN'] },
  { label: 'Utilisateurs', icon: 'group', link: '/utilisateurs', roles: ['ADMIN'] },
  { label: 'Véhicules', icon: 'directions_car', link: '/vehicules', roles: ['ADMIN'] },
  { label: 'Incidents', icon: 'report_problem', link: '/incidents', roles: ['ADMIN', 'DISPATCHER'] },
  { label: 'Rapports', icon: 'bar_chart', link: '/rapports', roles: ['ADMIN', 'DISPATCHER'] },
  { label: 'Paramètres', icon: 'settings', link: '/parametres', roles: ['ADMIN'] },

  // Espace Livreur
  { label: 'Ma tournée', icon: 'route', link: '/livreur/tournee', roles: ['LIVREUR'] },
  { label: 'Carte', icon: 'map', link: '/livreur/carte', roles: ['LIVREUR'] },
  { label: 'Bilan', icon: 'insights', link: '/livreur/bilan', roles: ['LIVREUR'] },
  { label: 'Profil', icon: 'person', link: '/livreur/profil', roles: ['LIVREUR'] },

  // Espace Client
  { label: 'Tableau de bord', icon: 'space_dashboard', link: '/client/dashboard', roles: ['CLIENT'] },
  { label: 'Nouvelle commande', icon: 'add_box', link: '/client/commandes/nouvelle', roles: ['CLIENT'] },
  { label: 'Mes colis', icon: 'inventory_2', link: '/client/colis', roles: ['CLIENT'] },
  { label: 'Mes factures', icon: 'receipt_long', link: '/client/factures', roles: ['CLIENT'] },
  { label: 'Mon profil', icon: 'person', link: '/client/profil', roles: ['CLIENT'] },
];

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  private readonly auth = inject(Auth);

  readonly mobileOpen = input<boolean>(false);
  readonly closeDrawer = output<void>();

  readonly currentRole = computed<UserRole | null>(() => this.auth.user()?.role ?? null);

  readonly visibleItems = computed(() => {
    const role = this.currentRole();
    if (!role) {
      return [];
    }
    return NAV_ITEMS.filter((item) => item.roles.includes(role));
  });

  readonly homeLink = computed(() => {
    const role = this.currentRole();
    return role ? this.auth.redirectForRole(role) : '/login';
  });

  onItemClick(): void {
    this.closeDrawer.emit();
  }
}
