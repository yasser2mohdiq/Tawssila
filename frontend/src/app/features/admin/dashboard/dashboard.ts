import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ApiCommande, ApiLivreur, ApiUserRow } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({ imports: [MatIconModule, MatButtonModule, DecimalPipe], selector: 'app-dashboard', styleUrl: './dashboard.scss', templateUrl: './dashboard.html' })
export class Dashboard implements OnInit {
  private readonly api = inject(WorkspaceApi);
  readonly orders = signal<ApiCommande[]>([]);
  readonly couriers = signal<ApiLivreur[]>([]);
  readonly users = signal<ApiUserRow[]>([]);
  readonly ordersLoading = signal(true);
  readonly usersLoading = signal(true);
  readonly error = signal('');
  readonly message = signal('');
  readonly delivered = computed(() => this.orders().filter(order => order.statut === 'LIVREE').length);
  readonly inProgress = computed(() => this.orders().filter(order => order.statut === 'EN_COURS' || order.statut === 'ASSIGNEE').length);
  readonly pending = computed(() => this.orders().filter(order => order.statut === 'CREEE').length);
  readonly revenue = computed(() => this.orders().reduce((sum, order) => sum + Number(order.tarif || 0), 0));
  readonly completion = computed(() => this.orders().length ? Math.round((this.delivered() / this.orders().length) * 100) : 0);
  readonly total = computed(() => this.users().length);
  readonly clients = computed(() => this.users().filter(user => user.role === 'CLIENT').length);
  readonly livreurs = computed(() => this.users().filter(user => user.role === 'LIVREUR').length);
  readonly pendingLivreurs = computed(() => this.users().filter(user => user.role === 'LIVREUR' && !user.actif).length);

  ngOnInit(): void {
    this.api.allOrders().subscribe({ next: value => { this.orders.set(value); this.ordersLoading.set(false); }, error: () => { this.error.set('Les données du tableau de bord sont indisponibles.'); this.ordersLoading.set(false); } });
    this.api.couriers().subscribe({ next: value => this.couriers.set(value), error: () => undefined });
    this.loadUsers();
  }
  loadUsers(): void { this.usersLoading.set(true); this.api.users().subscribe({ next: value => { this.users.set(value); this.usersLoading.set(false); }, error: () => { this.message.set('Impossible de charger les utilisateurs.'); this.usersLoading.set(false); } }); }
  toggle(user: ApiUserRow): void { this.api.setActive(user.id, !user.actif).subscribe({ next: updated => { this.users.update(list => list.map(item => item.id === updated.id ? { ...item, actif: updated.actif } : item)); this.message.set(updated.actif ? `${updated.nom} activé.` : `${updated.nom} désactivé.`); }, error: () => this.message.set('Action impossible.') }); }
  label(status: string): string { return ({ CREEE: 'En attente', ASSIGNEE: 'Assignée', EN_COURS: 'En cours', LIVREE: 'Livrée', ANNULEE: 'Annulée' } as Record<string, string>)[status] ?? status; }
  initials(value: string): string { return value.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase(); }
  roleLabel(role: string): string { return ({ ADMIN: 'Admin', DISPATCHER: 'Dispatch', LIVREUR: 'Livreur', CLIENT: 'Client', GESTIONNAIRE: 'Gestionnaire' } as Record<string, string>)[role] ?? role; }
}
