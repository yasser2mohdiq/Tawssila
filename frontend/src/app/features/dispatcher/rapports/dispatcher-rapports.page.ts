import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ApiAvis, ApiCommande } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card';

@Component({
  selector: 'app-dispatcher-rapports-page',
  standalone: true,
  imports: [DatePipe, MatIconModule, KpiCardComponent],
  templateUrl: './dispatcher-rapports.page.html',
  styleUrl: './dispatcher-rapports.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DispatcherRapportsPage implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly orders = signal<ApiCommande[]>([]);
  readonly avisList = signal<ApiAvis[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly totalOrders = computed(() => this.orders().length);
  readonly deliveredOrders = computed(
    () => this.orders().filter((o) => o.statut === 'LIVREE').length,
  );
  readonly deliveryRate = computed(() => {
    const total = this.totalOrders();
    if (!total) return '0%';
    return `${Math.round((this.deliveredOrders() / total) * 100)}%`;
  });
  readonly totalRevenue = computed(() =>
    this.orders()
      .filter((o) => o.statut !== 'ANNULEE')
      .reduce((acc, o) => acc + (o.tarif || 0), 0),
  );
  readonly averageRating = computed(() => {
    const list = this.avisList();
    if (list.length === 0) return '—';
    const avg = list.reduce((sum, a) => sum + a.note, 0) / list.length;
    return `${avg.toFixed(1)} / 5`;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.allOrders().subscribe({
      next: (rows) => {
        this.orders.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les données de performance.');
        this.loading.set(false);
      },
    });
    this.api.avis().subscribe({
      next: (rows) => this.avisList.set(rows),
      error: () => {
        // Ignore silent avis fetch error
      },
    });
  }
}
