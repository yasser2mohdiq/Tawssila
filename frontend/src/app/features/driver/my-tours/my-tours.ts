import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiCommande, ApiTournee, ApiTypeIncident } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  imports: [DatePipe, FormsModule, MatIconModule],
  selector: 'app-my-tours',
  styleUrl: './my-tours.scss',
  templateUrl: './my-tours.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyTours implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly todayTour = signal<ApiTournee | null>(null);
  readonly orders = signal<ApiCommande[]>([]);
  readonly loading = signal(true);
  readonly message = signal('');
  readonly error = signal('');

  readonly incidentOrderId = signal<number | null>(null);
  readonly incidentType = signal<ApiTypeIncident>('CLIENT_ABSENT');
  readonly incidentDescription = signal('');

  readonly pendingCount = computed(
    () => this.orders().filter((o) => o.statut === 'ASSIGNEE' || o.statut === 'EN_COURS').length,
  );
  readonly deliveredCount = computed(
    () => this.orders().filter((o) => o.statut === 'LIVREE').length,
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.todayTour().subscribe({
      next: (tour) => this.todayTour.set(tour),
      error: () => this.todayTour.set(null),
    });
    this.api.driverOrders().subscribe({
      next: (rows) => {
        this.orders.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger vos livraisons assignées.');
        this.loading.set(false);
      },
    });
  }

  runTourAction(action: 'demarrer' | 'terminer'): void {
    this.message.set('');
    this.error.set('');
    this.api.tourAction(action).subscribe({
      next: (updated) => {
        this.todayTour.set(updated);
        this.message.set(action === 'demarrer' ? 'Tournée démarrée !' : 'Tournée terminée !');
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? 'Action impossible sur la tournée.');
      },
    });
  }

  startDelivery(orderId: number): void {
    this.message.set('');
    this.error.set('');
    this.api.startDelivery(orderId).subscribe({
      next: (updated) => {
        this.orders.update((list) => list.map((o) => (o.id === updated.id ? updated : o)));
        this.message.set(`Livraison #${orderId} démarrée.`);
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? 'Action impossible.');
      },
    });
  }

  markDelivered(orderId: number): void {
    this.message.set('');
    this.error.set('');
    this.api.deliver(orderId).subscribe({
      next: (updated) => {
        this.orders.update((list) => list.map((o) => (o.id === updated.id ? updated : o)));
        this.message.set(`Colis #${orderId} marqué comme livré !`);
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? 'Action impossible.');
      },
    });
  }

  toggleIncidentForm(orderId: number): void {
    this.incidentOrderId.set(this.incidentOrderId() === orderId ? null : orderId);
    this.incidentType.set('CLIENT_ABSENT');
    this.incidentDescription.set('');
  }

  submitIncident(orderId: number): void {
    this.message.set('');
    this.error.set('');
    this.api
      .declareIncident(orderId, {
        type: this.incidentType(),
        description: this.incidentDescription().trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.message.set(`Incident signalé sur la commande #${orderId}.`);
          this.incidentOrderId.set(null);
        },
        error: (err: { error?: { message?: string } }) => {
          this.error.set(err.error?.message ?? "Impossible d'enregistrer l'incident.");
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
        PLANIFIEE: 'Planifiée',
        TERMINEE: 'Terminée',
      } as Record<string, string>)[status] ?? status
    );
  }
}
