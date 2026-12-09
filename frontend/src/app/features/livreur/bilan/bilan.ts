import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ApiCommande, ApiStatsLivreur, ApiTournee } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  selector: 'app-livreur-bilan',
  standalone: true,
  imports: [MatIconModule],
  templateUrl: './bilan.html',
  styleUrl: './bilan.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BilanPage implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly tour = signal<ApiTournee | null>(null);
  readonly orders = signal<ApiCommande[]>([]);
  readonly accountStats = signal<ApiStatsLivreur | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly dailyOrders = computed(() => {
    const orders = this.orders();
    const ids = this.tour()?.commandeIds;
    return ids?.length ? orders.filter((order) => ids.includes(order.id)) : orders;
  });
  readonly delivered = computed(
    () => this.dailyOrders().filter((order) => order.statut === 'LIVREE').length,
  );
  readonly remaining = computed(
    () =>
      this.dailyOrders().filter((order) => order.statut !== 'LIVREE' && order.statut !== 'ANNULEE')
        .length,
  );
  readonly total = computed(() => this.dailyOrders().length);
  readonly progress = computed(() =>
    this.total() ? Math.round((this.delivered() / this.total()) * 100) : 0,
  );

  ngOnInit(): void {
    this.api
      .todayTour()
      .subscribe({ next: (tour) => this.tour.set(tour), error: () => this.tour.set(null) });
    this.api.driverStats().subscribe({
      next: (stats) => this.accountStats.set(stats),
      error: () => this.accountStats.set(null),
    });
    this.api.driverOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger le bilan de la tournée.');
        this.loading.set(false);
      },
    });
  }

  closeTour(): void {
    if (this.remaining() > 0) {
      this.error.set('Terminez ou signalez les colis restants avant de clôturer la tournée.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.api.tourAction('terminer').subscribe({
      next: (tour) => {
        this.tour.set(tour);
        this.message.set('Tournée clôturée. Bonne fin de journée !');
        this.busy.set(false);
      },
      error: (error: { error?: { message?: string } }) => {
        this.error.set(error.error?.message ?? 'Impossible de clôturer la tournée.');
        this.busy.set(false);
      },
    });
  }
}
