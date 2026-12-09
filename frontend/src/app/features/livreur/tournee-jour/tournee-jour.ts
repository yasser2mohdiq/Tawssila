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
import { CourierLocation } from '../../../core/services/courier-location';
import { StatusChip } from '../../../shared/status-chip/status-chip';
import { apiCommandeStatusToEntityStatus } from '../livreur-status';

@Component({
  selector: 'app-livreur-tournee-jour',
  standalone: true,
  imports: [MatIconModule, StatusChip],
  templateUrl: './tournee-jour.html',
  styleUrl: './tournee-jour.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TourneeJourPage implements OnInit {
  private readonly api = inject(WorkspaceApi);
  readonly location = inject(CourierLocation);

  readonly tour = signal<ApiTournee | null>(null);
  readonly orders = signal<ApiCommande[]>([]);
  readonly loading = signal(true);
  readonly available = signal(false);
  readonly availabilityLoading = signal(true);
  readonly savingAvailability = signal(false);
  readonly availabilityError = signal('');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');

  readonly stops = computed(() => {
    const orders = this.orders();
    const sequence = this.tour()?.commandeIds ?? [];
    const routeOrders = sequence.length
      ? orders.filter((order) => sequence.includes(order.id))
      : orders;
    return [...routeOrders].sort((a, b) => {
      const ai = sequence.indexOf(a.id);
      const bi = sequence.indexOf(b.id);
      return (ai < 0 ? Number.MAX_SAFE_INTEGER : ai) - (bi < 0 ? Number.MAX_SAFE_INTEGER : bi);
    });
  });
  readonly deliveredCount = computed(
    () => this.stops().filter((o) => o.statut === 'LIVREE').length,
  );
  readonly remainingCount = computed(
    () => this.stops().filter((o) => o.statut !== 'LIVREE' && o.statut !== 'ANNULEE').length,
  );
  readonly progress = computed(() =>
    this.stops().length ? Math.round((this.deliveredCount() / this.stops().length) * 100) : 0,
  );
  readonly statusFor = apiCommandeStatusToEntityStatus;
  readonly hasActiveDelivery = computed(() => this.orders().some((order) => order.statut === 'EN_COURS'));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.availabilityLoading.set(true);
    this.availabilityError.set('');
    this.api.driverAvailability().subscribe({
      next: (availability) => {
        this.available.set(availability.disponible);
        this.availabilityLoading.set(false);
      },
      error: () => {
        this.availabilityError.set('Impossible de charger votre disponibilité.');
        this.availabilityLoading.set(false);
      },
    });
    this.api.todayTour().subscribe({
      next: (tour) => this.tour.set(tour),
      error: () => this.tour.set(null),
    });
    this.api.driverOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger votre tournée. Réessayez.');
        this.loading.set(false);
      },
    });
  }

  toggleAvailability(): void {
    if (this.availabilityLoading() || this.savingAvailability()) return;
    const newAvailability = !this.available();
    this.savingAvailability.set(true);
    this.availabilityError.set('');
    this.api.updateDriverAvailability(newAvailability).subscribe({
      next: (availability) => {
        this.available.set(availability.disponible);
        this.message.set(
          availability.disponible ? 'Vous êtes disponible.' : 'Vous êtes indisponible.',
        );
        this.savingAvailability.set(false);
      },
      error: (problem: { error?: { message?: string } }) => {
        this.availabilityError.set(
          problem.error?.message ?? 'Impossible de modifier votre disponibilité.',
        );
        this.savingAvailability.set(false);
      },
    });
  }

  toggleLocationSharing(): void {
    if (this.location.sharing()) {
      this.location.stop();
    } else if (this.hasActiveDelivery()) {
      this.location.start();
    } else {
      this.message.set('Démarrez une livraison avant de partager votre position.');
    }
  }

  tourAction(action: 'demarrer' | 'terminer'): void {
    this.error.set('');
    this.message.set('');
    this.busy.set(true);
    this.api.tourAction(action).subscribe({
      next: (tour) => {
        this.tour.set(tour);
        this.message.set(action === 'demarrer' ? 'Tournée démarrée.' : 'Tournée terminée.');
        this.busy.set(false);
      },
      error: (error: { error?: { message?: string } }) => {
        this.error.set(error.error?.message ?? 'Cette action est indisponible pour le moment.');
        this.busy.set(false);
      },
    });
  }

  mapUrl(address: string): string {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  }
}
