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
  { label: 'Mes tournées', icon: 'route', link: '/driver/my-tours', roles: ['LIVREUR'] },
  { label: 'Mes statistiques', icon: 'insights', link: '/driver/stats', roles: ['LIVREUR'] },
  { label: 'Mes documents', icon: 'folder_shared', link: '/driver/documents', roles: ['LIVREUR'] },

  // Espace Client
  { label: 'Mes commandes', icon: 'inventory_2', link: '/client/orders', roles: ['CLIENT'] },
  { label: 'Mes adresses', icon: 'location_on', link: '/client/adresses', roles: ['CLIENT'] },
  { label: 'Suivi public', icon: 'search', link: '/tracking', roles: ['CLIENT'] },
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
