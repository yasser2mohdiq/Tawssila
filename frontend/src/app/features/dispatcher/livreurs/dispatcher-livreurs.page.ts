import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiDocument, ApiLivreur, ApiStatsLivreur } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card';

@Component({
  selector: 'app-dispatcher-livreurs-page',
  standalone: true,
  imports: [DatePipe, FormsModule, MatIconModule, KpiCardComponent],
  templateUrl: './dispatcher-livreurs.page.html',
  styleUrl: './dispatcher-livreurs.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DispatcherLivreursPage implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly livreurs = signal<ApiLivreur[]>([]);
  readonly loading = signal(true);
  readonly onlyAvailable = signal(false);
  readonly search = signal('');
  readonly error = signal('');

  readonly selectedLivreur = signal<ApiLivreur | null>(null);
  readonly selectedStats = signal<ApiStatsLivreur | null>(null);
  readonly selectedDocs = signal<ApiDocument[]>([]);
  readonly loadingDetails = signal(false);

  readonly totalCount = computed(() => this.livreurs().length);
  readonly activeCount = computed(() => this.livreurs().filter((l) => l.actif).length);
  readonly availableCount = computed(
    () => this.livreurs().filter((l) => l.actif && l.disponible).length,
  );
  readonly pendingCount = computed(() => this.livreurs().filter((l) => !l.actif).length);

  readonly filteredLivreurs = computed(() => {
    const availOnly = this.onlyAvailable();
    const q = this.search().trim().toLowerCase();
    return this.livreurs().filter((l) => {
      if (availOnly && !(l.actif && l.disponible)) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        l.nom.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        (l.telephone ?? '').toLowerCase().includes(q) ||
        (l.zoneNom ?? '').toLowerCase().includes(q) ||
        (l.vehiculeMatricule ?? '').toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.couriers(false).subscribe({
      next: (rows) => {
        this.livreurs.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les livreurs.');
        this.loading.set(false);
      },
    });
  }

  inspect(livreur: ApiLivreur): void {
    if (this.selectedLivreur()?.id === livreur.id) {
      this.selectedLivreur.set(null);
      return;
    }
    this.selectedLivreur.set(livreur);
    this.selectedStats.set(null);
    this.selectedDocs.set([]);
    this.loadingDetails.set(true);

    this.api.courierStats(livreur.id).subscribe({
      next: (stats) => {
        this.selectedStats.set(stats);
        this.loadingDetails.set(false);
      },
      error: () => {
        this.loadingDetails.set(false);
      },
    });
    this.api.courierDocuments(livreur.id).subscribe({
      next: (docs) => this.selectedDocs.set(docs),
      error: () => {
        // Ignore silent document error
      },
    });
  }
}
