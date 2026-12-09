import { ChangeDetectionStrategy, Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { SidebarComponent } from '../sidebar/sidebar';
import { TopbarComponent } from '../topbar/topbar';
import { Auth } from '../../core/services/auth';
import { CourierLocation } from '../../core/services/courier-location';
import { BottomTabBarComponent } from '../../shared/components/bottom-tab-bar/bottom-tab-bar';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TopbarComponent, BottomTabBarComponent],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MainLayoutComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly auth = inject(Auth);
  private readonly courierLocation = inject(CourierLocation);

  readonly drawerOpen = signal(false);
  readonly pageTitle = signal('Dashboard');
  readonly isDriver = computed(() => this.auth.user()?.role === 'LIVREUR');

  constructor() {
    this.updateTitle();
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.updateTitle());
  }

  ngOnDestroy(): void {
    this.courierLocation.stop();
  }

  toggleDrawer(): void {
    this.drawerOpen.update((open) => !open);
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  private updateTitle(): void {
    let route: ActivatedRoute | null = this.activatedRoute;
    while (route?.firstChild) {
      route = route.firstChild;
    }
    const title = route?.snapshot?.data?.['title'];
    this.pageTitle.set(typeof title === 'string' && title.length > 0 ? title : 'Dashboard');
  }
}
