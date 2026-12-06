import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { ApiCommande, ApiZone } from '../../../core/models/backend';

@Component({ imports: [FormsModule, MatIconModule], selector: 'app-orders', styleUrl: './orders.scss', templateUrl: './orders.html' })
export class Orders implements OnInit {
  private readonly api = inject(WorkspaceApi);
  readonly orders = signal<ApiCommande[]>([]);
  readonly zones = signal<ApiZone[]>([]);
  readonly message = signal('');
  readonly departure = signal('');
  readonly arrival = signal('');
  readonly description = signal('');
  readonly zoneId = signal(0);
  readonly loading = signal(false);
  readonly activeCount = computed(() => this.orders().filter(order => order.statut === 'EN_COURS' || order.statut === 'ASSIGNEE').length);
  readonly deliveredCount = computed(() => this.orders().filter(order => order.statut === 'LIVREE').length);
  readonly totalSpent = computed(() => this.orders().reduce((total, order) => total + Number(order.tarif || 0), 0));

  ngOnInit(): void {
    this.load();
    this.api.zones().subscribe({ next: value => { this.zones.set(value); this.zoneId.set(value[0]?.id ?? 0); }, error: error => this.showError(error) });
  }
  load(): void { this.api.clientOrders().subscribe({ next: value => this.orders.set(value), error: error => this.showError(error) }); }
  create(): void { this.loading.set(true); this.api.createOrder({ zoneId: this.zoneId(), adresseDepart: this.departure(), adresseArrivee: this.arrival(), description: this.description() }).subscribe({ next: () => { this.message.set('Commande créée avec succès.'); this.departure.set(''); this.arrival.set(''); this.description.set(''); this.load(); this.loading.set(false); }, error: error => { this.showError(error); this.loading.set(false); } }); }
  cancel(id: number): void { this.api.cancelOrder(id).subscribe({ next: () => { this.message.set('Commande annulée.'); this.load(); }, error: error => this.showError(error) }); }
  label(status: string): string { return ({ CREEE: 'En attente', ASSIGNEE: 'Assignée', EN_COURS: 'En cours', LIVREE: 'Livrée', ANNULEE: 'Annulée' } as Record<string, string>)[status] ?? status; }
  private showError(error: { error?: { message?: string } }): void { this.message.set(error.error?.message ?? 'Une erreur est survenue auprès du serveur.'); }
}
