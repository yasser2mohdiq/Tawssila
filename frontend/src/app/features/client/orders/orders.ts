import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ApiCommande } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';

@Component({ imports: [FormsModule, MatDialogModule, MatIconModule, RouterLink], selector: 'app-orders', styleUrl: './orders.scss', templateUrl: './orders.html' })
export class Orders implements OnInit {
  private readonly api = inject(WorkspaceApi);
  private readonly dialog = inject(MatDialog);
  readonly orders = signal<ApiCommande[]>([]);
  readonly search = signal('');
  readonly filter = signal('ALL');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly message = signal('');
  readonly filteredOrders = computed(() => { const query = this.search().trim().toLowerCase(); return this.orders().filter(order => (!query || `${order.id} ${order.trackingNumber} ${order.adresseDepart} ${order.adresseArrivee}`.toLowerCase().includes(query)) && (this.filter() === 'ALL' || (this.filter() === 'EN_ATTENTE' ? order.statut === 'CREEE' : this.filter() === order.statut))); });
  ngOnInit(): void { this.load(); }
  load(): void { this.loading.set(true); this.error.set(''); this.api.clientOrders().subscribe({ next: orders => { this.orders.set(orders); this.loading.set(false); }, error: () => { this.error.set('Impossible de charger vos commandes.'); this.loading.set(false); } }); }
  canCancel(order: ApiCommande): boolean { return order.statut === 'CREEE' || order.statut === 'ASSIGNEE'; }
  cancel(order: ApiCommande): void { if (!this.canCancel(order)) return; this.dialog.open(ConfirmDialog, { data: undefined }).afterClosed().subscribe(confirmed => { if (!confirmed) return; this.api.cancelOrder(order.id).subscribe({ next: () => { this.message.set('Commande annulée.'); this.load(); }, error: error => this.error.set(error.error?.message ?? 'La commande n’a pas pu être annulée.') }); }); }
  status(status: string): string { return ({ CREEE: 'En attente', ASSIGNEE: 'Assignée', EN_COURS: 'En cours', LIVREE: 'Livrée', ANNULEE: 'Annulée' } as Record<string, string>)[status] ?? status; }
}
