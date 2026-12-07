import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { timer } from 'rxjs';
import {
  ApiCommande,
  ApiCommandeStatus,
  ApiHistorique,
  ApiLivreur,
} from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card';

type StatusFilter = 'ALL' | ApiCommandeStatus;

@Component({
  selector: 'app-dispatcher-commandes-page',
  standalone: true,
  imports: [DatePipe, FormsModule, MatIconModule, RouterLink, KpiCardComponent],
  templateUrl: './dispatcher-commandes.page.html',
  styleUrl: './dispatcher-commandes.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DispatcherCommandesPage implements OnInit {
  private readonly api = inject(WorkspaceApi);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly isColisView = signal(false);
  readonly orders = signal<ApiCommande[]>([]);
  readonly livreurs = signal<ApiLivreur[]>([]);
  readonly loading = signal(true);
  readonly message = signal('');
  readonly error = signal('');

  readonly statusFilter = signal<StatusFilter>('ALL');
  readonly search = signal('');
  readonly selectedLivreurByOrder = signal<Record<number, number>>({});

  readonly activeHistoryOrderId = signal<number | null>(null);
  readonly historyItems = signal<ApiHistorique[]>([]);
  readonly loadingHistory = signal(false);

  readonly totalCount = computed(() => this.orders().length);
  readonly createdCount = computed(() => this.orders().filter((o) => o.statut === 'CREEE').length);
  readonly inProgressCount = computed(
    () => this.orders().filter((o) => o.statut === 'ASSIGNEE' || o.statut === 'EN_COURS').length,
  );
  readonly deliveredCount = computed(() => this.orders().filter((o) => o.statut === 'LIVREE').length);

  readonly availableLivreurs = computed(() => this.livreurs().filter((l) => l.actif));

  readonly filteredOrders = computed(() => {
    const status = this.statusFilter();
    const q = this.search().trim().toLowerCase();
    return this.orders().filter((o) => {
      if (status !== 'ALL' && o.statut !== status) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        (o.trackingNumber ?? '').toLowerCase().includes(q) ||
        o.clientNom.toLowerCase().includes(q) ||
        (o.livreurNom ?? '').toLowerCase().includes(q) ||
        o.zoneNom.toLowerCase().includes(q) ||
        o.adresseArrivee.toLowerCase().includes(q) ||
        String(o.id).includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.isColisView.set(this.route.snapshot.data['view'] === 'colis');
    this.load(true);
    timer(15000, 15000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load(false));
  }

  load(showSpinner = true): void {
    if (showSpinner) {
      this.loading.set(true);
    }
    this.error.set('');
    this.api.allOrders().subscribe({
      next: (rows) => {
        this.orders.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les commandes.');
        this.loading.set(false);
      },
    });
    this.api.couriers().subscribe({
      next: (couriers) => this.livreurs.set(couriers),
      error: () => {
        // Ignore silent courier fetch errors
      },
    });
  }

  setSelectedLivreur(orderId: number, livreurId: number): void {
    this.selectedLivreurByOrder.update((map) => ({ ...map, [orderId]: livreurId }));
  }

  selectedLivreurFor(orderId: number): number {
    return this.selectedLivreurByOrder()[orderId] ?? this.availableLivreurs()[0]?.id ?? 0;
  }

  assignOrder(order: ApiCommande): void {
    const livreurId = this.selectedLivreurFor(order.id);
    if (!livreurId) {
      this.error.set('Aucun livreur actif disponible pour assigner cette commande.');
      return;
    }
    this.error.set('');
    this.message.set('');
    this.api.assign(order.id, livreurId).subscribe({
      next: (updated) => {
        this.orders.update((list) => list.map((o) => (o.id === updated.id ? updated : o)));
        this.message.set(
          `Commande #${updated.id} assignée à ${updated.livreurNom ?? 'livreur #' + livreurId}.`,
        );
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? "Impossible d'assigner cette commande.");
      },
    });
  }

  toggleHistory(orderId: number): void {
    if (this.activeHistoryOrderId() === orderId) {
      this.activeHistoryOrderId.set(null);
      this.historyItems.set([]);
      return;
    }
    this.activeHistoryOrderId.set(orderId);
    this.loadingHistory.set(true);
    this.api.dispatcherOrderHistory(orderId).subscribe({
      next: (rows) => {
        this.historyItems.set(rows);
        this.loadingHistory.set(false);
      },
      error: () => {
        this.historyItems.set([]);
        this.loadingHistory.set(false);
      },
    });
  }

  statusLabel(status: string): string {
    return (
      ({
        CREEE: 'Créée',
        ASSIGNEE: 'Assignée',
        EN_COURS: 'En cours',
        LIVREE: 'Livrée',
        ANNULEE: 'Annulée',
      } as Record<string, string>)[status] ?? status
    );
  }
}
