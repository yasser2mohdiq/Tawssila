import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiCommande, ApiLivreur, ApiTournee } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  selector: 'app-dispatcher-tournees-page',
  standalone: true,
  imports: [DatePipe, FormsModule, MatIconModule],
  templateUrl: './dispatcher-tournees.page.html',
  styleUrl: './dispatcher-tournees.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DispatcherTourneesPage implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly tournees = signal<ApiTournee[]>([]);
  readonly livreurs = signal<ApiLivreur[]>([]);
  readonly orders = signal<ApiCommande[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly message = signal('');
  readonly error = signal('');

  readonly showCreate = signal(false);
  readonly selectedLivreurId = signal(0);
  readonly selectedDate = signal(new Date().toISOString().slice(0, 10));
  readonly selectedCommandeIds = signal<number[]>([]);

  readonly activeLivreurs = computed(() => this.livreurs().filter((l) => l.actif));
  readonly eligibleOrders = computed(() =>
    this.orders().filter((o) => o.statut === 'CREEE' || o.statut === 'ASSIGNEE'),
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.tours().subscribe({
      next: (rows) => {
        this.tournees.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les tournées.');
        this.loading.set(false);
      },
    });
    this.api.couriers().subscribe({
      next: (rows) => {
        this.livreurs.set(rows);
        const firstActive = rows.find((l) => l.actif);
        if (firstActive && !this.selectedLivreurId()) {
          this.selectedLivreurId.set(firstActive.id);
        }
      },
      error: () => {
        // Ignore silent errors
      },
    });
    this.api.allOrders().subscribe({
      next: (rows) => this.orders.set(rows),
      error: () => {
        // Ignore silent errors
      },
    });
  }

  toggleCommande(id: number): void {
    this.selectedCommandeIds.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
  }

  createTour(): void {
    if (!this.selectedLivreurId() || this.selectedCommandeIds().length === 0) {
      this.error.set('Sélectionnez un livreur et au moins une commande.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.message.set('');
    this.api
      .createTour({
        livreurId: this.selectedLivreurId(),
        commandeIds: this.selectedCommandeIds(),
        date: this.selectedDate(),
      })
      .subscribe({
        next: (created) => {
          this.tournees.update((list) => [created, ...list]);
          this.message.set(
            `Tournée #${created.id} planifiée pour ${created.livreurNom} (${created.commandeIds.length} colis).`,
          );
          this.selectedCommandeIds.set([]);
          this.showCreate.set(false);
          this.saving.set(false);
          this.load();
        },
        error: (err: { error?: { message?: string } }) => {
          this.error.set(err.error?.message ?? 'Impossible de créer la tournée.');
          this.saving.set(false);
        },
      });
  }

  statusLabel(statut: string): string {
    return (
      ({
        PLANIFIEE: 'Planifiée',
        EN_COURS: 'En cours',
        TERMINEE: 'Terminée',
      } as Record<string, string>)[statut] ?? statut
    );
  }
}
