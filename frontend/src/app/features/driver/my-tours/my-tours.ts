import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ApiCommande, ApiTournee } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({ imports: [MatIconModule], selector: 'app-my-tours', styleUrl: './my-tours.scss', templateUrl: './my-tours.html' })
export class MyTours implements OnInit {
  private readonly api = inject(WorkspaceApi);
  readonly orders = signal<ApiCommande[]>([]);
  readonly tour = signal<ApiTournee | null>(null);
  readonly loading = signal(true);
  readonly message = signal('');
  readonly active = computed(() => this.orders().filter(order => order.statut === 'EN_COURS' || order.statut === 'ASSIGNEE').length);
  readonly delivered = computed(() => this.orders().filter(order => order.statut === 'LIVREE').length);

  ngOnInit(): void { this.load(); }
  load(): void {
    this.loading.set(true);
    this.api.driverOrders().subscribe({ next: value => { this.orders.set(value); this.loading.set(false); }, error: error => { this.message.set(error.error?.message ?? 'Impossible de charger vos livraisons.'); this.loading.set(false); } });
    this.api.todayTour().subscribe({ next: value => this.tour.set(value), error: () => this.tour.set(null) });
  }
  start(order: ApiCommande): void { this.api.startDelivery(order.id).subscribe({ next: () => { this.message.set('Livraison démarrée.'); this.load(); }, error: error => this.message.set(error.error?.message ?? 'Action impossible.') }); }
  deliver(order: ApiCommande): void { this.api.deliver(order.id).subscribe({ next: () => { this.message.set('Commande marquée comme livrée.'); this.load(); }, error: error => this.message.set(error.error?.message ?? 'Action impossible.') }); }
  label(status: string): string { return ({ CREEE: 'En attente', ASSIGNEE: 'À livrer', EN_COURS: 'En cours', LIVREE: 'Livrée', ANNULEE: 'Annulée' } as Record<string, string>)[status] ?? status; }
}
