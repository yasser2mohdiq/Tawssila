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
import { MatIconModule } from '@angular/material/icon';
import { interval, Subject, startWith, switchMap } from 'rxjs';
import { KpiStats, TourneeCard } from '../../core/models/dashboard.model';
import { DashboardService } from '../../core/services/dashboard.service';
import { KpiCardComponent } from '../../shared/components/kpi-card/kpi-card';
import { TourneeCardComponent } from '../../shared/components/tournee-card/tournee-card';
import { LiveTrackingPanelComponent } from './live-tracking-panel/live-tracking-panel';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [DatePipe, MatIconModule, KpiCardComponent, TourneeCardComponent, LiveTrackingPanelComponent],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly manualRefresh$ = new Subject<void>();

  readonly stats = signal<KpiStats | undefined>(undefined);
  readonly allTournees = signal<TourneeCard[]>([]);
  readonly lastUpdatedAt = signal<Date>(new Date());

  readonly searchQuery = this.dashboardService.searchQuery;
  readonly selectedTourneeId = this.dashboardService.selectedTourneeId;

  readonly filteredTournees = computed(() =>
    this.dashboardService.filterTournees(this.allTournees(), this.searchQuery()),
  );

  readonly formattedTotalColis = computed(() => {
    const value = this.stats()?.totalColis ?? 0;
    return this.dashboardService.formatNumber(value);
  });

  readonly formattedTauxLivraison = computed(() => {
    const value = this.stats()?.tauxLivraison ?? 0;
    return this.dashboardService.formatPercent(value);
  });

  ngOnInit(): void {
    this.manualRefresh$
      .pipe(
        startWith(undefined),
        switchMap(() => interval(12000).pipe(startWith(0))),
        switchMap(() => this.dashboardService.getLiveSnapshot()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((snapshot) => {
        this.stats.set(snapshot.stats);
        this.allTournees.set(snapshot.tournees);
        this.lastUpdatedAt.set(new Date());
      });
  }

  refreshNow(): void {
    this.manualRefresh$.next();
  }

  onSelectTournee(tournee: TourneeCard): void {
    const current = this.selectedTourneeId();
    this.dashboardService.selectTournee(current === tournee.id ? null : tournee.id);
  }

  onSelectTourneeById(tourneeId: number): void {
    this.dashboardService.selectTournee(tourneeId);
  }

  resetSearch(): void {
    this.dashboardService.setSearchQuery('');
  }
}
