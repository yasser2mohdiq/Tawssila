import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ApiCommande, ApiTypeIncident } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  selector: 'app-livreur-incident',
  standalone: true,
  imports: [FormsModule, MatIconModule],
  templateUrl: './incident.html',
  styleUrl: './incident.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IncidentPage implements OnInit {
  private readonly api = inject(WorkspaceApi);
  private readonly route = inject(ActivatedRoute);

  readonly orders = signal<ApiCommande[]>([]);
  readonly orderId = signal<number | null>(null);
  readonly type = signal<ApiTypeIncident>('CLIENT_ABSENT');
  readonly description = signal('');
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly submitted = signal(false);
  readonly error = signal('');

  ngOnInit(): void {
    const queryId = Number(
      this.route.snapshot.paramMap.get('id') ??
        this.route.snapshot.queryParamMap.get('commande'),
    );
    this.api.driverOrders().subscribe({
      next: (orders) => {
        this.orders.set(
          orders.filter((order) => order.statut === 'ASSIGNEE' || order.statut === 'EN_COURS'),
        );
        const selected = this.orders().find((order) => order.id === queryId);
        this.orderId.set(selected?.id ?? this.orders()[0]?.id ?? null);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger vos commandes.');
        this.loading.set(false);
      },
    });
  }

  submit(): void {
    const id = this.orderId();
    if (!id) {
      this.error.set('Choisissez une commande concernée.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.api
      .declareIncident(id, {
        type: this.type(),
        description: this.description().trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.submitted.set(true);
          this.busy.set(false);
        },
        error: (error: { error?: { message?: string } }) => {
          this.error.set(error.error?.message ?? 'Impossible d’enregistrer cet incident.');
          this.busy.set(false);
        },
      });
  }

  label(type: ApiTypeIncident): string {
    const labels: Record<ApiTypeIncident, string> = {
      CLIENT_ABSENT: 'Client absent',
      ADRESSE_INTROUVABLE: 'Adresse introuvable',
      COLIS_ENDOMMAGE: 'Colis endommagé',
      REFUS_DU_COLIS: 'Refus du colis',
      AUTRE: 'Autre',
    };
    return labels[type];
  }
}
