import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { ApiCommande, ApiCommandeStatus } from '../../../core/models/backend';
import { ClientPortal } from '../../../core/services/client-portal';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { StatusChip } from '../../../shared/status-chip/status-chip';

type StatusFilter = 'TOUTES' | ApiCommandeStatus;

const pageSize = 6;

@Component({
  selector: 'app-client-parcels-page',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, StatusChip],
  templateUrl: './parcels.page.html',
  styleUrl: './parcels.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientParcelsPage implements OnInit {
  readonly portal = inject(ClientPortal);
  private readonly api = inject(WorkspaceApi);
  private readonly dialog = inject(MatDialog);

  readonly orders = signal<ApiCommande[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly message = signal('');
  readonly cancellingOrderId = signal<number | null>(null);
  readonly confirmingOrderId = signal<number | null>(null);
  readonly search = signal('');
  readonly status = signal<StatusFilter>('TOUTES');
  readonly page = signal(1);
  readonly filteredOrders = computed(() => {
    const query = this.search().trim().toLocaleLowerCase();
    return this.orders()
      .filter((order) => this.status() === 'TOUTES' || order.statut === this.status())
      .filter((order) => {
        if (!query) return true;
        return [
          order.trackingNumber ?? '',
          String(order.id),
          order.adresseDepart,
          order.adresseArrivee,
          order.description ?? '',
        ].some((value) => value.toLocaleLowerCase().includes(query));
      })
      .sort((a, b) => b.creeLe.localeCompare(a.creeLe));
  });
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredOrders().length / pageSize)));
  readonly visibleOrders = computed(() => {
    const start = (this.page() - 1) * pageSize;
    return this.filteredOrders().slice(start, start + pageSize);
  });
  readonly firstResult = computed(() =>
    this.filteredOrders().length === 0 ? 0 : (this.page() - 1) * pageSize + 1,
  );
  readonly lastResult = computed(() => Math.min(this.page() * pageSize, this.filteredOrders().length));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.portal.orders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.page.set(1);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger vos colis. Réessayez plus tard.');
        this.loading.set(false);
      },
    });
  }

  setSearch(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.search.set(target.value);
      this.page.set(1);
    }
  }

  setStatus(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.status.set(target.value as StatusFilter);
      this.page.set(1);
    }
  }

  goToPage(nextPage: number): void {
    this.page.set(Math.min(Math.max(1, nextPage), this.totalPages()));
  }

  canCancel(order: ApiCommande): boolean {
    return order.statut === 'CREEE' || order.statut === 'ASSIGNEE';
  }

  cancel(order: ApiCommande): void {
    if (
      !this.canCancel(order) ||
      this.cancellingOrderId() !== null ||
      this.confirmingOrderId() !== null
    ) return;
    this.confirmingOrderId.set(order.id);
    this.dialog.open(ConfirmDialog, {
      width: '480px',
      maxWidth: 'calc(100vw - 32px)',
      data: {
        title: 'Annuler cette commande ?',
        message: `Souhaitez-vous vraiment annuler la commande #${order.id} ?`,
        note: 'Cette action est définitive. La commande ne pourra plus reprendre son traitement.',
        cancelLabel: 'Garder ma commande',
        confirmLabel: 'Oui, annuler',
      },
    }).afterClosed().subscribe((confirmed) => {
      this.confirmingOrderId.set(null);
      if (confirmed) this.cancelConfirmed(order);
    });
  }

  private cancelConfirmed(order: ApiCommande): void {
    if (!this.canCancel(order) || this.cancellingOrderId() !== null) return;
    this.error.set('');
    this.message.set('');
    this.cancellingOrderId.set(order.id);
    this.api.cancelOrder(order.id).subscribe({
      next: (updated) => {
        this.orders.update((rows) => rows.map((row) => row.id === updated.id ? updated : row));
        this.message.set(`La commande #${order.id} a été annulée.`);
        this.cancellingOrderId.set(null);
      },
      error: (problem: { error?: { message?: string } }) => {
        this.error.set(problem.error?.message ?? 'Cette commande ne peut pas être annulée.');
        this.cancellingOrderId.set(null);
      },
    });
  }
}
