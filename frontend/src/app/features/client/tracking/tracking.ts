import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ApiCommande } from '../../../core/models/backend';
import { WorkspaceApi, ApiHistorique } from '../../../core/services/workspace-api';

@Component({ imports: [DatePipe, FormsModule, MatIconModule, RouterLink], selector: 'app-client-tracking', styleUrl: './tracking.scss', templateUrl: './tracking.html' })
export class ClientTracking implements OnInit {
  private readonly api = inject(WorkspaceApi);
  readonly orders = signal<ApiCommande[]>([]);
  readonly selected = signal<ApiCommande | null>(null);
  readonly history = signal<ApiHistorique[]>([]);
  readonly lookup = signal('');
  readonly loading = signal(true);
  readonly detailLoading = signal(false);
  readonly error = signal('');
  readonly detailError = signal('');
  readonly steps = ['CREEE', 'ASSIGNEE', 'EN_COURS', 'LIVREE'];
  readonly selectedStep = computed(() => { const status = this.selected()?.statut; return status === 'ANNULEE' ? -1 : this.steps.indexOf(status ?? 'CREEE'); });
  ngOnInit(): void { this.load(); }
  load(): void { this.loading.set(true); this.api.clientOrders().subscribe({ next: orders => { this.orders.set(orders); this.loading.set(false); if (orders.length) this.select(orders[0]); }, error: () => { this.error.set('Impossible de charger vos colis.'); this.loading.set(false); } }); }
  select(order: ApiCommande): void { this.selected.set(order); this.detailError.set(''); this.detailLoading.set(true); this.api.history(order.id).subscribe({ next: history => { this.history.set(history); this.detailLoading.set(false); }, error: () => { this.history.set([]); this.detailError.set('Historique indisponible pour le moment.'); this.detailLoading.set(false); } }); }
  find(): void { const query = this.lookup().trim().toLowerCase(); const order = this.orders().find(item => item.trackingNumber?.toLowerCase() === query || String(item.id) === query); if (order) this.select(order); else this.detailError.set('Aucun de vos colis ne correspond à cette recherche.'); }
  status(status: string): string { return ({ CREEE: 'En attente', ASSIGNEE: 'Pris en charge', EN_COURS: 'En route', LIVREE: 'Livré', ANNULEE: 'Annulée' } as Record<string, string>)[status] ?? status; }
  historyFor(status: string): ApiHistorique | undefined { return this.history().find(item => item.statut === status); }
}
