import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { ApiCommande, ApiZone } from '../../../core/models/backend';

@Component({
  imports: [FormsModule, DatePipe],
  selector: 'app-orders',
  styleUrl: './orders.scss',
  templateUrl: './orders.html',
})
export class Orders implements OnInit {
  private readonly api = inject(WorkspaceApi);
  readonly orders = signal<ApiCommande[]>([]); readonly zones = signal<ApiZone[]>([]); readonly message = signal('');
  readonly departure = signal(''); readonly arrival = signal(''); readonly description = signal(''); readonly zoneId = signal(0); readonly loading = signal(false);
  ngOnInit(): void { this.load(); this.api.zones().subscribe({ next: value => { this.zones.set(value); this.zoneId.set(value[0]?.id ?? 0); }, error: error => this.showError(error) }); }
  load(): void { this.api.clientOrders().subscribe({ next: value => this.orders.set(value), error: error => this.showError(error) }); }
  create(): void { this.loading.set(true); this.api.createOrder({ zoneId: this.zoneId(), adresseDepart: this.departure(), adresseArrivee: this.arrival(), description: this.description() }).subscribe({ next: () => { this.message.set('Commande créée.'); this.departure.set(''); this.arrival.set(''); this.load(); this.loading.set(false); }, error: error => { this.showError(error); this.loading.set(false); } }); }
  cancel(id: number): void { this.api.cancelOrder(id).subscribe({ next: () => { this.message.set('Commande annulée.'); this.load(); }, error: error => this.showError(error) }); }
  label(status: string): string { return ({ CREEE: 'Créée', ASSIGNEE: 'Assignée', EN_COURS: 'En cours', LIVREE: 'Livrée', ANNULEE: 'Annulée' } as Record<string, string>)[status] ?? status; }
  private showError(error: { error?: { message?: string } }): void { this.message.set(error.error?.message ?? 'Une erreur est survenue auprès du serveur.'); }
}
