import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ApiCommande, ApiTournee } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { StatusChip } from '../../../shared/status-chip/status-chip';
import { apiCommandeStatusToEntityStatus } from '../livreur-status';

@Component({
  selector: 'app-livreur-carte',
  standalone: true,
  imports: [MatIconModule, StatusChip],
  templateUrl: './carte.html',
  styleUrl: './carte.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartePage implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly tour = signal<ApiTournee | null>(null);
  readonly orders = signal<ApiCommande[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly stops = computed(() => {
    const sequence = this.tour()?.commandeIds ?? [];
    const orders = this.orders();
    const routeOrders = sequence.length
      ? orders.filter((order) => sequence.includes(order.id))
      : orders;
    return [...routeOrders].sort((a, b) => {
      const ai = sequence.indexOf(a.id);
      const bi = sequence.indexOf(b.id);
      return (ai < 0 ? Number.MAX_SAFE_INTEGER : ai) - (bi < 0 ? Number.MAX_SAFE_INTEGER : bi);
    });
  });
  readonly currentStopId = computed(
    () =>
      this.stops().find((order) => order.statut !== 'LIVREE' && order.statut !== 'ANNULEE')?.id ??
      null,
  );
  readonly statusFor = apiCommandeStatusToEntityStatus;
  readonly routeUrl = computed(() => {
    const addresses = this.stops()
      .filter((order) => order.statut !== 'LIVREE' && order.statut !== 'ANNULEE')
      .map((order) => order.adresseArrivee);
    return addresses.length
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addresses[addresses.length - 1])}&waypoints=${encodeURIComponent(addresses.slice(0, -1).join('|'))}`
      : '';
  });

  ngOnInit(): void {
    this.api
      .todayTour()
      .subscribe({ next: (tour) => this.tour.set(tour), error: () => this.tour.set(null) });
    this.api.driverOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger votre parcours.');
        this.loading.set(false);
      },
    });
  }

  stopUrl(address: string): string {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  }
}
