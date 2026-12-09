import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ApiCommande, ApiHistorique } from '../../../core/models/backend';
import { HistoriqueStatut } from '../../../core/models/entities';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { StatusChip } from '../../../shared/status-chip/status-chip';
import { StatusTimelineComponent } from '../../../shared/components/status-timeline/status-timeline';
import { apiCommandeStatusToStatut } from '../../../core/models/api-status';

@Component({
  selector: 'app-livreur-colis-detail',
  standalone: true,
  imports: [MatIconModule, RouterLink, StatusChip, StatusTimelineComponent],
  templateUrl: './colis-detail.html',
  styleUrl: './colis-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColisDetailPage implements OnInit {
  private readonly api = inject(WorkspaceApi);
  private readonly route = inject(ActivatedRoute);

  readonly order = signal<ApiCommande | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly history = signal<HistoriqueStatut[]>([]);
  readonly asEntityStatus = apiCommandeStatusToStatut;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.error.set('Identifiant de commande invalide.');
      this.loading.set(false);
      return;
    }
    this.api.driverOrders().subscribe({
      next: (orders) => {
        const order = orders.find((row) => row.id === id) ?? null;
        this.order.set(order);
        if (!order) this.error.set('Cette commande ne figure pas dans vos livraisons.');
        else if (order.trackingNumber) {
          this.api.track(order.trackingNumber).subscribe({
            next: (tracking) =>
              this.history.set(tracking.historique.map((item) => this.toHistory(item))),
          });
        }
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger le détail du colis.');
        this.loading.set(false);
      },
    });
  }

  private toHistory(item: ApiHistorique): HistoriqueStatut {
    return {
      statut: apiCommandeStatusToStatut(item.statut),
      date: item.date,
      commentaire: item.commentaire ?? '',
    };
  }

  action(action: 'start' | 'deliver'): void {
    const order = this.order();
    if (!order) return;
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    const request =
      action === 'start' ? this.api.startDelivery(order.id) : this.api.deliver(order.id);
    request.subscribe({
      next: (updated) => {
        this.order.set(updated);
        this.message.set(action === 'start' ? 'Livraison démarrée.' : 'Colis marqué comme livré.');
        this.busy.set(false);
      },
      error: (error: { error?: { message?: string } }) => {
        this.error.set(error.error?.message ?? 'Action impossible. Vérifiez le statut du colis.');
        this.busy.set(false);
      },
    });
  }

  mapUrl(address: string): string {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  }
}
