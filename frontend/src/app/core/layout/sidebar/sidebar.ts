import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  imports: [RouterLink, RouterLinkActive, MatIconModule],
  selector: 'app-sidebar',
  styleUrl: './sidebar.scss',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  readonly auth = inject(Auth);
  readonly menus = {
    ADMIN: [
      { label: 'Tableau de bord', icon: 'space_dashboard', link: '/admin/dashboard' },
      { label: 'Expéditions', icon: 'inventory_2', link: '/admin/dashboard' },
      { label: 'Livreurs', icon: 'local_shipping', link: '/admin/dashboard' },
      { label: 'Utilisateurs', icon: 'groups', link: '/admin/dashboard' },
    ],
    DISPATCHER: [
      { label: 'Tableau de bord', icon: 'space_dashboard', link: '/admin/dashboard' },
      { label: 'Expéditions', icon: 'inventory_2', link: '/admin/dashboard' },
      { label: 'Planification', icon: 'calendar_month', link: '/admin/dashboard' },
    ],
    LIVREUR: [
      { label: 'Mon espace', icon: 'space_dashboard', link: '/driver/my-tours' },
      { label: 'Mes livraisons', icon: 'local_shipping', link: '/driver/my-tours' },
      { label: 'Historique', icon: 'history', link: '/driver/my-tours' },
    ],
    CLIENT: [
      { label: 'Mon espace', icon: 'space_dashboard', link: '/client' },
      { label: 'Mes commandes', icon: 'inventory_2', link: '/client/orders' },
      { label: 'Nouvelle commande', icon: 'add_circle', link: '/client/new-order' },
      { label: 'Suivre un colis', icon: 'location_on', link: '/client/tracking' },
      { label: 'Contacter Tawssila', icon: 'support_agent', link: '/client?contact=1' },
    ],
  };
}
