import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ApiStatsLivreur } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card';

@Component({
  selector: 'app-driver-stats-page',
  standalone: true,
  imports: [MatIconModule, KpiCardComponent],
  templateUrl: './driver-stats.page.html',
  styleUrl: './driver-stats.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DriverStatsPage implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly stats = signal<ApiStatsLivreur | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.driverStats().subscribe({
      next: (data) => {
        this.stats.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger vos statistiques.');
        this.loading.set(false);
      },
    });
  }
}
