import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiCommande } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { ContactDialog } from '../contact-dialog/contact-dialog';

@Component({
  imports: [MatDialogModule, MatIconModule, RouterLink],
  selector: 'app-client-dashboard',
  styleUrl: './dashboard.scss',
  templateUrl: './dashboard.html',
})
export class ClientDashboard implements OnInit {
  private readonly api = inject(WorkspaceApi);
  private readonly dialog = inject(MatDialog);
  private readonly route = inject(ActivatedRoute);
  readonly orders = signal<ApiCommande[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly message = signal('');
  readonly totalSpent = computed(() => this.orders().reduce((sum, order) => sum + Number(order.tarif || 0), 0));
  readonly activeCount = computed(() => this.orders().filter(order => order.statut === 'ASSIGNEE' || order.statut === 'EN_COURS').length);
  readonly deliveredCount = computed(() => this.orders().filter(order => order.statut === 'LIVREE').length);

  ngOnInit(): void {
    this.load();
    this.route.queryParamMap.subscribe(params => {
      if (params.get('created') === '1') {
        this.message.set('Commande créée avec succès.');
        setTimeout(() => this.message.set(''), 5000);
      }
      if (params.get('contact') === '1') this.openContact();
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.clientOrders().subscribe({ next: orders => { this.orders.set(orders); this.loading.set(false); }, error: () => { this.error.set('Impossible de charger vos commandes.'); this.loading.set(false); } });
  }

  openContact(): void { this.dialog.open(ContactDialog, { width: 'min(92vw, 480px)', maxWidth: '480px' }); }
  status(status: string): string { return ({ CREEE: 'En attente', ASSIGNEE: 'Assignée', EN_COURS: 'En cours', LIVREE: 'Livrée', ANNULEE: 'Annulée' } as Record<string, string>)[status] ?? status; }
  dismiss(): void { this.message.set(''); }
}
